// ===== WARCAMP — motion layer for living units: gait bob, lean, turns, attack wind-ups, flight banking, breathing =====
// Frames still come from G.unitFrame; this layer adds a small transform on top of them, pivoting at the feet:
//   G.Motion.step(u, dt, B)       advance per-unit motion state (battle clock; called for every living unit each update)
//   G.Motion.pose(u, time, B)     -> { dx, dy, rot, sx, sy } (reused object), applied by drawUnit after the facing flip
//   G.Motion.xf(u, lx, ly, time)  -> [x, y] a frame-local point (relative to the feet, facing right) through that pose
//   G.Motion.hand(u, wx, wy)      a world point on the body (e.g. an ability's hand anchor) moved the same way
//   G.Motion.animStep(u, md, dt)  walk-frame advance for md px travelled (legs keep pace with the ground: no skating)
(() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ease = (q) => 1 - (1 - q) * (1 - q); // fast out
  const smooth = (q) => q * q * (3 - 2 * q);
  const Z = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, q: 0 };

  // ---------- attack styles: W = wind-up pose (anticipation), S = strike pose; ps = share of the swing spent snapping W -> S ----------
  // dx forward px, dy px (negative = up), rot rad (positive = top tips forward), sx / sy scale; all pivot at the feet
  const ST = {
    slash:  { W: [-1, 0, -0.11, 1, 1], S: [2.5, 0, 0.13, 1, 1], ps: 0.3 },
    flurry: { W: [-1, 0, -0.08, 1, 1], S: [2.5, 0, 0.11, 1, 1], ps: 0.22, wob: 1 },
    stab:   { W: [-1.5, 0, -0.04, 1, 1], S: [3.5, 0, 0.06, 1.03, 0.97], ps: 0.25 },
    thrust: { W: [-2, 0, -0.04, 1, 1], S: [4.5, 0, 0.03, 1.04, 0.98], ps: 0.25 },
    smash:  { W: [-1, -2.5, -0.1, 0.96, 1.06], S: [2, 0, 0.1, 1.08, 0.9], ps: 0.36, slam: 1 },
    punch:  { W: [-1, 0, -0.05, 1, 1], S: [3, 0, 0.05, 1.02, 0.99], ps: 0.25 },
    bite:   { W: [-2, -1, -0.08, 1, 1.03], S: [4, 0, 0.09, 1.05, 0.96], ps: 0.3 },
    lunge:  { W: [-3, 0, 0, 0.92, 1.06], S: [6, 0, 0, 1.12, 0.92], ps: 0.3 },
    gulp:   { W: [0, -1, 0, 0.9, 1.12], S: [3, 0, 0, 1.15, 0.85], ps: 0.3 },
    chomp:  { W: [-2.5, 0, -0.12, 1.1, 0.86], S: [5, -2.5, 0.1, 1.06, 0.95], ps: 0.3 }, // a hopper's lunge-bite: squat back nose-up, then spring jaws-first
    shoot:  { W: [0, 0, -0.02, 1, 1], S: [-1.5, 0, -0.05, 1, 1], ps: 0.12 },
    cannon: { W: [0, 0, 0, 1, 1], S: [-3, 0, -0.05, 1.04, 0.95], ps: 0.1, slam: 1 },
    throw:  { W: [-1.5, 0, -0.12, 1, 1], S: [2, 0, 0.1, 1, 1], ps: 0.3 },
    cast:   { W: [0, 0, 0, 1.02, 0.97], S: [0, -2, -0.03, 0.97, 1.05], ps: 0.4 },
    surge:  { W: [-1, 0, 0, 0.93, 1.07], S: [4, 0, 0, 1.12, 0.9], ps: 0.3 },
  };
  // styles for the alternate attack animations (sprite.atkV): the variant chosen at the start of a swing poses it
  const VST = {
    claw:  { W: [-1, -2.5, -0.12, 0.98, 1.04], S: [3, 0, 0.1, 1.04, 0.97], ps: 0.3 },   // rear up, rake down
    tail:  { W: [1, 0, 0.06, 1, 1], S: [-2, 0, -0.08, 1.02, 0.98], ps: 0.32 },          // lean in while the tail whips over
    sweep: { W: [-2, 0, -0.06, 1.03, 0.98], S: [3, 0, 0.05, 1.04, 0.97], ps: 0.3 },     // wind back, swing through flat
    goat:  { W: [-2, -1, -0.06, 1, 1.03], S: [3.5, 0, 0.06, 1.04, 0.97], ps: 0.28 },
    odd:   ST.bite, even: ST.bite,
    jav:   { W: [-0.5, 0, -0.03, 1, 1], S: [-1, 0, 0.02, 1, 1], ps: 0.5 }, // the wyvern's rider throws: the beast under him only feels it
  };
  // blows that hit all around (battle.js aoe): W drawn back, S as it lands. Their pictures carry the motion; this is the weight behind it
  const AST = { sweep: { W: [-1.5, 0, -0.05, 1, 1], S: [2.5, 0, 0.06, 1.03, 0.98] }, swipe: { W: [-1, -1, -0.07, 0.99, 1.02], S: [2.5, 0, 0.07, 1.03, 0.98] }, slam: { W: [-1, -1.5, -0.06, 0.97, 1.05], S: [1.5, 0.5, 0.06, 1.06, 0.92] },
    spin: { W: [0, 0.5, 0, 1.02, 0.97], S: [0, 0, 0, 1, 1] }, tail: { W: [1, 0, 0.04, 1, 1], S: [-1, 0, -0.05, 1.02, 0.98] }, stomp: { W: [-1, -1, -0.05, 0.98, 1.04], S: [0.5, 0.5, 0.03, 1.05, 0.93] },
    burst: { W: [-0.5, 0.8, 0, 1.03, 0.95], S: [0, -0.5, 0, 1.03, 1.02] }, wave: { W: [-1.5, 0, -0.05, 1, 1], S: [2.5, 0, 0.06, 1.03, 0.98] } }; // (arms thrown wide, both arms swept forward)
  for (const k of ['m_R', 'm_L', 'm_dR', 'm_dL', 'm_turn', 'm_stomp']) AST[k] = { W: [0, 0, 0, 1, 1], S: [0, 0, 0, 1, 1] }; // (the siege mech's pictures carry all of its weight themselves: iron doesn't stretch)
  const CASTV = { gulp: 1, burst: 1 };
  AST.call = { W: [0, 0.5, 0, 1.02, 0.97], S: [0, -1, -0.03, 0.98, 1.03] }; // (something called down: straight up on its toes)
  const styleOf = (def, body, h, heavy) => {
    const w = def.weapon, cls = def.cls || '';
    if (body === 'spirit') return def.ranged ? 'cast' : 'surge';
    if (def.ranged) {
      if (def.sprite === 'goblin_cannon') return 'cannon';
      if (def.proj === 'weapon' || def.proj === 'pot' || w === 'sling' || /sling/.test(def.sprite)) return 'throw';
      if (w === 'bow' || cls === 'marksman' || cls === 'ranger' || def.id === 'solar') return 'shoot';
      return 'cast';
    }
    if (body === 'serpent') return 'lunge';
    if (body === 'blob') return w === 'bite' ? 'gulp' : 'gulp';
    if (w === 'bite') return 'bite';
    if (w === 'spear' || w === 'pitchfork') return 'thrust';
    if (w === 'twinblades') return 'flurry';
    if (w === 'shank' || w === 'dagger') return 'stab';
    if (w === 'greataxe') return 'smash';
    if (w === 'club') return heavy || h >= 30 ? 'smash' : 'slash';
    if (w === 'fists') return heavy || h >= 40 ? 'smash' : 'punch';
    if (w === 'staff') return 'slash';
    return 'slash';
  };

  // ---------- per-unit profile (built once per sprite) ----------
  function profile(u) {
    const def = u.def, S = u.spr, f = S.walk[0], body = G.bodyOf(def, S), h = S.h || f.ay;
    const bb = G.bboxOf ? G.bboxOf(f.c) : { x0: 0, x1: f.c.width }, bw = Math.max(4, bb.x1 - bb.x0);
    const heavy = !!(u.heavy || def.heavy), huge = h >= 55 || u.big, small = !heavy && h < 19;
    const quad = body === 'quad' || body === 'spider';
    const P = {
      body, h, heavy, huge, small, quad, ghost: body === 'spirit',
      style: styleOf(def, body, h, heavy),
      // px of ground covered by one 4-frame walk cycle (two steps)
      cyc: f.cyc || (quad ? clamp(bw * 0.55, 12, 48) : body === 'serpent' ? clamp(bw * 0.3, 14, 40) : clamp(h * (small ? 0.75 : 0.8), 10, 40)), // (cyc: how far one round of its walk carries it; its first picture may say so itself)
      bob: body === 'blob' ? 3 : body === 'serpent' ? 0 : heavy || huge ? (huge ? 2 : 1.5) : 1,
      lean: body === 'serpent' || body === 'blob' ? 0 : small ? 0.065 : heavy ? 0.022 : quad ? 0.02 : 0.04,
      rock: quad ? (huge || heavy ? 0.022 : 0.04) : body === 'bones' ? 0.035 : body === 'construct' ? 0.02 : 0,
      stomp: (heavy || huge) && body !== 'spirit' && body !== 'serpent' && body !== 'blob',
      shake: h >= 55 && (heavy || huge) ? (h >= 70 ? 1.6 : 1.1) : 0,
      tk: clamp(h / 22, 0.75, 2.2),        // translation scale by size
      rk: huge ? 0.6 : heavy ? 0.8 : 1,     // big things rotate less
      breath: huge ? 1.6 : 2.3, bAmp: huge ? 0.018 : 0.014,
      turnT: huge ? 0.42 : heavy ? 0.32 : small ? 0.2 : 0.26, // how long a full about-turn takes: longer for the heavy and the huge
      ant: heavy || huge ? 0.24 : 0.16,     // anticipation window before a basic attack lands
    };
    if (def.hop) { // a hopper (the legless mimics): one hop per walk cycle, so cyc is the hop's length and the frames follow the hop
      P.hop = { L: clamp(bw * 0.55, 9, 22), H: clamp(h * 0.3, 4, 12) }; P.cyc = P.hop.L; P.bob = 0; P.style = 'chomp';
    }
    const gt = G.Gait && !def.hop ? G.Gait.of(S) : null; if (gt) { P.cyc = gt.cyc; P.gait = gt; P.bob = 0; P.rock = 0; } // (js/gait.js: the ground its own stride covers; the body rises and dips inside its pictures, over feet that stay down)
    if (def.slime) { P.cyc = 26; P.bob = 0; P.crawl = true; } // (it crawls on its foot as a slug does: no hop, no squash, all of it is in its pictures, js/eight/demons.js dm_lemure)
    P.st = ST[P.style] || ST.slash;
    P.flap = G.Wings.has(S); P.up = G.Wings.up(S); P.lift = G.Wings.lift(S); // (wings of flesh or feather, not a machine's; an upright body; how much higher the flying frames are drawn)
    { const ff = (S.fly && S.fly[0]) || f, b2 = G.bboxOf ? G.bboxOf(ff.c) : { x0: 0, x1: ff.c.width, y0: 0, y1: ff.c.height }; // the body's middle (a wheeling turn turns about it)
      P.bcx = (b2.x0 + b2.x1) / 2 - ff.ax; P.bcy = ((b2.y0 != null ? b2.y0 : 0) + (b2.y1 != null ? b2.y1 : ff.c.height)) / 2 - ff.ay; P.blen = Math.max(4, b2.x1 - b2.x0);
      const fc = ff.face || { x: b2.x1 - 4, y: (b2.y0 || 0) + 6 }; P.hx = fc.x - ff.ax; P.hy = fc.y - ff.ay; // (its head...
      let ty = 0, tn = 0; try { const W = ff.c.width, Hh = ff.c.height, d = ff.c.getContext('2d').getImageData(0, 0, W, Hh).data; // ...and its tail's tip: the left-most columns
        for (let x = b2.x0; x <= Math.min(W - 1, b2.x0 + 2); x++) for (let y = 0; y < Hh; y++) if (d[(y * W + x) * 4 + 3] > 60) { ty += y; tn++; } } catch (e) {}
      P.tx = b2.x0 - ff.ax; P.ty = (tn ? ty / tn : ff.ay * 0.6) - ff.ay; }
    return P;
  }

  function state(u) {
    let m = u._mo;
    if (!m || m.spr !== u.spr) {
      const old = m;
      m = u._mo = { spr: u.spr, P: profile(u), ph: (u.anim || 0) * 1.7 + (u.x * 0.37 + u.y * 0.61) % 6.28,
        px: u.x, py: u.y, pa: u.alt + u.z, fwd: 0, vz: 0, mv: 0, lean: 0, face: u.face, turn: 0, since: 9, want: u.face, wantT: 0, spinA: 0, spinOn: false,
        swing: 0, sw0: 0, wAt: 0, ant: 0, land: 0, air: false, imp: 0, lastAnim: u.anim || 0, slammed: false,
        th: u.face < 0 ? Math.PI : 0, om: 0, hx: 0, hy: 0 }; // th: the heading as drawn (0 right, PI/2 down the field toward you, PI left, -PI/2 up it); om: how fast it is turning; hx, hy: smoothed velocity
      if (old) { m.face = old.face; m.ph = old.ph; m.since = old.since; m.th = old.th; m.om = old.om; m.hx = old.hx; m.hy = old.hy; }
    }
    return m;
  }

  // ---------- flight: how a winged body works the air ----------
  // Wings beat hard and deep to take off, climb and gather speed, ease as it gets going, then stop, spread, for a glide; it
  // sinks a little on the glide, beats a few times to win the height back, and glides again. Hovering, striking and breathing
  // it has to keep beating; dropping, it rides down on raised wings. The bigger the wings the slower and deeper the beat
  // (an imp whirrs ~3 a second, a grown dragon heaves about one). u._wp: the beat's phase in half beats (0.5 wings up, 1.5
  // down; it slows to a stop on the glide); F.w: where the wings stand (+1 up, -1 down). The body hangs from that beat:
  // F.y (px, + up) thrown up by each downstroke, sinking on the upstroke; F.sx (px, + ahead) shoved on by it; F.pr its nose
  // dipping into the downstroke, F.p the pitch of its path (nose up climbing, down in a dive). Neck, tail and legs answer a
  // moment later, in the picture itself (js/eight.js), and F.leg says how the legs are carried: 0 trailing
  // limp behind, 1 thrown forward (a strike, a landing), 2 dangling loose (climbing, hovering, turning hard).
  // What it is up to comes from the battle (battle.js u.fm: { k, p, at }): 'crouch' and 'leap' (a take-off), 'in', 'low', 'out',
  // 'round' (a diving pass and the turn after it), 'hover' (low, fighting), 'flare' (coming in to land)
  const fmOf = (u, B) => { const f = u.fm; return f && B && Math.abs((B.time || 0) - f.at) < 0.09 ? f : null; };
  function flight(u, m, P, sp, va, dt, B) {
    const L = P.blen, bt = (B && B.time) || 0, F = u._fl || (u._fl = { e: 1, g: 0, v: 0, acc: 0, n: 1 + Math.random(), t: 0, sag: 0, w: 0, wl: 0, y: 0, sx: 0, p: 0, pr: 0, d: 0, up: 0, leg: 0, lt: 0, fs: 0, k: '', sq: 0, vl: 0, sd: Math.random() * 100 });
    if (u._wp == null) u._wp = Math.random() * 2; dt = Math.min(dt, 0.1);
    const fm = fmOf(u, B), k = fm ? fm.k : '', q = fm ? fm.p : 0, flap = P.flap, hang = k === 'hover' || k === 'back'; // ('back': backing off up there, reared up on hard beats, its face to its foe)
    const air = u.alt > 6 || u.z > 6 || !!u.aloft, ks = (t) => 1 - Math.exp(-dt / t), sz = clamp(L / 60, 0.45, 2.4), Td = clamp(0.1 + 0.1 * sz, 0.13, 0.34); // (Td: how long one hard downstroke takes)
    const v0 = sp; sp /= Math.max(0.6, G.flapSurge ? G.flapSurge(u) : 1); F.v += (sp - F.v) * ks(0.12); F.vs = F.vs == null ? 0 : F.vs + (F.v - F.vs) * ks(0.7); F.acc = clamp((F.v - F.vs) * 2, 0, 1); // (its speed without the surge of each beat; acc: still gathering speed)
    if (!air) F.up = 0; else F.up += dt; // (time since it left the ground)
    if (k !== F.k) { // a new move: the beat falls in with it
      if (k === 'crouch') { F.g = 0; } else if (k === 'leap' || k === 'low') { u._wp = 0.5; F.fs = Td; F.t = 0; F.n = 3; if (k === 'leap' && flap) { wash(u, B, L, 1); F.up = 0; } } // the first downstroke is the hardest: it flings the body up off its legs, or out of the dive
      F.k = k; }
    if (F.down != null && F.down && !air && u.alt < 0.5 && u.z < 1 && flap) { F.sq = 1; dust(B, u.x, u.y, P.huge ? 8 : P.small ? 3 : 5); } F.down = air && u.alt < 9 && u.z < 1; if (F.sq > 0) F.sq = Math.max(0, F.sq - dt / (0.16 + 0.07 * sz)); // touching down: it gives at the knees
    const breath = u.channel && u.channel.id === 'breath', busy = u.swing > 0 || m.ant > 0.05 || !!u.channel || u.stun > 0 || !!u.grab || !!u.held || hang || k === 'low' || k === 'flare' || k === 'leap';
    const climb = clamp(va / 30, 0, 1), dive = k === 'in' ? clamp(1.25 - q, 0.25, 1) : k === 'crouch' ? 1 : 0, drop = Math.max(dive, k === 'flare' ? 0 : clamp((-va - 10) / 30, 0, 1)), f0 = clamp(3.7 * Math.pow(24 / L, 0.68), 0.8, 4.2);
    // how hard it is working, and whether it can afford to rest its wings
    const want = k === 'leap' || k === 'low' || k === 'flare' ? 1.6 : hang ? 1.35 : clamp((F.v > 0.45 ? 0.55 : 0.9) + climb * 0.8 + F.acc * 0.6 + (F.up < 1.3 ? 0.7 : 0), 0.4, 1.6); F.e += (want - F.e) * ks(want > F.e ? 0.1 : 0.5);
    const can = air && !busy && F.v > 0.4 && climb < 0.4 && F.acc < 0.45 && F.up > 0.9 && k !== 'out';
    if (can && F.t > 0) F.t -= dt; else if (F.t > 0) { F.t = 0; F.n = 2; }
    const gl = dive ? 1 : F.t > 0 ? 1 : drop > 0.3 && !busy ? drop : 0; F.g += (gl - F.g) * ks(k === 'crouch' ? 0.05 : gl > F.g ? 0.13 * sz + 0.05 : (k ? 0.03 : 0.09 * sz) + 0.03); if (F.fs > 0) F.g = Math.min(F.g, F.fs / Td * 0.5);
    // the beat: the downstroke drives, the upstroke takes its time
    const hb = u._wp % 2, down = hb > 0.5 && hb < 1.5, wob = 1 + 0.1 * Math.sin(bt * 0.8 + F.sd) + 0.05 * Math.sin(bt * 2.3 + F.sd * 1.7);
    const rate = F.fs > 0 ? 1 / Td : 2 * f0 * (0.62 + 0.42 * F.e) * wob * (down ? 1.18 : 0.87) * (breath ? 0.75 : 1) * (1 - 0.96 * F.g), p0 = u._wp; u._wp += rate * dt; if (F.fs > 0) F.fs -= dt;
    if (Math.floor((p0 + 0.5) / 2) !== Math.floor((u._wp + 0.5) / 2)) { if (can && --F.n <= 0) { F.t = (0.45 + 0.55 * sz) * (0.8 + 0.5 * Math.random()); F.n = Math.round(clamp(5.5 - 1.7 * sz, 2, 5) + Math.random() * 1.5); } } // (counted as the wings pass level on the way up: it spreads them there)
    if (flap && air && u.alt < 13 && u.z < 1 && F.g < 0.4 && Math.floor((p0 + 1) / 2) !== Math.floor((u._wp + 1) / 2)) wash(u, B, L, 0); // each downstroke this low blows the ground about
    const amp = Math.min(1.32, (0.76 + 0.3 * F.e) * (0.88 + 0.15 * sz)), hold = k === 'crouch' ? 1.2 : 0.22 + 0.5 * drop + 0.07 * Math.sin(bt * 1.9 + F.sd) + 0.04 * Math.sin(bt * 5.3 + F.sd);
    F.w = Math.sin(Math.PI * u._wp) * amp * (1 - F.g) + hold * F.g; F.wl += (F.w - F.wl) * ks(0.1 / f0 + 0.02);
    F.sag += (F.g - F.sag) * ks(0.35 * sz + 0.2);
    const wk = amp * (0.62 + 0.4 * F.e) * (1 - F.g), be = (d) => Math.cos(Math.PI * (u._wp - d)), on = air ? 1 : 0; // (wk: how hard this beat throws the body about)
    if (flap) {
      F.y = (clamp(L * 0.047, 1.7, 7) * wk * be(1.75) - clamp(L * 0.035, 0.8, 5.5) * F.sag * (dive ? 0 : 1)) * on; F.sx = clamp(L * 0.018, 0.6, 2.6) * wk * be(1.5) * on; F.pr = (P.up ? 0.035 : 0.05) * wk * be(1.1) * on; F.d = 0;
      // the pitch of its path: up into the climb, down into the dive, reared back to brake
      const spd = Math.max(20, u.speed || 20), path = Math.atan2(va, Math.max(45, v0 * spd)) * (P.up ? 0.62 : 0.7), big = clamp(1.15 - 0.12 * sz, 0.85, 1.1);
      let pt = clamp(-path * (P.up && path > 0 ? 0.45 : 1), -0.5, 0.52) * big; if (k === 'leap') pt = Math.min(pt, (P.up ? -0.12 : -0.42) * (1 - q * 0.6)); else if (k === 'low') pt = Math.min(pt, -0.12); else if (k === 'flare') pt = P.up ? -0.16 : -0.3; else if (hang) pt = P.up ? 0.04 : -0.13;
      if (u.channel && u.channel.id === 'breath') pt = clamp(pt, -0.12, 0.12); if (!air) pt = 0; F.p += (pt - F.p) * ks(k === 'leap' ? 0.035 : 0.05 + 0.035 * sz);
      // its legs: loose, and a moment late in everything (a turn or a stop swings them forward under it)
      F.vl += (F.v - F.vl) * ks(0.22); const reach = P.up ? k === 'flare' : k === 'flare' || k === 'low' || (k === 'in' && q > 0.45) || (k === 'hover' && (u.swing > 0 || m.ant > 0.3)) || !!u.snatch || (air && u.swing > 0 && u.alt < 12 && !u.channel && !u.def.ranged && u.atkVar !== 'jav'), l = reach ? 1 : P.up && (k === 'in' || k === 'low') ? 0 : /* (angels and fiends strike with their arms: their feet stream out behind) */ k === 'leap' || k === 'crouch' || hang || F.up < 0.55 || climb > 0.55 || F.vl < 0.38 || !!u.grab ? 2 : 0;
      if (F.lt > 0) F.lt -= dt; if (l !== F.leg && (F.lt <= 0 || l === 1)) { F.leg = l; F.lt = 0.22; }
    } else { F.y = clamp(L * 0.028, 1, 4.6) * amp * be(1.75) * (1 - F.g) - clamp(L * 0.035, 0.8, 5.5) * F.sag; F.d = clamp(L * 0.034, 1, 5.5) * (-F.wl * (1 - 0.6 * F.g) - 0.25 * climb + 0.2 * F.sag); } // (the goblins' machines rattle along as they always have)
  }
  // the wind of a hard downstroke near the ground: dust and leaves flung out in a ring (big: the leap of a take-off, + twigs)
  function wash(u, B, L, big) {
    if (!B || !B.parts || B.parts.length > 1200) return; const n = Math.round(clamp(L * 0.16, 5, 18) * (big ? 1.25 : 0.4)), v = (26 + L * 0.42) * (big ? 1 : 0.62), dc = B.T && B.T.dirtCol ? B.T.dirtCol() : [184, 160, 128], c1 = `rgb(${dc.map((q) => Math.min(255, q * 1.25 + 34) | 0).join()})`, gr = B.T && B.T.biome && B.T.biome.grass; // (blades of grass, flakes of snow or ash: whatever lies on this land)
    const a0 = Math.random() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283 + Math.random() * 0.3, c = Math.cos(a), s = Math.sin(a), r = (u.rad || 6) * 0.55, lf = gr && i % 4 === 1; // (a flat ring: half as deep as it is wide)
      B.parts.push({ k: 'p', x: u.x + c * r, y: u.y + s * r * 0.45, z: 1, vx: c * v * (0.75 + Math.random() * 0.5), vy: s * v * 0.42, vz: lf ? 22 + Math.random() * 22 : 3 + Math.random() * 8, life: (lf ? 0.9 : 0.35) + Math.random() * 0.35, c: lf ? gr[(i >> 2) % gr.length] : c1, s: lf ? 1 : big ? 3 : 2, g: lf ? 46 : 0, fade: 1, flat: 1 }); } // (flat: on the ground, drawn at its own depth: js/fx.js ringSlices)
  }
  // ---------- state: velocity, lean, turn, attack tracking, footfalls (battle clock) ----------
  function step(u, dt, B) {
    if (!(dt > 0) || !u.spr || !u.spr.walk) return;
    const m = state(u), P = m.P;
    const vx = (u.x - m.px) / dt, vy = (u.y - m.py) / dt, alt = u.alt + u.z, va = (alt - m.pa) / dt;
    m.px = u.x; m.py = u.y; m.pa = alt;
    const jump = Math.abs(vx) + Math.abs(vy) > 600; // teleports / summons: ignore the spike
    const spd = Math.max(20, u.speed || 20), k = 1 - Math.exp(-dt * 9);
    const fwd = jump ? 0 : clamp((vx * u.face) / spd, -1.2, 1.2), moving = (u.walkVis != null ? u.walkVis : u.moving) && !jump ? 1 : 0; // brief pauses keep the gait going
    if (u.spr.fly) flight(u, m, P, u.simV != null ? u.simV : jump ? 0 : Math.hypot(vx, vy) / spd, jump ? 0 : va, dt, B);
    const prevF = m.fwd; m.fwd += (fwd - m.fwd) * k; m.mv += (moving - m.mv) * (1 - Math.exp(-dt * 10));
    const acc = clamp((m.fwd - prevF) / dt, -6, 6);
    m.lean += (P.lean * (m.fwd > 0 ? m.fwd : m.fwd * 0.7) + acc * P.lean * 0.12 - m.lean) * (1 - Math.exp(-dt * 7));
    m.vz += ((jump ? 0 : va) - m.vz) * k;
    // spinning attacks (whirlwind, chain whirl, grave cleave): u.spinFor keeps the spin going; when it runs out the unit
    // finishes the turn it is in, so it comes out of the spin facing the way it should
    const TAU = Math.PI * 2, rate = u.spinRate || 16;
    // a tail whip (the tail sweep of dragons and other long-tailed beasts, battle.js sweepTry): coil, a half turn away so the
    // tail lashes round in front, and back again. u.tailWhip counts down; m.tw0 is its full length
    if (u.tailWhip > 0) { if (!m.twOn) { m.twOn = true; m.tw0 = u.tailWhip; m.turn = 0; } u.tailWhip -= dt; } else if (m.twOn) { m.twOn = false; m.face = u.face; m.want = u.face; m.since = 0; }
    // a death roll (the crocodile, and the victim in its jaws): the body turns over and over about its own long axis, like a
    // sausage on a roller; when it runs out it finishes the turn it is in, right way up
    { const rr = u.rollRate || 11; if (u.rollFor > 0) { if (!m.rollOn) { m.rollOn = true; m.rollA = 0; } u.rollFor -= dt; m.rollA += rr * dt; }
      else if (m.rollOn) { const goal = Math.ceil(m.rollA / TAU - 1e-6) * TAU; if (m.rollA + rr * dt >= goal) { m.rollOn = false; m.rollA = 0; } else m.rollA += rr * dt; } }
    if (u.spinFor > 0) { if (!m.spinOn) { m.spinOn = true; m.spinA = 0; m.turn = 0; } u.spinFor -= dt; m.spinA += rate * dt; }
    else if (m.spinOn) {
      const goal = u.face === m.face ? Math.ceil(m.spinA / TAU) * TAU : (Math.floor(m.spinA / TAU) + (m.spinA % TAU < Math.PI ? 0.5 : 1.5)) * TAU;
      if (m.spinA + rate * dt >= goal) { m.spinOn = false; m.spinA = 0; m.face = u.face; m.want = u.face; m.since = 0; } else m.spinA += rate * dt;
    }
    // turning: a real turn, not a mirror flip. The body narrows through the middle with ease in / out, crouches a little
    // and leans into the new way. The DRAWN facing also waits out brief twitches (a target straight above or below):
    // a new facing must hold for a moment, and turns are spaced out, unless the unit is striking that way right now
    m.since += dt;
    const bv = bankOf(u, B);
    if (bv && (u.alt > 6 || u.z > 6) && u.spr.fly) { m.face = bv.p < 0.5 ? bv.from : -bv.from; m.turn = 0; m.want = m.face; m.wantT = 0; m.since = 0; } // a breather wheeling round (battle.js breathPass): it draws the turn itself
    else if (!m.spinOn && !m.twOn && u.face !== m.face && !(u.aoe && u._ao && u.swing > 0 && u._ao.t > 0.03 && (!u.channel || u.channel.aoe))) {
      if (m.want !== u.face) { m.want = u.face; m.wantT = 0; } else m.wantT += dt;
      const now = u.swing > m.swing + 0.02 || !!u.grab || !!u.channel || u.blockT > 0;
      if (now || (m.wantT >= 0.06 && m.since >= 0.22)) {
        m.face = u.face; m.since = 0;
        if ((P.heavy || P.huge) && u.alt + u.z < 2 && B) dust(B, u.x, u.y, P.huge ? 4 : 2); // a heavy pivot scuffs the dirt
      }
    } else { m.want = m.face; m.wantT = 0; }
    heading(u, m, P, dt, B, vx, vy, jump);
    // attacks: a fresh swing starts when u.swing jumps up
    if (u.swing > m.swing + 0.02) { m.sw0 = u.swing; m.wAt = m.ant; m.slammed = false;
      // big units with alternate attacks: about half their swings use one (bite / claw / tail, smash / sweep...), never the same one three times running
      const V = u.spr.atkV; let mv; if (u.aoe) u.atkVar = u.club && u.aoe === 'sweep' ? 'sweep' : null; else if (u.castVar) u.atkVar = u.castVar; else if (G.Moves && !u.club && !u.lift && !u.unarmed && (mv = G.Moves.pick(u, B)) !== undefined) u.atkVar = mv || null; /* (js/moves.js: the blow that suits the moment) */ else if (V) { const ks = Object.keys(V).filter((k) => !CASTV[k]); /* (castVar: the pose its ability calls for; CASTV: kept for abilities) */ let v = Math.random() < 0.45 ? null : ks[(Math.random() * ks.length) | 0];
        if (v === m.v1 && v === m.v2) v = v ? null : ks[(Math.random() * ks.length) | 0]; m.v2 = m.v1; m.v1 = v; u.atkVar = v; } }
    m.swing = u.swing;
    // anticipation: lean into the wind-up while the next basic attack is about to land
    const t = u.tgt; let want = 0;
    if (t && t.alive && u.swing <= 0 && !u.channel && !(u.stun > 0) && u.atkT > 0 && u.atkT < P.ant) {
      const d = Math.hypot(t.x - u.x, t.y - u.y), reach = (u.range || 0) + (u.rad || 0) + (t.rad || 0);
      if (d <= reach * 1.02) want = smooth(1 - u.atkT / P.ant);
    }
    m.ant += (want - m.ant) * (1 - Math.exp(-dt * 30));
    // heavy slam lands: shake + dust for big hitters
    if (u.swing > 0 && m.sw0 > 0 && !m.slammed && !u.aoe && (u.atkVar ? (VST[u.atkVar] || {}).slam : P.st.slam)) {
      const p = 1 - u.swing / m.sw0;
      if (p >= P.st.ps) { m.slammed = true; if (P.huge || P.heavy) { if (P.shake) B.shake = Math.max(B.shake || 0, P.shake * 1.5); dust(B, u.x + u.face * (u.rad || 6) * 0.8, u.y, P.huge ? 5 : 3); } }
    }
    // landing from a knock-up or leap
    const inAir = u.z > 2 && !(u.alt > 6);
    if (m.air && !inAir) m.land = 1;
    m.air = inAir; if (m.land > 0) m.land = Math.max(0, m.land - dt / 0.18);
    // footfalls: heavy walkers stomp (squash, dust, a tiny shake for the giants)
    if (m.imp > 0) m.imp = Math.max(0, m.imp - dt / 0.16);
    const a = u.anim || 0;
    if (P.stomp && u.moving && alt < 2 && Math.floor((a + 1) / 2) !== Math.floor((m.lastAnim + 1) / 2)) { // crossed an odd frame: a foot lands
      m.imp = 1; if (P.shake) B.shake = Math.max(B.shake || 0, P.shake); if (P.huge) dust(B, u.x - u.face * 3, u.y, 2);
    }
    if (P.hop) { // a hop lands as the cycle wraps: a puff of dust and the base board's print
      const q = (((a % 4) + 4) % 4) / 4, pq = m.hq == null ? q : m.hq; m.hq = q;
      if (u.moving && alt < 2 && pq > 0.7 && q < 0.3) { dust(B, u.x, u.y, P.small ? 2 : 3);
        const f = u.foot || [4, 'box']; if (B && B.T && B.T.footstep) B.T.footstep(u.x, u.y, Math.atan2(u.mvy || 0, u.mvx || u.face), f[0], f[1], 1, false, !G.heavyTread || G.heavyTread(u)); }
    }
    m.lastAnim = a;
  }
  // ---------- the heading: which way the body points, all the way round ----------
  // On the move it points along its path; fighting, at its foe; at rest it comes back to the side view. The side (left or
  // right) is the settled facing above. It turns like a body: it gathers speed, is slowed by its size, and swings through
  // the views in between (toward you, unless it is already headed away), never a flip.
  const TAU2 = Math.PI * 2, wrap = (a) => { a = (a + Math.PI) % TAU2; return (a < 0 ? a + TAU2 : a) - Math.PI; };
  function heading(u, m, P, dt, B, vx, vy, jump) {
    const kv = 1 - Math.exp(-dt * 7); if (!jump) { m.hx += (vx - m.hx) * kv; m.hy += (vy - m.hy) * kv; }
    const sp = Math.hypot(m.hx, m.hy), t = u._look || (u.pullA && u.pullA.to) || (u.tgt && u.tgt.alive ? u.tgt : null), st = u.status || {}; // (_look: a spot it keeps its face on while it does something there: the Gorgebloom)
    let psi = 0, along = m.hx * m.face; // (along: moving the way it faces? A unit backing off keeps its eyes on its foe)
    const strike = u.swing > 0 || !!u.channel || !!u.throwA || !!u.pullA, fight = t && (strike || m.ant > 0.1 || !u.moving);
    if (sp > 6 && u.moving && (!strike || (u.sw && u.sw.k === 'pass')) && (along > -4 || !t) && !(t && B && u._eyes > B.time)) psi = Math.atan2(m.hy * 2.2, Math.abs(m.hx) + 0.001);
    else if (fight || (sp > 6 && t)) { const rt = u.def.rooted, dx = Math.max(Math.abs(t.x - u.x), rt ? 14 : 1), dy = (t.y - u.y) * (rt && t.y < u.y ? 0.45 : 1), d = Math.hypot(dx, dy); /* (a rooted one turns its back on you only for what stands well behind it) */ psi = d < 500 ? Math.atan2(dy * 1.5, dx) : 0; }
    if (u.def.noTurn || u.def.holeFight || m.rollOn || st.frozen > 0) psi = 0;
    const hm = G.Eight.on(u) ? Math.PI / 2 : 0;
    const lim = u.channel && u.channel.id === 'breath' && !u.bankV ? Math.min(hm, 0.35) : hm; // (breathing, it holds its line so the flame stays at its jaws)
    psi = clamp(psi, -lim, lim);
    if (u.aoe && u._ao && u.swing > 0 && !m.spinOn && (!u.channel || u.channel.aoe)) { if (m.aoN !== u._ao) { m.aoN = u._ao; m.aoP = psi; } psi = m.aoP; } // (a blow that hits all around goes through the way it began: battle.js aoe)
    m.psiT = m.psiT == null ? psi : m.psiT + (psi - m.psiT) * (1 - Math.exp(-dt * 10)); // (small changes of course ease in)
    if (st.frozen > 0) return;
    const free = u.sw && u.aloft && P.flap && (u.sw.ph === 'round' || u.sw.ph === 'out' || u.sw.k === 'pass') && sp > 10 && hm > 1.5; // (on its passes a flyer points where it flies, all the way round its turns)
    const goal = free ? Math.atan2(m.hy * 2.2, m.hx) : m.face < 0 ? Math.PI - m.psiT : m.psiT; let d = wrap(goal - m.th);
    if (Math.abs(d) > 2.2) { const up = Math.sin(m.th) + Math.sin(goal) < -0.35, dn = wrap(goal - m.th), via = Math.sin(m.th + dn / 2); if ((via < 0) !== up) d = dn > 0 ? dn - TAU2 : dn + TAU2; } // an about-turn swings toward you, or away when it is headed up the field
    if (Math.abs(d) > 2.2 && !m.big) { m.big = d > 0 ? 1 : -1; if ((P.heavy || P.huge) && u.alt + u.z < 2 && B) dust(B, u.x, u.y, P.huge ? 4 : 2); } // a heavy pivot scuffs the dirt
    if (m.big) { if (Math.abs(d) < 0.5) m.big = 0; else if (Math.sign(d) !== m.big && Math.abs(d) > 2.2) d += m.big * TAU2; } // (it finishes a turn the way it began it)
    const vmax = (Math.PI / P.turnT) * (free ? 1.7 : 1.25), want = clamp(d * 11, -vmax, vmax); m.om += (want - m.om) * (1 - Math.exp(-dt * 26)); // (quick to answer, no wobble)
    const step = m.om * dt; m.th = wrap(Math.abs(step) >= Math.abs(d) && step * d > 0 ? m.th + d : m.th + step);
  }
  // frozen solid or of stone nothing of this goes on (js/battle.js holdStill): it only keeps up with where it is. One that fell gets up from its knees afterwards; a spin or a roll it was in the middle of runs out meanwhile
  function hold(u, dt) { if (!u.spr || !u.spr.walk) return; const m = state(u), F = u._fl; m.px = u.x; m.py = u.y; m.pa = u.alt + u.z; m.air = false; m.land = 0; if (F) { F.down = false; F.up = 0; if (u.grounded > 0 && m.P.flap) F.sq = 1; } if (u.rollFor > 0) u.rollFor -= dt; if (u.spinFor > 0) u.spinFor -= dt; }
  // the heading drawn right now, as [facing, 0, heading]: a spin, a tail whip and a breather's wheel-round turn the same body
  const HD = [1, 0, null]; // ([2]: the heading itself, for js/eight.js)
  function headOf(u, B) {
    const m = u._mo; if (!m || m.spr !== u.spr || m.rollOn) { HD[2] = null; HD[0] = m && m.spr === u.spr && m.face ? m.face : u.face; HD[1] = 0; return HD; }
    let th = m.th; const base = m.face < 0 ? Math.PI : 0, bv = bankOf(u, B);
    if (m.spinOn) th = base + m.spinA * (m.face < 0 ? -1 : 1);
    else if (m.twOn && m.tw0 > 0) { const TW = twOf(u), p = clamp(1 - Math.max(0, u.tailWhip) / m.tw0, 0, 1), e = p < TW[0] ? 0 : p < TW[1] ? smooth((p - TW[0]) / (TW[1] - TW[0])) : 1 + smooth((p - TW[1]) / (1 - TW[1])); th = m.th - Math.PI * e * (Math.cos(m.th) < 0 ? -1 : 1); }
    else if (bv && (u.alt > 6 || u.z > 6) && u.spr.fly) { const p = clamp(bv.p, 0, 1), b0 = bv.from < 0 ? Math.PI : 0; th = b0 + smooth(p) * Math.PI * (bv.from < 0 ? -1 : 1); }
    HD[2] = th; const c = Math.cos(th); HD[0] = G.Eight.on(u) ? G.Eight.WAYS[G.Eight.wayOf(u, th)][1] : c >= 0 ? 1 : -1; return HD;
  }
  function dust(B, x, y, n) {
    if (!B || !B.parts) return;
    for (let i = 0; i < n && B.parts.length < 1400; i++) B.parts.push({ k: 'p', x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 3, z: 1, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 8, vz: 6 + Math.random() * 12, life: 0.45 + Math.random() * 0.35, c: '#b8a080', s: 2, g: 0, fade: 1 });
  }

  // a flying breather banking round between strafing runs (battle.js breathPass sets u.bankV each frame of the turn)
  const bankOf = (u, B) => { const bv = u.bankV; return bv && u.alive !== false && (!B || B.time == null || Math.abs(B.time - bv.at) < 0.1) ? bv : null; };
  // ---------- pose: a pure read of the state ----------
  const O = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, q: 0, mir: 0, mirY: 0, mirS: 0, rollS: null, hc: 0 }; // mir: how strongly a mirrored twin shows (a body seen front-on mid-turn); mirY/rollS/hc: a death roll
  // THROWN (js/battle.js grabThrow, api.toss): over and over he goes, head first the way he was flung, from just as he was seen in the hand; he comes down flat, lies there, and picks himself up while he is still dazed.
  // u._fg: { t0, T: how long the flight takes, dir, a0, a1: turned so far (rad, + head ahead) as he leaves and as he lands, ox, oy: how far from his place he is seen as he leaves, l: when he landed }
  // n: how many turns (else by how long he is in the air), lie: 1: he comes down flat, whoever threw him (else only if u.tossBy says so; the others come down on their feet)
  G.tumble = (B, v, u, g, n, lie) => { const hc = (v.spr.h || 20) * 0.45, z = Math.max(1, v.z), T = Math.max(0.12, (v.vz + Math.sqrt(v.vz * v.vz + 640 * z)) / 320), a0 = g && g.ma != null ? g.ma : g ? 1.1 : 0, ox = g && g.mx != null ? g.mx - v.x : 0, oy = g && g.my != null ? g.my - (v.y - z - hc) : 0, far = Math.abs(ox) + Math.abs(oy) > (u && u.spr ? u.spr.h : 40);
    return { t0: B.time, T, dir: Math.sign(v.vx) || (g && g.face) || 1, a0, a1: Math.PI * (n != null ? n * 2 + 0.5 : T < 0.26 ? 0.5 : T > 0.75 && v.spr.h < 26 ? 4.5 : 2.5), lie: lie ? 1 : 0, S: 0, ox: far ? 0 : ox, oy: far ? 0 : oy, l: null }; };
  function tumbling(u, F, bt, B) { // -> true: it is all of his pose
    const t = bt - F.t0, hc = (u.spr.h || 20) * 0.45, w = Math.min(hc, (u.rad || 6) * 0.55); let a, py, ox = 0, oy = 0;
    if (F.l != null && !u.stun && bt - F.l > 0.03) { u._fg = null; return false; }
    if (F.l == null) { if (t > F.T + 0.6 || t < -0.1) { u._fg = null; return false; } const e = clamp(t / F.T, 0, 1), flat = u.tossBy || F.lie, a1 = flat ? F.a1 : F.a1 - Math.PI / 2, k = 1 - smooth(clamp(t / Math.min(0.16, F.T * 0.45), 0, 1)); a = F.a0 + (a1 - F.a0) * e; py = flat ? w + (hc - w) * clamp(u.z / hc, 0, 1) : hc; ox = F.ox * k; oy = F.oy * k; }
    else { const L = G.FLING, q = bt - F.l; if (!F.S && (u.stun > 0.05 || q > 0.05)) F.S = clamp((u.stun || 0) * 0.9 / (L.lie + L.up), 0.2, 1); const r = (q / (F.S || 1) - L.lie) / L.up; if (r >= 1 || (F.S && !(u.stun > 0)) || u.z > 3 || q < 0) /* (S: up again within the time he is dazed) */ { u._fg = null; return false; } const s = smooth(clamp(r, 0, 1)); a = Math.PI / 2 * (1 - s); py = w + (hc - w) * s + (q < 0.13 ? 2.4 * Math.sin(Math.PI * q / 0.13) : 0); }
    const sx = headOf(u, B)[0], rr = a * F.dir * sx; O.rot = rr; O.dx = Math.round(ox * sx - hc * Math.sin(rr)); O.dy = Math.round(oy - py + hc * Math.cos(rr)); O.tum = 1; return true; }
  function pose(u, time, B) {
    const m = u._mo; if (!m || !u.spr || m.spr !== u.spr) return Z; const PC = G.stillPic(u); if (PC) return PC.M; // (frozen solid or of stone: it holds its pose, js/fx.js G.still)
    const P = m.P, st = u.status || {}, bt = (B && B.time) || time || 0;
    O.dx = 0; O.dy = 0; O.rot = 0; O.sx = 1; O.sy = 1; O.mirY = 0; O.rollS = null; O.br = 0; O.tum = 0;
    if (u._fg) { if (u.held || !u.alive || st.frozen > 0) u._fg = null; else if (tumbling(u, u._fg, bt, B)) return O; }
    if (st.frozen > 0 || u.def.rooted) return O; // frozen before it was ever seen: no motion at all (nor for what is rooted to the ground: its pictures move by themselves)
    const alt = u.alt + u.z, flying = (u.alt > 6 || u.z > 6 || u.aloft) && u.spr.fly, a = u.anim || 0;
    const mv = m.mv, idle = 1 - Math.max(mv, u.swing > 0 ? 1 : 0, m.ant);
    if (flying && P.flap && u._fl) { // hung from its wings: thrown up and on by each downstroke, sinking between; its nose follows its path
      const F = u._fl, fm = fmOf(u, B); O.rot = clamp(m.fwd, -1, 1) * (P.huge ? 0.04 : 0.06) + F.p + F.pr + 0.03 * F.g; O.dy = -F.y; O.dx = F.sx;
      if (P.lift) O.dy += P.lift * clamp(1 - alt / 17, 0, 1); // (low down it is drawn as low as it stands, so its feet reach what it strikes)
      if (fm && fm.k === 'crouch') { const e = smooth(clamp(fm.p * 1.5, 0, 1)); O.sy *= 1 - 0.13 * e; O.sx *= 1 + 0.06 * e; O.rot = 0.05 * e; } // wings flung up, body gathered under them
      else if (fm && fm.k === 'leap') { const e = 1 - fm.p; O.sy *= 1 + 0.08 * e; O.sx *= 1 - 0.04 * e; } // flung up at full stretch
      const c = Math.cos(O.rot), s = Math.sin(O.rot), low = fm && (fm.k === 'crouch' || fm.k === 'leap') ? (fm.k === 'crouch' ? 1 : 1 - fm.p) : 0, py = P.bcy * (1 - low); O.dx += P.bcx - (P.bcx * c - py * s); O.dy += py - (P.bcx * s + py * c); // (it pitches about its middle, off the ground from its feet)
    } else if (flying) { // bank with speed, pitch with climb / dive, bob with the wingbeat
      const big = P.huge;
      O.rot = clamp(m.fwd, -1, 1) * (big ? 0.05 : 0.08) + clamp(-m.vz / 140, -0.12, 0.12);
      const F = u._fl; O.dy = F ? -F.y : -Math.sin(Math.PI * G.wingPhase(u, time)) * (big ? 2 : 1.5); // the body heaves with each beat, its ends swinging after it
      if (F) O.rot += 0.03 * F.g - 0.05 * clamp(F.e - 1, 0, 0.5); // nose a touch down on the glide, up while it labours
    } else if (u.z > 2 && !(u.alt > 6)) { // knocked up or leaping: tip with the throw
      O.rot = clamp((u.vx || 0) * u.face * 0.0016, -0.35, 0.35);
    } else {
      // gait
      if (mv > 0.02) {
        const c = Math.cos(Math.PI * a), s = Math.sin(Math.PI * a);
        switch (P.body) {
          case 'blob': {
            if (P.hop) { // one hop per cycle: land and squash (q 0), rest, crouch, spring at q 0.4, fly a low arc, land again at q 1.
              // The box really covers the ground only while it's in the air: drawn, it lags the unit's true (steady) position
              // on the ground and catches up in flight (dx = L * (flown - q)), so the hops don't skate
              const H = P.hop, q = (((a % 4) + 4) % 4) / 4, TO = 0.4; let fl = 0, dy = 0, sx = 1, sy = 1, rot = 0;
              if (q < TO) { if (q < 0.12) { const k = 1 - q / 0.12; sy -= 0.17 * k; sx += 0.13 * k; } else if (q > 0.22) { const k = smooth((q - 0.22) / (TO - 0.22)); sy -= 0.15 * k; sx += 0.11 * k; } }
              else { const s2 = (q - TO) / (1 - TO); fl = s2; dy = -H.H * 4 * s2 * (1 - s2); const st2 = s2 < 0.5 ? 1 - s2 * 2 : (s2 - 0.5); sy += 0.1 * st2; sx -= 0.07 * st2; rot = -0.1 * Math.sin(2 * Math.PI * s2); }
              O.dx += H.L * (fl - q) * mv; O.dy += dy * mv; O.sx *= 1 + (sx - 1) * mv; O.sy *= 1 + (sy - 1) * mv; O.rot += rot * mv; break;
            }
            if (P.crawl) break;
            const hop = Math.abs(Math.sin(Math.PI * a / 2)), land = Math.pow(1 - hop, 4); O.dy -= hop * P.bob * mv; O.sy *= 1 - 0.1 * land * mv; O.sx *= 1 + 0.08 * land * mv; break; }
          case 'serpent': O.sx *= 1 + 0.045 * s * mv; O.sy *= 1 - 0.04 * s * mv; O.dx += s * 1.2 * mv; break;
          case 'spirit': O.dy -= (0.5 + 0.5 * c) * mv; O.sx *= 1 + 0.03 * mv; break;
          default: O.dy -= P.bob * (0.5 + 0.5 * c) * mv; // up on the passing frames (0, 2), down on the strides (1, 3)
        }
        if (P.rock) O.rot += P.rock * s * mv;
        if (P.stomp && m.imp > 0) { const q = m.imp * m.imp; O.sy *= 1 - 0.05 * q; O.sx *= 1 + 0.035 * q; }
      }
      O.rot += m.lean * P.rk;
      { const F = u._fl; if (F && P.flap) { const fm = fmOf(u, B); if (fm && fm.k === 'crouch') { const e = smooth(clamp(fm.p * 2, 0, 1)); O.sy *= 1 - 0.13 * e; O.sx *= 1 + 0.06 * e; O.rot += 0.05 * e; } else if (F.sq > 0) { const e = F.sq * F.sq; O.sy *= 1 - 0.14 * e; O.sx *= 1 + 0.08 * e; O.rot += 0.05 * e; } } } // gathering for the jump; or giving at the knees as it lands
      // breathing / drifting when idle, each unit on its own phase
      if (idle > 0.01) {
        if (P.ghost && !u.hover) { O.rot += 0.03 * Math.sin(bt * 1.7 + m.ph) * idle; O.dy -= Math.round((0.5 + 0.5 * Math.sin(bt * 2 + m.ph)) * 1.4) * idle; }
        const b0 = Math.sin(bt * P.breath + m.ph) * idle, b = b0 * P.bAmp; O.sy *= 1 + b; O.sx *= 1 - b * 0.5; O.br = b0;
      }
    }
    // hover drift for floating casters (the vertical bob already lives in drawUnit)
    if (u.hover && !flying) O.rot += 0.025 * Math.sin(bt * 1.3 + m.ph);
    // dazed / channelling
    if (u.stun > 0 && !(st.frozen > 0)) { O.rot += 0.06 * Math.sin(bt * 9 + m.ph); O.dx += Math.sin(bt * 9 + m.ph) * 0.8; }
    if (u.channel) O.rot += 0.04 * P.rk + 0.015 * Math.sin(bt * 40);
    // attack: wind-up while the blow is coming, snap to the strike, ease back
    const S = (u.atkVar && u.swing > 0 && (VST[u.atkVar] || (G.Moves && ST[G.Moves.style(u)]))) || (u.def.hybrid && u.swingKind ? ST[u.swingKind === 'shot' ? 'cast' : 'slash'] : P.st), tk = P.tk, rk = P.rk; // a hybrid moves like whichever attack it just made
    let w = 0, sk = 0; const ao = u.swing > 0 && u.aoe && u._ao ? u._ao : null;
    if (ao) { const h = Math.max(0.01, ao.hit), q = ao.t / h; if (q < 1) { w = Math.max(m.wAt * (1 - q), smooth(clamp(q / 0.45, 0, 1))) * (q > 0.82 ? clamp((1 - q) / 0.18, 0, 1) : 1); sk = q > 0.82 ? clamp((q - 0.82) / 0.18, 0, 1) : 0; } else sk = 1 - smooth(clamp((ao.t - ao.hit) / Math.max(0.01, ao.end - ao.hit), 0, 1)); }
    else if (u.swing > 0 && m.sw0 > 0) {
      const p = clamp(1 - u.swing / m.sw0, 0, 1);
      if (p < S.ps) { const q = ease(p / S.ps); w = m.wAt * (1 - q); sk = q; }
      else { sk = 1 - smooth((p - S.ps) / (1 - S.ps)); }
      if (S.wob && p > S.ps) O.rot += 0.06 * Math.sin((p - S.ps) / (1 - S.ps) * Math.PI * 3) * rk;
    } else w = m.ant;
    if ((w > 0 || sk > 0) && !u._own && !u.def.blow) { // (_own: its pictures carry all of the blow, over feet that stay where they are: the Balor; and whoever's def says how long his blow takes)
      const AS = ao ? AST[u.aoe] || S : S, W = AS.W, X = AS.S;
      O.dx += (W[0] * w + X[0] * sk) * tk; O.dy += (W[1] * w + X[1] * sk) * tk; O.rot += (W[2] * w + X[2] * sk) * rk;
      O.sx *= 1 + (W[3] - 1) * w + (X[3] - 1) * sk; O.sy *= 1 + (W[4] - 1) * w + (X[4] - 1) * sk;
    }
    // a throw (battle.js throwAct): lean back into the windup (a stoop for the rock first, or a beast's nose down to it),
    // snap forward through the release, ease back
    if (u.throwA && !(u.throwA.done && (u.swing > 0 || u.moving))) { const A = u.throwA, t = A.t, T1 = A.T1;
      const w = t < T1 ? ease(Math.min(1, t / T1)) : Math.max(0, 1 - (t - T1) / 0.06), r = t < T1 ? 0 : t < T1 + 0.07 ? (t - T1) / 0.07 : Math.max(0, 1 - (t - T1 - 0.07) / Math.max(0.05, A.T2 - 0.07));
      if (A.style === 'head') { O.rot += (0.16 * w - 0.22 * r) * rk; O.dx += (0.8 * w + 1.6 * r) * tk; O.sy *= 1 - 0.05 * w + 0.04 * r; }
      else { let st = 0, wb = w; if (A.style === 'scoop' && t < T1) { const k = t / T1; st = k < 0.4 ? Math.sin(Math.PI * 0.5 * k / 0.4) : Math.max(0, 1 - (k - 0.4) / 0.2); wb = k < 0.4 ? 0 : ease((k - 0.4) / 0.6); }
        const lb = u.spr && u.spr.throw ? 0.07 : 0.13; O.rot += (0.26 * st - lb * wb + 0.16 * r) * rk; O.dy += 1.5 * st; O.dx += (-1.6 * wb + 2.8 * r) * tk; O.sy *= 1 - 0.06 * st + 0.03 * wb - 0.02 * r; O.sx *= 1 + 0.03 * r; }
    }
    // its own weapon taken back out of somebody (battle.js pullTick): it bends in over the hilt, throws its weight back, twice, and staggers upright with it
    if (u.pullA) { const A = u.pullA, q = A.t / A.T1, dn = A.v ? 1 : 1.7, jerk = q < 0.35 ? 0 : q < 0.6 ? Math.sin(Math.PI * (q - 0.35) / 0.25) * 0.6 : q < 0.75 ? 0 : (q - 0.75) / 0.25, e = smooth(Math.min(1, q / 0.3)), o = A.done ? Math.max(0, 1 - (A.t - A.T1) / Math.max(0.01, A.T2)) : 0;
      if (!A.done) { O.rot += (0.2 * dn * e - 0.24 * jerk) * rk; O.dx += (2.4 * e - 3 * jerk) * tk; O.dy += 1.2 * dn * e; O.sy *= 1 - 0.05 * dn * e; } else { O.rot -= 0.14 * o * rk; O.dx -= 2 * o * tk; O.sy *= 1 + 0.03 * o; } }
    // a shot slams into the raised shield: rock back a pixel or two and lean away from it
    if (u.blockK > 0) { const q = u.blockK * u.blockK; O.dx -= 1.6 * q * tk; O.rot -= 0.07 * q * rk; }
    // landing squash
    if (m.land > 0) { const q = m.land; O.sy *= 1 - 0.12 * q; O.sx *= 1 + 0.08 * q; }
    // spinning: the body turns all the way round, again and again (cos of the spin angle across, never a flat card),
    // leaning into the spin and bobbing a pixel each half turn
    if (m.spinOn) { O.rot += 0.06 * P.rk; O.dy -= Math.abs(Math.sin(m.spinA)); }
    // tail whip: coil down and back (squash), whip round half a turn so the tail lashes past in front (stretch, lean into
    // it), then come back round to face the foe. Never a full flat spin
    else if (m.twOn && m.tw0 > 0) { const TW = twOf(u), p = clamp(1 - Math.max(0, u.tailWhip) / m.tw0, 0, 1);
      if (p < TW[0]) { const e = smooth(p / TW[0]); O.sy *= 1 - 0.09 * e; O.sx *= 1 + 0.07 * e; O.dy += 1.6 * e; O.rot -= 0.08 * e * P.rk; O.dx -= 1.6 * e * P.tk; }
      else if (p < TW[1]) { const e = smooth((p - TW[0]) / (TW[1] - TW[0])), s2 = Math.sin(Math.PI * e);
        O.sx *= 1 + 0.08 * s2; O.sy *= 1 - 0.05 * s2; O.rot += 0.12 * s2 * P.rk; O.dy += 1.2 * (1 - e); }
      else { const e = smooth((p - TW[1]) / (1 - TW[1])), s2 = Math.sin(Math.PI * e); O.sy *= 1 + 0.04 * s2; O.dy -= 1.2 * s2; O.rot -= 0.05 * s2 * P.rk; }
    }
    // turning hard: a little crouch
    else { const s2 = clamp(Math.abs(m.om) / (Math.PI / P.turnT), 0, 1); O.sy *= 1 - 0.035 * s2; O.dy += 0.8 * s2; }
    // death roll: turned about the long (head-to-tail) axis. Right way up -> the belly faces you (squashed, pale) -> upside
    // down (legs on top) -> the back faces you (squashed, dark) -> right way up. It turns about the middle of the body
    // and never thins to a card: a faint flipped twin fills it in at the quarter turns
    if (m.rollOn) { const ca = Math.cos(m.rollA), s = (ca < 0 ? -1 : 1) * (0.62 + 0.38 * Math.abs(ca)), hc = (u.spr.h || 20) * 0.42; // (seen from below or above a body is about as deep as it is tall)
      O.sy *= s; O.dy -= hc * (1 - s); O.mirY = clamp(1 - Math.abs(ca) / 0.5, 0, 1) * 0.45; O.rollS = Math.sin(m.rollA); O.hc = hc; O.dy -= 0.6 * Math.abs(Math.sin(m.rollA * 2)); }
    // wheeling round (a flying breather's turn between strafing runs): it banks round on beating wings, rising a little over the top
    const bv = bankOf(u, B);
    if (bv && flying) { const p = clamp(bv.p, 0, 1), s2 = Math.sin(Math.PI * p); O.dy -= clamp(P.blen * 0.07, 3, 9) * s2; O.rot -= 0.1 * Math.sin(TAU2 * p); }
    if (u._bdy) O.dy += u._bdy; // (how far below its height it is seen: the Balor springing and landing, js/eight/demons.js)
    O.dx = Math.round(O.dx); O.dy = Math.round(O.dy);
    return O;
  }

  // frame-local point (relative to the feet anchor, unit facing right) -> through the pose -> local offset again
  const XY = [0, 0];
  function xf(u, lx, ly, time, B) {
    const p = pose(u, time, B); if (p === Z) { XY[0] = lx; XY[1] = ly; return XY; }
    const x = lx * p.sx, y = ly * p.sy, c = Math.cos(p.rot), s = Math.sin(p.rot);
    XY[0] = p.dx + x * c - y * s; XY[1] = p.dy + x * s + y * c; return XY;
  }
  // a world point on the unit's body (e.g. an ability's hand anchor) moved with the pose
  function hand(u, wx, wy) {
    const B = u._mo && u._mo.B, X = Math.round(u.x), Y = Math.round(u.y - u.alt - u.z);
    const vf = faceOf(u), [lx, ly] = xf(u, (wx - X) * vf, wy - Y, B ? B.time : 0, B);
    return [X + lx * vf, Y + ly];
  }
  // dx, dy: the way it went, when known: a unit with its own measured stride (js/gait.js) steps by just the ground it covers
  // along the way it is drawn facing, backward when it backs off
  function animStep(u, md, dt, dx, dy, B, cyc) { // (cyc: reckoned for another stride than its pictures': js/gait.js rule)
    if (!(dt > 0) || !(md >= 0)) return 0; // the first frame can carry a negative dt
    const m = state(u), P = m.P; if (P.gait) { const f = (dx != null ? G.Gait.along(u, dx, dy, B) : md) * 4 / (cyc || P.cyc); return clamp(f, -dt * 18, dt * 18); }
    const fr = (md * 4) / P.cyc; return clamp(fr, dt * 1.5, dt * 14);
  }

  // the facing as DRAWN (it lags the logical facing through a turn and while a twitch settles) and the spin angle (or null)
  function faceOf(u) { const m = u._mo; return m && m.spr === u.spr && m.face ? headOf(u, m.B)[0] : u.face; }
  const spinOf = (u) => { const m = u._mo; return m && m.spinOn && m.spr === u.spr ? m.spinA : null; };
  const TW = [0.26, 0.62]; // tail whip phases: coil until 26%, the lash until 62%, then the turn back (the hydra's)
  const TW1 = [0.15, 0.5], twOf = (u) => (u.spr && u.spr.live ? TW : TW1); // (the others': the tail is round in front, half the turn done, just as it lands: js/battle.js, 0.25 s of 0.52)
  const whipOf = (u) => { const m = u._mo; return m && m.twOn && m.tw0 > 0 && m.spr === u.spr ? clamp(1 - Math.max(0, u.tailWhip) / m.tw0, 0, 1) : null; };
  G.Motion = { step: (u, dt, B) => { if (u._castV != null && G.Moves) G.Moves.cast(u, B); step(u, dt, B); if (u._mo) u._mo.B = B; }, hold, pose, xf, hand, animStep, faceOf, spinOf, whipOf, TW, headOf, styleOf: (u) => state(u).P.style };
})();
