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
  const RAGEV = { impact(x, sp, R) {
    const big = R.big, first = R.hits === 0; F.dust(x, R.y, Math.max(1, Math.min(big ? 22 : 7, Math.round(sp / (big ? 16 : 45)))));
    if (first) { if (big) { B.shake = Math.max(B.shake, Math.min(9, 3 + sp / 60)); T.trample(x, R.y, R.P.size * 0.4, 1); if (G.Sfx) G.Sfx.play('thud'); } if (R.mat === 'flesh') T.bleed(x, R.y, big ? 0.5 : 0.3); }
  } };
  const F = {
    text: (x, y, s, c, sz = 1) => B.texts.push({ x, y, s, c, sz, t: 0.9, vy: -26 }),
    blood(x, y, z, n, dir, u) { // flesh bleeds (in its own colour); stone/metal/ice throw chips; spirits just flicker
      const mat = u && u.def ? G.matOf(u.def) : 'flesh'; if (mat === 'spirit') return;
      const bc = u && u.def ? G.bloodOf(u.def) : G.BLOODC.flesh, wet = mat === 'flesh' || mat === 'undead';
      for (let i = 0; i < n; i++) add({ k: 'b', x, y, z, vx: (R() - 0.5) * 50 + dir * R() * 50, vy: (R() - 0.5) * 24, vz: 30 + R() * 70, life: 2, c: R() < 0.5 ? bc[1] : bc[2], s: R() < 0.2 ? 2 : 1, g: 320, dry: !wet || mat === 'undead' });
    },
    gibs(u, power, src) { // one-shot: the body blows apart at its joints (head, arms, torso, legs fly and land) in a spray of chunks and blood
      const S = u.spr, body = G.bodyOf(u.def, S), mat0 = G.matOf(u.def); let rag = null;
      if (G.Ragdoll && G.Ragdoll.ok(body) && S && S.walk && mat0 !== 'spirit') {
        const rf = S.walk[0], dir = src ? (Math.sign(u.x - src.x) || -u.face) : -u.face, air = u.alt + u.z > 6;
        rag = G.Ragdoll.make({ f: rf, src: G.woundOf(rf.c, mat0, 3, mat0 === 'flesh' ? G.bloodOf(u.def) : null), body, mat: mat0, x: u.x, y: u.y, face: u.face, alt: air ? u.alt + u.z : 0,
          kd: dir * u.face, explode: power, mvx: u.mvx || 0, wl: 4, wr: (T.W || 640) - 4, walls: T.solidsAt ? T.solidsAt(u.y) : null, big: u.big || u.rad > 17 });
        if (rag) (B.dying || (B.dying = [])).push({ u, rag, x: u.x, y: u.y, face: u.face, body, mat: mat0, def: u.def, age: 0.1, alt: 0, rad: u.rad });
      }
      const pal = palette(u), n = Math.round((u.big ? 40 : 8 + u.rad * 1.2) * Math.min(2, power) * (rag ? 0.5 : 1)), h = u.spr.h, mat = mat0, meat = mat === 'flesh' ? G.bloodOf(u.def)[0] : null;
      for (let i = 0; i < n; i++) add({ k: 'gib', x: u.x + (R() - 0.5) * u.rad, y: u.y + (R() - 0.5) * 4, z: u.alt + u.z + R() * h, vx: (R() - 0.5) * 140 * power, vy: (R() - 0.5) * 70 * power, vz: 60 + R() * 140 * power,
        life: 9, c: meat && R() < 0.35 ? meat : pal[(R() * pal.length) | 0], w: 1 + ((R() * (u.big ? 5 : 3)) | 0), h: 1 + ((R() * (u.big ? 4 : 2)) | 0), g: 360, bounce: 1, dry: !meat });
      F.blood(u.x, u.y, u.alt + h * 0.5, 22 + n, 0, u);
      if (meat) for (let i = 0; i < 10; i++) T.bleed(u.x + (R() - 0.5) * u.rad * 3, u.y + (R() - 0.5) * u.rad * 1.6, 0.35);
      else F.dust(u.x, u.y, u.big ? 24 : 10);
    },
    corpse(u) { B.decals.push({ k: 'corpse', u, x: u.x, y: u.y, face: u.face }); T.bleed(u.x, u.y, 0.5); T.bleed(u.x + u.face * -3, u.y + 1, 0.3); },
    // animated death: topple (bipeds), buckle and slump (quadrupeds), crash from the sky (flyers), crumble (constructs),
    // dissipate (spirits), collapse into bones (skeletons). Ends in a resting corpse decal (or rubble / nothing).
    die(u, src, how) {
      const S = u.spr, body = G.bodyOf(u.def, S), mat = G.matOf(u.def), air = u.alt + u.z > 6; how = how || {};
      const dir = src ? (Math.sign(u.x - src.x) || -u.face) : -u.face, big = u.big || u.rad > 17, small = !big && (u.rad < 7 || (u.def.count || 1) >= 3);
      const T0 = { biped: 0.62, quad: 0.72, spider: 0.5, blob: 0.6, serpent: 0.95, bones: 0.38, construct: 0.55, spirit: 0.8 }[body] || 0.6;
      const d = { u, spr: S, body, mat, def: u.def, x: u.x, y: u.y, face: u.face, dir, sign: dir === u.face ? 1 : -1, t: 0, T: T0 * (big ? 1.55 : small ? 0.75 : 1),
        f: S.walk[0], ff: air && S.fly ? S.fly[0] : null, alt: air ? u.alt + u.z : 0, vz: 0, spin: 0, big, small, hit: false, rad: u.rad, h: S.h || S.walk[0].ay };
      if (air && body === 'spirit') d.alt = 0;
      if (G.Ragdoll && G.Ragdoll.ok(body)) { // limp physics: the body buckles, topples or is thrown, then settles into a corpse
        const rf = S.walk[0]; // even a flyer killed in the air goes limp: wings fold, legs dangle, and it tumbles down
        d.rag = G.Ragdoll.make({ f: rf, src: G.woundOf(rf.c, mat, 3, mat === 'flesh' ? G.bloodOf(u.def) : null), body, mat, x: u.x, y: u.y, face: u.face, alt: air ? u.alt + u.z : 0,
          kd: dir * u.face, over: how.over || 0, heavy: !!how.heavy, ranged: !!how.ranged, mvx: u.mvx || 0, wl: 4, wr: (T.W || 640) - 4, walls: T.solidsAt ? T.solidsAt(u.y) : null, big });
      }
      (B.dying || (B.dying = [])).push(d);
      const bc = G.bloodOf(u.def), cx = u.x, top = d.alt + d.h * 0.5;
      if (body === 'construct') { // crumble: chunks in the unit's own colours + a dust cloud
        const pal = palette(u), n = Math.min(60, Math.round((big ? 40 : 10) + u.rad * 0.9));
        for (let i = 0; i < n; i++) add({ k: 'gib', x: cx + (R() - 0.5) * u.rad * 1.4, y: u.y + (R() - 0.5) * 4, z: d.alt + R() * d.h, vx: (R() - 0.5) * 90 + dir * 25, vy: (R() - 0.5) * 40, vz: 20 + R() * 90,
          life: 9, c: pal[(R() * pal.length) | 0], w: 1 + ((R() * (big ? 4 : 3)) | 0), h: 1 + ((R() * (big ? 3 : 2)) | 0), g: 380, bounce: 1, dry: true });
        F.dust(cx, u.y, big ? 26 : 10); if (mat === 'magma') for (let i = 0; i < 6; i++) F.smoke(cx + (R() - 0.5) * u.rad, u.y); if (big) B.shake = Math.max(B.shake, 6);
      } else if (body === 'spirit') {
        const ec = G.elemColOf(u.def); for (let i = 0; i < (big ? 30 : 14); i++) add({ k: 'p', x: cx + (R() - 0.5) * u.rad * 1.6, y: u.y, z: R() * d.h, vx: (R() - 0.5) * 30, vy: (R() - 0.5) * 8, vz: 10 + R() * 30, life: 0.6 + R() * 0.6, c: R() < 0.3 ? '#ffffff' : ec, s: R() < 0.3 ? 2 : 1, g: 0, fade: 1 });
      } else if (mat !== 'spirit') {
        F.blood(cx, u.y, top, small ? 4 : 10, dir, u);
        if (body === 'biped' && !small && !['Beasts', 'Aberrations'].includes(u.def.race) && R() < 0.75) // the weapon flies out of the hand
          add({ k: 'gib', x: cx + u.face * u.rad * 0.6, y: u.y + 1, z: d.alt + d.h * 0.55, vx: -dir * (20 + R() * 30), vy: (R() - 0.5) * 16, vz: 50 + R() * 40, life: 9, c: R() < 0.5 ? '#c8ccd4' : '#9a9ea8', w: big ? 6 : 3, h: 1, g: 360, bounce: 1, dry: true });
      }
      return d;
    },
    // death for something that isn't a unit (e.g. a rider's mount): { spr, x, y, face, alt, body, def, dir }
    dieAt(o) {
      const fake = { spr: o.spr, def: o.def || { id: o.id || 'mount', sprite: o.id || 'mount', race: o.race || 'Beasts', body: o.body || 'quad' }, x: o.x, y: o.y, face: o.face || 1, alt: o.alt || 0, z: 0, big: !!o.big, rad: o.rad || 12 };
      return F.die(fake, o.dir ? { x: o.x - o.dir } : null);
    },
    dyingUpdate(dt) {
      const L = B.dying; if (!L || !L.length) return;
      for (let i = L.length - 1; i >= 0; i--) {
        const d = L[i]; d.age = (d.age || 0) + dt;
        if (d.rag) {
          const done = G.Ragdoll.step(d.rag, dt, RAGEV); d.alt = d.rag.air;
          if (done) { L.splice(i, 1); const r = G.Ragdoll.bake(d.rag); if (r) B.decals.push({ k: 'dead', r, x: Math.round(d.rag.x0), y: Math.round(d.y), face: d.face }); }
          continue;
        }
        if (d.alt > 0) { // falling out of the sky: gravity and a little spin, then a crash
          d.vz += 420 * dt; d.alt -= d.vz * dt; d.spin = Math.min(0.7, d.spin + dt * (d.big ? 0.8 : 1.6)); d.x += d.dir * 10 * dt;
          if (d.alt <= 0) { d.alt = 0; d.ff = null; d.spin = 0; F.dust(d.x, d.y, d.big ? 30 : 10); B.shake = Math.max(B.shake, d.big ? 9 : 2); if (d.big) { T.trample(d.x, d.y, d.rad * 0.9, 1); T.crater(d.x, d.y, d.rad * 0.4); } d.t = d.T * 0.55; }
          continue;
        }
        d.t += dt; const p = d.t / d.T, imp = { biped: 0.72, quad: 0.82, spider: 0.6, blob: 0.7, serpent: 0.75, bones: 0.7 }[d.body];
        if (d.body !== 'spirit' && d.body !== 'construct' && p < (imp || 0.7)) d.x += d.dir * (d.small ? 16 : d.big ? 5 : 10) * dt * (1 - p);
        if (d.body === 'spirit' && R() < dt * 30) F.mote(d.x + (R() - 0.5) * d.rad * 1.4, d.y, d.h * (0.2 + R() * 0.7), R() < 0.3 ? '#ffffff' : G.elemColOf(d.def), 0.5);
        if (imp && !d.hit && p >= imp) { d.hit = true; // impact
          const hx = d.body === 'biped' ? d.x + d.face * d.sign * d.h * 0.5 : d.x;
          F.dust(hx, d.y, d.big ? 28 : d.small ? 3 : 8); if (d.body === 'biped') F.dust(d.x, d.y, d.small ? 1 : 3);
          if (d.big) { B.shake = Math.max(B.shake, 8); T.trample(d.x, d.y, d.rad * 0.9, 1); const pal = d.u && d.u.spr ? palette(d.u) : ['#6a5a4a'];
            for (let k = 0; k < 14; k++) add({ k: 'gib', x: hx + (R() - 0.5) * d.rad, y: d.y + (R() - 0.5) * 4, z: 2, vx: (R() - 0.5) * 90, vy: (R() - 0.5) * 30, vz: 30 + R() * 60, life: 6, c: R() < 0.5 ? '#6a5a44' : pal[(R() * pal.length) | 0], w: 2, h: 1, g: 360, bounce: 1, dry: true }); }
          if (d.mat === 'flesh') { T.bleed(d.x, d.y, d.small ? 0.25 : 0.55); T.bleed(hx, d.y + 1, d.small ? 0.15 : 0.35); }
        }
        if (p >= 1) { L.splice(i, 1);
          if (d.body === 'bones') B.decals.push({ k: 'dead', r: G.bonesOf(d.f, d.big), x: d.x, y: d.y, face: d.face });
          else if (d.body !== 'spirit' && d.body !== 'construct') B.decals.push({ k: 'dead', r: G.restOf(d.f, d.body, d.sign, d.mat), x: d.x, y: d.y, face: d.face });
        }
      }
    },
    dust(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'p', x: x + (R() - 0.5) * 8, y: y + (R() - 0.5) * 3, z: 1, vx: (R() - 0.5) * 40, vy: (R() - 0.5) * 10, vz: 8 + R() * 18, life: 0.6 + R() * 0.5, c: '#b8a080', s: 2, g: 0, fade: 1 }); },
    smoke(x, y) { add({ k: 'p', x, y, z: 2, vx: (R() - 0.5) * 6, vy: 0, vz: 12 + R() * 10, life: 1.6, c: '#3a3434', s: 3, g: 0, fade: 1, grow: 1 }); },
    clods(x, y, n, col) { // a burst of earth: clods and pebbles thrown up out of a hole (col: the soil's [r,g,b])
      const cs = col ? [0.75, 0.55, 1, 1.15].map((m) => `rgb(${Math.min(255, col[0] * m) | 0},${Math.min(255, col[1] * m) | 0},${Math.min(255, col[2] * m) | 0})`) : ['#6a4a30', '#4a3220', '#8a6a48', '#7a7a74'];
      for (let i = 0; i < n; i++) { const a = R() * 6.283, sp = 30 + R() * 90; add({ k: 'gib', x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 3, z: 4 + R() * 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.45, vz: 70 + R() * 120, life: 2.5 + R() * 2, c: i % 9 === 0 ? '#8a8a84' : cs[i % cs.length], w: 1 + (R() * 2 | 0), h: 1 + (R() * 2 | 0), g: 360, bounce: 1, dry: true }); }
      F.dust(x, y, 18); },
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
    clang(x, y, z, dir, kind, col) { // a shot glancing off a shield: sparks fly back toward the shooter, the shot breaks or fizzles
      for (let i = 0; i < 9; i++) add({ k: 'p', x, y: y + (R() - 0.5) * 2, z: z + (R() - 0.5) * 4, vx: dir * (30 + R() * 70) + (R() - 0.5) * 30, vy: (R() - 0.5) * 20, vz: 10 + R() * 70, life: 0.18 + R() * 0.2, c: R() < 0.45 ? '#ffffff' : R() < 0.5 ? '#ffe680' : '#ffc040', s: 1, g: 260, fade: 1 });
      if (kind === 'arrow' || kind === 'rock') { // the shaft snaps (the stone bounces) and tumbles away
        const shaft = kind === 'rock' ? '#8a8078' : '#c8a878';
        add({ k: 'gib', x, y, z, vx: dir * (25 + R() * 35), vy: (R() - 0.5) * 16, vz: 70 + R() * 50, life: 3, c: shaft, w: kind === 'rock' ? 2 : 3, h: kind === 'rock' ? 2 : 1, g: 360, bounce: 1, dry: true });
        if (kind === 'arrow') add({ k: 'gib', x, y, z, vx: dir * (10 + R() * 25), vy: (R() - 0.5) * 16, vz: 40 + R() * 40, life: 3, c: '#9aa0a8', w: 1, h: 1, g: 360, bounce: 1, dry: true });
      } else if (col) for (let i = 0; i < 8; i++) add({ k: 'p', x, y, z: z + (R() - 0.5) * 4, vx: dir * R() * 40 + (R() - 0.5) * 40, vy: (R() - 0.5) * 16, vz: (R() - 0.3) * 50, life: 0.3 + R() * 0.25, c: col, s: 1, g: 0, fade: 1 }); // magic splashes off
    },
    sparkle(x, y, c, n) { for (let i = 0; i < n; i++) add({ k: 'p', x: x + (R() - 0.5) * 12, y, z: R() * 6, vx: 0, vy: 0, vz: 16 + R() * 16, life: 0.8, c, s: 1, g: 0, fade: 1 }); },
    update(dt) {
      F.dyingUpdate(dt);
      for (const p of P) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.g || 0) * dt;
        if (p.flame) { p.c = p.life > 0.35 ? '#ffd060' : p.life > 0.2 ? '#ff7a1a' : '#a02a10'; if (p.z < 2 && R() < 0.08) T.ignite(p.x, p.y, 4, 0.7); }
        if (p.grow) p.s = Math.min(p.max || 6, p.s + dt * (p.grow > 1 ? p.grow : 4));
        if (p.wind) { const w = T.windAt ? T.windAt(B.time) * p.wind : 0; p.vx += (w - p.vx) * Math.min(1, dt * 1.6); p.vz *= 1 - Math.min(0.6, dt * 0.5); } // steam and smoke roll away downwind
        if (p.g && p.z <= 0) {
          p.z = 0;
          if (p.k === 'b') { if (!p.dry) T.bleed(p.x, p.y, 0.12); p.life = 0; }
          else if (p.k === 'gib') {
            if (p.bounce && p.vz < -40) { p.vz = -p.vz * 0.3; p.vx *= 0.5; p.vy *= 0.5; p.bounce = 0; if (!p.dry) T.bleed(p.x, p.y, 0.2); }
            else { p.life = 0; B.decals.push({ k: 'chunk', x: p.x, y: p.y, c: p.c, w: p.w, h: p.h }); if (!p.dry && (p.c === '#8a0c0c' || R() < 0.5)) T.bleed(p.x, p.y, 0.25); }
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

// ---------- bodies & materials: how a unit dies and how its wounds look ----------
// body: biped | quad | spider | blob | serpent | bones | construct | spirit   (def.body overrides the guess)
// mat:  flesh | stone | metal | ice | magma | undead | spirit                 (def.material overrides the guess)
G.bboxOf = (() => { const m = new WeakMap(); return (c) => { let b = m.get(c); if (b) return b;
  const D = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (D[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = c.width - 1; y1 = c.height - 1; }
  b = { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, D }; m.set(c, b); return b; }; })();
G.bodyOf = (() => {
  const m = new Map();
  const QUAD = new Set(['worg_riders', 'hound_rider', 'boar_riders', 'war_elephant', 'cerberus', 'chimera', 'druid_stag', 'druid_bear', 'drake_rider', 'hydra', 'wyvern', 'wyvern_rider', 'phoenix', 'wild_boars', 'wolves', 'dire_wolves', 'ice_wolves', 'worgs', 'brown_bear', 'hellhound', 'giant_rats']);
  const BIPED = new Set(['orc_berserker', 'orc_warchief', 'black_orc', 'balor', 'deva', 'planetar', 'solar', 'goblin_minion', 'dragonfolk', 'kobolds', 'farmhands', 'human_cleric']);
  const BLOB = new Set(['gibbering_mouther', 'lemure', 'intellect_devourer', 'beholder']);
  const SPIRIT = new Set(['fire_elemental', 'water_elemental', 'air_elemental', 'wraith', 'spectre']);
  return (def, spr) => {
    const k = def.id || def.sprite; if (m.has(k)) return m.get(k);
    let b = def.body;
    if (!b) {
      const id = def.id || '';
      if (SPIRIT.has(id)) b = 'spirit';
      else if (def.race === 'Constructs') b = 'construct';
      else if (/^skeleton/.test(id)) b = 'bones';
      else if (BLOB.has(id)) b = 'blob';
      else if (id === 'giant_spiders') b = 'spider';
      else if (id === 'purple_wurm') b = 'serpent';
      else if (QUAD.has(id) || /dragon$/.test(id)) b = 'quad';
      else if (BIPED.has(id) || def.race === 'Angels') b = 'biped';
      else { const bb = spr && spr.walk ? G.bboxOf(spr.walk[0].c) : null; b = bb && bb.w / bb.h >= 1.35 ? 'quad' : 'biped'; }
    }
    m.set(k, b); return b;
  };
})();
G.matOf = (() => {
  const m = new Map(), MAGMA = new Set(['balor', 'lava_golem', 'hellhound', 'cerberus', 'hound_rider', 'fire_elemental', 'phoenix']), METAL = new Set(['animated_armor', 'steel_construct', 'goblin_stomper', 'goblin_cannon']);
  return (def) => {
    const k = def.id || def.sprite; if (m.has(k)) return m.get(k);
    let r = def.material;
    if (!r) { const id = def.id || '', b = G.bodyOf(def, null);
      r = b === 'spirit' ? 'spirit' : MAGMA.has(id) ? 'magma' : METAL.has(id) ? 'metal' : id === 'ice_golem' ? 'ice' : def.race === 'Constructs' ? 'stone' : def.race === 'Undead' ? 'undead' : 'flesh'; }
    m.set(k, r); return r;
  };
})();
G.BLOODC = { flesh: ['#5a0606', '#a81414', '#d42020'], magma: ['#7a1a04', '#ff6a14', '#ffd060'], undead: ['#1e1a14', '#4a4636', '#6a6a52'], stone: ['#1a1612', '#4a443c', '#9a9288'], metal: ['#18161c', '#4a4c56', '#e8ecf4'], ice: ['#2a4a66', '#6aa8d8', '#e8f8ff'], spirit: ['#000', '#000', '#000'] };
G.bloodOf = (def) => { const mat = G.matOf(def); if (mat !== 'flesh') return G.BLOODC[mat]; return def.race === 'Aberrations' ? ['#2a0a3a', '#7a2aa8', '#b060e0'] : def.race === 'Angels' ? ['#8a6a20', '#e8c050', '#fff0a0'] : def.race === 'Demons' ? ['#3a0404', '#8a0c0c', '#c01818'] : G.BLOODC.flesh; };
G.elemColOf = (def) => ({ fire_elemental: '#ff8a2a', water_elemental: '#5ab0ff', air_elemental: '#e8f4ff', wraith: '#8affd0', spectre: '#b8c0ff', phoenix: '#ffb040' })[def.id] || (def.element === 'fire' ? '#ff8a2a' : '#c8d0e0');

// resting pose for a dead body, baked once per frame canvas: { c, ox, oy } relative to the ground point, unit facing right.
// sign: +1 fell forward, -1 fell backward (bipeds); quads/blobs ignore it.
G.REST = {
  biped: (g, f, sign, bb) => { g.translate(0, -((sign > 0 ? bb.x1 - f.ax : f.ax - bb.x0) - 1)); g.rotate(sign * Math.PI / 2); },
  quad: (g) => { g.rotate(0.1); g.scale(1.06, 0.58); },
  spider: (g, f, s, bb) => { g.translate(0, -(bb.y1 - bb.y0) * 0.5); g.scale(0.92, -0.5); g.translate(0, (f.ay - bb.y0) * 0.0); },
  blob: (g) => { g.scale(1.22, 0.38); },
  serpent: (g) => { g.scale(1.02, 0.55); },
};
G.restOf = (() => { const m = new WeakMap(); return (f, body, sign, mat) => {
  let e = m.get(f.c); if (!e) m.set(f.c, (e = {})); const key = body + sign + mat; if (e[key]) return e[key];
  const bb = G.bboxOf(f.c), S = Math.ceil(Math.max(f.c.width, f.c.height) * 2.2) + 8, cx = S / 2 | 0, cy = S / 2 | 0;
  const [c, g] = G.Art.canvas(S, S); g.imageSmoothingEnabled = false; g.translate(cx, cy); (G.REST[body] || G.REST.quad)(g, f, sign, bb);
  g.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay)); g.setTransform(1, 0, 0, 1, 0, 0);
  // settle it onto the ground line: nothing should poke more than 1px below the feet
  const b2 = G.bboxOf(c), drop = Math.min(0, cy + 1 - b2.y1);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = mat === 'flesh' ? 'rgba(40,6,6,0.36)' : 'rgba(10,8,12,0.38)'; g.fillRect(0, 0, S, S);
  const [o, og] = G.Art.canvas(b2.w, b2.h); og.drawImage(c, b2.x0, b2.y0, b2.w, b2.h, 0, 0, b2.w, b2.h);
  return (e[key] = { c: o, ox: b2.x0 - cx, oy: b2.y0 - cy + (b2.y1 > cy + 1 ? cy + 1 - b2.y1 : 0) + 0 * drop });
}; })();
// a heap of bones for collapsed skeletons, coloured from the skeleton's own palette
G.bonesOf = (() => { const m = new WeakMap(); return (f, big) => {
  if (m.has(f.c)) return m.get(f.c);
  const bb = G.bboxOf(f.c), D = bb.D, W = f.c.width, cols = [];
  for (let i = 0; i < D.length && cols.length < 40; i += 4 * 7) if (D[i + 3] > 200 && D[i] + D[i + 1] + D[i + 2] > 420) cols.push(`rgb(${D[i]},${D[i + 1]},${D[i + 2]})`);
  if (!cols.length) cols.push('#e8dcc0', '#c8bca0');
  const pw = Math.max(12, Math.min(big ? 90 : 34, Math.round(bb.w * 1.3))), ph = Math.max(6, Math.round(pw * 0.42)), R = G.Art.rng(W * 31 + bb.h);
  const [c, g] = G.Art.canvas(pw + 4, ph + 6), px = (x, y, cc) => { g.fillStyle = cc; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const n = Math.round(pw / 3) + 3;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const r = G.Art.rng(i * 97 + W), x = 2 + r() * pw, y = 3 + ph * 0.3 + r() * ph * 0.65, a = r() * Math.PI, L = 2 + r() * (big ? 9 : 4), cc = cols[(r() * cols.length) | 0];
    for (let t = -L / 2; t <= L / 2; t += 0.5) { const qx = x + Math.cos(a) * t, qy = y + Math.sin(a) * t * 0.6; if (pass === 0) { g.fillStyle = '#18141a'; g.fillRect(Math.round(qx) - 1, Math.round(qy) - 1, 3, 3); } else px(qx, qy, cc); }
    if (pass === 1) { px(x + Math.cos(a) * L / 2 + 1, y + Math.sin(a) * L * 0.3, cc); px(x - Math.cos(a) * L / 2 - 1, y - Math.sin(a) * L * 0.3, cc); }
  }
  // the skull on top
  const sx = 2 + pw * (0.35 + R() * 0.3), sy = 2 + ph * 0.25, sk = big ? 3 : 1;
  g.fillStyle = '#18141a'; g.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 4 * sk + 2, 3 * sk + 2); g.fillStyle = cols[0]; g.fillRect(Math.round(sx), Math.round(sy), 4 * sk, 3 * sk);
  g.fillStyle = '#18141a'; g.fillRect(Math.round(sx) + sk, Math.round(sy) + sk, sk, sk); g.fillRect(Math.round(sx) + 2 * sk + (sk > 1 ? 1 : 0), Math.round(sy) + sk, sk, sk);
  const o = { c, ox: -Math.round(c.width / 2), oy: -c.height + 2 }; m.set(f.c, o); return o;
}; })();

