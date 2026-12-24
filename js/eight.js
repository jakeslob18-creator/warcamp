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
//                              shot: the blow is a shot / a spell, throw (k < 4: cocked back, weapon in hand; then let fly: the hand is empty), block: 1|2, unarmed, one: only one of its two weapons left, in its right hand, fly, W: wings +1 up .. -1 down, var,
//                              D: +1 the wings going down, -1 up, 0 held out; L: legs 0 trailing, 1 thrown forward, 2 dangling;
//                              st: walking: where each foot is at this moment of the stride (js/gait.js at()), J: from those, what hangs on the beat a moment late (limp(), below) }
//   G.Eight.of(u, f, th, time, B)  what to draw for unit u whose side frame is f: { f, sx, V } or null (not in this mode / no art yet)
//   (people on two feet: js/eight/folk3.js, G.Folk)
(() => {
  const PI = Math.PI, TAU = PI * 2;
  // the eight ways to face, clockwise from right (as the heading angle runs: + is down the field, toward you)
  const WAYS = [['e', 1], ['se', 1], ['s', 1], ['se', -1], ['e', -1], ['ne', -1], ['n', 1], ['ne', 1]];
  const TILT = 0.34; // how much of a step toward or away from you shows as height on the screen (the field is seen from a little above)
  const views = {};
  for (const [n, a] of [['e', 0], ['se', PI / 4], ['s', PI / 2], ['ne', -PI / 4], ['n', -PI / 2]]) { const c = Math.round(Math.cos(a) * 1000) / 1000, s = Math.round(Math.sin(a) * 1000) / 1000;
    views[n] = { n, a, c, s, front: s > 0.1, back: s < -0.1, side: n === 'e', at: (f, z, y) => { const d = f * s + z * c; return [f * c - z * s, -y + d * TILT, d]; } }; }
  { const a = 0.42, c = Math.cos(a), s = Math.sin(a); views.e2 = { n: 'e', a: 0, c, s, front: true, back: false, side: true, at: (f, z, y) => { const d = f * s + z * c; return [f * c - z * s, -y + d * TILT, d]; } }; } // (the side view turned a little toward you, for those that lift something and have no side view of their own by the same hand)
  // on which side of its haft an axe's edge lies (scythe, hook, cleaver as well). w: the way the haft points [ahead, right, up], V: the view, z: 1 in its right hand, -1 in its left.
  // The edge leads the blow: ahead when the haft stands up, down when it points ahead. -> +1: on the side (-dy, dx) of the haft as it lies on the screen (dx, dy), -1: on the other
  function edgeSide(w, V, z = 1) { const at = (f, r, y) => [f * V.c - r * V.s, (f * V.s + r * V.c) * TILT - y], [dx, dy] = at(w[0], w[1], w[2]), l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    if (Math.abs(V.c) > 0.1) { const e = at(w[2], 0, -w[0]), k = (e[0] * nx + e[1] * ny) / (Math.hypot(w[0], w[2]) || 1); if (Math.abs(k) > 0.2) return k > 0 ? 1 : -1; }
    const q = ny * (dy < 0 ? 1.3 : 0.6) + nx * at(0, z, 0)[0] * 0.5; return Math.abs(q) > 0.05 ? (q > 0 ? 1 : -1) : ny < 0 ? -1 : 1; } // (seen from right before or behind the edge points at you or away: it is laid over to the lower side, or outward)
  const REG = {}, cache = new Map(); let bad = {};
  const SIDE = {}, side = (...keys) => { for (const k of keys) SIDE[k] = 1; }; // (those whose generator paints them from the side as well while they fly, V.n 'e': wings with a body to them; on the ground the side sprite stands)
  // o.live: alive the way the hydra is (js/hyart.js G.Live), and painted from the side by the same hand as from everywhere else:
  //   { idle: pictures in its standing loop (24), loop: its seconds (3), atk: steps in a blow (13), side: false if the side sprite stays }
  //   p.ii of p.in: where it is in that loop (G.Live.idle(p)); p.s: 0..1 how far a blow has gone (G.Live.blow(p); p.k goes on meaning 0..8)
  //   post: seconds. A stance of its own before the battle: p.rest is 1 while the armies are being placed and falls to 0 over the battle's first `post` seconds, in eighths, over its first steps
  //   (postW: where in its stride it is by then, so that these few pictures can be made ahead; its unit sets off at anim 1.5: js/units/finalboss2.js onStart)
  const postW = (S, L, u, j) => { const N = G.Gait ? G.Gait.N8(S) : 8, g = G.Gait && G.Gait.of(S), a = 1.5 + (g ? j * L.post / 8 * (u.speed || 20) * 4 / g.cyc : 0); return Math.floor((a * N / 4 + 0.001) % N) * 4 / N; };
  const LV = {}, live = (keys, o) => { for (const k of [].concat(keys)) { const l = LV[k] = Object.assign({ idle: 24, loop: 3, atk: 13, side: true }, o === true ? {} : o); if (l.side) G.Art.ownSide(k, sideOf); } };
  const reg = (keys, gen, o) => { for (const k of [].concat(keys)) REG[k] = gen; if (o && o.live) live(keys, o.live); };
  // a side rig's pose (walk, atk, shoot, wing ...) as one of ours: the sprite sets, cards and falls are made of these
  function sideOf(pose, tier, key) { const L = LV[key], p = { unarmed: !!pose.unarmed }; if (pose.atkVar) p.var = pose.atkVar; for (const q of ['limp', 'bare', 'noRider', 'card', 'one']) if (pose[q]) p[q] = pose[q]; if (pose.block) p.block = pose.block;
    if (pose.throw) { p.throw = 1; p.k = pose.throw === 1 ? 3 : 5; p.s = pose.throw === 1 ? 0.38 : 0.55; } else if (pose.shoot) { p.shot = true; p.k = 5; p.s = 0.55; } else if (pose.atk) { p.k = pose.atk === 1 ? 3 : 5; p.s = pose.atk === 1 ? 0.35 : 0.55; }
    if (pose.wing) { p.fly = 1; p.W = pose.wing === 1 ? 1 : -1; p.D = 0; p.L = 0; } else if (p.k == null || pose.gait) { if (pose.gait || pose.walk) p.walk = Math.round((pose.walk || 0) * 96) / 96; else { p.idle = 1; p.ii = 0; p.in = L.idle; } } if (p.walk != null && p.k != null) p.go = 1;
    return frame(key, tier, 'e', p); }
  const LIVE = ['idle', 'walk', 'coil', 'hit', 'atkVar', 'atk', 'grip', 'limp', 'nk', 'pc']; // (a sprite that picks its own moments, S.live: the hydra's poses go through as they are)
  const NOH = {}; // (painters that don't know p.hold: js/props.js G.Hold; they keep to their blow poses)
  const SOLO = /^(weapon|weaponN|wpn|wpnR|axe|sword|blade.*|rapier|cleaver|club|spear|fork|mace|pole|tip|pennon|lance|knife)$/; // (what a weapon's parts are called: p.solo paints those alone)
  const pk = (p) => (p.solo ? 'W' : '') + (p.saddle ? 'q' : '') + (p.aoe ? 'A' + p.aoe + (p.mir ? '-' : '') + (p.tw || '') : '') + (p.one ? 'o' : '') + (p.hold ? 'H' + p.hold.id : '') + (p.go ? 'g' : '') + (p.ii ? 'j' + p.ii : '') + (p.rest ? 'R' + p.rest : '') + (p.s != null ? 'S' + p.s.toFixed(3) : '') + (p.limp ? 'X' : '') + (p.bare ? 'B' : '') + (p.noRider ? 'N' : '') + (p.mv ? 'M' : '') + (p.card ? 'C' : '') + (p.live ? 'L' + LIVE.map((k) => (p[k] == null ? '' : p[k])).join() : (p.walk || 0) + (p.idle ? 'i' : '') + '.' + (p.k == null ? '' : p.k + (p.shot ? 's' : '')) + '.' + (p.throw ? 't' : '') + (p.block || '') + (p.unarmed ? 'u' : '') + (p.fly ? 'f' + p.W + (p.D ? (p.D > 0 ? 'd' : 'u') : '') + (p.L || '') : '') + (p.var || ''));
  // on the wing everything hung on the trunk follows the beat a little late:
  // p.J = { R, L: [thigh, shin], how far each swings from straight down (+ ahead) on the near and far leg, tl(g): the tail g of
  // the way along (+ hanging down), hd: the head against the body's bob, droop: the tail let down (braking, dangling) }
  const HANG = [[-0.34, -0.98, 0.14, 0.44], [0.55, 0.45, 0.04, 0.1], [-0.02, -0.44, 0.17, 0.52]];
  function limp(p) { if (!p.fly) return p; const s = Math.max(-1, Math.min(1, p.W || 0)), D = p.D || 0, c = -D * Math.sqrt(1 - s * s), at = (d) => (D || Math.abs(s) > 0.9 ? c * Math.cos(PI * d) + s * Math.sin(PI * d) : 0.25 * s), H = HANG[p.L || 0], leg = (d) => [H[0] + H[2] * at(1.2 + d), H[1] + H[3] * at(1.55 + d)];
    p.J = { R: leg(0), L: leg(0.22), tl: (g) => at(1.2 + 0.6 * g), hd: at(1.75), droop: p.L === 1 ? 0.9 : p.L === 2 ? 0.45 : 0 }; return p; }
  G.Mem.add(() => { cache.clear(); area = 0; });
  let area = 0; const AREA = 16e6; // (× G.Mem.k) (pixels kept: about 80 MB, with how near each one is)
  // cut a frame down to what is painted on it: less to keep, and faster to draw (what a frame gives in px from its feet, like the claw tips in rake, needs no moving)
  function trim(f) { if (!f || !f.c) return f || null; const c = f.c, w = c.width, h = c.height, d = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer); let a = w, b = -1, t = h, e = -1;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (d[i]) { if (x < a) a = x; if (x > b) b = x; if (y < t) t = y; e = y; }
    if (b < 0 || (b - a + 1) * (e - t + 1) > w * h * 0.8) return f; const [c2, g2] = G.Art.canvas(b - a + 1, e - t + 1); g2.drawImage(c, -a, -t); if (G.Hy && G.Hy.geo.has(c)) { const g0 = G.Hy.geo.get(c); G.Hy.geo.set(c2, Object.assign({}, g0, { ox: (g0.ox || 0) + a, oy: (g0.oy || 0) + t })); } /* (ox, oy: how much was cut off its left and top) */ const mv = (q) => (q ? [q[0] - a, q[1] - t] : q);
    const o = Object.assign({}, f, { c: c2, ax: f.ax - a, ay: f.ay - t }); if (f.face) o.face = Object.assign({}, f.face, { x: f.face.x - a, y: f.face.y - t }); if (f.handF) { o.handF = mv(f.handF); o.hand = mv(f.hand); o.elbow = mv(f.elbow); } return o; }
  // Painting a frame takes a millisecond or two: a drawing asks with `tick` and gets what is ready, a few being painted each
  // screen frame; wanted ones wait their turn (a unit shows its last picture meanwhile), so a busy fight never hitches
  let tickAt = -1, spent = 0; const BUDGET = 4;
  function frame(key, tier, dir, p, tick) {
    const gen = REG[key]; if (!gen) return null; const id = key + '|' + tier + dir + pk(p); let f = cache.get(id);
    if (f === undefined && tick) { const now = performance.now(); if (tick !== tickAt) { tickAt = tick; spent = 0; } if (spent > BUDGET) return undefined; f = frame(key, tier, dir, p); spent += performance.now() - now; return f; }
    if (f === undefined) { try { const S = G.Gait && p.walk != null && (p.k == null || p.go) && !p.fly && !p.live && (LV[key] && LV[key].side ? G.Art.measure(key, tier) : G.Art.sprite(key, tier)); const p1 = Object.assign({ tier, st: S ? G.Gait.at(S, p.walk, views[dir]) : null }, p), N = S && G.Gait.NOW; if (N) { N.key = key; N.walk = p1.walk = p.walk + 0.00037; } /* (its grain and tatters stay as they are from step to step) */ if (p.hold) G.Hold.asked = null; if (p.solo) G.Hy.solo = SOLO; try { f = G.Art.unitDo(() => gen(p.hold && dir === 'e' && !(LV[key] && LV[key].side) ? views.e2 : views[dir], limp(p1), tier, key)) || null; if (f && p.hold) { f = Object.assign({}, f, { hold: G.Hold.asked }); } } finally { if (N) N.key = null; G.Hy.solo = null; } } catch (e) { f = null; if (!bad[key + dir]) { bad[key + dir] = 1; console.warn('[warcamp] eight', key, dir, e && e.stack); } } if (f && f.c && G.Hy) { const g = G.Hy.geo.get(f.c), W = views[dir]; if (g && !g.V) g.V = { c: W.c, s: W.s, T: TILT }; if (g) g.who = key + '|' + tier; } f = trim(f); cache.set(id, f); if (f) { area += f.c.width * f.c.height; for (const [k, v] of cache) { if (area < AREA * G.Mem.k) break; if (k === id) continue; cache.delete(k); if (v) area -= v.c.width * v.c.height; } } } // (over the limit, the ones longest unused go)
    else if (f && area > AREA * G.Mem.k * 0.6) { cache.delete(id); cache.set(id, f); }
    return f;
  }
  // the way a unit is drawn facing: its heading (js/motion.js) in eighths, holding on a little so it never flickers between two
  function wayOf(u, th) { const q = ((th / (PI / 4)) % 8 + 8) % 8, w = u._way; if (w != null) { let d = Math.abs(q - w); if (d > 4) d = 8 - d; if (d < 0.62) return w; } return (u._way = Math.round(q) % 8); }
  // where a unit's chains and whips hang in the view it was last drawn in: a frame's ropesAt, [{ x, y, a, s, back }] px from the feet,
  // in the order of its side frames' ropes (null: the side view's own, or this view names none)
  const ropesOf = (u) => { const e = u._e8; if (!e) return null; if (!e.ropesAt && e.ropes) e.ropesAt = e.ropes.map((r) => r && Object.assign({}, r, { x: r.x - e.ax, y: r.y - e.ay })); return e.ropesAt || null; }; // (or its ropes, in the frame's own pixels)
  // chimneys in the view it was last drawn in: [[x, y], ...] from the feet, mirrored as drawn
  const stacksOf = (u) => { const e = u._e8; return e && e.stacks ? e.stacks.map(([x, y]) => [x * (u._e8s || 1), y]) : null; };
  const on = (u) => !!REG[u.def.sprite || (u.spr && u.spr.key)];
  const src0 = (f) => (f._src ? f._src.key : '');
  // a blow that hits all around (battle.js aoe): how far it has gone, 0..1; it lands at 0.5. A turn on the feet needs three pictures in each way it faces: drawn back, held out, coming home
  function aoeAt(a, k) { const t = a.t < a.hit ? 0.5 * a.t / Math.max(0.01, a.hit) : Math.min(0.999, 0.5 + 0.5 * (a.t - a.hit) / Math.max(0.01, a.end - a.hit)); return k === 'spin' ? (t < 0.3 ? 0.2 : t < 0.86 ? 0.5 : 0.82) : t; }
  // the pictures of it are wanted at once: they go to the head of the queue
  function aheadAoe(u) { const S = u.spr, src = S && S.walk && S.walk[0] && S.walk[0]._src, L = src && LV[src.key]; if (!L || !u._mo || u._e8n == null || u.unarmed || u.club || u.lift) return; /* (nobody is looking: a fight that is only reckoned) */ const at = (i) => { const s = (i + 0.5) / L.atk; return { aoe: u.aoe, s, k: Math.floor(s * 9), shot: false }; }, n = u._e8n || 'e', q = [];
    if (u.aoe === 'spin') { q.push([src.key, src.tier, n, at(2)]); for (const d of ['e', 'se', 's', 'ne', 'n']) q.push([src.key, src.tier, d, at(6)]); q.push([src.key, src.tier, n, at(10)]); } else for (let i = 1; i < L.atk; i++) q.push([src.key, src.tier, n, at(i)]);
    if (S.fly && (u.alt > 6 || u.z > 6)) return; queue = q.concat(queue); if (!busy) { busy = true; setTimeout(work, 0); } }
  // the tail lashed round (u.tailWhip, js/battle.js): p.aoe 'tail', p.s how far the whole move is (seven pictures), p.tw the side the tail trails to as drawn. The hydra has poses of its own
  const TAILED = /^(dragon|wyvern|drake|beast_croc|beast_chimera|u_skel_dragon|dm_stormhoof|cel_broodwyrm)/;
  function tailPose(u, p, sx, key) { const w = TAILED.test(key) && G.Motion.whipOf(u); if (w == null || w === false) return; p.aoe = 'tail'; p.s = (Math.min(6, Math.floor(w * 7)) + 0.5) / 7; p.k = Math.min(8, Math.floor(p.s * 9)); p.tw = (Math.cos(u._mo.th) < 0 ? -1 : 1) * sx; p.shot = false; for (const q of ['walk', 'idle', 'ii', 'in', 'mv', 'go']) p[q] = undefined; }
  const sxOf = (u, th) => WAYS[wayOf(u, th)][1]; // (is it drawn mirrored, facing that way? -1)
  // what the unit is doing, read off its own clocks rather than its side frame, so each view can move in more steps
  // a caster lets its spell go: the staff or the hand thrust out as for a shot (u._castV: battle.js castU), held out for as long as it channels. For the eye only -> how far the blow has gone, or null
  // (live: { lift: 1 }: a chief or a king who fights hand to hand but calls with his staff: p.var 'lift'. Down into the knees, up with it over his head, held there, and set down again)
  const LIFTT = 0.72, liftAt = (e) => (e < 0.14 ? 0.24 + 0.26 * e / 0.14 : e < 0.42 ? 0.5 + 0.16 * (e - 0.14) / 0.28 : 0.66 + 0.34 * (e - 0.42) / (LIFTT - 0.42)), lvOf = (S) => LV[S.key || (S.walk[0]._src && S.walk[0]._src.key)] || {};
  // (live: { once: 1 }, and those who lift: a cast that comes in the middle of a swing. A shot just begun: that one swing of the staff lets both go (_castD); a shot already gone: the cast at once (_castO); a strike: it is finished, then he calls (_castT))
  function castMeets(u, S, B) { const v = u._castV, L = lvOf(S); if (v == null || !B || !(L.once || L.lift)) return; if (L.lift) { if (u._castM !== v) { u._castM = v; u._castT = v; } if (u.swing > 0 && B.time - v < 0.3) u._castT = B.time; return; } if (u._castM === v) return; u._castM = v; if (u.swing > 0) u[u.swing > 0.1 ? '_castD' : '_castO'] = v; }
  function castAt(u, S, B) { if (u._castV == null || !B || u.aoe || !u.alive || !G.Cast || !G.Cast.is(u.def)) return null; const e = B.time - u._castV; if (e < 0) return null; if (!u.def.ranged) { const l = B.time - (u._castT || u._castV); return lvOf(S).lift && l < LIFTT && e < LIFTT + 0.3 && !u.unarmed && !u.channel ? liftAt(l) : null; }
    const h = u.channel && u.channel.id === 'custom' && !u.channel.aoe && !u.channel.foot && e < 6; if (h) { u._castH = B.time; return Math.sin(e * 11) > 0 ? 0.5 : 0.56; } const e1 = u._castH > u._castV ? 0.12 + B.time - u._castH : u._castD === u._castV ? 1 : e; return e1 < 0.4 ? 0.36 + 0.64 * e1 / 0.4 : null; }
  function poseOf(u, f, time, B) { let vs = null; if (u._castV != null) castMeets(u, u.spr, B);
    if (G.clockOf) time = G.clockOf(u, time || 0); // (frozen solid: its loops stand still, js/fx.js)
    const src = (f._src && f._src.pose) || {}, S = u.spr, p = { unarmed: !!src.unarmed }, hv = (LV[S.key || (S.walk[0]._src && S.walk[0]._src.key)] || {}).hover, fl = !hv && S.fly && (u.alt > 6 || u.z > 6 || u.aloft || (u.channel && !u.channel.foot)); // (channel.foot: done standing on the ground) (live: { hover: 1 }: it neither walks nor flaps (a rotor, a gas-bag, a flame): always in its loop by the clock, p.mv when it is under way)
    if (S.live) return Object.assign({}, src, { live: 1, unarmed: !!src.unarmed });
    const hs = G.Hold && (u.lift || u.club || u.throwA || u.grab || G.Hold.loose(u)) && (!fl || u.grab) && !NOH[src0(f)] ? G.Hold.spec(u) : null; if (hs) { p.hold = hs; if (hs.n !== 'grab') p.unarmed = true; } // (something in its hands: js/props.js says how; its legs stand or walk as ever)
    else if (src.throw || u.throwA) { p.throw = 1; p.k = (src.throw ? src.throw === 1 : !u.throwA.done) ? 3 : 5; } // (a hurled rock or tree has no throw frame of its own from the side, but these views do)
    else if (((u.swing > 0 && !(u._castO === u._castV && u._castO != null && u.swing <= 0.1 && castAt(u, S, B) != null)) || (vs = castAt(u, S, B)) != null) && !u.gulp) { const s0 = u._sw0 = Math.max(u.swing, u._swL > 0 && u.swing <= u._swL + 1e-6 ? u._sw0 || 0.25 : 0.0), br = !!u.channel && !!u._mp && u._brT >= u._mp.t - 0.05, /* (breathing: G.mouthOf was asked since the last picture; it holds the strike, jaws wide) */ t0 = vs != null ? vs : br ? 0.54 : s0 > 0.14 ? (u.swing > 0.13 ? 0.5 * (s0 - u.swing) / Math.max(0.01, s0 - 0.13) : 0.5 + 0.5 * (0.13 - u.swing) / 0.13) : 0.5 + 0.5 * (s0 - u.swing) / Math.max(0.01, s0); let t = t0; // (the blow lands half way)
      const ao = u.aoe && u._ao && (!br || u.def.ownBreath) ? u._ao : null; if (ao) t = aoeAt(ao, u.aoe);
      const L = LV[S.key || (S.walk[0]._src && S.walk[0]._src.key)]; if (L) p.s = (Math.max(0, Math.min(L.atk - 1, Math.floor(t * L.atk))) + 0.5) / L.atk;
      p.k = Math.max(0, Math.min(8, Math.floor((L ? p.s : t) * 9))); p.shot = !!(S.shoot && (vs != null || (u.swingKind ? u.swingKind === 'shot' : u.def.ranged))); if (ao) { p.aoe = u.aoe; p.shot = false; } else if (vs != null && !u.def.ranged) { p.var = 'lift'; p.shot = false; } else if (u.atkVar && !br) p.var = u.atkVar;
      if ((u._sm || (p.var === 'lift' && vs != null && (u.walkVis != null ? u.walkVis : u.moving))) && G.Gait && !fl && !u.gulp) { const N = G.Gait.N8(S); p.walk = Math.floor((((u.anim * N) / 4) % N + N) % N) * 4 / N; p.k = p.k < 2 ? 1 : p.k < 4 ? 3 : p.k < 6 ? 5 : 7; if (p.s != null) p.s = [0, 0.17, 0, 0.39, 0, 0.55, 0, p.var === 'lift' ? 0.89 : 0.8][p.k]; p.go = 1; } } // (go: the blow over walking legs, in four steps)
    u._swL = u.swing || 0;
    if (src.block) p.block = src.block; if (p.throw && u.unarmed) p.unarmed = true; if (u.oneLeft && !p.unarmed && !(p.throw && p.k >= 4)) p.one = 1; // (one of its two weapons thrown: the other in its right hand; both gone: empty hands from the moment it lets go)
    const mv = u.walkVis != null ? u.walkVis : u.moving; if (fl) { p.fly = 1; const st = p.k == null ? 4 : 2; p.W = Math.max(-1, Math.min(1, Math.round((G.wingW ? G.wingW(u, time) : 0) * st) / st)); const F = u._fl; if (F && G.Wings.has(S)) { const l = F.wl - F.w; p.D = p.k != null || Math.abs(p.W) > 0.9 || Math.abs(l) < 0.1 ? 0 : l > 0 ? 1 : -1; p.L = F.leg | 0; } { const L = LV[S.key || (S.walk[0]._src && S.walk[0]._src.key)]; if (L && L.air && p.k == null && !p.D && Math.abs(p.W) < 0.9) { p.in = L.air; p.ii = Math.floor((((time || 0) / L.loop + (u._i0 || 0)) % 1 + 1) % 1 * L.air); } } /* (live: { air: n }: gliding on still wings it goes through a loop of n pictures, p.ii of p.in) */ } else if (p.k == null) { if (mv && !hv) { const N = G.Gait ? G.Gait.N8(S) : 8; p.walk = Math.floor((((u.anim * N) / 4) % N + N) % N) * 4 / N; } else { p.idle = 1; if (mv) p.mv = 1; const L = LV[S.key || (S.walk[0]._src && S.walk[0]._src.key)]; if (L) { p.in = L.idle; const t = (time || 0) + (u._i0 != null ? u._i0 : (u._i0 = ((u.x || 0) * 0.37 + (u.y || 0) * 0.61) % L.loop)); p.ii = ((Math.floor(t / L.loop * L.idle) % L.idle) + L.idle) % L.idle; if (G.LOW) p.ii -= p.ii % 3; } } } // (its place in the stride, by the ground it has covered: js/gait.js)
    if (B && p.k == null && !hs && !fl) { const L = LV[S.key || (S.walk[0]._src && S.walk[0]._src.key)], q = L && L.post ? (B.started ? B.time / L.post : 0) : 1; if (q < 1) { const j = Math.floor(q * 8); p.rest = 1 - j / 8; if (p.walk != null) p.walk = postW(S, L, u, j); } }
    if (hs && hs.n === 'grab' && p.idle) p.ii = 0; // (with someone in its fist the shaking is all that moves: few pictures, ready in time)
    { const L = LV[src0(f)]; if (L && L.pose) return L.pose(u, p, time, B) || p; } // (live: { pose }: a fighter who picks his own moments out of these: the Balor, js/eight/demons.js)
    return p;
  }
  // frozen solid it keeps the very picture it froze in (a flyer changes it once, when it hits the ground)
  function of(u, f, th, time, B) {
    const ice = !!(u.status && u.status.frozen > 0), k = ice && f && f._src ? f._src.key + (u.alt > 6 || u.z > 6 ? 'a' : 'g') : ''; if (!ice) { u._ice = null; return of1(u, f, th, time, B); }
    if (u._ice && u._ice.k === k) return u._ice.r; const r = of1(u, f, th, time, B); if (r && r.f !== f) u._ice = { k, r }; return r; }
  function of1(u, f, th, time, B) {
    if (!f || !f._src || !REG[f._src.key]) return null; const [n, sx] = WAYS[wayOf(u, th)], V = views[n];
    const L = LV[f._src.key], sd = n === 'e', ls = L && L.side, held = G.Hold && (u.lift || u.club || u.throwA || u.grab || G.Hold.loose(u)) && !NOH[f._src.key], p = !sd || ls || SIDE[f._src.key] || held ? poseOf(u, f, time, B) : null; if (p && p.aoe === 'spin' && sx * ((u._mo && u._mo.face) || 1) < 0) p.mir = 1; /* (it turns one way round: where the picture is mirrored its weapon is held out on the other side) */ if (u.tailWhip > 0 && p && !p.live && p.k == null && !p.hold) tailPose(u, p, sx, f._src.key); if (sd && !ls && !(p && (p.fly || p.hold))) { u._e8 = null; return { f, sx, V }; } let e = frame(f._src.key, f._src.tier, n, p, sd && !(u._e8 && u._e8n === n) ? 0 : time || 1); /* (from the side its first picture is made at once: the side sprite's own wings never show for a moment in between) */ if (e === undefined && p.go) e = cache.get(f._src.key + '|' + f._src.tier + n + pk(Object.assign({}, p, { go: 0, walk: undefined })));
    if (e && p.hold && !e.hold) { NOH[f._src.key] = 1; return of1(u, f, th, time, B); }
    if (e) { u._e8 = e; u._e8n = n; u._e8s = sx; } else if (e === undefined) { if (p.fly) { const L = p.L; for (const l of [0, 2, 1]) if (l !== L && !e) { p.L = l; e = cache.get(f._src.key + '|' + f._src.tier + n + pk(p)); } p.L = L; } if (e) { u._e8 = e; u._e8n = n; u._e8s = sx; } else e = u._e8 && u._e8n === n ? u._e8 : /* (on the wing: the same beat with its legs carried another way, for a moment) */ cache.get(f._src.key + '|' + f._src.tier + n + pk({ idle: 1, ii: 0, in: L && L.idle })) || null; }
    return e ? { f: e, sx, V } : { f, sx: Math.cos(th) < 0 ? -1 : 1, V: views.e };
  }
  // while a battle is being set up, its kinds are painted ahead, a few ms at a time between screen frames: ready stance and
  // walks first, then the blows, so the first seconds of the fight already have every view
  let queue = [], seen = new Set(), busy = false;
  function prewarm(units) { const a = [], b = [], c = [];
    for (const u of units) { const S = u.spr, src = S && S.walk && S.walk[0] && S.walk[0]._src, key = src && src.key; if (!key || !REG[key]) continue; const id = key + '|' + src.tier; if (seen.has(id)) continue; seen.add(id); if (G.Gait) a.push(['side', S]);
      const air = !!(S.fly && (u.def.fly || u.hover)) && !(LV[key] && LV[key].hover), shot = !!(S.shoot && u.def.ranged);
      if (S.live && S.live.ahead) { S.live.ahead(S).forEach(([k2, p], i) => { for (const d of ['se', 'ne', 's', 'n']) (p.hit != null || p.coil != null ? b : i % 2 ? b : a).push([k2, src.tier, d, Object.assign({ live: 1 }, p)]); }); continue; } // (one that picks its own moments names its own pictures: the hydra)
      const L = LV[key]; if (L && L.post && !air) { for (let i = 0; i < L.idle; i++) a.push([key, src.tier, 'e', { idle: 1, ii: i, in: L.idle, rest: 1 }]); for (let j = 0; j < 8; j++) b.push([key, src.tier, 'e', { walk: postW(S, L, u, j), rest: 1 - j / 8 }]); } // (its stance before the battle, and the way out of it)
      for (const d of (L && L.side) || (air && SIDE[key]) ? ['e', 'se', 'ne', 's', 'n'] : ['se', 'ne', 's', 'n']) { if (!air) { a.push([key, src.tier, d, L ? { idle: 1, ii: 0, in: L.idle } : { idle: 1 }]); if (L && !(L.few && d !== 'e' && d !== 'se')) for (let i = 1; i < L.idle; i++) (d === 'e' || d === 'se' ? b : c).push([key, src.tier, d, { idle: 1, ii: i, in: L.idle }]); { const N = G.Gait ? G.Gait.N8(S) : 8; for (let w = 0; w < N; w++) a.push([key, src.tier, d, { walk: w * 4 / N }]); } if (L) for (let i = 0; i < L.atk; i++) { const s = (i + 0.5) / L.atk; b.push([key, src.tier, d, { k: Math.floor(s * 9), s, shot }]); } else for (let k = 0; k < 9; k++) b.push([key, src.tier, d, { k, shot }]); }
        else { for (let W = -1; W <= 1; W += 0.25) for (const D of Math.abs(W) > 0.9 ? [0] : [1, -1]) { a.push([key, src.tier, d, { fly: 1, W, D, L: 0 }]); if (d === 'se' || d === 'ne') b.push([key, src.tier, d, { fly: 1, W, D, L: 2 }]); } } } }
    for (const u of units) { const src = u.spr && u.spr.walk && u.spr.walk[0] && u.spr.walk[0]._src, L = src && LV[src.key]; if (L && L.warm && !seen.has('w' + src.key + src.tier)) { seen.add('w' + src.key + src.tier); for (const d of ['e', 'se']) for (const air of d === 'e' ? [1, 0] : [1]) for (const q of L.warm(air)) b.push([src.key, src.tier, d, q]); } } // (live: { warm }: the moments of its own)
    queue = queue.concat(a, b, c); if (queue.length && !busy) { busy = true; setTimeout(work, 60); } }
  // pictures it will want in a moment go to the head of the queue: poses for the way unit u is drawn just now
  function ahead(u, poses) { const S = u.spr, src = S && S.walk && S.walk[0] && S.walk[0]._src, n = u._e8n || 'e'; if (!src || !REG[src.key] || NOH[src.key]) return; queue = poses.map((p) => [src.key, src.tier, n, p]).concat(queue); if (!busy) { busy = true; setTimeout(work, 0); } }
  function work() { const t0 = performance.now(); while (queue.length && performance.now() - t0 < 5) { const [k, t, d, p] = queue.shift(); if (k === 'side') { if (G.Gait.prep(t)) queue.unshift([k, t]); continue; } /* (its stride from the side, step by step: js/gait.js) */ frame(k, t, d, Object.assign({ unarmed: false }, p)); } if (queue.length) setTimeout(work, 12); else busy = false; }

  const A = G.Art;
  const mixc = (a, b, t) => { const p = A.hex(a), q = A.hex(b); return '#' + p.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (q[i] - v) * t))).toString(16).padStart(2, '0')).join(''); };

  G.Eight = { edgeSide, reg, live, lives: (k) => LV[k] || null, side, prewarm, ahead, aheadAoe, sxOf, ropesOf, stacksOf, has: (k) => !!REG[k], on, frame, ready: (key, tier, dir, p) => !!cache.get(key + '|' + tier + dir + pk(p)), of, wayOf, poseOf, views, WAYS, TILT, mixc, keys: () => Object.keys(REG), flush: () => { cache.clear(); area = 0; seen = new Set(); queue = []; }, queued: () => queue.length, size: () => cache.size, area: () => area };
})();
