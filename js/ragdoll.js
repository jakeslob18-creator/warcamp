// ===== WARCAMP — ragdoll deaths: bodies go limp and flop, tumble or fly under verlet physics =====
// A dying unit's own sprite frame is cut into bands along its body: feet → shins → thighs → torso → head for upright
// bodies, tail → haunch → shoulders → head for long ones. The band ends are verlet points joined by rigid sticks, the
// joints have anatomical limits (knees bend one way, the spine barely bends, necks and tails flop), and the legs of
// four-legged bodies hang off the belly as limbs of their own. Muscle tone fades over a fraction of a second, so a
// body buckles, topples or is thrown by the killing blow, bounces, and comes to rest limp; then it's baked into a
// ground decal. Skeletons and constructs fall apart at the joints instead. Used by fx.js (die / dyingUpdate / drawDying).
G.Ragdoll = (() => {
  const GRAV = 430, H = 1 / 120, ITER = 5, plans = new WeakMap();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrap = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
  const KIND = { biped: 1, quad: 1, spider: 1, serpent: 1, bones: 1, construct: 1 };

  // ---------- the cut: computed once per frame canvas and body type ----------
  function plan(f, body, noLegs) {
    let e = plans.get(f.c); if (!e) plans.set(f.c, (e = {}));
    const key = body + (noLegs ? 0 : 1); if (e[key]) return e[key];
    const bb = G.bboxOf(f.c), D = bb.D, W = f.c.width, ax = f.ax, ay = f.ay, A = (x, y) => D[(y * W + x) * 4 + 3] > 40;
    const broken = body === 'bones' || body === 'construct';
    const horiz = body === 'quad' || body === 'spider' || body === 'serpent' || (broken && bb.w > bb.h * 1.3);
    const ov = Math.max(bb.w, bb.h) > 60 ? 3 : Math.max(bb.w, bb.h) > 30 ? 2 : 1, pts = [], segs = [], joints = [], legs = [];
    let size;
    if (!horiz) {
      const zTop = Math.max(3, ay - bb.y0), z0 = Math.max(0, ay - 1 - bb.y1), tall = zTop - z0;
      const small = tall < 15, fr = small ? [0, 0.45, 0.8, 1] : [0, 0.24, 0.47, 0.78, 1];
      const lim = small ? [[-1.5, 0.4], [-0.8, 0.8]] : tall > 45 ? [[-0.1, 1.5], [-1.4, 0.3], [-0.7, 0.7]] : [[-0.15, 2.3], [-1.9, 0.35], [-0.8, 0.8]]; // bulky bodies bend less (and hide their joints better)
      for (const q of fr) pts.push({ x: 0, z: z0 + tall * q });
      for (let k = 0; k < fr.length - 1; k++) {
        const ok = Math.max(ov, Math.round((pts[k + 1].z - pts[k].z) * 0.3));
        const yTop = k === fr.length - 2 ? bb.y0 : Math.max(bb.y0, Math.round(ay - pts[k + 1].z) - ok);
        const yBot = k === 0 ? bb.y1 : Math.min(bb.y1, Math.round(ay - pts[k].z) + ok);
        let sb = 0, sf = 0, n = 0; // how far the band reaches behind / in front of the spine (mean of row extents, so a lone spear tip doesn't count)
        for (let y = yTop; y <= yBot; y++) { let mn = -1, mx = -1; for (let x = bb.x0; x <= bb.x1; x++) if (A(x, y)) { if (mn < 0) mn = x; mx = x; } if (mn >= 0) { sb += Math.max(0, ax - mn); sf += Math.max(0, mx - ax); n++; } }
        const cap = Math.max(1.5, tall * 0.3);
        segs.push({ a: k, b: k + 1, sx: bb.x0, sy: yTop, sw: bb.w, sh: yBot - yTop + 1, th0: Math.PI / 2, eP: Math.min(cap, n ? sb / n : 1), eN: Math.min(cap, n ? sf / n : 1) });
        if (k > 0) joints.push({ p: k, i: k - 1, j: k, lo: lim[k - 1][0], hi: lim[k - 1][1] });
      }
      size = tall;
    } else {
      // the belly: the lowest row that is mostly body; below it there are only legs
      const cov = []; let mc = 0;
      for (let y = bb.y0; y <= bb.y1; y++) { let n = 0; for (let x = bb.x0; x <= bb.x1; x++) if (A(x, y)) n++; cov[y] = n; if (n > mc) mc = n; }
      let yb = bb.y1; for (let y = bb.y1; y >= bb.y0; y--) if (cov[y] >= mc * 0.5) { yb = y; break; }
      const hasLegs = !noLegs && !broken && body !== 'serpent' && bb.y1 - yb >= 3;
      const bot = hasLegs ? yb : bb.y1, zb = ay - bot, zT = ay - bb.y0, zs = zb + (zT - zb) * 0.38, ys = ay - zs;
      const fr = body === 'serpent' ? [0, 0.17, 0.34, 0.5, 0.67, 0.84, 1] : body === 'spider' ? [0, 0.42, 0.72, 1] : broken ? [0, 0.34, 0.67, 1] : [0, 0.2, 0.46, 0.7, 1];
      const QL = [[-1.1, 1.1], [-0.45, 0.45], [-1.35, 0.6]], lim = body === 'serpent' ? [-0.55, 0.55] : body === 'spider' ? [-0.25, 0.25] : null;
      const xs = fr.map((q) => Math.round(bb.x0 + q * (bb.w - 1)));
      for (const x of xs) pts.push({ x: x - ax, z: zs });
      const yB = Math.min(bb.y1, bot + (hasLegs ? ov : 0));
      for (let k = 0; k < xs.length - 1; k++) {
        const ok = broken ? ov : Math.max(ov, Math.round((xs[k + 1] - xs[k]) * 0.25));
        const x0 = k === 0 ? bb.x0 : Math.max(bb.x0, xs[k] - ok), x1 = k === xs.length - 2 ? bb.x1 : Math.min(bb.x1, xs[k + 1] + ok);
        let su = 0, sd = 0, n = 0;
        for (let x = x0; x <= x1; x++) { let mn = -1, mx = -1; for (let y = bb.y0; y <= yB; y++) if (A(x, y)) { if (mn < 0) mn = y; mx = y; } if (mn >= 0) { su += Math.max(0, ys - mn); sd += Math.max(0, mx - ys); n++; } }
        segs.push({ a: k, b: k + 1, sx: x0, sy: bb.y0, sw: x1 - x0 + 1, sh: yB - bb.y0 + 1, th0: 0, eP: n ? su / n : 1, eN: Math.max(1, n ? sd / n : 1) });
        if (k > 0 && !broken) { const L = lim || QL[Math.min(QL.length - 1, k - 1)]; joints.push({ p: k, i: k - 1, j: k, lo: L[0], hi: L[1] }); }
      }
      if (hasLegs) { // hind and front legs, each a limb hanging from the belly
        const mid = bb.x0 + bb.w / 2, grp = [[1e9, -1], [1e9, -1]];
        for (let x = bb.x0; x <= bb.x1; x++) { let any = false; for (let y = yb + 1; y <= bb.y1 && !any; y++) any = A(x, y); if (any) { const g = x < mid ? grp[0] : grp[1]; g[0] = Math.min(g[0], x); g[1] = Math.max(g[1], x); } }
        grp.forEach(([ca, cb], gi) => {
          if (cb < 0) return; const pc = (ca + cb) / 2; let k = 0; while (k < segs.length - 1 && xs[k + 1] < pc) k++;
          const sx = Math.max(bb.x0, ca - ov), sy = Math.max(bb.y0, yb - ov);
          legs.push({ seg: k, rx: pc - ax, rz: ay - yb, len: Math.max(2, bb.y1 + 1 - yb), sx, sy, sw: Math.min(bb.x1, cb + ov) - sx + 1, sh: bb.y1 - sy + 1, pc, yb, splay: gi ? 1 : -1 });
        });
      }
      size = Math.max(zT, bb.w * 0.6);
    }
    return (e[key] = { pts, segs, joints, legs, broken, horiz, size, ax, ay, bb });
  }

  // ---------- a body in motion ----------
  // o: { f, src (canvas drawn: wounded frame), body, mat, x, y, face, alt, kd (+1 thrown forward / -1 backward, in the body's own facing),
  //      over (overkill 0..1), heavy (killed by a heavy hitter), ranged, mvx, wl, wr (field edges), big, noLegs }
  function make(o) {
    if (!KIND[o.body] || !o.f || !o.f.c) return null;
    const P = plan(o.f, o.body, o.noLegs);
    let pts = P.pts, segs = P.segs;
    if (P.broken) { const np = [], ns = []; segs.forEach((s) => { np.push(pts[s.a], pts[s.b]); ns.push(Object.assign({}, s, { a: np.length - 2, b: np.length - 1 })); }); pts = np; segs = ns; }
    const n = pts.length, X = new Float64Array(n), Z = new Float64Array(n), PX = new Float64Array(n), PZ = new Float64Array(n), r = new Float64Array(n);
    const m = clamp(P.size / 20, 0.7, 4.5), sq = Math.sqrt(m), air = o.alt > 6, face = o.face || 1;
    let V = (o.heavy ? 95 : 32) * (1 + 1.6 * (o.over || 0)), U = (o.heavy ? 85 : 18) * (1 + 2 * (o.over || 0));
    if (o.ranged) { V *= 0.55; U *= 0.35; }
    if (air) U = 8;
    V /= sq; U /= sq;
    const mom = clamp((o.mvx || 0) * face, -60, 60) * 0.55, zTop = Math.max(...pts.map((p) => p.z)) || 1;
    let cx = 0, cz = 0, xMax = -1e9; for (const p of pts) { cx += p.x / n; cz += p.z / n; xMax = Math.max(xMax, p.x); }
    const rnd = () => Math.random() - 0.5, sgn = Math.random() < 0.5 ? -1 : 1;
    const spin = o.body === 'spider' ? -o.kd * 8.5 : air ? sgn * (1.8 + Math.random() * 1.6) / Math.sqrt(sq) : 0;
    // upright bodies die one of three ways: thrown back by the blow, lurching forward onto the face, or crumpling at the knees
    let kd = o.kd, style = 'back';
    if (!P.horiz && !P.broken && !air && !o.heavy) { const q = Math.random(); if (q < 0.28) { style = 'crumple'; V *= 0.15; U = 0; } else if (q < 0.5) { style = 'fwd'; kd = -kd; V *= 0.75; } }
    const wph = Math.random() * 6.28;
    for (let i = 0; i < n; i++) {
      const p = pts[i], w = P.horiz ? 1 : Math.pow(clamp(p.z / zTop, 0, 1), 0.9);
      let vx = kd * V * (P.horiz ? 0.8 : w) + mom, vz = U * (P.horiz ? 1 : 0.35 + 0.65 * w);
      if (style === 'crumple' && i === 1) vx += 26 * sgn / sq; // knees buckle and the body folds down onto itself
      if (style === 'fwd' && i === 1) vx += kd * 14 / sq;
      if (o.body === 'spider') vz += 70;
      if (o.body === 'quad' && !air && xMax > cx) { const fq = clamp((p.x - cx) / (xMax - cx), 0, 1); vz += fq * (o.big ? 58 : 26) / Math.sqrt(sq); } // a last rear-up of the head and shoulders before the crash
      if (o.body === 'serpent') { vz += Math.sin(i * 1.3 + wph) * 55; vx += Math.cos(i * 1.3 + wph) * 14; } // death throes
      vx += -spin * (p.z - cz); vz += spin * (p.x - cx);
      if (!P.horiz && i === n - 1) vx += rnd() * 6; // break the symmetry so even an unpushed body folds somewhere
      X[i] = p.x; Z[i] = p.z + (air ? o.alt : 0); PX[i] = X[i] - vx * H; PZ[i] = Z[i] - vz * H;
    }
    if (P.broken) for (let s = 0; s < segs.length; s++) { // pieces scatter and spin on their own
      const sc = o.body === 'construct' ? 0.4 : 1, a = segs[s].a, b = segs[s].b, kx = rnd() * 50 * sc, kz = Math.random() * 35 * sc, tw = rnd() * 40;
      PX[a] -= kx * H; PX[b] -= kx * H; PZ[a] -= (kz + tw) * H; PZ[b] -= (kz - tw) * H;
    }
    const legs = P.legs.map((l) => ({ l, tx: l.rx, tz: Math.max(0, l.rz - l.len), ptx: l.rx - (o.kd * V * 0.5 + l.splay * 22 + mom) * H, ptz: Math.max(0, l.rz - l.len), rx: l.rx, rz: l.rz }));
    if (air) for (const L of legs) { L.tz += o.alt; L.ptz += o.alt; L.rz += o.alt; }
    const toneT = air ? 0.05 : o.body === 'spider' ? 0.1 : P.horiz ? 0.28 + 0.07 * (m - 0.7) : 0.16 + 0.05 * (m - 0.7), x0 = o.x;
    let xMin = 1e9; for (const p of pts) xMin = Math.min(xMin, p.x);
    const supT = new Float64Array(n); for (let i = 0; i < n; i++) { const fq = xMax > xMin ? (pts[i].x - xMin) / (xMax - xMin) : 0.5; supT[i] = toneT * (1.3 - 0.75 * fq); }
    const lo = face > 0 ? o.wl - x0 : x0 - o.wr, hi = face > 0 ? o.wr - x0 : x0 - o.wl;
    return { P, pts, segs, n, X, Z, PX, PZ, r, legs, face, x0, supT, y: o.y, src: o.src, f: o.f, mat: o.mat, big: !!o.big, m, toneT, age: 0, still: 0, acc: 0, lo, hi, hits: 0, hitCD: new Float64Array(n), legSup: P.legs.length ? P.legs.reduce((a, l) => Math.max(a, l.len), 0) : 0 };
  }

  const segAng = (R, s) => Math.atan2(R.Z[s.b] - R.Z[s.a], R.X[s.b] - R.X[s.a]);
  function rotPt(R, i, cx, cz, a) { const c = Math.cos(a), s = Math.sin(a), dx = R.X[i] - cx, dz = R.Z[i] - cz; R.X[i] = cx + dx * c - dz * s; R.Z[i] = cz + dx * s + dz * c; }

  // ev: { impact(worldX, speed, isFirstBig) } — dust, blood, shake and thuds are the battle's business
  function substep(R, ev) {
    const { X, Z, PX, PZ, r, segs, n } = R, tone = Math.max(0, 1 - R.age / R.toneT), P = R.P;
    for (let i = 0; i < n; i++) { const vx = (X[i] - PX[i]) * 0.999, vz = (Z[i] - PZ[i]) * 0.999; PX[i] = X[i]; PZ[i] = Z[i]; X[i] += vx; Z[i] += vz - GRAV * H * H; }
    for (const L of R.legs) { const vx = (L.tx - L.ptx) * 0.998, vz = (L.tz - L.ptz) * 0.998; L.ptx = L.tx; L.ptz = L.tz; L.tx += vx; L.tz += vz - GRAV * H * H; }
    // how far each point must stay off the ground: the band's thickness on whichever side faces down
    r.fill(0);
    for (const s of segs) {
      const d = segAng(R, s) - s.th0, nx = -Math.sin(s.th0 + d), nz = Math.cos(s.th0 + d); // band normal (the +eP side)
      const dep = nz > 0 ? s.eN * nz : s.eP * -nz; if (dep > r[s.a]) r[s.a] = dep; if (dep > r[s.b]) r[s.b] = dep; void nx;
    }
    if (P.horiz && R.legSup && !P.broken) for (let i = 0; i < n; i++) { const ti = 1 - R.age / R.supT[i]; if (ti > 0) r[i] += R.legSup * Math.pow(ti, 1.4); } // legs give way, front ones first
    for (let it = 0; it < ITER; it++) {
      for (const s of segs) { // rigid sticks
        const a = s.a, b = s.b, rx = R.pts[b].x - R.pts[a].x, rz = R.pts[b].z - R.pts[a].z, L0 = Math.hypot(rx, rz) || 1;
        const dx = X[b] - X[a], dz = Z[b] - Z[a], L = Math.hypot(dx, dz) || 1e-6, k = (L - L0) / L * 0.5;
        X[a] += dx * k; Z[a] += dz * k; X[b] -= dx * k; Z[b] -= dz * k;
      }
      for (const j of P.broken ? [] : P.joints) { // joint limits + fading muscle tone pulling back toward the standing pose
        const si = segs[j.i], sj = segs[j.j], rel = wrap(segAng(R, sj) - segAng(R, si)), rest = sj.th0 - si.th0;
        let tgt = clamp(rel, j.lo, j.hi); if (tone > 0) tgt += (rest - tgt) * 0.3 * tone;
        const corr = wrap(tgt - rel); if (Math.abs(corr) < 1e-4) continue;
        // rotate the two outer points about the joint, then shift all three back so their centre doesn't move:
        // corrections must never push the body anywhere, or the ground and the joints feed energy into each other
        const p = j.p, A = si.a, Bq = sj.b, ax0 = X[A], az0 = Z[A], bx0 = X[Bq], bz0 = Z[Bq];
        rotPt(R, Bq, X[p], Z[p], corr * 0.5); rotPt(R, A, X[p], Z[p], -corr * 0.5);
        const sx = (X[A] - ax0 + X[Bq] - bx0) / 3, sz = (Z[A] - az0 + Z[Bq] - bz0) / 3;
        X[A] -= sx; Z[A] -= sz; X[Bq] -= sx; Z[Bq] -= sz; X[p] -= sx; Z[p] -= sz;
      }
      const last = it === ITER - 1;
      for (let i = 0; i < n; i++) {
        if (X[i] < R.lo) { X[i] = R.lo; if (last) PX[i] = X[i] + (X[i] - PX[i]) * 0.3; } else if (X[i] > R.hi) { X[i] = R.hi; if (last) PX[i] = X[i] + (X[i] - PX[i]) * 0.3; }
        if (Z[i] < r[i]) {
          const vz = (Z[i] - PZ[i]) / H; Z[i] = r[i];
          if (last) {
            if (vz < -70 && R.hitCD[i] <= 0) { R.hitCD[i] = 0.25; ev.impact(R.x0 + R.face * X[i], -vz, R); R.hits++; }
            PZ[i] = Z[i] + vz * H * 0.25; PX[i] = X[i] - (X[i] - PX[i]) * 0.9; // bounce a little, scrape to a stop
          }
        }
      }
    }
    // legs: the root rides its body band; the hoof end swings, splays and drags on the ground
    for (const L of R.legs) {
      const s = segs[L.l.seg], d = segAng(R, s) - s.th0, c = Math.cos(d), sn = Math.sin(d), ox = L.l.rx - R.pts[s.a].x, oz = L.l.rz - R.pts[s.a].z;
      L.rx = X[s.a] + ox * c - oz * sn; L.rz = Z[s.a] + ox * sn + oz * c;
      for (let it = 0; it < 3; it++) {
        let dx = L.tx - L.rx, dz = L.tz - L.rz; const len = Math.hypot(dx, dz) || 1e-6; L.tx = L.rx + dx / len * L.l.len; L.tz = L.rz + dz / len * L.l.len;
        dx = L.tx - L.rx; dz = L.tz - L.rz; const down = d - Math.PI / 2, rel = wrap(Math.atan2(dz, dx) - down);
        let tg = clamp(rel, -1.75, 1.75); tg *= 1 - (0.04 + 0.35 * tone);
        if (Math.abs(tg - rel) > 1e-4) { const a = down + tg; L.tx = L.rx + Math.cos(a) * L.l.len; L.tz = L.rz + Math.sin(a) * L.l.len; }
        if (L.tz < 0.5) { L.tz = 0.5; if (it === 2) { PZfix(L); } }
      }
    }
    for (let i = 0; i < n; i++) if (R.hitCD[i] > 0) R.hitCD[i] -= H;
    R.age += H;
  }
  function PZfix(L) { L.ptz = L.tz; L.ptx = L.tx - (L.tx - L.ptx) * 0.985; }

  function step(R, dt, ev) {
    R.acc += Math.min(dt, 1 / 20);
    let moved = 0;
    while (R.acc >= H) { R.acc -= H; substep(R, ev); }
    for (let i = 0; i < R.n; i++) moved = Math.max(moved, Math.abs(R.X[i] - R.PX[i]) + Math.abs(R.Z[i] - R.PZ[i]));
    R.still = moved / H < 7 ? R.still + dt : 0;
    let low = 1e9; for (let i = 0; i < R.n; i++) low = Math.min(low, R.Z[i] - R.r[i]);
    R.air = Math.max(0, low);
    return (R.still > 0.3 && R.age > 0.45) || R.age > 3.6;
  }

  // ---------- drawing (local space: x forward, canvas y down; the caller translates to the ground point and mirrors for facing) ----------
  function drawParts(c, R, img, bounds) {
    const { X, Z, segs, pts } = R, ax = R.P.ax, ay = R.P.ay;
    const put = (px, pz, ang, sx, sy, sw, sh, dx, dy) => {
      if (bounds) { const co = Math.cos(-ang), si = Math.sin(-ang); for (const [qx, qy] of [[dx, dy], [dx + sw, dy], [dx, dy + sh], [dx + sw, dy + sh]]) { const wx = px + qx * co - qy * si, wy = -pz + qx * si + qy * co; if (wx < bounds[0]) bounds[0] = wx; if (wy < bounds[1]) bounds[1] = wy; if (wx > bounds[2]) bounds[2] = wx; if (wy > bounds[3]) bounds[3] = wy; } return; }
      c.save(); c.translate(px, -pz); if (Math.abs(ang) > 0.002) c.rotate(-ang); c.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh); c.restore();
    };
    for (const L of R.legs) { const l = L.l, ang = Math.atan2(L.tz - L.rz, L.tx - L.rx) + Math.PI / 2; put(L.rx, L.rz, ang, l.sx, l.sy, l.sw, l.sh, l.sx - l.pc, l.sy - l.yb); }
    for (const s of segs) { const ang = segAng(R, s) - s.th0, pa = pts[s.a]; put(X[s.a], Z[s.a], ang, s.sx, s.sy, s.sw, s.sh, s.sx - ax - pa.x, s.sy - ay + pa.z); }
  }
  function draw(c, R, o) { // o: { darken, white }
    c.save(); c.translate(Math.round(R.x0), Math.round(R.y)); if (R.face < 0) c.scale(-1, 1);
    if (R.air > 2) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 0, Math.max(4, R.P.size * 0.35), Math.max(2, R.P.size * 0.12), 0, 0, 7); c.fill(); }
    drawParts(c, R, R.src);
    if (o && o.darken > 0) { c.globalAlpha = o.darken; drawParts(c, R, G.tintOf(R.src, R.mat === 'flesh' ? '#280606' : '#0a080c')); c.globalAlpha = 1; }
    if (o && o.white > 0) { c.globalAlpha = o.white; drawParts(c, R, G.whiteOf(R.f.c)); c.globalAlpha = 1; }
    c.restore();
  }
  // the final pose, baked into a ground decal { c, ox, oy } (local space, facing right; the decal layer mirrors it)
  function bake(R) {
    const b = [1e9, 1e9, -1e9, -1e9]; drawParts(null, R, null, b);
    const x0 = Math.floor(b[0]) - 2, y0 = Math.floor(b[1]) - 2, w = Math.ceil(b[2]) - x0 + 3, h = Math.ceil(b[3]) - y0 + 3;
    if (!(w > 0 && h > 0) || w > 2000 || h > 2000) return null;
    const [cv, g] = G.Art.canvas(w, h); g.imageSmoothingEnabled = false; g.translate(-x0, -y0); drawParts(g, R, R.src); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = R.mat === 'flesh' ? 'rgba(40,6,6,0.36)' : 'rgba(10,8,12,0.38)'; g.fillRect(0, 0, w, h);
    return { c: cv, ox: x0, oy: y0 };
  }
  return { ok: (body) => !!KIND[body], plan, make, step, draw, bake };
})();