// wound overlays baked into a copy of the frame (cached per frame / material / level): marks stay inside the silhouette
G.woundOf = (() => { const m = new WeakMap(); return (c, mat, lvl, bloodC) => {
  if (!lvl || mat === 'spirit') return c;
  let e = m.get(c); if (!e) m.set(c, (e = {})); const key = mat + lvl + (bloodC ? bloodC[1] : ''); if (e[key]) return e[key];
  const bb = G.bboxOf(c), D = bb.D, W = c.width, H = c.height, op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D[(y * W + x) * 4 + 3] > 120;
  const [o, g] = G.Art.canvas(W, H); g.drawImage(c, 0, 0);
  const R = G.Art.rng(W * 131 + H * 7 + (mat.charCodeAt(0) * 3)), col = bloodC || G.BLOODC[mat] || G.BLOODC.flesh;
  const pick = () => { for (let k = 0; k < 30; k++) { const x = bb.x0 + 1 + ((R() * (bb.w - 2)) | 0), y = bb.y0 + 2 + ((R() * (bb.h - 3)) | 0); if (op(x, y)) return [x, y]; } return null; };
  const dot = (x, y, cc) => { if (op(x, y)) { g.fillStyle = cc; g.fillRect(x, y, 1, 1); } };
  const n = [0, 3, 6, 10][lvl] + Math.round(bb.w * bb.h / 900) * lvl;
  if (mat === 'flesh' || mat === 'undead') {
    for (let i = 0; i < n; i++) { const p = pick(); if (!p) continue; const [x, y] = p;
      dot(x, y, col[0]); dot(x + 1, y, col[0]); if (R() < 0.6) dot(x, y - 1, col[0]); dot(x, y + 1, col[1]); if (R() < 0.5) dot(x + 1, y + 1, col[2]); if (R() < 0.4) dot(x, y + 2, col[1]); }
    if (lvl >= 2) for (let i = 0; i < lvl; i++) { const p = pick(); if (!p) continue; let [x, y] = p; const dx = R() < 0.5 ? 1 : -1; // a slash
      for (let k = 0; k < 4 + lvl; k++) { dot(x, y, col[0]); dot(x, y + 1, col[2]); x += dx; y += R() < 0.6 ? 1 : 0; } }
    if (mat === 'undead') { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n / 2; i++) { const p = pick(); if (p) g.fillRect(p[0], p[1], R() < 0.5 ? 2 : 1, 1); } g.globalCompositeOperation = 'source-over'; }
    if (lvl >= 3) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = mat === 'undead' ? 'rgba(0,0,0,0.16)' : 'rgba(60,0,0,0.14)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  } else { // stone / metal / ice / magma: cracks (glowing for magma), chipped edges
    const crackC = mat === 'magma' ? ['#ff6a14', '#ffd060'] : mat === 'metal' ? ['#1a1820', '#e8ecf4'] : mat === 'ice' ? ['#2a5a80', '#ffffff'] : ['#16120e', '#8a8278'];
    for (let i = 0; i < Math.ceil(n * 0.6); i++) { const p = pick(); if (!p) continue; let [x, y] = p; const L = 4 + ((R() * (3 + lvl * 2)) | 0);
      for (let k = 0; k < L; k++) { dot(x, y, crackC[0]); if (mat !== 'stone' && R() < 0.45) dot(x + 1, y, crackC[1]); x += R() < 0.5 ? 1 : -1; y += R() < 0.7 ? 1 : 0; } }
    if (mat !== 'magma') { g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < n; i++) { for (let k = 0; k < 25; k++) { const x = bb.x0 + ((R() * bb.w) | 0), y = bb.y0 + ((R() * bb.h) | 0); if (op(x, y) && (!op(x - 1, y) || !op(x + 1, y) || !op(x, y - 1))) { g.fillRect(x, y, lvl > 1 ? 2 : 1, lvl > 2 ? 2 : 1); break; } } }
      g.globalCompositeOperation = 'source-over'; }
    else if (lvl >= 3) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,110,30,0.12)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  }
  e[key] = o; return o;
}; })();
G.hurtLvl = (u) => { const f = u.hp / u.maxhp; return f <= 0.2 ? 3 : f <= 0.45 ? 2 : f <= 0.7 ? 1 : 0; };

