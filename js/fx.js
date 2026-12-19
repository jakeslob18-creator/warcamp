// ===== WARCAMP — particles, gore and battle rendering =====
G.FX = function (B, R) {
  const P = B.parts, T = B.T;
  const add = (o) => { if (P.length < 1400) P.push(o); };
  const palCache = G._pal || (G._pal = new Map());
  function palette(u) {
    const key = u.def.sprite; if (palCache.has(key)) return palCache.get(key);
    const c = u.spr.walk[0].c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, out = [];
    for (let i = 0; i < 400 && out.length < 14; i++) { const p = ((R() * c.width * c.height) | 0) * 4; if (d[p + 3] && d[p] + d[p + 1] + d[p + 2] > 90) out.push(`rgb(${d[p]},${d[p + 1]},${d[p + 2]})`); }
    if (!out.length) out.push('#888'); palCache.set(key, out); return out;
  }
  const F = {
    text: (x, y, s, c, sz = 1) => B.texts.push({ x, y, s, c, sz, t: 0.9, vy: -26 }),
    blood(x, y, z, n, dir, u) {
      for (let i = 0; i < n; i++) add({ k: 'b', x, y, z, vx: (R() - 0.5) * 50 + dir * R() * 50, vy: (R() - 0.5) * 24, vz: 30 + R() * 70, life: 2, c: R() < 0.5 ? '#9a1010' : '#d42020', s: R() < 0.2 ? 2 : 1, g: 320 });
    },
    gibs(u, power) { // one-shot: explode into chunks that stay on the ground
      const pal = palette(u), n = Math.round((u.big ? 40 : 8 + u.rad * 1.2) * Math.min(2, power)), h = u.spr.h;
      for (let i = 0; i < n; i++) add({ k: 'gib', x: u.x + (R() - 0.5) * u.rad, y: u.y + (R() - 0.5) * 4, z: u.alt + u.z + R() * h, vx: (R() - 0.5) * 140 * power, vy: (R() - 0.5) * 70 * power, vz: 60 + R() * 140 * power,
        life: 9, c: R() < 0.35 ? '#8a0c0c' : pal[(R() * pal.length) | 0], w: 1 + ((R() * (u.big ? 5 : 3)) | 0), h: 1 + ((R() * (u.big ? 4 : 2)) | 0), g: 360, bounce: 1 });
      F.blood(u.x, u.y, u.alt + h * 0.5, 22 + n, 0, u);
      for (let i = 0; i < 10; i++) T.bleed(u.x + (R() - 0.5) * u.rad * 3, u.y + (R() - 0.5) * u.rad * 1.6, 0.35);
    },
    corpse(u) { B.decals.push({ k: 'corpse', u, x: u.x, y: u.y, face: u.face }); T.bleed(u.x, u.y, 0.5); T.bleed(u.x + u.face * -3, u.y + 1, 0.3); },
    dust(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'p', x: x + (R() - 0.5) * 8, y: y + (R() - 0.5) * 3, z: 1, vx: (R() - 0.5) * 40, vy: (R() - 0.5) * 10, vz: 8 + R() * 18, life: 0.6 + R() * 0.5, c: '#b8a080', s: 2, g: 0, fade: 1 }); },
    smoke(x, y) { add({ k: 'p', x, y, z: 2, vx: (R() - 0.5) * 6, vy: 0, vz: 12 + R() * 10, life: 1.6, c: '#3a3434', s: 3, g: 0, fade: 1, grow: 1 }); },
    splinters(x, y) { for (let i = 0; i < 14; i++) add({ k: 'gib', x, y, z: 10 + R() * 14, vx: (R() - 0.5) * 120, vy: (R() - 0.5) * 50, vz: 40 + R() * 90, life: 6, c: R() < 0.5 ? '#6a4628' : '#3a7d32', w: 2, h: 1, g: 340, bounce: 1 }); },
    fireBit(x, y, z, s = 1) { add({ k: 'p', x: x + (R() - 0.5) * 3, y, z: z || 0, vx: (R() - 0.5) * 10, vy: 0, vz: 14 + R() * 20, life: 0.35 + R() * 0.3, c: R() < 0.5 ? '#ff6a1a' : '#ffc040', s, g: 0, fade: 1 }); },
    flame(x, y, z, ang, len) { const sp = 150 + R() * 60; add({ k: 'p', x, y, z, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.6, vz: -z / (len / sp), life: len / sp, c: '#ffd060', s: 3, g: 0, flame: 1, grow: 1 }); },
    explosion(x, y, r) {
      B.rings.push({ x, y, r: 2, R: r, t: 0.35, c: '#fff4c0', fill: 1 });
      for (let i = 0; i < r * 1.5; i++) { const a = R() * 6.28, s = R() * r * 3; add({ k: 'p', x, y, z: 3, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5, vz: 20 + R() * 60, life: 0.4 + R() * 0.4, c: R() < 0.5 ? '#ff7a1a' : '#ffd040', s: 2 + (R() * 2 | 0), g: 0, fade: 1, flame: 1 }); }
      for (let i = 0; i < r / 3; i++) F.smoke(x + (R() - 0.5) * r, y + (R() - 0.5) * r * 0.5);
    },
    ring: (x, y, r, c) => B.rings.push({ x, y, r: 2, R: r, t: 0.45, c }),
    // jagged coloured bolt between two points (lightning, chain arcs)
    bolt(x1, y1, x2, y2, col = '#9ad0ff') { const pts = [[x1, y1]], n = 5; for (let i = 1; i < n; i++) { const k = i / n; pts.push([x1 + (x2 - x1) * k + (R() - 0.5) * 8, y1 + (y2 - y1) * k + (R() - 0.5) * 8]); } pts.push([x2, y2]); B.bolts.push({ pts, t: 0.25, col }); },
    // straight glowing beam (eye rays, radiant lances, disintegrate)
    beam: (x1, y1, x2, y2, col = '#ff5aff', w = 3) => (B.beams || (B.beams = [])).push({ x1, y1, x2, y2, col, w, t: 0.28, T: 0.28 }),
    mote(x, y, z, c, life = 0.6) { add({ k: 'p', x, y, z: z || 0, vx: (R() - 0.5) * 8, vy: 0, vz: 8 + R() * 10, life, c, s: 1, g: 0, fade: 1 }); },
    drip(x, y, z, c) { add({ k: 'p', x, y, z: z || 0, vx: 0, vy: 0, vz: 0, life: 1, c, s: 1, g: 200, fade: 1 }); },
    PCOL: { bolt: '#c070ff', poison: '#7aff5a', frost: '#9ae4ff', acid: '#c8ff3a', lightning: '#9ad0ff', eye: '#ff5aff', chain: '#b0b0b8', radiant: '#fff0a0' },
    sparkle(x, y, c, n) { for (let i = 0; i < n; i++) add({ k: 'p', x: x + (R() - 0.5) * 12, y, z: R() * 6, vx: 0, vy: 0, vz: 16 + R() * 16, life: 0.8, c, s: 1, g: 0, fade: 1 }); },
    update(dt) {
      for (const p of P) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.g || 0) * dt;
        if (p.flame) { p.c = p.life > 0.35 ? '#ffd060' : p.life > 0.2 ? '#ff7a1a' : '#a02a10'; if (p.z < 2 && R() < 0.08) T.ignite(p.x, p.y, 4, 0.7); }
        if (p.grow) p.s = Math.min(6, p.s + dt * 4);
        if (p.g && p.z <= 0) {
          p.z = 0;
          if (p.k === 'b') { T.bleed(p.x, p.y, 0.12); p.life = 0; }
          else if (p.k === 'gib') {
            if (p.bounce && p.vz < -40) { p.vz = -p.vz * 0.3; p.vx *= 0.5; p.vy *= 0.5; p.bounce = 0; T.bleed(p.x, p.y, 0.2); }
            else { p.life = 0; B.decals.push({ k: 'chunk', x: p.x, y: p.y, c: p.c, w: p.w, h: p.h }); if (p.c === '#8a0c0c' || R() < 0.5) T.bleed(p.x, p.y, 0.25); }
          } else { p.vz = 0; p.vx *= 0.8; p.vy *= 0.8; }
        }
      }
      for (let i = P.length - 1; i >= 0; i--) if (P[i].life <= 0) P.splice(i, 1);
      if (B.decals.length > 900) B.decals.splice(0, B.decals.length - 900);
      B.texts = B.texts.filter((t) => { t.t -= dt; t.y += t.vy * dt; t.vy *= 0.94; return t.t > 0; });
      B.bolts = B.bolts.filter((b) => (b.t -= dt) > 0);
      if (B.beams) B.beams = B.beams.filter((b) => (b.t -= dt) > 0);
      B.rings = B.rings.filter((r) => { r.t -= dt; r.r += (r.R - r.r) * Math.min(1, dt * 12); return r.t > 0; });
      B.shake = Math.max(0, B.shake - dt * 18);
    },
  };
  return F;
};

