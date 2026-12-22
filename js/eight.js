// ===== WARCAMP — option B for turning: flat 2D sprites drawn for eight directions =====
// This is how every unit turns (the only way: the earlier styles are gone).
// Every unit is painted afresh for each direction it can face: to the side (its usual sprite), toward you, away, and the
// diagonals between; the left-hand ones are the right-hand ones mirrored. Nothing is a turned picture: each view is its own
// drawing with its own walk (eight steps), wind-up, blow and follow-through (nine steps), in the pens of the side view.
//   G.Eight.reg(keys, gen)     gen(V, p, tier, key) -> { c, ax, ay, h } for one view and one pose; null: use the side view
//   V                          the view: { n: 'se'|'s'|'ne'|'n' (or 'e'), a: its angle, c, s: cos and sin, front, back }
//                              V.at(f, z, y) -> [x, y, d]: a point f ahead, z to the unit's right, y up (px from its feet) on
//                              the canvas (feet at 0, 0); d: how near you it is (paint the smaller d first)
//   p                          the pose: { walk: 0..3.5 (in halves), idle, k: blow 0..8 (0-3 wind-up, 4-5 the blow, 6-8 back; null: none),
//                              shot: the blow is a shot / a spell, throw, block: 1|2, unarmed, fly, W: wings +1 up .. -1 down, var,
//                              D: +1 the wings going down, -1 up, 0 held out; L: legs 0 trailing, 1 thrown forward, 2 dangling;
//                              st: walking: where each foot is at this moment of the stride (js/gait.js at()), J: from those, what hangs on the beat a moment late (limp(), below) }
//   G.Eight.of(u, f, B, time)  what to draw for unit u whose side frame is f: { f, sx, V } or null (not in this mode / no art yet)
//   G.Eight.folk(spec)         a generator for two-legged folk from a spec (below)
(() => {
  const PI = Math.PI, TAU = PI * 2;
  const mode = 'eight'; G.turnMode = () => mode;
  // the eight ways to face, clockwise from right (as the heading angle runs: + is down the field, toward you)
  const WAYS = [['e', 1], ['se', 1], ['s', 1], ['se', -1], ['e', -1], ['ne', -1], ['n', 1], ['ne', 1]];
  const TILT = 0.34; // how much of a step toward or away from you shows as height on the screen (the field is seen from a little above)
  const views = {};
  for (const [n, a] of [['e', 0], ['se', PI / 4], ['s', PI / 2], ['ne', -PI / 4], ['n', -PI / 2]]) { const c = Math.round(Math.cos(a) * 1000) / 1000, s = Math.round(Math.sin(a) * 1000) / 1000;
    views[n] = { n, a, c, s, front: s > 0.1, back: s < -0.1, side: n === 'e', at: (f, z, y) => { const d = f * s + z * c; return [f * c - z * s, -y + d * TILT, d]; } }; }
  const REG = {}, cache = new Map(); let bad = {};
  const SIDE = {}, side = (...keys) => { for (const k of keys) SIDE[k] = 1; }; // (those whose generator paints them from the side as well while they fly, V.n 'e': wings with a body to them; on the ground the side sprite stands)
  // o.live: alive the way the hydra is (js/hyart.js G.Live), and painted from the side by the same hand as from everywhere else:
  //   { idle: pictures in its standing loop (24), loop: its seconds (3), atk: steps in a blow (13), side: false if the side sprite stays }
  //   p.ii of p.in: where it is in that loop (G.Live.idle(p)); p.s: 0..1 how far a blow has gone (G.Live.blow(p); p.k goes on meaning 0..8)
  const LV = {}, live = (keys, o) => { for (const k of [].concat(keys)) { const l = LV[k] = Object.assign({ idle: 24, loop: 3, atk: 13, side: true }, o === true ? {} : o); if (l.side) G.Art.ownSide(k, sideOf); } };
  const reg = (keys, gen, o) => { for (const k of [].concat(keys)) REG[k] = gen; if (o && o.live) live(keys, o.live); };
  // a side rig's pose (walk, atk, shoot, wing ...) as one of ours: the sprite sets, cards and falls are made of these
  function sideOf(pose, tier, key) { const L = LV[key], p = { unarmed: !!pose.unarmed }; if (pose.atkVar) p.var = pose.atkVar; for (const q of ['limp', 'bare', 'noRider', 'card']) if (pose[q]) p[q] = pose[q]; if (pose.block) p.block = pose.block;
    if (pose.throw) { p.throw = 1; p.k = pose.throw === 1 ? 3 : 5; p.s = pose.throw === 1 ? 0.38 : 0.55; } else if (pose.shoot) { p.shot = true; p.k = 5; p.s = 0.55; } else if (pose.atk) { p.k = pose.atk === 1 ? 3 : 5; p.s = pose.atk === 1 ? 0.35 : 0.55; }
    if (pose.wing) { p.fly = 1; p.W = pose.wing === 1 ? 1 : -1; p.D = 0; p.L = 0; } else if (p.k == null || pose.gait) { if (pose.gait || pose.walk) p.walk = Math.round((pose.walk || 0) * 96) / 96; else { p.idle = 1; p.ii = 0; p.in = L.idle; } } if (p.walk != null && p.k != null) p.go = 1;
    return frame(key, tier, 'e', p); }
  const LIVE = ['idle', 'walk', 'coil', 'hit', 'atkVar', 'atk', 'grip', 'limp']; // (a sprite that picks its own moments, S.live: the hydra's poses go through as they are)
  const pk = (p) => (p.go ? 'g' : '') + (p.ii ? 'j' + p.ii : '') + (p.s != null ? 'S' + p.s.toFixed(3) : '') + (p.limp ? 'X' : '') + (p.bare ? 'B' : '') + (p.noRider ? 'N' : '') + (p.card ? 'C' : '') + (p.live ? 'L' + LIVE.map((k) => (p[k] == null ? '' : p[k])).join() : (p.walk || 0) + (p.idle ? 'i' : '') + '.' + (p.k == null ? '' : p.k + (p.shot ? 's' : '')) + '.' + (p.throw ? 't' : '') + (p.block || '') + (p.unarmed ? 'u' : '') + (p.fly ? 'f' + p.W + (p.D ? (p.D > 0 ? 'd' : 'u') : '') + (p.L || '') : '') + (p.var || ''));
  // on the wing everything hung on the trunk follows the beat a little late (js/turn.js bent() does the same for the side view):
  // p.J = { R, L: [thigh, shin], how far each swings from straight down (+ ahead) on the near and far leg, tl(g): the tail g of
  // the way along (+ hanging down), hd: the head against the body's bob, droop: the tail let down (braking, dangling) }
  const HANG = [[-0.34, -0.98, 0.14, 0.44], [0.55, 0.45, 0.04, 0.1], [-0.02, -0.44, 0.17, 0.52]];
  function limp(p) { if (!p.fly) return p; const s = Math.max(-1, Math.min(1, p.W || 0)), D = p.D || 0, c = -D * Math.sqrt(1 - s * s), at = (d) => (D || Math.abs(s) > 0.9 ? c * Math.cos(PI * d) + s * Math.sin(PI * d) : 0.25 * s), H = HANG[p.L || 0], leg = (d) => [H[0] + H[2] * at(1.2 + d), H[1] + H[3] * at(1.55 + d)];
    p.J = { R: leg(0), L: leg(0.22), tl: (g) => at(1.2 + 0.6 * g), hd: at(1.75), droop: p.L === 1 ? 0.9 : p.L === 2 ? 0.45 : 0 }; return p; }
  let area = 0; const AREA = 20e6; // (pixels kept: about 80 MB)
  // cut a frame down to what is painted on it: less to keep, and faster to draw (what a frame gives in px from its feet, like the claw tips in rake, needs no moving)
  function trim(f) { if (!f || !f.c) return f || null; const c = f.c, w = c.width, h = c.height, d = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer); let a = w, b = -1, t = h, e = -1;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (d[i]) { if (x < a) a = x; if (x > b) b = x; if (y < t) t = y; e = y; }
    if (b < 0 || (b - a + 1) * (e - t + 1) > w * h * 0.8) return f; const [c2, g2] = G.Art.canvas(b - a + 1, e - t + 1); g2.drawImage(c, -a, -t); const mv = (q) => (q ? [q[0] - a, q[1] - t] : q);
    const o = Object.assign({}, f, { c: c2, ax: f.ax - a, ay: f.ay - t }); if (f.face) o.face = Object.assign({}, f.face, { x: f.face.x - a, y: f.face.y - t }); if (f.handF) { o.handF = mv(f.handF); o.hand = mv(f.hand); o.elbow = mv(f.elbow); } return o; }
  // Painting a frame takes a millisecond or two: a drawing asks with `tick` and gets what is ready, a few being painted each
  // screen frame; wanted ones wait their turn (a unit shows its last picture meanwhile), so a busy fight never hitches
  let tickAt = -1, spent = 0; const BUDGET = 4;
  function frame(key, tier, dir, p, tick) {
    const gen = REG[key]; if (!gen) return null; const id = key + '|' + tier + dir + pk(p); let f = cache.get(id);
    if (f === undefined && tick) { const now = performance.now(); if (tick !== tickAt) { tickAt = tick; spent = 0; } if (spent > BUDGET) return undefined; f = frame(key, tier, dir, p); spent += performance.now() - now; return f; }
    if (f === undefined) { try { const S = G.Gait && p.walk != null && (p.k == null || p.go) && !p.fly && !p.live && (LV[key] && LV[key].side ? G.Art.measure(key, tier) : G.Art.sprite(key, tier)); const p1 = Object.assign({ tier, st: S ? G.Gait.at(S, p.walk, views[dir]) : null }, p), N = S && G.Gait.NOW; if (N) { N.key = key; N.walk = p1.walk = p.walk + 0.00037; } /* (its grain and tatters stay as they are from step to step) */ try { f = G.Art.unitDo(() => gen(views[dir], limp(p1), tier, key)) || null; } finally { if (N) N.key = null; } } catch (e) { f = null; if (!bad[key + dir]) { bad[key + dir] = 1; console.warn('[warcamp] eight', key, dir, e && e.stack); } } f = trim(f); cache.set(id, f); if (f) { area += f.c.width * f.c.height; for (const [k, v] of cache) { if (area < AREA) break; if (k === id) continue; cache.delete(k); if (v) area -= v.c.width * v.c.height; } } } // (over the limit, the ones longest unused go)
    else if (f && area > AREA * 0.6) { cache.delete(id); cache.set(id, f); }
    return f;
  }
  // the way a unit is drawn facing: its heading (js/motion.js) in eighths, holding on a little so it never flickers between two
  function wayOf(u, th) { const q = ((th / (PI / 4)) % 8 + 8) % 8, w = u._way; if (w != null) { let d = Math.abs(q - w); if (d > 4) d = 8 - d; if (d < 0.62) return w; } return (u._way = Math.round(q) % 8); }
  // where a unit's chains and whips hang in the view it was last drawn in: a frame's ropesAt, [{ x, y, a, s, back }] px from the feet,
  // in the order of its side frames' ropes (null: the side view's own, or this view names none)
  const ropesOf = (u) => { const e = mode === 'eight' && u._e8; if (!e) return null; if (!e.ropesAt && e.ropes) e.ropesAt = e.ropes.map((r) => r && Object.assign({}, r, { x: r.x - e.ax, y: r.y - e.ay })); return e.ropesAt || null; }; // (or its ropes, in the frame's own pixels)
  // chimneys in the view it was last drawn in: [[x, y], ...] from the feet, mirrored as drawn
  const stacksOf = (u) => { const e = mode === 'eight' && u._e8; return e && e.stacks ? e.stacks.map(([x, y]) => [x * (u._e8s || 1), y]) : null; };
  const on = (u) => mode === 'eight' && !!REG[u.def.sprite || (u.spr && u.spr.key)];
  // what the unit is doing, read off its own clocks rather than its side frame, so each view can move in more steps
  function poseOf(u, f, time) {
    const src = (f._src && f._src.pose) || {}, S = u.spr, p = { unarmed: !!src.unarmed }, fl = S.fly && (u.alt > 6 || u.z > 6 || u.aloft || u.channel);
    if (S.live) return Object.assign({}, src, { live: 1, unarmed: !!src.unarmed });
    if (src.throw || u.throwA) { p.throw = 1; p.k = (src.throw ? src.throw === 1 : !u.throwA.done) ? 3 : 5; } // (a hurled rock or tree has no throw frame of its own from the side, but these views do)
    else if (u.swing > 0 && !u.gulp) { const s0 = u._sw0 = Math.max(u.swing, u._swL > 0 && u.swing <= u._swL + 1e-6 ? u._sw0 || 0.25 : 0.0), t = s0 > 0.14 ? (u.swing > 0.13 ? 0.5 * (s0 - u.swing) / Math.max(0.01, s0 - 0.13) : 0.5 + 0.5 * (0.13 - u.swing) / 0.13) : 0.5 + 0.5 * (s0 - u.swing) / Math.max(0.01, s0); // (the blow lands half way)
      const L = LV[S.key || (S.walk[0]._src && S.walk[0]._src.key)]; if (L) p.s = (Math.max(0, Math.min(L.atk - 1, Math.floor(t * L.atk))) + 0.5) / L.atk;
      p.k = Math.max(0, Math.min(8, Math.floor((L ? p.s : t) * 9))); p.shot = !!(S.shoot && (u.swingKind ? u.swingKind === 'shot' : u.def.ranged)); if (u.atkVar) p.var = u.atkVar;
      if (u._sm && G.Gait && !fl && !u.gulp) { const N = G.Gait.N8(S); p.walk = Math.floor((((u.anim * N) / 4) % N + N) % N) * 4 / N; p.k = p.k < 2 ? 1 : p.k < 4 ? 3 : p.k < 6 ? 5 : 7; if (p.s != null) p.s = [0, 0.17, 0, 0.39, 0, 0.55, 0, 0.8][p.k]; p.go = 1; } } // (go: the blow over walking legs, in four steps)
    u._swL = u.swing || 0;
    if (src.block) p.block = src.block;
    const mv = u.walkVis != null ? u.walkVis : u.moving; if (fl) { p.fly = 1; const st = p.k == null ? 4 : 2; p.W = Math.max(-1, Math.min(1, Math.round((G.wingW ? G.wingW(u, time) : 0) * st) / st)); const F = u._fl; if (F && G.Turn && G.Turn.foldOf(S)) { const l = F.wl - F.w; p.D = p.k != null || Math.abs(p.W) > 0.9 || Math.abs(l) < 0.1 ? 0 : l > 0 ? 1 : -1; p.L = F.leg | 0; } } else if (p.k == null) { if (mv) { const N = G.Gait ? G.Gait.N8(S) : 8; p.walk = Math.floor((((u.anim * N) / 4) % N + N) % N) * 4 / N; } else { p.idle = 1; const L = LV[S.key || (S.walk[0]._src && S.walk[0]._src.key)]; if (L) { p.in = L.idle; const t = (time || 0) + (u._i0 != null ? u._i0 : (u._i0 = ((u.x || 0) * 0.37 + (u.y || 0) * 0.61) % L.loop)); p.ii = ((Math.floor(t / L.loop * L.idle) % L.idle) + L.idle) % L.idle; } } } // (its place in the stride, by the ground it has covered: js/gait.js)
    return p;
  }
  function of(u, f, th, time) {
    if (mode !== 'eight' || !f || !f._src || !REG[f._src.key]) return null; const [n, sx] = WAYS[wayOf(u, th)], V = views[n];
    const L = LV[f._src.key], sd = n === 'e', ls = L && L.side, p = !sd || ls || SIDE[f._src.key] ? poseOf(u, f, time) : null; if (sd && !ls && !(p && p.fly)) { u._e8 = null; return { f, sx, V }; } let e = frame(f._src.key, f._src.tier, n, p, sd && !(u._e8 && u._e8n === n) ? 0 : time || 1); /* (from the side its first picture is made at once: the side sprite's own wings never show for a moment in between) */ if (e === undefined && p.go) e = cache.get(f._src.key + '|' + f._src.tier + n + pk(Object.assign({}, p, { go: 0, walk: undefined })));
    if (e) { u._e8 = e; u._e8n = n; u._e8s = sx; } else if (e === undefined) { if (p.fly) { const L = p.L; for (const l of [0, 2, 1]) if (l !== L && !e) { p.L = l; e = cache.get(f._src.key + '|' + f._src.tier + n + pk(p)); } p.L = L; } if (e) { u._e8 = e; u._e8n = n; u._e8s = sx; } else e = u._e8 && u._e8n === n ? u._e8 : /* (on the wing: the same beat with its legs carried another way, for a moment) */ cache.get(f._src.key + '|' + f._src.tier + n + pk({ idle: 1, ii: 0, in: L && L.idle })) || null; }
    return e ? { f: e, sx, V } : { f, sx: Math.cos(th) < 0 ? -1 : 1, V: views.e };
  }
  // while a battle is being set up, its kinds are painted ahead, a few ms at a time between screen frames: ready stance and
  // walks first, then the blows, so the first seconds of the fight already have every view
  let queue = [], seen = new Set(), busy = false;
  function prewarm(units) { if (mode !== 'eight') return; const a = [], b = [], c = [];
    for (const u of units) { const S = u.spr, src = S && S.walk && S.walk[0] && S.walk[0]._src, key = src && src.key; if (!key || !REG[key]) continue; const id = key + '|' + src.tier; if (seen.has(id)) continue; seen.add(id); if (G.Gait) a.push(['side', S]);
      const air = !!(S.fly && (u.def.fly || u.hover)), shot = !!(S.shoot && u.def.ranged);
      const L = LV[key]; for (const d of (L && L.side) || (air && SIDE[key]) ? ['e', 'se', 'ne', 's', 'n'] : ['se', 'ne', 's', 'n']) { if (!air) { a.push([key, src.tier, d, L ? { idle: 1, ii: 0, in: L.idle } : { idle: 1 }]); if (L) for (let i = 1; i < L.idle; i++) (d === 'e' || d === 'se' ? b : c).push([key, src.tier, d, { idle: 1, ii: i, in: L.idle }]); { const N = G.Gait ? G.Gait.N8(S) : 8; for (let w = 0; w < N; w++) a.push([key, src.tier, d, { walk: w * 4 / N }]); } if (L) for (let i = 0; i < L.atk; i++) { const s = (i + 0.5) / L.atk; b.push([key, src.tier, d, { k: Math.floor(s * 9), s, shot }]); } else for (let k = 0; k < 9; k++) b.push([key, src.tier, d, { k, shot }]); }
        else { for (let W = -1; W <= 1; W += 0.25) for (const D of Math.abs(W) > 0.9 ? [0] : [1, -1]) { a.push([key, src.tier, d, { fly: 1, W, D, L: 0 }]); if (d === 'se' || d === 'ne') b.push([key, src.tier, d, { fly: 1, W, D, L: 2 }]); } } } }
    queue = queue.concat(a, b, c); if (queue.length && !busy) { busy = true; setTimeout(work, 60); } }
  function work() { const t0 = performance.now(); while (queue.length && performance.now() - t0 < 5) { const [k, t, d, p] = queue.shift(); if (k === 'side') { if (G.Gait.prep(t)) queue.unshift([k, t]); continue; } /* (its stride from the side, step by step: js/gait.js) */ if (mode === 'eight') frame(k, t, d, Object.assign({ unarmed: false }, p)); } if (queue.length) setTimeout(work, 12); else busy = false; }

  // ---------------------------------------------------------------- two-legged folk ----------------------------------------------------------------
  const A = G.Art, shade = A.shade, K = G.Sculpt, INK = '#1a1012';
  const mixc = (a, b, t) => { const p = A.hex(a), q = A.hex(b); return '#' + p.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (q[i] - v) * t))).toString(16).padStart(2, '0')).join(''); };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // the skeleton, in body space ([f ahead, z to its right, y up], px). o: build, headR, legs, torso, hunch, arms (fractions of h), wkind, two, bow, shield
  // A blow is drawn in nine steps between key poses: ready, wound up, struck, followed through.
  const EASE = [0.45, 0.8, 1, 1]; // (wind-up: quick to rise, then held)
  function pose3(p, h, o, V) {
    const k = p.k, b = o.build || 1, W = p.shot && o.wkind !== 'cast' ? 'shoot' : p.shot ? 'cast' : o.wkind || 'slash', mv = k == null && !p.idle, ph = (p.walk || 0) * PI / 2, sw = mv ? Math.sin(ph) : 0, cw = mv ? Math.cos(ph) : 0;
    // how far into each key pose: a (wound up), c (struck), e (followed through); what is left is the ready stance
    let a = 0, c = 0, e = 0; if (k != null) { if (k < 4) a = EASE[k]; else if (k === 4) { a = 0.25; c = 0.75; } else if (k === 5) c = 1; else if (k === 6) { c = 0.35; e = 0.65; } else if (k === 7) e = 1; else e = 0.5; }
    const mix = (r, A1, C1, E1) => { const q = 1 - a - c - e; return r.map((v, i) => v * q + A1[i] * a + C1[i] * c + (E1 || C1)[i] * e); }, m1 = (r, x, y, z) => r * (1 - a - c - e) + x * a + y * c + z * e;
    const bow = !!o.bow && !p.unarmed, calm = W === 'cast' || W === 'shoot' || bow, lk = o.legs || 0.3, hun = o.hunch || 0, hw = 0.075 * h * b, sz = (o.shoulders || 0.165) * h * b;
    const lean = m1(mv ? 0.02 : 0, calm ? -0.02 : -0.05, calm ? 0.03 : 0.1, 0.07) * h, crouch = m1(0, 0.02, calm ? 0 : 0.04, 0.02) * h, W3 = p.st, bob = W3 ? W3.bob - W3.mid * 0.8 : mv ? Math.abs(cw) * 0.022 * h : 0, hipY = lk * h + bob - crouch, chY = hipY + (o.torso || 0.17) * h * (1 - hun * 0.12);
    const st = [m1(sw * 0.17, -0.02, calm ? -0.06 : 0.15, 0.13), m1(-sw * 0.17, 0.1, calm ? 0.1 : -0.12, -0.1)], up = mv ? 0.075 * h : 0;
    const ftR = W3 ? [W3.feet[0].x, hw + 0.012 * h, W3.feet[0].h, W3.feet[0].up] : [st[0] * h, hw + 0.012 * h, Math.max(0, cw) * up], ftL = W3 ? [W3.feet[1].x, -hw - 0.012 * h, W3.feet[1].h, W3.feet[1].up] : [st[1] * h, -hw - 0.012 * h, Math.max(0, -cw) * up], // (walking: p.st, each foot where the stride has it)
      hpR = [lean * 0.15, hw * 0.85, hipY], hpL = [lean * 0.15, -hw * 0.85, hipY];
    const kn = (q, f) => [(q[0] + f[0]) / 2 + (0.03 + (f[3] != null ? f[3] : f[2]) / h * 0.8) * h, (q[1] + f[1]) / 2 * 1.05, (q[2] + f[2]) / 2 + 0.02 * h], hr = (o.headR || 0.185) * h;
    const chest = [lean + hun * 0.05 * h, 0, chY], neck = [chest[0] + (0.01 + hun * 0.08) * h, 0, chY + (0.09 - hun * 0.03) * h], head = [neck[0] + (0.02 + hun * 0.09) * h + lean * 0.3, 0, neck[2] + hr * (0.8 - hun * 0.3)];
    const tw = m1(mv ? -sw * 0.14 : 0, calm ? 0.3 : 0.5, calm ? 0.35 : -0.45, calm ? 0.2 : -0.6), sh = (s) => [chest[0] - Math.sin(tw) * sz * s, Math.cos(tw) * sz * s, chest[2] + 0.055 * h], shR = sh(1), shL = sh(-1), R = (o.arms || 0.27) * h;
    const N = (v, l) => { const q = Math.hypot(...v) || 1; return v.map((x) => x / q * l); }, to = (s, v, l) => { const q = N(v, R * l); return [s[0] + q[0], s[1] + q[1], s[2] + q[2]]; };
    const swR = [0.2 - sw * 0.75, 0.22, -0.95], swL = [0.2 + sw * 0.75, -0.22, -0.95]; let vR, vL, wd; // the hands, from the shoulders (in arm's lengths), and the way the weapon points
    if (bow) { vL = mix([0.62, -0.12, -0.5], [0.92, 0.1, 0.1], [0.98, 0.1, 0.12], [0.96, 0.08, 0.06]); vR = mix([0.25 - sw * 0.4, 0.18, -0.85], [0.5, -0.12, 0.12], [0.12, 0.2, 0.2], [0.0, 0.3, 0.15]); wd = [1, 0, 0]; if (k != null && k < 3) vR = lerp3([0.85, -0.5, 0.1], [0.12, 0.2, 0.16], k / 2); }
    else if (p.unarmed || W === 'punch') { vR = mix(swR, [-0.3, 0.35, 0.05], [1, -0.32, 0.02], [0.8, -0.45, -0.2]); vL = mix(swL, [0.6, -0.2, 0.05], [-0.2, -0.3, -0.3], [0.1, -0.3, -0.4]); wd = [1, 0, 0]; }
    else if (W === 'cast') { vR = mix([0.6, 0.3, -0.45], [0.3, 0.35, 0.85], [0.98, -0.1, 0.2], [0.85, 0, 0.05]); wd = mix([0.05, 0.05, 1], [-0.15, 0.1, 1], [0.75, -0.1, 0.65], [0.5, 0, 0.85]); vL = mix(swL, [0.55, -0.45, 0.35], [0.8, -0.35, 0.25], [0.5, -0.4, -0.2]); }
    else if (W === 'thrust') { vR = mix([0.45, 0.32, -0.55], [-0.25, 0.4, -0.3], [0.98, -0.12, -0.05], [0.7, 0, -0.25]); wd = mix(o.level ? [1, 0, 0.1] : [0.6, 0.05, 0.8], [1, -0.02, 0.18], [1, -0.03, -0.02], [1, 0, 0.05]); }
    else if (W === 'stab') { vR = mix([0.6, 0.3, -0.45], [-0.1, 0.55, 0.35], [0.98, -0.4, -0.12], [0.6, -0.65, -0.35]); wd = mix([0.8, 0, 0.6], [0.5, 0.1, 0.85], [0.95, -0.35, -0.15], [0.5, -0.8, -0.3]); vL = o.shield ? null : mix(swL, [0.65, -0.3, -0.1], [-0.2, -0.45, -0.4], [0, -0.4, -0.5]); }
    else if (W === 'smash') { vR = mix([0.55, 0.3, -0.5], [-0.15, 0.1, 0.95], [0.95, -0.2, -0.3], [0.7, -0.3, -0.65]); wd = mix([0.35, 0.05, 0.9], [-0.7, 0, 0.7], [0.95, -0.12, -0.25], [0.7, -0.25, -0.65]); }
    else { vR = mix([0.55, 0.32, -0.5], [-0.05, 0.6, 0.8], [0.92, -0.3, -0.15], [0.45, -0.85, -0.45]); wd = mix([0.5, 0.12, 0.85], [-0.35, 0.6, 0.75], [0.9, -0.3, -0.05], [0.15, -0.95, -0.35]); }
    if (o.two && vL === undefined) { vR = [vR[0], vR[1] - (1 - a) * 0.3, vR[2]]; }
    if (V && V.back && c + e > 0 && !bow) { const q = c + e; vR = [vR[0], vR[1] + (V.n === 'n' ? 0.75 : 0.25) * c + 0.1 * q, vR[2] + 0.42 * c]; wd = [wd[0], wd[1] + (V.n === 'n' ? 0.5 : 0) * c, wd[2] + 0.75 * c]; }
    if (p.throw) { vR = k < 4 ? [-0.4, 0.4, 0.75] : [0.98, -0.2, 0]; wd = k < 4 ? [-0.5, 0.1, 0.85] : [1, 0, 0]; }
    if (p.block && o.shield) vL = p.block === 2 ? [0.9, 0.25, 0.1] : [0.8, 0.1, -0.2]; else if (o.shield && !bow) vL = mix([0.5, -0.3, -0.42], [0.62, -0.1, -0.2], [0.25, -0.55, -0.4], [0.35, -0.4, -0.4]);
    const armLen = (v) => Math.min(1, Math.max(0.55, Math.hypot(...v))), hdR = to(shR, vR, armLen(vR)); wd = N(wd, 1);
    const hold = (o.two || 0) * h, hdL = vL ? to(shL, vL, armLen(vL)) : hold ? [Math.max(0.13 * h, hdR[0] - wd[0] * hold), hdR[1] - wd[1] * hold, hdR[2] - wd[2] * hold] : to(shL, mv || p.idle ? swL : m1(0, 1, 0, 0) ? [0.5, -0.4, -0.2] : [-0.35, -0.5, -0.5], 0.9);
    const elb = (s, q, w) => { const L = Math.hypot(q[0] - s[0], q[1] - s[1], q[2] - s[2]), bend = Math.sqrt(Math.max(0, R * R * 1.03 - L * L)) * 0.5; return [(s[0] + q[0]) / 2 - bend * 0.4, (s[1] + q[1]) / 2 + w * bend * 0.6, (s[2] + q[2]) / 2 - bend * 0.7]; };
    return { h, k, b, sw, cw, mv, a, c, e, lean, hipY, hpR, hpL, knR: kn(hpR, ftR), knL: kn(hpL, ftL), ftR, ftL, chest, neck, head, hr, shR, shL, elR: elb(shR, hdR, 1), elL: elb(shL, hdL, -1), hdR, hdL, wd, sz, hw, tw, R };
  }

  // ---------- weapons: painted lying along +x from the grip, shortened when they point at you or away; they return nothing ----------
  // o: the unit's own colours ({ c, c2, ... }); u: a size step (h / 23)
  const WPN = {
    dagger: { len: 0.24, draw(P, u, T, o) { P.l(-1.2 * u, 0, 0, 0, 1.7 * u, '#4a2c18'); P.l(0.4 * u, -1.1 * u, 0.4 * u, 1.1 * u, 1.1 * u, o.g || '#8a8a90'); P.p([[0.8 * u, -0.95 * u], [3.6 * u, -0.8 * u], [5.6 * u, 0.2 * u], [0.8 * u, 0.95 * u]], o.c || '#aab0ba'); P.l(1.2 * u, -0.4 * u, 4.4 * u, -0.1 * u, 0.9, shade(o.c || '#aab0ba', 0.45)); } },
    sword: { len: 0.44, draw(P, u, T, o) { const c = o.c || '#b4bcc8', L = (o.l || 9.4) * u, w = (o.w || 1.05) * u; P.l(-1.8 * u, 0, 0, 0, 1.7 * u, '#4a2c18'); P.px(-2.2 * u, -0.5, o.g || '#8a7a50'); P.l(0.5 * u, -1.9 * u, 0.5 * u, 1.9 * u, 1.3 * u, o.g || '#8a7a50'); P.p([[1 * u, -w], [L - 1.8 * u, -w * 0.9], [L, 0], [L - 1.8 * u, w * 0.9], [1 * u, w]], shade(c, -0.2)); P.p([[1 * u, -w], [L - 1.8 * u, -w * 0.9], [L, 0], [1 * u, 0.1]], shade(c, 0.4)); } },
    axe: { len: 0.44, draw(P, u, T, o) { const c = o.c || '#a8aeb8', L = (o.l || 8.4) * u, r = (o.r || 2.9) * u; P.l(-2 * u, 0, L, 0, 1.6 * u, o.h || '#6a4526'); P.p([[L - 2.6 * u, -0.6 * u], [L - 3.2 * u, -r], [L - 1 * u, -r - 0.7 * u], [L + 1.4 * u, -r * 0.9], [L - 0.2 * u, -0.5 * u]], c); P.l(L - 3 * u, -r, L + 1.1 * u, -r * 0.95, 1, shade(c, 0.5));
      if (o.double) { P.p([[L - 2.6 * u, 0.6 * u], [L - 3.2 * u, r], [L - 1 * u, r + 0.7 * u], [L + 1.4 * u, r * 0.9], [L - 0.2 * u, 0.5 * u]], shade(c, -0.15)); P.l(L - 3 * u, r, L + 1.1 * u, r * 0.95, 1, shade(c, 0.2)); } else if (T >= 3) P.p([[L - 2 * u, 0.5 * u], [L - 1.2 * u, 2.2 * u], [L - 0.6 * u, 0.5 * u]], shade(c, -0.2)); } },
    spear: { len: 0.62, back: 0.3, draw(P, u, T, o) { const c = o.c || '#b4bcc8', L = (o.l || 13) * u; P.l(-(o.back || 6) * u, 0, L - 2 * u, 0, 1.3 * u, o.h || '#7a5230'); P.p([[L - 3 * u, -1.4 * u], [L + 1.4 * u, 0], [L - 3 * u, 1.4 * u], [L - 2.2 * u, 0]], c); P.l(L - 2.4 * u, -0.5 * u, L + 0.6 * u, 0, 0.9, shade(c, 0.5)); } },
    fork: { len: 0.6, draw(P, u, T, o) { const c = o.c || '#aab0ba', L = 11 * u; P.l(-6 * u, 0, L - 1 * u, 0, 1.4 * u, o.h || '#7a5230'); P.l(L - 1 * u, -2 * u, L - 1 * u, 2 * u, 1.2, c); for (const y of [-2, 0, 2]) P.l(L - 1 * u, y * u, L + 2.4 * u, y * u, 1.1, y < 0 ? shade(c, 0.35) : c); } },
    scythe: { len: 0.6, draw(P, u, T, o) { const c = o.c || '#c4ccd8', L = 12 * u; P.l(-6 * u, 0, L, 0, 1.4 * u, o.h || '#6a4526'); P.p([[L - 0.6 * u, 0.4 * u], [L + 1.4 * u, -1 * u], [L + 0.6 * u, -4.4 * u], [L - 2.4 * u, -6 * u], [L - 0.8 * u, -3.4 * u], [L - 0.8 * u, -1.2 * u]], c); P.l(L + 0.9 * u, -1.2 * u, L + 0.2 * u, -4.2 * u, 0.9, shade(c, 0.45)); } },
    club: { len: 0.42, draw(P, u, T, o) { const c = o.c || '#7a5230'; P.cap(-1.8 * u, 0, 8 * u, 0, 0.8 * u, 1.9 * u, shade(c, -0.25)); P.cap(-1.8 * u, -0.3 * u, 7.6 * u, -0.5 * u, 0.5 * u, 1.2 * u, c); if (T >= 2) for (const [x, y] of [[6, -2], [8, -1.6], [7, 1.8], [9.6, 0]]) P.px(x * u, y * u, o.s || '#c8ccd4'); } },
    staff: { len: 0.6, draw(P, u, T, o) { const L = 10 * u; P.l(-8 * u, 0, L, 0, 1.4 * u, o.h || '#6a4526'); P.e(L, 0, 1.9 * u, 1.9 * u, shade(o.c || '#6ae0a0', -0.35)); P.e(L - 0.2 * u, -0.3 * u, 1.3 * u, 1.3 * u, o.c || '#6ae0a0'); P.px(L - 0.6 * u, -0.8 * u, '#ffffff'); } },
  };
  // the bow: held upright in the left hand; its curve faces the way the archer does. bend 0..1: how far the string is drawn
  function drawBow(P, g, V, hd, S, o, bend, hR) { const at = V.at, L = (o.l || 0.27) * S.h, col = o.c || '#7a5230', u = S.h / 23, tip = (s) => at(hd[0] - (0.055 + bend * 0.05) * S.h, hd[1], hd[2] + s * L * (1 - bend * 0.08)), mid = (s) => at(hd[0] + 0.045 * S.h, hd[1] - 0.075 * S.h * Math.abs(V.s), hd[2] + s * L * 0.55), a = tip(1), b = tip(-1), m = at(...hd), p1 = mid(1), p2 = mid(-1), nock = bend > 0.05 ? at(...hR) : null;
    const str = () => { g.strokeStyle = o.str || '#e4dcc4'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(a[0], a[1]); if (nock) g.lineTo(nock[0], nock[1]); g.lineTo(b[0], b[1]); g.stroke(); }; if (V.front) str();
    for (const [w, c] of [[2.7 * u, INK], [1.6 * u, col]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(p1[0], p1[1], m[0], m[1]); g.quadraticCurveTo(p2[0], p2[1], b[0], b[1]); g.stroke(); } P.l(p1[0], p1[1], m[0], m[1], 0.8, shade(col, 0.35));
    if (nock) { const t = at(hd[0] + 0.1 * S.h, hd[1], hd[2]); P.l(nock[0], nock[1], t[0], t[1], 1, '#c8b088'); P.px(t[0], t[1], '#eef2f8'); } if (!V.front) str(); }
  // ---------- shields: a face turned the way the unit looks ----------
  const SHD = {
    round(P, x, y, w, h, o, front) { P.e(x, y, w + 0.9, h + 0.9, INK); P.e(x, y, w, h, o.rim || '#6a6e78'); P.e(x, y, w - 0.9, h - 0.9, front ? o.c || '#8a5a30' : '#6a4526'); if (front) { P.e(x - w * 0.25, y - h * 0.3, w * 0.45, h * 0.35, shade(o.c || '#8a5a30', 0.18)); if (o.c2) P.l(x, y - h + 1, x, y + h - 1.4, Math.max(1, w * 0.3), o.c2); P.e(x, y, Math.max(0.9, w * 0.3), Math.max(0.9, h * 0.28), o.rim || '#aab0ba'); P.px(x - 0.5, y - 0.6, '#e8ecf2'); } else { P.l(x - w * 0.6, y - h * 0.25, x + w * 0.6, y - h * 0.25, 1, '#3a2414'); P.l(x - w * 0.6, y + h * 0.3, x + w * 0.6, y + h * 0.3, 1, '#3a2414'); } },
    kite(P, x, y, w, h, o, front) { const f = (q) => [[x - w - q, y - h * 0.8 - q], [x + w + q, y - h * 0.8 - q], [x + w + q, y + h * 0.1], [x, y + h + q * 1.4], [x - w - q, y + h * 0.1]]; P.p(f(0.9), INK); P.p(f(0), o.rim || '#aab0ba'); P.p(f(-0.9), front ? o.c || '#2a4a9a' : '#6a4526');
      if (front) { P.p([[x - w + 1, y - h * 0.8 + 1], [x - 0.2, y - h * 0.8 + 1], [x - 0.2, y + h * 0.6], [x - w + 1, y]], shade(o.c || '#2a4a9a', 0.2)); if (o.c2) { P.l(x, y - h * 0.55, x, y + h * 0.5, 1.1, o.c2); P.l(x - w * 0.55, y - h * 0.15, x + w * 0.55, y - h * 0.15, 1.1, o.c2); } } else P.l(x - w * 0.5, y - h * 0.2, x + w * 0.5, y - h * 0.2, 1, '#3a2414'); },
  };

  // ---------- heads: one painter per race and one per kind of hat. G: { P, g, V, x, y, r, T, S (the spec), k (the blow), at3(f, z, y): a point on the head in head radii } ----------
  const eye = (G, f, z, y, col, big) => { const [x, Y, d] = G.at3(f, z, y); if (d < 0.02) return; const X = Math.round(x), yy = Math.round(Y); if (big) { G.P.px(X, yy - 1, shade(G.skin, -0.5)); } G.P.px(X, yy, col); };
  const HEAD = {
    goblin(G) { const { P, V, x, y, r, skin } = G, d = shade(skin, -0.14), back = V.back, open = G.S3.c > 0.5 || G.S3.a > 0.7;
      const ear = (z) => { const a = G.at3(-0.1, z * 0.8, 0.28), far = G.V.c > 0 && z * G.V.c < 0, b = far ? G.at3(-0.5, z * 1.7, 0.62) : G.at3(-0.8, z * 2.2, 0.8), c = G.at3(0.05, z * 0.85, -0.3), near = a[2] > -0.1; P.poly([a, b, c], near ? skin : d, 0.75); if (!back && Math.abs(b[0] - a[0]) > r * 0.6) P.p([K.mix2(a, c, 0.35), K.mix2(a, b, 0.72), K.mix2(a, c, 0.8)], '#a8584a'); else if (back) P.l(a[0], a[1], b[0], b[1], 0.9, shade(skin, 0.2)); };
      for (const z of [-1, 1]) if (G.at3(0, z, 0)[2] <= 0.3 || V.n === 's' || back) ear(z);
      P.mus(x, y - r * 0.08, r * 0.98, r * 0.86, 0, skin, 0.75, 0.22); if (!back) P.mus(...G.at3(0.32, 0, -0.5).slice(0, 2), r * 0.6, r * 0.42, 0, skin, 0, 0.1);
      if (V.n === 'se') ear(1);
      if (back) { if (V.n === 'ne') { const n = G.at3(1.45, 0, -0.15); P.seg(G.at3(0.8, 0, 0.05), n, r * 0.24, r * 0.16, skin, 0.5); } P.er(x, y + r * 0.35, r * 0.6, r * 0.3, 0, shade(skin, -0.2)); return; }
      const m = G.at3(0.75, 0, -0.55); if (open) { P.e(m[0], m[1] + r * 0.06, r * 0.42, r * 0.24, '#3a0e10'); P.px(m[0] - r * 0.34, m[1] - 1, '#f6f0dc'); P.px(m[0] + r * 0.3, m[1] - 1, '#f6f0dc'); } else { P.l(m[0] - r * 0.4, m[1], m[0] + r * 0.42, m[1], 0.9, '#3a1414'); P.px(m[0] - r * 0.36, m[1] + 0.6, '#f6f0dc'); P.px(m[0] + r * 0.34, m[1] + 0.6, '#f6f0dc'); }
      for (const z of [-0.46, 0.46]) eye(G, 0.75, z, 0.1, '#ffe23a', true); // yellow eyes under a dark brow
      if (V.n === 's') { P.mus(x, y + r * 0.2, r * 0.27, r * 0.42, 0, shade(skin, 0.12), 0, 0.35); P.px(x, y + r * 0.62, shade(skin, -0.55)); } else P.seg(G.at3(0.85, 0, 0.02), G.at3(1.75, 0, -0.32), r * 0.27, r * 0.17, shade(skin, 0.06), 0.55); }, // the long nose: at you, or off to the side
    orc(G) { const { P, V, x, y, r, skin } = G, back = V.back, open = G.S3.c > 0.5; const ear = (z) => { const a = G.at3(-0.1, z * 0.9, 0.2), b = G.at3(-0.35, z * 1.45, 0.42), c = G.at3(0, z * 0.9, -0.2); P.poly([a, b, c], shade(skin, -0.12), 0.6); }; for (const z of [-1, 1]) ear(z);
      P.mus(x, y - r * 0.12, r * 0.96, r * 0.9, 0, skin, 0.75, 0.2); const j = G.at3(0.3, 0, -0.52); P.mus(j[0], j[1], r * (back ? 0.72 : 0.84), r * 0.48, 0, skin, 0, 0.1);
      if (back) { P.er(x, y + r * 0.5, r * 0.66, r * 0.3, 0, shade(skin, -0.22)); return; }
      const m = G.at3(0.8, 0, -0.5); if (open) P.e(m[0], m[1], r * 0.42, r * 0.24, '#3a0e10'); else P.l(m[0] - r * 0.45, m[1], m[0] + r * 0.45, m[1], 0.9, '#2a1010');
      for (const z of [-0.42, 0.42]) { const t = G.at3(0.8, z, -0.42); if (t[2] > 0) { P.l(t[0], t[1] + r * 0.1, t[0] + (z > 0 ? -0.3 : 0.3), t[1] - r * 0.42, 1.2, '#f4ecd4'); } eye(G, 0.78, z * 0.95, 0.12, '#ffd23a', true); } // tusks, eyes
      const n = G.at3(0.98, 0, -0.12); P.mus(n[0], n[1], r * 0.24, r * 0.2, 0, shade(skin, 0.05), 0, 0.2); P.px(n[0] - 0.6, n[1] + r * 0.16, shade(skin, -0.5)); if (V.n === 's') P.px(n[0] + 0.6, n[1] + r * 0.16, shade(skin, -0.5)); },
    human(G) { const { P, V, x, y, r, skin, S, T } = G, back = V.back, el = S.race === 'elf', hair = S.hair && S.hair(T);
      if (hair && hair.long) { const b = G.at3(-0.35, 0, -0.7); P.mus(b[0], b[1] - r * 0.1, r * 0.86, r * (0.85 + hair.long * 0.5), 0, hair.c, 0.7, 0.2); }
      if (el) for (const z of [-1, 1]) { const a = G.at3(-0.05, z * 0.85, 0.12), b = G.at3(-0.5, z * 1.75, 0.75), c = G.at3(0, z * 0.85, -0.2); P.poly([a, b, c], shade(skin, z < 0 ? -0.05 : -0.12), 0.6); }
      P.mus(x, y, r * 0.88, r * 0.92, 0, back && hair ? hair.c : skin, 0.75, 0.2); if (!el && !back) for (const z of [-1, 1]) { const a = G.at3(0, z * 0.92, -0.05); if (V.n === 's' || z > 0) P.e(a[0], a[1], r * 0.18, r * 0.24, shade(skin, -0.15)); }
      if (back) { if (!hair) P.er(x, y + r * 0.45, r * 0.5, r * 0.3, 0, shade(skin, -0.2)); else { P.l(x, y - r * 0.6, x, y + r * 0.5, 0.9, shade(hair.c, -0.3)); P.er(x, y + r * 0.72, r * 0.4, r * 0.26, 0, skin); } if (V.n === 'ne') { const c = G.at3(0.55, 0.55, -0.15); P.er(c[0], c[1], r * 0.3, r * 0.5, 0, skin); } return; }
      if (hair && hair.beard) { const b = G.at3(0.42, 0, -0.62); P.mus(b[0], b[1], r * 0.68, r * 0.5, 0, hair.c, 0, 0.15); const m = G.at3(0.9, 0, -0.42); P.l(m[0] - 1, m[1], m[0] + 1, m[1], 0.9, shade(hair.c, -0.45)); } else { const m = G.at3(0.9, 0, -0.5); P.px(m[0] - 0.5, m[1], shade(skin, -0.42)); P.px(m[0] + 0.5, m[1], shade(skin, -0.42)); }
      for (const z of [-0.42, 0.42]) { const q = G.at3(0.8, z, -0.1); if (q[2] > 0.02) { const X = Math.round(q[0]), YY = Math.round(q[1]); P.px(X, YY - 1, shade(skin, -0.38)); P.px(X, YY, S.eye || '#1c1420'); if (V.n === 's' ? true : z < 0 ? false : true) P.px(X + (z > 0 && V.n === 's' ? -1 : 1), YY, '#f4f0ea'); } } const n = G.at3(1.02, 0, -0.24); P.px(n[0], n[1], shade(skin, -0.22)); if (V.n === 'se') P.px(n[0], n[1] - 1, shade(skin, 0.2));
      if (hair) { const h0 = G.at3(-0.1, 0, 0.5); P.mus(h0[0], h0[1] - r * 0.12, r * 0.92, r * 0.52, 0, hair.c, 0, 0.3); if (V.n === 's') { P.p([[x - r * 0.9, y - r * 0.5], [x - r * 0.55, y - r * 0.5], [x - r * 0.88, y + r * 0.2]], hair.c); P.p([[x + r * 0.9, y - r * 0.5], [x + r * 0.55, y - r * 0.5], [x + r * 0.88, y + r * 0.2]], shade(hair.c, -0.2)); } else P.p([[x - r * 0.95, y - r * 0.5], [x - r * 0.1, y - r * 0.5], [x - r * 0.45, y + r * 0.3], [x - r * 0.88, y + r * 0.3]], shade(hair.c, -0.1)); } },
    skull(G) { const { P, V, x, y, r, skin } = G, back = V.back, open = G.S3.c > 0.5 ? 0.22 : 0; const j = G.at3(0.28, 0, -0.68); P.mus(j[0], j[1] + open * r, r * 0.55, r * 0.34, 0, shade(skin, -0.18), 0.6, 0.1); P.mus(x, y - r * 0.16, r * 0.96, r * 0.86, 0, skin, 0.75, 0.35);
      if (back) { P.l(x - r * 0.1, y - r * 0.7, x + r * 0.15, y + r * 0.2, 0.8, shade(skin, -0.35)); return; } const ch = G.at3(0.45, 0, -0.3); P.er(ch[0], ch[1], r * 0.6, r * 0.42, 0, skin);
      for (const z of [-0.42, 0.42]) { const e = G.at3(0.75, z, 0.0); P.er(e[0], e[1], r * 0.26, r * 0.3, 0, '#140a0c'); if (G.S.glow) P.px(e[0], e[1], G.S.glow(G.T) || '#140a0c'); } const n = G.at3(0.98, 0, -0.3); P.px(n[0], n[1], '#2a1a18'); const m = G.at3(0.7, 0, -0.62); P.l(m[0] - r * 0.4, m[1] + open * r * 0.5, m[0] + r * 0.4, m[1] + open * r * 0.5, 0.9, '#3a2a24'); for (const q of [-0.3, 0.05, 0.36]) P.px(m[0] + q * r, m[1] - 0.7, '#f8f0dc'); },
  };
  const HAT = {
    cap(G, o) { const { P, x, y, r, V } = G, c = o.c; P.poly([[x - r * 1.04, y - r * 0.12], [x - r * 1.0, y - r * 0.62], [x - r * 0.55, y - r * 1.12], [x + r * 0.2, y - r * 1.2], [x + r * 0.78, y - r * 0.95], [x + r * 1.04, y - r * 0.5], [x + r * 1.04, y - r * 0.12]], c, 0.7); P.er(x - r * 0.3, y - r * 0.78, r * 0.45, r * 0.26, -0.3, shade(c, 0.35)); P.p([[x + r * 0.5, y - r * 1.05], [x + r * 1.02, y - r * 0.5], [x + r * 1.02, y - r * 0.2], [x + r * 0.55, y - r * 0.2]], shade(c, -0.28)); P.l(x - r, y - r * 0.2, x + r, y - r * 0.2, 1.1, o.c2 || shade(c, -0.42));
      if (o.nasal && V.front) { const n = G.at3(1, 0, -0.05); P.l(n[0], y - r * 0.2, n[0], n[1] + r * 0.2, 1.3, shade(c, 0.1)); } },
    horned(G, o) { const { P, r } = G, hc = o.horn || '#e4dabc'; const horn = (z) => { const a = G.at3(-0.05, z * 0.78, 0.6), b = G.at3(-0.1, z * 1.45, 1.1), c = G.at3(-0.1, z * 1.3, 1.95); P.seg(a, b, r * 0.24, r * 0.2, hc, 0.6); P.seg(b, c, r * 0.2, r * 0.07, hc, 0.6); }; const far = G.V.c > 0 ? -1 : 0; if (far) horn(far); HAT.cap(G, o); if (far) horn(-far); else { horn(-1); horn(1); } },
    brim(G, o) { const { P, x, y, r } = G, c = o.c, w = (o.w || 1.62) * 0.96, Y = y - r * 0.62; P.er(x, Y, r * w + 0.7, r * 0.34 + 0.7, 0, shade(c, -0.66)); P.er(x, Y, r * w, r * 0.34, 0, shade(c, -0.3)); P.er(x - r * 0.12, Y - r * 0.08, r * w * 0.92, r * 0.25, 0, c); P.mus(x, Y - r * 0.36, r * 0.82, r * 0.54, 0, c, 0.5, 0.35); if (o.c2) P.l(x - r * 0.8, Y - r * 0.14, x + r * 0.8, Y - r * 0.14, Math.max(1, r * 0.26), o.c2); else P.l(x - r * 0.8, Y - r * 0.08, x + r * 0.8, Y - r * 0.08, 0.9, shade(c, -0.45)); },
    great(G, o) { const { P, x, y, r, V } = G, c = o.c; const pl = o.plume; if (pl && V.front) { const p = G.at3(-0.3, 0, 1.15); P.mus(p[0], p[1] + r * 0.05, r * 0.32, r * 0.4, 0, pl, 0.6, 0.3); } P.mus(x, y - r * 0.05, r * 1.02, r * 1.02, 0, c, 0.75, 0.42); P.er(x + r * 0.05, y + r * 0.62, r * 0.78, r * 0.36, 0, shade(c, -0.22));
      if (V.front) { const m = G.at3(0.8, 0, 0.02); P.l(m[0] - r * 0.62, m[1], m[0] + r * 0.62, m[1], 1.5, '#140c10'); if (o.c2) { P.l(m[0] - r * 0.7, m[1] - r * 0.42, m[0] + r * 0.7, m[1] - r * 0.42, 1, o.c2); P.l(m[0], m[1] - r * 0.4, m[0], m[1] + r * 0.72, 1, o.c2); } for (const [a, b] of [[-0.34, 0.45], [0.34, 0.45], [-0.34, 0.75], [0.34, 0.75]]) P.px(m[0] + a * r, m[1] + b * r, shade(c, -0.5)); if (o.open) for (const z of [-0.42, 0.42]) eye(G, 0.8, z, 0, '#f2e6d0'); }
      else { P.l(x, y - r * 0.95, x, y + r * 0.7, 0.9, shade(c, -0.25)); if (o.c2) P.l(x - r * 0.9, y + r * 0.72, x + r * 0.9, y + r * 0.72, 1, o.c2); } if (pl && V.back) { const p = G.at3(-0.55, 0, 0.75), q = G.at3(-0.9, 0, -0.3); P.seg(p, q, r * 0.36, r * 0.24, pl, 0.6); } },
    hood(G, o) { const { P, x, y, r, V } = G, c = o.c; if (V.back) { P.mus(x, y, r * 1.12, r * 1.12, 0, c, 0.75, 0.2); const p = G.at3(-0.4, 0, 0.7); P.mus(p[0], p[1], r * 0.4, r * 0.34, 0, shade(c, 0.06), 0, 0.15); P.l(x, y - r * 0.5, x, y + r * 0.8, 0.9, shade(c, -0.3)); return; }
      const m = G.at3(0.5, 0, -0.06), g = G.g; g.save(); g.beginPath(); g.rect(x - r * 2, y - r * 2, r * 4, r * 4); g.ellipse(m[0], m[1] + r * 0.12, r * (V.n === 's' ? 0.78 : 0.7), r * 0.8, 0, 0, 7, true); g.clip('evenodd'); P.mus(x, y - r * 0.02, r * 1.12, r * 1.12, 0, c, 0.75, 0.24); g.restore(); P.l(m[0] - r * 0.5, m[1] - r * 0.62, m[0] + r * 0.5, m[1] - r * 0.62, 1, shade(c, -0.6)); },
    knot(G, o) { const { P, r, x, y, V } = G, c = o.c; const a = G.at3(-0.3, 0, 0.75), b = G.at3(-0.5, 0, 1.2); if (V.back) P.mus(x, y - r * 0.45, r * 0.6, r * 0.5, 0, c, 0, 0.2); else P.er(x, y - r * 0.86, r * 0.5, r * 0.2, 0, c); P.mus(a[0], a[1], r * 0.32, r * 0.28, 0, c, 0.5, 0.25); P.mus(b[0], b[1], r * 0.4, r * 0.34, 0, c, 0.5, 0.3); },
  };

  // ---------- the trunk ----------
  function trunk(G) { const { P, g, V, S3, h, T, u } = G, o = G.body, c = o.c, s = Math.abs(V.s), cc = Math.abs(V.c), dp = 0.125 * h * S3.b * (o.dep || 1), ws = Math.hypot((S3.sz - 0.02 * h) * s, dp * cc), ww = ws * (o.waist || 0.86), ch = V.at(...S3.chest), hp = V.at(S3.lean * 0.15, 0, S3.hipY), top = ch[1] - 0.085 * h, bot = hp[1] + 0.035 * h, x0 = ch[0], x1 = hp[0];
    const pts = [[x0 - ws * 0.72, top], [x0 + ws * 0.72, top], [x0 + ws, top + 0.05 * h], [x0 + ws * 0.98, ch[1] + 0.03 * h], [x1 + ww, bot], [x1 - ww, bot], [x0 - ws * 0.98, ch[1] + 0.03 * h], [x0 - ws, top + 0.05 * h]];
    P.poly(pts, c, 0.75); g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); const X = (k, y) => { const t = (y - top) / (bot - top); return x0 + (x1 - x0) * t + k * ws; }, mid = (y) => { const t = (y - top) / (bot - top); return x0 + (x1 - x0) * t + V.c * ws * 0.42 * (V.front ? 1 : -1); }, H = bot - top; // mid: the middle of the chest (or back) as seen
    P.p([[X(0.42, top), top], [X(1.2, top), top], [X(1.2, bot), bot], [X(0.3, bot), bot]], shade(c, -0.22)); P.er(X(-0.42, top), top + H * 0.26, ws * 0.42, H * 0.2, 0, shade(c, 0.16)); P.p([[X(-1.2, bot), bot - H * 0.14], [X(1.2, bot), bot - H * 0.14], [X(1.2, bot), bot + 2], [X(-1.2, bot), bot + 2]], shade(c, -0.28));
    if (TRUNK[o.k]) TRUNK[o.k](G, { X, mid, top, bot, H, ws, ww, x0, x1 }, o);
    if (o.belt) { const y = bot - H * 0.2; P.r(X(-1.1, y), y - 0.5, ws * 2.3, Math.max(1, 1.5 * u), o.belt); if (V.front && o.buckle) P.r(mid(y) - 0.8, y - 0.8, Math.max(2, 1.6 * u), Math.max(2, 1.7 * u), o.buckle); }
    g.restore(); return { top, bot, x0, x1, ws, ww, H, X, mid }; }
  const TRUNK = {
    bare(G, t) { const { P, V } = G, c = shade(G.body.c, -0.32), m = t.mid(t.top); if (V.front) { P.l(m, t.top + t.H * 0.14, t.mid(t.bot), t.bot - t.H * 0.2, 0.9, c); P.l(m - t.ws * 0.6, t.top + t.H * 0.46, m + t.ws * 0.6, t.top + t.H * 0.46, 0.9, c); P.px(m - t.ws * 0.4, t.top + t.H * 0.34, shade(G.body.c, -0.42)); P.px(m + t.ws * 0.4, t.top + t.H * 0.34, shade(G.body.c, -0.42)); } else { P.l(m, t.top + t.H * 0.08, t.mid(t.bot), t.bot, 0.9, c); P.l(m - t.ws * 0.52, t.top + t.H * 0.2, m - t.ws * 0.2, t.top + t.H * 0.5, 0.9, c); P.l(m + t.ws * 0.52, t.top + t.H * 0.2, m + t.ws * 0.2, t.top + t.H * 0.5, 0.9, c); } },
    tunic(G, t, o) { const { P, V } = G; if (V.front) { const m = t.mid(t.top); P.p([[m - t.ws * 0.32, t.top - 1], [m + t.ws * 0.32, t.top - 1], [m, t.top + t.H * 0.26]], G.skin); P.l(m, t.top + t.H * 0.3, t.mid(t.bot), t.bot, 0.8, shade(o.c, -0.3)); } else P.l(t.mid(t.top), t.top + t.H * 0.1, t.mid(t.bot), t.bot, 0.8, shade(o.c, -0.26)); },
    vest(G, t, o) { const { P, V } = G, d = shade(o.c, -0.4); if (V.front) { const m = t.mid(t.top); P.p([[m - t.ws * 0.16, t.top - 1], [m + t.ws * 0.16, t.top - 1], [t.mid(t.bot) + t.ws * 0.1, t.bot], [t.mid(t.bot) - t.ws * 0.1, t.bot]], o.under || G.skin); P.l(m - t.ws * 0.2, t.top, t.mid(t.bot) - t.ws * 0.14, t.bot, 0.9, d); P.l(m + t.ws * 0.2, t.top, t.mid(t.bot) + t.ws * 0.14, t.bot, 0.9, d); } else { P.l(t.mid(t.top), t.top + 1, t.mid(t.bot), t.bot, 0.9, d); P.l(t.X(-1, t.top), t.top + t.H * 0.36, t.X(1, t.top), t.top + t.H * 0.36, 0.8, d); } if (o.stud) for (const a of [-0.62, 0.62]) for (const b of [0.28, 0.56]) P.px(t.X(a, t.top), t.top + t.H * b, o.stud); },
    mail(G, t, o) { const { P } = G; for (let y = Math.ceil(t.top) + 1, i = 0; y < t.bot; y++, i++) for (let x = Math.round(t.X(-1, y)) + (i & 1); x < t.X(1, y); x += 2) P.px(x, y, shade(o.c, i % 3 ? -0.3 : 0.25)); },
    plate(G, t, o) { const { P, V } = G, m = t.mid(t.top), d = shade(o.c, -0.42), l = shade(o.c, 0.45); if (V.front) { P.er(m - t.ws * 0.4, t.top + t.H * 0.3, t.ws * 0.36, t.H * 0.22, 0, shade(o.c, 0.22)); P.er(m + t.ws * 0.42, t.top + t.H * 0.32, t.ws * 0.34, t.H * 0.2, 0, shade(o.c, 0.02)); P.l(m, t.top + t.H * 0.1, m, t.top + t.H * 0.55, 0.9, l); } else P.l(m, t.top + t.H * 0.1, m, t.top + t.H * 0.55, 0.9, d); P.l(t.X(-1, t.top), t.top + t.H * 0.58, t.X(1, t.top), t.top + t.H * 0.58, 1, d); P.l(t.X(-1, t.top), t.top + t.H * 0.76, t.X(1, t.top), t.top + t.H * 0.76, 0.8, d); if (o.trim) P.l(t.X(-0.8, t.top), t.top + 0.8, t.X(0.8, t.top), t.top + 0.8, 1.1, o.trim); },
    overalls(G, t, o) { const { P, V } = G, c = o.c2, m = t.mid(t.top); P.p([[t.X(-1.1, t.bot), t.top + t.H * (V.front ? 0.45 : 0.55)], [t.X(1.1, t.bot), t.top + t.H * (V.front ? 0.45 : 0.55)], [t.X(1.1, t.bot), t.bot], [t.X(-1.1, t.bot), t.bot]], c); P.p([[t.X(0.45, t.bot), t.top + t.H * 0.45], [t.X(1.1, t.bot), t.top + t.H * 0.45], [t.X(1.1, t.bot), t.bot], [t.X(0.4, t.bot), t.bot]], shade(c, -0.25)); for (const s of [-1, 1]) P.l(m + s * t.ws * 0.42, t.top, (V.front ? m + s * t.ws * 0.36 : m), t.top + t.H * 0.6, 1.2, c); if (V.front) for (const s of [-1, 1]) P.px(m + s * t.ws * 0.36, t.top + t.H * 0.5, '#e8d060'); },
    tabard(G, t, o) { const { P, V } = G; TRUNK.mail(G, t, o); const m = t.mid(t.top), w = t.ws * 0.62; P.p([[m - w * 0.8, t.top], [m + w * 0.8, t.top], [t.mid(t.bot) + w, t.bot + 1], [t.mid(t.bot) - w, t.bot + 1]], o.c2); P.p([[m + w * 0.2, t.top], [m + w * 0.8, t.top], [t.mid(t.bot) + w, t.bot + 1], [t.mid(t.bot) + w * 0.3, t.bot + 1]], shade(o.c2, -0.22)); if (V.front && o.sign) { P.l(m, t.top + t.H * 0.2, m, t.top + t.H * 0.58, 1.1, o.sign); P.l(m - w * 0.45, t.top + t.H * 0.34, m + w * 0.45, t.top + t.H * 0.34, 1.1, o.sign); } },
  };

  // ---------- the whole figure: its parts painted far to near ----------
  function folk(S) {
    return (V, p, T, key) => {
      const side = A.sprite(key, T), wp = S.weapon ? S.weapon(T) : null, sd = S.shield ? S.shield(T) : null, o = Object.assign({}, S.rig, S.rigT ? S.rigT(T) : null, { bow: wp && wp.k === 'bow', shield: !!sd }), r0 = pose3({ idle: 1 }, 100, o), H = S.h ? S.h(T) : side.h - 0.5, h = H * 100 / (r0.head[2] + r0.hr), S3 = pose3(p, h, o, V), st = K.stage(h, 3, 2, 0.5), { P, g } = st, u = h / 23, at = V.at;
      const skin = typeof S.skin === 'function' ? S.skin(T) : S.skin, G0 = { P, g, V, S, S3, T, h, u, p, skin, body: S.body(T) }, leg = S.leg(T), arm = S.arm ? S.arm(T) : {}, L = [], add = (d, fn) => L.push([d, fn]), v2 = (q) => at(...q), aw = (o.aw || 0.05) * h * (S3.b * 0.5 + 0.5), lw = (o.lw || 0.062) * h * (S3.b * 0.5 + 0.5);
      // legs: the farther foot first; a skirt or robe over them
      for (const [hp, kn, ft] of [[S3.hpR, S3.knR, S3.ftR], [S3.hpL, S3.knL, S3.ftL]]) { const a = v2(hp), b = v2(kn), c = v2(ft); add(c[2] - 0.3 * h, () => { const y = c[1] - lw * 0.55; P.seg(a, b, lw, lw * 0.92, leg.c, 0.75); P.seg(b, [c[0], y - lw * 0.2], lw * 0.9, lw * 0.8, leg.shin || leg.c, 0.75); if (leg.boot) P.seg(K.mix2(b, c, 0.45), [c[0], y - lw * 0.1], lw * 0.98, lw * 0.95, leg.boot, 0); const toe = V.front ? 1 : V.back ? 0.35 : 1; P.mus(c[0] + V.c * lw * 0.75, c[1] - lw * 0.5 + V.s * lw * 0.12, lw * (1.12 + 0.35 * V.c) * (0.75 + 0.25 * toe), lw * (0.68 + 0.16 * Math.max(0, V.s)), 0, leg.boot || skin, 0.6, 0.2); if (leg.claw && V.front) P.px(c[0] + V.c * lw * 1.8, c[1] - 1, leg.claw); }); }
      let tr = null; const trD = 0;
      add(trD, () => { tr = trunk(G0); if (leg.skirt) skirt(G0, tr, leg.skirt, leg); if (S.over) S.over(G0, tr); });
      const cp = S.cape && S.cape(T); if (cp) add(V.front ? -0.6 * h : 0.05 * h, () => cape(G0, cp));
      if (S.back) { const b = S.back(T); if (b) add(V.front ? -0.5 * h : 0.08 * h, () => PACK[b.k](G0, b)); }
      // the head
      const hd = v2(S3.head), r = S3.hr, G1 = Object.assign({}, G0, { x: hd[0], y: hd[1], r, at3: (f, z, y) => { const q = at(f, z, y); return [hd[0] + q[0] * r, hd[1] - y * r + (q[1] + y) * r, q[2]]; } });
      add(V.back ? (o.hunch > 0.3 ? -0.05 * h : 0.03 * h) : 0.1 * h, () => { const hat = S.hat && S.hat(T); if (!(hat && hat.full)) HEAD[S.head || S.race](G1); if (hat) HAT[hat.k](G1, hat); if (S.face) S.face(G1); });
      // arms, what they hold and the hands
      const limb = (sh, el, hd3, right) => { const a = v2(sh), b = v2(el), c = v2(hd3), d = (a[2] * 0.4 + c[2] * 0.6), col = arm.c || skin; return [d, () => { P.seg(a, b, aw, aw * 0.9, col, 0.75); P.seg(b, c, aw * 0.88, aw * 0.74, arm.fore || col, 0.75); if (arm.cuff) P.seg(K.mix2(b, c, 0.4), K.mix2(b, c, 0.8), aw * 0.92, aw * 0.86, arm.cuff, 0); if (arm.pad) { P.mus(a[0], a[1] - aw * 0.3, aw * 1.5, aw * 1.2, 0, arm.pad, 0.65, 0.35); if (arm.spike) P.p([[a[0] - 1, a[1] - aw * 1.1], [a[0], a[1] - aw * 2.6], [a[0] + 1, a[1] - aw * 1.1]], arm.spike); } P.mus(c[0], c[1], aw * 0.98, aw * 0.94, 0, arm.hand || skin, 0.55, 0.22); }]; };
      const [dR, aR] = limb(S3.shR, S3.elR, S3.hdR, true), [dL, aL] = limb(S3.shL, S3.elL, S3.hdL, false), bias = (d) => d + (d > 0 ? 0.12 * h : -0.02 * h); add(bias(dR), aR); add(bias(dL), aL);
      if (wp && !p.unarmed) {
        if (wp.k === 'bow') { const bend = p.k == null ? 0 : p.k < 4 ? [0, 0.4, 0.8, 1][p.k] : 0, d = v2(S3.hdL)[2]; add(bias(dL) + (d > 0 ? 0.03 : -0.03) * h, () => drawBow(P, g, V, S3.hdL, S3, wp, bend, S3.hdR)); }
        else { const W = WPN[wp.k] || wp, put = (hd3, wd, dd) => { const a = v2(hd3), b = at(hd3[0] + wd[0] * h, hd3[1] + wd[1] * h, hd3[2] + wd[2] * h), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) / h, d = a[2] + (b[2] - a[2]) * 0.3;
            add(bias(dd) + (d > a[2] + 0.02 * h ? 0.02 * h : -0.01 * h), () => { const paint = (P2, g2) => { g2.save(); g2.translate(a[0], a[1]); g2.rotate(Math.atan2(dy, dx)); g2.scale(Math.max(0.34, Math.min(1, l)), dx < -0.01 && !W.sym ? -1 : 1); W.draw(P2, u * (wp.u || 1), T, wp); g2.restore(); }; stamp(st, paint); }); };
          put(S3.hdR, S3.wd, dR); if (S.weapon2) { const w2 = S.weapon2(T); if (w2) put(S3.hdL, [S3.wd[0], -S3.wd[1], S3.wd[2]], dL); } } }
      if (sd) { const s = v2(S3.hdL), full = Math.abs(V.s), w = (sd.w || 0.15) * h * (0.45 + 0.55 * full), hh = (sd.h || 0.17) * h, near = V.front; add(near ? bias(Math.max(dL, 0)) + 0.05 * h : Math.min(bias(dL), 0) - 0.05 * h, () => SHD[sd.k](P, s[0] + V.c * aw * 0.8, s[1], w, hh, sd, near)); }
      if (S.extra) S.extra(G1, add, { limbs: S3, aw, lw });
      L.sort((a, b) => a[0] - b[0]); for (const l of L) l[1]();
      A.finish(st.c, { seed: S.seed || 5, noise: 0.05, grad: 0.08 }); if (S.glows) S.glows(G1);
      return { c: st.c, ax: st.cx, ay: st.fy, h: side.h, face: { x: st.cx + hd[0], y: st.fy + hd[1], r } };
    };
  }
  // a part painted on its own sheet, given a dark edge, and laid on: so a weapon reads against the body behind it
  function stamp(st, paint) { const [c, g] = A.canvas(st.c.width, st.c.height); g.translate(st.cx, st.fy); paint(K.kit(g), g); const im = g.getImageData(0, 0, c.width, c.height), d = new Uint32Array(im.data.buffer), w = c.width, n = d.length, on = (i) => i >= 0 && i < n && (d[i] >>> 24) > 110, out = new Uint32Array(n);
    for (let i = 0; i < n; i++) { if (on(i)) out[i] = d[i] | 0xff000000; else if (on(i - 1) || on(i + 1) || on(i - w) || on(i + w)) out[i] = 0xff12101a; } d.set(out); g.putImageData(im, 0, 0); st.g.save(); st.g.setTransform(1, 0, 0, 1, 0, 0); st.g.drawImage(c, 0, 0); st.g.restore(); }
  function skirt(G, t, c, leg) { const { P, h, S3, V } = G, y0 = t.bot - t.H * 0.16, y1 = t.bot + (leg.skirtL || 0.09) * h, w = t.ww * 1.08, s = S3.sw * 0.025 * h * (V.c || 0); P.cloth([t.x1 - w, y0], [t.x1 + w, y0], [t.x1 - w * 1.12 + s, y1], [t.x1 + w * 1.12 + s, y1], c, { n: 5, rag: 1.1, q: 0.6 }); }
  function cape(G, o) { const { P, V, S3, h } = G, w = S3.sz * (0.55 + 0.45 * Math.abs(V.s)), a = V.at(S3.chest[0] - 0.1 * h, 0, S3.chest[2] + 0.075 * h), len = (o.l || 0.9) * a[1], b = V.at(-0.2 * h - (S3.mv ? 0.05 * h : 0) - S3.c * 0.06 * h, 0, 0), y1 = a[1] - len, s = S3.sw * 0.03 * h; P.cloth([a[0] - w * 0.92, a[1]], [a[0] + w * 0.92, a[1]], [b[0] - w * 1.25 + s, y1], [b[0] + w * 1.25 + s, y1], o.c, { n: 6, rag: 1.4, q: 0.75 }); if (o.trim) P.l(a[0] - w * 0.8, a[1] + 0.6, a[0] + w * 0.8, a[1] + 0.6, 1.2, o.trim); }
  const PACK = {
    quiver(G, o) { const { P, V, S3, h, u } = G, a = V.at(S3.chest[0] - 0.13 * h, 0.1 * h, S3.chest[2] + 0.1 * h), b = V.at(S3.chest[0] - 0.13 * h, -0.03 * h, S3.hipY + 0.05 * h); for (const q of [-1, 0.2, 1.2]) { P.l(a[0] + q * u, a[1], a[0] + q * u * 1.3 + u * 0.5, a[1] - 2.6 * u, 0.9, '#c8b088'); P.px(a[0] + q * u * 1.3 + u * 0.5, a[1] - 2.8 * u, o.f || '#f2f2f2'); } P.seg(a, b, 1.5 * u, 1.15 * u, o.c || '#9a6236', 0.7); const m = K.mix2(a, b, 0.25); P.l(m[0] - 1.5 * u, m[1] - 0.5, m[0] + 1.3 * u, m[1] + 0.6, 1, '#5a3418'); },
    pack(G, o) { const { P, V, S3, h } = G, a = V.at(S3.chest[0] - 0.17 * h, 0, S3.chest[2] - 0.03 * h), w = 0.13 * h * (0.7 + 0.3 * Math.abs(V.s)); P.mus(a[0], a[1], w, 0.13 * h, 0, o.c || '#7a5230', 0.75, 0.2); P.l(a[0] - w * 0.8, a[1] - 0.03 * h, a[0] + w * 0.8, a[1] - 0.03 * h, 1, shade(o.c || '#7a5230', -0.4)); if (o.roll) P.seg([a[0] - w, a[1] - 0.13 * h], [a[0] + w, a[1] - 0.13 * h], 0.045 * h, 0.045 * h, o.roll, 0.6); },
  };

  G.Eight = { reg, live, lives: (k) => LV[k] || null, side, prewarm, ropesOf, stacksOf, has: (k) => !!REG[k], on, frame, of, wayOf, poseOf, views, WAYS, TILT, pose3, folk, stamp, mixc, trunk, WPN, SHD, HEAD, HAT, TRUNK, PACK, get mode() { return mode; }, keys: () => Object.keys(REG), flush: () => { cache.clear(); area = 0; seen = new Set(); queue = []; }, queued: () => queue.length, size: () => cache.size, area: () => area };
})();