// ---------- which sprite frame a unit shows right now (shared by the renderer and the rope physics) ----------
// one wing clock for every winged unit: a fixed beat (2 frames per flap, 2.5 flaps a second) with a per-unit offset so a flock
// doesn't flap in step. It never depends on distance walked, so a flyer on the move beats its wings at the same calm pace.
// Wings beat on a per-unit phase that the motion layer advances every battle update (G.Motion.step): about 2 flaps a second,
// drifting slower and faster, slower for big bodies and labouring while breathing. Outside a battle it falls back to the clock.
G.WING_RATE = 4;
G.wingPhase = (u, time) => (u._wp != null ? u._wp : time * G.WING_RATE + (u._wph != null ? u._wph : (u._wph = Math.random() * 2)));
// flight follows the wings: a surge on the downstroke, an ease on the upstroke (averages to 1)
G.flapSurge = (u) => (u._wp == null ? 1 : 1 + 0.32 * Math.cos(Math.PI * (u._wp - 1.3)));
G.BLOCK_T = 0.42; // a block: ~0.07 s raising, shield up, ~0.1 s lowering
// where a sprite frame's body really is, relative to its anchor (the feet): the centre of its solid pixels, and a radius
// that wraps them (a thin weapon barely moves the centre). Measured once per frame and kept on it
G.massCenter = (f) => f._mc || (f._mc = (() => { const w = f.c.width, hh = f.c.height; let d = null; try { d = f.c.getContext('2d').getImageData(0, 0, w, hh).data; } catch (e) { /* unreadable */ }
  if (!d) return { cx: 0, cy: -f.ay / 2, r: f.ay / 2 };
  let sx = 0, sy = 0, n = 0; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) { sx += x; sy += y; n++; }
  if (!n) return { cx: 0, cy: -f.ay / 2, r: f.ay / 2 };
  const mx = sx / n, my = sy / n; let r2 = []; for (let y = 0; y < hh; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 100) r2.push(Math.hypot(x - mx, y - my));
  r2.sort((a, b) => a - b); const r = r2.length ? r2[Math.floor(r2.length * 0.92)] : 8; // wrap ~all of the body; a long spear or wing tip may poke out
  return { cx: mx - f.ax, cy: my - f.ay, r }; })());
// the swarm sweeps (battle.js sweepHit): a wide crescent for a slash, three claw streaks for a swipe, a dust arc for a
// tail whipping round, radial cracks for a slam. Each lives dur seconds of battle time
G.drawSweeps = (ctx, B) => {
  const now = B.time; B.sweepFx = B.sweepFx.filter((e) => now - e.t0 < e.dur);
  for (const e of B.sweepFx) {
    const q = Math.max(0, Math.min(1, (now - e.t0) / e.dur)), fade = 1 - q, flat = 0.36;
    const P = (a, r, h) => [e.x + e.face * Math.cos(a) * r, e.y - h + Math.sin(a) * r * flat];
    if (e.k === 'slash' || e.k === 'swipe') { // the arc sweeps in from behind the shoulder to the far side, then fades
      const lines = e.k === 'swipe' ? [[1, 0], [0.86, -3], [0.72, -6]] : [[1, 0], [0.9, 0], [0.8, 0]], span = Math.min(1, q * 3.2);
      for (const [rk, dh] of lines) { const n = Math.max(12, Math.round(e.r * 1.4));
        for (let i = 0; i <= n; i++) { const u = i / n; if (u > span) break; const a = -1.75 + 3.5 * u, [px, py] = P(a, e.r * rk, e.h + dh);
          ctx.globalAlpha = fade * (0.25 + 0.75 * u) * (e.k === 'swipe' ? 0.85 : rk === 1 ? 1 : 0.45);
          ctx.fillStyle = e.k === 'swipe' ? (u > 0.85 ? '#fff' : '#ffd8d0') : u > 0.88 ? '#ffffff' : '#e4ecf6'; ctx.fillRect(Math.round(px), Math.round(py), e.k === 'swipe' ? 1 : 2, rk === 1 ? 2 : 1); } }
    } else if (e.k === 'tail' || e.k === 'spin') { // a ring of kicked-up dust (the tail / the spin's sweep along the ground)
      const n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + q * 3; if (i % 3 === 2) continue; const r = e.r * (0.75 + 0.25 * ((i * 7) % 5) / 4) * (0.8 + q * 0.35), [px, py] = P(a, r, 0);
        ctx.globalAlpha = fade * 0.7; ctx.fillStyle = i % 2 ? '#d8c49a' : '#b89e70'; ctx.fillRect(Math.round(px), Math.round(py - q * 3), 3, 1); }
    } else if (e.k === 'slam') { // cracks racing out from the impact
      const cx = e.x + e.face * e.r * 0.25; for (let j = 0; j < 9; j++) { const a = j * 0.698 + 0.3, L = e.r * (0.45 + 0.35 * ((j * 5) % 3) / 2) * Math.min(1, q * 4);
        for (let i = 0; i < L; i += 1.5) { const wob = Math.sin(i * 0.7 + j) * 1.2; ctx.globalAlpha = fade * 0.8; ctx.fillStyle = '#3a2a1a'; ctx.fillRect(Math.round(cx + Math.cos(a) * i - Math.sin(a) * wob), Math.round(e.y + (Math.sin(a) * i + Math.cos(a) * wob) * 0.5), 1, 1); } }
    }
  }
  ctx.globalAlpha = 1;
};
// the steady centre of a unit's main body, for things that ride on it (the shield bubble): measured once per sprite set
// on its standing frame, using the median of its solid pixels (wings, weapons and tails barely move a median), so it
// doesn't jump about as wings flap or poses change
G.bodyCenter = (spr, f) => { const f0 = (spr && (spr.walk && spr.walk[0] || spr.idle && spr.idle[0])) || f; if (!f0) return { cx: 0, cy: -10, r: 10 }; if (f0._bc) return f0._bc;
  const w = f0.c.width, hh = f0.c.height; let d = null; try { d = f0.c.getContext('2d').getImageData(0, 0, w, hh).data; } catch (e) { /* unreadable */ }
  if (!d) return (f0._bc = { cx: 0, cy: -f0.ay / 2, r: f0.ay / 2 });
  const xs = [], ys = []; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) { xs.push(x); ys.push(y); }
  if (!xs.length) return (f0._bc = { cx: 0, cy: -f0.ay / 2, r: f0.ay / 2 });
  const med = (a) => { const b = a.slice().sort((p, q) => p - q); return b[b.length >> 1]; }, mx = med(xs), my = med(ys);
  const ds = xs.map((x, i) => Math.hypot(x - mx, ys[i] - my)).sort((p, q) => p - q), r = ds[Math.floor(ds.length * 0.85)] || 8; // the body, not the wingtips
  return (f0._bc = { cx: mx - f0.ax, cy: my - f0.ay, r }); };
