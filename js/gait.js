// ===== WARCAMP — walking: feet that stand still on the ground while the body passes over them =====
// A painter asked for a walking frame gets pose.gait (a plan) with pose.walk = where in the stride it is (0..4, in as many steps as
// that body needs). It asks here where each foot is, draws its legs to those points, and so tells the game how far one stride
// carries the body: battle.js / motion.js move the stride on by the ground really covered, so a planted foot never slides.
//   G.Gait.two(pose, o)    two legs: null (not a walking frame) or { n, f, bob, sw, run, A, d } (n near, f far foot)
//   G.Gait.four(pose, o)   four: { hn, hf, fn, ff (hind near .. fore far), bob, pitch, run, ... }: walks, trots or gallops by its speed
//   G.Gait.many(pose, o)   any number: { feet: [...] } from o.legs [{ c: when it lands (0..1 of the stride), x, z, L, kind }]
//     o: A longest half stride, up how high a foot is lifted, leg the leg's length, bob how much the body rises, L a foot's length,
//     n / f (hn ..) where each foot stands under the body (x from the anchor), all in the painter's units; k: canvas px in one unit;
//     kind: the print it leaves (boot, bare, claw, paw, hoof, cloven, bird, point, slab, bone); fc: the foot's middle, ahead of its ankle point
//     ax: where the anchor stands in the painter's own units, when that isn't 0 (then n, f.. are in those units, too)
//     a foot: { X: where it is now, x: ahead (+) or behind its standing point, y: up (-), tilt: + heel up on its toes, - toes up on its heel, down, p }
//   G.Gait.foot(g, F, toe, heel, y, draw)  draws a foot tipped about its toe or heel; ankle(F, x, y, toe, heel, gy) where that puts a point
//   G.Gait.frame(S, anim, kind, now)       the picture for a stride (made when first needed); of(S): { cyc, N, feet } or null
(() => {
  const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mod1 = (v) => ((v % 1) + 1) % 1;
  // sprites with their own way of going: { cad: strides a second, d: share of the stride a foot is down, amp, up, gait: 'walk' | 'trot' | 'gallop', N }
  const PLAN = {}; let BYSPR = null, last = null;
  const tune = (keys, o) => { for (const k of [].concat(keys)) PLAN[k] = Object.assign(PLAN[k] || {}, o); };
  function plan(key, tier) { if (!BYSPR || BYSPR.n !== Object.keys(G.UNITS).length) { BYSPR = { n: Object.keys(G.UNITS).length, m: {} }; for (const id in G.UNITS) { const d = G.UNITS[id]; if (!BYSPR.m[d.sprite] || (BYSPR.m[d.sprite].hidden && !d.hidden)) BYSPR.m[d.sprite] = d; } }
    const d = BYSPR.m[key]; return Object.assign({ key, v: ((d && d.speed) || 30) * (G.SCALE || 1.35), kind: d && d.foot && d.foot[1], heavy: !!(d && (d.heavy || d.big)) }, PLAN[key]); }
  // one foot at p (0..1 of its own stride: it lands at 0, leaves the ground at d)
  function footAt(p, d, run) {
    if (p <= d + 1e-6) { const q = p / d; let t = 0; if (q < 0.16 && !run) t = -0.42 * (1 - q / 0.16); else if (q > 0.62) t = 0.7 * Math.pow((q - 0.62) / 0.38, 1.4); return { x: 1 - 2 * q, up: 0, tilt: t, down: true, p, q }; }
    const s = (p - d) / (1 - d), m = -(2 / d) * (1 - d) * 0.8, s2 = s * s, s3 = s2 * s; // (it leaves and lands at the ground's own pace, swinging through faster in between)
    const x = -(2 * s3 - 3 * s2 + 1) + (s3 - 2 * s2 + s) * m + (3 * s2 - 2 * s3) + (s3 - s2) * m;
    return { x: clamp(x, -1.3, 1.25), up: Math.pow(Math.sin(PI * Math.pow(s, 0.85)), 0.8), tilt: s < 0.62 ? 0.7 * (1 - s / 0.62) + (run ? 0.5 * Math.sin(PI * s / 0.62) : 0) : -(run ? 0.12 : 0.42) * (s - 0.62) / 0.38, down: false, p, s };
  }
  // how long the stride is and how much of it a foot stays down, from the unit's speed: legs step at a pace that suits their length,
  // so the slow walk (more than half the stride on each foot), the quick run (off the ground in between)
  function measure(P, o) { const k = o.k || 1, leg = (o.leg || o.A * 1.4) * k, cad = P.cad || clamp(1.75 * Math.sqrt(9 / Math.max(3, leg)), 0.5, 2.7) * (o.cad || 1); let A = o.A * k * (P.amp || 1), d = P.d || (2 * A * cad) / P.v; const hi = o.dMax || 0.64, lo = o.dMin || 0.34;
    if (!P.d && d > hi) { A = Math.max(A * 0.6, (hi * P.v) / cad / 2); d = hi; } d = clamp(d, lo, hi); d = Math.round(d * 48) / 48; return { A: A / k, d, cyc: (2 * A) / d, run: d < 0.49 }; }
  function many(pose, o) { const P = pose.gait; if (!P) return null; const M = measure(P, o), ph = (pose.walk || 0) / 4, k = o.k || 1, up = o.up * (P.up || 1), feet = o.legs.map((l) => { const F = footAt(mod1(ph - l.c), M.d, M.run), a = l.A == null ? 1 : l.A; F.x *= M.A * a; F.X = (l.x || 0) + F.x; F.y = -F.up * up * (l.up == null ? 1 : l.up); return F; });
    const w = 4 * PI * (ph - (o.legs[0].c) - (M.d - 0.5) / 2), s = clamp((0.5 - M.d) / 0.05, -1, 1); // (walking, the body is highest over the standing leg; running, in the air between two)
    const N = P.N || clamp(Math.ceil(M.cyc / 1.3 / 4) * 4, 12, 32); // (a new picture for every px and a bit of ground: the body glides on evenly between them, and a standing foot strays by less than a px)
    last = { cyc: M.cyc, d: M.d, N, run: M.run, feet: o.legs.map((l) => ({ c: mod1(l.c), x: ((l.x || 0) - (o.ax || 0) + M.A * (l.A == null ? 1 : l.A) + (l.fc != null ? l.fc : o.fc || 0)) * k, z: (l.z || 0) * k, L: (l.L || o.L || 3) * k, kind: l.kind || o.kind || P.kind || 'boot', A: M.A * (l.A == null ? 1 : l.A) * k, up: up * (l.up == null ? 1 : l.up) * k })), bob: (o.bob || 0) * k, A: M.A * k, go: null };
    return { feet, bob: (0.5 + 0.5 * s * Math.cos(w)) * (o.bob || 0), run: M.run, d: M.d, A: M.A, cyc: M.cyc, ph, sw: Math.sin(ph * 2 * PI) }; }
  function two(pose, o) { if (!pose.gait) return null; const z = o.z == null ? (o.L || 3) * 0.32 : o.z, r = many(pose, Object.assign(pose.gait.heavy ? { dMin: 0.54 } : {}, o, { legs: o.legs || [{ c: 0.25, x: o.n, z }, { c: 0.75, x: o.f, z: -z }] })); r.n = r.feet[0]; r.f = r.feet[1]; return r; }
  const SEQ = { walk: [0.25, 0.75, 0.5, 0], trot: [0.25, 0.75, 0.75, 0.25], gallop: [0.37, 0.25, 0.8, 0.67] }; // when each foot lands: hind near, hind far, fore near, fore far
  function four(pose, o) { const P = pose.gait; if (!P) return null; const M = measure(P, o), g = P.gait || o.gait || (M.d >= 0.5 ? 'walk' : M.d > 0.4 ? 'trot' : 'gallop'), S = SEQ[g], z = o.z == null ? (o.L || 3) * 0.5 : o.z, lg = (i, x, nr, q) => ({ c: S[i], x, z: nr ? z : -z, L: q ? o.Lf || o.L : o.L, kind: q ? o.kindF || o.kind : o.kind });
    const r = many(pose, Object.assign({}, o, { legs: [lg(0, o.hn, 1), lg(1, o.hf, 0), lg(2, o.fn, 1, 1), lg(3, o.ff, 0, 1)] })); [r.hn, r.hf, r.fn, r.ff] = r.feet; r.gait = g; last.go = g;
    const a = 2 * PI * r.ph; r.pitch = g === 'gallop' ? Math.cos(a - 2 * PI * 0.33) : 0; if (g === 'gallop') r.bob = (0.5 + 0.5 * Math.cos(a - 2 * PI * 0.12)) * (o.bob || 0); else if (g === 'walk') r.bob = (0.5 - 0.5 * Math.cos(2 * a)) * (o.bob || 0) * 0.6; // (gallop: + nose up, as the hind feet land; flung through the air with all four gathered under it)
    r.stretch = g === 'gallop' ? Math.cos(a - 2 * PI * 0.62) : 0; return r; }
  // eight legs (spiders, scorpions): xs where the near feet stand front to back, xf the far ones; two sets of four step in turn, or (o.wave) a ripple along each side
  function eight(pose, o) { if (!pose.gait) return null; const c = (i, near) => mod1(0.25 + (o.wave ? -i * 0.25 : (i % 2) * 0.5) + (near ? 0 : 0.5)), legs = []; for (const near of [1, 0]) for (let i = 0; i < 4; i++) legs.push({ c: c(i, near), x: (near ? o.xs : o.xf || o.xs)[i], z: (near ? 1 : -1) * (Array.isArray(o.z) ? o.z[i] : o.z || 2) }); const R = many(pose, Object.assign({ dMin: 0.5, dMax: 0.66, kind: 'point' }, o, { legs })); R.of = (i, near) => R.feet[near ? i : i + 4]; return R; }
  // a galloping body rocks from its hind feet to its fore feet: the whole drawing turns about (cx, cy) by a; its feet stay on the ground
  // (R.loc: a point of the ground as the turned drawing sees it; R.flat: draw something unturned)
  function rock(g, R, cx, cy, a) { const t = R.rot = -R.pitch * a, c = Math.cos(t), s = Math.sin(t); if (!t) return R; g.translate(cx, cy); g.rotate(t); g.translate(-cx, -cy); R.loc = (x, y) => [cx + (x - cx) * c + (y - cy) * s, cy - (x - cx) * s + (y - cy) * c]; R.flat = (draw) => { g.save(); g.translate(cx, cy); g.rotate(-t); g.translate(-cx, -cy); draw(); g.restore(); }; for (const F of R.feet) F.R = R; return R; }
  // a tipped foot turns about its toes (heel up) or its heel (toes up); gy: the ground
  const piv = (F, toe, heel) => (F.tilt > 0 ? toe : heel);
  function ankle(F, x, y, toe, heel, gy) { if (!F.tilt) return [x, y]; const px = piv(F, toe, heel), c = Math.cos(F.tilt), s = Math.sin(F.tilt), dx = x - px, dy = y - gy; return [px + dx * c - dy * s, gy + dx * s + dy * c]; }
  function foot(g, F, toe, heel, gy, draw) { if (!F || !F.tilt) return draw(); const px = piv(F, toe, heel); g.save(); g.translate(px, gy); g.rotate(F.tilt); g.translate(-px, -gy); draw(); g.restore(); }
  // a leg that walks on its toes (or hooves, or paws): x where its foot stands, m the way from the ball of the foot up to the hock (or
  // wrist), l1 l2 the bones above, dir which way the knee (1) or elbow (-1) bends -> { ft: the ball, hk: the hock, kn: the knee, t: its tip }
  function digi(F, hip, x, gy, m, l1, l2, dir, k) { const ft = [x + F.x, gy + F.y], t = clamp(F.tilt * (k || 1), -0.2, 1.3), c = Math.cos(t), s = Math.sin(t), hk = [ft[0] + m[0] * c - m[1] * s, ft[1] + m[0] * s + m[1] * c]; return { ft, hk, kn: knee(hip[0], hip[1], hk[0], hk[1], l1, l2, dir), t }; }
  // the same foot drawn as if it stood at gy, lifted by its step: put(g, F, toe, heel, gy, draw)
  function put(g, F, toe, heel, gy, draw, k) { if (!F) return draw(); const T = k != null && F.tilt ? { tilt: F.tilt * k } : F; g.save(); g.translate(0, F.y); foot(g, T, toe, heel, gy, draw); g.restore(); }
  // the knee between a hip and an ankle for two bones l1, l2 (dir 1: bent ahead, -1: back)
  function knee(x0, y0, x1, y1, l1, l2, dir) { const dx = x1 - x0, dy = y1 - y0, D = Math.max(0.01, Math.hypot(dx, dy)), d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, D)), a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), s = Math.max(1, D / (l1 + l2)); return [x0 + Math.cos(a - dir * k) * l1 * s, y0 + Math.sin(a - dir * k) * l1 * s]; }

  // ---------- the pictures of a stride: made when first asked for, a few ms of them in one screen frame (a neighbouring step stands in meanwhile) ----------
  const EXTRA = { '': {}, u: { unarmed: true }, b0: { block: 1 }, b1: { block: 2 }, s: { shoot: true }, a1: { atk: 1 }, a2: { atk: 2 }, ua1: { atk: 1, unarmed: true }, ua2: { atk: 2, unarmed: true } }; // (kinds: empty-handed, shield coming up / up, shooting or striking on the move)
  // a painter seeds its grain, tatters and sparks by the step (seed + walk): over a stride they would crawl, so a step gets the seed of the standing picture
  const NOW = { key: null, walk: 0 }, steady = (s) => { for (const m of [1, 3, 5, 2]) { const x = s - m * NOW.walk; if (Math.abs(x - Math.round(x)) < 1e-6) return Math.round(x); } return s; }; let tick = -1, spent = 0; const BUDGET = 5;
  function make(S, i, kind) { const src = S.walk[0]._src, P = S._gp || plan(src.key, src.tier); last = null; NOW.key = src.key; NOW.tier = src.tier; NOW.walk = (i * 4) / ((S._gait && S._gait.N) || 8) + 0.00037; let f = null; try { f = S._gen(Object.assign({ walk: NOW.walk, gait: P }, EXTRA[kind])); } catch (e) { console.warn('[warcamp] gait', src.key, e && e.stack); f = null; } NOW.key = null; if (f && last && !f._gait) Object.defineProperty(f, '_gait', { value: last, enumerable: false }); last = null; return f; }
  function of(S) { if (!S) return null; if (S._gait !== undefined) return S._gait; let r = null;
    const s0 = S.walk && S.walk[0] && S.walk[0]._src; if (s0 && G.Art.owns && G.Art.owns(s0.key) && S !== G.Art.measure(s0.key, s0.tier)) { const g = of(G.Art.measure(s0.key, s0.tier)); r = g ? Object.assign({}, g, { L: { '': [] } }) : null; const L8 = r && G.Eight && G.Eight.lives && G.Eight.lives(s0.key), q8 = L8 && L8.foot && L8.foot(s0.tier); if (q8) r.feet = r.feet.map((f) => Object.assign({}, f, { x: f.A + q8.x, z: f.z < 0 ? -q8.z : q8.z }, q8.L ? { L: q8.L } : null)); /* (live: { foot(T) -> { x, z, L } px }: where its feet stand as it is painted now, the middle of a foot ahead of its ankle, out from the middle line: its prints lie there) */ Object.defineProperty(S, '_gait', { value: r, enumerable: false, writable: true }); return r; } // (painted by js/eight.js from the side too: it strides as its side rig does)
    if (S.walk && S.walk[0] && S.walk[0]._src && S._gen && !(S.live)) { Object.defineProperty(S, '_gp', { value: plan(S.walk[0]._src.key, S.walk[0]._src.tier), enumerable: false }); const f = make(S, 0, ''); if (f && f._gait) { r = Object.assign({ L: { '': [] } }, f._gait); r.L[''][0] = f; } }
    else if (S.live && S.walk[0]._src) { const P = PLAN[S.walk[0]._src.key]; if (P && P.live) r = Object.assign({ live: true, N: 16 }, P.live(S.walk[0]._src.tier)); } // (a sprite that walks by its own clock tells how far one of its strides carries it)
    Object.defineProperty(S, '_gait', { value: r, enumerable: false, writable: true }); return r; }
  function frame(S, anim, kind, now) { const g = of(S); if (!g || g.live) return null; const N = g.N, i = ((Math.floor((anim * N) / 4 + 1e-6) % N) + N) % N, L = g.L[kind] || (g.L[kind] = []); if (L[i] !== undefined) return L[i] || null;
    if (now !== tick) { tick = now; spent = 0; } if (now != null && spent > BUDGET) { for (let d = 1; d <= N / 2; d++) for (const j of [(i + d) % N, (i - d + N) % N]) if (L[j]) return L[j]; return null; }
    const t0 = performance.now(); L[i] = make(S, i, kind); spent += performance.now() - t0; return L[i]; }
  // made ahead in idle moments (js/eight.js prewarm): one picture a call; false when there is nothing left to do
  function prep(S) { const g = of(S); if (!g || g.live) return false; const L = g.L['']; for (let i = 0; i < g.N; i++) if (L[i] === undefined) { L[i] = make(S, i, ''); return true; } return false; }
  const steps = (S) => { const g = of(S); return g && !g.live ? g.L[''] : null; };

  // the same stride for a picture painted from another side (js/eight.js): every foot at this moment of it, in px. V: the view. Each foot:
  // { x ahead of where it stands, up off the ground, h: the height to draw it at (a step toward you comes down the screen, one away goes up it:
  // as far as the body travels, so the foot stays put there, too), t: how it tips (+ heel up), down }. In the order of the side view's feet: the near one (its right) first
  const TILT = 0.34;
  function at(S, walk, V) { const G0 = of(S); if (!G0 || G0.live) return null; const ph = walk / 4, w = 4 * PI * (ph - G0.feet[0].c - (G0.d - 0.5) / 2), s = clamp((0.5 - G0.d) / 0.05, -1, 1), a = 2 * PI * ph, gl = G0.go === 'gallop';
    const bob = G0.go === 'walk' ? (0.5 - 0.5 * Math.cos(2 * a)) * G0.bob * 0.6 : gl ? (0.5 + 0.5 * Math.cos(a - 2 * PI * 0.12)) * G0.bob : (0.5 + 0.5 * s * Math.cos(w)) * G0.bob;
    return { bob, mid: G0.bob * 0.5, pitch: gl ? Math.cos(a - 2 * PI * 0.33) : 0, go: G0.go, run: G0.run, A: G0.A, d: G0.d, sw: Math.sin(a), ph, feet: G0.feet.map((f) => { const F = footAt(mod1(ph - f.c), G0.d, G0.run), x = F.x * f.A, up = F.up * f.up; return { x, up, h: up - x * V.s * (EK - TILT), t: F.tilt, down: F.down, L: f.L, side: f.z >= 0 ? 1 : -1 }; }) }; }
  const N8 = (S) => { const g = of(S), s0 = !g && S && S.walk && S.walk[0] && S.walk[0]._src, L = s0 && G.Eight && G.Eight.lives && G.Eight.lives(s0.key); return !g ? (L && L.steps) || 8 : clamp(Math.ceil(g.cyc / 1.7 / 4) * 4, 12, 24); }; // (how many of its steps are painted in each of the other views; one without feet: 8, or as its painter says: live { steps })

  // ---------- on the ground ----------
  // the way a unit is drawn facing, as the screen travel of one px straight ahead of it: [x, y]
  const V = [1, 0, 0]; // ([2]: the same way as an angle on the ground itself)
  function way(u, B) { const M = G.Motion, h = M && M.headOf && u._mo ? M.headOf(u, B) : null; if (!h || h[2] == null || !G.Eight || !G.Eight.on(u)) { V[0] = h ? h[0] : u.face || 1; V[1] = 0; V[2] = V[0] < 0 ? PI : 0; return V; }
    const w = G.Eight.WAYS[G.Eight.wayOf(u, h[2])], a = { e: 0, se: PI / 4, s: PI / 2, ne: -PI / 4, n: -PI / 2 }[w[0]]; V[0] = Math.abs(Math.cos(a)) < 1e-6 ? 0 : Math.cos(a) * w[1]; V[1] = Math.sin(a) * EK; V[2] = Math.atan2(Math.sin(a), V[0]); return V; }
  // the painted foot is longer than the length its painter gave for the print (measured from the pictures: prints/measure.js): this many times
  const PRINT = { dm_cerberus: 1.14, dm_balor: 1.6, dm_quasit: 1.8, dm_chain: 1.25, dm_rider_foot: 1.3, pl_prickleback: 1.6, pl_mandrake: 1.7, pl_thistle: 1.6, pl_bramble: 1.4, pl_sprout: 1.2, pl_gourd: 1.2, pl_spore: 1.25,
    omvara: 1.7, omvara2: 1.8, omvara_whelp: 1.8, u_skeleton: 1.3, u_skel_archer: 1.3, u_skel_minion: 1.3, dragon_turtle: 1.3, dragon_turtle_dead: 1.3, cel_devourer: 1.5, siren: 1.2, drakebrute: 1.2, beast_owlbear: 1.12, u_zombie: 1.12 };
  const EK = 0.55; // (how long a stride toward or away from you shows on the screen: at() above tells the painters, prints() lays the prints as flat)
  // how far along its own way a move of (dx, dy) on the screen takes it: that many px of stride (- : it is walking backward)
  function along(u, dx, dy, B) { const m = Math.hypot(dx, dy); if (!(m > 0)) return 0; const v = way(u, B), f = (dx * v[0] + dy * v[1]) / (v[0] * v[0] + v[1] * v[1]); const back = f < -0.3 * m; return (back ? -1 : 1) * clamp(Math.abs(f), 0.75 * m, 1.85 * m); }
  // whose feet go through the grass down to the earth: an ogre's size and up. An orc or a hobgoblin has long feet, too, but only flattens the grass, and so do the tall ones in robes (user, 28 Dec: "Smaller sized units shouldnt leave the
  // brown/heavy footsteps like larger ones ... Anything ogre/sized / weighted and up is ok for the heavier tracks")
  G.heavyTread = (u) => { if (u.big || u.heavy) return true; const r = u.wrad || u.rad || 0, d = u.def || {}; return r >= 9 && (r >= 11 || (u.spr && u.spr.h >= 34)) && !d.ranged && !/^(mage|summoner|support)$/.test(d.cls || ''); };
  // the feet of g that came down as the stride went from a0 to a1: fn(foot, how far ahead of the unit it lands); how many
  function landed(g, a0, a1, fn) { if (!g || a0 === a1) return 0; const bw = a1 < a0; let n = 0; const lo = Math.min(a0, a1) / 4, hi = Math.max(a0, a1) / 4;
    for (const f of g.feet) { const c = bw ? f.c + g.d - 0.02 : f.c; if (Math.floor(hi - c) === Math.floor(lo - c)) continue; n++; if (fn) fn(f, f.x - (bw ? g.cyc * (g.d - 0.02) : 0) + (g.cyc / g.N) * 0.5); } return n; } // (walking backward, a foot lands where it would have left)
  // a print where each of them stands, as long as it is drawn. A foot stands where the painters put it (js/eight.js V.at): its place under the body lies TILT flat on the screen, its step EK flat
  function prints(u, a0, a1, B, T) { if (u._cq && u._cq.q > 0.5) return; /* (a snake that only shifts its coil leaves no furrow: js/eight/oddities.js coiling) */ const pc = u._pace, g = pc || of(u.spr); if (!g || a0 === a1 || !T.footstep) return; if (pc) { a0 *= pc.m; a1 *= pc.m; } /* (_pace: another stride than its set's just now, m of its to one of those: js/units/moonstag.js) */ const v = way(u, B), s = Math.sin(v[2]), c = Math.abs(Math.cos(v[2])), side = Math.abs(s) < 1e-6, pk = PRINT[(u.spr.walk && u.spr.walk[0] && u.spr.walk[0]._src || {}).key] || 1;
    landed(g, a0, a1, (f, x) => { const st = f.A == null ? 0 : f.x - f.A, dy = side && f.ze != null ? f.ze : s * (f.A == null ? EK * x : TILT * st + EK * (x - st)) + c * f.z * (f.A == null ? EK : TILT); if (u._onPrint) u._onPrint(u, B, u.x + v[0] * x - s * f.z * (v[0] < 0 ? -1 : 1), u.y + dy, v[2]);
      T.footstep(u.x + v[0] * x - s * f.z * (v[0] < 0 ? -1 : 1), u.y + dy, v[2], f.L * pk, f.kind, EK * (f.flat || 1), !!T.tread, G.heavyTread(u)); }); } // (flat: a print pressed flatter still: the hydra's broad ones)
  // what the battle makes of the same steps: how many feet came down (each stirs up dust out of the battle's own dice), and heavy ones wearing down the grass, which burns the worse for it.
  // It goes by g.rule where there is one, and by each foot's old measure (f.r), so a picture or a print can be put right without another roll of the dice
  function tread(u, a0, a1, B, T) { const g0 = of(u.spr), g = g0 && (g0.rule || g0); if (!g || a0 === a1) return 0; const v = way(u, B);
    return landed(g, a0, a1, (f, x) => { const r = f.r || f; if (T.tread && r.L >= 6 && G.heavyTread(u)) T.tread(u.x + v[0] * x - Math.sin(v[2]) * r.z * (v[0] < 0 ? -1 : 1), u.y + v[1] * x + Math.abs(Math.cos(v[2])) * r.z * EK, v[2], r.L, r.kind, EK * (r.flat || 1)); }); }
  G.Gait = { PRINT, tread, at, N8, TILT, two, four, many, eight, rock, foot, put, ankle, knee, digi, footAt, frame, prep, steps, of, along, way, prints, tune, plan, NOW, steady, EK };
})();
