// ===== WARCAMP — Dragonkind family: unit data, sprites and abilities (see CONTRACT.md) =====
// Kobolds, Dragonfolk, Drake Riders, Wyvern, Hydra and the five chromatic dragons (wyrmling → young → adult).
(() => {
  const A = G.Art, SH = A.shade, RNG = A.rng;

  // ---------------------------------------------------------------------------------------------
  // drawing helpers (design space is scaled by k; finish() adds hard alpha, rim light and outline)
  // ---------------------------------------------------------------------------------------------
  // Volumetric fill: dark everywhere inside the path, then base and light layers offset toward the
  // top-left light, all clipped to the shape. Gives rounded 3–4 tone pixel shading.
  function vol(g, path, cols, off = 1.6) {
    g.save(); g.beginPath(); path(g); g.clip();
    g.fillStyle = cols[0]; g.fillRect(-2000, -2000, 4000, 4000);
    for (let i = 1; i < cols.length; i++) { g.save(); g.translate(-off * i * 0.9, -off * i * 1.1); g.beginPath(); path(g); g.fillStyle = cols[i]; g.fill(); g.restore(); }
    g.restore();
  }
  const ell = (x, y, rx, ry, rot = 0) => (g) => g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
  const poly = (pts) => (g) => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const tones = (c) => [SH(c, -0.42), SH(c, -0.18), c, SH(c, 0.22)];
  // tapered tube along points (neck, tail, limbs): circles with shrinking radius, shaded
  function tube(g, pts, r0, r1, col, off = 1.2) {
    // resample the polyline densely so segments never gap, then stamp shaded discs back-to-front
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    const step = Math.max(0.6, Math.min(r0, r1) * 0.45), n = Math.max(2, Math.ceil(L / step)), T = tones(col);
    const at = (dist) => { for (let i = 0; i < seg.length; i++) { if (dist <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, dist / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } dist -= seg[i]; } return pts[pts.length - 1]; };
    for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (r1 - r0) * t, p = at(t * L); vol(g, ell(p[0], p[1], r, r * 0.92), T, off * Math.max(0.35, r / Math.max(r0, r1, 1)) * 0.9); }
  }
  // tapered curved horn with a highlight ridge
  function hornC(g, P, p0, p1, p2, w0, col) {
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), pts = curve(p0, p1, p2, Math.max(8, Math.ceil(L / 0.7)));
    for (let i = 0; i < pts.length; i++) { const t = i / (pts.length - 1), r = Math.max(0.75, w0 * (1 - t * 0.85)); vol(g, ell(pts[i][0], pts[i][1], r, r), tones(col), 0.35); }
    for (let i = 1; i < pts.length - 2; i++) P.px(pts[i][0] - 0.4, pts[i][1] - w0 * (1 - i / pts.length) * 0.6, SH(col, 0.35));
  }
  // a horn that follows any path (curls, ram spirals), tapering from w0 to a point; ridges = darker growth rings
  function hornP(g, P, pts, w0, col, ridges, fromIdx, taper = 0.82) { // taper < 0.82 keeps it thick longer, still coming to a point // fromIdx: draw only from that vertex on (same taper), e.g. the part of a curl in front of the skull
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let d0 = 0; if (fromIdx) for (let i = 0; i < fromIdx; i++) d0 += seg[i];
    const n = Math.max(8, Math.ceil(L / 0.6)), at = (dd) => { for (let i = 0; i < seg.length; i++) { if (dd <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, dd / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } dd -= seg[i]; } return pts[pts.length - 1]; };
    for (let i = 0; i <= n; i++) { const t = i / n; if (t * L < d0 - 0.01) continue; const r = Math.max(0.7, w0 * (1 - t * taper) * Math.min(1, 0.2 + (1 - t) / 0.16)), p = at(t * L); vol(g, ell(p[0], p[1], r, r), tones(ridges && i % 5 === 0 && t < 0.85 ? SH(col, -0.28) : col), 0.35); }
    for (let i = 2; i < n - 3; i += 2) { const t = i / n; if (t * L < d0) continue; const p = at(t * L); P.px(p[0] - 0.3, p[1] - w0 * (1 - t * taper) * 0.55, SH(col, 0.35)); }
  }
  // branching glowing cracks (ancient dragons), drawn on opaque pixels after finish()
  function glowCracks(c, color, seed, n, region) {
    const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, R = RNG(seed);
    const [r1, g1, b1] = A.hex(color), [r2, g2, b2] = A.hex(SH(color, 0.6));
    const put = (x, y, core) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; if (!d[i + 3] || d[i] + d[i + 1] + d[i + 2] > 560) return; d[i] = core ? r2 : r1; d[i + 1] = core ? g2 : g1; d[i + 2] = core ? b2 : b1; };
    const walk = (x, y, a, len, depth) => { for (let s = 0; s < len; s++) { put(x, y, s % 4 === 1); x += Math.cos(a); y += Math.sin(a); a += (R() - 0.5) * 0.9; if (depth < 1 && R() < 0.1) walk(x, y, a + (R() < 0.5 ? 1 : -1) * 0.8, len * 0.5, depth + 1); } };
    for (let k = 0; k < n; k++) walk(region[0] + R() * region[2], region[1] + R() * region[3], R() * 6.28, 8 + R() * 10, 0);
    g.putImageData(im, 0, 0);
  }
  // sample a smooth curve between control points
  function curve(p0, p1, p2, n) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; out.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]); } return out; }
  // little scale texture (dark arcs) clipped to a shape
  function scales(g, path, col, x0, y0, x1, y1, step) {
    g.save(); g.beginPath(); path(g); g.clip(); g.strokeStyle = col; g.lineWidth = Math.max(0.6, step * 0.22);
    for (let y = y0, row = 0; y < y1; y += step * 0.8, row++) for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) { g.beginPath(); g.arc(x, y, step * 0.45, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    g.restore();
  }
  function frame(c, ax, ay, h, face) { return { c, ax, ay, h, face }; }
  const memo = new Map();
  const cached = (key, fn) => { if (memo.has(key)) return memo.get(key); const v = fn(); memo.set(key, v); return v; };

  // ---------------------------------------------------------------------------------------------
  // CHROMATIC DRAGONS
  // ---------------------------------------------------------------------------------------------
  const DPAL = {
    red:   { body: '#b02a1c', belly: '#e8a85a', mem: '#7c1c16', memL: '#c4442a', horn: '#eadcb8', eye: '#ffd23a', glow: '#ff8a1a', claw: '#f0e6cc', type: 'fire' },
    white: { body: '#d6e2ee', belly: '#a8c4dc', mem: '#9ab8d2', memL: '#cfe2f2', horn: '#9ec4e2', eye: '#38c8ff', glow: '#9ae8ff', claw: '#e8f4ff', type: 'frost' },
    green: { body: '#3c8238', belly: '#c6cc6a', mem: '#2e5a26', memL: '#5e8e3a', horn: '#bdb47a', eye: '#ffe23a', glow: '#a6ff3c', claw: '#d8d0a0', type: 'poison' },
    blue:  { body: '#2c5cb8', belly: '#9cc4ea', mem: '#1e2e6e', memL: '#3a5cb0', horn: '#eceaf2', eye: '#fff06a', glow: '#7ad8ff', claw: '#eceaf2', type: 'lightning' },
    black: { body: '#2c2a34', belly: '#55505e', mem: '#24202c', memL: '#433c52', horn: '#cfc4a4', eye: '#a6ff3a', glow: '#8cff2a', claw: '#d8cfb0', type: 'acid' },
  };
  // design-space scale per tier (wyrmling ≈ horse, young ≈ elephant, adult = old Elder Stormscale size)
  const DK = [0.31, 0.56, 1.0];

  // o (optional): { pal, k, wings, frontLegs, neckL, head, chub, wingS, spikes, horns, veins, stinger, extra(g, P, at) }
  function drawDragon(color, pose, tier, o = {}) {
    const pal = o.pal || DPAL[color], T = tier, k = (o.k || DK[T - 1]) * G.SCALE;
    const OY = 26, W = Math.ceil(170 * k), H = Math.ceil((112 + OY) * k);
    const [c, g] = A.canvas(W, H), P = A.pen(g); g.scale(k, k); g.translate(0, OY);
    const wing = pose.wing || 0, flying = wing > 0, ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), sw2 = Math.cos(ph * Math.PI / 2);
    // attack variants (ground): 'claw' = the near foreleg rears up then rakes down; 'tail' = the tail curls up, then lashes over the back
    const av = pose.atk && pose.atkVar && (!flying || pose.atkVar === 'tail') ? pose.atkVar : null; // in the air only the tail lash works
    const open = av ? (av === 'tail' && pose.atk === 2 ? 0.35 : 0.12) : pose.atk === 2 || (flying && pose.atk) ? 1 : pose.atk === 1 ? 0.35 : 0;
    // proportions by tier: wyrmlings are chubby with big heads, adults are long, spiky and ancient
    // build by colour: the red is royal and sleek (slim body, long neck), the blue stocky (deep body, short thick neck)
    const BD = { red: { chub: 0.9, neck: 1.1, head: 0.95 }, blue: { chub: 1.13, neck: 0.88, head: 1.05 } }[DPAL[color] ? color : ''] || {};
    const head = (o.head || [1.35, 1.12, 1][T - 1]) * (BD.head || 1), neckL = (o.neckL || [0.62, 0.88, 1][T - 1]) * (BD.neck || 1), wingS = o.wingS || [0.62, 0.86, 1.08][T - 1], chub = (o.chub || [1.14, 1.04, 1][T - 1]) * (BD.chub || 1);
    const hasWings = o.wings !== false, frontLegs = o.frontLegs !== false;
    const body = pal.body, bodyT = tones(body), dark = SH(body, -0.42), belly = pal.belly;
    const gy = flying ? 88 : 98; // feet line (design px); flyers tuck legs
    const bx = 70, by = (flying ? 58 : 64) + (flying ? (wing === 1 ? -2 : 2) : Math.abs(sw2) * 0.8);
    const tilt = flying ? -0.12 : av === 'claw' ? (pose.atk === 1 ? -0.12 : 0.07) : av === 'tail' ? (pose.atk === 1 ? 0.03 : -0.04) : 0;
    const bodyRX = 27, bodyRY = 15.5 * chub;
    // ---- wings: arm bone + 3 finger bones, scalloped membrane with lighter veins ----
    const wingPts = (side) => { // side -1 far, +1 near
      const sx = bx + 4 + side * 2, sy = by - 10;
      let elbow, wrist, tips;
      if (!flying) { // folded along the back
        elbow = [sx - 14, sy - 10]; wrist = [sx - 2, sy - 22]; tips = [[sx - 30, sy - 4], [sx - 22, sy + 2], [sx - 12, sy + 4]];
      } else if (wing === 1) { // up stroke: wrist high, four fingers fanning back
        elbow = [sx - 8, sy - 24]; wrist = [sx + 6, sy - 50]; tips = [[sx - 22, sy - 62], [sx - 44, sy - 42], [sx - 42, sy - 16], [sx - 22, sy + 1]];
      } else { // down stroke: wings sweep below the body
        elbow = [sx - 10, sy + 10]; wrist = [sx + 2, sy + 34]; tips = [[sx - 22, sy + 50], [sx - 42, sy + 42], [sx - 46, sy + 22], [sx - 24, sy + 6]];
      }
      const sc = (p) => [sx + (p[0] - sx) * wingS, sy + (p[1] - sy) * wingS];
      return { s: [sx, sy], e: sc(elbow), w: sc(wrist), t: tips.map(sc) };
    };
    function drawWing(side) {
      const wp = wingPts(side), far = side < 0;
      const mem = far ? SH(pal.mem, -0.3) : pal.mem, memL = far ? SH(pal.memL, -0.3) : pal.memL, bone = far ? SH(pal.bone || body, -0.3) : (pal.bone || SH(body, 0.12));
      // membrane polygon with scalloped trailing edge
      const path = (g) => {
        g.moveTo(wp.s[0], wp.s[1]); g.lineTo(wp.e[0], wp.e[1]); g.lineTo(wp.w[0], wp.w[1]);
        let prev = wp.w;
        for (const tp of wp.t) { g.lineTo(tp[0], tp[1]); prev = tp; }
        // scallops back to the body
        const pts = [...wp.t, [wp.s[0] - 6, wp.s[1] + 10]];
        for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.quadraticCurveTo(mx + (wp.w[0] - mx) * 0.3, my + (wp.w[1] - my) * 0.3, b[0], b[1]); }
        g.closePath();
      };
      vol(g, path, [SH(mem, -0.25), mem, SH(mem, 0.08)], 2.2);
      // lighter membrane panels along each finger
      g.save(); g.beginPath(); path(g); g.clip();
      for (const tp of wp.t) { g.strokeStyle = memL; g.lineWidth = flying ? 3 : 4; g.beginPath(); g.moveTo(wp.w[0], wp.w[1]); g.lineTo(wp.w[0] + (tp[0] - wp.w[0]) * 0.92, wp.w[1] + (tp[1] - wp.w[1]) * 0.92); g.stroke(); }
      g.strokeStyle = SH(mem, -0.35); g.lineWidth = 0.8;
      for (let i = 0; i < 7; i++) { const t = (i + 1) / 8; g.beginPath(); g.moveTo(wp.s[0] + (wp.e[0] - wp.s[0]) * t, wp.s[1] + (wp.e[1] - wp.s[1]) * t); g.lineTo(wp.t[1][0] + (wp.s[0] - wp.t[1][0]) * t * 0.4, wp.t[1][1] + (wp.s[1] - wp.t[1][1]) * t * 0.4); g.stroke(); }
      g.restore();
      // bones with joint knuckles
      P.l(wp.s[0], wp.s[1], wp.e[0], wp.e[1], 3.4, bone); P.l(wp.e[0], wp.e[1], wp.w[0], wp.w[1], 2.8, bone);
      for (const tp of wp.t) P.l(wp.w[0], wp.w[1], tp[0], tp[1], 1.5, bone);
      P.e(wp.e[0], wp.e[1], 2.2, 2.2, SH(bone, 0.15)); P.e(wp.w[0], wp.w[1], 2, 2, SH(bone, 0.15));
      P.p([[wp.w[0], wp.w[1] - 1], [wp.w[0] + 4, wp.w[1] - 4], [wp.w[0] + 1, wp.w[1] + 1]], pal.claw); // wrist claw
      if (T >= 3 && !far) for (const tp of wp.t) P.e(tp[0], tp[1], 1, 1, pal.claw);
    }
    // a webbed sail of spines along a path (ordered toward the head, so the dorsal side is up), hFn(s) = height at s in 0..1
    function fin(path, hFn, col) {
      if (path.length < 3) return; const tips = [];
      for (let i = 0; i < path.length; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, h = hFn(i / (path.length - 1)) * (i % 2 ? 0.62 : 1);
        tips.push([path[i][0] + (ty / L) * h - (tx / L) * h * 0.25, path[i][1] - (tx / L) * h - (ty / L) * h * 0.25]); }
      vol(g, poly(path.concat(tips.slice().reverse())), tones(col), 0.6);
      for (let i = 0; i < path.length; i += 2) P.l(path[i][0], path[i][1], tips[i][0], tips[i][1], 0.75, SH(col, -0.42));
      for (let i = 0; i < path.length; i += 2) P.px(tips[i][0], tips[i][1], SH(col, 0.35));
    }
    // a ridge of ice shards along a path (the white's answer to the green's fin): a serrated crest rooted along the path,
    // each shard faceted pale and ice-blue with a bright leading edge
    function iceRidge(path, hFn) {
      if (path.length < 3) return; const tips = [];
      for (let i = 0; i < path.length; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, h = hFn(i / (path.length - 1)) * (i % 2 ? 0.22 : (i % 4 ? 0.72 : 1));
        tips.push([path[i][0] + (ty / L) * h - (tx / L) * h * 0.3, path[i][1] - (tx / L) * h - (ty / L) * h * 0.3]); }
      vol(g, poly(path.concat(tips.slice().reverse())), ['#4f92cc', '#92cdf2', '#dcf4ff'], 0.6);
      for (let i = 0; i < path.length; i += 2) { const a = tips[Math.max(0, i - 1)], t = tips[i], c = tips[Math.min(path.length - 1, i + 1)];
        P.l(path[i][0], path[i][1], t[0], t[1], 0.7, '#5fa6dc'); // the facet line up the shard's middle
        P.l(a[0], a[1], t[0], t[1], 0.6, '#f6fdff'); void c; // a bright leading edge
        P.px(t[0], t[1], '#ffffff'); }
    }
    // ---- tail ----
    function drawTail() {
      const sway = flying ? 4 : sw * 3;
      const pts = av === 'tail' ? (pose.atk === 1 && !flying ? curve([bx - 22, by + 2], [bx - 52, by - 20], [bx - 40, by - 54], 16) // coiled up high behind
        : curve([bx - 22, by + 2], [bx - 34, by - 46], [bx + 22, by - 44], 16)) // lashed over the back, the tip out past the shoulders
        : curve([bx - 22, by + 2], [bx - 50, by + 14 + sway + Math.min(0, tilt) * 50], [bx - 66, by + 30 - sway * 0.5 + Math.min(0, tilt) * 90], 16); // rearing up (tilt < 0) lifts the tail so its tip stays off the ground; the tip ends inside the frame (it used to be cut flat at the left edge)
      tube(g, pts, 9 * chub, 1.6, body, 1.1);
      // belly plates on tail underside
      for (let i = 2; i < pts.length - 3; i += 2) { const p = pts[i], r = (9 - 7.4 * i / 16) * chub; P.e(p[0] + 0.5, p[1] + r * 0.6, r * 0.65, r * 0.32, SH(belly, -0.1)); }
      // dorsal tail spikes, set on the tail's own back (its outer side wherever it curls), or the green's fin running down it
      const back = (i) => { const a = pts[Math.min(pts.length - 1, i + 1)], b = pts[Math.max(0, i - 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1; return [tx / L, ty / L, ty / L, -tx / L]; }; // toward the body, and the dorsal normal
      if (color === 'green') { const path = []; for (let i = 12; i >= 1; i--) { const [, , nx, ny] = back(i), r = (9 - 7.4 * i / 16) * chub * 0.75; path.push([pts[i][0] + nx * r, pts[i][1] + ny * r]); }
        fin(path, (q) => (2 + T * 1.6) * (0.35 + 0.65 * q), SH(pal.memL, 0.32)); }
      else if (color === 'white') { const path = []; for (let i = 12; i >= 1; i--) { const [, , nx, ny] = back(i), r = (9 - 7.4 * i / 16) * chub * 0.75; path.push([pts[i][0] + nx * r, pts[i][1] + ny * r]); }
        iceRidge(path, (q) => (1.8 + T * 1.3) * (0.4 + 0.6 * q)); }
      else { const n = [3, 5, 8][T - 1];
        for (let i = 0; i < n; i++) { const j = Math.round(2 + i * (pts.length - 5) / n), p = pts[j], r = (9 - 7 * j / 16) * chub * 0.7, [tx, ty, nx, ny] = back(j), len = 2.5 + (T - 1), bx2 = p[0] + nx * r, by2 = p[1] + ny * r;
          P.p([[bx2 - tx * 1.8, by2 - ty * 1.8], [bx2 + nx * len - tx * len * 0.3, by2 + ny * len - ty * len * 0.3], [bx2 + tx * 1.6, by2 + ty * 1.6]], SH(pal.horn, -0.1)); } }
      const tip = pts[pts.length - 1], fx = tip[0] > pts[pts.length - 3][0] ? -1 : 1, X = (dx) => tip[0] + dx * fx; // fx: the tail end points back (+1) or, lashed forward, ahead (-1)
      if (o.stinger) { vol(g, poly([[X(2), tip[1] - 3], [X(-9), tip[1] - 6], [X(-4), tip[1] + 1], [X(2), tip[1] + 3]]), tones(o.stinger), 0.5); P.e(X(-8), tip[1] - 4, 1.4, 1.4, pal.glow); }
      else if (color === 'red' || color === 'black') P.p([[X(2), tip[1] - 3], [X(-7), tip[1] + 1], [X(2), tip[1] + 4]], SH(pal.horn, -0.2)); // spade / barb
      if (color === 'white') for (let i = 0; i < 3; i++) P.p([[tip[0] + i * 3, tip[1] - 1], [tip[0] + i * 3 - 2, tip[1] - 5 - i], [tip[0] + i * 3 + 2, tip[1] - 1]], '#e8f6ff');
      if (color === 'green') P.p([[tip[0] + 3, tip[1] - 5], [tip[0] - 6, tip[1]], [tip[0] + 3, tip[1] + 5], [tip[0] + 6, tip[1]]], SH(body, 0.15));
      if (color === 'blue') P.p([[tip[0] + 2, tip[1] - 2], [tip[0] - 5, tip[1] - 6], [tip[0] - 2, tip[1]], [tip[0] - 5, tip[1] + 6]], pal.horn);
      return pts;
    }
    // ---- legs ----
    function drawLeg(x, y, phase, far, front) {
      const col = far ? SH(body, -0.32) : body, len = (front ? 22 : 24) * (T === 1 ? 0.82 : 1);
      if (flying) { // tucked under the belly, claws dangling
        tube(g, [[x, y], [x + (front ? 5 : -2), y + 9], [x + (front ? 9 : 4), y + 14]], front ? 5.2 : 6.5, 3, col, 0.8);
        for (let i = 0; i < 3; i++) P.l(x + (front ? 9 : 4) + i * 1.6, y + 15, x + (front ? 11 : 6) + i * 1.8, y + 18, 1.1, pal.claw);
        return;
      }
      if (av === 'claw' && front && !far) { // the raking foreleg: raised high with the claws forward, then swept down and out
        const up = pose.atk === 1, j2 = up ? [[x, y + 2], [x + 8, y - 12], [x + 16, y - 25], [x + 25, y - 28]] : [[x, y + 2], [x + 10, y + 5], [x + 19, y + 14], [x + 27, y + 21]];
        vol(g, ell(x, y + 3, 7.5, 9.5, 0.2), tones(col), 1.5); tube(g, j2, 5.4, 3.4, col, 0.9);
        const [px, py] = j2[3], [qx, qy] = j2[2], d = Math.atan2(py - qy, px - qx);
        for (let i = -1; i <= 1; i++) { const a2 = d + i * 0.35; P.p([[px + Math.cos(a2 - 1.2) * 1.6, py + Math.sin(a2 - 1.2) * 1.6], [px + Math.cos(a2) * 7, py + Math.sin(a2) * 7], [px + Math.cos(a2 + 1.2) * 1.6, py + Math.sin(a2 + 1.2) * 1.6]], pal.claw); }
        if (!up) for (let i = 0; i < 3; i++) P.l(px + 8 + i * 2, py - 8 + i * 4, px + 14 + i * 2, py - 3 + i * 4, 0.8, 'rgba(255,255,255,0.55)'); // the rake's swish
        return;
      }
      const foot = [x + phase * 8 + (front ? 3 : 2), gy - 2];
      let joints;
      if (front) joints = [[x, y + 2], [x - 3 + phase * 3, y + len * 0.5], [foot[0] - 2, gy - 6], foot];          // shoulder, elbow, wrist, foot
      else joints = [[x, y + 1], [x + 7 + phase * 3, y + len * 0.42], [x - 3 + phase * 5, y + len * 0.8], foot];  // hip, knee, hock, foot
      // big thigh / shoulder muscle
      vol(g, ell(x + (front ? 0 : 2), y + 3, front ? 7.5 : 10, front ? 9.5 : 12, front ? 0.2 : -0.3), tones(col), 1.5);
      tube(g, joints, front ? 5.4 : 6.6, 3.4, col, 0.9);
      vol(g, ell(foot[0] + 2, gy - 1.5, 6, 2.6), tones(SH(col, -0.05)), 0.6);
      for (let i = 0; i < 3; i++) P.p([[foot[0] + 3 + i * 2.6, gy - 2], [foot[0] + 6.5 + i * 2.6, gy + 0.4], [foot[0] + 3.4 + i * 2.6, gy + 0.2]], pal.claw);
      if (!far) P.e(joints[1][0], joints[1][1], 2.2, 1.6, SH(col, 0.25));
    }
    // ---- head (facing right) ----
    function drawHead(hx, hy, s) {
      g.save(); g.translate(hx, hy); g.scale(s, s); g.rotate(open ? -0.12 * open : 0);
      const jawDrop = open * 9, hT = tones(body);
      // horns behind the skull
      const hc = pal.horn, hw = [1.5, 2.2, 2.8][T - 1];
      const horn = (pts) => { vol(g, poly(pts), tones(hc), 0.7); };
      if (color === 'red') { // regal horns: swept straight back along the skull, the tips curling up
        hornP(g, P, [[-4, -6], [-13, -9], [-21 - T * 2, -8 - T], [-26 - T * 3, -12 - T * 2], [-27 - T * 3, -17 - T * 2]], hw, hc);
        if (T >= 2) hornP(g, P, [[-3, -1], [-11, -2], [-17 - T * 2, -1], [-21 - T * 2, -5]], hw * 0.65, hc); }
      // ram horns (black): up and back from the crown, curling down behind the jaw and then FORWARD along the cheek, tip showing.
      // The curl sits on the side of the head, so its lower, forward-reaching part is drawn again over the skull below
      const ramQ = 1 + (T - 1) * 0.14, ram = [[-1, -7], [-7, -12.5], [-14, -12], [-17.5, -6], [-16, 0], [-11.5, 3.2], [-6, 3.6], [-2, 2], [0.8, -0.6]].map(([x, y]) => [-1 + (x + 1) * ramQ, -7 + (y + 7) * ramQ]);
      if (color === 'black') hornP(g, P, ram, hw * 1.3, hc, true, 0, 0.6);
      // the green's horns are gone: its spinal fin carries on up over the back of the skull (behind it, so it grows out of the head)
      const crest = (f) => { const out = []; for (let i = 0; i <= 6; i++) { const a = Math.PI * (0.98 + 0.44 * i / 6); out.push([9 * f * Math.cos(a), -1 + 7.5 * f * Math.sin(a)]); } return out; };
      if (color === 'green') fin(crest(0.86), (q) => (2.4 + T * 1.5) * (0.75 + 0.25 * Math.sin(Math.PI * q)), SH(pal.memL, 0.32));
      if (color === 'white') iceRidge(crest(0.86), (q) => (3 + T * 1.2) * (0.7 + 0.3 * Math.sin(Math.PI * q)));
      if (!DPAL[color]) { hornC(g, P, [-4, -6], [-12, -9], [-17 - T * 2, -6 - T], hw * 0.8, hc); if (T >= 2) hornC(g, P, [-3, -2], [-9, -2], [-13 - T, 1], hw * 0.6, hc); }
      // the white dragon has no horns: a smooth, sleek skull with a slightly hooked, beak-like snout
      // lower jaw
      vol(g, poly([[-6, 2], [24, 5 + jawDrop * 0.6], [22, 8 + jawDrop], [-4, 8]]), [SH(body, -0.5), SH(body, -0.3), SH(body, -0.15)], 0.8);
      if (open > 0.3) { // mouth interior, tongue, glow of the breath
        P.p([[-2, 3], [22, 4], [20, 6 + jawDrop * 0.9], [-2, 7]], '#5a1018');
        P.p([[2, 5 + jawDrop * 0.4], [16, 5 + jawDrop * 0.6], [12, 7 + jawDrop * 0.7]], '#c8404a');
        if (open >= 1) P.e(18, 5 + jawDrop * 0.5, 3, 2, pal.glow);
        for (let i = 0; i < 5; i++) { P.r(2 + i * 4, 6 + jawDrop * (0.2 + i * 0.12), 1, 1.6, pal.claw); }
      }
      // skull + snout
      vol(g, (gg) => { gg.ellipse(0, -1, 9, 7.5, 0, 0, Math.PI * 2); }, hT, 1);
      vol(g, poly(color === 'white' ? [[2, -7], [22, -4], [26, -1.5], [27.5, 1.2], [25.5, 4.2], [24, 3], [2, 4]] // the upper jaw hooks down over the lower one, like a beak
        : color === 'black' ? [[2, -7], [24, -4], [26, -1], [24.5, 2.5], [2, 3.5]] : [[2, -7], [24, -3], [26, 0], [25, 3], [2, 4]]), hT, 0.9);
      // brow ridge + snout ridge highlight
      P.p([[-2, -8], [10, -6], [12, -4], [-1, -5]], SH(body, -0.35));
      P.l(6, -5.5, 22, -2.6, 1, SH(body, 0.3));
      // upper teeth (the white's beak shows only a few, set back)
      for (let i = 0; i < (color === 'white' ? 3 : 5); i++) P.p([[6 + i * 3.6, 3.6], [7 + i * 3.6, 6], [8 + i * 3.6, 3.6]], pal.claw);
      if (color === 'black') { // a skeletal head in its own dark scales: a jutting brow ridge and snout plate, a deep sunken socket,
        // a sharp cheekbone over a gaunt hollow, a hollow nasal notch, bared lower teeth. The SHAPE of a skull, not the colour of bone
        const ridge = SH(body, 0.32), ridgeL = SH(body, 0.6), hollow = SH(body, -0.55);
        P.p([[-6, -8], [4, -8.5], [12, -6.5], [11, -4.8], [1, -6.2], [-5, -5.6]], ridge); P.l(-5, -7.4, 10, -6.6, 0.7, ridgeL);
        P.p([[12, -5.6], [23, -3.4], [24.5, -1.6], [22, -2.2], [12, -4.2]], ridge); P.l(13, -5.2, 22.5, -3.2, 0.6, ridgeL);
        P.p([[15.5, -3.6], [19, -2.6], [17, -1.4]], hollow); // the hollow down the snout, like a skull's nasal cavity
        P.e(7.2, -3.4, 4, 3, SH(body, -0.62));
        P.p([[-3, -0.6], [10, -0.8], [16, 0.8], [9, 1.2], [-2, 1.2]], hollow); // the gaunt hollow under the cheekbone
        P.p([[-3, 1], [10, 0.8], [16, 2.2], [9, 2.4], [-2, 2.6]], SH(body, 0.2)); P.l(-2, 1.4, 14, 1.6, 0.6, ridgeL);
        for (let i = 0; i < 4; i++) P.p([[8 + i * 3.6, 7.5 + jawDrop], [9 + i * 3.6, 4.6 + jawDrop * 0.8], [10 + i * 3.6, 7.5 + jawDrop]], pal.claw);
        hornP(g, P, ram, hw * 1.3, hc, true, 5, 0.6); // the near side of the ram curl, sweeping forward along the cheek
      }
      // nostril + cheek scales
      P.e(22, -1.6, 1.3, 0.8, SH(body, -0.55));
      scales(g, ell(-1, 0, 8, 6), SH(body, -0.3), -9, -6, 8, 7, 3.2);
      if (color === 'blue') { // small ear-like fins on the side of the head (where the old rear horns were): a fan of spines webbed in blue
        const e = 0.82 + (T - 1) * 0.08, b0 = [-2, -5], b1 = [-3.8, 0], sp = [[-10 * e, -9.5 * e], [-12 * e, -4.6 * e], [-9 * e, -0.6 * e]].map(([x, y]) => [x - 1.5, y - 0.8]);
        const mid = (a, b, f) => [a[0] + (b[0] - a[0]) * 0.5 + f, a[1] + (b[1] - a[1]) * 0.5 + f * 0.6];
        vol(g, poly([b0, sp[0], mid(sp[0], sp[1], 1.6), sp[1], mid(sp[1], sp[2], 1.4), sp[2], b1]), [SH(body, -0.2), SH(body, 0.12), SH(body, 0.38)], 0.7);
        for (const [i, t] of sp.entries()) { const bb = [b0[0] + (b1[0] - b0[0]) * (i / 2), b0[1] + (b1[1] - b0[1]) * (i / 2)]; P.l(bb[0], bb[1], t[0], t[1], 0.8, SH(pal.mem, 0.15)); P.px(t[0], t[1], SH(body, 0.65)); }
      }
      // eye: glowing with slit pupil, brow shadow
      const ex = 7, ey = -3.6;
      P.e(ex, ey, 2.8, 2, SH(pal.eye, -0.4)); P.e(ex + 0.3, ey, 2.2, 1.5, pal.eye); P.r(ex + 0.1, ey - 1.4, 0.8, 2.8, '#140808');
      if (T >= 3) { P.px(ex + 1.6, ey - 1.2, '#ffffff'); }
      // jaw frills / spikes per colour
      if (color === 'green') for (let i = 0; i < 3 + T; i++) P.p([[-4 + i * 3, 7], [-6 + i * 3, 11 + T], [-2 + i * 3, 7]], SH(body, 0.18));
      if (color === 'blue') { // a thick, jagged rhino horn on the nose
        const hh = 8 + T * 3, Y = (f) => -5 - hh * f, hcol = SH(pal.horn, -0.14);
        vol(g, poly([[13, -4.6], [17.5, Y(0.18)], [16.6, Y(0.27)], [19.6, Y(0.44)], [18.7, Y(0.54)], [21.1, Y(0.7)], [20.2, Y(0.8)], [22.2, Y(1)], // jagged back edge up to the tip
          [24.2, Y(0.66)], [25, Y(0.32)], [24.2, -3]]), tones(hcol), 0.8); // smooth curved front edge
        P.l(23.4, Y(0.3), 22.6, Y(0.9), 0.7, SH(hcol, 0.4)); P.l(16, -5, 22, -4, 0.6, SH(hcol, -0.35)); // a highlight up the front, a shadow at the base
        for (let i = 0; i < 3; i++) P.p([[-6, 2 + i * 3], [-11 - T, 3 + i * 3], [-6, 4 + i * 3]], SH(body, 0.15)); }
      if (color === 'black') { P.p([[20, 8 + jawDrop], [21, 12 + jawDrop + T], [22, 8 + jawDrop]], pal.glow); } // acid drool
      if (color === 'red' && T >= 2) for (let i = 0; i < 3; i++) P.p([[-7, -2 + i * 3], [-12 - T, -1 + i * 3], [-7, i * 3]], SH(pal.horn, -0.1));
      g.restore();
    }

    // ---------- compose: far wing, tail, far legs, body, neck, head, near legs, near wing ----------
    g.save(); g.translate(bx, by); g.rotate(tilt); g.translate(-bx, -by);
    if (hasWings) drawWing(-1);
    drawTail();
    drawLeg(bx - 16, by + 6, -sw, true, false); if (frontLegs) drawLeg(bx + 15, by + 6, sw, true, true);
    // torso
    const torso = (gg) => { gg.ellipse(bx + 9, by - 1, bodyRX * 0.72, bodyRY * 1.08, -0.18, 0, Math.PI * 2); gg.moveTo(bx - 8 + bodyRX * 0.62, by + 1); gg.ellipse(bx - 8, by + 1, bodyRX * 0.62, bodyRY * 0.9, 0.08, 0, Math.PI * 2); };
    vol(g, torso, bodyT, 2.1);
    scales(g, torso, SH(body, -0.28), bx - bodyRX, by - bodyRY, bx + bodyRX, by + bodyRY * 0.3, [3.5, 3.4, 3.2][T - 1]);
    // belly plates
    g.save(); g.beginPath(); torso(g); g.clip();
    const bandP = ell(bx + 3, by + bodyRY * 1.22, bodyRX * 1.04, bodyRY * 0.62);
    vol(g, bandP, [SH(belly, -0.35), SH(belly, -0.12), belly], 0.7);
    g.save(); g.beginPath(); bandP(g); g.clip(); g.strokeStyle = SH(belly, -0.38); g.lineWidth = 0.8;
    for (let i = -6; i <= 6; i++) { const x = bx + 3 + i * 4; g.beginPath(); g.moveTo(x - 1, by); g.lineTo(x + 1, by + bodyRY * 1.6); g.stroke(); }
    g.restore(); g.restore();
    // glowing veins (T2+) and pale battle scars (T3) are part of the torso: drawn in its own space and clipped to it, before the
    // neck, near legs and near wing go over it, so they ride on the body in every frame instead of floating on whatever passes by
    if ((o.veins !== false && T >= 2) || (T >= 3 && o.scars !== false)) {
      const px1 = 1 / k; g.save(); g.beginPath(); torso(g); g.clip();
      if (o.veins !== false && T >= 2) {
        const R = RNG(77 + T), core = SH(pal.glow, 0.6);
        const walk = (x, y, a, len, depth) => { for (let st = 0; st < len; st++) { g.fillStyle = st % 4 === 1 ? core : pal.glow; g.fillRect(x, y, px1, px1); x += Math.cos(a) * px1; y += Math.sin(a) * px1; a += (R() - 0.5) * 0.9; if (depth < 1 && R() < 0.1) walk(x, y, a + (R() < 0.5 ? 1 : -1) * 0.8, len * 0.5, depth + 1); } };
        for (let i = 0; i < (T === 3 ? 16 : 5); i++) walk(bx - 26 + R() * 52, by - 8 + R() * 22, R() * 6.28, 8 + R() * 10, 0);
      }
      if (T >= 3 && o.scars !== false) {
        const R = RNG(5 + color.length); g.fillStyle = 'rgba(255,235,220,0.85)';
        for (let i = 0; i < 4; i++) { let x = bx - 16 + R() * 34, y = by - 6 + R() * 14; for (let st = 0; st < 6; st++) { g.fillRect(x, y, px1, px1); x += px1; y += R() < 0.5 ? px1 : 0; } }
      }
      g.restore();
    }
    // neck (S-curve), belly plates underneath
    const nx0 = bx + 20, ny0 = by - 6, hx = bx + 20 + 30 * neckL, hy = by - 6 - 34 * neckL + (open ? 3 : 0) + (flying ? 2 : 0);
    const neck = curve([nx0, ny0], [nx0 + 18 * neckL, ny0 - 4], [hx - 4, hy + 4], 9);
    tube(g, neck, 9.5 * chub, 6.2, body, 1.3);
    for (let i = 1; i < neck.length - 1; i++) { const p = neck[i], r = 9.5 - 3.3 * i / 9; P.e(p[0] + r * 0.45, p[1] + r * 0.35, r * 0.42, r * 0.55, SH(belly, -0.05)); }
    // the spine: over the top of the torso, then up the top of the neck to the skull. Dorsal spikes (or the green's webbed
    // fin) are set on it, so they stay on the body in every pose: walking, flying, rearing, biting
    const topOf = (x) => { let y = 1e9; for (const [cx, cy, rx, ry] of [[bx + 9, by - 1, bodyRX * 0.72, bodyRY * 1.08], [bx - 8, by + 1, bodyRX * 0.62, bodyRY * 0.9]]) { const q = (x - cx) / rx; if (Math.abs(q) < 1) y = Math.min(y, cy - ry * Math.sqrt(1 - q * q)); } return y; };
    const spine = []; for (let x = bx - 20; x <= nx0 - 1; x += 2) { const y = topOf(x); if (y < 1e8) spine.push([x, y + 1.4]); }
    for (let i = 1; i < neck.length - 1; i++) { const p = neck[i], q = neck[i + 1], tx = q[0] - p[0], ty = q[1] - p[1], L = Math.hypot(tx, ty) || 1, r = (9.5 - 3.3 * i / 9) * chub * 0.8; spine.push([p[0] + (ty / L) * r, p[1] - (tx / L) * r]); }
    if (color === 'green') fin(spine, (q) => (3 + T * 2.2) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.15))), SH(pal.memL, 0.32));
    else if (color === 'white') iceRidge(spine, (q) => (2.6 + T * 2) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, q * 1.1))));
    else {
      const nSp = o.spikes || [4, 7, 10][T - 1];
      for (let i = 0; i < nSp; i++) {
        const t = nSp > 1 ? i / (nSp - 1) : 0.5, j = Math.max(1, Math.min(spine.length - 2, Math.round(t * (spine.length - 1)))), p = spine[j], a = spine[j - 1], b = spine[j + 1];
        const tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1, ux = tx / L, uy = ty / L, nx = uy, ny = -ux, len = (2.5 + T * 1.7) * (1 - Math.abs(t - 0.4) * 0.6);
        vol(g, poly([[p[0] - ux * 2.2, p[1] - uy * 2.2], [p[0] + nx * len - ux * len * 0.3, p[1] + ny * len - uy * len * 0.3], [p[0] + ux * 2.2, p[1] + uy * 2.2]]), tones(SH(pal.horn, -0.12)), 0.5);
      }
    }
    drawHead(hx, hy, head * 1.05);
    drawLeg(bx - 13, by + 8, sw, false, false); if (frontLegs) drawLeg(bx + 18, by + 8, -sw, false, true);
    if (o.extra) o.extra(g, P, { bx, by, hx, hy, bodyRX, bodyRY, flying, sw, T, head, open });
    if (hasWings) drawWing(1);
    g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: 31 + T * 7 + (pose.walk || 0), noise: 0.12, grad: 0.14 });
    if (o.postFinish) o.postFinish(c, k, OY);
    // face anchor for card close-ups (head centre in canvas px)
    const fxp = (hx + 8 * head) * k, fyp = (hy - 1 + OY) * k;
    return frame(c, bx * k, (gy + OY) * k, (gy - 14) * k, { x: fxp, y: fyp, r: 14 * head * k });
  }
  for (const col of Object.keys(DPAL)) {
    A.register('dragon_' + col, (pose, tier) => cached(`d|${col}|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}|${pose.atkVar || ''}`, () => drawDragon(col, pose, tier)), { fly: true, atkVars: ['claw', 'tail'] });
  }
  // alias: packs, icons and old references keep working (adult red dragon art)
  A.register('dragon', (pose) => cached(`d|red|3|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}`, () => drawDragon('red', pose, 3)), { fly: true });

  // ---------------------------------------------------------------------------------------------
  // WYVERN (epic): two legs, wings for arms, long poison-barbed tail
  // ---------------------------------------------------------------------------------------------
  const WPAL = { body: '#6e6a3a', belly: '#cbbd84', mem: '#4e3e24', memL: '#7a6234', horn: '#d8cca0', eye: '#ffb02a', glow: '#b6ff3a', claw: '#e6dcc0', bone: '#8a7a4a' };
  function drawWyvern(pose, tier) {
    return drawDragon('wyvern', pose, tier, {
      pal: WPAL, k: [0.5, 0.56, 0.63][tier - 1], wings: true, frontLegs: false, neckL: 0.78, head: 1.08, chub: 0.95, wingS: [0.95, 1.05, 1.15][tier - 1],
      spikes: [3, 6, 9][tier - 1], stinger: tier >= 3 ? '#e8e0b0' : '#cfc390', veins: tier >= 3,
    });
  }
  A.register('wyvern', (pose, tier) => cached(`w|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.wing || 0}|${pose.atkVar || ''}`, () => drawWyvern(pose, tier)), { fly: true, atkVars: ['tail'] });

  // ---------------------------------------------------------------------------------------------
  // DRAKE RIDERS (rare): dragonfolk lancer on a wingless drake; gear and barding grow per tier
  // ---------------------------------------------------------------------------------------------
  const KPAL = { body: '#8c5a2c', belly: '#d8b878', mem: '#5a3a1c', memL: '#8a5a2a', horn: '#e2d4ac', eye: '#ffd84a', glow: '#ff9a2a', claw: '#efe4c8' };
  function drawRiderOn(g, P, at, tier, pose) {
    const T = tier, { bx, by, bodyRY, hx, hy } = at, sx = bx - 1, sy = by - bodyRY + 1;
    const steel = '#a8b0bc', leather = '#7a4e2a', red = '#a8242a', gold = '#e0b040', scale = '#9a4a2a';
    if (T >= 2) { // caparison: leather (T2) / steel barding (T3), chest strap, chamfron on T3
      vol(g, poly([[bx - 20, by - bodyRY + 6], [bx + 20, by - bodyRY + 4], [bx + 22, by + 4], [bx - 18, by + 6]]), tones(T >= 3 ? steel : '#6a3a22'), 0.8);
      g.strokeStyle = T >= 3 ? gold : '#c8a060'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(bx - 18, by + 5); g.lineTo(bx + 21, by + 3); g.stroke();
      if (T >= 3) { for (let i = 0; i < 5; i++) P.e(bx - 14 + i * 8, by - 2, 1.2, 1.2, gold); vol(g, poly([[hx - 2, hy - 8], [hx + 16, hy - 6], [hx + 20, hy - 2], [hx - 2, hy + 1]]), tones(steel), 0.5); P.l(hx + 2, hy - 7, hx + 14, hy - 5, 0.8, gold); }
    }
    vol(g, ell(sx, sy + 1, 9, 4), tones(T >= 3 ? '#4a2a18' : leather), 0.6); // saddle
    g.save(); g.translate(sx, sy); g.scale(1.35, 1.35); g.translate(-sx, -sy);
    P.l(sx - 2, sy + 3, sx - 3, sy + 14, 1, '#3a2414'); P.e(sx - 3, sy + 15, 1.6, 1, '#888');
    const lean = pose.atk === 2 ? 3 : pose.atk === 1 ? -2 : 0;
    tube(g, [[sx - 1, sy - 1], [sx + 5, sy + 5], [sx + 2, sy + 13]], 3.4, 2.6, T >= 3 ? steel : T >= 2 ? '#5a5e66' : leather, 0.5);
    const tx = sx + 1 + lean, ty = sy - 12;
    if (T >= 2) vol(g, poly([[tx - 7, ty - 4], [tx + 1, ty - 6], [tx - 2, sy + 4], [tx - 12, sy + 6]]), tones(red), 0.6); // cloak
    vol(g, ell(tx, ty + 2, 6.5, 9), tones(T >= 3 ? steel : T >= 2 ? '#8a8e96' : leather), 1);
    if (T === 2) { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) P.px(tx - 3 + j * 3, ty - 2 + i * 3, '#5a5e66'); vol(g, poly([[tx - 3, ty - 2], [tx + 4, ty - 2], [tx + 3, ty + 9], [tx - 2, ty + 9]]), tones(red), 0.4); }
    if (T >= 3) { P.l(tx - 4, ty - 3, tx + 4, ty - 3, 1.2, gold); P.e(tx + 1, ty + 3, 2, 2, gold); vol(g, ell(tx - 3, ty - 5, 4, 3), tones(steel), 0.5); }
    const hdx = tx + 2, hdy = ty - 11; // dragonfolk head, helmet by tier
    vol(g, ell(hdx, hdy, 4.6, 4.2), tones(scale), 0.6); vol(g, poly([[hdx + 1, hdy - 3], [hdx + 9, hdy - 1], [hdx + 9, hdy + 2], [hdx + 1, hdy + 3]]), tones(scale), 0.5);
    P.r(hdx + 3, hdy - 1.6, 1.2, 1.2, '#ffd84a'); P.l(hdx - 3, hdy - 3, hdx - 8, hdy - 6, 1.2, '#e2d4ac');
    if (T >= 2) vol(g, (gg) => gg.ellipse(hdx - 0.5, hdy - 2, 5.2, 3.6, 0, Math.PI, Math.PI * 2), tones(steel), 0.5);
    if (T >= 3) { vol(g, poly([[hdx - 2, hdy - 5], [hdx + 1, hdy - 13], [hdx + 3, hdy - 5]]), tones(red), 0.4); P.l(hdx + 2, hdy - 1, hdx + 7, hdy - 1, 1, gold); }
    const la = pose.atk === 2 ? -0.08 : pose.atk === 1 ? -0.9 : -0.55, ll = [30, 38, 44][T - 1], hxl = tx + 5, hyl = ty + 1;
    const ex = hxl + Math.cos(la) * ll, ey = hyl + Math.sin(la) * ll;
    P.l(hxl - Math.cos(la) * 8, hyl - Math.sin(la) * 8, ex, ey, T >= 2 ? 1.8 : 1.4, T >= 2 ? '#c8a060' : '#7a5230');
    if (T === 1) P.p([[ex, ey - 1.4], [ex + Math.cos(la) * 5, ey + Math.sin(la) * 5], [ex, ey + 1.4]], '#cfd4dc');
    else { P.p([[ex - Math.sin(la) * 2, ey + Math.cos(la) * 2], [ex + Math.cos(la) * 8, ey + Math.sin(la) * 8], [ex + Math.sin(la) * 2, ey - Math.cos(la) * 2]], '#e4e8ee');
      const px = hxl + Math.cos(la) * ll * 0.7, py = hyl + Math.sin(la) * ll * 0.7;
      P.p([[px, py], [px - 8, py + (T >= 3 ? 9 : 4)], [px - 2, py + 2], [px - 9, py + (T >= 3 ? 1 : -1)]], T >= 3 ? red : '#e8d8a0'); if (T >= 3) P.e(px - 5, py + 3, 1.2, 1.2, gold); }
    vol(g, ell(hxl, hyl, 2.4, 2.4), tones(T >= 3 ? steel : scale), 0.4);
    if (T >= 2) { vol(g, poly([[tx - 9, ty - 2], [tx - 3, ty - 2], [tx - 4, ty + 9], [tx - 6.5, ty + 12], [tx - 9, ty + 9]]), tones(T >= 3 ? red : '#7a4a2a'), 0.6); P.e(tx - 6, ty + 3, 1.4, 1.4, T >= 3 ? gold : '#c8c8c8'); }
    g.restore();
  }
  function drawDrakeRider(pose, tier) {
    const f = drawDragon('drake', pose, tier, { pal: KPAL, k: [0.37, 0.4, 0.43][tier - 1], wings: false, neckL: 0.52, head: 1.25, chub: 1.02, spikes: [3, 4, 6][tier - 1], veins: false, scars: false,
      extra: (g, P, at) => drawRiderOn(g, P, at, tier, pose) });
    const kk = [0.37, 0.4, 0.43][tier - 1] * G.SCALE;
    f.face = { x: f.face.x - 14 * kk, y: f.face.y - 8 * kk, r: f.face.r * 1.5 };
    return f;
  }
  A.register('drake_rider', (pose, tier) => cached(`r|${tier}|${pose.walk || 0}|${pose.atk || 0}`, () => drawDrakeRider(pose, tier)));

  // ---------------------------------------------------------------------------------------------
  // HYDRA (epic): heavy body, n serpent heads (a sprite per head count), scars and crests per tier
  // ---------------------------------------------------------------------------------------------
  const HPAL = { body: '#2f7c6a', belly: '#cfc78e', horn: '#ddd2a8', eye: '#ffcf3a', claw: '#ece2c4' };
  function drawHydra(pose, tier, n) {
    const T = tier, k = [0.44, 0.49, 0.54][T - 1] * G.SCALE, OY = 30;
    const W = Math.ceil(170 * k), H = Math.ceil((112 + OY) * k), [c, g] = A.canvas(W, H), P = A.pen(g);
    g.scale(k, k); g.translate(0, OY);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), body = HPAL.body, gy = 98, bx = 62, by = 70, lunge = pose.atk === 2 ? 1 : pose.atk === 1 ? -0.4 : 0;
    tube(g, curve([bx - 24, by + 2], [bx - 50, by + 12 + sw * 2], [bx - 70, by + 26], 14), 11, 2, body, 1.1);
    const leg = (x, far, p) => { const col = far ? SH(body, -0.3) : body; vol(g, ell(x, by + 6, 9, 10), tones(col), 1.2); tube(g, [[x, by + 8], [x + p * 4, by + 20], [x + p * 6 + 2, gy - 2]], 6.5, 4.6, col, 0.8);
      for (let i = 0; i < 3; i++) P.p([[x + p * 6 + 3 + i * 2.6, gy - 2], [x + p * 6 + 6.5 + i * 2.6, gy + 0.5], [x + p * 6 + 3.5 + i * 2.6, gy]], HPAL.claw); };
    leg(bx - 18, true, -sw); leg(bx + 16, true, sw);
    const torso = ell(bx, by, 32, 18);
    vol(g, torso, tones(body), 2.2);
    scales(g, torso, SH(body, -0.3), bx - 32, by - 18, bx + 32, by + 6, 3.6);
    g.save(); g.beginPath(); torso(g); g.clip(); vol(g, ell(bx + 2, by + 22, 33, 11), [SH(HPAL.belly, -0.35), SH(HPAL.belly, -0.12), HPAL.belly], 0.7); g.restore();
    const heads = [];
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.55 : i / (n - 1), a = -1.95 + t * 1.7, len = 36 + (1 - Math.abs(t - 0.55) * 1.6) * 14 + (i % 2) * 5, bxN = bx + 2 + t * 24, byN = by - 12 + t * 6;
      // attack variants: 'odd' / 'even' = only every other head strikes while the rest rear back (default: all of them at once)
      const lg = !pose.atkVar ? lunge : (pose.atkVar === 'odd') === (i % 2 === 1) ? lunge * 1.25 : -lunge * 0.35;
      const wob = Math.sin(ph * 1.6 + i * 1.7) * 3, lx = Math.cos(a) * (len + lg * 8) + wob + lg * 6, ly = Math.sin(a) * (len + lg * 2);
      heads.push({ i, far: i % 2 === 1, p0: [bxN, byN], p1: [bxN + lx * 0.15 + 10, byN + ly * 0.6], p2: [bxN + lx, byN + ly], a, strike: !pose.atkVar || lg * lunge > 0 });
    }
    heads.sort((a, b) => (b.far ? 1 : 0) - (a.far ? 1 : 0) || a.p2[1] - b.p2[1]);
    for (const h of heads) {
      const col = h.far ? SH(body, -0.22) : body, pts = curve(h.p0, h.p1, h.p2, 10);
      tube(g, pts, 7.5, 5, col, 1.1);
      for (let j = 1; j < pts.length - 1; j++) P.e(pts[j][0] + 2.6, pts[j][1] + 2, 1.6, 2.2, SH(HPAL.belly, h.far ? -0.35 : -0.1));
      const [x, y] = h.p2, open = pose.atk === 2 && h.strike ? 1 : (h.i % 3 === 1 ? 0.35 : 0);
      g.save(); g.translate(x, y); g.rotate(Math.max(-0.5, Math.min(0.3, h.a + 0.9)));
      vol(g, poly([[-3, 2], [13, 3 + open * 5], [12, 5 + open * 6], [-2, 6]]), [SH(col, -0.5), SH(col, -0.3)], 0.5);
      if (open) { P.p([[0, 3], [12, 3.5], [10, 4 + open * 5]], '#6a1420'); for (let q = 0; q < 3; q++) P.r(2 + q * 3.5, 3.4, 0.9, 1.6, HPAL.claw); }
      vol(g, ell(0, -0.5, 6, 5), tones(col), 0.8); vol(g, poly([[1, -4.5], [14, -2], [15, 1], [1, 3]]), tones(col), 0.6);
      P.e(4, -2, 1.6, 1.2, T >= 3 ? '#fff2a0' : HPAL.eye); P.r(4.2, -3, 0.6, 2, '#140808');
      for (let q = 0; q < 3; q++) P.p([[5 + q * 3, 2.4], [5.7 + q * 3, 4.2], [6.4 + q * 3, 2.4]], HPAL.claw);
      if (T >= 2) for (let q = 0; q < 2 + T; q++) P.p([[-4 + q * 2.6, -4], [-6 + q * 2.6, -8 - T], [-2 + q * 2.6, -4.4]], T >= 3 ? '#e8c860' : HPAL.horn);
      g.restore();
    }
    leg(bx - 14, false, sw); leg(bx + 20, false, -sw);
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: 61 + n * 3 + T, noise: 0.12, grad: 0.14 });
    if (T >= 2) { const g2 = c.getContext('2d'), R = RNG(9 + T); g2.fillStyle = 'rgba(236,222,200,0.9)';
      for (let i = 0; i < T * 2; i++) { let x = (44 + R() * 36) * k, y = (by - 8 + OY + R() * 14) * k; for (let q = 0; q < 5; q++) { g2.fillRect(x | 0, y | 0, 1, 1); x += 1; y += R() < 0.5 ? 1 : 0; } } }
    const top = heads.reduce((a, b) => (b.p2[1] < a.p2[1] ? b : a), heads[0]);
    return frame(c, bx * k, (gy + OY) * k, (gy - 20) * k, { x: (top.p2[0] + 6) * k, y: (top.p2[1] + OY) * k, r: 16 * k });
  }
  const HYDRA_HEADS = [3, 4, 5];
  for (let n = 1; n <= 7; n++) A.register('hydra_h' + n, (pose, tier) => cached(`h|${n}|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.atkVar || ''}`, () => drawHydra(pose, tier, n)), { atkVars: ['odd', 'even'] });
  A.register('hydra', (pose, tier) => cached(`h|${HYDRA_HEADS[tier - 1]}|${tier}|${pose.walk || 0}|${pose.atk || 0}|${pose.atkVar || ''}`, () => drawHydra(pose, tier, HYDRA_HEADS[tier - 1])), { atkVars: ['odd', 'even'] });

  // ---------------------------------------------------------------------------------------------
  // REPTILIAN BIPEDS: kobolds and dragonfolk (digitigrade legs, tail, snout, gear by tier)
  // ---------------------------------------------------------------------------------------------
  const STEEL = '#aab2be', IRON = '#7a808a', LEATHER = '#7a4c28', DLEATHER = '#5a3820', GOLD = '#e2b444', CLOTH_R = '#9a2a26';
  function biped(sp, pose, tier) {
    const T = tier, h = Math.round(sp.h * G.SCALE), u = h / 16, b = sp.build || 1;
    const W = Math.ceil(h * 2.8), H = Math.ceil(h * 2.05), [c, g] = A.canvas(W, H), P = A.pen(g);
    const cx = W * 0.46, fy = Math.round(h * 1.86);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.6 * u;
    const skin = sp.skin, sk = tones(skin), skD = SH(skin, -0.3);
    const hipY = fy - 6 * u - bob, tTop = hipY - 6.2 * u, tW = 4.8 * u * b;
    const lean = pose.atk === 2 ? 1.2 * u : pose.atk === 1 ? -0.8 * u : 0;
    tube(g, curve([cx - 1.5 * u, hipY - u], [cx - 6 * u, hipY + 2 * u + sw * u], [cx - 9.5 * u, fy - 0.6 * u], 10), 1.9 * u * b, 0.5 * u, SH(skin, -0.12), 0.5 * u); // tail
    if (T >= 3 && sp.cape) vol(g, poly([[cx - tW * 0.4 + lean, tTop + u], [cx + tW * 0.2 + lean, tTop + u], [cx - tW * 0.4, fy - 0.6 * u], [cx - tW - 2 * u + sw * u, fy - 1.4 * u]]), tones(sp.cape), 0.6 * u);
    const leg = (o, far) => {
      const col = far ? SH(skin, -0.22) : skin, hx0 = cx + o * 0.4, knee = [hx0 + 1.4 * u + o * 0.5, hipY + 2.6 * u], hock = [hx0 - 0.6 * u + o * 0.8, fy - 1.6 * u], foot = [hx0 + 1.2 * u + o, fy - 0.4 * u];
      tube(g, [[hx0, hipY], knee, hock, foot], 1.6 * u * b, 0.9 * u, col, 0.35 * u);
      for (let i = 0; i < 3; i++) P.l(foot[0] + i * 0.7 * u, foot[1], foot[0] + (0.8 + i * 0.7) * u, fy, Math.max(1, 0.5 * u), '#e8dcc0');
      if (sp.greaves && T >= 3) vol(g, ell(hock[0] + 0.4 * u, hock[1] - 0.8 * u, 1.1 * u, 1.6 * u), tones(STEEL), 0.3 * u);
      else if (sp.greaves && T >= 2) P.l(hock[0], hock[1] - 1.8 * u, hock[0] + 0.4 * u, hock[1], Math.max(1, 1.2 * u), DLEATHER);
    };
    leg(-sw * 1.8 * u, true);
    const shY = tTop + 1.2 * u, armL = 4.6 * u;
    tube(g, [[cx - tW * 0.35 + lean, shY], [cx - tW * 0.35 + lean - sw * 1.2 * u, shY + armL * 0.55], [cx - tW * 0.3 + lean - sw * 2 * u, shY + armL]], 1.3 * u * b, 0.9 * u, skD, 0.3 * u);
    const shd = sp.shield && sp.shield(T);
    const drawShield = () => { if (!shd) return; const sx = cx - tW * 0.1 + lean, sy = shY + armL * 0.62; vol(g, ell(sx, sy, shd.r * u * 0.8, shd.r * u), tones(shd.col), 0.4 * u); P.e(sx, sy, shd.r * u * 0.35, shd.r * u * 0.42, shd.boss || IRON);
      if (shd.rim) { g.strokeStyle = shd.rim; g.lineWidth = Math.max(1, 0.5 * u); g.beginPath(); g.ellipse(sx, sy, shd.r * u * 0.8, shd.r * u, 0, 0, 7); g.stroke(); } };
    leg(sw * 1.8 * u, false);
    const tor = (gg) => gg.ellipse(cx + lean * 0.6, tTop + 3.2 * u, tW * 0.62, 3.8 * u, 0.12, 0, Math.PI * 2);
    vol(g, tor, sk, 0.7 * u);
    g.save(); g.beginPath(); tor(g); g.clip(); vol(g, ell(cx + tW * 0.35 + lean * 0.6, tTop + 3.8 * u, tW * 0.32, 3.4 * u), tones(sp.belly), 0.3 * u);
    g.strokeStyle = SH(sp.belly, -0.3); g.lineWidth = Math.max(0.6, 0.3 * u); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx + tW * 0.1 + lean, tTop + (1.6 + i * 1.5) * u); g.lineTo(cx + tW * 0.6 + lean, tTop + (1.8 + i * 1.5) * u); g.stroke(); } g.restore();
    if (sp.armor) sp.armor(T, g, P, { cx: cx + lean * 0.6, tTop, tW, hipY, u });
    drawShield();
    const hr = 2.3 * u * (sp.head || 1), hx = cx + 1.4 * u + lean, hy = tTop - hr * 0.6, open = pose.atk === 2 ? 1 : 0, sn = sp.snout || 1;
    if (sp.horn) { hornC(g, P, [hx - hr * 0.5, hy - hr * 0.6], [hx - hr * 1.3, hy - hr * 1.1], [hx - hr * (1.9 + T * 0.25), hy - hr * (0.7 + T * 0.15)], Math.max(0.8, 0.55 * u), sp.horn);
      if (T >= 2) hornC(g, P, [hx - hr * 0.4, hy - hr * 0.1], [hx - hr * 1.1, hy], [hx - hr * 1.6, hy + hr * 0.4], Math.max(0.7, 0.4 * u), sp.horn); }
    vol(g, poly([[hx, hy + hr * 0.3], [hx + hr * 2 * sn, hy + hr * 0.5 + open * hr * 0.5], [hx + hr * 1.8 * sn, hy + hr * 0.9 + open * hr * 0.7], [hx, hy + hr * 0.9]]), [SH(skin, -0.45), SH(skin, -0.25)], 0.2 * u);
    vol(g, ell(hx, hy, hr, hr * 0.9), sk, 0.4 * u);
    vol(g, poly([[hx + hr * 0.2, hy - hr * 0.7], [hx + hr * 2.1 * sn, hy - hr * 0.1], [hx + hr * 2.2 * sn, hy + hr * 0.4], [hx + hr * 0.2, hy + hr * 0.6]]), sk, 0.3 * u);
    P.px(hx + hr * 2 * sn, hy - hr * 0.05, SH(skin, -0.6));
    for (let i = 0; i < 3; i++) P.px(hx + hr * (0.9 + i * 0.4) * sn, hy + hr * 0.6, '#f4ecd8');
    P.r(hx + hr * 0.5, hy - hr * 0.45, Math.max(1, 0.8 * u), Math.max(1, 0.7 * u), sp.eye); P.px(hx + hr * 0.5 + 0.3 * u, hy - hr * 0.45, '#140808');
    if (sp.helm) sp.helm(T, g, P, { hx, hy, hr, u });
    const a = pose.atk === 1 ? -2.3 : pose.atk === 2 ? 0.45 : -0.85 + sw * 0.2;
    const fsx = cx + tW * 0.3 + lean, handX = fsx + Math.cos(a + 1.2) * armL * 0.95, handY = shY + Math.sin(a + 1.2) * armL * 0.95;
    tube(g, [[fsx, shY], [(fsx + handX) / 2 + 0.4 * u, (shY + handY) / 2 + 0.6 * u], [handX, handY]], 1.35 * u * b, 1 * u, skin, 0.3 * u);
    if (sp.bracer && T >= 2) vol(g, ell((fsx + handX * 2) / 3, (shY + handY * 2) / 3, 1.1 * u, 1.1 * u), tones(T >= 3 ? STEEL : LEATHER), 0.2 * u);
    if (!pose.unarmed && sp.weapon) sp.weapon(T, g, P, { x: handX, y: handY, a, u, pose });
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: h * 13 + T * 5 + (pose.walk || 0), noise: 0.1 });
    return frame(c, cx, fy, h, { x: hx + hr * 0.8, y: hy, r: hr * 1.9 });
  }
  const W8 = {
    spear: (T, g, P, w) => { const { x, y, a, u } = w, dx = Math.cos(a), dy = Math.sin(a), L = [10, 11, 12][T - 1] * u;
      P.l(x - dx * 3 * u, y - dy * 3 * u, x + dx * L, y + dy * L, Math.max(1, 0.7 * u), T >= 3 ? '#5a4030' : '#8a6238');
      const tx = x + dx * L, ty = y + dy * L;
      if (T === 1) P.p([[tx - dy * 0.8 * u, ty + dx * 0.8 * u], [tx + dx * 2.4 * u, ty + dy * 2.4 * u], [tx + dy * 0.8 * u, ty - dx * 0.8 * u]], '#3a2a1a');
      else if (T === 2) { P.p([[tx - dy * u, ty + dx * u], [tx + dx * 3 * u, ty + dy * 3 * u], [tx + dy * u, ty - dx * u]], '#e8dcc0'); P.l(tx - dx * 1.5 * u, ty - dy * 1.5 * u, tx - dx * 1.5 * u + dy * 1.8 * u, ty - dy * 1.5 * u - dx * 1.8 * u, Math.max(1, 0.5 * u), '#c0402a'); }
      else { P.p([[tx - dy * 1.2 * u, ty + dx * 1.2 * u], [tx + dx * 3.6 * u, ty + dy * 3.6 * u], [tx + dy * 1.2 * u, ty - dx * 1.2 * u]], '#e4e8ee'); vol(g, ell(tx - dx * 0.6 * u + dy * 1.6 * u, ty - dy * 0.6 * u - dx * 1.6 * u, 1.4 * u, 1.9 * u, a), tones(STEEL), 0.2 * u); } },
    sling: (T, g, P, w) => { const { x, y, u, pose } = w, sx = x + (pose.atk === 1 ? -2 * u : 2 * u), sy = y + 2.4 * u;
      P.l(x, y, sx, sy, Math.max(1, 0.4 * u), T >= 2 ? '#6a4020' : '#a08050'); vol(g, ell(sx, sy, 0.9 * u, 0.9 * u), tones(T >= 3 ? '#ff8a2a' : '#8a8a90'), 0.1 * u);
      if (T >= 3) P.l(x, y, sx - 1.6 * u, sy + 0.4 * u, Math.max(1, 0.4 * u), '#6a4020'); },
    sword: (T, g, P, w) => { const { x, y, a, u } = w, dx = Math.cos(a), dy = Math.sin(a), L = [5.5, 7, 10][T - 1] * u, wd = [0.9, 1, 1.5][T - 1] * u;
      P.l(x - dx * u, y - dy * u, x + dx * L, y + dy * L, Math.max(1, wd), T >= 3 ? '#dfe6f0' : '#cfd4dc');
      if (T >= 3) P.l(x + dx * 2 * u, y + dy * 2 * u, x + dx * (L - u), y + dy * (L - u), 1, '#ff9a3a');
      P.l(x - dy * 1.6 * u, y + dx * 1.6 * u, x + dy * 1.6 * u, y - dx * 1.6 * u, Math.max(1, 0.7 * u), T >= 3 ? GOLD : '#8a6a30'); },
  };
  const KOBOLD = { h: 12, skin: '#c8683a', belly: '#e6b07a', eye: '#ffe04a', horn: '#e6dcc0', head: 1.15, snout: 1.05, build: 0.95, greaves: true, bracer: true,
    armor: (T, g, P, o) => { const { cx, tTop, tW, hipY, u } = o;
      if (T === 1) { vol(g, poly([[cx - tW * 0.5, hipY - u], [cx + tW * 0.5, hipY - u], [cx + tW * 0.3, hipY + 2 * u], [cx - tW * 0.5, hipY + 2.2 * u]]), tones('#6a4a2a'), 0.2 * u); for (let i = 0; i < 3; i++) P.px(cx - u + i * u, tTop + 1.2 * u, '#efe6d0'); }
      if (T === 2) { g.strokeStyle = DLEATHER; g.lineWidth = Math.max(1, 0.9 * u); g.beginPath(); g.moveTo(cx - tW * 0.5, tTop + 0.6 * u); g.lineTo(cx + tW * 0.5, hipY - u); g.moveTo(cx + tW * 0.4, tTop + 0.6 * u); g.lineTo(cx - tW * 0.5, hipY - u); g.stroke();
        for (let i = 0; i < 4; i++) P.px(cx - tW * 0.3 + i * tW * 0.2, tTop + (1 + i * 1.2) * u, '#d8d8d8'); vol(g, poly([[cx - tW * 0.5, hipY - u], [cx + tW * 0.5, hipY - u], [cx + tW * 0.4, hipY + 2 * u], [cx - tW * 0.5, hipY + 2 * u]]), tones(LEATHER), 0.2 * u); }
      if (T === 3) { g.save(); g.beginPath(); g.ellipse(cx, tTop + 3.2 * u, tW * 0.64, 3.9 * u, 0.12, 0, 7); g.clip(); vol(g, (gg) => gg.rect(cx - 9 * u, tTop - u, 18 * u, 9 * u), tones(IRON), 0.4 * u);
        g.strokeStyle = SH(IRON, -0.4); g.lineWidth = Math.max(0.6, 0.3 * u); for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(cx - tW * 0.6 + q * 1.4 * u + (r % 2) * 0.7 * u, tTop + (0.8 + r * 1.3) * u, 0.7 * u, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke(); } g.restore();
        vol(g, poly([[cx - tW * 0.55, hipY - 0.6 * u], [cx + tW * 0.55, hipY - 0.6 * u], [cx + tW * 0.5, hipY + 2.4 * u], [cx - tW * 0.55, hipY + 2.4 * u]]), tones(CLOTH_R), 0.2 * u); } },
    helm: (T, g, P, o) => { const { hx, hy, hr, u } = o; if (T >= 3) { vol(g, (gg) => gg.ellipse(hx - hr * 0.1, hy - hr * 0.35, hr * 1.1, hr * 0.8, 0, Math.PI, Math.PI * 2), tones(STEEL), 0.3 * u); hornC(g, P, [hx + hr * 0.2, hy - hr * 0.9], [hx + hr * 0.6, hy - hr * 1.8], [hx + hr * 1.3, hy - hr * 2.1], Math.max(0.8, 0.5 * u), '#efe6d0'); } },
    shield: (T) => (T === 2 ? { r: 2.2, col: '#8a6a40', boss: '#c8b890' } : null),
  };
  A.register('kobold', (pose, tier) => biped(Object.assign({}, KOBOLD, { weapon: W8.spear }), pose, tier));
  const KSLING = Object.assign({}, KOBOLD, { skin: '#b85a34', shield: null,
    armor: (T, g, P, o) => { const { cx, tTop, tW, hipY, u } = o;
      vol(g, poly([[cx - tW * 0.5, hipY - u], [cx + tW * 0.5, hipY - u], [cx + tW * 0.3, hipY + 2 * u], [cx - tW * 0.5, hipY + 2.2 * u]]), tones(T >= 2 ? LEATHER : '#7a6a4a'), 0.2 * u);
      if (T >= 2) { vol(g, ell(cx, tTop + 3 * u, tW * 0.55, 2.8 * u), tones(LEATHER), 0.3 * u); for (let i = 0; i < 5; i++) P.px(cx - tW * 0.35 + i * tW * 0.18, tTop + 2.4 * u + (i % 2) * u, '#d8d8d8'); vol(g, ell(cx - tW * 0.5, hipY, 1.4 * u, 1.6 * u), tones(DLEATHER), 0.2 * u); }
      if (T >= 3) { vol(g, ell(cx - tW * 0.2, tTop + 0.8 * u, 2.4 * u, 1.6 * u), tones(STEEL), 0.3 * u); g.strokeStyle = '#4a2a14'; g.lineWidth = Math.max(1, 0.8 * u); g.beginPath(); g.moveTo(cx - tW * 0.5, tTop + 0.5 * u); g.lineTo(cx + tW * 0.5, hipY - u); g.stroke(); for (let i = 0; i < 3; i++) P.e(cx - tW * 0.2 + i * 1.6 * u, tTop + (1.6 + i * 1.4) * u, 0.6 * u, 0.6 * u, '#ff9a2a'); } },
    helm: (T, g, P, o) => { const { hx, hy, hr, u } = o; if (T >= 2) vol(g, (gg) => gg.ellipse(hx - hr * 0.1, hy - hr * 0.4, hr * 1.05, hr * 0.7, 0, Math.PI, Math.PI * 2), tones(LEATHER), 0.3 * u);
      if (T >= 3) { P.e(hx + hr * 0.5, hy - hr * 0.45, hr * 0.42, hr * 0.38, '#c89a3a'); P.e(hx + hr * 0.5, hy - hr * 0.45, hr * 0.26, hr * 0.24, '#8ad8ff'); } },
    weapon: W8.sling });
  A.register('kobold_sling', (pose, tier) => biped(KSLING, pose, tier));
  const DFOLK = { h: 16.5, skin: '#a24a2a', belly: '#e0a868', eye: '#ffd23a', horn: '#e8dcc0', head: 1.08, snout: 0.95, build: 1.15, greaves: true, bracer: true, cape: CLOTH_R,
    armor: (T, g, P, o) => { const { cx, tTop, tW, hipY, u } = o, plate = T >= 3 ? STEEL : T >= 2 ? '#6a4224' : '#b08a5a';
      vol(g, (gg) => gg.ellipse(cx, tTop + 3.1 * u, tW * 0.6, 3.6 * u, 0.12, 0, 7), tones(plate), 0.5 * u);
      if (T === 2) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) P.px(cx - tW * 0.3 + q * tW * 0.3, tTop + (1.4 + r * 1.8) * u, '#e0e0e0');
      if (T >= 3) { P.l(cx - tW * 0.5, tTop + 2 * u, cx + tW * 0.5, tTop + 2.4 * u, Math.max(1, 0.4 * u), GOLD); vol(g, ell(cx + 0.4 * u, tTop + 3.6 * u, 1.5 * u, 1.5 * u), tones(GOLD), 0.2 * u); P.px(cx + 0.4 * u, tTop + 3.6 * u, '#c0302a'); }
      vol(g, ell(cx - tW * 0.42, tTop + 0.6 * u, 2.2 * u * (T >= 3 ? 1.25 : 1), 1.6 * u), tones(T >= 3 ? STEEL : T >= 2 ? DLEATHER : plate), 0.3 * u);
      vol(g, poly([[cx - tW * 0.55, hipY - u], [cx + tW * 0.55, hipY - u], [cx + tW * 0.45, hipY + 2.6 * u], [cx - tW * 0.55, hipY + 2.6 * u]]), tones(T >= 3 ? IRON : DLEATHER), 0.2 * u);
      P.l(cx - tW * 0.55, hipY - 0.6 * u, cx + tW * 0.55, hipY - 0.6 * u, Math.max(1, 0.6 * u), T >= 3 ? GOLD : '#3a2414'); },
    helm: (T, g, P, o) => { const { hx, hy, hr, u } = o; if (T >= 3) { vol(g, (gg) => gg.ellipse(hx, hy - hr * 0.3, hr * 1.1, hr * 0.85, 0, Math.PI * 0.95, Math.PI * 2.05), tones(STEEL), 0.3 * u); P.l(hx - hr * 0.6, hy - hr * 1.1, hx + hr * 0.4, hy - hr * 1.2, Math.max(1, 0.6 * u), GOLD); } },
    shield: (T) => (T === 2 ? { r: 3, col: '#7a4a2a', boss: '#b8bcc4', rim: '#4a4e56' } : null),
    weapon: W8.sword };
  A.register('dragonfolk', (pose, tier) => biped(DFOLK, pose, tier));

  // =============================================================================================
  // UNIT DATA
  // =============================================================================================
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  // the old placeholder dragonkind (sprite key 'dragon' stays registered above as the adult red art)
  delete G.UNITS.elder_dragon; delete G.UNITS.young_drake; delete G.UNITS.ashen_wyrm;
  if (G.CLASS_OF) { delete G.CLASS_OF.elder_dragon; delete G.CLASS_OF.young_drake; delete G.CLASS_OF.ashen_wyrm; }
  if (Array.isArray(G.TAMEABLE)) G.TAMEABLE = G.TAMEABLE.filter((k) => k !== 'young_drake');

  const DTM = [0.45, 1.5, 2.95], DRAD = [12, 20, 34];
  // per colour: stats, class, element, biomes, breath name and its per-tier texts
  const CHROMA = {
    red:   { n: 'Red', cls: 'brawler', hp: 470, atk: 34, armor: 50, el: 'fire', biomes: ['volcano', 'magma', 'throne'], ab: 'Fire Breath',
      desc: 'Takes wing and breathes a roaring cone of fire, setting everything in it ablaze.',
      up: ['T2 Young: a longer, hotter cone and longer burns.', 'T3 Adult: a vast inferno that leaves the ground burning.'] },
    white: { n: 'White', cls: 'tank', hp: 540, atk: 30, armor: 56, el: 'frost', biomes: ['tundra', 'grotto'], ab: 'Frost Breath',
      desc: 'Takes wing and exhales a freezing gale. Enemies chilled three times are frozen solid.',
      up: ['T2 Young: a wider gale that freezes faster.', 'T3 Adult: leaves fields of rime that chill and freeze whoever stands in them.'] },
    green: { n: 'Green', cls: 'mage', hp: 480, atk: 31, armor: 48, el: 'poison', biomes: ['forest', 'caves'], ab: 'Poison Breath',
      desc: 'Takes wing and breathes a cloud of choking gas. Poison stacks up to 3 times.',
      up: ['T2 Young: a bigger cloud with stronger poison.', 'T3 Adult: the gas lingers on the field as toxic clouds.'] },
    blue:  { n: 'Blue', cls: 'mage', hp: 480, atk: 33, armor: 50, el: 'lightning', biomes: ['caves', 'throne'], ab: 'Lightning Breath',
      desc: 'Takes wing and spits a storm of lightning: bolts stun and arc to nearby enemies.',
      up: ['T2 Young: more bolts and a longer storm.', 'T3 Adult: every bolt forks to another foe, and storm fields keep striking.'] },
    black: { n: 'Black', cls: 'assassin', hp: 470, atk: 33, armor: 48, el: 'acid', biomes: ['hell', 'styx'], ab: 'Acid Breath',
      desc: 'Takes wing and sprays caustic acid that melts armour (-15) and eats away at flesh.',
      up: ['T2 Young: a wider spray and stronger acid.', 'T3 Adult: leaves pools of acid that keep dissolving anyone in them.'] },
  };
  const U = {
    kobolds: { name: 'Kobold Spearmen', race: 'Dragonkind', cls: 'tank', rarity: 'common', count: 3, hp: 7, atk: 2, armor: 15,
      range: 14, speed: 33, aspd: 0.9, cost: 1, sprite: 'kobold', weapon: 'spear', foot: [2, 'claw'], resist: { fire: 0.25 }, biomes: ['caves', 'volcano'],
      ability: { id: 'firepot', mana: 50, name: 'Fire Pot', desc: 'Lobs a pot of oil that sets the ground ablaze.',
        up: ['T2: Bigger splash, double damage.', 'T3: A huge blaze that scorches a wide area.'] } },
    kobold_slingers: { name: 'Kobold Slingers', race: 'Dragonkind', cls: 'ranger', rarity: 'common', count: 3, hp: 5, atk: 1.8, armor: 5,
      range: 85, speed: 33, aspd: 1.2, cost: 1, sprite: 'kobold_sling', weapon: 'sling', ranged: true, kite: true, proj: 'rock', foot: [2, 'claw'], resist: { fire: 0.25 }, biomes: ['caves', 'volcano', 'magma'],
      ability: { id: 'kobold_pebbles', mana: 50, name: 'Pebble Storm', desc: 'Whirls its sling and looses a spray of 3 stones at nearby enemies.',
        up: ['T2: Looses 5 stones.', 'T3: Firestones: every stone sets its target burning.'] } },
    dragonfolk: { name: 'Dragonfolk', race: 'Dragonkind', cls: 'brawler', rarity: 'uncommon', count: 2, hp: 20, atk: 4.6, armor: 18,
      range: 10, speed: 30, aspd: 1.0, cost: 2, sprite: 'dragonfolk', weapon: 'sword', foot: [3, 'claw'], resist: { fire: 0.5 }, biomes: ['volcano', 'throne', 'magma'],
      ability: { id: 'dragonfolk_breath', mana: 55, name: 'Ember Breath', desc: 'Breathes a short cone of fire in front of it, burning everything caught.',
        up: ['T2: Raises its shield while breathing (+20 armour for 3s).', 'T3: Hotter flames scorch the ground, then it fights in a fury (+40% attack speed for 4s).'] } },
    drake_rider: { name: 'Drake Rider', race: 'Dragonkind', cls: 'brawler', rarity: 'rare', count: 1, hp: 80, atk: 9.5, armor: 30,
      range: 18, speed: 42, aspd: 1.1, cost: 3, sprite: 'drake_rider', weapon: 'spear', rad: [12, 12.5, 13.5], foot: [4, 'claw'], resist: { fire: 0.5 }, biomes: ['volcano', 'magma', 'tundra'],
      ability: { id: 'drake_charge', mana: 60, name: 'Lance Charge', desc: 'Lowers its lance and charges, skewering its target for heavy damage and knocking it down.',
        up: ['T2: The drake follows up with a gout of fire.', 'T3: Tramples everything in its path on the way in.'] } },
    wyvern: { name: 'Wyvern', race: 'Dragonkind', cls: 'assassin', rarity: 'epic', count: 1, hp: 130, atk: 12.5, armor: 18,
      range: 20, speed: 42, aspd: 1.1, cost: 4, sprite: 'wyvern', weapon: 'bite', fly: true, hover: true, poise: 60, rad: [14, 15, 16], foot: [5, 'claw'],
      onHit: { status: 'poison', dur: 3, chance: 0.6 }, resist: { poison: 1 }, biomes: ['forest', 'tundra', 'caves'],
      ability: { id: 'wyvern_sting', mana: 55, name: 'Tail Sting', desc: 'Always airborne. Drives its stinger into its target for heavy damage and a deadly dose of venom.',
        up: ['T2: The venom splashes onto 2 nearby enemies.', 'T3: Paralysing venom: the target is stunned for 1.5s.'] } },
    hydra: { name: 'Hydra', race: 'Dragonkind', cls: 'brawler', rarity: 'epic', count: 1, hp: 210, atk: 12, armor: 22,
      range: 18, speed: 24, aspd: 1.25, cost: 5, sprite: 'hydra', weapon: 'bite', heavy: true, rad: [15, 16, 17.5], foot: [6, 'claw'], passive: 'hydra',
      resist: { poison: 0.5 }, biomes: ['styx', 'forest', 'grotto'],
      ability: { id: 'hydra_frenzy', mana: 60, name: 'Many Maws', desc: 'Every head lunges at once. Heads (3/4/5) bite with each attack; a severed head grows back as two and heals it, unless burned, acid-seared or killed fast.',
        up: ['T2: Venomous bites poison every victim.', 'T3: Instantly regrows a head and heals 12%.'] } },
  };
  for (const col in CHROMA) {
    const C = CHROMA[col];
    U[col + '_dragon'] = { name: C.n + ' Dragon', tierNames: [C.n + ' Dragon Wyrmling', 'Young ' + C.n + ' Dragon', 'Adult ' + C.n + ' Dragon'],
      race: 'Dragonkind', cls: C.cls, rarity: 'legendary', count: 1, hp: C.hp, atk: C.atk, armor: C.armor, tierMul: DTM,
      range: 30, speed: 26, aspd: 1.5, cost: 6, sprite: 'dragon_' + col, weapon: 'bite', fly: true, big: true, poise: 130, rad: DRAD, foot: [7, 'claw'],
      element: C.el, resist: { [C.el]: 1 }, passive: 'chromatic', biomes: C.biomes,
      ability: { id: 'breath_' + C.el, mana: 70, name: C.ab, desc: C.desc, up: C.up } };
  }
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // =============================================================================================
  // ABILITIES & PASSIVES
  // =============================================================================================
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const part = (api, o) => { const B = api.B; if (B && B.parts && B.parts.length < 1400) B.parts.push(Object.assign({ k: 'p', z: 4, vx: 0, vy: 0, vz: 0, life: 0.3, s: 2, g: 0, fade: 1 }, o)); };
  const headY = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6;
  const stat = (api, t, type, dur, pw, src) => { if (t && t.alive && !t.gone) api.status(t, type, dur, pw, src); };
  const pick = (api, a) => a[(api.R() * a.length) | 0];
  // enemies inside a ground-plane cone from (ox, oy)
  const inCone = (api, u, ox, oy, ang, len, half) => api.enemies(u).filter((v) => {
    const dx = v.x - ox, dy = v.y - oy, d = Math.hypot(dx, dy);
    return d <= len + v.rad && Math.abs(wrapA(Math.atan2(dy, dx) - ang)) < half + Math.atan2(v.rad, Math.max(4, d));
  });
  // mouth position of the current frame (fly frame while breathing): x on the ground plane + height
  const mouth = (u, fr) => { fr = fr || (u.spr.fly && u.spr.fly[2]) || u.spr.walk[0]; const f = fr.face || { x: fr.c.width, y: 0 }; return { x: u.x + u.face * (f.x - fr.ax), z: Math.max(3, (u.alt || 0) + fr.ay - f.y) }; };
  const throttle = (m, v, t, gap) => { const l = m.get(v); if (l != null && t - l < gap) return false; m.set(v, t); return true; };

  // ---------------------------------------------------------------------------------------------
  // lingering fields left by adult breaths (rime, gas, storm, acid). Ticked once per frame by
  // whichever chromatic dragon is alive.
  // ---------------------------------------------------------------------------------------------
  function addZone(api, o) { const B = api.B, Z = B._dkz || (B._dkz = []); if (Z.length < 36) { Z.push(Object.assign({ t: 4.5, tick: 0.2 }, o)); api.FX.ring(o.x, o.y, o.r, ELEM[o.el].col[1]); } }
  function runZones(api, dt) {
    const B = api.B, Z = B._dkz; if (!Z || !Z.length || B._dkzT === B.time) return; B._dkzT = B.time;
    for (const z of Z) {
      z.t -= dt; z.tick -= dt;
      const E = ELEM[z.el], n = z.el === 'lightning' ? 0.3 : 1.2;
      for (let k = 0; k < 3; k++) if (api.R() < dt * 12 * n) { const a = api.R() * 6.28, r = Math.sqrt(api.R()) * z.r, flat = z.el === 'acid' || z.el === 'frost';
        part(api, { x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r * 0.55, z: flat ? 0.5 : 1 + api.R() * 4, vz: flat ? 1 : 8 + api.R() * 6, life: 0.8 + api.R() * 0.6, c: pick(api, E.col), s: z.el === 'poison' ? 3 : 2, grow: z.el === 'poison' ? 1 : 0 }); }
      if (z.tick > 0) continue; z.tick = z.el === 'lightning' ? 0.7 : 0.5;
      const src = z.src && z.src.alive ? z.src : null, foes = B.units.filter((v) => v.alive && !v.gone && v.team !== z.team && (v.alt || 0) < 8 && Math.hypot(v.x - z.x, (v.y - z.y) * 1.6) < z.r + v.rad);
      if (z.el === 'lightning') { const v = foes[(api.R() * foes.length) | 0]; if (v) { api.FX.bolt(v.x + (api.R() - 0.5) * 10, v.y - 90, v.x, v.y - v.spr.h * 0.5, '#bfe4ff'); api.damage(src, v, z.pw * 1.6, { type: 'lightning' }); stat(api, v, 'lightning', 0.4, z.pw, src); api.S.play('zap'); } continue; }
      for (const v of foes) {
        api.damage(src, v, z.pw * 0.5, { type: z.el });
        if (z.el === 'frost') stat(api, v, 'frost', 2, 0, src);
        else if (z.el === 'poison') stat(api, v, 'poison', 3, z.pw * 0.25, src);
        else if (z.el === 'acid') stat(api, v, 'acid', 3, z.pw * 0.35, src);
      }
    }
    B._dkz = Z.filter((z) => z.t > 0);
  }

  // ---------------------------------------------------------------------------------------------
  // CHROMATIC BREATH: climb → breathe a cone → land. Each element paints its own breath.
  // ---------------------------------------------------------------------------------------------
  const ELEM = {
    fire: { col: ['#ffd060', '#ff7a1a', '#fff0a0'],
      fx(api, u, m, ang, len, half, T) { for (let i = 0; i < 2 + T; i++) api.FX.flame(m.x, u.y, m.z, ang + (api.R() - 0.5) * half * 1.8, len); },
      hit(api, u, v, T, ms, now) { if (throttle(ms, v, now, 0.3)) stat(api, v, 'burn', [3, 3.5, 4.5][T - 1], u.atk * u.ap * 0.06, u); },
      ground(api, u, m, ang, len, T) { for (let s = 0.4; s <= 1; s += 0.2) { const x = m.x + Math.cos(ang) * len * s, y = u.y + Math.sin(ang) * len * s; api.T.ignite(x, y, 6 + T * 3 + s * 6, T >= 3 ? 1 : 0.7); if (T >= 3 && api.R() < 0.25) api.T.scorch(x, y, 6); } } },
    frost: { col: ['#f4fbff', '#bfe8ff', '#7ad0ff'],
      fx(api, u, m, ang, len, half, T) { for (let i = 0; i < 3 + T; i++) { const a = ang + (api.R() - 0.5) * half * 1.8, sp = 140 + api.R() * 50, life = len / sp; part(api, { x: m.x, y: u.y, z: m.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: -m.z / life, life, c: pick(api, this.col), s: 2, grow: 1 }); } },
      hit(api, u, v, T, ms, now) { if (throttle(ms, v, now, T >= 2 ? 0.38 : 0.5)) stat(api, v, 'frost', 2.5, 0, u); } },
    poison: { col: ['#a6ff5a', '#5ac83a', '#2e7a22', '#d0ff8a'],
      fx(api, u, m, ang, len, half, T) { for (let i = 0; i < 2 + T; i++) { const a = ang + (api.R() - 0.5) * half * 1.8, sp = 100 + api.R() * 40, life = len / sp; part(api, { x: m.x, y: u.y, z: m.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: -m.z / life, life: life * 1.15, c: pick(api, this.col), s: 3, grow: 1 }); } },
      hit(api, u, v, T, ms, now) { if (throttle(ms, v, now, 0.3)) stat(api, v, 'poison', 4, u.atk * u.ap * [0.04, 0.05, 0.055][T - 1], u); } },
    lightning: { col: ['#eaf4ff', '#9ad8ff', '#fff4a0'],
      fx(api, u, m, ang, len, half, T) {
        if (api.R() < 0.55) { const a = ang + (api.R() - 0.5) * half * 1.6, d = len * (0.5 + api.R() * 0.5); api.FX.bolt(m.x, u.y - m.z, m.x + Math.cos(a) * d, u.y + Math.sin(a) * d * 0.6, '#cfe8ff'); }
        for (let i = 0; i < 2; i++) { const a = ang + (api.R() - 0.5) * half * 1.6, sp = 200, life = len / sp * api.R(); part(api, { x: m.x, y: u.y, z: m.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: -m.z / Math.max(0.1, life), life, c: pick(api, this.col), s: 1 }); } },
      hit(api, u, v, T, ms, now, m) {
        if (!throttle(ms, v, now, T >= 2 ? 0.45 : 0.6)) return;
        api.FX.bolt(m.x, u.y - m.z, v.x, v.y - (v.alt || 0) - v.spr.h * 0.5, '#e8f4ff'); stat(api, v, 'lightning', 0.4, u.atk * u.ap * 0.12, u);
        if (T >= 3) { const o = api.nearest(v, api.enemies(u).filter((w) => w !== v && api.dist(w, v) < 60)); if (o) { api.FX.bolt(v.x, v.y - v.spr.h * 0.5, o.x, o.y - (o.alt || 0) - o.spr.h * 0.5, '#bfe4ff'); api.damage(u, o, u.atk * u.ap * 0.35, { type: 'lightning' }); stat(api, o, 'lightning', 0.3, 0, u); } }
        if (api.R() < 0.5) api.S.play('zap'); } },
    acid: { col: ['#e8ff6a', '#a6f02a', '#6ab81a'],
      fx(api, u, m, ang, len, half, T) { for (let i = 0; i < 2 + T; i++) { const a = ang + (api.R() - 0.5) * half * 1.8, sp = 130 + api.R() * 50, life = len / sp; part(api, { x: m.x, y: u.y, z: m.z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: 40 - m.z / life, g: 80 / life, life, c: pick(api, this.col), s: 2 }); } },
      hit(api, u, v, T, ms, now) { if (throttle(ms, v, now, 0.3)) stat(api, v, 'acid', 4, u.atk * u.ap * [0.05, 0.06, 0.07][T - 1], u); } },
  };
  function breath(api, u, tier, el) {
    const T = Math.max(1, Math.min(3, tier || 1)), E = ELEM[el];
    const rise = 0.55, blow = [1.8, 2.3, 2.9][T - 1], land = 0.45, len = [85, 130, 180][T - 1], half = [0.36, 0.46, 0.58][T - 1], per = [0.2, 0.23, 0.26][T - 1];
    const seen = new Map(), sway = api.R() * 6; let tick = 0, lastAng = 0, m0 = null, dropped = false;
    api.S.play('roar'); api.S.play('whoosh');
    api.channel(u, rise + blow + land, (api, u, dt, t) => {
      const c = u.channel;
      u.alt = Math.min(u.alt || 0, [30, 30, 22][T - 1]); // adults are huge: hover low enough to stay on screen
      if (t >= rise + blow) { // glide back down
        if (c) c.id = 'custom';
        if (!dropped) { dropped = true;
          if (T >= 3 && el !== 'fire' && m0) for (let i = 0; i < 3; i++) { const s = 0.45 + i * 0.25; addZone(api, { el, team: u.team, src: u, pw: u.atk * u.ap * 0.2, r: 16 + i * 4, x: m0.x + Math.cos(lastAng) * len * s, y: u.y + Math.sin(lastAng) * len * s }); }
        }
        return;
      }
      if (t < rise) { if (api.R() < 0.4) api.FX.dust(u.x, u.y, 2); return; } // climbing, wings beating
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (!tgt) return;
      u.face = Math.sign(tgt.x - u.x) || u.face; u.swing = 0.2;
      const m = mouth(u); m0 = m;
      const ang = Math.atan2(tgt.y - u.y, tgt.x - m.x) + Math.sin(api.B.time * 2.6 + sway) * half * 0.45; lastAng = ang;
      E.fx(api, u, m, ang, len, half, T);
      tick -= dt; if (tick > 0) return; tick = 0.15;
      for (const v of inCone(api, u, m.x, u.y, ang, len, half)) {
        api.damage(u, v, u.atk * u.ap * per, { type: el, fire: el === 'fire', pierce: true });
        if (v.alive) E.hit(api, u, v, T, seen, t, m);
      }
      if (E.ground) E.ground(api, u, m, ang, len, T);
    });
    if (u.channel) u.channel.id = 'breath'; // Systems: altitude + open-mouth fly frame while breathing
  }
  for (const el in ELEM) AB['breath_' + el] = (api, u, t, tier) => breath(api, u, tier, el);

  // chromatic dragons: size per tier (wyrmlings aren't 'big'), take wing against flyers, tick the fields
  PS.chromatic = {
    onStart(api, u) {
      const T = u.tier; u.big = T >= 2; u.heavy = T >= 2;
      u.foot = [[4, 'claw'], [6, 'claw'], [9, 'claw']][T - 1];
    },
    onTick(api, u, dt) {
      if (!u.channel) u.hover = !!(u.tgt && u.tgt.alive && api.flying(u.tgt));
      runZones(api, dt);
    },
    // bites stay physical (an immune foe still feels the teeth); the element rides along as a status
    onHit(api, u, t) {
      if (!t || !t.alive) return; const el = u.def.element, a = u.atk * u.ap;
      if (el === 'fire') stat(api, t, 'burn', 2.5, a * 0.04, u);
      else if (el === 'frost') stat(api, t, 'frost', 2.5, 0, u);
      else if (el === 'poison') stat(api, t, 'poison', 3, a * 0.05, u);
      else if (el === 'lightning') stat(api, t, 'lightning', 0.4, a * 0.1, u);
      else if (el === 'acid') stat(api, t, 'acid', 3, a * 0.05, u);
    },
  };

  // ---------------------------------------------------------------------------------------------
  // HYDRA: heads bite every attack; severed heads regrow as two (and heal) unless seared
  // ---------------------------------------------------------------------------------------------
  const HYDRA_HEADS0 = [3, 4, 5];
  const hydraSpr = (u) => { const n = Math.max(1, Math.min(7, u._heads | 0)); if (u._sprN === n) return; u._sprN = n; try { u.spr = G.Art.sprite('hydra_h' + n, u.tier); } catch (e) { /* keep the old frames */ } };
  const growHead = (api, u, n, txt) => {
    const g = Math.min(n, u._hmax - u._heads); if (g <= 0) return 0;
    u._heads += g; hydraSpr(u); if (txt) api.text(u.x, headY(u) - 14, txt, '#8aff8a', 1.1);
    api.FX.sparkle(u.x + u.face * u.rad * 0.6, headY(u), '#8aff8a', 6); return g;
  };
  PS.hydra = {
    onStart(api, u) { u._heads = HYDRA_HEADS0[u.tier - 1]; u._hmax = u._heads + 2; u._cut = 0; u._regrow = []; u._sprN = 0; hydraSpr(u); },
    onDamaged(api, u, src, dmg) {
      if (!u.alive || u._heads == null) return;
      u._cut += dmg; const per = u.maxhp * 0.15;
      while (u._cut >= per && u._heads > 1) {
        u._cut -= per; u._heads--; hydraSpr(u); u._regrow.push(2.6);
        api.text(u.x, headY(u) - 10, 'HEAD SEVERED', '#ff7a6a', 1);
        api.FX.blood(u.x + u.face * u.rad * 0.7, u.y, u.spr.h * 0.8, 14, u.face, u); api.S.play('splat');
      }
      if (u._heads <= 1) u._cut = Math.min(u._cut, per);
    },
    onTick(api, u, dt) {
      if (u._heads == null) return;
      const seared = u.burn > 0 || !!(u.status && u.status.acid);
      for (let i = u._regrow.length - 1; i >= 0; i--) {
        if (seared) { u._regrow.splice(i, 1); api.text(u.x, headY(u) - 10, 'CAUTERIZED', '#ffb04a', 1); continue; } // a seared stump never regrows
        if ((u._regrow[i] -= dt) > 0) continue;
        u._regrow.splice(i, 1);
        if (growHead(api, u, 2, 'TWO GROW BACK')) api.heal(u, u.maxhp * 0.05);
      }
      if (!seared && u.hp < u.maxhp) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.006 * dt);
    },
    onHit(api, u, t) { // the other heads bite too, spreading over enemies in reach
      const extra = (u._heads || 1) - 1; if (extra <= 0) return;
      const foes = api.enemies(u).filter((v) => !api.flying(v) && api.dist(u, v) < u.range + u.rad + v.rad + 16);
      for (let i = 0; i < extra; i++) {
        const v = foes.length > 1 && i % 2 ? foes[(i + 1) % foes.length] : t && t.alive ? t : foes[0]; if (!v || !v.alive) continue;
        api.damage(u, v, u.atk * 0.38, {});
        if (u.tier >= 2 && v.alive && api.R() < 0.3) stat(api, v, 'poison', 3, u.atk * 0.1, u);
      }
    },
  };
  AB.hydra_frenzy = (api, u, t, tier) => {
    const n = Math.max(1, u._heads || HYDRA_HEADS0[tier - 1]);
    const foes = api.enemies(u).filter((v) => !api.flying(v) && api.dist(u, v) < u.range + u.rad + v.rad + 40).sort((a, b) => api.dist(u, a) - api.dist(u, b));
    if (!foes.length && t && t.alive) foes.push(t);
    for (let i = 0; i < n && foes.length; i++) {
      const v = foes[i % foes.length]; if (!v.alive) continue;
      api.damage(u, v, u.atk * u.ap * 1.1, { knock: 20 });
      if (v.alive && tier >= 2) stat(api, v, 'poison', 4, u.atk * u.ap * 0.15, u);
      api.FX.blood(v.x, v.y, v.spr.h * 0.5, 6, u.face, v);
    }
    api.FX.ring(u.x + u.face * u.rad, u.y, 30, '#7ad8a0'); api.S.play('crit'); api.B.shake = Math.max(api.B.shake || 0, 3);
    if (tier >= 3) { growHead(api, u, 1, 'REGROWS'); api.heal(u, u.maxhp * 0.12); }
  };

  // ---------------------------------------------------------------------------------------------
  // WYVERN, DRAKE RIDER, DRAGONFOLK, KOBOLDS
  // ---------------------------------------------------------------------------------------------
  AB.wyvern_sting = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const dmg = u.atk * u.ap * [2.2, 2.5, 2.8][tier - 1];
    api.damage(u, t, dmg, { pierce: true }); stat(api, t, 'poison', 5, u.atk * u.ap * 0.3, u);
    api.FX.sparkle(t.x, headY(t), '#8aff5a', 8); api.FX.ring(t.x, t.y, 12, '#8aff5a'); u.swing = 0.3;
    if (tier >= 2) for (const o of api.enemies(u).filter((v) => v !== t && api.dist(v, t) < 44).slice(0, 2)) { stat(api, o, 'poison', 4, u.atk * u.ap * 0.2, u); api.FX.sparkle(o.x, headY(o), '#8aff5a', 4); }
    if (tier >= 3 && t.alive) { api.stun(t, 1.5); api.text(t.x, headY(t) - 8, 'PARALYSED', '#b8ff6a', 1); }
    api.S.play('slash');
  };

  AB.drake_charge = (api, u, t, tier) => {
    const tgt = t && t.alive && !api.flying(t) ? t : api.nearest(u, api.enemies(u).filter((v) => !api.flying(v))); if (!tgt) return;
    const trampled = new Set(); let hit = false;
    api.S.play('roar');
    api.channel(u, 1.1, (api, u, dt, el) => {
      if (hit || !tgt.alive) { if (u.channel && !hit) u.channel.t = 0; return; }
      const dx = tgt.x - u.x, dy = tgt.y - u.y, d = Math.hypot(dx, dy) || 1, sp = 230;
      u.face = Math.sign(dx) || u.face; u.moving = true; u.anim = (u.anim || 0) + dt * 14;
      u.x += (dx / d) * sp * dt; u.y += (dy / d) * sp * dt * 0.8;
      if (api.R() < 0.6) api.FX.dust(u.x - u.face * 8, u.y, 2);
      if (tier >= 3) for (const v of api.enemies(u)) if (v !== tgt && !trampled.has(v) && !api.flying(v) && api.dist(u, v) < u.rad + v.rad + 2) { trampled.add(v); api.damage(u, v, u.atk * u.ap, { knock: 50 }); if (v.alive && !v.big && !v.stunImm) { v.vx += (v.y < u.y ? -1 : 1) * 10; v.vy += (v.y < u.y ? -60 : 60); } }
      if (d < u.rad + tgt.rad + 6) {
        hit = true; u.swing = 0.3;
        api.damage(u, tgt, u.atk * u.ap * [2.4, 2.8, 3.2][tier - 1], { knock: 60, crit: 1 });
        if (tgt.alive && !tgt.big) api.stun(tgt, 0.7);
        api.B.shake = Math.max(api.B.shake || 0, 4); api.S.play('crit'); api.FX.dust(tgt.x, tgt.y, 8);
        if (tier >= 2) { // the drake follows up with a gout of fire
          let tk = 0;
          api.channel(u, 0.8, (api, u, dt2) => {
            u.swing = 0.2; const a = Math.atan2(tgt.y - u.y, tgt.x - u.x), mx = u.x + u.face * u.rad * 1.1;
            for (let i = 0; i < 2; i++) api.FX.flame(mx, u.y, 10, a + (api.R() - 0.5) * 0.6, 50);
            if ((tk -= dt2) > 0) return; tk = 0.15;
            for (const v of inCone(api, u, mx, u.y, a, 50, 0.45)) { api.damage(u, v, u.atk * u.ap * 0.3, { fire: true, type: 'fire' }); if (v.alive) stat(api, v, 'burn', 2.5, u.atk * 0.1, u); }
          });
        } else if (u.channel) u.channel.t = 0;
      }
    });
  };

  AB.dragonfolk_breath = (api, u, t, tier) => {
    let tk = 0; const len = [44, 52, 62][tier - 1];
    api.S.play('whoosh');
    if (tier >= 2) api.buff(u, 'armor', 20, 3);
    api.channel(u, 1.2, (api, u, dt, el) => {
      const tgt = u.tgt && u.tgt.alive ? u.tgt : api.nearest(u, api.enemies(u)); if (!tgt) return;
      u.face = Math.sign(tgt.x - u.x) || u.face; u.swing = 0.2;
      const m = mouth(u, u.spr.atk[1]), a = Math.atan2(tgt.y - u.y, tgt.x - m.x);
      for (let i = 0; i < 2; i++) api.FX.flame(m.x, u.y, m.z, a + (api.R() - 0.5) * 0.7, len);
      if ((tk -= dt) > 0) return; tk = 0.15;
      for (const v of inCone(api, u, m.x, u.y, a, len, 0.42)) { api.damage(u, v, u.atk * u.ap * 0.35, { fire: true, type: 'fire' }); if (v.alive) stat(api, v, 'burn', 2.5, u.atk * 0.1, u); }
      if (tier >= 3) api.T.ignite(m.x + Math.cos(a) * len * 0.7, u.y + Math.sin(a) * len * 0.7, 6, 0.8);
      if (tier >= 3 && el > 1.05 && !u._fury) { u._fury = 1; api.buff(u, 'aspd', 1.4, 4); api.label(u, 'Fury'); }
    });
    u._fury = 0;
  };

  AB.kobold_pebbles = (api, u, t, tier) => {
    const n = tier >= 2 ? 5 : 3, foes = api.enemies(u).filter((v) => api.dist(u, v) < u.range + 30 && !(v.invis > 0));
    if (!foes.length && t) foes.push(t);
    for (let i = 0; i < n && foes.length; i++) {
      const v = i === 0 && t && t.alive ? t : pick(api, foes);
      api.shoot(u, v, { kind: 'rock', dmg: u.atk * u.ap * 1.1, speed: 190 + i * 15, arc: 10 + i * 3,
        onHit: tier >= 3 ? (api, h) => stat(api, h, 'burn', 2, u.atk * 0.3, u) : null });
    }
  };

  G.DRAGON_ART = { drawDragon, vol, ell, poly, tones, tube, curve, scales, cached, frame };
})();