// a force-field bubble: clear in the middle, a faint blue tint thickening toward the rim (like looking through a soap bubble's
// edge), a bright rim, a glossy highlight and a slow shimmer band sweeping round it
G.forceField = (c, cx, cy, r, time, seed) => {
  const ph = time * 1.6 + (seed % 7), pulse = 1 + Math.sin(time * 3 + seed) * 0.025, R = r * pulse;
  c.save();
  const g = c.createRadialGradient(cx, cy, R * 0.35, cx, cy, R);
  g.addColorStop(0, 'rgba(140,200,255,0.03)'); g.addColorStop(0.72, 'rgba(140,200,255,0.09)'); g.addColorStop(0.93, 'rgba(160,215,255,0.26)'); g.addColorStop(1, 'rgba(190,230,255,0.42)');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  c.lineWidth = 1; c.strokeStyle = 'rgba(200,235,255,0.55)'; c.beginPath(); c.arc(cx, cy, R - 0.5, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.4; c.beginPath(); c.arc(cx, cy, R * 0.78, Math.PI * 1.08, Math.PI * 1.38); c.stroke(); // glossy highlight, top-left
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(Math.round(cx - R * 0.42), Math.round(cy - R * 0.52), 1, 1);
  c.strokeStyle = 'rgba(170,225,255,0.45)'; c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, R - 1.5, ph, ph + 0.7); c.stroke(); // shimmer sweeping round
  c.restore();
};
// ---------- throws (battle.js throwAct): the frame for each moment, the hand it leaves from, the weapon in flight ----------
// at = 'wind' asks for the windup frame (the release reads its hand); otherwise: windup → release (arm whipped through,
// hand empty) → back to normal. Rigs that draw pose.throw get set.throw = [windup, release] (js/art.js); the rest use
// their raised attack frame for the windup and the empty-handed (or follow-through) frame for the release.
G.hasUnarmed = (S) => { if (S._hu != null) return S._hu; const a = S.walk[0], b = S.unarmed && S.unarmed[0]; let n = 0;
  if (a && b && a !== b && a.c.width === b.c.width && a.c.height === b.c.height) { const da = a.c.getContext('2d').getImageData(0, 0, a.c.width, a.c.height).data, db = b.c.getContext('2d').getImageData(0, 0, b.c.width, b.c.height).data;
    for (let i = 3; i < da.length && n < 12; i += 4) if (Math.abs(da[i] - db[i]) > 40) n++; }
  return (S._hu = n >= 8); };
G.throwFrame = (u, at) => {
  const A = u.throwA, S = u.spr; if (!A || !S) return null;
  if (!at && A.done && (u.swing > 0 || u.moving)) return null; // a new blow or a step cuts the follow-through short
  const ph = at || (A.t < A.T1 ? 'wind' : A.t < A.T1 + A.T2 * 0.65 ? 'rel' : null); if (!ph) return null;
  if (A.style === 'arm') {
    if (S.throw) return S.throw[ph === 'wind' ? 0 : 1];
    if (ph === 'wind') return S.atk[0];
    return A.kind === 'weapon' && A.opt.unarm && G.hasUnarmed(S) ? S.unarmed[0] : S.atk[1];
  }
  if (A.style === 'scoop') { if (ph === 'wind') return !at && A.t < A.T1 * 0.4 ? S.walk[0] : S.atk[0]; return S.atk[1]; }
  return ph === 'wind' ? S.walk[0] : S.atk[0]; // 'head': nose down to the rock, then the toss
};
// the highest solid pixel of a frame (the front-most one in that row), relative to its feet anchor: a raised hand / weapon
G.topPoint = (f) => { if (f._tp) return f._tp; const w = f.c.width, h = f.c.height, d = f.c.getContext('2d').getImageData(0, 0, w, h).data; let r = [0, -f.ay * 0.8];
  out: for (let y = 0; y < h; y++) { let bx = -1; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) bx = x; if (bx >= 0) { r = [bx - f.ax - 1, y - f.ay + 2]; break out; } }
  return (f._tp = r); };
// the front-most solid pixel at chest height (a hand reaching forward / a raised fist), relative to the feet anchor
G.frontPoint = (f) => { if (f._fp) return f._fp; const w = f.c.width, h = f.c.height, d = f.c.getContext('2d').getImageData(0, 0, w, h).data, top = G.topPoint(f)[1] + f.ay;
  const y0 = Math.max(0, Math.round(top)), y1 = Math.min(h - 1, Math.round(top + (f.ay - top) * 0.55)); let bx = -1, by = y0;
  for (let y = y0; y <= y1; y++) for (let x = w - 1; x > bx; x--) if (d[(y * w + x) * 4 + 3] > 120) { bx = x; by = y; break; }
  return (f._fp = bx < 0 ? G.topPoint(f) : [bx - f.ax - 1, by - f.ay - 1]); };
// where a rock is held up for the throw: over the top if this frame raises the arms above the head, else in the front hand
G.holdPoint = (u, f, r = 2) => { const S = u.spr, tp = G.topPoint(f), w0 = S && S.walk ? G.topPoint(S.walk[0]) : tp;
  return tp[1] < w0[1] - 2 ? [tp[0] - 1, tp[1] - r * 0.5] : G.frontPoint(f); };
// the unit's own weapon as a picture (the pixels its armed frame has and its empty-handed frame lacks: the largest
// connected piece), centred on itself, with the direction of its tip (for spears flying point-first)
G.weaponImg = (u) => { const S = u.spr; if (!S || S._wimg !== undefined) return S && S._wimg; S._wimg = null;
  if (!G.hasUnarmed(S)) return null;
  const a = S.walk[0], b = S.unarmed[0], w = a.c.width, h = a.c.height, da = a.c.getContext('2d').getImageData(0, 0, w, h).data, db = b.c.getContext('2d').getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const j = i * 4; if (da[j + 3] > 60 && (Math.abs(da[j + 3] - db[j + 3]) > 40 || Math.abs(da[j] - db[j]) + Math.abs(da[j + 1] - db[j + 1]) + Math.abs(da[j + 2] - db[j + 2]) > 60)) m[i] = 1; }
  let best = null; const seen = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (m[i] && !seen[i]) { const q = [i], px = []; seen[i] = 1; while (q.length) { const k = q.pop(); px.push(k); const x = k % w, y = (k / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const n = yy * w + xx; if (m[n] && !seen[n]) { seen[n] = 1; q.push(n); } } }
    if (!best || px.length > best.length) best = px; }
  if (!best || best.length < 5) return null;
  let x0 = w, y0 = h, x1 = 0, y1 = 0, mx = 0, my = 0; for (const k of best) { const x = k % w, y = (k / w) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); mx += x; my += y; }
  mx /= best.length; my /= best.length; let sxx = 0, syy = 0, sxy = 0; for (const k of best) { const x = k % w - mx, y = ((k / w) | 0) - my; sxx += x * x; syy += y * y; sxy += x * y; }
  let ax = 0.5 * Math.atan2(2 * sxy, sxx - syy); if (Math.sin(ax) > 0.05 || (Math.abs(Math.sin(ax)) <= 0.05 && Math.cos(ax) < 0)) ax += Math.PI; // the tip: the upper (else front) end
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d'), im = g.createImageData(cw, ch);
  for (const k of best) { const x = k % w, y = (k / w) | 0, o = ((y - y0) * cw + (x - x0)) * 4, j = k * 4; im.data[o] = da[j]; im.data[o + 1] = da[j + 1]; im.data[o + 2] = da[j + 2]; im.data[o + 3] = da[j + 3]; }
  g.putImageData(im, 0, 0);
  return (S._wimg = { c: cv, cx: mx - x0, cy: my - y0, axis: ax, len: Math.max(cw, ch) }); };
G.POLE_RE = /spear|lance|pike|pitchfork|trident|javelin|halberd|glaive|harpoon/;
// a rock held in the hand / jaws while winding up (drawn in the unit's own transformed space, facing right)
G.heldRock = (c, u, f) => { const A = u.throwA; if (!A || A.done || A.style === 'arm') return;
  const r = Math.max(2, Math.min(3.6, (u.rad || 6) * 0.3)); let x, y;
  if (A.style === 'scoop' && A.t < A.T1 * 0.4) { x = (u.rad || 6) * 0.7; y = -r; if (A.t < A.T1 * 0.15) return; } // on the ground in front, then up it comes
  else if (f.hand) [x, y] = f.hand; else if (A.style === 'head' && f.face) { x = f.face.x - f.ax + f.face.r * 0.8; y = f.face.y - f.ay + f.face.r * 0.4; } else [x, y] = G.holdPoint(u, f, r);
  G.drawPebble(c, x, y, r, A.t * 3); };
G.drawPebble = (c, x, y, r, a) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(a || 0);
  c.fillStyle = '#2e2a28'; c.beginPath(); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, k = r * (0.85 + ((i * 7) % 3) * 0.1) + 0.8; c.lineTo(Math.cos(t) * k, Math.sin(t) * k * 0.85); } c.fill();
  c.fillStyle = '#7a7470'; c.beginPath(); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, k = r * (0.85 + ((i * 7) % 3) * 0.1); c.lineTo(Math.cos(t) * k, Math.sin(t) * k * 0.85); } c.fill();
  c.fillStyle = '#aaa49c'; c.fillRect(-r * 0.6, -r * 0.6, Math.max(1, r * 0.7), Math.max(1, r * 0.5)); c.fillStyle = '#4e4844'; c.fillRect(r * 0.1, r * 0.15, Math.max(1, r * 0.5), Math.max(1, r * 0.4)); c.restore(); };
// a thrown weapon in flight: the unit's own weapon art tumbling end over end (spears fly point-first), else a drawn one by kind
G.drawThrownWeapon = (ctx, p, x, y) => {
  const s = Math.min(1, p.t / p.T), vx = p.tx - p.sx, vy = (p.ty - p.sy) - ((p.tz - p.sz) + p.arc * 4 * (1 - 2 * s)), dir = p.dir || Math.sign(vx) || 1, pole = G.POLE_RE.test(p.weapon || '');
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (dir < 0) ctx.scale(-1, 1);
  const va = Math.atan2(vy, vx * dir), im = p.img;
  if (im) { ctx.rotate(pole ? va - im.axis : p.t * 15 - im.axis); ctx.drawImage(im.c, -Math.round(im.cx), -Math.round(im.cy)); }
  else { const k = p.weapon || p.wshape || '', L = (p.src && p.src.spr ? Math.max(6, Math.min(16, p.src.spr.h * 0.45)) : 8) * (p.wshape ? 0.6 : 1);
    ctx.rotate(pole ? va : p.t * 15);
    if (pole) { ctx.fillStyle = '#8a6a44'; ctx.fillRect(-L, -0.5, L * 1.6, 1.2); ctx.fillStyle = '#d8dce4'; ctx.fillRect(L * 0.6, -1, 3, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(L * 0.6 + 2, -0.5, 1, 1); }
    else if (/axe|cleaver|hatchet/.test(k)) { ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-L * 0.5, -0.6, L, 1.4); ctx.fillStyle = '#c8ccd4'; ctx.fillRect(L * 0.3, -3, 3, 5); ctx.fillStyle = '#eef0f4'; ctx.fillRect(L * 0.3 + 2, -3, 1, 5); }
    else if (/club|mallet|hammer|mace|staff|torch/.test(k)) { ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-L * 0.5, -0.8, L, 1.8); ctx.fillStyle = '#4a3220'; ctx.fillRect(L * 0.3, -2, 3, 4); }
    else { const bl = /shank|dagger|knife/.test(k) ? L * 0.55 : L; ctx.fillStyle = '#c8ccd4'; ctx.fillRect(-bl * 0.2, -0.6, bl * 0.75, 1.5); ctx.fillStyle = '#eef0f4'; ctx.fillRect(-bl * 0.2, -0.6, bl * 0.75, 0.6); ctx.fillStyle = '#a07a30'; ctx.fillRect(-bl * 0.25, -1.6, 1, 3.4); ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-bl * 0.5, -0.6, bl * 0.25, 1.5); } }
  ctx.restore(); };
G.unitFrame = (u, time) => {
  if (u.throwA && !(u.alt > 6)) { const tf = G.throwFrame(u); if (tf) return tf; } // winding up / letting fly (battle.js throwAct)
  if (u.gulp && G.WurmFx && G.WurmFx.gulpFrame) { const gf = G.WurmFx.gulpFrame(u); if (gf) return gf; } // the wurm swallowing its catch (js/units/beasts.js)
  if (u.def.holeFight && u.swing > 0 && !(u.alt > 6)) return u.spr.atk[u.swing > 0.17 ? 0 : 1]; // the wurm: jaws flung open, then SNAP shut just as the bite lands
  const S = u.spr, fl = u.alt > 6 || u.z > 6, V = u.atkVar;
  if (S.fly && (fl || u.channel)) { const wp = (G.wingPhase(u, time) | 0) % 2;
    if (u.swing > 0 && S.flyShoot && (u.swingKind ? u.swingKind === 'shot' : u.def.ranged)) return S.flyShoot[wp]; // casting on the wing
    if (S.fly[2] && u.swing > 0) return (V && S.flyAtkV && S.flyAtkV[V]) || (wp && S.fly[3] ? S.fly[3] : S.fly[2]); // strikes and breath keep the wings beating
    return S.fly[wp]; }
  if (u.swing > 0) return S.shoot && (u.swingKind ? u.swingKind === 'shot' : u.def.ranged) ? S.shoot : ((V && S.atkV && S.atkV[V]) || S.atk)[u.swing > (u._lash ? 0.23 : 0.13) ? 0 : 1]; // alternate attacks (claw, tail, sweep...) picked per swing
  if (u.blockT > 0 && S.block) { const up = G.BLOCK_T - u.blockT > 0.07 && u.blockT > 0.1; return S.block[up ? 1 : 0][u.moving ? (u.anim | 0) % 4 : 0]; } // shield coming up / up / going down
  return (u.unarmed ? S.unarmed : S.walk)[(u.walkVis != null ? u.walkVis : u.moving) ? (u.anim | 0) % 4 : 0]; // walkVis: brief pauses hold the stride
};