// ---------- sprite caches ----------
// coloured silhouette (status tints: frozen, poison, acid, zombie, charm)
G.tintOf = (() => { const m = new Map(); return (c, col) => { let w = m.get(col); if (!w) m.set(col, (w = new WeakMap())); if (w.has(c)) return w.get(c);
  const [t, g] = G.Art.canvas(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); w.set(c, t); return t; }; })();
G.whiteOf = (() => { const m = new WeakMap(); return (c) => { if (m.has(c)) return m.get(c); const [w, g] = G.Art.canvas(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); m.set(c, w); return w; }; })();
G.corpseOf = (() => { const m = new Map(); return (spr) => { if (m.has(spr)) return m.get(spr); const f = spr.walk[0], c = f.c; const [w, g] = G.Art.canvas(c.height, c.width);
  g.translate(c.height, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(60,0,0,0.38)'; g.fillRect(0, 0, w.width, w.height);
  const o = { c: w, ax: c.height - f.ay, ay: f.ax }; m.set(spr, o); return o; }; })();

// ---------- render ----------
G.drawBattle = (ctx, B, time, opts = {}) => {
  const T = B.T;
  ctx.save();
  if (B.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * B.shake), Math.round((Math.random() - 0.5) * B.shake));
  T.drawGround(ctx, time);
  // decals
  for (const d of B.decals) {
    if (d.k === 'chunk') { ctx.fillStyle = d.c; ctx.fillRect(d.x | 0, d.y | 0, d.w, d.h); }
    else if (d.k === 'arrow') { ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - Math.cos(d.a) * 4, d.y - 3); ctx.stroke(); }
    else if (d.k === 'corpse') { const c = G.corpseOf(d.u.spr); ctx.save(); ctx.translate(d.x | 0, d.y | 0); if (d.face < 0) ctx.scale(-1, 1); ctx.drawImage(c.c, -c.c.width * 0.6 | 0, -c.c.height + 2); ctx.restore(); }
  }
  for (const it of B.items) { ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(it.x - 3, it.y); ctx.lineTo(it.x + 3, it.y - 1); ctx.stroke(); if ((time * 4 | 0) % 2) { ctx.fillStyle = '#fff'; ctx.fillRect(it.x | 0, (it.y - 3) | 0, 1, 1); } }
  // team rings + flyer shadows
  for (const u of B.units) if (u.alive) {
    if (u.gone === 'burrow') { // moving dirt mound
      const r = Math.max(5, u.rad * 0.8); ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.ellipse(u.x, u.y, r, r * 0.45, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a5a40'; ctx.beginPath(); ctx.ellipse(u.x - 1, u.y - 2, r * 0.7, r * 0.3, 0, 0, 7); ctx.fill(); continue;
    }
    if (u.gone) continue;
    const fly = u.alt + u.z;
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(u.x, u.y, u.rad * (fly > 4 ? 0.8 : 1), u.rad * 0.4, 0, 0, 7); ctx.fill();
    if (u.invis > 0 && u.team === 1) continue;
    ctx.strokeStyle = u.team ? 'rgba(255,70,60,0.75)' : 'rgba(70,140,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(u.x, u.y, u.rad + 1.5, u.rad * 0.45 + 1, 0, 0, 7); ctx.stroke();
  }
  // y-sorted world
  const list = T.drawables(time);
  for (const u of B.units) if (u.alive && !u.gone) list.push({ y: u.y + (u.alt > 6 ? 60 : 0), draw: (c) => drawUnit(c, u, time) });
  list.sort((a, b) => a.y - b.y).forEach((o) => o.draw(ctx));
  // projectiles
  for (const p of B.proj) {
    const x = p.x, y = p.y - p.z;
    switch (p.kind) {
      case 'arrow': { const a = Math.atan2((p.ty - p.tz) - (p.sy - p.sz), p.tx - p.sx); ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6); ctx.stroke(); break; }
      case 'weapon': { ctx.save(); ctx.translate(x, y); ctx.rotate(p.spin); ctx.fillStyle = '#c8ccd4'; ctx.fillRect(-4, -0.5, 8, 1.5); ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-4, -0.5, 3, 1.5); ctx.restore(); break; }
      case 'boulder': { // scales with the thrower; a jagged, spinning rock with shading and dirt crumbs
        const r = p.size || Math.max(4, Math.min(9, ((p.src && p.src.rad) || 8) * 0.42)), sp = (p.t || 0) * 7;
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(sp);
        ctx.fillStyle = '#3e3630'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, k = r * (0.82 + ((i * 37) % 5) * 0.06); ctx.lineTo(Math.cos(a) * (k + 1), Math.sin(a) * (k + 1)); } ctx.fill();
        ctx.fillStyle = '#6a6058'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, k = r * (0.82 + ((i * 37) % 5) * 0.06); ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k); } ctx.fill();
        ctx.fillStyle = '#8a8078'; ctx.fillRect(-r * 0.55, -r * 0.6, r * 0.6, r * 0.45); ctx.fillStyle = '#4e463e'; ctx.fillRect(r * 0.1, r * 0.2, r * 0.5, r * 0.4);
        ctx.fillStyle = '#5a7a3a'; if (r > 5) ctx.fillRect(-r * 0.2, -r * 0.85, r * 0.5, 2); ctx.restore();
        break; }
      case 'rock': ctx.fillStyle = '#8a8a90'; ctx.fillRect(x - 1, y - 1, p.crit ? 4 : 2, p.crit ? 4 : 2); break;
      case 'pot': ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#ffb040'; ctx.fillRect(x - 1, y - 3, 1, 1); break;
      case 'arcane': ctx.fillStyle = '#8af0ff'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2); break;
      case 'bolt': case 'poison': case 'frost': case 'acid': case 'eye': case 'radiant': {
        const col = p.color || B.FX.PCOL[p.kind], r = p.size || (p.aoe ? 4 : 3);
        ctx.globalAlpha = 0.35; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2);
        if (p.kind === 'frost') { ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x - r - 1, y, 1, 1); ctx.fillRect(x + r, y - 1, 1, 1); }
        break; }
      case 'lightning': { const col = p.color || '#9ad0ff'; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 5, y - 2); ctx.lineTo(x - 1, y + 1); ctx.lineTo(x + 1, y - 2); ctx.lineTo(x + 5, y + 1); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2); break; }
      case 'chain': { const col = p.color || '#b0b0b8', sx = p.src ? p.src.x : p.sx, sy = p.src ? p.src.y - (p.src.alt || 0) - p.src.spr.h * 0.6 : p.sy - p.sz; ctx.strokeStyle = '#3a3036'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([2, 1]); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = col; ctx.fillRect(x - 2, y - 2, 4, 4); break; }
      default: { const s = p.kind === 'meteor' ? 9 : p.kind === 'fireball' ? 5 : 2; ctx.fillStyle = '#ff5a14'; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe080'; ctx.beginPath(); ctx.arc(x, y, s * 0.5, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(p.x - 1, p.y, 3, 1);
  }
  // particles
  for (const p of B.parts) {
    if (p.fade) ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2.5));
    ctx.fillStyle = p.c; if (p.k === 'gib') ctx.fillRect(p.x | 0, (p.y - p.z) | 0, p.w, p.h); else ctx.fillRect((p.x - p.s / 2) | 0, (p.y - p.z - p.s / 2) | 0, p.s, p.s);
    ctx.globalAlpha = 1;
  }
  if (T.drawAmbient) T.drawAmbient(ctx, time);
  for (const r of B.rings) { ctx.globalAlpha = Math.min(1, r.t * 3); if (r.fill) { ctx.fillStyle = r.c; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.55, 0, 0, 7); ctx.fill(); } else { ctx.strokeStyle = r.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.5, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; }
  if (B.beams) for (const b of B.beams) { const k = Math.max(0, b.t / b.T);
    ctx.globalAlpha = 0.35 * k; ctx.strokeStyle = b.col; ctx.lineWidth = b.w * 2.4; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    ctx.globalAlpha = k; ctx.lineWidth = b.w; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, b.w * 0.35); ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); ctx.globalAlpha = 1; }
  for (const b of B.bolts) { for (const [w, c] of [[3, b.col || '#6a8aff'], [1, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); b.pts.forEach(([x, y], i) => { const jx = i && i < b.pts.length - 1 ? (Math.random() - 0.5) * 6 : 0; i ? ctx.lineTo(x + jx, y) : ctx.moveTo(x, y); }); ctx.stroke(); } }
  // bars
  for (const u of B.units) if (u.alive && !u.gone && !(u.invis > 0 && u.team === 1)) {
    const top = u.y - u.alt - u.z - u.spr.walk[0].ay + (u.big ? 14 : 0) - 3, w = Math.max(10, Math.min(46, u.rad * 2 + 4)), x = (u.x - w / 2) | 0;
    if (u.hp < u.maxhp || u.card.boss || u.big) {
      ctx.fillStyle = '#140c10'; ctx.fillRect(x - 1, top - 1, w + 2, 3 + (u.manaMax ? 2 : 0));
      ctx.fillStyle = u.team ? '#e8384a' : '#3dd46a'; ctx.fillRect(x, top, Math.ceil(w * u.hp / u.maxhp), 1 + (u.big ? 1 : 0));
      if (u.manaMax) { ctx.fillStyle = '#4a9aff'; ctx.fillRect(x, top + 2, Math.ceil(w * u.mana / u.manaMax), 1); }
    }
    if (u.card.boss) { ctx.drawImage(G.icons.crown, (u.x - 5) | 0, top - 11, 10, 10); }
    // status pips above the bar
    const st = u.status || {}, pips = [];
    if (u.burn > 0) pips.push('#ff7a1a'); if (st.poison) pips.push('#6aff4a'); if (st.frost || st.frozen > 0) pips.push('#9ae4ff');
    if (st.shock > 0) pips.push('#fff4a0'); if (st.acid) pips.push('#d8ff3a'); if (u.charm) pips.push('#ff8aff'); if (u.zombie) pips.push('#7aa04a');
    pips.forEach((c, i) => { const px = (u.x - pips.length * 2 + i * 4) | 0, py = top - 5; ctx.fillStyle = '#140c10'; ctx.fillRect(px - 1, py - 1, 4, 4); ctx.fillStyle = c; ctx.fillRect(px, py, 2, 2); });
  }
  ctx.textAlign = 'center';
  for (const t of B.texts) { ctx.globalAlpha = Math.min(1, t.t * 3); G.txt(ctx, t.s, t.x, t.y, t.c, 7 * t.sz, 'center'); ctx.globalAlpha = 1; }
  ctx.restore();

  function drawUnit(c, u, time) {
    const S = u.spr, fl = u.alt > 6 || u.z > 6;
    let f;
    if (S.fly && (fl || u.channel)) f = S.fly[2] && u.swing > 0 ? S.fly[2] : S.fly[((time * 6 + u.anim) | 0) % 2];
    else if (u.swing > 0) f = S.shoot && u.def.ranged ? S.shoot : S.atk[u.swing > 0.13 ? 0 : 1];
    else f = (u.unarmed ? S.unarmed : S.walk)[u.moving ? (u.anim | 0) % 4 : 0];
    const bob = u.hover ? Math.sin(time * 3 + u.anim) * 2 : 0;
    const y = Math.round(u.y - u.alt - u.z + bob), x = Math.round(u.x);
    c.save(); c.translate(x, y); if (u.face < 0) c.scale(-1, 1);
    if (u.invis > 0) c.globalAlpha = 0.25 + Math.sin(time * 20) * 0.08;
    c.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay));
    // wounds: dark gashes + bright blood that accumulate as the unit gets hurt
    const w = f.c.width, h = f.ay;
    for (const wd of u.wounds) { const wx = -f.ax + w * (0.3 + wd.fx * 0.4), wy = -h + h * (0.25 + wd.fy * 0.6);
      c.fillStyle = '#5a0808'; c.fillRect(wx | 0, wy | 0, wd.big ? 3 : 2, 1); c.fillStyle = '#d42020'; c.fillRect(wx | 0, (wy + 1) | 0, 1, wd.big ? 2 : 1); }
    const st = u.status || {}, tint = (col, a) => { c.globalAlpha = a; c.drawImage(G.tintOf(f.c, col), -Math.round(f.ax), -Math.round(f.ay)); c.globalAlpha = 1; };
    if (u.zombie) tint('#5a8a2a', 0.45);
    if (st.frozen > 0) tint('#9ae4ff', 0.6); else if (st.frost) tint('#bfefff', 0.25);
    if (st.poison) tint('#6aff4a', 0.2 + 0.05 * st.poison.n);
    if (st.acid) tint('#d8ff3a', 0.25);
    if (st.shock > 0 && (time * 30 | 0) % 2) tint('#ffffff', 0.5);
    if (u.charm) tint('#ff7aff', 0.25 + Math.sin(time * 6) * 0.1);
    if (u.flash > 0) { c.globalAlpha = Math.min(1, u.flash * 8); c.drawImage(G.whiteOf(f.c), -Math.round(f.ax), -Math.round(f.ay)); }
    c.restore();
    if (u.burn > 0) for (let k = 0; k < 3; k++) { c.fillStyle = k % 2 ? '#ff6a1a' : '#ffd040'; c.fillRect(x - u.rad + ((k * 7 + time * 50) % (u.rad * 2)), y - h * 0.4 - ((time * 30 + k * 5) % (h * 0.6)), 2, 3); }
    const bf = u.buffs.find((b) => b.k === 'armor'); if (bf) { c.strokeStyle = 'rgba(120,180,255,0.6)'; c.beginPath(); c.ellipse(x, y - h / 2, u.rad + 3, h / 2 + 2, 0, 0, 7); c.stroke(); }
  }
};
