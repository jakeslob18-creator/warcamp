// ===== WARCAMP — THE WYRMFIEND: a dragon-blooded fiend that throws another element with every spell (Dragonkind, epic, mage) =====
// It keeps to the air and hurls darts of light from its talons. When its magic is full it looses a ray that leaps on to others: frost, then
// storm, then acid, then venom, and round again (u._wfE: the one it holds now). Its hide wears the colour of the next one (js/eight/wyrmfiend.js).
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const KINDS = ['frost', 'storm', 'acid', 'venom'], keyOf = (i) => (i ? 'wyrmfiend_' + KINDS[i] : 'wyrmfiend');
  // its elements: how the game calls their damage, their colours (dark, mid, light), the word over the one struck
  const EL = {
    frost: { type: 'frost', c: ['#2f7ba0', '#7fcfe4', '#dcf8fc'], word: 'FROST' }, storm: { type: 'lightning', c: ['#3d48dc', '#86a4ff', '#e4ecff'], word: 'STORM' },
    acid: { type: 'acid', c: ['#9c8c0c', '#e6e03a', '#fcfcbe'], word: 'ACID' }, venom: { type: 'poison', c: ['#188038', '#58d468', '#ccfcc4'], word: 'VENOM' } };
  // numbers (work/newdragons/fiend/bal/run2.js). ray: what the first one takes, leap: the share the next ones take, reach: how far it leaps
  const N = { ray: [2.2, 2.4, 2.3], leap: 0.7, reach: 85, more: [2, 3, 3], wind: 0.3, freeze: 1, stun: [0.8, 0.9, 1], melt: [12, 15, 18] };

  G.UNITS.wyrmfiend = { id: 'wyrmfiend', name: 'Wyrmfiend', cardName: 'Wyrmfiend', tierNames: ['Wyrmfiend', 'Gilded Wyrmfiend', 'Wyrmfiend Archon'], race: 'Dragonkind', cls: 'mage', rarity: 'epic', count: 1, hp: 128, atk: 14, armor: 12, tierMul: [1, 1.6, 2.7],
    range: 100, speed: 32, aspd: 1.3, cost: 5, sprite: 'wyrmfiend', weapon: 'claw', ranged: true, proj: 'bolt', fly: true, hover: true, rad: 10, foot: [4, 'claw'], body: 'biped', poise: 24,
    resist: { frost: 0.25, lightning: 0.25, acid: 0.25, poison: 0.25 }, passive: 'wyrmfiend', biomes: ['hell', 'throne', 'volcano', 'magma', 'caves', 'styx'],
    ability: { id: 'prismatic_wrath', mana: 60, name: 'Prismatic Wrath', desc: 'Flies out of reach, hurling darts of the element it holds. Its ability: a ray that strikes its target and leaps to 2 more enemies, each time of the next element. Frost freezes the target and chills the rest; storm stuns it and shocks the rest; acid corrodes them and melts their armor; venom poisons them all.',
      up: ['T2: The ray leaps to 3 more enemies.', 'T3: Every ray carries two elements at once: its own and the next.'] } };

  // it dies as it lived: the element it holds eats it up from within (js/deaths.js)
  if (G.Deaths) { const PAL = {}; G.Deaths.BY_ID.wyrmfiend = { k: 'ash', hot: 0.5, palOf: (u, hx) => { const el = now(u); if (PAL[el]) return PAL[el]; const c = EL[el].c, L = (a) => a.map(hx), rim = L(['#ffffff', c[2], c[1], c[0], '#2a1c44']); return (PAL[el] = { rim, warm: hx(c[0]), char: L(['#0e0a16', '#1a1428', '#2a2040']), heap: L(['#1c1826', '#2e283c', '#443c54', '#5e546c', '#7a7088', '#9a90a6']), up: rim, glow: hx(c[1]) }); } }; }

  const late = () => { // (tables that are made after this file has been read)
    const F = G.FLAVOR && G.FLAVOR.u; if (F && !F.wyrmfiend) F.wyrmfiend = 'It cannot decide how to end you. It enjoys the deciding.';
    if (G.BIOME_THEME) for (const b of ['volcano', 'caves', 'magma', 'hell', 'styx', 'throne']) if (G.BIOME_THEME[b]) G.BIOME_THEME[b].home.add('wyrmfiend'); };
  if (typeof window !== 'undefined') window.addEventListener('load', late);

  // ======================================================================================
  // WHAT IT HOLDS, AND WHERE
  // ======================================================================================
  const now = (u) => KINDS[(u._wfE || 0) % 4], next = (u) => KINDS[((u._wfE || 0) + 1) % 4], mix = (u) => (u.tier >= 3 ? [now(u), next(u)] : [now(u)]);
  const wear = (u) => { if (u._wfS === u._wfE) return; u._wfS = u._wfE; try { u.spr = G.Art.sprite(keyOf(u._wfE), u.tier); } catch (e) { /* it keeps its old colours */ } };
  // where the light in its hands is, in the picture it is standing in (frame.orb), as a place on the field
  const orb = (u) => { const o = u._e8 && u._e8.orb, k = u.elderK || 1; return o ? { x: u.x + o[0] * (u._e8s || 1) * k, z: (u.alt || 0) + (u.z || 0) + Math.max(4, -o[1]) * k } : { x: u.x + u.face * u.rad, z: (u.alt || 0) + (u.z || 0) + u.spr.h * 0.7 }; };
  const midZ = (v) => (v.alt || 0) + (v.z || 0) + v.spr.h * 0.5;
  const px = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const rnd = (i, j) => { let h = Math.imul(i + 11, 374761393) + Math.imul(j + 7, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // a dart: a sliver of light with a short tail, in the element's own way (T3: two that twist round each other)
  const dartLook = (els) => (c, p, x, y, t) => { if (p.t < 0) return; const dx = p.tx - p.sx, dy = (p.ty - p.tz) - (p.sy - p.sz), l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    els.forEach((el, j) => { const C = EL[el].c, off = els.length > 1 ? Math.sin(t * 30 + j * Math.PI) * 2 : 0, X = x - uy * off, Y = y + ux * off; for (let i = 7; i >= 0; i--) { const w = el === 'storm' && i ? (Math.floor(t * 30 + i) % 2 ? 1 : -1) : el === 'venom' || el === 'acid' ? Math.sin(t * 24 + i) * i * 0.18 : 0; px(c, X - ux * i * 1.3 - uy * w, Y - uy * i * 1.3 + ux * w, i < 3 ? 2 : 1, i < 3 ? 2 : 1, i < 1 ? '#ffffff' : i < 3 ? C[2] : i < 5 ? C[1] : C[0]); } }); };

  // the ray: from its hand through everyone it strikes, leap after leap; each element has its own way of travelling
  function ray(api, u, P, els) { const B = api.B, t0 = B.time, seg = 0.06, hold = 0.26, L = []; for (let i = 0; i + 1 < P.length; i++) L.push([P[i], P[i + 1], i]);
    (B.airFx || (B.airFx = [])).push({ draw(c, time) { const t = time - t0; if (t < 0 || t > P.length * seg + hold) return t < 0; const beat = Math.floor(t * 22); if (u.alive && t < 0.2) { const o = orb(u); P[0][0] = o.x; P[0][1] = u.y - o.z; } // (it stays in its hand)
      for (const [a, b, n] of L) { const s = (t - n * seg) / seg; if (s <= 0) continue; const fade = Math.min(1, Math.max(0, (t - (n + 1) * seg) / hold)); if (fade >= 1) continue; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, m = Math.ceil(l * Math.min(1, s)), th = fade < 0.45 ? 1 : 0;
        els.forEach((el, j) => { const C = EL[el].c, tw = els.length > 1 ? (i) => Math.sin(i * 0.28 + t * 26 + j * Math.PI) * 3 * Math.min(1, i / 8, (l - i) / 8) : () => 0;
          for (let i = 0; i <= m; i++) { if (fade > 0.5 && rnd(i, n + j) < (fade - 0.5) * 2) continue; let o = tw(i); // (it breaks up into motes as it dies)
            if (el === 'storm') { const g = Math.floor(i / 6), q = i / 6 - g, r = (k) => (k === 0 || k * 6 >= l ? 0 : (rnd(k + n * 31, beat + j) - 0.5) * 9); o += r(g) + (r(g + 1) - r(g)) * q; } else if (el === 'acid' || el === 'venom') o += Math.sin(i * 0.4 - t * 40 + n) * 1.1;
            const X = a[0] + ux * i - uy * o, Y = a[1] + uy * i + ux * o; if (th) { px(c, X - uy * 2, Y + ux * 2, 1, 1, C[0]); px(c, X + uy * 2, Y - ux * 2, 1, 1, C[0]); px(c, X - uy, Y + ux, 1, 1, C[1]); px(c, X + uy, Y - ux, 1, 1, C[1]); } px(c, X, Y, 1, 1, fade < 0.3 ? '#ffffff' : C[2]);
            if (el === 'frost' && i % 9 === 4 && th) { const d = rnd(i, n) < 0.5 ? 1 : -1; for (let q = 2; q < 6; q++) px(c, X - uy * q * d - ux * q * 0.5, Y + ux * q * d - uy * q * 0.5, 1, 1, q < 4 ? C[2] : C[1]); }
            else if (el === 'acid' && i % 11 === 5) px(c, X, Y + 2 + t * 40 * rnd(i, 3), 1, 2, C[1]); else if (el === 'venom' && i % 8 === 3) { const d = rnd(i, n) < 0.5 ? 1 : -1; px(c, X - uy * (3 + fade * 5) * d, Y + ux * (3 + fade * 5) * d - fade * 4, 2, 2, C[1]); } } }); }
      return true; } }); }
  const burst = (api, v, el, big) => { const B = api.B, C = EL[el].c, z = midZ(v); if (!B.parts) return; for (let i = 0; i < (big ? 12 : 7); i++) { const a = i * 2.4 + v.x, s = 18 + (i * 7) % 26; B.parts.push({ k: 'p', x: v.x, y: v.y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.4, vz: el === 'acid' ? 10 - (i % 4) * 8 : 14 + (i % 5) * 9, life: 0.35 + (i % 4) * 0.12, c: C[i % 3], s: i % 3 ? 1 : 2, g: el === 'venom' ? -14 : 90, fade: 1 }); } if (big) api.FX.ring(v.x, v.y, 13, C[1]); };

  // ======================================================================================
  // PRISMATIC WRATH
  // ======================================================================================
  const say = (api, v, s, c) => api.text(v.x, v.y - (v.alt || 0) - (v.z || 0) - v.spr.h - 10, s, c, 0.9);
  // what an element does to the one struck (first: the ray's own target)
  function touch(api, u, v, el, first) { if (!v.alive || v.gone) return; const T = u.tier - 1, a = u.atk * u.ap;
    if (el === 'frost') { for (let i = 0; i < (first ? 3 : 1); i++) api.status(v, 'frost', 3, 0, u); } // (three chills at once: frozen solid)
    else if (el === 'storm') { api.status(v, 'lightning', 3, 0, u); if (first && !v.stunImm) { api.stun(v, N.stun[T]); say(api, v, 'SHOCKED', EL.storm.c[1]); } }
    else if (el === 'acid') { api.status(v, 'acid', 4, a * 0.22, u); api.buff(v, 'armor', -N.melt[T], 5); if (first) say(api, v, 'ARMOR MELTS', EL.acid.c[1]); }
    else { api.status(v, 'poison', 5, a * (first ? 0.24 : 0.17), u); } }
  function loose(api, u, t) { const near = (v) => Math.hypot(v.x - u.x, v.y - u.y), foes = api.enemies(u).filter((v) => v.alive && !v.gone && !(v.invis > 0)); if (!t || !t.alive || t.gone || near(t) > u.range + 70) t = foes.slice().sort((a, b) => near(a) - near(b))[0]; if (!t || !t.alive) return;
    const T = u.tier - 1, els = mix(u), hit = [t]; let cur = t; for (let i = 0; i < N.more[T]; i++) { const nx = foes.filter((v) => !hit.includes(v) && api.dist(v, cur) < N.reach).sort((a, b) => api.dist(a, cur) - api.dist(b, cur))[0]; if (!nx) break; hit.push(nx); cur = nx; }
    const o = orb(u), P = [[o.x, u.y - o.z]].concat(hit.map((v) => [v.x, v.y - midZ(v)])); ray(api, u, P, els); u.face = Math.sign(t.x - u.x) || u.face;
    hit.forEach((v, i) => { const share = (i ? N.leap : 1) / els.length; els.forEach((el) => { if (!v.alive) return; api.damage(u, v, u.atk * u.ap * N.ray[T] * share, { type: EL[el].type, noStatus: true, noFire: true, knock: i ? 0 : 20, dust: el === 'acid' ? EL.acid.c[1] : null }); burst(api, v, el, !i); }); els.forEach((el) => touch(api, u, v, el, !i)); });
    api.FX.ring(u.x, u.y, 16, EL[els[0]].c[1]); api.S.play('zap'); if (els.includes('frost')) api.S.play('clank'); if (els.includes('acid') || els.includes('venom')) api.S.play('sizzle'); api.B.shake = Math.max(api.B.shake || 0, 2.5);
    u._wfT = 0.16; } // (its hide takes the next colour as the arm comes home)
  AB.prismatic_wrath = (api, u, t) => { let done = false; u.swingKind = 'shot'; u.atkVar = null; u.swing = N.wind + 0.13; u.atkT = Math.max(u.atkT || 0, 0.6); if (G.Moves) G.Moves.act(u, 'wf_wrath', 0.8, { hit: N.wind }); // (drawn back, and loosed as the arm comes down: half way through the picture of the blow)
    api.S.play('whoosh'); api.channel(u, N.wind + 0.12, (a2, u2, dt, el) => { const v = u2.tgt && u2.tgt.alive ? u2.tgt : t; if (v && v.alive && a2.faceTo) a2.faceTo(u2, v.x); if (!done && el >= N.wind) { done = true; loose(a2, u2, v); } }); if (u.channel && u.grounded > 0) u.channel.foot = true; };

  // ======================================================================================
  // ITS DARTS, AND ITS COLOURS
  // ======================================================================================
  PS.wyrmfiend = {
    onStart(api, u) { u._wfE = 0; wear(u); u.flyAlt = 19; }, // (tall as it is, it keeps a little lower than the rest)
    onTick(api, u, dt) {
      if (u._wfT > 0 && !G.still(u) && (u._wfT -= dt) <= 0) { u._wfT = 0; u._wfE = ((u._wfE || 0) + 1) % 4; wear(u); const C = EL[now(u)].c, o = orb(u); if (api.B.parts) for (let i = 0; i < 10; i++) { const a = i * 0.63; api.B.parts.push({ k: 'p', x: u.x + Math.cos(a) * u.rad * 0.9, y: u.y + Math.sin(a) * 3, z: Math.max(2, o.z - 14 + (i % 5) * 6), vx: Math.cos(a) * 10, vy: 0, vz: 14 + (i % 3) * 8, life: 0.4 + (i % 3) * 0.14, c: C[i % 3], s: 1, g: 0, fade: 1 }); } }
      // a dart it has just begun to throw: it leaves the hand when the arm is out, in the colours of the day
      for (const p of api.B.proj) if (p.src === u && p.basic && !p._wf) { p._wf = 1; const els = mix(u); p.type = EL[els[0]].type; p.look = dartLook(els); p.arc = 0; p.t = -0.11; p._wfN = (u._wfN = (u._wfN || 0) + 1); p._o = 1; }
      for (const p of api.B.proj) if (p._o && p.src === u && p.t < 0) { const o = orb(u); p.sx = o.x; p.sz = o.z; p.x = o.x; p.y = p.sy; p.z = o.z; } },
  };
  G.Wyrmfiend = Object.assign(G.Wyrmfiend || {}, { N, orb, now });
})();