// ---------- ropes, chains and whips: pixel-crisp, drawn 1 px at a time along the simulated points ----------
G.ROPE_COLS = { whip: { out: '#1e120c', a: '#7a4a2a', b: '#5a3420' }, chain: { out: '#18161c', a: '#c4c8d4', b: '#6a6e78' }, rope: { out: '#2a1e12', a: '#b8986a', b: '#8a6a44' } };
G.drawRope = (c, r, ox = 0, oy = 0, alpha = 1, taper = 0) => { // taper: the offset fades out along the first part of the rope (the hand moves, the rest follows by physics)
  const sp = r.s, n = r.n, X = r.x, Y = r.y, kind = sp.kind || 'rope', col = sp.colors || G.ROPE_COLS[kind] || G.ROPE_COLS.rope, w0 = sp.width || (kind === 'rope' ? 1 : 2);
  if (alpha < 1) c.globalAlpha = alpha;
  for (let pass = sp.glow ? -1 : 0; pass < 2; pass++) {
    let step = 0;
    if (pass === -1) c.globalAlpha = 0.22 * alpha;
    for (let i = 0; i < n; i++) {
      const f1 = taper ? Math.max(0, 1 - i / taper) : 1, f2 = taper ? Math.max(0, 1 - (i + 1) / taper) : 1, x1 = X[i] + ox * f1, y1 = Y[i] + oy * f1, x2 = X[i + 1] + ox * f2, y2 = Y[i + 1] + oy * f2, m = Math.max(1, Math.ceil(Math.abs(x2 - x1) > Math.abs(y2 - y1) ? Math.abs(x2 - x1) : Math.abs(y2 - y1)));
      for (let k = 0; k < m; k++, step++) {
        const t = k / m, px = Math.round(x1 + (x2 - x1) * t), py = Math.round(y1 + (y2 - y1) * t), along = (i + t) / n;
        const w = kind === 'whip' ? (along < 0.45 ? w0 : along < 0.8 ? Math.max(1, w0 - 1) : 1) : w0;
        if (pass === -1) { if (step % 2 === 0) { c.fillStyle = sp.glow; c.fillRect(px - 2, py - 2, w + 4, w + 4); } continue; }
        if (pass === 0) { c.fillStyle = col.out; c.fillRect(px - 1, py - 1, w + 2, w + 2); continue; }
        if (kind === 'chain') { const link = (step >> 1) & 1; c.fillStyle = link ? col.a : col.b; if (Math.abs(x2 - x1) > Math.abs(y2 - y1) ? link : !link) c.fillRect(px, py, w, w > 1 ? w - 1 : 1); else c.fillRect(px, py, w > 1 ? w - 1 : 1, w); }
        else { c.fillStyle = (step >> 1) & 1 ? col.a : col.b; c.fillRect(px, py, w, w); }
      }
    }
    if (pass === -1) c.globalAlpha = alpha;
  }
  // tip item
  const tx = Math.round(X[n] + ox), ty = Math.round(Y[n] + oy), dx = X[n] - X[n - 1], dy = Y[n] - Y[n - 1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, tk = sp.tipScale || 1;
  const px = (x, y, w, h, cc) => { c.fillStyle = cc; c.fillRect(Math.round(x), Math.round(y), w, h); };
  switch (sp.tip) {
    case 'hook': { // a barbed hook continuing the chain, curling back
      const L = 4 * tk, ex = tx + ux * L, ey = ty + uy * L, bx = ex - ux * 2.4 * tk - uy * 2.6 * tk, by = ey - uy * 2.4 * tk + ux * 2.6 * tk;
      for (const [cc, o] of [['#18161c', 1], [sp.hookC || '#dfe3ea', 0]]) { c.fillStyle = cc; for (let q = 0; q <= 1; q += 0.25) { c.fillRect(Math.round(tx + (ex - tx) * q) - o, Math.round(ty + (ey - ty) * q) - o, 1 + o * 2, 1 + o * 2); c.fillRect(Math.round(ex + (bx - ex) * q) - o, Math.round(ey + (by - ey) * q) - o, 1 + o * 2, 1 + o * 2); } }
      px(bx, by, 1, 1, '#ffffff'); break; }
    case 'censer': { // a domed, perforated censer hanging from its ring, fumes glowing through the holes
      const pc = sp.potC || '#8a7a4a', hi = sp.potH || '#c8b070', fu = sp.fumeC || '#9aff6a';
      px(tx - 1, ty - 1, 3, 2, '#18161c'); px(tx, ty, 1, 1, hi);                 // ring
      px(tx - 2, ty + 1, 5, 5, '#18161c'); px(tx - 3, ty + 3, 7, 3, '#18161c'); // outline: dome + wider bowl
      px(tx - 1, ty + 2, 3, 1, hi); px(tx - 2, ty + 3, 5, 2, pc); px(tx - 1, ty + 5, 3, 1, pc);
      px(tx - 1, ty + 3, 1, 1, fu); px(tx + 1, ty + 3, 1, 1, fu); px(tx, ty + 4, 1, 1, fu); break; }
    case 'lantern': { // a soul lantern: cage + glowing core
      c.globalAlpha = 0.3 * alpha; px(tx - 4, ty - 1, 8, 8, sp.lampC || '#7affe0'); c.globalAlpha = alpha;
      px(tx - 2, ty, 5, 6, '#18161c'); px(tx - 1, ty + 1, 3, 4, sp.lampC || '#7affe0'); px(tx, ty + 2, 1, 2, '#ffffff'); break; }
    case 'charm': px(tx - 2, ty, 4, 4, '#18161c'); px(tx - 1, ty + 1, 2, 2, sp.charmC || '#e8dcc0'); px(tx - 1, ty + 2, 1, 1, '#3a2a1a'); break;
    case 'stone': px(tx - 1, ty - 1, 3, 3, '#18161c'); px(tx, ty, 1, 1, '#9a9aa0'); break;
    case 'spike': px(tx - 3, ty - 3, 6, 6, '#18161c'); px(tx - 2, ty - 2, 4, 4, '#8a8e98'); px(tx - 2, ty - 2, 2, 2, '#c8ccd4'); px(tx - 4, ty, 1, 1, '#c8ccd4'); px(tx + 3, ty, 1, 1, '#c8ccd4'); px(tx, ty - 4, 1, 1, '#c8ccd4'); px(tx, ty + 3, 1, 1, '#c8ccd4'); break;
  }
  if (r.crack > 0) { px(tx - 2, ty, 5, 1, '#ffffff'); px(tx, ty - 2, 1, 5, '#ffffff'); if (sp.embers) { px(tx - 1, ty - 1, 3, 3, '#fff6c0'); } }
  c.globalAlpha = 1;
};

// ---------- render ----------
// ---------- overhead status / buff icons: 7×7 pixel glyphs on a 9×9 tile (green rim = buff, red rim = debuff) ----------
// letters are colours; a stat buff gets a small ▲ in the corner, a debuff a ▼, so "attack up" and "attack down" differ
const ICON_COL = { w: '#eef2fa', s: '#9aa8c0', S: '#d4def2', g: '#ffc531', b: '#8a5a32', B: '#c89060', y: '#ffe04a', Y: '#fff6b0', o: '#ff7a1a', O: '#ffb040',
  r: '#e8384a', R: '#ff8a9a', p: '#ff7ad8', c: '#9ae4ff', C: '#e8f8ff', G: '#5adc6a', l: '#b8ff6a', a: '#d8ff3a', k: '#1a1014', v: '#c080ff', t: '#6ad8ff' };
const ICON_GLYPH = {
  sword: ['.....ww', '....www', '...www.', '.gww...', '..g....', '.b.g...', 'b......'],
  shield: ['.sssss.', 'sSSSSSs', 'sSSgSSs', 'sSggqSs', '.sSgSs.', '..sSs..', '...s...'],
  fast: ['YYYYYYY', '.yyyyy.', '..yyy..', '...y...', '..y.y..', '.yyyyy.', 'YYYYYYY'],
  boot: ['..BB...', 't.BB...', '..BB...', 'ttBBB..', '..BBBBB', 't.bbbbb', '.......'],
  regen: ['..GGG..', '..GwG..', 'GGGwGGG', 'GwwwwwG', 'GGGwGGG', '..GwG..', '..GGG..'],
  fang: ['...r...', '..rrr..', '.rrrrr.', '.rRrrr.', 'rrrrrrr', '.rrrrr.', '..rrr..'],
  flame: ['...o...', '..oo...', '..ooo.o', '.oOoooo', '.oOYOo.', '.oOYOo.', '..ooo..'],
  poison: ['...l...', '..lll..', '.lllll.', '.lCGll.', 'lGGGGGl', '.GGGGG.', '..GGG..'],
  snow: ['...c...', '.c.c.c.', '..ccc..', 'cccCccc', '..ccc..', '.c.c.c.', '...c...'],
  ice: ['ccccccc', 'cCCcccc', 'cCccctc', 'cccccct', 'ccctcct', 'ctccctt', 'ccccccc'],
  bolt: ['....y..', '...yy..', '..yy...', '.yyyyy.', '...yy..', '..yy...', '..y....'],
  acid: ['..a....', '.aaa.a.', '.aaa...', 'aaaaa..', 'aaaaa.a', '.aaa...', '.......'],
  stun: ['.y...y.', 'yYy.yYy', '.y...y.', '...y...', '..yYy..', '...y...', '.......'],
  charm: ['.pp.pp.', 'ppRpppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...', '.......'],
  skull: ['.wwwww.', 'wwwwwww', 'wkwwwkw', 'wwwwwww', '.wwkww.', '.w.w.w.', '.......'],
  aura: ['B......', 'BGGGGG.', 'BGlllG.', 'BGGGGG.', 'BGGG...', 'B......', 'B......'], // a little banner: a Support ally's aura
};
ICON_COL.q = '#fff6b0';
const iconCache = new Map();
G.statusIcon = (key, pol) => { // pol: 1 buff (green rim, ▲), -1 debuff (red rim, ▼), 0 status (red rim)
  const ck = key + pol; let cv = iconCache.get(ck); if (cv) return cv;
  const [c, g] = G.Art.canvas(9, 9), rim = pol > 0 ? '#3ee070' : pol < 0 ? '#ff4a5a' : '#b84ad8'; // buff green · stat debuff red · affliction purple
  g.fillStyle = '#0a0608'; g.fillRect(0, 0, 9, 9); g.fillStyle = rim; g.fillRect(0, 0, 9, 1); g.fillRect(0, 8, 9, 1); g.fillRect(0, 0, 1, 9); g.fillRect(8, 0, 1, 9);
  g.fillStyle = '#1c1220'; g.fillRect(1, 1, 7, 7);
  (ICON_GLYPH[key] || []).forEach((row, y) => { for (let x = 0; x < 7; x++) { const ch = row[x]; if (ch !== '.' && ICON_COL[ch]) { g.fillStyle = ICON_COL[ch]; g.fillRect(1 + x, 1 + y, 1, 1); } } });
  if (pol && (key === 'sword' || key === 'shield' || key === 'fast' || key === 'boot')) { // ▲ / ▼ in the bottom-right corner
    g.fillStyle = '#0a0608'; g.fillRect(5, 5, 4, 4); g.fillStyle = pol > 0 ? '#5aff7a' : '#ff5a5a';
    if (pol > 0) { g.fillRect(7, 6, 1, 1); g.fillRect(6, 7, 3, 1); } else { g.fillRect(6, 6, 3, 1); g.fillRect(7, 7, 1, 1); }
  }
  iconCache.set(ck, c); return c;
};
// every timed effect on a unit, in a fixed order so the row never shuffles: buffs first, then afflictions
G.unitIcons = (u) => {
  const out = [], st = u.status || {}; let atk = 1, arm = 0, aspd = 1, spd = 1, hot = false, ls = false;
  let aura = false;
  for (const b of u.buffs || []) { if (b.aura) { aura = true; continue; } /* trait auras get their own banner icon */ if (b.k === 'atk') atk *= b.v; else if (b.k === 'armor') arm += b.v; else if (b.k === 'aspd') aspd *= b.v; else if (b.k === 'spd') spd *= b.v; else if (b.k === 'hot') hot = true; else if (b.k === 'ls') ls = true; }
  if (atk > 1.01) out.push(['sword', 1]); if (arm > 0) out.push(['shield', 1]); if (aspd > 1.01) out.push(['fast', 1]); if (spd > 1.01) out.push(['boot', 1]);
  if (hot) out.push(['regen', 1]); if (ls) out.push(['fang', 1]); if (aura) out.push(['aura', 1]);
  if (atk < 0.99) out.push(['sword', -1]); if (arm < 0) out.push(['shield', -1]); if (aspd < 0.99) out.push(['fast', -1]); if (spd < 0.99) out.push(['boot', -1]);
  if (u.burn > 0) out.push(['flame', 0]); if (st.poison) out.push(['poison', 0]); if (st.frozen > 0) out.push(['ice', 0]); else if (st.frost) out.push(['snow', 0]);
  if (st.shock > 0) out.push(['bolt', 0]); if (st.acid) out.push(['acid', 0]); if (u.stun > 0 && !(st.frozen > 0) && !(st.jolt > 0)) out.push(['stun', 0]);
  if (u.charm) out.push(['charm', 0]); if (u.zombie) out.push(['skull', 0]);
  if ((u.held || u.fall) && !(u.stun > 0)) out.push(['stun', 0]); // grabbed / carried / dropped: helpless
  return out;
};
// how far a frame's head reaches above its feet: the first row (from the top) with at least 3 solid pixels, so a thin
// spear shaft or antenna doesn't count. Measured once per frame and kept on it
G.headH = (f) => {
  if (!f) return 20; if (f._hd != null) return f._hd;
  let top = 0; const c = f.c;
  try { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    out: for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60 && ++n >= 3) { top = y; break out; } } } catch (e) { top = 0; }
  return (f._hd = Math.max(6, (f.ay || c.height) - top));
};
// where a frame's feet touch the ground: the solid runs along its bottom few rows, as x offsets from the anchor (facing
// right). A biped gives two, a beast up to four; a robe or a coiled tail gives one. Measured once per frame
G.footXs = (f) => {
  if (!f) return [0]; if (f._ft) return f._ft;
  const c = f.c, out = [];
  try { const w = c.width, h = c.height, ay = Math.min(h, Math.round(f.ay || h)), d = c.getContext('2d').getImageData(0, Math.max(0, ay - 4), w, Math.min(4, ay)).data, rows = Math.min(4, ay);
    const col = new Uint8Array(w); for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) col[x] = 1;
    const runs = []; for (let x = 0; x < w;) { if (!col[x]) { x++; continue; } let e = x; while (e + 1 < w && (col[e + 1] || (e + 2 < w && col[e + 2]))) e++; runs.push([x, e]); x = e + 1; }
    const feet = runs.filter(([a, b]) => b - a + 1 <= Math.max(9, w * 0.3)); // a dragging tail or a long hem isn't a foot
    for (const [a, b] of feet.length ? feet : runs) out.push((a + b) / 2 - (f.ax || 0)); } catch (e) { /* no pixels to read */ }
  return (f._ft = out.length ? out : [0]);
};
// what an overhead icon means for this unit right now (hover / hold one to read it)
G.statusInfo = (u, k, pol) => {
  const pct = (v) => Math.round(Math.abs(v - 1) * 100), st = u.status || {}, bs = u.buffs || [];
  const prod = (key) => bs.filter((b) => b.k === key && !b.aura).reduce((m, b) => m * b.v, 1), prod2 = (key) => bs.filter((b) => b.k === key && b.aura).reduce((m, b) => m * b.v, 1), sum = (key) => bs.filter((b) => b.k === key).reduce((m, b) => m + b.v, 0);
  const secs = (t) => (t > 0 ? ` (${t.toFixed(1)}s left)` : '');
  const left = (key) => { const ts = bs.filter((b) => b.k === key).map((b) => b.t || 0); return ts.length ? secs(Math.max(...ts)) : ''; };
  const troll = /troll/.test((u.def && u.def.id) || ''), R = G.STATUS_RULES || {}, fireRes = Math.max(0, Math.min(1, (u.resist && u.resist.fire) || u.fireRes || 0));
  const I = {
    'sword1': ['Attack up', `Deals ${pct(prod('atk'))}% more damage${left('atk')}.`],
    'sword-1': ['Attack down', `Deals ${pct(prod('atk'))}% less damage${left('atk')}.`],
    'shield1': ['Shielded', `+${Math.round(sum('armor'))} armor: a force field soaks up more of every hit${left('armor')}.`],
    'shield-1': ['Armor broken', `${Math.round(sum('armor'))} armor: every hit lands harder${left('armor')}.`],
    'fast1': ['Frenzy', `Attacks ${pct(prod('aspd'))}% faster${left('aspd')}.`],
    'fast-1': ['Sluggish', `Attacks ${pct(prod('aspd'))}% slower${left('aspd')}.`],
    'boot1': ['Swift', `Moves ${pct(prod('spd'))}% faster${left('spd')}.`],
    'boot-1': ['Hobbled', `Moves ${pct(prod('spd'))}% slower${left('spd')}.`],
    'regen1': ['Regenerating', `Heals a little every moment${left('hot')}.`],
    'fang1': ['Lifesteal', `Heals for part of the damage it deals${left('ls')}.`],
    'flame0': ['Burning', `On fire: the fiercest damage over time, ${R.burnPct ? ((R.burnFlat + u.maxhp * R.burnPct + (u.burnDps || 0)) * (1 - fireRes)).toFixed(1) : 'a lot of'} damage a second${secs(u.burn)}.${troll ? ' A burning troll heals 50% less.' : ''}`],
    'poison0': ['Poisoned', st.poison ? `Takes ${(st.poison.dps * st.poison.n).toFixed(1)} poison damage a second and its attacks are ${Math.round((R.poisonWeak ? R.poisonWeak[Math.min(3, st.poison.n || 1)] : 0.2) * 100)}% weaker${st.poison.n > 1 ? ` (${st.poison.n} doses)` : ''}${secs(st.poison.t)}.` : 'Takes poison damage over time and its attacks are weaker.'],
    'snow0': ['Chilled', `Frost slows it: moves and attacks 40% slower${st.frost ? secs(st.frost.t) : ''}.`],
    'ice0': ['Frozen', `Frozen solid: can't move or attack, and takes 50% more damage while frail. Fliers drop to the ground${secs(st.frozen)}.`],
    'bolt0': ['Shocked', `Jolted by lightning (a brief stun), then it builds mana at half the usual rate${secs(st.shock)}.`],
    'acid0': ['Acid', `Eaten by acid: takes ${st.acid ? st.acid.dps.toFixed(1) + ' acid damage a second' : 'acid damage over time'} and moves ${Math.round((1 - (R.acidSlow || 0.7)) * 100)}% slower${st.acid ? secs(st.acid.t) : ''}.${troll ? ' An acid-burned troll heals 50% less.' : ''}`],
    'stun0': (u.held || u.fall) && !(u.stun > 0) ? ['Helpless', 'Grabbed or dropped from the sky: can\'t act until it lands.'] : ['Stunned', `Can't move or attack${secs(u.stun)}.`],
    'charm0': ['Charmed', `Bewitched: fights for the other side${u.charm ? secs(u.charm.t) : ''}.`],
    'aura1': ['Support aura', `A nearby Support ally${u.auraBy && u.auraBy.def ? ' (' + u.auraBy.def.name + ')' : ''} speeds its attacks by ${pct(prod2('aspd'))}%${bs.some((b) => b.aura && b.k === 'armor') ? ' and gives +' + Math.round(bs.filter((b) => b.aura && b.k === 'armor').reduce((m, b) => m + b.v, 0)) + ' armor' : ''}. (The Support class trait: allies take only the strongest aura near them.)`],
    'skull0': ['Undead thrall', 'Raised from the dead to fight on: weaker than it was in life.'],
  }[k + pol] || [k, ''];
  return { name: I[0], desc: I[1], col: pol > 0 ? '#5aff7a' : pol < 0 ? '#ff6a7a' : '#d090ff', k, pol };
};
// health-bar frames. Ours are bezelled metal by tier (copper · silver · gold) with little end studs, and a crest on top
// from silver up; a mythic's is red. Enemies keep a plain dark rim, and a boss's bar has a small skull at its left end
const BAR_METAL = { 1: ['#f0b47a', '#b87333', '#5a3012'], 2: ['#f8fbff', '#a9b4c4', '#4a5262'], 3: ['#fff3a8', '#dcaa2c', '#6a4a0a'], m: ['#ffb0bc', '#d42a42', '#560818'] };
const SKULL_PX = ['.wwwww.', 'wwwwwww', 'wkkwkkw', 'wkkwkkw', 'wwwkwww', '.wwwww.', '.w.w.w.'];
function barFrame(ctx, u, x, y, w, h, boss) {
  const K = '#0a0608';
  if (u.team !== 0 || u.summoned) { ctx.fillStyle = K; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); }
  else {
    const myth = u.def.rarity === 'mythic', tier = Math.max(1, Math.min(3, u.card.tier || 1)), [lt, md, dk] = BAR_METAL[myth ? 'm' : tier];
    ctx.fillStyle = K; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); // outline
    ctx.fillStyle = md; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); // the metal band (the bar fills its middle)
    ctx.fillStyle = lt; ctx.fillRect(x - 1, y - 1, w + 1, 1); ctx.fillRect(x - 1, y - 1, 1, h + 1); // lit top and left edges
    ctx.fillStyle = dk; ctx.fillRect(x, y + h, w + 1, 1); ctx.fillRect(x + w, y, 1, h + 1); // shaded bottom and right edges
    for (const ex of [x - 4, x + w + 2]) { // end studs: small bevelled caps
      ctx.fillStyle = K; ctx.fillRect(ex - 1, y - 2, 4, h + 4); ctx.fillStyle = md; ctx.fillRect(ex, y - 1, 2, h + 2);
      ctx.fillStyle = lt; ctx.fillRect(ex, y - 1, 1, 1); ctx.fillStyle = dk; ctx.fillRect(ex + 1, y + h, 1, 1); }
    if (tier >= 2 || myth) { const cx = Math.round(x + w / 2); // the crest: a little peaked plate on top (a gem in it for gold and mythic)
      ctx.fillStyle = K; ctx.fillRect(cx - 3, y - 4, 7, 3); ctx.fillRect(cx - 1, y - 5, 3, 1);
      ctx.fillStyle = md; ctx.fillRect(cx - 2, y - 3, 5, 2); ctx.fillRect(cx - 1, y - 4, 3, 1); ctx.fillStyle = lt; ctx.fillRect(cx - 1, y - 4, 1, 1); ctx.fillRect(cx - 2, y - 3, 1, 1);
      if (tier >= 3 || myth) { ctx.fillStyle = myth ? '#fff0f2' : '#e8243e'; ctx.fillRect(cx, y - 3, 1, 1); } }
  }
  if (boss) { const sx = x - 12, sy = Math.round(y + h / 2) - 4; // the boss's skull at the bar's left end
    ctx.fillStyle = K; ctx.fillRect(sx - 1, sy - 1, 9, 9);
    SKULL_PX.forEach((row, ry) => { for (let rx = 0; rx < 7; rx++) { const ch = row[rx]; if (ch === '.') continue; ctx.fillStyle = ch === 'k' ? '#2a0a10' : '#ece4d4'; ctx.fillRect(sx + rx, sy + ry, 1, 1); } });
    ctx.fillStyle = '#ff3a4a'; ctx.fillRect(sx + 1, sy + 3, 1, 1); ctx.fillRect(sx + 4, sy + 3, 1, 1); } // red-lit eyes
}
G.drawBattle = (ctx, B, time, opts = {}) => {
  const T = B.T; B.iconHits = []; // where each overhead icon was drawn this frame (world space), for hover / hold
  ctx.save();
  if (B.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * B.shake), Math.round((Math.random() - 0.5) * B.shake));
  T.drawGround(ctx, time);
  // decals
  for (const d of B.decals) {
    if (d.k === 'chunk') { ctx.fillStyle = d.c; ctx.fillRect(d.x | 0, d.y | 0, d.w, d.h); }
    else if (d.k === 'arrow') { ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - Math.cos(d.a) * 4, d.y - 3); ctx.stroke(); }
    else if (d.k === 'dead') { const r = d.r; ctx.save(); ctx.translate(d.x | 0, d.y | 0); if (d.face < 0) ctx.scale(-1, 1); ctx.drawImage(r.c, r.ox, r.oy); ctx.restore(); }
    else if (d.k === 'corpse') { const c = G.corpseOf(d.u.spr); ctx.save(); ctx.translate(d.x | 0, d.y | 0); if (d.face < 0) ctx.scale(-1, 1); ctx.drawImage(c.c, -c.c.width * 0.6 | 0, -c.c.height + 2); ctx.restore(); }
  }
  if (B.groundFx && B.groundFx.length) B.groundFx = B.groundFx.filter((g) => g.draw(ctx, B.time, time) !== false); // spell circles, clouds: on the ground, under everyone
  for (const it of B.items) { // a thrown weapon lying where it fell (the thrower's own, laid flat), fading after a few seconds
    const age = it.t != null ? B.time - it.t : 0, al = Math.max(0, Math.min(1, 5 - age)), im = it.owner && G.weaponImg ? G.weaponImg(it.owner) : null; if (al <= 0) continue; ctx.globalAlpha = al;
    if (im) { ctx.save(); ctx.translate(Math.round(it.x), Math.round(it.y - 1)); if ((it.x * 7 | 0) % 2) ctx.scale(-1, 1); ctx.rotate(-im.axis + 0.12); ctx.drawImage(im.c, -Math.round(im.cx), -Math.round(im.cy)); ctx.restore(); }
    else { ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(it.x - 3, it.y); ctx.lineTo(it.x + 3, it.y - 1); ctx.stroke(); }
    if (age < 1.2 && (time * 4 | 0) % 2) { ctx.fillStyle = '#fff'; ctx.fillRect(it.x | 0, (it.y - 3) | 0, 1, 1); } ctx.globalAlpha = 1; }
  // team rings + flyer shadows
  for (const u of B.units) if (u.alive) {
    if (u.gone === 'burrow') { // moving dirt mound
      if (u.def.holeFight) { // the wurm's bulge: a heaving hump of earth at the head of its tunnel, clods tumbling off it
        if (u.dive) continue; // (still pouring itself into its new hole: drawn as the arch)
        const col = u._trail && u._trail.colAt ? u._trail.colAt(u.x, u.y + 12) : T.dirtCol ? T.dirtCol() : [110, 80, 55], sh = (m) => `rgb(${Math.min(255, col[0] * m) | 0},${Math.min(255, col[1] * m) | 0},${Math.min(255, col[2] * m) | 0})`, hv = 1 + Math.sin(time * 14 + u.anim) * 0.12;
        const bump = (cx, cy, rx, ry, c2) => { ctx.fillStyle = c2; for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) { const q = 1 - (dy / ry) ** 2; if (q <= 0) continue; const w = rx * Math.sqrt(q); ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), Math.max(1, Math.round(w * 2)), 1); } };
        bump(u.x, u.y + 1, 10, 4.2 * hv, sh(0.5)); bump(u.x, u.y - 0.5, 8.5, 3.6 * hv, sh(0.85)); bump(u.x - 1, u.y - 2.5 * hv, 5, 1.6, sh(1.15));
        ctx.fillStyle = sh(0.4); for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(u.x - 6 + k * 4 + Math.sin(time * 9 + k) * 1.5), Math.round(u.y - 1 - (k % 2)), 1, 2); // cracks
        continue; }
      const r = Math.max(5, u.rad * 0.8); ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.ellipse(u.x, u.y, r, r * 0.45, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a5a40'; ctx.beginPath(); ctx.ellipse(u.x - 1, u.y - 2, r * 0.7, r * 0.3, 0, 0, 7); ctx.fill(); continue;
    }
    if (u.gone) continue;
    if (u.def.holeFight && G.WurmFx) { G.WurmFx.hole(ctx, u.x, u.y, 'back', T.dirtCol ? T.dirtCol() : [110, 80, 55]); } // its burrow (the near lip is drawn over it, below)
    const fly = u.alt + u.z;
    if (!u.def.holeFight) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(u.x, u.y, u.rad * (fly > 4 ? 0.8 : 1), u.rad * 0.4, 0, 0, 7); ctx.fill(); } // (a burrow is its own shadow)
    if (u.invis > 0 && u.team === 1) continue;
    ctx.strokeStyle = u.team ? 'rgba(255,70,60,0.75)' : 'rgba(70,140,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(u.x, u.y, u.rad + 1.5, u.rad * 0.45 + 1, 0, 0, 7); ctx.stroke();
  }
  // y-sorted world
  const list = T.drawables(time);
  for (const u of B.units) if (u.alive && !u.gone) list.push({ y: u.y + (u.alt > 6 ? 60 : 0), draw: (c) => drawUnit(c, u, time) });
  for (const u of B.units) if (u.alive && !u.gone && u.def.holeFight && G.WurmFx) list.push({ y: u.y + 0.5, draw: (c) => G.WurmFx.hole(c, u.x, u.y, 'front', T.dirtCol ? T.dirtCol() : [110, 80, 55]) }); // the burrow's near lip, over the wurm's base
  if (B.dying) for (const d of B.dying) list.push({ y: d.y - 0.5 + (d.alt > 6 ? 60 : 0), draw: (c) => drawDying(c, d) });
  if (B.sortFx && B.sortFx.length) { B.sortFx = B.sortFx.filter((o) => !(o.done && o.done(B.time))); for (const o of B.sortFx) list.push({ y: o.y, draw: (c) => o.draw(c, B.time, time) }); } // standing effects sorted into the field (the wurm's dive)
  list.sort((a, b) => a.y - b.y).forEach((o) => o.draw(ctx));
  if (B.airFx && B.airFx.length) B.airFx = B.airFx.filter((g) => g.draw(ctx, B.time, time) !== false); // spell light: pillars, beams, storms over the field
  if (B.ropes) for (const fr of B.ropes) if (!(fr.s.back && fr.u && fr.u.alive && !fr.u.gone)) G.drawRope(ctx, fr.r, 0, -(fr.z || 0), fr.fade ? Math.max(0, Math.min(1, fr.t / fr.fade)) : 1);
  // projectiles
  for (const p of B.proj) {
    const x = p.x, y = p.y - p.z;
    switch (p.kind) {
      case 'arrow': { const a = Math.atan2((p.ty - p.tz) - (p.sy - p.sz), p.tx - p.sx); ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6); ctx.stroke(); break; }
      case 'weapon': G.drawThrownWeapon(ctx, p, x, y); break; // the thrower's own weapon, tumbling (spears point-first)
      case 'boulder': { // scales with the thrower; a jagged, spinning rock with shading and dirt crumbs
        const r = p.size || Math.max(4, Math.min(9, ((p.src && p.src.rad) || 8) * 0.42)), sp = (p.t || 0) * 7;
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(sp);
        ctx.fillStyle = '#3e3630'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, k = r * (0.82 + ((i * 37) % 5) * 0.06); ctx.lineTo(Math.cos(a) * (k + 1), Math.sin(a) * (k + 1)); } ctx.fill();
        ctx.fillStyle = '#6a6058'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, k = r * (0.82 + ((i * 37) % 5) * 0.06); ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k); } ctx.fill();
        ctx.fillStyle = '#8a8078'; ctx.fillRect(-r * 0.55, -r * 0.6, r * 0.6, r * 0.45); ctx.fillStyle = '#4e463e'; ctx.fillRect(r * 0.1, r * 0.2, r * 0.5, r * 0.4);
        ctx.fillStyle = '#5a7a3a'; if (r > 5) ctx.fillRect(-r * 0.2, -r * 0.85, r * 0.5, 2); ctx.restore();
        break; }
      case 'web': if (G.SpiderQueen) G.SpiderQueen.drawWeb(ctx, p, x, y); break; // the Spider Queen's web shot (js/units/spiderqueen.js)
      case 'prop': if (G.Props) G.Props.drawProj(ctx, p, x, y); break; // a rock / log / trunk hurled by a giant (js/props.js)
      case 'rock': G.drawPebble(ctx, x, y, p.size || Math.max(2, Math.min(3.6, ((p.src && p.src.rad) || 6) * 0.3)) * (p.crit ? 1.3 : 1), p.t * 12 * (p.dir || 1)); break; // a tumbling stone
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
  if (B.sweepFx && B.sweepFx.length) G.drawSweeps(ctx, B); // big units' swarm sweeps: slash arcs, claw swipes, tail dust, slam cracks
  for (const r of B.rings) { ctx.globalAlpha = Math.min(1, r.t * 3); if (r.fill) { ctx.fillStyle = r.c; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.55, 0, 0, 7); ctx.fill(); } else { ctx.strokeStyle = r.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.5, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; }
  if (B.beams) for (const b of B.beams) { const k = Math.max(0, b.t / b.T);
    ctx.globalAlpha = 0.35 * k; ctx.strokeStyle = b.col; ctx.lineWidth = b.w * 2.4; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    ctx.globalAlpha = k; ctx.lineWidth = b.w; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, b.w * 0.35); ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); ctx.globalAlpha = 1; }
  for (const b of B.bolts) { for (const [w, c] of [[3, b.col || '#6a8aff'], [1, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); b.pts.forEach(([x, y], i) => { const jx = i && i < b.pts.length - 1 ? (Math.random() - 0.5) * 6 : 0; i ? ctx.lineTo(x + jx, y) : ctx.moveTo(x, y); }); ctx.stroke(); } }
  // bars
  // always just above the head (the top of the standing sprite, ignoring thin spear shafts and antennae), flyers at
  // their altitude; only when that would leave the view (under the title bar, B.viewTop) are they held at its edge
  for (const u of B.units) if (u.alive && !u.gone && !(u.invis > 0 && u.team === 1)) {
    const hb = G.headH(u.spr.walk[0]), large = u.big || hb > 34;
    const icons = G.unitIcons(u), per = 6, rows = Math.ceil(icons.length / per), boss = !!u.card.boss;
    const w = Math.max(12, Math.min(48, u.rad * 2 + 4)), x = (u.x - w / 2) | 0, hpH = large ? 3 : 2, mH = u.manaMax ? (large ? 2 : 1) : 0;
    let top = Math.round(u.y - u.alt - u.z - hb - 3 - hpH - (mH ? mH + 1 : 0) - (u.lift && G.Props ? G.Props.barLift(u) : 0)); // (a rock held overhead lifts it)
    if (B.viewTop != null) top = Math.max(top, Math.ceil(B.viewTop) + 3 + rows * 10 + (boss ? 11 : 0));
    const crest = u.team === 0 && !u.summoned && ((u.card.tier || 1) >= 2 || u.def.rarity === 'mythic') ? 2 : 0; // silver+ bars wear a crest on top
    if (u.hp < u.maxhp || boss || large) { // (large creatures always show theirs)
      const fw = Math.ceil(w * Math.max(0, u.hp) / u.maxhp);
      barFrame(ctx, u, x, top, w, hpH + (mH ? mH + 1 : 0), boss);
      ctx.fillStyle = u.team ? '#4a1418' : '#123a1c'; ctx.fillRect(x, top, w, hpH); // the lost part stays visible, dark
      ctx.fillStyle = u.team ? '#ff3e50' : '#3ee070'; ctx.fillRect(x, top, fw, hpH);
      ctx.fillStyle = u.team ? '#ff9aa4' : '#a8ffbc'; ctx.fillRect(x, top, fw, 1);
      if (mH) { const my = top + hpH + 1; ctx.fillStyle = '#16223a'; ctx.fillRect(x, my, w, mH); ctx.fillStyle = '#4aa8ff'; ctx.fillRect(x, my, Math.ceil(w * u.mana / u.manaMax), mH); }
    }
    // status and buff icons in rows of up to six above the bar, then the boss crown above them
    for (let r = 0; r < rows; r++) {
      const row = icons.slice(r * per, r * per + per), sx = Math.round(u.x - (row.length * 10 - 1) / 2), iy = top - 12 - crest - r * 10;
      row.forEach(([k, pol], i) => { ctx.drawImage(G.statusIcon(k, pol), sx + i * 10, iy); B.iconHits.push({ x: sx + i * 10, y: iy, k, pol, u }); });
    }
    if (boss) ctx.drawImage(G.icons.crown, (u.x - 5) | 0, top - 13 - crest - rows * 10, 10, 10);
  }
  ctx.textAlign = 'center';
  for (const t of B.texts) { ctx.globalAlpha = Math.min(1, t.t * 3); G.txt(ctx, t.s, t.x, t.y, t.c, 7 * t.sz, 'center'); ctx.globalAlpha = 1; }
  ctx.restore();

  function drawDying(c, d) {
    if (d.rag) { const a = d.age || 0; G.Ragdoll.draw(c, d.rag, { white: a < 0.08 ? 0.8 : 0 }); return; }
    const p = Math.min(1, d.t / d.T), f = d.ff || d.f, ea = (q) => q * q;
    if (d.alt > 0) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(d.x, d.y, d.rad * 0.7, d.rad * 0.3, 0, 0, 7); c.fill(); }
    c.save(); c.translate(Math.round(d.x), Math.round(d.y - d.alt)); if (d.face < 0) c.scale(-1, 1);
    let alpha = 1, darken = 0;
    if (d.alt > 0) c.rotate(d.spin); // nose dips as it drops
    else switch (d.body) {
      case 'biped': { const bb = G.bboxOf(f.c), oyE = -((d.sign > 0 ? bb.x1 - f.ax : f.ax - bb.x0) - 1);
        let k, ang, oy; if (p < 0.72) { k = ea(p / 0.72); ang = d.sign * Math.PI / 2 * k; oy = oyE * k; }
        else { const q = (p - 0.72) / 0.28, b = Math.sin(q * Math.PI); ang = d.sign * Math.PI / 2 * (1 - 0.07 * b); oy = oyE - b * (d.big ? 3 : 2); }
        c.translate(0, Math.round(oy)); c.rotate(ang); darken = p * 0.36; break; }
      case 'quad': case 'serpent': { let sy, sx = 1, rot;
        if (p < 0.3) { const q = p / 0.3; sy = 1 - 0.16 * q; rot = -0.06 * Math.sin(q * Math.PI); }
        else if (p < 0.82) { const q = Math.pow((p - 0.3) / 0.52, 1.6); sy = 0.84 - 0.26 * q; sx = 1 + 0.06 * q; rot = 0.1 * q; }
        else { const q = (p - 0.82) / 0.18; sy = 0.58 + 0.03 * Math.sin(q * Math.PI); sx = 1.06; rot = 0.1; }
        if (d.body === 'serpent') { rot = 0; sx = Math.min(sx, 1.02); sy = Math.max(sy, 0.55); }
        c.rotate(rot); c.scale(sx, sy); darken = p * 0.36; break; }
      case 'spider': { const bb = G.bboxOf(f.c), hh = bb.y1 - bb.y0;
        if (p < 0.5) { c.scale(1, 1 - 0.5 * (p / 0.5)); } else { const q = (p - 0.5) / 0.5; c.translate(0, -hh * 0.5 * q); c.scale(0.92 + 0.08 * (1 - q), -0.5 * q || -0.001); }
        darken = p * 0.36; break; }
      case 'blob': { const q = ea(Math.min(1, p / 0.7)); c.scale(1 + 0.22 * q, 1 - 0.62 * q); darken = p * 0.36; break; }
      case 'bones': { const q = ea(Math.min(1, p / 0.7)); c.translate((Math.random() - 0.5) * (1 - q), 0); c.scale(1 + 0.15 * q, 1 - 0.8 * q); alpha = 1 - Math.max(0, (p - 0.75) / 0.25); break; }
      case 'construct': { c.translate(0, Math.round(d.h * 0.3 * p)); c.scale(1 + 0.12 * p, 1 - 0.45 * p); alpha = 1 - p; break; }
      case 'spirit': { c.translate(0, -12 * p); c.scale(1 + 0.35 * p + Math.sin(p * 20) * 0.04, 1 + 0.15 * p); alpha = Math.pow(1 - p, 1.3); break; }
    }
    if (alpha < 1) c.globalAlpha = Math.max(0, alpha);
    c.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay));
    if (darken > 0) { c.globalAlpha = darken * alpha; c.drawImage(G.tintOf(f.c, d.mat === 'flesh' ? '#280606' : '#0a080c'), -Math.round(f.ax), -Math.round(f.ay)); }
    if ((d.age || 0) < 0.08) { c.globalAlpha = 0.8; c.drawImage(G.whiteOf(f.c), -Math.round(f.ax), -Math.round(f.ay)); }
    c.restore();
  }
  // a spinning attack: the weapon sweeps a full circle round the body (a crisp pixel arc on the ground-plane ellipse,
  // its near half in front of the body, its far half behind), a dust swirl turns at the feet and wind streaks whip round
  // where the weapon's tip is in a frame (the farthest-forward solid pixels), cached per frame canvas
  function tipOf(f) {
    const tipCache = G._tipCache || (G._tipCache = new WeakMap());
    let t = tipCache.get(f.c); if (t) return t;
    const W = f.c.width, H = f.c.height, d = f.c.getContext('2d').getImageData(0, 0, W, H).data; let x1 = -1;
    for (let x = W - 1; x >= 0 && x1 < 0; x--) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 60) { x1 = x; break; }
    let sy = 0, n = 0; for (let x = Math.max(0, x1 - 2); x <= x1; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 60) { sy += y; n++; }
    t = { r: Math.max(6, x1 - f.ax), h: Math.max(3, f.ay - (n ? sy / n : f.ay * 0.5)) }; tipCache.set(f.c, t); return t;
  }
  function spinFx(c, u, f, x, y, vf, th, time, front) {
    const tp = tipOf(f), reach = Math.max(8, Math.min(60, tp.r)), hw = Math.min(f.ay * 0.8, Math.max(4, tp.h)), flat = 0.32;
    const P = (a, r, h) => [x + vf * Math.cos(a) * r, y - h + Math.sin(a) * r * flat];
    if (u.spinTrail !== 0) { // the blade's trail: the last ~130 degrees of the sweep, brightest at the edge
      const n = Math.max(10, Math.round(reach * 1.6));
      for (let i = 0; i <= n; i++) { const q = i / n, a = th - 2.3 * (1 - q); if ((Math.sin(a) > 0) !== front) continue;
        const [px, py] = P(a, reach, hw), al = 0.15 + q * 0.8; // a solid crescent: bright edge, a softer band inside it
        c.globalAlpha = al; c.fillStyle = q > 0.9 ? '#ffffff' : '#eef2f8'; c.fillRect(Math.round(px), Math.round(py), 2, q > 0.5 ? 2 : 1);
        for (const [rk, ak] of [[0.82, 0.5], [0.64, 0.25]]) { const [ix, iy] = P(a, reach * rk, hw); c.globalAlpha = al * ak; c.fillStyle = '#c8d6ea'; c.fillRect(Math.round(ix), Math.round(iy), 1, 1); } }
    }
    for (let k = 0; k < 3; k++) { // wind streaks curling round, at a few heights
      const a0 = th * 1.15 + k * 2.1, h = hw * (0.35 + 0.45 * k), r = reach * (1.05 + 0.08 * k);
      for (let i = 0; i < 7; i++) { const a = a0 - i * 0.11; if ((Math.sin(a) > 0) !== front) continue; const [px, py] = P(a, r, h);
        c.globalAlpha = 0.32 * (1 - i / 7); c.fillStyle = '#ffffff'; c.fillRect(Math.round(px), Math.round(py), 1, 1); }
    }
    if (!front && u.alt + u.z < 3) { // dust swirl at the feet
      for (let i = 0; i < 24; i++) { const a = th * 0.8 + i * 0.262; if (i % 4 === 3) continue; const r = Math.max(7, reach * (0.7 + 0.3 * ((i % 4) / 3))), [px, py] = P(a, r, 0);
        c.globalAlpha = 0.6 - 0.12 * (i % 4); c.fillStyle = i % 2 ? '#e0d0a8' : '#c4ac7c'; c.fillRect(Math.round(px), Math.round(py), 3, 1); }
    }
    c.globalAlpha = 1;
  }
  function drawUnit(c, u, time) {
    const f = G.unitFrame(u, time), lvl = G.hurtLvl(u), mat = G.matOf(u.def);
    const bob = u.hover ? Math.sin(time * 3 + u.anim) * 2 : 0, grounded = u.alt < 4 && u.z < 2;
    const walkV = u.walkVis != null ? u.walkVis : u.moving; // brief pauses hold the stride (no stand/walk flicker)
    const limp = lvl >= 2 && walkV && grounded && mat !== 'spirit' ? ((u.anim | 0) % 2 ? 1 : 0) : 0;
    const fl = u.flinch > 0 ? Math.round(2 * Math.min(1, u.flinch / 0.1)) * (u.flinchDir || -u.face) : 0;
    const y = Math.round(u.y - u.alt - u.z + bob + limp), x = Math.round(u.x) + fl;
    const RL = f.ropes && u._ropes && !(u._ropeHide > B.time) ? f.ropes : null, ra = u.invis > 0 ? 0.25 : 1;
    // a rope is drawn shifted so its first point sits exactly on the hand of the frame being drawn
    const M = G.Motion ? G.Motion.pose(u, time, B) : null; // motion layer: gait bob, lean, wind-ups, turns (js/motion.js)
    const vf = G.Motion ? G.Motion.faceOf(u) : u.face, spinA = G.Motion ? G.Motion.spinOf(u) : null; // the facing as drawn (eases through turns), spin angle
    if (f.stacks && u.alive && B.time >= (u._smT || 0)) { // steam-walker smokestacks: puffs that rise, swell and roll with the wind, like the leaves
      u._smT = B.time + (u.moving ? 0.12 : 0.2); const sc = Math.max(1, f.c.width / 60);
      for (const [sx, sy] of f.stacks) { const [hx, hy] = M ? G.Motion.xf(u, sx, sy, time, B) : [sx, sy]; if (B.parts.length > 1300) break;
        B.parts.push({ k: 'p', x: x + vf * hx + (Math.random() - 0.5), y: u.y, z: u.y - (y + hy), vx: 0, vy: 0, vz: 11 + Math.random() * 6, life: 1.4 + Math.random() * 0.5, c: Math.random() < 0.5 ? '#9a9aa2' : '#b4b4bc', s: 1.6 * sc, g: 0, fade: 1, grow: 3.2, max: 5.5 * sc, wind: 16 }); } }
    const rope = (back) => { for (let i = 0; i < RL.length; i++) { const a = RL[i], r = u._ropes[i]; if (!a || !r || (!!a.s.back && !(r.lash && r.lash.t > 0.09)) !== back) continue; // a lashing whip comes round in front of the body
      const [hx, hy] = M ? G.Motion.xf(u, a.x - f.ax, a.y - f.ay, time, B) : [a.x - f.ax, a.y - f.ay];
      G.drawRope(c, r, x + vf * hx - r.x[0], y + hy - r.y[0], ra, Math.max(2, r.n * 0.35)); } };
    if (RL) rope(true);
    if (B.ropes.length) for (const fr of B.ropes) if (fr.u === u && fr.s.back) G.drawRope(c, fr.r, 0, -(fr.z || 0), (fr.fade ? Math.max(0, Math.min(1, fr.t / fr.fade)) : 1) * ra); // ability ropes held in the far hand
    if (spinA != null) spinFx(c, u, f, x, y, vf, spinA, time, false); // the far half of the sweep and the swirl, behind the body
    // a burrower bursting up out of its hole: it rises from below the ground line (clipped there) over the first moments
    const rise = u.riseT > 0 ? 1 - Math.pow(1 - Math.min(1, 1 - u.riseT / 0.34), 3) : 1, sinkPx = rise < 1 ? Math.round((1 - rise) * f.ay) : 0;
    if (sinkPx) { c.save(); c.beginPath(); c.rect(x - 400, y - 600, 800, 600); c.clip(); }
    c.save(); c.translate(x, y + sinkPx); if (vf < 0) c.scale(-1, 1);
    if (M) { if (M.dx || M.dy) c.translate(M.dx, M.dy); if (M.rot) c.rotate(M.rot); if (M.sx !== 1 || M.sy !== 1) c.scale(M.sx, M.sy); }
    if (lvl >= 2 && walkV && grounded && !u.big) c.rotate(lvl >= 3 ? 0.07 : 0.04); // hunched forward when badly hurt
    if (u.flinch > 0 && !u.big) { const k = Math.min(1, u.flinch / 0.1); c.scale(1 - 0.05 * k, 1 + 0.04 * k); }
    if (u.invis > 0) c.globalAlpha = 0.25 + Math.sin(time * 20) * 0.08;
    else if (mat === 'spirit' && lvl >= 2) c.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(time * (lvl >= 3 ? 17 : 9) + u.anim));
    // wounds are baked into a copy of the frame (blood, slashes, cracks, chips) and deepen at 70% / 45% / 20% HP
    const body = lvl ? G.woundOf(f.c, mat, lvl, mat === 'flesh' ? G.bloodOf(u.def) : null) : f.c;
    if (u.gulp && G.WurmFx) G.WurmFx.drawGulp(c, u, f, 'back'); // its catch, in (behind) the jaws
    if ((u.lift || u.club) && G.Props) G.Props.drawHeld(c, u, f, time, 0); // a torn-up tree held up behind the body (js/props.js)
    c.drawImage(body, -Math.round(f.ax), -Math.round(f.ay));
    if (u.gulp && G.WurmFx) G.WurmFx.drawGulp(c, u, f, 'front'); // the gulp sliding down its throat
    if (u.throwA) G.heldRock(c, u, f); // a rock in the fist / jaws while winding up
    if (M && M.mir > 0.02) { const ga = c.globalAlpha; c.save(); c.scale(-1, 1); c.globalAlpha = ga * M.mir; c.drawImage(body, -Math.round(f.ax), -Math.round(f.ay)); c.restore(); } // mid-turn: the far side shows too
    const h = f.ay;
    const st = u.status || {}, tint = (col, a) => { c.globalAlpha = a; c.drawImage(G.tintOf(f.c, col), -Math.round(f.ax), -Math.round(f.ay)); c.globalAlpha = 1; };
    if (u.zombie) tint('#5a8a2a', 0.45);
    if (u.soulT > B.time) tint('#eef8ff', 0.32 * Math.min(1, (u.soulT - B.time) / 0.18)); // its soul being torn out (wraith / spectre): it blanches
    if (st.frozen > 0) tint('#9ae4ff', 0.6); else if (st.frost) tint('#bfefff', 0.25);
    if (st.poison) tint('#6aff4a', 0.2 + 0.05 * st.poison.n);
    if (st.acid) tint('#d8ff3a', 0.25);
    if (st.jolt > 0 && (time * 30 | 0) % 2) tint('#ffffff', 0.5); // the jolt flickers; the longer SHOCKED shows as its icon
    if (u.charm) tint('#ff7aff', 0.25 + Math.sin(time * 6) * 0.1);
    if (u.flash > 0) { c.globalAlpha = Math.min(1, u.flash * 8); c.drawImage(G.whiteOf(f.c), -Math.round(f.ax), -Math.round(f.ay)); }
    if ((u.lift || u.club) && G.Props) { c.globalAlpha = u.invis > 0 ? 0.25 : 1; G.Props.drawHeld(c, u, f, time, 1); } // a rock coming up, a tree club in hand (js/props.js)
    c.restore();
    if (sinkPx) c.restore();
    if (spinA != null) spinFx(c, u, f, x, y, vf, spinA, time, true); // the near half of the sweep, in front of the body
    if (RL) rope(false);
    if (u.burn > 0) for (let k = 0; k < 3; k++) { c.fillStyle = k % 2 ? '#ff6a1a' : '#ffd040'; c.fillRect(x - u.rad + ((k * 7 + time * 50) % (u.rad * 2)), y - h * 0.4 - ((time * 30 + k * 5) % (h * 0.6)), 2, 3); }
    const bf = u.buffs.find((b) => b.k === 'armor' && !b.aura); if (bf) { const mc = G.bodyCenter(u.spr, f); G.forceField(c, x + vf * mc.cx, y + mc.cy, Math.max(u.rad + 4, mc.r + 3), time, u.id || 0); } // shielded: a see-through blue bubble, centred on the body itself
  }
};
