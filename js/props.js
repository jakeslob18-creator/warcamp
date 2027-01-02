// Warcamp — props: big creatures tear rocks, logs, spires of stone and whole trees out of the field.
// They hurl them at flyers and shooters they can't reach (the bigger the thing, the harder it hits; heavy ones splash and can
// knock a flyer out of the sky), and a brute with bare fists may strip a tree of its branches with a few swipes of its hand and
// fight with the trunk as a club (+50% melee damage until it splinters). Nothing can lift a thing bigger than itself:
// a prop's mass is in the same units as a unit's radius.
//
// The field side lives in terrain.js (T.pickables / T.takeProp / T.dropProp / T.liftOf). Hooks elsewhere, all one-liners:
//   battle.js  G.Props.tick(api, u, t, d, reach, dt) each step before the melee-vs-flyer branch (true = it drove the unit),
//              melee damage × G.Props.dmgMul(u), G.Props.clubHit(api, u) when a club blow comes down
//   fx.js      G.Props.held(u, frame, o) -> draw(c, front, v): what is in its hands, drawn from where the painted frame says they are
//              G.Props.drawProj(ctx, p, x, y) for projectiles of kind 'prop'
// ---------------------------------------------------------------- G.Hold: how a thing is held ----------------------------------------------------------------
// One place says how a body takes hold of a rock, a log, a stone spike or a tree, lifts it, carries it, swings it and lets it fly; every painter
// follows it (in full: work/holds/CONTRACT.md), and what is held is drawn from where the painter then says the hands are.
//   p.hold                   (js/eight.js poseOf) the moment: { n: 'reach' stooping for it | 'up' from the ground to over the head | 'over' | 'hurl' | 'pull' a tree out of
//                            the ground | 'strip' | 'carry' a trunk on the shoulder (q: drawn back for the next blow; set: on its way there from the hands that stripped it) | 'swing' | 'sweep' (it lands at 0.5; a: how far it was drawn back already) | 'toss' the trunk thrown | 'rod' a fishing rod, q: 0..1 through it, out: the way home with empty hands, k: what, x, w, h, len: how far off and how big, px }.
//                            With it p.unarmed is set and p.k is not; p.idle or p.walk move the legs as always
//   G.Hold.body(p)           what the trunk of the body does: { lean (rad, tipped ahead from the hips), cr (sinks, x body height), tw (rad, + the right shoulder back), nod, fR, fL
//                            (feet ahead, x height), open (mouth), fwd (the hips ahead, x height: a lunge), rear: 1 (stand upright) }
//   G.Hold.hands(p, B)       where the hands go: { R, L: [f ahead, z to its right, y up] or null (that hand is free), pR, pL: the elbows' poles, gR, gL: the way the shaft runs through
//                            the fist, null: an open palm }.  B: { R, L: the shoulders, arm: its length, H: body height, S: px per unit, V: the view, head: [f, z, y], hr }
//   frame.grip               out of every frame: { R: [x, y, d], L, eR, eL (elbows), r (half a fist), w (half a forearm) }, px from the feet, d: nearness to you
(() => {
  const PI = Math.PI, TILT = 0.34, H = G.Hold = {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => (typeof a === 'number' ? a + (b - a) * t : a.map((v, i) => v + (b[i] - v) * t)), ease = (t) => t * t * (3 - 2 * t);
  const len = (v) => Math.hypot(v[0], v[1], v[2]), unit = (v) => { const l = len(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const slerp = (a, b, t) => { const la = len(a), lb = len(b), u = unit(a), v = unit(b), d = clamp(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -0.98, 1), l = la + (lb - la) * t; if (d > 0.995) return mix(a, b, t); const w = Math.acos(d), s = Math.sin(w), p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s; return unit([u[0] * p + v[0] * q, u[1] * p + v[1] * q, u[2] * p + v[2] * q]).map((x) => x * l); };
  // through key values [[q, v], ...], easing from one to the next
  const K = (q, keys, f = mix) => { if (q <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (q <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; return f(a[1], b[1], (b[2] || ease)((q - a[0]) / (b[0] - a[0]))); } return keys[keys.length - 1][1]; };
  const IN = (t) => t * t, LIN = (t) => t, OUT = (t) => 1 - (1 - t) * (1 - t); // (a key's third: how it is come by, if not easing in and out: a blow that slowed down half way would have no force)

  // ---------- the body ----------
  const N0 = { lean: 0, cr: 0, tw: 0, nod: 0, fR: 0.03, fL: -0.04, open: 0, fwd: 0 }, POSE = { // [q, { ... }] (what a key leaves out is as in N0)
    reach: [[0, {}], [1, { lean: 0.95, cr: 0.15, nod: 0.15, fR: 0.05, fL: -0.05, open: 0.2 }]], reachT: [[0, {}], [1, { lean: 0.5, cr: 0.12, fR: 0.05, fL: -0.06, open: 0.3 }]],
    up: [[0, { lean: 0.95, cr: 0.15, nod: 0.15, fR: 0.05, fL: -0.05, open: 0.4 }], [0.35, { lean: 0.5, cr: 0.11, fR: 0.05, fL: -0.05, open: 0.8 }], [0.65, { lean: 0.05, cr: 0.07, nod: -0.1, fR: 0.04, fL: -0.05, open: 0.8 }], [1, { lean: -0.08, nod: -0.05, fR: 0.04, fL: -0.05, open: 0.5 }]],
    over: [[0, { lean: -0.08, nod: -0.05, fR: 0.04, fL: -0.05, open: 0.5 }], [1, { lean: -0.24, cr: 0.03, fR: -0.05, fL: 0.08, nod: 0.05, open: 0.6 }]],
    hurl: [[0, { lean: -0.24, cr: 0.03, fR: -0.05, fL: 0.08, nod: 0.05, open: 0.6 }], [0.3, { lean: 0.14, cr: 0.02, fR: 0.06, fL: -0.02, open: 1 }], [0.6, { lean: 0.42, cr: 0.07, fR: 0.12, fL: -0.08, open: 1 }], [1, { lean: 0.28, cr: 0.05, fR: 0.12, fL: -0.08, open: 0.4 }]],
    pull: [[0, { lean: 0.5, cr: 0.12, fR: 0.05, fL: -0.06, open: 0.4 }], [0.35, { lean: 0.3, cr: 0.13, fR: 0.06, fL: -0.07, open: 1 }], [0.7, { lean: -0.16, cr: 0.05, fR: 0.06, fL: -0.07, nod: -0.1, open: 0.9 }], [1, { lean: -0.05, cr: 0.01, open: 0.4 }]],
    strip: [[0, { lean: 0, tw: 0.12, open: 0.3 }], [1, { lean: 0.08, tw: -0.22, open: 0.6 }]], carry: [[0, { lean: 0.03, tw: 0.1 }], [1, { lean: 0.03, tw: 0.1 }]],
    // a blow with a trunk (q: how far it has gone, it lands at 0.5): the weight goes back over the hind foot (0.26), is held there a moment, sinking (0.36), and falls into it, the whole body behind the arms: a step ahead, down into the knees (0.5, 0.57), it lies there (0.7), and up again
    swing: [[0, { lean: 0.03, tw: 0.1 }], [0.26, { lean: -0.22, tw: 0.27, cr: 0.02, fR: -0.05, fL: 0.08, fwd: -0.04, open: 0.6 }], [0.36, { lean: -0.28, tw: 0.32, cr: 0.045, fR: -0.05, fL: 0.09, fwd: -0.06, nod: 0.06, open: 0.8 }], [0.43, { lean: 0.02, cr: 0.01, tw: 0.08, fR: 0.12, fL: -0.05, fwd: 0.03, open: 1 }, IN], [0.5, { lean: 0.33, cr: 0.085, tw: -0.14, fR: 0.2, fL: -0.11, fwd: 0.11, open: 1 }, LIN], [0.57, { lean: 0.42, cr: 0.125, tw: -0.18, fR: 0.2, fL: -0.12, fwd: 0.13, nod: -0.06, open: 0.9 }, OUT], [0.7, { lean: 0.37, cr: 0.11, tw: -0.17, fR: 0.2, fL: -0.12, fwd: 0.12, open: 0.4 }], [1, { lean: 0.03, tw: 0.1 }]],
    sweep: [[0, { lean: 0.03, tw: 0.1 }], [0.26, { lean: -0.04, tw: 0.72, cr: 0.03, fR: -0.06, fL: 0.07, fwd: -0.03, open: 0.4 }], [0.36, { lean: -0.06, tw: 0.84, cr: 0.05, fR: -0.07, fL: 0.08, fwd: -0.05, open: 0.6 }], [0.43, { lean: 0.1, tw: 0.4, cr: 0.05, fR: 0.06, fL: -0.02, fwd: 0.03, open: 1 }, IN], [0.5, { lean: 0.18, tw: -0.12, cr: 0.06, fR: 0.14, fL: -0.08, fwd: 0.08, open: 1 }, LIN], [0.58, { lean: 0.2, tw: -0.6, cr: 0.065, fR: 0.16, fL: -0.1, fwd: 0.09, open: 1 }, LIN], [0.7, { lean: 0.15, tw: -0.82, cr: 0.05, fR: 0.16, fL: -0.1, fwd: 0.07, open: 0.5 }, OUT], [1, { lean: 0.03, tw: 0.1 }]] };
  // ... and the trunk hurled (it leaves the hands just after 0.59): drawn back as far as it goes, a step and the hips first, then the arms over the top and on down after it
  POSE.toss = [[0, { lean: 0.03, tw: 0.1 }], [0.3, { lean: -0.28, tw: 0.3, cr: 0.03, fR: -0.05, fL: 0.09, fwd: -0.05, open: 0.6 }], [0.46, { lean: -0.36, tw: 0.36, cr: 0.055, fR: 0.02, fL: 0.05, fwd: -0.05, nod: 0.08, open: 0.8 }], [0.59, { lean: 0.12, tw: 0.02, cr: 0.03, fR: 0.17, fL: -0.08, fwd: 0.07, open: 1 }, IN], [0.76, { lean: 0.42, tw: -0.22, cr: 0.09, fR: 0.18, fL: -0.11, fwd: 0.12, open: 1 }, OUT], [1, { lean: 0.36, tw: -0.2, cr: 0.08, fR: 0.18, fL: -0.11, fwd: 0.11, open: 0.4 }]];
  POSE.grab = [[0, { lean: 0.5, cr: 0.1, tw: 0.25, fR: -0.05, fL: 0.08, open: 0.3 }], [0.3, { lean: 0.02, tw: 0.28, fR: -0.04, fL: 0.06, open: 0.7 }], [0.7, { lean: -0.14, tw: 0.12, fR: -0.05, fL: 0.07, nod: -0.05, open: 1 }], [1, { lean: 0.4, cr: 0.08, tw: 0.2, fR: -0.06, fL: 0.1, nod: 0.1, open: 1 }]]; // (someone seized: stooping for him, held out at arm's length, swung up, driven into the ground; the left shoulder comes forward)
  POSE.tear = [[0, { lean: 0.08, open: 0.6 }], [0.3, { lean: 0.16, cr: 0.04, nod: 0.12, open: 0.8 }], [1, { lean: -0.12, cr: 0.02, nod: -0.12, fR: 0.06, fL: -0.06, open: 1 }]]; // (a flyer between both hands: pulled close, and apart in one go)
  // ... and THROWN (user, 30 Dec: "Ensure that when units are thrown, there is some sort of animation that matches. I saw the fire giant kind of just lightly lob a unit rather than throw it"): h.th, 0 .. 1 through it. From where he is held out he goes back over
  // the shoulder, the whole body turned away after him and leaning back on the hind foot (0.36, held a moment); the other foot steps out and the hips go first, the arm still behind (0.5); it comes over the top (0.57) and he leaves the hand at full stretch (0.63);
  // on goes the arm, down across the body, with all the weight behind it (0.75, 0.88), and home by way of a grab's own last pictures (h.out)
  POSE.fling = [[0, { lean: 0.02, tw: 0.28, fR: -0.04, fL: 0.06, open: 0.7 }], [0.12, { lean: -0.06, cr: 0.03, tw: 0, fR: -0.01, fL: 0, open: 0.5 }], [0.24, { lean: -0.24, cr: 0.05, tw: -0.4, fR: 0.04, fL: -0.09, open: 0.4 }], [0.36, { lean: -0.4, cr: 0.08, tw: -0.68, fR: 0.06, fL: -0.13, nod: 0.12, open: 0.4 }],
    [0.5, { lean: -0.1, cr: 0.05, tw: -0.34, fR: 0.17, fL: -0.12, open: 1 }], [0.57, { lean: 0.14, cr: 0.04, tw: 0.12, fR: 0.18, fL: -0.12, open: 1 }], [0.63, { lean: 0.34, cr: 0.06, tw: 0.5, fR: 0.18, fL: -0.11, open: 1 }], [0.75, { lean: 0.62, cr: 0.12, tw: 0.72, fR: 0.18, fL: -0.1, nod: -0.1, open: 0.9 }], [0.88, { lean: 0.56, cr: 0.11, tw: 0.55, fR: 0.15, fL: -0.06, nod: -0.05, open: 0.6 }], [1, { lean: 0.4, cr: 0.08, tw: 0.3, open: 0.4 }]];
  const FLING = [[0, [0.88, 0.12, 0.06]], [0.12, [0.62, -0.08, 0.7]], [0.24, [-0.02, -0.3, 0.9]], [0.36, [-0.62, -0.42, 0.6]], [0.5, [-0.72, -0.4, 0.5]], [0.57, [-0.02, -0.14, 0.98]], [0.63, [0.8, 0.08, 0.56]], [0.75, [0.84, 0.22, -0.34]], [0.88, [0.62, 0.26, -0.7]], [1, [0.78, 0.14, -0.6]]]; // (the hand, from its shoulder, in arm's lengths)
  for (const k in POSE) POSE[k] = POSE[k].map(([q, o, e]) => [q, Object.assign({}, N0, o), e]);
  const HELD = POSE.grab[1][1], mixO = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  const tall = (h) => h.k === 'tree' || h.k === 'trunk';
  const GO = 0.8, GRIP = 0.27; // (GRIP: how far up from its butt the right hand has a trunk)
  H.body = (p) => { const h = p.hold; if (h.n === 'rod') return Object.assign({}, N0, { fR: 0.09, fL: -0.08 }, h.b, { rear: 1 }); /* (a fishing rod: js/sea.js says how it stands) */ let P = POSE[h.n === 'reach' && tall(h) ? 'reachT' : h.n] || POSE.carry; const o = h.th != null ? K(h.th, POSE.fling, mixO) : K(h.q, P, mixO); o.rear = 1; if (h.out) return Object.assign(mixO(o, N0, ease(h.out)), { rear: 1 }); // (out: he has let go, and straightens up)
    if (h.in != null && h.in < 1) return Object.assign(mixO(h.n === 'tear' ? HELD : N0, o, ease(h.in)), { rear: 1 }); // (in: on his way into it: a hand just going out; or, to tear him, from holding him out in one hand)
    if (h.n === 'strip') { const e = h.a == null ? 1 : h.a; if (e < 1) return Object.assign(mixO(POSE.pull[3][1], o, e), { rear: 1 }); }
    if (h.set != null) return Object.assign(mixO(POSE.strip[1][1], o, ease(h.set)), { rear: 1 }); if (h.n === 'carry' && h.q > 0) return Object.assign(mixO(o, POSE.swing[1][1], GO * ease(h.q)), { rear: 1 }); if (h.a > 0 && h.q < P[1][0] && (h.n === 'swing' || h.n === 'sweep')) return Object.assign(mixO(mixO(P[0][1], POSE.swing[1][1], GO * ease(h.a)), P[1][1], ease(h.q / P[1][0])), { rear: 1 }); return o; }; // (it goes back for the next blow before that one begins (carry, q), GO of the way; and the blow goes on from there (a))

  // ---------- the hands ----------
  // a two-handed blow with a trunk, and the flat sweep, as [hand from its shoulder in arm's lengths, the way the trunk points], per view where the plain one would hide behind the body
  const CARRY0 = { R: [0.44, 0, -0.46], D: [-0.5, 0.16, 0.74] }, CARRY1 = { R: [0.52, 0.2, -0.55], D: [0.38, 0.16, 0.9] }; // (over the shoulder; or, a short one in a long arm, upright in front)
  const BLOW = {
    swing: { W: { R: [-0.2, -0.32, 0.82], D: [-0.66, 0.1, 0.72] }, M: { R: [0.7, -0.36, 0.34], D: [0.6, 0.05, 0.76] }, B: { R: [0.62, -0.3, -0.56], D: [0.97, 0, -0.2] }, F: { R: [0.5, -0.32, -0.7], D: [0.9, -0.06, -0.42] },
      e: { W: { R: [-0.3, -0.24, 0.8], D: [-0.8, 0.05, 0.6] }, B: { R: [0.64, 0.1, -0.56], D: [0.98, 0.04, -0.14] } }, s: { W: { R: [-0.1, -0.3, 0.86], D: [-0.3, 0.74, 0.6] }, M: { R: [0.62, -0.12, 0.3], D: [0.56, 0.3, 0.77] }, B: { R: [0.76, -0.32, -0.36], D: [0.6, 0.12, -0.78] }, F: { R: [0.7, -0.34, -0.5], D: [0.58, 0.08, -0.8] } },
      se: { W: { D: [-0.7, 0.34, 0.62] }, B: { R: [0.72, -0.28, -0.42], D: [0.82, -0.06, -0.55] }, F: { R: [0.66, -0.3, -0.56], D: [0.82, -0.04, -0.57] } }, ne: { W: { R: [-0.2, -0.1, 0.86], D: [-0.05, 0.62, 0.78] }, M: { R: [0.6, 0.3, 0.45], D: [0.6, 0.36, 0.72] }, B: { R: [0.64, 0.26, -0.08], D: [0.88, 0.08, 0.46] }, F: { R: [0.6, 0.28, -0.34], D: [0.92, 0.1, 0.26] } },
      n: { W: { R: [-0.1, 0, 0.9], D: [-0.2, 0.68, 0.7] }, M: { R: [0.35, 0.34, 0.76], D: [0.34, 0.16, 0.93] }, B: { R: [0.56, 0.2, 0.32], D: [0.8, -0.3, 0.52] }, F: { R: [0.58, 0.24, 0.08], D: [0.86, -0.34, 0.38] } } }, // (seen from in front it comes down the screen on to whoever stands there, seen from behind past the right shoulder and over the head)
    sweep: { W: { R: [-0.62, 0.6, -0.2], D: [-0.85, 0.5, 0.12] }, M: { R: [0.55, 0.75, -0.15], D: [0.62, 0.78, 0.02] }, B: { R: [0.88, -0.05, -0.28], D: [0.95, -0.22, -0.05] }, F: { R: [0.45, -0.68, -0.3], D: [0.15, -0.98, 0.05] },
      e: { W: { R: [-0.66, 0.42, -0.2], D: [-0.95, 0.3, 0.1] }, B: { R: [0.92, 0, -0.3], D: [0.98, -0.1, -0.12] } }, s: { W: { R: [-0.2, 0.92, -0.12], D: [-0.2, 0.95, 0.2] }, M: { R: [0.6, 0.6, -0.35], D: [0.7, 0.7, -0.15] }, B: { R: [0.8, -0.24, -0.4], D: [0.66, -0.12, -0.74] }, F: { R: [0.35, -0.75, -0.25], D: [0, -0.98, 0.2] } },
      n: { W: { R: [-0.35, 0.85, -0.15], D: [-0.3, 0.92, 0.1] }, M: { R: [0.35, 0.9, 0], D: [0.45, 0.88, 0.15] }, B: { R: [0.6, 0.34, 0.2], D: [0.85, -0.1, 0.48] }, F: { R: [0.45, -0.6, -0.1], D: [0.1, -0.98, 0.12] } }, ne: { B: { R: [0.85, 0.2, -0.18], D: [0.98, -0.1, 0] }, F: { R: [0.6, -0.55, -0.1], D: [0.35, -0.92, 0.15] } } } };
  const blowKeys = (n, v, CARRY) => { if (n === 'toss') { const q = blowKeys('swing', v, CARRY), t = v === 'e' || v === 'se' ? TOSS : { W: q[1][1], B: more(q[4][1], q[3][1], 0), F: TOSS.F }; return [[0, CARRY], [0.3, q[1][1]], [0.46, v === 'e' ? t.W : more(q[3][1], q[1][1], 0.2)], [0.59, v === 'e' || v === 'se' ? t.B : q[3][1], IN], [0.74, t.F, OUT], [1, mixB(t.F, { R: [0.4, -0.2, -0.76], D: t.F.D }, 0.6)]]; } const b = BLOW[n], w = b[v] || {}, g = (k) => Object.assign({}, b[k], w[k]), W = g('W'), M = g('M'), B = g('B'), F = g('F'); return n === 'swing' ? [[0, CARRY], [0.26, W], [0.36, more(M, W, 0.12)], [0.43, M, IN], [0.5, B, LIN], [0.57, F, OUT], [0.7, F], [0.86, HOMEW], [1, CARRY]] : [[0, CARRY], [0.26, W], [0.36, more(M, W, 0.12)], [0.43, M, IN], [0.5, B, LIN], [0.58, mixB(B, F, 0.62), LIN], [0.7, F, OUT], [0.86, HOMES], [1, CARRY]]; };
  const HOMEW = { R: [0.56, 0.02, -0.3], D: [0.3, 0.2, 0.93] }, HOMES = { R: [0.52, -0.1, -0.2], D: [0.2, -0.32, 0.93] }; // (on its way home the trunk is lifted up in front of him)
  const TOSS = { W: { R: [-0.34, -0.3, 0.76], D: [-0.8, 0.06, 0.58] }, B: { R: [0.72, -0.3, 0.5], D: [0.64, 0, 0.77] }, F: { R: [0.62, -0.3, -0.42], D: [0.9, 0, -0.3] } }, UP = { e: { R: [0.36, 0.3, 0.3], D: [-0.42, 0.3, 0.86] }, s: { R: [0.2, 0.55, 0.2], D: [-0.3, 0.55, 0.8] }, n: { R: [0.3, 0.5, 0.2], D: [-0.35, 0.45, 0.8] } }; UP.se = UP.s; UP.ne = UP.n; // (UP: from the shoulder to over the head it is lifted off to the side, clear of the face)
  const more = (a, b, k) => ({ R: slerp(b.R, a.R, -k), D: slerp(b.D, a.D, -k) }); // (a little further on, from a through b)
  const mixB = (a, b, t) => ({ R: slerp(a.R, b.R, t), D: slerp(a.D, b.D, t) });
  const LEANT = { e: [0.64, 0.2, 0.74], se: [0.78, -0.08, 0.62], s: [0.3, 0.76, 0.58], ne: [0.46, 0.56, 0.69], n: [0.2, 0.8, 0.57] }; // (which way a tree is held out while it is stripped: always clear of the face, never end on)
  const HIGH = [-0.2, 1, -0.25], LOW = [-0.55, 0.75, 0.1], FREE = [-0.8, 0.6, -0.4], flip = (v) => [v[0], -v[1], v[2]], poleOf = (g, s, A, sd) => { const up = (g[2] - s[2]) / A, v = up > 0.4 ? HIGH : up < -0.55 ? LOW : FREE; return sd > 0 ? v : flip(v); };
  // (an arm on its way, t 0 .. 1, from where v says, in arm's lengths from its shoulder, to the point b)
  const SIDE = (sd) => [0.16, sd * 0.16, -0.88], way = (s, v, b, t, A) => plus(s, slerp(v, plus(b, s, -1).map((x) => x / A), t), A);
  // B: { R, L: shoulders, arm, H, S, V, head, hr } in the painter's own units
  H.hands = (p, B) => {
    const h = p.hold, A = Math.min(B.arm, 0.72 * (B.H || 1e9)), S = B.S || 1, V = B.V || p.V || { n: 'e', c: 1, s: 0 }, vn = V.n || 'e', sR = B.R, sL = B.L, M = mix(sR, sL, 0.5), sw = Math.abs(sR[1] - sL[1]) / 2, T = B.H || M[2] * 1.3, w = h.w / S, hh = h.h / S, ln = h.len / S, hr = B.hr || 0.3 * A, hd = B.head || [M[0] + 0.2 * A, 0, M[2] + 0.5 * A], top = hd[2] + hr, q = h.q, x0 = Math.max(h.x / S, M[0] * 0.3 + w * 0.6);
    let c, D = null, R, L = null, gR = null, gL = null, tR = 0, two = false, any = false; // (c: the middle of a rock or log, or the grip of a tree or trunk, tR along it from its butt; any: held between open palms)
    if (h.n === 'rod') { // ---- a fishing rod: the near hand on its grip (h.R: from its shoulder, in arm's lengths), the other on its butt behind it (h.one: not)
      const a = h.an || 0; D = unit([Math.cos(a), -0.1, -Math.sin(a)]); R = plus(sR, h.R, A); gR = D; if (!h.one) { const b = plus(R, D, -0.3 * A), l = len(plus(b, sL, -1)); if (l < 1.02 * A) { L = b; gL = D; two = true; } } if (!L) L = plus(sL, [0.35, 0.05, -0.72], A);
      if (B.min) for (let i = 0; i < 9 && (len(plus(R, sR, -1)) < B.min || (two && len(plus(L, sL, -1)) < B.min)); i++) { R = plus(R, [0.07, 0, 0.02], A); if (two) L = plus(L, [0.07, 0, 0.02], A); } // (a forearm much longer than the upper arm cannot fold any closer: the ent's)
      c = R;
    } else if (h.n === 'grab') { // ---- someone seized by the free hand, the left one: the other keeps its weapon (or hangs)
      const s = h.a == null ? 0 : h.a - 0.5; L = plus(sL, h.th != null ? K(h.th, FLING, slerp) : K(q, [[0, [0.6, 0.14, -0.74]], [0.3, [0.88 + s * 0.05, 0.12, 0.06 + s * 0.14]], [0.7, [0.24, 0.05, 0.9]], [0.86, [0.8, 0.12, 0.3]], [1, [0.78, 0.14, -0.6]]], slerp), A); gL = D = [0.12, 0, 1]; const f = h.gen && h.out ? 1 - ease(h.out) : h.in != null ? ease(h.in) : 1; if (f < 1) L = way(sL, SIDE(-1), L, f, A); c = L; if (h.op) { gL = null; any = true; } /* (op: his fingers are spread, till they close round him, and once they let go) */ // (from its side, and back there: by the way round the shoulder)
    } else if (h.n === 'tear') { // ---- a flyer torn in two: a wing in each hand, chest high, and the arms thrown wide
      const e = ease(q), ax = unit(vn === 'e' ? [0.9, 0.4, 0.1] : vn === 'se' || vn === 'ne' ? [vn === 'ne' ? 0.3 : -0.3, 0.95, 0.1] : [0, 1, 0]), k = mix(0.54, 0.92, e) * A; c = [M[0] + mix(0.62, vn === 'e' ? 0.12 : 0.34, e) * A, 0, M[2] + mix(0.02, 0.3, e) * A]; R = plus(c, ax, k); L = plus(c, ax, -k); gR = gL = [0, 0, 1]; any = true;
      if (h.in != null && h.in < 1) { const f = ease(h.in); R = way(sR, SIDE(1), R, f, A); L = way(sL, [0.88, 0.12, 0.06], L, f, A); } else if (h.out) { const f = 1 - ease(h.out); gR = gL = null; R = way(sR, SIDE(1), R, f, A); L = way(sL, SIDE(-1), L, f, A); } // (the other hand comes to him, and he is drawn in between them; then both arms sink)
    } else if (h.n === 'carry' || h.n === 'swing' || h.n === 'sweep' || h.n === 'toss') { // ---- a trunk as a club, gripped at its lower third
      const CARRY = ln < 1.05 * A ? CARRY1 : CARRY0, sweep = h.n === 'sweep', W = blowKeys('swing', vn, CARRY)[1][1], UPK = [[0, CARRY], [0.45, UP[vn] || UP.e, IN], [1, mixB(CARRY, W, 0.9), OUT]], back = (a) => K(a, UPK, mixB), on = (a) => clamp((a - 0.25) / 0.6, 0, 1); let P, j; // (back: drawn back for the next blow, a of the way; j: how far the left hand has come to it, to take hold below the right one)
      if (h.n === 'carry') { j = on(q); P = q > 0 ? back(q) : CARRY; if (!q) { const w = p.walk != null ? p.walk * PI : null, a = w != null ? Math.cos(w - 0.7) * 0.03 : p.in ? Math.sin((p.ii || 0) / p.in * 2 * PI) * 0.025 : 0, b = w != null ? Math.cos(w - 1.7) * 0.05 : a; P = { R: [P.R[0], P.R[1], P.R[2] + a], D: [P.D[0] - b * 0.6, P.D[1], P.D[2] - (w != null ? b : 0)] }; } } // (it rides up and down with his stride, its end a moment after his fist)
      else { const ks = blowKeys(h.n, vn, CARRY), a = h.a || 0, q1 = ks[1][0]; P = q < q1 ? (a > 0 ? mixB(back(a), ks[1][1], ease(q / q1)) : sweep ? K(q, ks, mixB) : K(q / q1, [[0, CARRY], [0.4, UP[vn] || UP.e, IN], [1, ks[1][1], OUT]], mixB)) : K(q, ks, mixB); j = sweep ? on(a) * clamp(1 - q / 0.18, 0, 1) : q > 0.5 ? clamp((0.96 - q) / 0.18, 0, 1) : on(a) + (1 - on(a)) * clamp(q / 0.2, 0, 1); }
      R = plus(sR, P.R, A); D = unit(P.D); tR = ln * GRIP; gR = D; let free = SIDE(-1); if (sweep) { free = K(q, [[0, free], [0.26, [0.5, -0.3, -0.5]], [0.43, [0.1, -0.6, -0.5]], [0.58, [-0.35, -0.55, -0.6]], [0.72, [-0.45, -0.5, -0.65]], [1, free]], slerp); L = plus(sL, free, A); }
      if (h.set != null) { const e = ease(h.set), D1 = unit(LEANT[vn] || LEANT.e), hL = Math.min(0.3 * (h.lt || ln * S) / S, 0.4 * T) * 0.55, Lh = [M[0] + 0.56 * A, sL[1] * 0.4, M[2] - 0.4 * A], g1 = mix(plus(Lh, D1, tR - hL), R, e); D = unit(slerp(D1, D, e)); tR = mix(Math.min(0.72 * ln, hL + 0.98 * A), tR, ease(clamp(h.set / 0.55, 0, 1))); R = plus(g1, D, tR - ln * GRIP); const l = plus(g1, D, hL - ln * GRIP), f = 1 - clamp((h.set - 0.45) / 0.55, 0, 1); L = f < 1 ? way(sL, free, l, ease(f), A) : l; gL = f > 0.8 ? D : null; } // (just stripped: the hand that stripped it slides back down to the butt and swings it up on the shoulder, the other lets go)
      if (j > 0) { const g = plus(R, D, -Math.min(ln * 0.21, A * 0.32)); L = j < 1 ? way(sL, free, g, ease(j), A) : g; two = j > 0.99; if (j > 0.85) gL = D; }
      if (h.out) { const f = 1 - ease(h.out); R = way(sR, SIDE(1), R, f, A); L = way(sL, SIDE(-1), L || plus(sL, SIDE(-1), A), f, A); gR = gL = null; two = false; } // (it has left the hands, or gone to pieces in them: both arms sink)
      c = R;
    } else if (h.k === 'tree') { // ---- a whole tree: both hands on its trunk, torn up; then held out by the far hand while the near one strips it
      const f0 = Math.min(x0, M[0] + 0.85 * A), hR = Math.min(0.3 * ln, 0.4 * T), hL = hR * 0.55, b0 = [M[0] + 0.62 * A, 0, Math.max(0.12 * T, M[2] - 0.62 * A - hR)], D0 = [0.1, 0, 1]; let b;
      if (h.n === 'reach') { b = [f0, 0, 0]; D = [0, 0, 1]; const t = q; tR = hR; R = mix(plus(sR, [0.2, 0.15, -0.9], A), [f0, 0.03 * A, hR], ease(t)); L = mix(plus(sL, [0.2, -0.15, -0.9], A), [f0, -0.03 * A, hL], ease(t)); }
      else if (h.n === 'pull') { const y = K(q, [[0, 0], [0.32, 0.015 * T], [0.6, b0[2] * 0.85], [1, b0[2]]]), f = K(q, [[0, f0], [0.32, f0], [1, b0[0]]]), a = K(q, [[0, 0], [0.32, -0.1], [0.65, -0.06], [1, 0.1]]); D = unit([a, 0, 1]); b = [f, 0, y]; R = plus(b, D, hR); L = plus(b, D, hL); }
      else { const e = h.a == null ? 1 : h.a, D1 = unit(LEANT[vn] || LEANT.e), Lh = [M[0] + 0.56 * A, sL[1] * 0.4, M[2] - 0.4 * A], b1 = plus(Lh, D1, -hL), t = hL + 0.14 * A + (Math.min(0.72 * ln, hL + 0.98 * A) - hL - 0.14 * A) * q; D = e < 1 ? unit(slerp(unit(D0), D1, ease(e))) : D1; const Lb = e < 1 ? mix(plus(b0, unit(D0), hL), Lh, ease(e)) : Lh; b = plus(Lb, D, -hL); L = Lb; R = plus(b, D, mix(hR, t, ease(e))); if (h.up) R = plus(R, [0.05, 0.1, 0.12], A); }
      gR = gL = D; tR = hR; c = b;
    } else { // ---- a rock or a spike between the palms, a log across them: from the ground to over the head, and away
      const log = h.k === 'log', dv = [V.c + 0.001, -V.s - 0.35 * Math.abs(V.c), 0]; if (log) D = unit(dv); const over = h.n === 'over' ? 1 : h.n === 'up' ? clamp((q - 0.5) / 0.4, 0, 1) : h.n === 'hurl' ? clamp(1 - (q - 0.15) / 0.3, 0, 1) : 0; // (held between the palms; up there, on them)
      const g = Math.min(ln * mix(0.27, 0.42, over), 0.48 * A), pz = log ? Math.abs(D[1] * g) : Math.max(w * mix(0.86, 0.96, over), 0.26 * sw), fr = Math.min(0.13 * A, 0.06 * T) * over, py = log ? -hh * mix(0.4, 0.9, over) - 1.3 * fr : h.k === 'spire' ? -hh * mix(0.4, 0.95, over) - 0.4 * fr : -hh * mix(0.3, 0.74, over) - fr; // (fr: about half a fist)
      const rise = Math.sqrt(Math.max(0.1 * A * A, 0.94 * B.arm * B.arm - (pz - sw) ** 2)), oy = Math.min(Math.max(top + hh * 0.8, M[2] + 0.77 * B.arm - py), M[2] + rise - py), clear = oy - hh * 0.7 < top ? Math.min(0.3 * A, top - oy + hh * 0.7) : 0, ov = [M[0] + 0.02 * A - clear, 0, oy], wind = plus(ov, [-0.26, 0, -0.03], A), gd = [x0, 0, hh * 0.9];
      if (h.n === 'reach') { c = gd; } else if (h.n === 'up') { const kn = [M[0] + 0.3 * A + w * 0.6, 0, gd[2] + (M[2] - gd[2]) * 0.42], ch = [M[0] + 0.4 * A + w * 0.5, 0, M[2] + 0.02 * A]; c = K(q, [[0, gd], [0.33, kn], [0.63, ch], [1, ov]]); if (q > 0.63) c[0] += Math.sin(PI * (q - 0.63) / 0.37) * (0.12 * A + w * 0.2); }
      else if (h.n === 'over') c = mix(ov, wind, ease(q)); else c = K(q, [[0, wind], [0.3, [M[0] + 0.62 * A, 0, M[2] + 0.66 * A]], [0.6, [M[0] + 0.88 * A, 0, M[2] - 0.08 * A]], [1, [M[0] + 0.58 * A, 0, M[2] - 0.6 * A]]]);
      const sd = log && D[1] > 0 ? 1 : -1; if (log) { R = plus(plus(c, D, g * sd), [0, 0, py]); L = plus(plus(c, D, -g * sd), [0, 0, py]); gR = gL = D; } else { R = plus(c, [0, pz, py]); L = plus(c, [0, -pz, py]); any = true; }
      if (h.n === 'reach' && q < 1) { const e = ease(q); R = mix(plus(sR, [0.2, 0.15, -0.9], A), R, e); L = mix(plus(sL, [0.2, -0.15, -0.9], A), L, e); }
      if (h.n === 'hurl' && h.out) { const f = 1 - ease(h.out); R = way(sR, SIDE(1), R, f, A); L = way(sL, SIDE(-1), L, f, A); }
    }
    const elb = (s, g, pl) => (g ? plus(mix(s, g, 0.5), unit(pl), 0.28 * A) : null); // (about where the elbows are, to tell what passes in front of what)
    H.asked = { eR: elb(sR, R, poleOf(R || sR, sR, A, 1)), eL: elb(sL, L, poleOf(L || sL, sL, A, -1)), h, S, V: { c: V.c, s: V.s, n: vn }, tilt: B.tilt == null ? TILT : B.tilt, c, D, R, L, tR, two, any, M, ln, w, hh };
    if (h.n === 'rod') { const po = (g, s, sd) => { const t = clamp(Math.max(((g[2] - s[2]) / A + 0.25) / 0.4, (0.6 - len(plus(g, s, -1)) / A) / 0.25), 0, 1); return [-0.45 + 1.1 * t, sd * 0.3, -0.9]; }; return { R, L, pR: po(R, sR, 1), pL: po(L, sL, -1), gR, gL }; } // (as they go up past the shoulders, or close to them, the elbows come forward)
    return { R, L, pR: R && poleOf(R, sR, A, 1), pL: L && poleOf(L, sL, A, -1), gR, gL };
  };
  // ... and for a body that swings a trunk its own way (the Goreback, js/eight/brutes.js): it says what js/props.js held needs to know. R, L: its hands, eR, eL: its elbows, M: the middle of its chest, D: the way the trunk points, tR: how far up it the right hand is, two: both are on it
  H.ask = (p, B, o) => { const h = p.hold, S = B.S; H.asked = Object.assign({ h, S, V: { c: B.V.c, s: B.V.s, n: B.V.n }, tilt: B.tilt, c: o.R, any: false, ln: h.len / S, w: h.w / S, hh: h.h / S }, o); };
  H.K = K; H.IN = IN; H.LIN = LIN; H.OUT = OUT; H.slerp = slerp;
  // ... and one arm at a time: sd 1 the right, -1 the left, sh its shoulder, o { arm, mid: the middle of the chest (z), S, head, hr } -> { h: hand, e: elbow } or null
  H.one = (p, V, sd, sh, o) => { if (!p.hold || (p.hold.n !== 'rod' && !(p.hold.n === 'grab' && sd < 0))) return null; const m = [sh[0], 2 * (o.mid || 0) - sh[1], sh[2]], J = { shR: sd > 0 ? sh : m, shL: sd > 0 ? m : sh }; for (const k of ['R', 'L']) { J['el' + k] = J['sh' + k]; J['hd' + k] = J['sh' + k]; } H.rod(p, J, Object.assign({ S: 1, V }, o)); return sd > 0 ? { h: J.hdR, e: J.elR } : { h: J.hdL, e: J.elL }; };
  // for painters that hold nothing but this: the arms of a skeleton J { shR, elR, hdR, shL, elL, hdL: [f, z, y] } taken over by a fishing rod. B: { arm, H, S, V, head, hr }
  H.rod = (p, J, B) => { if (!p.hold || (p.hold.n !== 'rod' && p.hold.n !== 'grab')) return null; const d = (a, b) => len(plus(a, b, -1)), arm = B.arm || Math.max(d(J.shR, J.elR) + d(J.elR, J.hdR), d(J.shL, J.elL) + d(J.elL, J.hdL)); const q = H.hands(p, Object.assign({ R: J.shR, L: J.shL, arm, H: 1e9 }, B, { arm }));
    const el = (s, g, sd) => { const v = plus(g, s, -1), l = Math.max(0.01, len(v)), u = v.map((x) => x / l), n = Math.sqrt(Math.max(0, arm * arm / 4 - l * l / 4)), w = [-0.45, sd * 0.7, g[2] > s[2] + arm * 0.35 ? -0.15 : -0.8], t = w[0] * u[0] + w[1] * u[1] + w[2] * u[2], o = unit(plus(w, u, -t)); return plus(plus(s, v, 0.5), o, n); };
    if (q.R) { J.hdR = q.R; J.elR = el(J.shR, q.R, 1); } if (q.L) { J.hdL = q.L; J.elL = el(J.shL, q.L, -1); } return q; };
  // a direction (or an offset) of the body in the picture: [x, y, nearness], px (a hand that holds nothing: as the thing itself)
  H.see = (a, v) => { v = v || a.c || [0, 0, 0]; const S = a.S, V = a.V, d = v[0] * V.s + v[1] * V.c; return [(v[0] * V.c - v[1] * V.s) * S, (-v[2] + d * a.tilt) * S, d * S]; };

  // ---------- the moment a unit is in: what p.hold is made from ----------
  const step = (q, n) => Math.round(clamp(q, 0, 1) * n) / n, spec = (n, q, o, k, x, more) => { const h = Object.assign({ n, q, k, x: Math.round(x / 3) * 3, w: o.w, h: o.h, len: o.len }, more); h.id = n + Math.round(q * 100) + k + h.x + '.' + h.w + '.' + h.h + '.' + h.len + '.' + Math.round((h.a == null ? 1 : h.a) * 10) + (h.up ? 'u' : '') + (h.out ? 'o' + Math.round(h.out * 12) : '') + (h.in != null ? 'i' + Math.round(h.in * 12) : '') + (h.gen ? 'g' : '') + (h.op ? 'p' : '') + (h.th != null ? 't' + Math.round(h.th * 100) : '') + (h.set != null ? 's' + Math.round(h.set * 12) + '.' + h.lt : ''); return h; };
  // how big it is: half width, half height, length (px), in steps, so that a rock like the last one finds its pictures ready
  const sizeOf = (kind, im, trunk) => { const e = (v, n) => Math.max(n, Math.round(v / n) * n); return trunk ? { w: 3, h: 3, len: e(trunk.len || trunk.width, 4) } : kind === 'tree' ? { w: 3, h: 3, len: e(im.height, 6) } : kind === 'log' ? { w: 12, h: 4, len: e(im.width, 6) } : { w: e(im.width / 2 - 1, 2), h: e(im.height / 2 - 1, 2), len: 0 }; };
  // how far its blow has gone, 0 .. 1; the damage lands half way. (Every kind has a time of its own for that by now, js/battle.js blowOf, and one that hits all around has its own as well: while this still reckoned with the quarter of a second it used to be,
  // the trunk hung behind its head till long after the blow had landed, and then went through all of it in one jump: user, 31 Dec: "Ensure that when units use trees to fight, their animations are purposeful and smooth it")
  H.held = (L) => { const O = L.held, bat = L.kind === 'tree' && O.trunk && O.stripped; return { n: bat ? 'toss' : 'hurl', k: bat ? 'trunk' : L.kind, o: sizeOf(L.kind, O.img, bat ? O.trunk : null) }; };
  H.blowAt = (u) => { const o = u.aoe && u._ao; if (o) return clamp(o.t < o.hit ? 0.5 * o.t / Math.max(0.01, o.hit) : 0.5 + 0.5 * (o.t - o.hit) / Math.max(0.01, o.end - o.hit), 0, 1); const d = u.def.blow, b1 = u._lash ? 0.14 : u._blw || 0.15, b0 = u._lash ? 0.2 : u._blw && d ? u._blw * d[0] / d[1] : 0.1, w = u.swing - b1; return clamp(w > 1e-4 ? 0.5 * (1 - w / b0) : 0.5 - 0.5 * w / b1, 0, 1); };
  // the moments of it that are painted: few while it is drawn back and held, close together on its way down, where it goes fastest
  const MOM = [0.02, 0.08, 0.14, 0.2, 0.27, 0.34, 0.385, 0.415, 0.445, 0.475, 0.5, 0.535, 0.58, 0.7, 0.76, 0.81, 0.86, 0.91, 0.96], MOML = [0.06, 0.18, 0.3, 0.4, 0.45, 0.5, 0.58, 0.76, 0.88], momOf = (t) => { const L = G.LOW ? MOML : MOM; let i = L.length - 1; while (i > 0 && L[i] > t + 1e-3) i--; return L[i]; };
  H.AIM = 0.32; H.THROW = 0.26; H.SWIPE = 0.36;
  const SET = 0.36, TM = [0, 0.07, 0.14, 0.21, 0.28, 0.36, 0.46, 0.53, 0.56, 0.59, 0.62, 0.655, 0.69, 0.74, 0.82, 0.92], TML = [0, 0.14, 0.28, 0.46, 0.59, 0.62, 0.69, 0.82], tossPic = (q, o) => { const L = G.LOW ? TML : TM; let i = L.length - 1; while (i > 0 && L[i] > q + 1e-3) i--; return spec('toss', L[i], o, 'trunk', 0); }; // (SET: how long the trunk takes from the hands that stripped it to the shoulder; TM: the moments of a throw)
  const blowPic = (n, q, hw, o) => spec(n, q, o, 'trunk', 0, { a: q < 0.26 ? (hw > 0.84 ? 1 : step(hw, G.LOW ? 2 : 4)) : 0 }); // (a: how far it had drawn back for it already)
  // who holds what it has seized in a hand: bodies with hands (js/battle.js startGrab says who bites instead)
  H.grabs = (u) => !!(u.rch && !u.rch.go) || !!(u.grab && !u.grab.jaws && !u.grab.carry && !u.grab.eat && !u.grab.draw);
  // Whoever fights with both hands on one weapon keeps it in the right one meanwhile, low at its side (js/units/giants.js bones: ASIDE), and when it has let go of him its left hand
  // finds its way back to the haft: a grab's last picture, h.out 0 .. 1 of the way home. H.TWO: the sprites that do
  // someone in the left hand: what the right one holds hangs low at his side, its head behind him, clear of the other hand, of him in it and of the face (for the great ones, js/units/giants.js, a spec says aside: 1, wl: how far the weapon reaches from the fist, wr: how thick its head)
  H.ASIDE = { e: { hR: [-0.12, 0.34, -0.86], wd: [-0.95, 0.16, -0.16] }, se: { hR: [-0.04, 0.44, -0.82], wd: [-0.86, 0.36, -0.16] }, s: { hR: [0.04, 0.52, -0.78], wd: [-0.36, 0.9, -0.2] }, ne: { hR: [0.04, 0.44, -0.82], wd: [-0.93, 0.2, -0.16] }, n: { hR: [0.04, 0.52, -0.78], wd: [-0.3, 0.93, -0.2] } };
  // ... for painters with bones of their own: h, d: hand and weapon as they carry it, s: the shoulder, A: the arm's length -> { h, d }; back(h): the other weapon is on the back
  H.asideW = (h) => (!h || h.n !== 'grab' ? 0 : h.out ? 1 - ease(h.out) : ease(clamp(h.q / 0.3, 0, 1)) * (h.in != null ? ease(h.in) : 1)); H.back = (h) => !!h && h.n === 'grab' && (h.out ? h.out < 0.7 : h.q > 0.05);
  H.aside = (p, n, s, h, d, A) => { const w = H.asideW(p.hold), g = H.ASIDE[n]; if (!w || !g) return { h, d }; const m = [0.2, 0.96, -0.12], u = unit(d); return { h: plus(s, slerp(plus(h, s, -1).map((v) => v / A), g.hR, w), A), d: unit(n === 's' || n === 'n' ? slerp(u, g.wd, w) : w < 0.5 ? slerp(u, m, w * 2) : slerp(m, g.wd, w * 2 - 1)) }; };
  // is that hand (sd 1 the right, -1 the left) shut round somebody? (spread till it has him, and again once it has let go)
  // how he trails after the hand that throws him (rad, + his head ahead): his legs swing on as he is taken back, he hangs a moment, and is torn round after the arm
  H.trail = (g) => { const a = g.t / g.W, b = (g.t - g.W) / g.K; return b > 0 ? -0.2 + 1.5 * Math.min(1, b * 1.1) : a < 0.45 ? 0.12 - 0.75 * Math.sin(a / 0.45 * PI / 2) : -0.63 + 0.43 * (a - 0.45) / 0.55; };
  H.shut = (h, sd) => !!h && !h.op && !h.out && (h.n === 'tear' ? !(h.in < 0.6 && sd > 0) : h.n === 'grab' && sd < 0);
  // a throw, moment by moment: g.W: how long he winds up, g.K: how long the arm takes from there till he lets go (js/battle.js grabTick), t: seconds into it; and FOL seconds more of it once he has let go. Eight pictures (light graphics: five)
  const FOL = 0.22, thAt = (t, W, K1) => { const L = G.LOW; return t < W * 0.2 ? (L ? 0.24 : 0.12) : t < W * 0.42 ? 0.24 : t < W ? 0.36 : t < W + K1 * 0.38 ? 0.5 : t < W + K1 * 0.75 && !L ? 0.57 : 0.63; }, thOff = (t) => (t < 0.035 ? 0.63 : t < 0.125 || G.LOW ? 0.75 : 0.88);
  const TH = (th, more) => spec('grab', 0.5, { w: 3, h: 3, len: 0 }, 'prey', 0, Object.assign({ a: 0.5, th }, more)); // (q: 0.5: for whoever asks how far the other hand's weapon is out of the way)
  H.throwAhead = (u, w) => { if (!G.Eight || !G.Eight.ahead || typeof document === 'undefined' || u._e8n == null) return; const src = u.spr.walk && u.spr.walk[0] && u.spr.walk[0]._src, L = src && G.Eight.lives(src.key), S = (hold) => { const p = { unarmed: false, hold, idle: 1 }; if (L) { p.in = L.idle; p.ii = 0; } return p; }; // (asked for as soon as it is known that he will be thrown, and which way: w, 0 .. 7)
    G.Eight.ahead(w == null || u._e8n === G.Eight.WAYS[w][0] ? u : Object.assign(Object.create(u), { _e8n: G.Eight.WAYS[w][0] }), (G.LOW ? [0.24, 0.36, 0.5] : [0.12, 0.24, 0.36, 0.5, 0.57]).map((t) => S(TH(t))).concat((G.LOW ? [0.63, 0.75] : [0.63, 0.75, 0.88]).map((t) => S(TH(t, { op: 1 }))))); };
  // The pictures of it are asked for ahead (js/eight.js ahead): those of tearing something up while it is still on its way there; those of getting a trunk on the shoulder, of walking with it and of the blow while it is being stripped, or of the throw; the blow again from every side it
  // turns to with it. (They never were, and hung on where it was in its breathing as well: six in ten of them came too late to be seen. H.soon: from js/props.js held, so only where somebody looks)
  H.soon = (u) => { const E = G.Eight, L = u.lift, C = u.club, n = u._e8n, src = u.spr.walk && u.spr.walk[0] && u.spr.walk[0]._src; if (!E || !E.ahead || !src || n == null || typeof document === 'undefined') return; const V = E.lives(src.key), low = G.LOW, S = (hold) => { const p = { unarmed: true, hold, idle: 1 }; if (V) { p.in = V.idle; p.ii = 0; } return p; }, W = L || C; if (!W) return; const ah = W.ah || (W.ah = {});
    const late = (P) => { if (E.want) E.want(P.map((p) => [src.key, src.tier, n, p]), false); }, from = (w, P) => E.ahead(w === n ? u : Object.assign(Object.create(u), { _e8n: w }), P.map(S)), home = (n9, o, k) => (low ? [0.4, 0.8] : [0.2, 0.4, 0.6, 0.8, 1]).map((i) => spec(n9, 1, o, k, 0, { out: i }));
    const club = (o) => { const M = low ? MOML : MOM, A = low ? 3 : 6, P = [], N = G.Gait ? G.Gait.N8(u.spr) : 8, h0 = spec('carry', 0, o, 'trunk', 0); for (let w = 0; w < N; w += low ? 2 : 1) P.push({ unarmed: true, hold: h0, walk: w * 4 / N }); for (let i = 1; i <= A; i++) P.push(S(spec('carry', i / A, o, 'trunk', 0))); const nw = P.length; for (const q of M) P.push(S(blowPic('swing', q, 1, o))); for (const q of M) if (q < 0.26) P.push(S(blowPic('swing', q, 0, o)));
      const Q = M.flatMap((q) => (q < 0.26 ? [1, 0] : [0]).map((a) => S(blowPic('sweep', q, a, o)))), ps = G.AOE && G.AOE.pass[u.def.passive]; if (ps && ps[0] === 'sweep') P.splice(nw, 0, ...Q.splice(0)); else if (u.spr.atkV && u.spr.atkV.sweep) P.push(...Q.splice(0)); /* (whoever sweeps as a rule has these at once: the black orc) */ if (V) for (let i = 0; i < V.idle; i += low ? 3 : 1) { const p = S(h0); p.ii = i; Q.push(p); } late(Q); return P; };
    if (L) { const B = u._mo && u._mo.B, ph = L.phase, k = L.kind; if (ph === 'go') { if (ah.g || !B || !B.T.imgOf || !L.o) return; ah.g = 1; const im = B.T.imgOf(L.o); if (!im || !im.width) return; const off = u.rad * 0.55 + 3, P = allOf('lift', 1, [], k, im, null, off + 4); if (k === 'tree') allOf('strip', H.SWIPE * 3, P, k, im); else { allOf('aim', H.AIM, P, k, im); allOf('throw', H.THROW, P, k, im); P.push(...home('hurl', sizeOf(k, im), k)); } from('e', P); return; } // (it always lifts from the side)
      const O = L.held; if (!O) return; if (ph === 'lift' && !ah.l) { ah.l = 1; from(n, allOf('lift', 1, [], k, O.img, null, L.dx0 || 8)); }
      else if (ph === 'strip' && !ah.s) { ah.s = 1; const t = P1.trunkImg(O.sp, L.mass, O.burnt, O.img), o = sizeOf(k, O.img, t); if (L.goal === 'club') { ah['c' + n + o.len] = 1; E.ahead(u, (low ? [1, 3, 5] : [1, 2, 3, 4, 5]).map((i) => S(spec('carry', 0, o, 'trunk', 0, { set: i / 6, lt: sizeOf(k, O.img).len }))).concat(club(o))); } else from(n, allOf('throw', H.THROW, allOf('aim', H.AIM, [], k, O.img, t), k, O.img, t).concat(home('toss', o, 'trunk'))); }
      else if ((ph === 'aim' || ph === 'throw') && O.trunk && O.stripped && !ah['t' + n]) { ah['t' + n] = 1; const T = O.trunk, o = sizeOf(k, O.img, T); from(n, allOf('throw', H.THROW, allOf('aim', H.AIM, [], k, O.img, T), k, O.img, T).concat(home('toss', o, 'trunk'))); } return; }
    const o = sizeOf('tree', C.img, C.img); if (!ah['c' + n + o.len]) { ah['c' + n + o.len] = 1; E.ahead(u, club(o)); } }; let P1 = null; H.props = (P) => { P1 = P; };
  H.TWO = {}; const OUT_T = 0.3, clock = (u) => (u._mo && u._mo.B ? u._mo.B.time : null);
  // when a trunk or a rock has left its hands (H.let: how it was held), or its club has just gone to pieces in the middle of a blow (H.snapped), what was begun is finished with empty hands: else its own weapon was there in the fist from one picture to the next, in the middle of a blow of its own
  const HOME = 0.28; H.let = (u, B, q) => { u._letT = B.time; u._letQ = q; }; H.snapped = (u, img) => { u._snp = { o: sizeOf('tree', img, img), v: u.atkVar === 'sweep' ? 'sweep' : 'swing' }; };
  const busy = (u) => !u.alive || u.grab || u.rch || u.lift || u.club || u.throwA || u.channel || u.stun > 0 || (u.status && u.status.frozen > 0);
  H.loose = (u) => { if (u._snp) { if (u.swing > 0 && !busy(u)) return 0.03; u._snp = null; } if (u._letT != null) { const t = (clock(u) - u._letT) / HOME; if (t >= 0 && t < 1 && !(u.swing > 0.14) && !busy(u)) return 0.02; u._letT = null; } if (u._gOff == null) return 0; const now = clock(u); if (now == null || u.grab) return 0; const fo = u._gQ === 9 ? FOL : 0, t = (now - u._gOff - fo) / OUT_T; if (t < 0 && fo && now >= u._gOff && u.alive && !(u.stun > 0) && !u.throwA && !u.lift && !(u.swing > 0.14)) return 0.01; /* (he has thrown him: his arm goes on) */ if (t < 0 || t >= 1 || !u.alive || u.lift || u.club || u.throwA || u.swing > 0.14 || u.stun > 0 || (u.status && u.status.frozen > 0)) { u._gOff = null; return 0; } return Math.max(0.25, Math.ceil(t * 4) / 4); };
  // all of them, for the painter to have ready (js/eight.js kindOf)
  H.poses = (key) => { const L = G.Eight.lives(key); return [0.05, 0.1, 0.15, 0.2, 0.3, 0, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].flatMap((q) => (q === 0.3 ? [0.5, 0, 1] : [0.5]).map((a) => { const p = { unarmed: false, hold: spec('grab', q, { w: 3, h: 3, len: 0 }, 'prey', 0, { a }), idle: 1 }; if (L) { p.in = L.idle; p.ii = 0; } return p; }).concat(q === 0.1 ? [[0, 0.25], [0.1, 0.25], [0, 0.5], [0.1, 0.5], [0.2, 0.5], [0.1, 0.75], [0.2, 0.75], [0.3, 0.75], [0.4, 0.75]].map(([q2, i]) => { const p = { unarmed: false, hold: spec('grab', q2, { w: 3, h: 3, len: 0 }, 'prey', 0, { a: 0.5, in: i, op: 1 }), idle: 1 }; if (L) { p.in = L.idle; p.ii = 0; } return p; }) : [])); };
  // the pictures of a grab, asked for as it begins (js/eight.js ahead)
  H.ahead = (u) => { if (!G.Eight || !G.Eight.ahead || !(H.grabs(u) || u.rch) || typeof document === 'undefined' || u.alt > 6) return; if (u.rch && u.rch.plain) return; const Z = u.rch, g = u.grab, src = u.spr.walk && u.spr.walk[0] && u.spr.walk[0]._src, L = src && G.Eight.lives(src.key), o = { w: 3, h: 3, len: 0 }, S = (n, q, more) => { const p = { unarmed: false, hold: spec(n, q, o, 'prey', 0, Object.assign({ a: 0.5 }, more)), idle: 1 }; if (L) { p.in = L.idle; p.ii = 0; } return p; }, G1 = (q, more) => S('grab', q, more);
    const P = [], later = []; if (Z) for (const k of [0.2, 0.6, 1, 0.4, 0.8]) { const [q, i] = goes(Z.q1, k); P.push(G1(q, i < 1 ? { in: i, op: 1 } : { op: 1 })); } // (the arm on its way to him first)
    if (Z && u._mo) { u._way = Z.w; const V = G.Eight.WAYS[Z.w]; if (V[0] !== u._e8n && u._e8n != null) { u = Object.assign(Object.create(u), { _e8n: V[0] }); } }
    P.push(...[0.1, 0.2, 0.3, 0.05, 0.15, 0.25].map((q) => G1(q))); if (g && g.tear) { const V = (g.w != null ? g.w >= 5 : u._e8n && u._e8n[0] === 'n') ? 'n' : 's', T1 = (n, L) => { const D = u._e8n || 'e'; if (n === D) P.push(...L); else later.push([n, L]); }, six = (l) => l.map((i) => S('tear', 0, { in: i / 6 })), qs = [0, 0.16, 0.265, 0.37, 0.475, 0.58, 0.685, 0.79, 0.895, 1, 0.064, 0.128, 0.032, 0.096]; // (he is to be torn apart; he turns to it, js/battle.js tearTurn)
      T1(u._e8n || 'e', six([1, 2])); T1(V === 'n' ? 'ne' : 'se', six([2, 3])); T1(V, six([3, 4, 5, 2]).concat(qs.map((q) => S('tear', q)), [1, 2, 3, 4, 5, 6].map((e) => S('tear', 1, { out: e / 6 })))); }
    else P.push(...[[0.3, 0], [0.3, 1], [0.4], [0.5], [0.6], [0.7], [0.8], [0.9], [1]].map(([q, a]) => G1(q, a == null ? null : { a })), ...[0.25, 0.5, 0.75, 1].map((e) => G1(1, H.TWO[u.def.sprite] ? { out: e, op: 1 } : { out: e, gen: 1, op: 1 }))); for (const [n, L] of later.reverse()) G.Eight.ahead(Object.assign(Object.create(u), { _e8n: n }), L); G.Eight.ahead(u, P); };
  // (a grab goes through its arc in twentieths while it takes him up, then in tenths)
  // (the arm going out to him: s of the way 0 .. 1, to q1 -> [how far through the arc, how far out of whatever it was doing])
  const KNUCKLES = { fourarm: 1 };
  const goes = (q1, s) => { const i = s < 0.3 ? 0.25 : s < 0.5 ? 0.5 : s < 0.7 ? 0.75 : 1; return [i < 1 ? Math.round(q1 * s * 10) / 10 : Math.round(q1 * s * 20) / 20, i]; };
  const tenth = (q) => (q < 0.3 ? Math.round(Math.max(0, q) * 20) / 20 : Math.round(Math.min(1, q) * 10) / 10);
  // (how far it has got with tearing somebody apart, t seconds in: the wings strain, more and more; then they go, and the arms fly wide and swing out)
  const torn = (t) => { const K = G.TEAR; return t < K.rip ? 0.16 * step((t / K.rip) * (0.35 + 0.65 * t / K.rip), 5) : 0.16 + 0.84 * step((t - K.rip) / K.pull, 8); };
  // lifting something, stripping it, throwing it: phase by phase (js/props.js run), t: how far the phase has got (lift: 0 .. 1, else seconds), k: what it is, im, trunk: its pictures, x: how far off it stood
  const LIFTS = { lift: (k, im, trunk, t, x) => { t = clamp(t, 0, 1); const o = sizeOf(k, im); return t < 0.3 ? spec('reach', step(t / 0.28, 4), o, k, x) : spec(k === 'tree' ? 'pull' : 'up', step((t - 0.3) / 0.7, 9), o, k, x); },
    strip: (k, im, trunk, t) => { const s = t / H.SWIPE, r = s % 1, up = r < 0.38; return spec('strip', step(up ? 1 - ease(r / 0.38) : (r - 0.38) / 0.62, 6), sizeOf(k, im), k, 0, { a: step(t / 0.24, 4), up: up && s > 0.38 ? 1 : 0 }); },
    aim: (k, im, trunk, t) => { t /= H.AIM; return trunk ? tossPic(0.62 * Math.min(0.99, t), sizeOf(k, im, trunk)) : t < 0.62 ? spec('over', step(t / 0.6, 4), sizeOf(k, im), k, 0) : spec('hurl', step((t - 0.62) / 0.38, 3) * 0.3, sizeOf(k, im), k, 0); },
    throw: (k, im, trunk, t) => { t /= H.THROW; return trunk ? tossPic(0.62 + 0.38 * t, sizeOf(k, im, trunk)) : spec('hurl', 0.3 + step(t, 6) * 0.7, sizeOf(k, im), k, 0); } };
  const allOf = (ph, T, P, k, im, trunk, x) => { const ids = new Set(P.map((h) => h.id)); for (let t = 0; t <= T; t += T / 90) { const h = LIFTS[ph](k, im, trunk, t, x); if (!ids.has(h.id)) { ids.add(h.id); P.push(h); } } return P; };
  H.spec = (u) => {
    if (u.rch && !u.rch.go) { const Z = u.rch, k = clamp(Z.t / Z.dur, 0, 1), e = Math.max(KNUCKLES[u.def.sprite] && Z.gt ? 0.7 : 0, k * k * (3 - 2 * k)) /* (come up on its knuckles, it doesn't stand up first) */, [q, i] = goes(Z.q1, k >= 1 ? 1 : Math.max(0.2, step(e, 5))); u._gOff = clock(u); u._gQ = q; return spec('grab', q, { w: 3, h: 3, len: 0 }, 'prey', 0, i < 1 ? { a: 0.5, in: i, op: 1 } : { a: 0.5, op: 1 }); } // (in: out of whatever it was doing, the arm goes out to him)
    if (H.grabs(u) && u.grab.ph === 'tear') { const t = u.grab.t, K = G.TEAR, out = t > K.let ? step((t - K.let) / (K.end - K.let + 0.02), 6) : 0; u._gOff = null; return spec('tear', torn(t), { w: 3, h: 3, len: 0 }, 'prey', 0, out ? { a: 0.5, out } : { a: 0.5 }); }
    if (H.grabs(u) && u.grab.tear && u.grab.ph === 'hold' && u.grab.open) { const i = Math.max(1 / 6, step(u.grab.t / u.grab.hold, 6)); return spec('tear', 0, { w: 3, h: 3, len: 0 }, 'prey', 0, i < 1 ? { a: 0.5, in: i } : { a: 0.5 }); } // (he is drawn in between both hands)
    if (H.grabs(u) && u.grab.ph === 'throw' && u.grab.W) { u._gOff = clock(u); u._gQ = 9; const th = thAt(u.grab.t, u.grab.W, u.grab.K); return TH(th, th > 0.6 ? { op: 1 } : null); }
    if (H.grabs(u)) { const g = u.grab, o = { w: 3, h: 3, len: 0 }, q = g.w != null && g.ph === 'lift' ? (g.t < G.REACHING.tug[g.air ? 0 : 1] ? g.q0 : tenth(g.q)) : g.w != null && g.ph === 'raise' ? tenth(0.3 + 0.4 * g.t / 0.16) : g.ph === 'lift' && g.air ? (g.t < G.PLUCK.up0 ? (g.t < G.PLUCK.up0 * 0.34 ? 0.1 : g.t < G.PLUCK.up0 * 0.67 ? 0.2 : 0.3 + 0.4 * step((g.top || 0) * 0.6, 3)) : 0.3 + 0.4 * step((g.top || 0) * (1 - (g.t - G.PLUCK.up0) / G.PLUCK.down), 3)) : g.ph === 'lift' ? 0.3 * step((g.t - 0.12) / 0.14, 3) : g.ph === 'hold' ? 0.3 : g.ph === 'raise' ? 0.3 + 0.4 * step(g.t / 0.16, 3) : g.ph === 'slam' ? 0.7 + 0.3 * step(g.t / 0.09, 3) : 0.3 + 0.3 * step(g.t / 0.1, 3); u._gOff = clock(u); u._gQ = q; return spec('grab', q, o, 'prey', 0, { a: g.ph === 'hold' ? step(0.5 + 0.5 * Math.sin(g.t * 26), 2) : 0.5 }); }
    const lt = H.loose(u); if (lt === 0.03) { const N = u._snp, t = H.blowAt(u); return t < 0.7 ? blowPic(N.v, momOf(t), 0, N.o) : spec(N.v, 0.7, N.o, 'trunk', 0, { a: 0, out: Math.max(0.25, step((t - 0.7) / 0.3, 4)) }); } if (lt === 0.02) { const Q = u._letQ; const e = (clock(u) - u._letT) / HOME; return spec(Q.n, 1, Q.o, Q.k, 0, { out: G.LOW ? (e < 0.5 ? 0.4 : 0.8) : Math.max(0.2, step(e, 5)) }); } if (lt === 0.01) return TH(thOff(clock(u) - u._gOff), { op: 1 }); if (lt) return spec('grab', u._gQ > 0.65 ? 1 : u._gQ > 0.45 ? 0.6 : 0.3, { w: 3, h: 3, len: 0 }, 'prey', 0, H.TWO[u.def.sprite] ? { a: 0.5, out: lt, op: 1 } : { a: 0.5, out: lt, gen: 1, op: 1 });
    const L = u.lift;
    if (L && L.held && L.phase !== 'go') { const O = L.held, k = L.kind, tr = k === 'tree', im = O.img, x = L.dx0 || 8;
      const f = LIFTS[L.phase]; if (f) return f(k, im, O.stripped && O.trunk, L.phase === 'lift' ? L.t / (L.dur || 0.45) : L.t, x); }
    if (u.club && u.grab) return null; // (it has someone in its hands)
    if (u.club) { const C = u.club, o = sizeOf('tree', C.img, C.img), m = u._mo; if (C.sw != null) { if (u.swing > C.sw + 1e-6 || !(u.swing > 0)) C.sw = null; else C.sw = u.swing; } // (sw: its hands were still busy stripping it: that is no blow)
      if (u.swing > 0 && C.sw == null) { if (u.aoe === 'spin' && u._ao) { const t = H.blowAt(u); return blowPic('sweep', t < 0.3 ? 0.34 : t < 0.86 ? 0.5 : 0.81, 0, o); } /* (held out, while its feet turn) */ return blowPic(u.atkVar === 'sweep' ? 'sweep' : 'swing', momOf(H.blowAt(u)), m ? m.wAt || 0 : 0, o); }
      const hw = m ? m.ant || 0 : 0, st = C.t0 != null && m && m.B ? (m.B.time - C.t0) / SET : 1; if (st < 1 && st >= 0 && hw < 0.1) return spec('carry', 0, o, 'trunk', 0, { set: G.LOW ? (st < 0.4 ? 1 : st < 0.75 ? 3 : 5) / 6 : Math.max(1, Math.floor(st * 6)) / 6, lt: C.lt || o.len }); return spec('carry', step(hw, G.LOW ? 3 : 6), o, 'trunk', 0); }
    const A = u.throwA; if (A && A.style === 'scoop' && (u.heavy || u.big) && !(A.done && (u.swing > 0 || u.moving))) { const im = H.lump(u), o = sizeOf('rock', im), x = (u.rad || 8) * 0.55 + 5; // (a big body with nothing at hand tears a lump out of the ground)
      if (A.t < A.T1) { const t = A.t / A.T1; return t < 0.28 ? spec('reach', step(t / 0.26, 4), o, 'rock', x) : t < 0.72 ? spec('up', step((t - 0.28) / 0.44, 9), o, 'rock', x) : t < 0.86 ? spec('over', step((t - 0.72) / 0.14, 3), o, 'rock', 0) : spec('hurl', step((t - 0.86) / 0.14, 3) * 0.3, o, 'rock', 0); }
      const t = (A.t - A.T1) / Math.max(0.05, A.T2); return t < 1 ? spec('hurl', 0.3 + step(t, 6) * 0.7, o, 'rock', 0) : null; }
    return null;
  };
})();
(() => {
  const P = G.Props = {
    CLUB_MUL: 1.5,      // tree-club melee damage multiplier
    CLUB_HITS: 12,      // blows before a club splinters (bigger trunks last a little longer)
    SEEK_R: 110,        // how far a giant walks for something to throw
    SEEK_FLY: 150,      // ... when it's a flyer it can't otherwise touch (worth a longer walk)
    FAR: true,          // also when the enemy is still a way off: it softens them up on the way in (THROW-AI)
    FAR_GAP: 70,        // 'a way off': this much beyond its reach
    FAR_DETOUR: 45,     // ... and only for something more or less on the way (extra walking, px)
    CLUB_R: 60,         // ... or for a tree to make a club of (only one close by: a long detour costs more than the club gives)
    THROW_MAX: 250,     // farthest throw
    RANGED: true,       // also at a shooter it has been chasing a while (only with something to hand on the way)
    off: false,
    stats: { picks: 0, throws: 0, hits: 0, clubs: 0, clubHits: 0, breaks: 0, runs: { fly: 0, shooter: 0, far: 0 } },
  };
  G.Hold.props(P);
  // who lifts: big brutes with hands (a unit file can opt in with liftProps: true, and clubs: true for the tree club)
  const LIFT = { hill_giant: 1, forest_troll: 1, cyclops: 1, frost_giant: 1, fire_giant: 1, storm_giant: 1, stone_golem: 1, ice_golem: 1, lava_golem: 1,
    steel_construct: 1, earth_elemental: 1, colossus: 1, giant_ape: 1, goblin_mech: 1, goblin_stomper: 1,
    ogre: 1, black_orc: 1, minotaur: 1, skeleton_minotaur: 1, ent: 1 }; // (big bodies with hands; the heavy ones only manage rocks)
  // who fights with a tree: the bare-fisted ones (a lava golem would only set it alight; machines keep their own fists)
  const CLUB = { cyclops: 1, giant_ape: 1, colossus: 1, stone_golem: 1, ice_golem: 1, steel_construct: 1, earth_elemental: 1 };
  const NOTREE = { goblin_mech: 1, goblin_stomper: 1, hermit_dragon: 1, undefeated: 1 }; // (the old champion never lays his two axes by for a tree) machines grab rocks and logs, they don't strip trees (and the old dragon has a tree of his own)
  P.canLift = (u) => !P.off && !!(LIFT[u.def.id] || u.def.liftProps) && !u.def.fly && !u.def.holeFight;
  // (and big weapon-wielders too: the user asked for it. They lay their own weapon by while they swing the trunk; js/fx.js
  // draws them empty-handed under it, and when it snaps they have their own again)
  P.canClub = (u) => P.canLift(u) && !NOTREE[u.def.id] && (!!(CLUB[u.def.id] || u.def.clubs) || u.def.weapon === 'fists' || !!(G.weaponClass && G.weaponClass(u.def.weapon)));
  P.dmgMul = (u) => (u.club ? P.CLUB_MUL : 1);

  const LIFT_T = { rock: 0.42, log: 0.5, spire: 0.45, tree: 0.62 }, SWIPE = G.Hold.SWIPE, STRIPS = 3, AIM_T = G.Hold.AIM, THROW_T = G.Hold.THROW;
  const PI2 = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;

  // ---------- what a tree is made of ----------
  const BARK = { oak: '#6a4628', maple: '#6a4628', frozentree: '#5a6a78', birch: '#e8e4d8', frostbirch: '#e4e6e8', fir: '#4e3220', snowfir: '#4a3424', willow: '#5a4028',
    charred: '#2a1e18', embertree: '#241818', shroomA: '#e8dcc4', shroomC: '#e8dcc4', shroomB: '#c8d8e8', thorn: '#5a2418', weeper: '#3a2e42', bonetree: '#c8b898' };
  const LEAF = { oak: ['#2e6a24', '#3f8a2e', '#6ab84a'], maple: ['#a8441a', '#d0651e', '#f4a040'], frozentree: ['#6a9ab8', '#9cc8e2', '#eef8ff'], birch: ['#6a8a24', '#8aac34', '#c4dc6a'],
    frostbirch: ['#ffffff', '#bfe8ff', '#d8d4cc'], fir: ['#22543a', '#2f6e4a', '#5aa070'], snowfir: ['#24504a', '#33665c', '#f0f6fa'], willow: ['#3f7a28', '#5a9a34', '#9ad064'],
    charred: ['#3a2a22', '#5a4a42', '#c0461a'], embertree: ['#ff8a2a', '#ff6a1a', '#3a2a22'], shroomA: ['#b8302a', '#e04a3a', '#fff4e8'], shroomC: ['#6a3aa8', '#9060d0', '#d8c0ff'],
    shroomB: ['#2a4ab0', '#4a7ae0', '#bfe8ff'], thorn: ['#6a2418', '#4a1612', '#2a0e0a'], weeper: ['#4a3e52', '#3a2e42', '#7affb0'], bonetree: ['#e8dcc0', '#c8b898', '#9a8a6c'] };
  const IMG = new G.TwoGen(500);
  // when the raised arm gives way to the blow, for a body that has only its old attack frames to swing a trunk with (js/fx.js unitFrame)
  P.upT = (u) => (u.club && u.atkVar === 'sweep' ? 9 : u.club && !u._lash ? 0.16 : u._lash ? 0.23 : 0.13);

  // ---------- choosing ----------
  const alive = (v) => v && v.alive && !v.gone && !(v.invis > 0);
  const claimed = (o, u) => o.claim && o.claim !== u && o.claim.alive && o.claim.lift && o.claim.lift.o === o;
  const engaged = (api, u) => api.enemies(u).some((v) => !api.flying(v) && !(v.def.ranged && !v.meleeMode) && api.dist(u, v) < u.rad + v.rad + Math.max(v.range || 0, 14) + 6);
  const bounds = (T) => ({ x0: (T.campX || 0) + 10, x1: T.wallX ? T.wallX - 8 : T.W - 8, y0: T.Y0 != null ? T.Y0 + 2 : 28, y1: T.Y1 != null ? T.Y1 - 2 : T.H - 8 });
  // (where this very body can go: a tall one stops well short of the top edge. It used to walk to a rock up there, stand under it with nothing to be done, give up after four seconds and go for the same rock again: user, 26 Dec)
  const boundsOf = (api, u) => { const b = bounds(api.T), k = api.bounds ? api.bounds(u) : null; return k ? { x0: Math.max(b.x0, k[0]), x1: Math.min(b.x1, k[2]), y0: Math.max(b.y0, k[1]), y1: Math.min(b.y1, k[3]) } : b; };
  const ARM = 9; // how far above or below its feet a thing may lie and still be picked up
  // something it can't otherwise reach: a flyer out of reach, or a shooter it has chased for a while without closing in
  const wantsThrow = (api, u, v, far) => alive(v) && api.dist(u, v) < P.THROW_MAX && ((api.flying(v) && !api.reachUp(u, v)) || (!api.flying(v) && v.def.ranged && !v.meleeMode)
    || (far && !api.flying(v) && api.dist(u, v) > u.range + u.rad + v.rad + 24 && !engaged(api, u))); // (far: still out of reach, and nobody on top of it)
  const throwTarget = (api, u, t, d, reach) => {
    if (!alive(t) || d > P.THROW_MAX) return null;
    if (api.flying(t) && !api.reachUp(u, t)) return t;
    if (P.RANGED && !api.flying(t) && t.def.ranged && !t.meleeMode && d > reach + 36 && (u._chS || 0) > 3.5) return t; // a shooter it just can't catch
    if (P.FAR && !api.flying(t) && d > reach + P.FAR_GAP && !engaged(api, u)) { // the enemy is still a way off: worth a boulder into them on the way in if they're bunched up
      let n = 0; for (const v of api.B.units) if (alive(v) && v.team === t.team && !api.flying(v) && api.dist(v, t) < 44) n++;
      if (n >= 2 || t.def.ranged) { u._farT = true; return t; } }
    return null;
  };
  const choose = (api, u, tgt, goal, far) => {
    const T = api.T, Bd = boundsOf(api, u); let best = null, bs = -1e9, D = tgt ? api.dist(u, tgt) : 0;
    for (const c of T.pickables(u.x, u.y, goal === 'club' ? P.CLUB_R : tgt && api.flying(tgt) ? P.SEEK_FLY : P.SEEK_R, u.rad)) {
      if (claimed(c.o, u) || c.y < Bd.y0 - ARM || c.y > Bd.y1 + ARM || (u._noP && u._noP.has(c.o)) || (goal === 'club' && (c.kind !== 'tree' || c.mass < 6)) || (c.kind === 'tree' && NOTREE[u.def.id])) continue;
      const off = u.rad * 0.55 + 3; if (c.x - off < Bd.x0 && c.x + off > Bd.x1) continue;
      const dd = Math.hypot(c.x - u.x, c.y - u.y); let s = -dd;
      if (goal === 'throw') { const dv = Math.hypot(c.x - tgt.x, c.y - tgt.y); if (dv > P.THROW_MAX - 20) continue;
        if (!api.flying(tgt) && (far ? dd > 90 || dd + dv - D > P.FAR_DETOUR || dv < 30 : dd > 40 || dv > D - 10)) continue; // chasing a shooter: only something right there, on the way (far: roughly on the way in, and not so close to them it's a melee anyway)
        s += c.mass * 4 - (c.kind === 'tree' ? 26 : 0) - Math.max(0, dv - api.dist(u, tgt)) * 0.6; } // heavier hits harder; a tree wants stripping first; don't wander off from the target
      else s += c.mass * 2;
      if (s > bs) { bs = s; best = c; } }
    return best;
  };
  const begin = (api, u, c, goal, tgt, far) => { c.o.claim = u; u.lift = { o: c.o, kind: c.kind, mass: c.mass, goal, tgt, far: !!far, phase: 'go', t: 0, last: api.B.time, side: Math.sign(c.x - u.x) || u.face || 1, held: null };
    if (goal === 'throw') P.stats.runs[far ? 'far' : api.flying(tgt) ? 'fly' : 'shooter']++; };
  const noLook = (u, L) => { if (L && L.look && u._look === L.look) u._look = null; };
  const done = (api, u, cd) => { const L = u.lift; noLook(u, L); if (L && L.o && L.o.claim === u) L.o.claim = null; u.lift = null; u.propCd = cd; };

  // a big brute that could lift something near enough to throw at t: it waits for that (it hits harder than its own weapon)
  P.prefer = (api, u, t) => {
    if (P.off || !api.T || !api.T.pickables || !P.canLift(u) || u.club || u.alt >= 6 || u.z > 1 || u.held || (u._propT && api.B.time - u._propT < 6)) return false; // (just thrown one: its own weapon meanwhile)
    if (!u.lift && u.propCd > 0.3) return false; // a run for a rock was just called off (stunned, slowed, lost the line): don't stand idle through the cooldown, throw what it has
    if (u._prefT > api.B.time) return u._prefV; u._prefT = api.B.time + 0.5;
    return (u._prefV = !!choose(api, u, t, 'throw', false));
  };
  // ---------- the step ----------
  P.tick = (api, u, t, d, reach, dt) => {
    if (P.off || !api.T || !api.T.pickables) return false;
    hook(api);
    const B = api.B, L = u.lift;
    if (L) { if (B.time - L.last > 0.3) { drop(api, u); return false; } L.last = B.time; return run(api, u, t, d, reach, dt, L); } // interrupted (stunned, grabbed, casting): it lets go
    if (!P.canLift(u) || u.alt >= 6 || u.z > 1 || u.pend || u.channel || u.held || (api.rngd && api.rngd(u))) return false;
    if (u.propCd == null) u.propCd = 0.8 + api.R() * 1.6;
    u.propCd -= dt;
    if (u._chT !== t) { u._chT = t; u._chS = 0; } if (d > reach + 8) u._chS = (u._chS || 0) + dt; else u._chS = 0; // how long it has been chasing this target
    if (u.propCd > 0 || (u._pScan = (u._pScan || 0) - dt) > 0) return false;
    u._pScan = 0.35;
    u._farT = false; const want = throwTarget(api, u, t, d, reach), far = u._farT;
    if (want) {
      if (u.club && !far) { flingClub(api, u, want); return true; } // the club itself goes (but not just to open a fight it's walking into anyway)
      const c = choose(api, u, want, 'throw', far); if (c) { begin(api, u, c, 'throw', want, far); return true; }
    } else if (!u.club && P.canClub(u) && !(u.clubCd > B.time) && d > reach + 14 && api.R() < 0.45 && !engaged(api, u)) {
      const c = choose(api, u, null, 'club'); if (c) { begin(api, u, c, 'club', null); return true; }
    }
    return false;
  };
  const hold = (u, sw, v) => { u.swing = sw; u.atkVar = v || 0; u.swingKind = 'melee'; };
  function run(api, u, t, d, reach, dt, L) {
    const T = api.T; L.t += dt;
    if (L.phase === 'go') {
      const o = L.o, info = (T.decor.includes(o) || T.trees.includes(o)) ? T.liftOf(o) : null;
      if (!info || info.mass > u.rad || (L.goal === 'club' && info.kind !== 'tree')) { done(api, u, 1); return false; } // smashed, burnt or felled meanwhile
      L.kind = info.kind; L.mass = info.mass;
      // (a flyer dipping in for a strike doesn't call it off at once: it'll be back up in a moment)
      if (L.goal === 'throw' ? !wantsThrow(api, u, L.tgt, L.far) : engaged(api, u)) { if ((L.bad = (L.bad || 0) + dt) > (L.goal === 'throw' && alive(L.tgt) ? 0.7 : 0.1)) { done(api, u, 1.2); return false; } } else L.bad = 0;
      if (L.t > 4) { (u._noP || (u._noP = new Set())).add(o); done(api, u, 2.5); return false; }
      const Bd = boundsOf(api, u), off = u.rad * 0.55 + 3; let s = L.side, sx = o.x - s * off; if (sx < Bd.x0 || sx > Bd.x1) { s = -s; sx = o.x - s * off; L.side = s; }
      const sy = clamp(o.y + 0.5, Bd.y0, Bd.y1);
      const gap = Math.hypot(sx - u.x, sy - u.y); if (gap > 4.5) { // (no nearer for a while, whatever is in the way: it lets that one be, for good, and fights on)
        if (gap < (L.best == null ? 1e9 : L.best) - 1.5) { L.best = gap; L.stuck = 0; } else if ((L.stuck = (L.stuck || 0) + dt) > 0.8) { (u._noP || (u._noP = new Set())).add(o); done(api, u, 0.6); return false; }
        api.moveTo(u, sx, sy, 1.1, dt); return true; }
      // there: tear it up
      api.faceTo(u, o.x); const H = T.takeProp(o); if (!H) { done(api, u, 1); return false; }
      L.held = H; L.kind = H.kind; L.mass = H.mass; L.phase = 'lift'; L.t = 0; L.dur = LIFT_T[H.kind] || 0.45; L.dx0 = Math.max(4, Math.abs(o.x - u.x)); L.gx = o.x; L.gy = o.y; L.look = u._look = { x: o.x, y: u.y, alive: true }; P.stats.picks++; // (it keeps its face to it)
      api.FX.dust(o.x, o.y, 5 + (H.mass * 0.6 | 0));
      if (H.kind === 'tree' && api.FX.clods) api.FX.clods(o.x, o.y, 8 + (H.mass * 0.5 | 0), T.dirtCol ? T.dirtCol() : null);
      api.S.play(H.mass >= 10 ? 'thud' : 'pickup');
      return true;
    }
    if (L.phase === 'lift') {
      hold(u, L.kind === 'tree' || L.t < L.dur * 0.5 ? 0.1 : 0.3);
      if (L.t >= L.dur) { L.t = 0;
        if (L.kind === 'tree') L.phase = 'strip';
        else if (L.goal === 'throw') L.phase = 'aim';
        else { drop(api, u); return false; } }
      return true;
    }
    if (L.phase === 'strip') {
      const k = L.t % SWIPE, down = k >= SWIPE * 0.38; hold(u, down ? 0.1 : 0.3); // hand drawn back, then swept out along the trunk
      if (down && !L.held.burnt) leaves(api, u, L, (k - SWIPE * 0.38) / (SWIPE * 0.62), dt);
      if (down && !L._sw) { L._sw = 1; api.S.play('swish'); } else if (!down) L._sw = 0;
      if (L.t >= SWIPE * STRIPS) {
        L.held.trunk = P.trunkImg(L.held.sp, L.mass, L.held.burnt, L.held.img); L.held.stripped = true; L.t = 0;
        const v = L.goal === 'throw' && wantsThrow(api, u, L.tgt) ? L.tgt : null;
        if (!v && P.canClub(u) && !u.club) { makeClub(api, u, L); return true; }
        L.phase = 'aim'; }
      return true;
    }
    if (L.phase === 'aim') {
      hold(u, 0.3); noLook(u, L);
      let v = alive(L.tgt) && api.dist(u, L.tgt) < P.THROW_MAX ? L.tgt : null; // (one that swoops in close gets it point-blank)
      if (!v) { let bd = 1e9; for (const w of api.enemies(u)) if (wantsThrow(api, u, w)) { const dd = api.dist(u, w); if (dd < bd) { bd = dd; v = w; } } }
      if (!v && alive(t) && api.dist(u, t) < P.THROW_MAX) v = t; // nothing it can't reach: it goes at whoever it was after
      if (!v) { if (L.kind === 'tree' && P.canClub(u) && !u.club) makeClub(api, u, L); else drop(api, u); return true; }
      L.tgt = v; api.faceTo(u, v.x);
      if (L.t >= AIM_T) { release(api, u, L, v); L.phase = 'throw'; L.t = 0; }
      return true;
    }
    if (L.phase === 'throw') { hold(u, 0.1); if (L.t >= THROW_T) { G.Hold.let(u, api.B, G.Hold.held(L)); u.lift = null; u.propCd = (u.tier >= 3 ? 4 : 5) + api.R() * 3; u.atkT = Math.max(u.atkT, 0.3); } return true; }
    u.lift = null; return false;
  }
  // a few swipes of the hand: leaves, twigs (or cap and crystal bits) burst off where the hand passes down the trunk
  function leaves(api, u, L, q, dt) {
    const B = api.B; if (!B.parts || B.parts.length > 1200) return;
    const now = B.time - (u._hAt || -9) < 0.1 && u._hHand, lx = now ? now[0] : u.face * u.rad * (0.5 + clamp(q, 0, 1)), ly = now ? now[1] : -u.spr.h * 0.6; // where the hand is along it
    const look = lookOf(L.held.img, L.held.sp, L.held.burnt), cols = look.leaf, R = api.R, n = Math.min(4, Math.round(dt * 70 + R())), twigC = look.bark;
    for (let i = 0; i < n; i++) {
      const twig = R() < 0.22, wx = u.x + lx + (R() - 0.5) * 8, z = -ly + (R() - 0.5) * 6;
      B.parts.push(twig ? { k: 'gib', x: wx, y: u.y + (R() - 0.5) * 4, z, vx: u.face * (20 + R() * 60), vy: (R() - 0.5) * 24, vz: 20 + R() * 50, life: 3, c: twigC, w: 2, h: 1, g: 300, bounce: 1, dry: true }
        : { k: 'p', x: wx, y: u.y + (R() - 0.5) * 4, z, vx: u.face * (15 + R() * 55) * (R() < 0.8 ? 1 : -1), vy: (R() - 0.5) * 22, vz: 10 + R() * 40, life: 1.1 + R() * 0.9, c: cols[(R() * cols.length) | 0], s: R() < 0.3 ? 2 : 1, g: 45, fade: 1, wind: 12 });
    }
  }
  function makeClub(api, u, L) {
    noLook(u, L);
    const m = L.mass; u.club = { mass: m, sp: L.held.sp, burnt: L.held.burnt, img: L.held.trunk || P.trunkImg(L.held.sp, m, L.held.burnt, L.held.img), hits: P.CLUB_HITS + Math.max(0, ((m - 8) * 0.4) | 0) };
    u.club.max = u.club.hits; u.club.t0 = api.B.time; u.club.sw = u.swing; u.club.lt = Math.round(L.held.img.height / 6) * 6; u.club.ah = L.ah; u.lift = null; u.propCd = 1.5; P.stats.clubs++;
    api.text(u.x, u.y - u.alt - u.z - u.spr.h - 8, 'Tree club!', '#e8d0a0', 0.9);
  }
  const B0 = (api, u) => api.B.time - (u._hAt == null ? -9 : u._hAt) < 0.15; // (drawn just now, so what it holds is known to be there)
  const at0 = (api, u, H) => (B0(api, u) && u._hC ? { x: u.x + u._hC[0], z: Math.max(3, -u._hC[1]), a: u._hAng || 0 } : { x: u.x + u.face * u.rad * 0.3, z: u.alt + u.z + u.spr.h * 1.05, a: 0 }); // where it is: out of its hands it starts from there
  P.clubHit = (api, u) => {
    const c = u.club; if (!c) return; P.stats.clubHits++;
    if (--c.hits > 0) return;
    G.Hold.snapped(u, c.img); u.club = null; u.clubCd = api.B.time + 5 + api.R() * 4; P.stats.breaks++;
    const wx = u.x + (B0(api, u) && u._hTip ? clamp(u._hTip[0], -u.rad * 3, u.rad * 3) : u.face * u.rad * 1.3);
    if (api.FX.splinters) api.FX.splinters(wx, u.y); api.text(u.x, u.y - u.alt - u.z - u.spr.h - 8, 'Snap!', '#e8d0a0', 0.8); api.S.play('thud');
  };
  // hurling a club it already holds (at a flyer that won't come down to be hit)
  function flingClub(api, u, v) {
    const c = u.club; u.club = null;
    u.lift = { phase: 'aim', t: 0, last: api.B.time, kind: 'tree', mass: c.mass, goal: 'throw', tgt: v, held: { kind: 'tree', mass: c.mass, sp: c.sp, burnt: c.burnt, img: c.img, trunk: c.img, stripped: true, seed: 1, club: true } };
  }
  function release(api, u, L, v) {
    const H = L.held, m = L.mass, dmg = u.atk * (0.8 + m * 0.09), img = H.trunk || H.img, at = at0(api, u, H);
    api.shoot(u, v, { kind: 'prop', dmg, chance: 0.75, poise: dmg * 1.5, knock: 30 + m * 3, speed: 175 - m * 3.5, arc: 12 + m * 1.3,
      img, mass: m, pkind: L.kind, held: H, dir: u.face, spinR: (L.kind === 'rock' ? 9 : 6.5) - m * 0.2, rot0: at.a, onLand: P.onLand });
    const pr = api.B.proj[api.B.proj.length - 1]; if (pr && pr.src === u && pr.kind === 'prop') { pr.z = pr.sz = at.z; pr.x = pr.sx = at.x; }
    if (api.manaHit) api.manaHit(u); L.released = true; P.stats.throws++; u.swing = 0.12; u._propT = api.B.time;
  }
  // a held prop let go of (its holder stunned, grabbed or killed): it falls where it is
  function drop(api, u) {
    const L = u.lift; noLook(u, L); u.lift = null; u.propCd = 2;
    if (L && L.o && L.o.claim === u) L.o.claim = null;
    if (!L || !L.held || L.released) return;
    const H = L.held, k = H.trunk && H.stripped ? 'log' : H.kind;
    if (L.phase === 'lift' && L.t < (L.dur || 0.45) * 0.45) { const x = L.gx != null ? L.gx : u.x + u.face * Math.max(6, u.rad * 0.7), y = L.gy != null ? L.gy : u.y + 1; // hardly off the ground yet
      if (H.kind === 'rock' || H.kind === 'spire') api.T.dropProp(H.decor || 'rock', x, y, H.seed); else api.T.dropProp('log', x, y, H.seed); api.FX.dust(x, y, 6); api.S.play('thud'); return; }
    fall(api, u, H.trunk && H.stripped ? H.trunk : H.img, H, k, L.mass);
  }
  function fall(api, u, img, H, k, m) { const B = api.B, Bd = bounds(api.T), at = at0(api, u, H), long = k === 'log' || k === 'tree', x1 = clamp(at.x + u.face * 5, Bd.x0, Bd.x1), T = clamp(Math.sqrt(at.z) * 0.08, 0.14, 0.7);
    const a0 = at.a, flat = Math.round((a0 + (k === 'tree' && !(H.trunk && H.stripped) ? Math.PI / 2 * u.face : 0)) / Math.PI) * Math.PI - (k === 'tree' && !(H.trunk && H.stripped) ? Math.PI / 2 * u.face : 0); // (a long thing comes down lying flat)
    B.proj.push({ kind: 'prop', x: at.x, y: u.y + 1, z: at.z, sx: at.x, sy: u.y + 1, sz: at.z, tx: x1, ty: clamp(u.y + 1, Bd.y0, Bd.y1), tz: 0, t: 0, T, arc: 2, src: u, tgt: null, spin: 0, img, mass: m, pkind: k === 'tree' ? 'log' : k, held: H,
      dir: 1, spinR: long && !(k === 'tree' && !(H.trunk && H.stripped)) ? (flat - a0) / T : k === 'tree' ? (Math.PI / 2 * u.face) / T : u.face * 1.5, rot0: k === 'tree' && !(H.trunk && H.stripped) ? 0 : a0, falling: true, set: true, onLand: P.onLand }); }
  // the battle's own ticker: a holder that dies lets go of what it held
  function hook(api) {
    const B = api.B; if (B._propsHook) return; B._propsHook = true;
    (B.tickers || (B.tickers = [])).push(() => {
      for (const u of B.units) if (u.alive ? u.lift && u.lift.held && (u.stun > 0 || u.held || (u.status && u.status.frozen > 0)) : u.lift || u.club) { // (dead, stunned, frozen, seized: what it was lifting comes down; a club stays in the fist while it lives)
        if (u.alive) { drop(api, u); continue; }
        if (u.lift) drop(api, u);
        if (u.club) { const cl = u.club; u.club = null; fall(api, u, cl.img, { kind: 'log', mass: cl.mass, seed: 1 }, 'log', cl.mass); } }
      return true; });
  }

  // ---------- landing ----------
  P.onLand = (api, p, hit) => {
    const B = api.B, T = api.T;
    if (p.falling) { land(api, p); return; }
    if (hit) P.stats.hits++;
    if (p.mass >= 9 && p.src) { const R = 8 + p.mass * 0.9; // a heavy one splashes whatever is around where it strikes
      for (const v of api.enemies(p.src)) { if (hit && v === p.tgt) continue; const vz = v.alt + v.z + v.spr.h * 0.5;
        if (Math.hypot(v.x - p.tx, (v.y - p.ty) * 1.25) > R + v.rad * 0.5 || Math.abs(vz - p.tz) > 28) continue;
        api.damage(p.src, v, p.dmg * 0.4, { knock: api.flying(v) ? 0 : 24 + p.mass * 2, poise: p.poise * 0.5 }); } }
    if (hit && p.tgt && p.tgt.alive && p.tgt.grounded > 2.3) api.text(p.tgt.x, p.tgt.y - p.tgt.spr.h - 10, 'Downed!', '#ffd23a', 0.9);
    if (p.tz <= 4) { p.missed = !hit; land(api, p); return; }
    // it drops out of the sky (glancing off whatever it hit)
    const dir = p.dir || 1, Bd = bounds(T), R = api.R, rot = (p.rot0 || 0) + p.t * (p.spinR || 6) * dir;
    B.proj.push({ kind: 'prop', x: p.tx, y: p.ty, z: p.tz, sx: p.tx, sy: p.ty, sz: p.tz, tx: clamp(p.tx + dir * (hit ? -4 - R() * 8 : 8 + R() * 14), Bd.x0, Bd.x1), ty: clamp(p.ty + (R() - 0.5) * 8, Bd.y0, Bd.y1), tz: 0,
      t: 0, T: clamp(Math.sqrt(p.tz) * 0.075, 0.16, 0.62), arc: hit ? 6 : 2, src: p.src, tgt: null, spin: 0, img: p.img, mass: p.mass, pkind: p.pkind, held: p.held,
      dir: hit ? -dir : dir, spinR: (p.spinR || 6) * 0.7, rot0: rot, falling: true, missed: !hit, onLand: P.onLand });
  };
  function land(api, p) {
    const B = api.B, T = api.T, FX = api.FX, m = p.mass, x = p.tx, y = p.ty, H = p.held || {};
    if (T.isWater && T.isWater(x, y)) { B.rings.push({ x, y, r: 2, R: 6 + m, t: 0.4, c: '#cfe8f4' }); FX.dust(x, y, 3); api.S.play('thud'); return; } // a splash: gone
    FX.dust(x, y, 6 + (m | 0)); api.S.play('thud');
    if (m >= 9) { if (FX.clods) FX.clods(x, y, 4 + (m * 0.6 | 0), T.dirtCol ? T.dirtCol() : null); B.shake = Math.max(B.shake || 0, m >= 12 ? 4 : 2); }
    if (p.set && T.dropProp) { T.dropProp(p.pkind === 'log' ? 'log' : H.decor || 'rock', x, y, H.seed || 1); return; } // (let go of, not thrown: it lies there whole)
    if (p.missed && (p.pkind === 'rock' || p.pkind === 'spire') && api.rockBreaks) { api.rockBreaks(x, y, 2.5 + m * 0.55, p.img, 3.5 + m * 0.35); return; } // (it hit nobody: a hole in the ground, the stone in pieces, and they are gone in a moment)
    if (p.pkind === 'rock') {
      if (m >= 10) { if (T.crater) T.crater(x, y, 4); if (T.dropProp) T.dropProp(H.decor && H.decor !== 'boulder' ? H.decor : rubble(T), x, y + 1, H.seed); } // a boulder leaves a rock behind
      else shards(api, x, y, m, '#8a8a90');
    } else if (p.pkind === 'spire') shards(api, x, y, m, T.style === 'ice' || T.style === 'snow' ? '#bfe6f8' : '#5e6270'); // stone spikes shatter
    else if (T.dropProp) T.dropProp('log', x, y + 1, H.seed || 1); // a log (or the stripped trunk) lies where it fell: someone may pick it up again
  }
  const rubble = (T) => ({ lush: 'mossrock', snow: 'snowrock', ice: 'snowrock', ash: 'lavarock', magma: 'lavarock', hell: 'lavarock', throne: 'lavarock', brimstone: 'lavarock' }[T.style] || 'rock');
  function shards(api, x, y, m, col) { const B = api.B, R = api.R; if (!B.parts) return;
    for (let i = 0; i < 6 + m; i++) B.parts.push({ k: 'gib', x: x + (R() - 0.5) * 6, y: y + (R() - 0.5) * 3, z: 2 + R() * 4, vx: (R() - 0.5) * 90, vy: (R() - 0.5) * 30, vz: 40 + R() * 70, life: 3, c: i % 3 ? col : '#4a4a50', w: 1 + (R() < 0.4 ? 1 : 0), h: 1 + (R() < 0.3 ? 1 : 0), g: 340, bounce: 1, dry: true }); }

  // ---------- pictures of what is held, in whole pixels at any angle ----------
  // the bark and the leaves of a tree as they are painted: read off its own picture
  const LOOK = new WeakMap();
  const lookOf = (im, sp, burnt) => { let o = LOOK.get(im); if (o) return o; o = { bark: burnt ? '#2e211a' : BARK[sp] || '#6a4628', leaf: LEAF[sp] || LEAF.oak };
    try { const w = im.width, h = im.height, d = im.getContext('2d').getImageData(0, 0, w, h).data, get = (x0, x1, y0, y1) => { const q = []; for (let y = y0 | 0; y < y1; y++) for (let x = x0 | 0; x < x1; x++) { const i = (y * w + x) * 4, l = d[i] + d[i + 1] + d[i + 2]; if (d[i + 3] > 200 && l > 90) q.push([l, d[i], d[i + 1], d[i + 2]]); } return q.sort((a, b) => a[0] - b[0]); }, hx = (c) => '#' + c.slice(1).map((v) => v.toString(16).padStart(2, '0')).join(''), at = (q, k) => hx(q[Math.min(q.length - 1, (q.length * k) | 0)]);
      const b = get(w / 2 - 3, w / 2 + 3, h * 0.78, h * 0.94), l = get(0, w, 0, h * 0.55); if (b.length > 8) o.bark = at(b, 0.6); if (l.length > 20) o.leaf = [at(l, 0.2), at(l, 0.55), at(l, 0.93)]; } catch (e) { /* unreadable: the usual colours */ }
    LOOK.set(im, o); return o; };
  const cachePic = (key, make) => { let c = IMG.get(key); if (c === undefined) { c = make(); IMG.set(key, c); } return c; };
  // the stripped trunk from its butt (0, 0; torn roots) to its broken top, seen at angle a (72 steps round), shortened to fs of its length; tow > 0: its top points at you, < 0: its butt
  const trunkLen = (mass) => Math.round(17 + mass * 2.1), trunkR = (mass) => 1.9 + mass * 0.145; // (a tree's trunk, and long enough to reach whoever he strikes at)
  const trunkPic = (lk, a, fs = 1, tow = 0) => { const n = ((Math.round(a / PI2 * 72) % 72) + 72) % 72, f = clamp(Math.round(fs * 10) / 10, 0.2, 1), t3 = f > 0.88 ? 0 : tow > 0 ? 1 : -1;
    return cachePic(`T${lk.sp}:${lk.mass}:${lk.bark}:${n}:${f}:${t3}`, () => { const an = n / 72 * PI2, ux = Math.cos(an), uy = Math.sin(an), L = trunkLen(lk.mass), r = trunkR(lk.mass), M = L * f, m = Math.ceil(L * f + r * 2 + 9), Hy = G.Hy, shroom = /^shroom/.test(lk.sp || ''), sq = Math.sqrt(1 - f * f);
      const S = Hy.sheet({ w: m * 2, h: m * 2, x: m, y: m, small: true }), at = (t, q = 0) => [t * f * ux - q * uy, t * f * uy + q * ux], bark = S.mat(lk.bark, { tex: 'wood' }), dark = Hy.mix(lk.bark, '#1c100c', 0.42), pale = shroom ? Hy.mix(lk.bark, '#fff8e8', 0.4) : Hy.mix(lk.bark, '#f0cf98', 0.62);
      S.part('t'); const p0 = at(0), p1 = at(L * 0.5), p2 = at(L - 1.5), butt = () => { if (shroom) { S.ball(...at(1.2), r + 1.4, r + 1, 0, lk.bark); return; } for (const k of [-1, -0.35, 0.4, 1]) { const u = at(2, k * r * 0.6), v = at(-2.6 - (Math.abs(k) < 0.5 ? 1.4 : 0), k * (r + 2.2)), w = [v[0], v[1] + sq * (k + 0.4) * 1.6]; S.tube([[u[0], u[1], r * 0.44], [w[0], w[1], 0.8]], dark, { raw: 1 }); } S.ball(...at(0.6), r + 0.7, r + 0.7, 0, lk.bark); if (t3 < 0) { S.ball(...at(-0.8), r * 0.8, r * 0.8, 0, dark, { on: 1, ink: 1 }); } };
      const top = () => { if (t3 > 0) { const e = at(L); S.ball(e[0], e[1], r * (0.35 + 0.65 * sq), r, an, pale, { on: 1, ink: 1 }); S.dot(e[0], e[1], Hy.mix(pale, lk.bark, 0.6)); } else if (!shroom) for (const [q, l] of [[-0.55, 2.6], [0.05, 4.2], [0.6, 1.8]]) { const u = at(L - 2, q * r), v = at(L - 1.5 + l, q * r * 0.9); S.tube([[u[0], u[1], r * 0.42], [v[0], v[1], 0.55]], pale, { raw: 1 }); } else S.ball(...at(L - 1), r + 1.2, r + 0.4, an + PI2 / 4, Hy.mix(lk.bark, '#6a4a3a', 0.25)); };
      if (t3 > 0) butt(); else top(); S.tube([[p0[0], p0[1], r], [p1[0], p1[1], r * 0.94], [p2[0], p2[1], r * 1.04]], bark, { raw: 1 });
      if (!shroom) for (const [t, s, l] of [[0.52, 1, 3.4], [0.68, -1, 4], [0.86, 1, 3]]) { const u = at(L * t, s * r * 0.5), v = at(L * t + 1.8, s * (r + l * (0.5 + 0.5 * f))); S.tube([[u[0], u[1], r * 0.42], [v[0], v[1], 0.9]], bark, { raw: 1 }); S.dot(v[0], v[1], pale); } // what its hand left of the branches
      if (/birch/.test(lk.sp || '')) for (let i = 0; i < 5; i++) { const u = at(L * (0.16 + i * 0.17), (i % 2 ? 0.35 : -0.3) * r); S.dot(u[0], u[1], '#2e2a2c'); S.dot(u[0] + (Math.abs(uy) > 0.7 ? 1 : 0), u[1] + (Math.abs(uy) > 0.7 ? 0 : 1), '#2e2a2c'); }
      if (t3 > 0) top(); else butt(); const o = S.done({}); o.cx = L * 0.5 * f * ux; o.cy = L * 0.5 * f * uy; return o; }); };
  P.trunkImg = (sp, mass, burnt, src) => { const o = src ? lookOf(src, sp, burnt) : null, lk = { sp: sp || 'oak', mass, bark: o ? o.bark : burnt ? '#2e211a' : BARK[sp] || '#6a4628' }, c = trunkPic(lk, 0).c; if (c.len == null) { c.len = trunkLen(mass); c.look = lk; } return c; };
  // a picture turned about a point of it, pixel for pixel: quarter turns are exact, the rest is sheared row by row (G.pixPose)
  const QT = new WeakMap(), quarter = (im, k) => { if (!k) return im; let m = QT.get(im); if (!m) QT.set(im, m = []); if (m[k]) return m[k]; const w = im.width, h = im.height, [c, g] = G.Art.canvas(k === 2 ? w : h, k === 2 ? h : w); g.imageSmoothingEnabled = false; if (k === 1) g.setTransform(0, 1, -1, 0, h, 0); else if (k === 2) g.setTransform(-1, 0, 0, -1, w, h); else g.setTransform(0, -1, 1, 0, 0, w); g.drawImage(im, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); return (m[k] = c); };
  const turned = (im, ax, ay, a) => { a = Math.round(a / PI2 * 48) / 48 * PI2; const k0 = Math.round(a / (PI2 / 4)), k = ((k0 % 4) + 4) % 4, r = a - k0 * PI2 / 4, q = quarter(im, k), w = im.width, h = im.height, [x, y] = k === 0 ? [ax, ay] : k === 1 ? [h - ay, ax] : k === 2 ? [w - ax, h - ay] : [ay, w - ax]; return Math.abs(r) < 0.02 ? { c: q, ax: x, ay: y } : G.pixPose(q, Math.round(x), Math.round(y), r, 1, 1, 0); };
  // the crown going, bunch by bunch, as the hand strips it (n of 6 left)
  const thin = (im, n) => (n >= 6 ? im : cachePicW(im, 'c' + n, () => { const w = im.width, h = im.height, [c, g] = G.Art.canvas(w, h); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, w, h), D = d.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + ((y >> 2) & 1) * 2) >> 2, v = (((Math.imul(X + 7, 374761393) ^ Math.imul((y >> 2) + 3, 668265263)) >>> 7) & 255) / 256; if (v * 0.75 + (1 - y / h) * 0.25 < 1 - n / 6 + 0.001) D[(y * w + x) * 4 + 3] = 0; } g.putImageData(d, 0, 0); return c; }));
  const WK = new WeakMap(), cachePicW = (im, key, make) => { let m = WK.get(im); if (!m) { WK.set(im, m = new Map()); im._keyed = 1; } /* (its canvas isn't used again for another picture: js/fx.js G.pixPose) */ let v = m.get(key); if (!v) { if (m.size > 60) m.clear(); m.set(key, (v = make())); } return v; };
  const mirrored = (im) => cachePicW(im, 'm', () => { const [c, g] = G.Art.canvas(im.width, im.height); g.translate(im.width, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); return c; });
  // one side of a line across a picture (where a shouldered trunk goes from in front of the body to behind it): what lies past n of (x, y) from its anchor
  const half = (o, ux, uy, t, side) => { const T = Math.round(t); return cachePicW(o.c, `h${Math.round(ux * 36)},${Math.round(uy * 36)},${T},${side}`, () => { const w = o.c.width, h = o.c.height, [c, g] = G.Art.canvas(w, h); g.drawImage(o.c, 0, 0); const d = g.getImageData(0, 0, w, h), D = d.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x + 0.5 - o.ax) * ux + (y + 0.5 - o.ay) * uy >= T) !== (side > 0)) D[(y * w + x) * 4 + 3] = 0; g.putImageData(d, 0, 0); return { c, ax: o.ax, ay: o.ay }; }); };
  // the hands and forearms of the picture just drawn, laid over what they hold: caps [x0, y0, x1, y1, r] px from the picture's anchor
  const armsOf = (v, caps) => cachePicW(v.c, 'a' + caps.map((q) => q.map(Math.round).join()).join('|'), () => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b, c, d, r] of caps) { x0 = Math.min(x0, a - r, c - r); y0 = Math.min(y0, b - r, d - r); x1 = Math.max(x1, a + r, c + r); y1 = Math.max(y1, b + r, d + r); }
    x0 = Math.max(0, Math.floor(x0 + v.ax)); y0 = Math.max(0, Math.floor(y0 + v.ay)); x1 = Math.min(v.own ? v.w : v.c.width, Math.ceil(x1 + v.ax) + 1); y1 = Math.min(v.own ? v.h : v.c.height, Math.ceil(y1 + v.ay) + 1); const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), [c, g] = G.Art.canvas(w, h); if (x1 <= x0 || y1 <= y0) return { c, ax: 0, ay: 0 }; g.drawImage(v.c, -x0, -y0);
    const d = g.getImageData(0, 0, w, h), D = d.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0 + 0.5 - v.ax, Y = y + y0 + 0.5 - v.ay; let on = false; for (const [a, b, c2, d2, r] of caps) { const dx = c2 - a, dy = d2 - b, l = dx * dx + dy * dy, t = l ? clamp(((X - a) * dx + (Y - b) * dy) / l, 0, 1) : 0, ex = X - a - dx * t, ey = Y - b - dy * t; if (ex * ex + ey * ey <= r * r) { on = true; break; } } if (!on) D[(y * w + x) * 4 + 3] = 0; }
    g.putImageData(d, 0, 0); return { c, ax: v.ax - x0, ay: v.ay - y0 }; });

  // ---------- where a frame's hands are ----------
  // its own grip (work/holds/CONTRACT.md), else what its hand / handF / elbow / joints say, else a fair guess
  const gripOf = (u, f) => { if (f._grp) return f._grp; const g = f.grip, r0 = clamp(Math.round((u.rad || 8) * 0.24), 2, 5), J = f.joints, cv = (p) => (p ? [p[0] - f.ax, p[1] - f.ay, 0] : null), J3 = (p) => (p ? [p[0], p[1], 0] : null); let o;
    if (g && g.R) o = Object.assign({ r: r0, w: r0 * 0.9 }, g); else if (f.handF) o = { R: cv(f.hand), L: cv(f.handF), eR: cv(f.elbow), r: r0, w: r0 * 0.9 }; else if (J && J.haF) o = { R: J3(J.haF), L: J3(J.haB), eR: J3(J.elF), eL: J3(J.elB), r: r0, w: r0 * 0.9 };
    else if (Array.isArray(g)) o = { R: J3(g), L: f.gripF ? J3(f.gripF) : null, r: r0, w: r0 }; else if (f.hand) o = { R: f.hand[1] > 0 ? cv(f.hand) : J3(f.hand), r: r0, w: r0 }; else { const q = G.holdPoint ? G.holdPoint(u, f) : [u.rad * 0.7, -(f.h || 40) * 0.6]; o = { R: [q[0], q[1], 0], r: r0, w: r0 }; }
    return (f._grp = o); };

  // ---------- drawing it ----------
  // fr: the frame drawn (its .hold: G.Hold's plan for that very picture); o: { V, sg: -1 mirrored, T0: the canvas at its feet, unposed, pt(x, y): a point of the frame posed, rot, ox, oy: where T0 stands from (u.x, u.y) }
  // -> { draw(front, v) } (v: the posed picture of the body) or null when there is nothing in its hands
  const plan0 = (u, f, V, h) => { const H = f.h || u.spr.h || 40, sh = 0.17 * H; G.Hold.hands({ hold: h }, { R: [0, sh, 0.76 * H], L: [0, -sh, 0.76 * H], arm: 0.42 * H, H, S: 1, V, head: [0.08 * H, 0, 0.88 * H], hr: 0.1 * H }); const a = G.Hold.asked; a.old = true; return a; };
  P.held = (u, fr, o) => {
    const L = u.lift; if (L && L.phase === 'go') G.Hold.soon(u); const Hd = L && L.held && !L.released && L.phase !== 'go' ? L.held : null, cl = !Hd && u.club ? u.club : null, th = !Hd && !cl && u.throwA && !u.throwA.done && u.throwA.style === 'scoop' && (u.heavy || u.big) ? G.Hold.lump(u) : null; if (!Hd && !cl && !th) { if (!u.club || !L) return null; }
    if (cl && (u.grab || u.rch)) return (c, front) => { if (front) return; const t = c.getTransform(); c.setTransform(o.T0); if (o.sg < 0) c.scale(-1, 1); slung(c, u, fr, o); c.setTransform(t); }; // (it has someone in its hands: the trunk is on its back meanwhile)
    if (Hd || cl) G.Hold.soon(u); const live = G.Hold.spec(u); if (!live || live.n === 'grab') return null; let a = fr.hold; const kd = (k) => (k === 'trunk' || k === 'tree' ? 1 : 2); if (!a || a.h.n === 'grab' /* (still the picture of a grab just over: only its left hand is planned) */ || kd(a.h.k) !== kd(live.k) || (a.h.n === 'carry') !== (live.n === 'carry') && (live.n === 'reach' || a.h.n === 'reach')) a = plan0(u, fr, o.V, live);
    const h = a.h, S = G.Hold.see, g = gripOf(u, fr), sg = o.sg, see = (v) => S(a, v), sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dm = a.old ? 0 : see(a.M)[2];
    const im = Hd ? Hd.img : cl ? null : th, trunk = Hd ? Hd.trunk && Hd.stripped && h.k !== 'tree' && Hd.trunk : cl && cl.img, now = o.time;
    // the ground it is taken from, seen from the feet of the picture
    const gx = L && L.gx != null ? (L.gx - u.x) * sg - o.ox : (u.rad || 8) * 0.55 + 5 - o.ox, gy = (L && L.gy != null ? L.gy - u.y : 0) - o.oy;
    const mid = g.L && a.L ? [(g.R[0] + g.L[0]) / 2, (g.R[1] + g.L[1]) / 2] : g.R, midG = g.L && a.L ? a.R.map((v, i) => (v + a.L[i]) / 2) : a.R;
    const caps = [], arm = (X, over, fore) => { const p = g[X], e = g['e' + X]; if (!p || (g.one && X === 'R')) return; const q = o.pt(p[0], p[1]); caps.push([q[0], q[1], q[0], q[1], g.r + 1]); if (fore && e) { const w = o.pt(e[0], e[1]); caps.push([w[0], w[1], q[0], q[1], g.w + 1]); } };
    const parts = []; let C, top; // [front, picture { c, ax, ay }, x, y] in the field's own left and right (not mirrored)
    const put = (front, pic, p) => { parts.push([front, pic, Math.round(sg * p[0]), Math.round(p[1])]); };
    const turnA = (ang) => (sg < 0 ? Math.PI - ang : ang);
    if (trunk || (h.k === 'tree' && im)) { // ---- a tree or a trunk: a line from its butt
      const D = a.D, e = see(D), l = Math.hypot(e[0], e[1]) || 1e-6, S1 = a.S; let ang = Math.atan2(e[1], e[0]), fs = clamp(l / S1, 0.2, 1), dd = e[2] / S1; const lk = trunk ? trunk.look || { sp: 'oak', mass: 10, bark: '#6a4628' } : null;
      if (a.two && !a.old && g.L) { const dx = g.R[0] - g.L[0], dy = g.R[1] - g.L[1]; if (Math.hypot(dx, dy) > 5) { let q = Math.atan2(dy, dx) - ang; while (q > Math.PI) q -= PI2; while (q < -Math.PI) q += PI2; if (Math.abs(q) < 0.6) ang += q; } } // (through both fists)
      const R0 = o.pt(g.R[0], g.R[1]), len = trunk ? trunk.len : im.height, tr = trunk ? (a.old || !a.tR ? len * 0.27 : a.tR * a.S) : a.tR * a.S;
      if (trunk) { const A2 = ang + o.rot, pic = trunkPic(lk, turnA(A2), fs, dd), n = Math.round(turnA(A2) / PI2 * 72) / 72 * PI2, ux = Math.cos(n), uy = Math.sin(n), f = clamp(Math.round(fs * 10) / 10, 0.2, 1), B = [R0[0] - sg * ux * tr * f, R0[1] - uy * tr * f];
        // in front of the body or behind it, or the one part and the other: by how near each length of it is
        const dR = a.old ? 0.1 : see(a.R)[2] - dm, dB = dR - tr * dd, dT = dR + (len - tr) * dd, eps = -1; if (dB >= eps && dT >= eps) put(1, pic, B); else if (dB < eps && dT < eps) put(0, pic, B); else { const t0 = (eps - dB) / (dT - dB) * len * f; put(0, half(pic, ux, uy, t0, dT < dB ? 1 : -1), B); put(1, half(pic, ux, uy, t0, dT < dB ? -1 : 1), B); }
        C = [B[0] + sg * ux * len * f / 2, B[1] + uy * len * f / 2]; u._hAng = n; top = Math.min(B[1], B[1] + uy * len * f) - 3; if (parts.some((q) => q[0])) { arm('R', 1, !a.old && see(a.eR)[2] > see(a.R)[2]); if (a.two) arm('L', 1, 0); }
        if (h.n === 'swing' || h.n === 'sweep') { u._hTip = [sg * (R0[0] + sg * ux * (len - tr) * f), R0[1] + uy * (len - tr) * f]; } }
      else { const gd = [gx, gy], hb = h.n === 'strip' ? (g.L ? see(sub(a.c, a.L)) : see(sub(a.c, a.R))) : see(sub(a.c, midG)), hp = h.n === 'strip' && g.L ? g.L : mid; let b = o.pt(hp[0] + hb[0], hp[1] + hb[1]); if (a.old) b = o.pt(g.R[0] - Math.cos(ang) * tr, g.R[1] - Math.sin(ang) * tr); const e1 = h.n === 'reach' ? 0 : h.n === 'pull' ? clamp((h.q - 0.2) / 0.45, 0, 1) : 1, sh = h.n === 'pull' && h.q < 0.45 && h.q > 0 ? Math.round(Math.sin(now * 60)) : 0; b = [gd[0] + (b[0] - gd[0]) * e1 + sh, gd[1] + (b[1] - gd[1]) * e1]; if (e1 < 1) ang = -Math.PI / 2 + (ang + Math.PI / 2) * e1;
        const A2 = ang + o.rot * e1, W = turnA(A2) + Math.PI / 2, bare = P.trunkImg(Hd.sp, L.mass, Hd.burnt, im).look; let k = 6; if (L.phase === 'strip') { const s = L.t / SWIPE, n0 = Math.floor(s), q = clamp((s - n0 - 0.38) / 0.62, 0, 1); k = Math.round(clamp(1 - (n0 + q) / STRIPS, 0, 1) * 6); }
        const d = a.old || (h.n !== 'strip' ? o.V.s > -0.2 : see(a.c)[2] + (im.height * 0.4) * dd - dm >= -2) ? 1 : 0; /* (while it is torn up it stands before it all the time, or behind it where it is seen from behind: it used to change places as the chest came down) */ if (e1 > 0) put(d, trunkPic(bare, turnA(A2), 1, 0), b); if (k > 0) { const m = Hd.flip ? mirrored(im) : im; put(d, turned(thin(m, k), m.width >> 1, m.height - (e1 > 0 ? 1 : 0), W), b); }
        const ux = Math.cos(A2), uy = Math.sin(A2); C = [b[0] + ux * im.height * 0.5, b[1] + uy * im.height * 0.5]; u._hAng = turnA(A2); top = b[1] + uy * im.height; if (d && h.n !== 'reach') { arm('R', 1, 1); arm('L', 1, 0); } else if (d && h.q >= 1) { arm('R', 1, 1); arm('L', 1, 0); }
        u._hHand = [sg * R0[0] + o.wx, R0[1] + o.oy]; } }
    else { // ---- a rock, a spike, a log between its hands
      const log = h.k === 'log', gd = [gx, gy], cg = [gd[0], gd[1] - im.height / 2], off = see(sub(a.c, midG)); let c0 = a.old ? o.pt(g.R[0] + im.width * 0.12, g.R[1] - im.height * 0.42) : o.pt(mid[0] + off[0], mid[1] + off[1]); const e1 = h.n === 'reach' ? 0 : h.n === 'up' ? clamp(h.q / 0.3, 0, 1) : 1; c0 = [cg[0] + (c0[0] - cg[0]) * e1, cg[1] + (c0[1] - cg[1]) * e1];
      let W = o.rot * e1; if (log && !a.old && e1 > 0) { const e = see(a.D); let q = Math.atan2(e[1], e[0]); if (g.L) { const s = a.D[0] * (a.R[0] - a.L[0]) + a.D[1] * (a.R[1] - a.L[1]) >= 0 ? 1 : -1, dx = (g.R[0] - g.L[0]) * s, dy = (g.R[1] - g.L[1]) * s; if (Math.hypot(dx, dy) > 6) q = Math.atan2(dy, dx); } if (Math.abs(q) > Math.PI / 2) q -= Math.PI * Math.sign(q); W = (W + q) * e1; } if (sg < 0) W = -W;
      const hi = (h.n === 'up' && h.q > 0.72) || h.n === 'over' || (h.n === 'hurl' && h.q < 0.2), flat = Math.abs(o.V.c) < 0.2, d = a.old ? 1 : hi && flat ? 0 : see(a.c)[2] - dm >= -1.5 ? 1 : 0; put(d, turned(im, im.width >> 1, im.height >> 1, Math.abs(W) < 0.06 ? 0 : W), c0); C = c0; u._hAng = W; top = c0[1] - im.height / 2;
      if (d && !a.old) { const dc = see(a.c)[2]; if (h.n !== 'reach' || h.q >= 1) { if (a.R && (log || see(a.R)[2] >= dc - 1)) arm('R', 1, see(a.eR)[2] >= dc); if (a.L && g.L && (log ? see(a.L)[2] >= dc - 3 : see(a.L)[2] >= dc - 1)) arm('L', 1, see(a.eL)[2] >= dc); } } else if (d) arm('R', 1, 0); }
    u._hC = [sg * C[0] + o.wx, C[1] + o.oy]; u._hAt = u._mo && u._mo.B ? u._mo.B.time : 0; u._hTop = top + o.oy;
    if (cl && u.lift && u.lift.held && !u.lift.released) parts.length = 0;
    return (c, front, v) => { const t = c.getTransform(); c.setTransform(o.T0); if (sg < 0) c.scale(-1, 1); if (front === 0 && Hd && u.club) slung(c, u, fr, o); for (const [fr2, pic, x, y] of parts) if (fr2 === front) G.putPose(c, pic, x - pic.ax, y - pic.ay); if (front && v && v.length && caps.length && parts.some((q) => q[0])) { if (sg < 0) c.scale(-1, 1); const ga = c.globalAlpha; for (const w of v) { const q = armsOf(w, caps); c.globalAlpha = w.a; c.drawImage(q.c, (w.jx || 0) - q.ax, -q.ay); } c.globalAlpha = ga; } /* (the body as it was drawn, wounds, tints, flash and all) */ c.setTransform(t); };
  };
  P.armsOf = armsOf; // (js/eight/hellfarrier.js)
  P.fistsOver = (c, a) => { const T1 = c.getTransform(), ga = c.globalAlpha; c.setTransform(a.T); for (const w of a.vs) { const q = armsOf(w, a.caps); c.globalAlpha = w.a; c.drawImage(q.c, (w.jx || 0) - q.ax, -q.ay); } c.globalAlpha = ga; c.setTransform(T1); }; // (js/battle.js tearFx)
  // ---------- someone seized ----------
  // he hangs from the fist that holds him, where that fist is in the very picture drawn (fr.grip.L; a trunk's tip: grip.R with one: 1), by the chest or, small, round
  // the middle; behind the body when that hand is the far one, else in front of it with the fingers closed over him. o: as for held. -> draw(c, front, v) or null
  P.preyIn = (v) => { const g = v.held, u = g && g.by; if (g && g.many) return g.many.shown(g); /* (one of several: js/units/fourarm.js) */ return !!(g && u && u.alive && u.grab === g && G.Hold.grabs(u) && u.spr && (g.w != null || g.ph !== 'lift' || g.t > (g.air ? G.PLUCK.up0 : 0.12))); }; // (from the moment the hand has him)
  P.prey = (u, fr, o, time) => {
    const g = u.grab, v = g && g.v; if (g && (g.ph === 'tear' || g.open)) { const q = gripOf(u, fr), hs = g.t < G.TEAR.let || !g.ripped ? [q.L, q.R].filter(Boolean).map((h) => o.pt(h[0], h[1])) : []; g.arms = null; return hs.length ? (c, fr2, vs) => { if (fr2 === 1 && vs && vs.length) g.arms = { vs: vs.slice(), T: o.T0, caps: hs.map((p) => [p[0], p[1], p[0], p[1], q.r + 1.4]) }; } : null; } /* (js/battle.js tearFx draws him; and over him the fists that have him, from here) */ if (g && g.many) return g.hang(u, fr, o, time); if (!v || !P.preyIn(v)) return null; const gp = gripOf(u, fr), X = gp.one || !gp.L ? 'R' : 'L', h = gp[X]; if (!h) return null;
    const vf0 = G.unitFrame(v, time), vf = G.Eight && !G.Eight.have(vf0) ? v._pyF || (v.spr.walk && v.spr.walk[0]) || vf0 : (v._pyF = vf0), lv = G.hurtLvl(v), pic = lv ? G.woundOf(vf.c, G.matOf(v.def), lv, G.bloodOf(v.def)) : vf.c, H = vf.h || v.spr.h || vf.ay, quad = G.bodyOf(v.def, v.spr) !== 'biped' && G.bodyOf(v.def, v.spr) !== 'bones', small = H < gp.r * 6.5, up = g.w != null ? g.up : quad ? 0.72 : H < gp.r * 4.4 ? 0.28 : small ? 0.52 : 0.6, /* (a little one is held by the legs, or the fist would hide all of him) */ gx = g.w != null ? -g.hx * o.sg : quad && vf.face ? (vf.face.x - vf.ax) * 0.42 : 0;
    const p = o.pt(h[0], h[1]), t = g.t || 0; if (g.w != null) { if (!(fr.hold && fr.hold.h && fr.hold.h.n === 'grab')) { p[0] = (g.x + g.hx) * o.sg - o.ox; p[1] = (g.yo || 0) + 0.6 - g.z - H * up - o.oy; } } /* (its arm isn't painted yet: he hangs where the fist will be) */ else if (g.ph === 'lift' && g.x0 != null) { const e = clamp((t - (g.air ? G.PLUCK.up0 : 0.12)) / 0.12, 0, 1), q = [g.x0 * o.sg - o.ox, (g.y0 || 0) - o.oy - H * up - (g.air ? g.z0 : 0)]; p[0] = q[0] + (p[0] - q[0]) * e; p[1] = q[1] + (p[1] - q[1]) * e; } // (off the ground where he stood, into the hand)
    const sw = g.ph === 'hold' ? Math.sin(t * 26 - 0.9) * 0.24 : g.ph === 'raise' ? 0.5 : g.ph === 'slam' ? -0.9 : g.ph === 'throw' && g.W ? G.Hold.trail(g) : 0.12, W = g.w != null && g.ph === 'lift' ? ((quad ? 0.85 : 0) + 0.12) * clamp((t - 0.05) / 0.28, 0, 1) + Math.sin(t * 34) * 0.16 : (quad ? 0.85 : 0) + sw, S = fr.hold ? G.Hold.see(fr.hold, fr.hold.L || fr.hold.R)[2] - G.Hold.see(fr.hold, fr.hold.M)[2] : gp[X][2] || 0, front = S >= 0 || g.ph === 'slam' ? 1 : 0;
    if (g.ph === 'throw') { const d = H * up - (v.spr.h || H) * 0.45; g.mx = u.x + o.sg * (p[0] - d * Math.sin(W) + o.ox); g.my = u.y + p[1] + d * Math.cos(W) + o.oy; g.ma = W; } // (where the middle of him is seen, and how he is turned: from there he flies off, js/battle.js grabThrow)
    const caps = [[p[0], p[1], p[0], p[1], gp.r + 1.4]];
    return (c, fr2, vs) => { if (fr2 !== front) return; const T1 = c.getTransform(), ga = c.globalAlpha; c.setTransform(o.T0); c.save(); c.translate(Math.round(p[0]), Math.round(p[1])); c.rotate(Math.round(W * 12) / 12); c.scale(-1, 1); // (he faces the one who has him)
      const dx = -Math.round(vf.ax + gx), dy = -Math.round(vf.ay - H * up); const sv = v.stuckW ? { a: 0, sg: 1, eight: false, K: G.trunkFor(v.spr, vf), c: null, roll: 1 } : null, wg = sv && G.Wounds && G.Wounds.geo(vf.c), st = (n) => { if (!sv || (wg && !n)) return; c.save(); c.translate(dx + Math.round(vf.ax), dy + Math.round(vf.ay)); if (wg) sv.list = G.Wounds.draw(c, v, vf.c, null) || []; G.drawStuck(c, v, sv, n); c.restore(); }; // (weapons stuck in him go along)
      st(0); c.drawImage(pic, dx, dy); if (v.scars) { c.translate(dx + Math.round(vf.ax), dy + Math.round(vf.ay)); G.Wounds.scars(c, v, vf.c, G.scarLook(v)); c.translate(-dx - Math.round(vf.ax), -dy - Math.round(vf.ay)); } st(1); if (v.flash > 0) { c.globalAlpha = ga * Math.min(1, v.flash * 8); c.drawImage(G.whiteOf(vf.c), dx, dy); c.globalAlpha = ga; } c.restore();
      if (front && vs) for (const w of vs) { const q = armsOf(w, caps); c.globalAlpha = w.a; c.drawImage(q.c, (w.jx || 0) - q.ax, -q.ay); } c.globalAlpha = ga; c.setTransform(T1); };
  };
  // a club kept while both hands heave up a rock: slung across the back, its top up behind the shoulder
  const slung = (c, u, f, o) => { const im = u.club.img, lk = im.look; if (!lk) return; const H = f.h || u.spr.h || 40, a = o.V.c < 0.2 && o.V.s > 0 ? -2.0 : -2.2, w = o.sg < 0 ? Math.PI - a : a, pic = trunkPic(lk, w, 1, 0), p = o.pt(H * 0.16, -H * 0.36); c.drawImage(pic.c, Math.round(o.sg * p[0]) - pic.ax, Math.round(p[1]) - pic.ay); };
  G.Hold.lump = (u) => { const T = u._mo && u._mo.B && u._mo.B.T, A = u.throwA; if (!T || !T.propPic) return null; return A.img || (A.img = T.propPic((u.rad || 8) >= 11 ? 'boulder' : { lush: 'mossrock', snow: 'snowrock', ice: 'snowrock', ash: 'lavarock', magma: 'lavarock', hell: 'lavarock', throne: 'lavarock', brimstone: 'lavarock' }[T.style] || 'rock', 1 + ((u.id || 0) % 3))); };
  P.barLift = (u) => { const B = u._mo && u._mo.B; if (u._hTop == null || !B || B.time - u._hAt > 0.05 || !(u.lift && u.lift.held && !u.lift.released)) return 0; return Math.max(0, Math.round(-u._hTop - (G.headH ? G.headH(u.spr.walk[0]) : u.spr.h) + 2)); }; // (what it holds over its head pushes the health bar up)
  // a thrown prop: tumbling end over end, its shadow on the ground
  P.drawProj = (ctx, p, x, y) => {
    const im = p.img; if (!im) return; const h = Math.max(0, p.z), sh = Math.max(0.3, 1 - h / 120), a = (p.rot0 || 0) + p.t * (p.spinR || 6) * (p.dir || 1);
    ctx.fillStyle = `rgba(0,0,0,${(0.24 * sh).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(Math.round(p.x), Math.round(p.y), Math.max(2, im.width * 0.32 * sh), Math.max(1, 2 * sh), 0, 0, 7); ctx.fill();
    if (im.look) { const n = trunkPic(im.look, Math.round(a / PI2 * 24) / 24 * PI2, 1, 0); ctx.drawImage(n.c, Math.round(x - n.cx) - n.ax, Math.round(y - n.cy) - n.ay); } else { const n = turned(im, im.width >> 1, im.height >> 1, Math.round(a / PI2 * 24) / 24 * PI2); ctx.drawImage(n.c, Math.round(x) - n.ax, Math.round(y) - n.ay); }
  };
})();
