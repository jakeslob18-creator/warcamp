// ===== WARCAMP — the HUNTING HAWK: the skill of the Elf Rangers, Pathfinders and Hawkmasters (G.HawkCall) =====
// A short whistle, and a hawk drops out of the sky on one enemy: whoever shoots or casts from the back first, the strongest of them, and flyers. It strikes once with its claws, pulls out and beats away again.
// Whom it struck is marked for some seconds: every blow and shot hurts it more, whoever deals it, and it can't hide. T2: two hawks at once, T3: three, each on an enemy of its own (a lone enemy meets one).
//   B.hawks   the hawks in the air: { u whose, team, T, P its strength, v whom it is after, had: whom the hawks of this whistle have been sent at, ph: 0 called, 1 stooping, 3 on its way home, 4 gone, t0: since when }. js/battle.js update: step()
//   v.hawkT, v.hawkK   until when somebody is marked, and how much more everything hurts it (js/battle.js damage). js/fx.js draws the sign over it: sign()
// A hawk is no unit: nobody can aim at it. It takes no throw of the battle's dice.
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lp = (a, b, t) => a + (b - a) * t, ez = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  // wait: from the whistle till it is there (gap: and the next one after it) · dive: seconds of its stoop · home: till it is out of sight · reach: how much further than its bow the ranger sends it · near: how far a hawk whose victim is lost looks for another
  // by tier: birds: how many at once, dmg: x attack, mark: how much more they are hurt, dur: for how long, start: how much of its mana the ranger begins the fight with
  const N = { wait: 0.14, gap: 0.09, dive: 0.42, home: 1.15, reach: 60, near: 100, birds: [1, 2, 3], dmg: [2.5, 2.5, 2.5], mark: [0.2, 0.2, 0.2], dur: [5, 5, 7], start: [0, 0, 0.25] };
  const BACK = /^(mage|support|summoner)$/;
  const fair = (H, v) => !!v && v.alive && !v.gone && !v.swallowed && v.team !== H.team && !(v.invis > 0);
  // whom it is worth: the back row first, then what flies; the rarer the better; not one that is marked already or has another ranger's hawk coming down on it, as long as there are others
  function pick(api, H, x, y, R) { const B = api.B; let best = null, bs = -1e9;
    for (const v of B.units) { if (!fair(H, v) || H.had.includes(v)) continue; const d = Math.hypot(v.x - x, v.y - y) - v.rad; if (d > R) continue; const r = G.RAR[v.def.rarity];
      let s = (v.def.ranged || BACK.test(v.def.cls) ? 1.7 : 0) + (v.def.fly || api.flying(v) ? 0.8 : 0) + (r ? r.idx * 0.35 : 0) + (v.card && v.card.boss ? 0.5 : 0) - (v.summoned ? 0.6 : 0) + (v.hp <= H.P * N.dmg[H.T] ? 0.4 : 0) - d / 400;
      if (v.hawkT > B.time + 1) s -= 1.6; for (const o of B.hawks) if (o !== H && o.v === v && o.team === H.team && o.ph < 2) s -= 2.6;
      if (s > bs) { bs = s; best = v; } }
    return best; }
  AB.hunting_hawk = (api, u, t, tier) => {
    const B = api.B, T = clamp(tier - 1, 0, 2), had = [], P = u.atk * (u.ap || 1); if (!B.hawks) B.hawks = []; let any = null;
    for (let i = 0; i < N.birds[T]; i++) { const H = { u, team: u.team, T, P, v: null, had, ph: 0, t0: B.time, D: N.wait + i * N.gap, dir: u.face || 1, ux: u.face || 1, uy: 0, from: null, fx: [], i }; H.v = pick(api, H, u.x, u.y, u.range + u.rad + N.reach) || (fair(H, t) && !i ? t : null); if (!H.v) break; had.push(H.v); any = any || H; B.hawks.push(H); show(B, H); }
    if (!any) { u.mana = u.manaMax * 0.85; return; } api.faceTo(u, any.v.x); api.S.play('whistle'); if (G.Moves) G.Moves.act(u, 'el_hawk', 0.72, { hit: 0.3 }); };
  // (the hawk is up before the fight begins: the first whistle comes early)
  (G.PASSIVES = G.PASSIVES || {}).falconer = { onStart(api, u) { const T = clamp((u.tier || 1) - 1, 0, 2); if (u.manaMax) u.mana = Math.max(u.mana, u.manaMax * N.start[T]); ahead(api.B, T); } };

  // ---------- its way ----------
  const mid = (v) => [v.x, v.y, (v.alt || 0) + (v.z || 0) + (v.spr ? v.spr.h : 20) * 0.62]; // (where its claws go in)
  // it comes from over the archer's shoulder and flies on the same way: dir: right or left, ux, uy: its way over the ground
  function aim(H, x, y) { const g = mid(H.v), dx = g[0] - x, dy = g[1] - y, d = Math.hypot(dx, dy); if (d > 1) { H.ux = dx / d; H.uy = dy / d; } if (Math.abs(dx) > 2) H.dir = Math.sign(dx); return g; }
  function stoop(H, now) { const g = aim(H, H.u.x, H.u.y); H.from = [g[0] - H.ux * 74, g[1] - H.uy * 50 - 4, clamp(g[1] + 26, 130, 230)]; H.ph = 1; H.t0 = now; H.sky = true; H.D = N.dive; }
  function leave(H, now) { H.from = H.ph === 0 ? null : at(H, now); H.ph = H.from ? 3 : 4; H.t0 = now; H.D = N.home; H.v = null; }
  const bez = (a, c, g, e) => { const q = 1 - e; return [0, 1, 2].map((i) => q * q * a[i] + 2 * q * e * c[i] + e * e * g[i]); };
  // where it is at a moment: [x, y, z]
  function at(H, now) { const q = clamp((now - H.t0) / H.D, 0, 1), F = H.from, s = H.ux, r = H.uy; if (!F) return null;
    if (H.ph === 1) { const g = H.v ? mid(H.v) : H.last || F; H.last = g; return bez(F, [g[0] - s * (H.sky ? 24 : 12), g[1] - r * (H.sky ? 16 : 8), g[2] + (H.sky ? 24 : 16)], g, H.sky ? Math.pow(q, 1.5) : q); }
    const w = s * 128 + H.dir * Math.abs(r) * 80; /* (flying toward us or away it bears off to one side, or it would hang before the ones it struck) */ return bez(F, [F[0] + w * 0.4, F[1] + r * 14 - 2, F[2] + 4], [F[0] + w, F[1] + r * 34 - 6, Math.max(F[2] + 90, F[1] + 44) + Math.max(0, r) * 40], lp(q, q * q, 0.55)); }
  function strike(api, H, now) { const B = api.B, v = H.v, u = H.u, g = mid(v), d = Math.hypot(v.x - u.x, v.y - u.y), far = u.rangerK ? 1 + u.rangerK * Math.min(1, d / Math.max(1, u.range)) : 1;
    const r = api.damage(u, v, H.P * N.dmg[H.T] * far, { knock: 0, pierce: !!(u.farPierce && d > u.range * 0.5) }), hit = r > 0 || v.ward > 0;
    if (hit) { api.S.play('slash', { pitch: 3, vol: 0.6 }); api.S.play('hawkcry'); if (v.alive) { v.hawkK = v.hawkT > now ? Math.max(v.hawkK, N.mark[H.T]) : N.mark[H.T]; v.hawkT = Math.max(v.hawkT || 0, now + N.dur[H.T]); v.hawkAt = now; B.hawkTill = Math.max(B.hawkTill || 0, v.hawkT); v.invis = 0;
        if (u.alive && u.team === H.team && !u.gone && d < u.range + u.rad + v.rad && !(u._flee && u.tgt)) { u.tgt = v; u.retarget = 1.5; } } } // (the archer whose hawk it is follows it with its arrows)
    H.fx.push({ t: now, x: g[0], y: g[1], z: g[2], s: H.dir, hit }); H.from = g; H.t0 = now; H.ph = 3; H.D = N.home; H.v = null; }
  function step(api) { const B = api.B, now = B.time;
    for (const H of B.hawks) { if (H.ph >= 4) continue; const e = now - H.t0;
      if (B.over && H.ph < 3) { leave(H, now); continue; }
      if (H.ph === 3) { if (e >= H.D) H.ph = 4; continue; }
      if (!fair(H, H.v)) { // (its victim is dead, has gone under the ground or over to us while it came down)
        const p = H.ph ? at(H, now) : [H.u.x, H.u.y], n = pick(api, H, p[0], p[1], H.ph ? N.near : H.u.range + H.u.rad + N.reach); if (!n) { leave(H, now); continue; } H.v = n; H.had.push(n); if (H.ph) { const left = H.D - e; H.from = p; H.sky = false; aim(H, p[0], p[1]); H.t0 = now; H.D = Math.max(0.24, left); continue; } }
      if (e < H.D) continue; if (H.ph === 0) stoop(H, now); else strike(api, H, now); }
    if (B.hawks.some((H) => H.ph >= 4)) B.hawks = B.hawks.filter((H) => H.ph < 4);
    if (B.hawkTill > now) for (const v of B.units) if (v.hawkT > now && v.invis > 0) { v.invis = 0; v.stalk = 0; } // (no hiding from it)
    if (!B.hawks.length && !(B.hawkTill > now)) B.hawks = null; }

  // ==================================================================================================================
  // For the eye only from here on
  // ==================================================================================================================
  // ---------- the bird, painted the hydra's way (js/hyart.js) ----------
  // f ahead, z to its right, y up, from the middle of its breast. A: the pitch of its body (up +). Its wing: el how high, s1 the arm swept back, s2 the hand, both in radians; each feather fans out from the hand between backward and the way the hand points
  const COAT = [
    { body: '#8a5a32', belly: '#e2d4b4', cov: '#97663c', quill: '#6a4326', tip: '#3c2415', bar: '#d9c39a', head: '#94643c', tail: '#b4582e', tbar: '#4e2814', beak: '#e0b23c', foot: '#e4b83c', brow: '#e8d8b0' },
    { body: '#6e4a30', belly: '#e8dcc0', cov: '#7c5638', quill: '#533621', tip: '#2c1a10', bar: '#d6c4a0', head: '#5a3c28', tail: '#b85c30', tbar: '#40200f', beak: '#e8b83c', foot: '#ecc040', brow: '#e4d2a8' },
    { body: '#ccd2da', belly: '#f4f2ec', cov: '#dfe3e8', quill: '#a9b1bf', tip: '#4c5464', bar: '#6a7384', head: '#eceef0', tail: '#d4d9e0', tbar: '#6a7384', beak: '#e8bc48', foot: '#ecc646', brow: '#ffffff' }];
  const VIEW = { e: 0.3, se: 0.86, s: PI / 2, ne: -0.62, n: -PI / 2 }, SIZE = [1.36, 1.44, 1.54];
  function paint(T, vn, o) { const Hy = G.Hy, a0 = VIEW[vn], V = { n: vn, a: a0, c: Math.cos(a0), s: Math.sin(a0), front: a0 > 0.4, back: a0 < 0 }, k = SIZE[T], C = COAT[T], S = Hy.stage3(V, k, { l: 16, r: 15, up: 17, dn: 15, small: true }), ca = Math.cos(o.A), sa = Math.sin(o.A);
    const B = (f, z, y) => [f * ca - y * sa, z, f * sa + y * ca], num = (c) => S.raw.mi(S.mat(c)), cq = num(C.quill), ct = num(C.tip), cb = num(C.bar), cc = num(C.cov), t1 = num(C.tail), t2 = num(C.tbar);
    // the tail: a fan of feathers, shut in the stoop, wide open as it brakes
    S.part('tail', { z: -0.4 }); { const w = 0.8 + o.fan * 2.9, dr = o.brake ? -0.5 : -0.03, G2 = [], E = o.tuck ? 5 : 5.6, bars = (l) => (l > 0.92 ? t1 : l > 0.78 ? t2 : l > 0.5 && l < 0.6 && T !== 1 ? t2 : t1); S.tube3([[...B(-2.6, 0, 0), 0.9], [...B(-3 - E * 0.55, 0, dr * E * 0.55), 1.05], [...B(-3 - E * 0.96, 0, dr * E * 0.96), 0.95]], C.tail, { pick: (u) => bars(clamp(u / (E * k), 0, 1)) });
      if (o.fan > 0.1) { for (let i = 0; i <= 8; i++) { const q = i / 4 - 1, r = []; for (let j = 0; j <= 3; j++) { const l = j / 3, L = E - Math.abs(q) * 0.7; r.push(B(-3 - L * l, q * lp(0.5, w, l), dr * L * l + Math.abs(q) * 0.5 * l)); } G2.push(r); } S.web3(G2, C.tail, { pick: bars }); } }
    // the trunk and the head, drawn in between its shoulders in the stoop
    S.part('body'); const nk = o.tuck ? 0.5 : 0; S.tube3([[...B(-3.4, 0, -0.1), 0.95], [...B(-1.4, 0, 0), 1.85], [...B(0.9, 0, -0.1), 2.3], [...B(2.7, 0, 0.2), 1.85], [...B(3.9 - nk * 0.4, 0, 0.7), 1.45]], C.body, { belly: [C.belly, 0.16] });
    S.part('head', { kin: 'body', z: 0.6 }); S.ball3(B(4.9 - nk, 0, 1.1), 1.72, C.head); S.ball3(B(5 - nk, 0, 0.2), [1.3, 1.5, 0.9], C.belly, { on: 1 }); S.part('beak', { z: 1 }); S.poly3([B(6.1 - nk, 0, 1.5), B(7.9 - nk, 0, 0.8), B(7.5 - nk, 0, -0.35), B(6 - nk, 0, 0.3)], C.beak);
    for (const sd of [1, -1]) if (vn === 's' || (sd > 0 && vn !== 'n') || (vn === 'se' && sd < 0)) { const p = S.p3(...B(5.7 - nk, sd * 1.3, 1.6)); S.dot(p[0], p[1], '#140c0c', { z: p[2] + 2 }); if (sd > 0 && vn !== 's') S.dot(p[0] - 1, p[1], C.brow, { z: p[2] + 2 }); }
    if (T >= 1) { const g = S.mat(T === 2 ? '#e8b83c' : '#b03a2c'); S.part('jess', { kin: 'body', z: 0.6 }); S.ball3(B(3.7 - nk, 0, -0.55), [0.75, 1.1, 0.8], g, { on: 1 }); } // (a collar: it is somebody's hawk)
    // the claws: thrown out in front of it as it strikes
    if (o.legs) for (const sd of [-1, 1]) { S.part('leg' + sd, { z: sd > 0 ? 1.4 : 0.2 }); const h = B(sd > 0 ? 0.2 : 1.4, sd * 0.9, -1.5), f = [h[0] + (sd > 0 ? 3.4 : 4.6) * o.legs, sd * 1.2, h[2] - (sd > 0 ? 3.7 : 2.6) * lp(0.5, 1, o.legs)], m = h.map((x, i) => lp(x, f[i], 0.45)); S.tube3([[...h, 1.3], [...m, 0.85]], C.body); S.tube3([[...m, 0.6], [...f, 0.5]], C.foot, { z: 0.3 });
      const p = S.p3(...f); for (const [x, y, q] of [[0, 0, 0], [1, 0, 0], [-1, 1, 0], [2, 1, 0], [0, 1, 0], [-1, 2, 1], [1, 2, 1], [3, 2, 1]]) S.dot(p[0] + x, p[1] + y, q ? '#1c1210' : C.foot, { z: p[2] + 3 }); }
    // the wings
    for (const sd of [1, -1]) { S.part(sd > 0 ? 'wingR' : 'wingL', { z: sd > 0 ? 0.6 : -0.6, far: sd < 0 && vn !== 's' && vn !== 'n' ? 1 : 0 });
      const dirOf = (sw, el) => [-Math.sin(sw) * Math.cos(el), sd * Math.cos(sw) * Math.cos(el), Math.sin(el)], add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l], A1 = dirOf(o.s1, o.el), A2 = dirOf(o.s2, o.e2 == null ? o.el : o.e2), S0 = [o.tuck ? 1.3 : 1.9, sd * (o.tuck ? 1.5 : 1.3), 0.9], W = add(S0, A1, o.tuck ? 2.7 : 4.7), H = add(W, A2, o.tuck ? 2 : 3), back = [-1, 0, o.brake ? -0.35 : -0.08], M = [];
      for (let i = 0; i <= 12; i++) { const g = i / 12, p = g < 0.45 ? S0.map((x, j) => lp(x, W[j], g / 0.45)) : W.map((x, j) => lp(x, H[j], (g - 0.45) / 0.55)), w = ez((g - 0.25) / 0.75), d = back.map((x, j) => lp(x, A2[j], w)), l = Math.hypot(...d) || 1, L = lp(4.3, 8.2, ez(g * 1.15)) * (g > 0.93 ? 0.93 : 1), r = []; for (let j = 0; j <= 4; j++) r.push(B(...add(p, d, L / l * j / 4))); M.push(r); }
      S.web3(M, C.quill, { flat: 0.6, hole: (u, v) => v > 0.62 && u > 0.7 && (v * 12.5) % 2 < 0.62, pick: (u, v) => (u < 0.36 ? cc : u > (v > 0.5 ? 0.74 : 0.86) ? ct : u > 0.5 && u < 0.62 && v < 0.72 ? cb : cq) });
      S.tube3([[...B(...S0), 0.95], [...B(...W), 0.85], [...B(...H), 0.55]], C.cov, { z: 0.5 }); }
    const f = S.done({}); alone(f.c); return { c: f.c, ax: Math.round(f.ax), ay: Math.round(f.ay) }; }
  // (a feather's end that hangs on nothing is left out: the largest piece of the picture is the bird)
  function alone(c) { const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), D = new Uint32Array(im.data.buffer), id = new Uint16Array(w * h), size = [0]; let n = 0; for (let i = 0; i < D.length; i++) { if (!(D[i] >>> 24) || id[i]) continue; n++; let m = 0; const st = [i]; id[i] = n; while (st.length) { const j = st.pop(), x = j % w; m++; for (const [q, ok] of [[j - 1, x > 0], [j + 1, x < w - 1], [j - w, j >= w], [j + w, j < w * (h - 1)]]) if (ok && !id[q] && D[q] >>> 24) { id[q] = n; st.push(q); } } size.push(m); }
    if (n < 2) return; const best = size.indexOf(Math.max(...size)); for (let i = 0; i < D.length; i++) if (id[i] !== best) D[i] = 0; g.putImageData(im, 0, 0); }
  // the poses: stooping (four steepnesses), braking and striking, six pictures of a wing beat (climbing or level)
  const BEAT = [[1.05, 0.95], [0.55, 0.95], [-0.1, 0.5], [-0.62, -0.25], [-0.35, -0.9], [0.45, -0.45]].map(([el, e2], i) => ({ el, e2, s1: i > 3 ? 0.35 : -0.15, s2: i > 3 ? 0.85 : 0.2 })), POSE = { flare: { A: 0.5, el: 0.95, e2: 1.25, s1: 0.05, s2: 0.1, fan: 1, brake: 1, legs: 0.6 }, claw: { A: 0.75, el: 1.05, e2: 0.8, s1: 0.2, s2: 0.35, fan: 1, brake: 1, legs: 1 } };
  [0.5, 0.86, 1.15, 1.42].forEach((a, i) => { POSE['st' + i] = { A: -a, el: lp(0.3, 0.12, i / 3), e2: 0.06, s1: lp(-0.35, -0.6, i / 3), s2: lp(1.5, 1.74, i / 3), fan: 0.06, tuck: 1 }; });
  BEAT.forEach((b, i) => { POSE['up' + i] = Object.assign({ A: 0.62, fan: 0.35 }, b); POSE['lv' + i] = Object.assign({ A: 0.16, fan: 0.25 }, b); });
  const KEPT = new Map(); if (G.Mem) G.Mem.addGone(() => KEPT.clear());
  const pic = (T, v, name) => { const k = T + v + name; let f = KEPT.get(k); if (!f) KEPT.set(k, (f = paint(T, v, POSE[name]))); return f; };
  G.HawkCall = { N, step, at, pic, POSE, COAT, KEPT };
  // which picture shows it now
  function look(H, now) { const e = now - H.t0, p = at(H, now), b = at(H, now - 0.02) || p, a = at(H, now + 0.02) || p, dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], g = Math.hypot(dx, dy), way = Math.atan2(dy, Math.abs(dx) + 1e-6), v = way > 1.05 ? 's' : way > 0.42 ? 'se' : way < -1.05 ? 'n' : way < -0.42 ? 'ne' : 'e', beat = (n, r) => n + (Math.floor(e * r * 6 + 0.5) % 6);
    let n; if (H.ph === 1) { const left = H.D - e; n = left < 0.05 ? 'claw' : left < 0.115 ? 'flare' : 'st' + clamp(Math.round((Math.atan2(-dz, g) - 0.5) / 0.307), 0, 3); } else if (e < 0.075) n = 'claw'; else n = beat(e < 0.75 ? 'up' : 'lv', 6);
    return { p, n, v, s: H.dir }; }
  // what it leaves behind where it struck: three cuts, and feathers that drift down
  const hsh = (i) => { const x = Math.sin(i * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); }, SLASH = 0.15, DRIFT = 1.15;
  function cuts(c, H, f, e) { if (e > SLASH || !f.hit) return; const q = e / SLASH, x0 = Math.round(f.x), y0 = Math.round(f.y - f.z); for (let i = 0; i < 3; i++) { const l = 9 - Math.abs(i - 1) * 2, a = Math.round(l * clamp(q * 2 - 1, 0, 1)), b = Math.round(l * clamp(q * 2.4, 0, 1)); for (let j = a; j < b; j++) { const x = x0 + f.s * (j - 5 + (i - 1) * 3), y = y0 - 5 + j - (i - 1) * 2; c.fillStyle = '#3a1408'; c.fillRect(x - 1, y, 3, 1); c.fillStyle = j > b - 3 ? '#ffffff' : '#ffd27a'; c.fillRect(x, y, 1, 1); } } }
  function down(c, H, f, e, k0) { if (e > DRIFT) return; const C = COAT[H.T], col = [C.cov, C.belly, C.quill], n = f.hit ? (G.LOW ? 3 : 6) : 1; for (let i = 0; i < n; i++) { const s = k0 + i * 7, life = 0.75 + 0.4 * hsh(s), t = e / life; if (t >= 1) continue; const burst = 1 - Math.pow(1 - Math.min(1, t * 1.6), 3), sw = Math.sin(e * 7 + i * 2.1), x = Math.round(f.x + (f.s * 5 + (hsh(s + 1) - 0.5) * 26) * burst + sw * 2.5), z = f.z + (4 + 9 * hsh(s + 2)) * burst - Math.max(0, t - 0.12) * (f.z + 4) * 0.95, y = Math.round(f.y - Math.max(0, z));
      if (t > 0.8 && ((e * 24) | 0) & 1) continue; const d = sw > 0 ? 1 : -1, px = (a, b, w, k) => { c.fillStyle = k; c.fillRect(d > 0 ? x + a : x - a - w + 1, y + b, w, 1); }, k = col[i % 3]; // (rocking as it falls: now lying, now on edge)
      if (Math.abs(sw) < 0.55) { px(-1, 1, 1, C.tip); px(0, 0, 3, k); px(3, 0, 1, C.tip); px(0, 1, 2, C.quill); } else { px(-1, 2, 1, C.tip); px(0, 1, 2, C.quill); px(1, 0, 2, k); px(2, -1, 1, C.tip); } } }
  // its pictures are made as soon as the fight begins, one with every frame that is drawn
  function ahead(B, T) { if (typeof document === 'undefined' || B.dry || (B.hawkArt && B.hawkArt[T])) return; (B.hawkArt || (B.hawkArt = []))[T] = 1; const ask = []; for (const v of ['e', 'se', 'ne']) for (const n of ['st1', 'st2', 'st0', 'st3', 'flare', 'claw', 'up0', 'up1', 'up2', 'up3', 'up4', 'up5', 'lv0', 'lv1', 'lv2', 'lv3', 'lv4', 'lv5']) if (v === 'e' || n[0] !== 'l') ask.push([v, n]); (B.groundFx || (B.groundFx = [])).push({ draw: () => { while (ask.length && KEPT.has(T + ask[0].join(''))) ask.shift(); if (!ask.length) return false; pic(T, ...ask.shift()); return true; } }); }
  function show(B, H) { if (typeof document === 'undefined' || B.dry) return; const u = H.u, t0 = B.time, seed = (Math.round(u.x * 13 + u.y * 7) & 1023) + B.hawks.length * 40 + H.i * 17; let y = u.y; const over = () => H.ph >= 4 && !H.fx.some((f) => B.time - f.t < DRIFT);
    (B.groundFx || (B.groundFx = [])).push({ draw: (c) => { if (H.ph >= 4) return false; const p = H.ph && at(H, B.time); if (!p) return true; const k = clamp(1 - p[2] / 190, 0.2, 1), w = 3 + 5 * k; G.Kept.oval(c, p[0], p[1], w, w * 0.42, '#000', 0.12 + 0.2 * k); return true; } });
    (B.sortFx || (B.sortFx = [])).push({ get y() { const p = H.ph && H.ph < 4 ? at(H, B.time) : null; if (p) y = p[1] + 2.5; return y; }, done: over, draw: (c) => { const now = B.time;
      H.fx.forEach((f, i) => { const e = now - f.t; if (e >= 0) down(c, H, f, e, seed + i * 60); });
      if (H.ph && H.ph < 4) { const L = look(H, now), f = pic(H.T, L.v, L.n), x = Math.round(L.p[0]), Y = Math.round(L.p[1] - L.p[2]);
        if (H.ph === 1 && H.D - (now - H.t0) > 0.06) for (let i = 1; i < (G.LOW ? 3 : 5); i++) { const t = now - i * 0.022; if (t < H.t0) break; const q = at(H, t); c.fillStyle = i < 3 ? '#ffffff' : '#dfe8f0'; const a0 = c.globalAlpha; c.globalAlpha = a0 * (0.62 - i * 0.12); c.fillRect(Math.round(q[0]) - H.dir * 5, Math.round(q[1] - q[2]) - 8, 1, 4); c.fillRect(Math.round(q[0]) + H.dir * 1, Math.round(q[1] - q[2]) - 11, 1, 3); c.globalAlpha = a0; } // (the air it cuts)
        c.save(); c.translate(x, Y); if (L.s < 0) c.scale(-1, 1); c.drawImage(f.c, -f.ax, -f.ay); c.restore(); }
      H.fx.forEach((f) => { const e = now - f.t; if (e >= 0) cuts(c, H, f, e); }); } });
    // the whistle: two little waves of sound before the ranger's mouth
    if (!H.i) (B.airFx || (B.airFx = [])).push({ draw: (c) => { const e = B.time - t0; if (e > 0.42 || !u.alive) return false; const x0 = Math.round((u._vx != null ? u._vx : u.x) + u.face * 5), y0 = Math.round(u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.8); for (let i = 0; i < 2; i++) { const t = (e - i * 0.1) / 0.26; if (t < 0 || t > 1) continue; const x = x0 + u.face * Math.round(2 + t * 7), h = 1 + Math.round(t * 2); for (const [q, col] of [[1, '#16202a'], [0, '#ffffff']]) { c.fillStyle = col; c.fillRect(x - q, y0 - h - q, 1 + 2 * q, 2 * h + 1 + 2 * q); c.fillRect(x - u.face - q, y0 - h - 1 - q, 1 + 2 * q, 1 + 2 * q); c.fillRect(x - u.face - q, y0 + h + 1 - q, 1 + 2 * q, 1 + 2 * q); } } return true; } }); }
  // the sign over a marked one: the three cuts of its claws. y: the row above its bar and icons
  let sg = null; const sign = () => { if (sg && sg.width > 1) return sg; const c = (sg = document.createElement('canvas')), g = c.getContext('2d'), P = []; c.width = 14; c.height = 11; for (let i = 0; i < 3; i++) { const y0 = i === 1 ? 1 : 2, n = i === 1 ? 9 : 7; for (let j = 0; j < n; j++) { const q = j / (n - 1), w = q > 0.1 && q < 0.72 ? 2 : 1, x = 1 + i * 3 + Math.round(q * 3.4); for (let k = 0; k < w; k++) P.push([x + k, y0 + j, q > 0.72 ? '#d8681c' : k || q < 0.1 ? '#ff9a2a' : '#ffe08a']); } }
    g.fillStyle = '#1e0d05'; for (const [x, y] of P) g.fillRect(x - 1, y - 1, 3, 3); for (const [x, y, k] of P) { g.fillStyle = k; g.fillRect(x, y, 1, 1); } return c; };
  G.HawkCall.sign = (c, B, u, y) => { const left = (u.hawkL = u.hawkT - B.time); if (!(left > 0)) return; if (left < 1 && ((B.time * 10) | 0) & 1) return;
    const e = B.time - (u.hawkAt || 0), dy = e < 0.16 ? -Math.round(9 * (1 - e / 0.16)) : Math.sin(B.time * 6) > 0.2 ? 1 : 0, x = Math.round(u.x) - 7; c.drawImage(sign(), x, y - 11 + dy); if (B.iconHits) B.iconHits.push({ x: x + 2, y: y - 10, k: 'hawk', pol: 0, u }); };
  const hook = () => { try { ICON_COL.h = '#ff9d2e'; ICON_COL.H = '#ffd878'; ICON_GLYPH.hawk = ['.......', 'H..H..H', 'hH.hH.h', '.h..h.h', '.hH.hH.', '..h..h.', '..h..h.']; } catch (e) { /* (no picture for its text then) */ }
    const si0 = G.statusInfo; if (si0 && !si0._hk) { G.statusInfo = (u, k, pol) => (k === 'hawk' ? { name: 'Marked by a hawk', desc: `Every blow and shot hurts it ${Math.round((u.hawkK || 0) * 100)}% more, and it can't hide (${(u.hawkL || 0).toFixed(1)}s left).`, col: '#ffb45a', k, pol } : si0(u, k, pol)); G.statusInfo._hk = 1; } };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
})();
