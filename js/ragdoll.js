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
  // Joints sit where the body really bends: the neck is the narrowest row between shoulders and head (or the thinnest
  // column between chest and head for long bodies), the hips are where the two legs join the torso. Each band reaches a
  // pixel or two back into the band before it (never forward), and a cap of the body's own colour sits behind every joint,
  // so a bent neck pivots cleanly instead of showing a gap or a doubled head.
  function plan(f, body, noLegs) {
    let e = plans.get(f.c); if (!e) plans.set(f.c, (e = {}));
    const key = body + (noLegs ? 0 : 1); if (e[key]) return e[key];
    const bb = G.bboxOf(f.c), D = bb.D, W = f.c.width, ax = f.ax, ay = f.ay, A = (x, y) => D[(y * W + x) * 4 + 3] > 40;
    const broken = body === 'bones' || body === 'construct';
    const horiz = body === 'quad' || body === 'spider' || body === 'serpent' || (broken && bb.w > bb.h * 1.3);
    const big = Math.max(bb.w, bb.h), ov = big > 60 ? 3 : big > 30 ? 2 : 1, pts = [], segs = [], joints = [], legs = [], caps = [];
    // the solid run of body at a row (or column) through/near a given position: [from, to] or null
    const runRow = (y, cx) => { cx = Math.round(cx); let x = -1; for (let d = 0; d <= 6 && x < 0; d++) { if (cx + d <= bb.x1 && A(cx + d, y)) x = cx + d; else if (cx - d >= bb.x0 && A(cx - d, y)) x = cx - d; } if (x < 0) return null; let a = x, b = x; while (a > bb.x0 && A(a - 1, y)) a--; while (b < bb.x1 && A(b + 1, y)) b++; return [a, b]; };
    const runCol = (x, cy, y1 = bb.y1) => { cy = Math.round(cy); let y = -1; for (let d = 0; d <= 6 && y < 0; d++) { if (cy + d <= y1 && A(x, cy + d)) y = cy + d; else if (cy - d >= bb.y0 && A(x, cy - d)) y = cy - d; } if (y < 0) return null; let a = y, b = y; while (a > bb.y0 && A(x, a - 1)) a--; while (b < y1 && A(x, b + 1)) b++; return [a, b]; };
    let size;
    if (!horiz) {
      const zTop = Math.max(3, ay - bb.y0), z0 = Math.max(0, ay - 1 - bb.y1), tall = zTop - z0, small = tall < 15;
      const rowOf = (z) => clamp(Math.round(ay - z), bb.y0, bb.y1), zOf = (y) => ay - y;
      // hips: scanning up from the feet, the first row where one solid run spans the body (the legs have joined)
      let hipY = rowOf(z0 + tall * 0.47);
      { const lo = rowOf(z0 + tall * 0.18), hi = rowOf(z0 + tall * 0.62), wide = []; let mx = 0;
        for (let y = lo; y >= hi; y--) { const r = runRow(y, ax); const w = r ? r[1] - r[0] + 1 : 0; wide.push([y, w]); if (w > mx) mx = w; }
        const hit = wide.find(([, w], i) => i > 1 && w >= mx * 0.7 && wide[i - 1][1] < w * 0.75); if (hit) hipY = hit[0]; }
      // neck: the narrowest solid row between the shoulders (widest row of the upper body) and the top of the head
      let neckY = rowOf(z0 + tall * 0.78);
      { const lo = rowOf(z0 + tall * 0.5), hi = rowOf(z0 + tall * 0.93); let sy = lo, sw = 0;
        for (let y = lo; y >= hi; y--) { const r = runRow(y, ax); const w = r ? r[1] - r[0] + 1 : 0; if (w > sw) { sw = w; sy = y; } }
        // a neck has a wider head above it (the top of a round skull is narrow too, but nothing wider sits above that)
        const ws = []; for (let y = sy - 1; y >= bb.y0; y--) { const r = runRow(y, ax); ws.push([y, r ? r[1] - r[0] + 1 : 0]); }
        let ny = -1, nw = 1e9;
        for (let i = 0; i < ws.length; i++) { const [y, w] = ws[i]; if (w <= 0 || y < hi) continue; let above = 0; for (let j = i + 1; j < ws.length; j++) above = Math.max(above, ws[j][1]);
          if (above >= w * 1.2 && above >= 3 && w < nw) { nw = w; ny = y; } }
        if (ny > 0 && nw <= sw * 0.85 && zOf(ny) > zOf(hipY) + tall * 0.18 && zTop - zOf(ny) >= Math.max(3, tall * 0.12)) neckY = ny; }
      const midOf = (y) => { const r = runRow(y, ax); return r ? (r[0] + r[1]) / 2 - ax : 0; };
      // three parts: legs | torso | head. (A knee cut sliced every cape, tunic, robe and low-held weapon in two as the
      // shins folded, so the legs stay one piece; the body folds at the hips and the head lolls.)
      const zs = [z0, zOf(hipY), zOf(neckY), zTop];
      for (let i = 0; i < zs.length; i++) { const y = rowOf(zs[i]); pts.push({ x: i === 0 ? midOf(Math.min(bb.y1, y)) * 0.5 : i === zs.length - 1 ? midOf(neckY) : midOf(y), z: zs[i] }); }
      const lim = small ? [[-1.1, 0.3], [-0.8, 0.8]] : tall > 45 ? [[-0.8, 0.22], [-0.55, 0.55]] : [[-1.0, 0.28], [-0.7, 0.7]]; // bulky bodies bend less
      for (let k = 0; k < zs.length - 1; k++) {
        const yTop = k === zs.length - 2 ? bb.y0 : rowOf(zs[k + 1]) + 1, yBot = k === 0 ? bb.y1 : rowOf(zs[k]); // bands split the rows exactly: every pixel has one owner
        const pa = pts[k], pb = pts[k + 1];
        let sb = 0, sf = 0, n = 0; // how far the band reaches behind / in front of its axis (mean of row extents, so a lone spear tip doesn't count)
        // thickness of the body itself (the solid run through the axis), so a held bow or spear doesn't prop the corpse up
        for (let y = yTop; y <= yBot; y++) { const t = clamp((zOf(y) - pa.z) / Math.max(1, pb.z - pa.z), 0, 1), axl = ax + pa.x + (pb.x - pa.x) * t, rr = runRow(y, axl); if (rr) { sb += Math.max(0, axl - rr[0]); sf += Math.max(0, rr[1] - axl); n++; } }
        const cap = Math.max(1.5, tall * 0.22);
        segs.push({ a: k, b: k + 1, r0: yTop, r1: yBot, sx: bb.x0, sy: yTop, sw: bb.w, sh: yBot - yTop + 1, th0: Math.atan2(pb.z - pa.z, pb.x - pa.x), eP: Math.min(cap, n ? sb / n : 1), eN: Math.min(cap, n ? sf / n : 1) });
        if (k > 0) { const rest = segs[k].th0 - segs[k - 1].th0; joints.push({ p: k, i: k - 1, j: k, lo: rest + lim[k - 1][0], hi: rest + lim[k - 1][1] }); } // limits around its own standing pose (a hunched brute's neck already leans)
      }
      size = tall;
    } else {
      // the belly: the lowest row that is mostly body; below it there are only legs
      const cov = []; let mc = 0;
      for (let y = bb.y0; y <= bb.y1; y++) { let n = 0; for (let x = bb.x0; x <= bb.x1; x++) if (A(x, y)) n++; cov[y] = n; if (n > mc) mc = n; }
      let yb = bb.y1; for (let y = bb.y1; y >= bb.y0; y--) if (cov[y] >= mc * 0.5) { yb = y; break; }
      if (body === 'quad' && !noLegs && bb.y1 - yb < 3) yb = bb.y1 - Math.max(3, Math.round((bb.y1 - bb.y0) * 0.28)); // thick-legged beasts (bears): the lowest part is still legs
      const hasLegs = !noLegs && !broken && body !== 'serpent' && bb.y1 - yb >= 3;
      const bot = hasLegs ? yb : bb.y1, zb = ay - bot, zT = ay - bb.y0, zs = zb + (zT - zb) * 0.38, ys = ay - zs;
      const colExt = (x) => { const r = runCol(x, ys, bot); return r ? r[1] - r[0] + 1 : 0; };
      // four-legged bodies: the tail, ONE rigid torso (never split across the back) and the head; serpents bend all along
      let fr = body === 'serpent' ? [0, 0.17, 0.34, 0.5, 0.67, 0.84, 1] : body === 'spider' ? [0, 0.42, 0.72, 1] : broken ? [0, 0.34, 0.67, 1] : [0, 0.2, 0.72, 1];
      if (body === 'quad') { // the neck: the thinnest column between the chest and the head
        let cx = Math.round(bb.x0 + bb.w * 0.5), ce = 0; for (let x = Math.round(bb.x0 + bb.w * 0.4); x <= bb.x0 + bb.w * 0.8; x++) { const e2 = colExt(x); if (e2 > ce) { ce = e2; cx = x; } }
        // a neck has a taller head in front of it (a tapering snout is thin too, but nothing taller sits beyond its tip)
        const es = []; for (let x = cx + 1; x <= bb.x1; x++) es.push([x, colExt(x)]);
        let nx = -1, ne = 1e9;
        for (let i = 0; i < es.length; i++) { const [x, e2] = es[i]; if (e2 <= 0 || x > bb.x0 + bb.w * 0.85) continue; let ahead = 0; for (let j = i + 1; j < es.length; j++) ahead = Math.max(ahead, es[j][1]);
          if (ahead >= e2 * 1.15 && ahead >= 3 && e2 < ne) { ne = e2; nx = x; } }
        if (nx > 0 && ne <= ce * 0.85) { const q = (nx - bb.x0) / (bb.w - 1); if (q > 0.5 && q < 0.86) fr = [0, 0.2, q, 1]; }
        if (f.ragNeck != null) { const q = (f.ragNeck - bb.x0) / (bb.w - 1); if (q > 0.4 && q < 0.9) fr = [0, 0.2, q, 1]; } } // a sprite can say where its neck is (several heads on one body)
      const QL = [[-1.1, 1.1], [-1.35, 0.6]], lim = body === 'serpent' ? [-0.55, 0.55] : body === 'spider' ? [-0.25, 0.25] : null; // tail joint, neck joint
      const xs = fr.map((q) => Math.round(bb.x0 + q * (bb.w - 1)));
      const midZ = (x) => { const r = runCol(clamp(x, bb.x0, bb.x1), ys, bot); return r ? ay - (r[0] + r[1]) / 2 : zs; };
      for (let i = 0; i < xs.length; i++) pts.push({ x: xs[i] - ax, z: body === 'quad' && i >= xs.length - 2 ? midZ(xs[i] - (i === xs.length - 1 ? 3 : 0)) : zs });
      const yB = Math.min(bb.y1, bot + (hasLegs ? ov : 0));
      for (let k = 0; k < xs.length - 1; k++) {
        const x0 = k === 0 ? bb.x0 : xs[k], x1 = k === xs.length - 2 ? bb.x1 : xs[k + 1] - 1; // bands split the columns exactly
        const pa = pts[k], pb = pts[k + 1];
        let su = 0, sd = 0, n = 0;
        for (let x = x0; x <= x1; x++) { const t = clamp((x - ax - pa.x) / Math.max(1, pb.x - pa.x), 0, 1), axr = ay - (pa.z + (pb.z - pa.z) * t), rc = runCol(x, axr, yB); if (rc) { su += Math.max(0, axr - rc[0]); sd += Math.max(0, rc[1] - axr); n++; } }
        segs.push({ a: k, b: k + 1, c0: x0, c1: x1, sx: x0, sy: bb.y0, sw: x1 - x0 + 1, sh: bb.y1 - bb.y0 + 1, th0: Math.atan2(pb.z - pa.z, pb.x - pa.x), eP: n ? su / n : 1, eN: Math.max(1, n ? sd / n : 1), thick: n ? (su + sd) / n : 0 });
        if (k > 0 && !broken) { const L = lim || QL[Math.min(QL.length - 1, k - 1)]; joints.push({ p: k, i: k - 1, j: k, lo: L[0], hi: L[1] }); }
      }
      // a bear, boar or owlbear has no real tail: its rear section is the rump, as deep as the trunk. Bent like a tail it
      // would fold the haunches up over the back, so that joint stays almost stiff
      if (body === 'quad' && !broken && joints[0] && segs[1] && segs[0].thick >= segs[1].thick * 0.55) { const j0 = joints[0], rest = segs[1].th0 - segs[0].th0; j0.lo = rest - 0.12; j0.hi = rest + 0.12; }
      if (hasLegs) { // hind and front legs, each a limb hanging from the belly
        const mid = bb.x0 + bb.w / 2, grp = [[1e9, -1], [1e9, -1]];
        for (let x = Math.ceil(bb.x0 + bb.w * 0.12); x <= bb.x1 - bb.w * 0.12; x++) { let any = false; for (let y = yb + 1; y <= bb.y1 && !any; y++) any = A(x, y); if (any) { const g = x < mid ? grp[0] : grp[1]; g[0] = Math.min(g[0], x); g[1] = Math.max(g[1], x); } }
        grp.forEach(([ca, cb], gi) => {
          if (cb < 0) return; const pc = (ca + cb) / 2; let k = 0; while (k < segs.length - 1 && xs[k + 1] < pc) k++;
          legs.push({ seg: k, rx: pc - ax, rz: ay - yb, len: Math.max(2, bb.y1 + 1 - yb), ca, cb, sx: ca, sy: yb + 1, sw: cb - ca + 1, sh: bb.y1 - yb, pc, yb, splay: gi ? 1 : -1 });
        });
      }
      size = Math.max(zT, bb.w * 0.6);
    }
    // every opaque pixel belongs to exactly one part (a band, or a leg below the belly), so nothing is drawn twice or lost
    const H2 = f.c.height, own = new Int16Array(W * H2).fill(-1), S = segs.length;
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) {
      if (!A(x, y)) continue; let id = -1;
      if (!horiz) { for (let k = 0; k < S; k++) if (y >= segs[k].r0 && y <= segs[k].r1) { id = k; break; } }
      else { for (let i = 0; i < legs.length; i++) { const l = legs[i]; if (y > l.yb && x >= l.ca && x <= l.cb) { id = S + i; break; } } if (id < 0) for (let k = 0; k < S; k++) if (x >= segs[k].c0 && x <= segs[k].c1) { id = k; break; } }
      own[y * W + x] = id;
    }
    // things carried at the side cross the cut lines: an axe head or a hand hanging past the hips, a banner or a raised
    // hammer above the shoulders. Off to the side of the legs (outside the span of the feet) or of the head (outside
    // its own solid run), anything that reaches the torso's rows without passing through the legs or head goes with
    // the torso, so a bend at the hip or neck never slices it
    if (!horiz && !broken && S === 3) {
      const out = new Uint8Array(W * H2), lg = segs[0], hd = segs[2];
      let wx0 = 1e9, wx1 = -1; const fr = lg.r1 - Math.max(1, Math.round((lg.r1 - lg.r0 + 1) * 0.3));
      for (let y = fr; y <= lg.r1; y++) for (let x = bb.x0; x <= bb.x1; x++) if (own[y * W + x] === 0) { if (x < wx0) wx0 = x; if (x > wx1) wx1 = x; }
      for (let y = lg.r0; y <= lg.r1; y++) for (let x = bb.x0; x <= bb.x1; x++) if (own[y * W + x] === 0 && (x < wx0 - 1 || x > wx1 + 1)) out[y * W + x] = 1;
      const pa = pts[hd.a], pb = pts[hd.b];
      for (let y = hd.r0; y <= hd.r1; y++) { const t = clamp((ay - y - pa.z) / ((pb.z - pa.z) || 1), 0, 1), rr = runRow(y, ax + pa.x + (pb.x - pa.x) * t);
        for (let x = bb.x0; x <= bb.x1; x++) if (own[y * W + x] === 2 && !(rr && x >= rr[0] && x <= rr[1])) out[y * W + x] = 1; }
      const seen = new Uint8Array(W * H2);
      for (let i0 = 0; i0 < out.length; i0++) { if (!out[i0] || seen[i0]) continue; const px = [i0]; seen[i0] = 1; let toT = false;
        for (let q = 0; q < px.length; q++) { const qi = px[q], qx = qi % W, qy = (qi / W) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = qx + dx, yy = qy + dy; if (xx < bb.x0 || xx > bb.x1 || yy < bb.y0 || yy > bb.y1) continue; const k = yy * W + xx;
            if (own[k] === 1) toT = true; else if (out[k] && !seen[k] && own[k] === own[i0]) { seen[k] = 1; px.push(k); } } }
        if (toT) for (const qi of px) own[qi] = 1; }
    }
    // a piece that only touches its own part through a NEIGHBOUR's pixels (a wing tip, a hand, a banner or a shield that
    // hangs down past the hip line) belongs with that neighbour: otherwise it would stay with its rows and come away
    // from the rest of itself when the body bends there. Each part keeps its biggest connected piece; every other
    // piece joins the part it touches most.
    let k0 = 0; { let bv = -1; segs.forEach((sg, k) => { let v = 0; for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) if (own[y * W + x] === k) v++; if (v > bv) { bv = v; k0 = k; } }); } // the trunk
    if (!broken) for (let pass = 0; pass < 5; pass++) {
      const lab = new Int32Array(W * H2).fill(-1), comps = []; let moved = false;
      for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) {
        const i0 = y * W + x, id = own[i0]; if (id < 0 || lab[i0] >= 0) continue;
        const L = comps.length, px = [i0], cm = { id, px, touch: new Map() }; comps.push(cm); lab[i0] = L;
        for (let q = 0; q < px.length; q++) { const qi = px[q], qx = qi % W, qy = (qi / W) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = qx + dx, yy = qy + dy; if (xx < bb.x0 || xx > bb.x1 || yy < bb.y0 || yy > bb.y1) continue;
            const k = yy * W + xx, o2 = own[k]; if (o2 < 0) continue; if (o2 === id) { if (lab[k] < 0) { lab[k] = L; px.push(k); } } else cm.touch.set(o2, (cm.touch.get(o2) || 0) + 1); } } }
      // the part's own piece is the one its spine runs through (a big shield or wing in the same rows is not the body)
      const onAxis = (qi, id) => { if (id >= S) return false; const sg = segs[id], pa = pts[sg.a], pb = pts[sg.b], qx = qi % W, qy = (qi / W) | 0;
        if (!horiz) { const t = clamp((ay - qy - pa.z) / ((pb.z - pa.z) || 1), 0, 1); return Math.abs(qx - (ax + pa.x + (pb.x - pa.x) * t)) <= 1.5; }
        const t = clamp((qx - ax - pa.x) / ((pb.x - pa.x) || 1), 0, 1); return Math.abs(qy - (ay - (pa.z + (pb.z - pa.z) * t))) <= 1.5; };
      const axD = (qi, id) => { if (id >= S) return 0; const sg = segs[id], pa = pts[sg.a], pb = pts[sg.b], qx = qi % W - ax, qz = ay - ((qi / W) | 0), vx = pb.x - pa.x, vz = pb.z - pa.z, l2 = vx * vx + vz * vz || 1, t = clamp(((qx - pa.x) * vx + (qz - pa.z) * vz) / l2, 0, 1); return Math.hypot(qx - pa.x - vx * t, qz - pa.z - vz * t); };
      comps.forEach((cm) => { cm.ax = 0; cm.d = 1e9; for (const qi of cm.px) { if (onAxis(qi, cm.id)) cm.ax++; const dd = axD(qi, cm.id); if (dd < cm.d) cm.d = dd; } });
      const better = (q, m) => q.ax !== m.ax ? q.ax > m.ax : Math.abs(q.d - m.d) > 1 ? q.d < m.d : q.px.length > m.px.length; // on the spine, else nearest it, else biggest
      const main = new Map(); comps.forEach((cm, L) => { const m = main.get(cm.id); if (m === undefined || better(cm, comps[m])) main.set(cm.id, L); });
      // a stray piece joins the neighbour nearest the trunk (arms and weapons stay with the torso), then the one it touches most
      const rank = (id) => (id < S ? Math.abs(id - k0) : Math.abs(legs[id - S].seg - k0) + 1);
      comps.forEach((cm, L) => { if (main.get(cm.id) === L || !cm.touch.size) return;
        let to = -1, tn = 0; for (const [o2, c2] of cm.touch) if (to < 0 || rank(o2) < rank(to) || (rank(o2) === rank(to) && c2 > tn)) { tn = c2; to = o2; }
        if (to >= 0) { for (const qi of cm.px) own[qi] = to; moved = true; } });
      if (!moved) break;
    }
    // a section with no body on its spine (only a staff tip or the top of a raised weapon above a mis-measured neck)
    // isn't a body part: its pixels join the neighbour toward the trunk and that joint stays rigid
    if (!broken) for (let k = 0; k < S; k++) {
      if (k === k0) continue; const sg = segs[k], pa = pts[sg.a], pb = pts[sg.b]; let hit = 0, tot = 0;
      for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { if (own[y * W + x] !== k) continue; tot++;
        if (!horiz) { const t = clamp((ay - y - pa.z) / ((pb.z - pa.z) || 1), 0, 1); if (Math.abs(x - (ax + pa.x + (pb.x - pa.x) * t)) <= 1.5) hit++; }
        else { const t = clamp((x - ax - pa.x) / ((pb.x - pa.x) || 1), 0, 1); if (Math.abs(y - (ay - (pa.z + (pb.z - pa.z) * t))) <= 1.5) hit++; } }
      if (!tot || hit >= 2) continue;
      const to = k < k0 ? k + 1 : k - 1; for (let i = 0; i < own.length; i++) if (own[i] === k) own[i] = to;
      for (const jn of joints) if ((jn.i === k && jn.j === to) || (jn.j === k && jn.i === to)) { const rest = segs[jn.j].th0 - segs[jn.i].th0; jn.lo = jn.hi = rest; jn.rigid = true; }
    }
    // each joint's seam: everywhere the two parts touch near the joint, measured across the body from the pivot. A bend
    // opens a wedge along the whole seam (an arm or a staff that crosses the joint far from the spine included), and
    // the drawing fills that wedge with the parts' own pixels out to here
    if (!broken) joints.forEach((jn, ji) => {
      const pv = pts[jn.p]; let eP = 0, eN = 0, any = false;
      for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) {
        if (own[y * W + x] !== jn.i) continue;
        if (!horiz ? Math.abs((ay - y) - pv.z) > 3 : Math.abs((x - ax) - pv.x) > 3) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < bb.x0 || xx > bb.x1 || yy < bb.y0 || yy > bb.y1 || own[yy * W + xx] !== jn.j) continue;
          const o = !horiz ? (ax + pv.x) - (x + dx * 0.5 + 0.5) : (ay - pv.z) - (y + dy * 0.5 + 0.5); any = true; if (o > eP) eP = o; if (-o > eN) eN = -o; } }
      if (any) caps.push({ p: jn.p, j: ji, eP: eP + 0.5, eN: eN + 0.5 });
    });
    const rects = tightRects(own, W, bb, S + legs.length);
    // each leg also carries a few rows of the belly above its cut, drawn behind the body: when the leg swings, that overlap
    // turns inside the body instead of a seam opening where the leg meets the belly
    legs.forEach((l, i) => { const r = rects[S + i]; if (!r || r.sw <= 0 || broken) return; const e = Math.max(0, Math.min(6, Math.round((r.sw + 2) / 2), r.sy - bb.y0)); r.ext = e; r.sy -= e; r.sh += e; });
    segs.forEach((sg, k) => Object.assign(sg, rects[k])); legs.forEach((l, i) => Object.assign(l, rects[S + i]));
    return (e[key] = { pts, segs, joints, legs, caps, broken, horiz, size, ax, ay, bb, own, rects, W });
  }
  function tightRects(own, W, bb, n) {
    const R = []; for (let i = 0; i < n; i++) R.push({ sx: 1e9, sy: 1e9, ex: -1, ey: -1 });
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { const id = own[y * W + x]; if (id < 0) continue; const r = R[id]; if (x < r.sx) r.sx = x; if (y < r.sy) r.sy = y; if (x > r.ex) r.ex = x; if (y > r.ey) r.ey = y; }
    return R.map((r) => (r.ex < 0 ? { sx: 0, sy: 0, sw: 0, sh: 0 } : { sx: r.sx, sy: r.sy, sw: r.ex - r.sx + 1, sh: r.ey - r.sy + 1 }));
  }

  // ---------- blown apart: the joints let go ----------
  // For a big overkill the body comes apart at its joints, and each upright band also splits into the solid core of each
  // row and whatever sticks out behind or in front of it (arms, weapons), so heads, arms, torsos and legs fly separately.
  function planX(f, body) {
    let e = plans.get(f.c); if (!e) plans.set(f.c, (e = {}));
    const key = 'X' + body; if (e[key]) return e[key];
    const base = plan(f, body, false), bb = base.bb, D = bb.D, W = base.W, ax = f.ax, ay = f.ay, A = (x, y) => D[(y * W + x) * 4 + 3] > 40;
    const S = base.segs.length, own = new Int16Array(base.own.length).fill(-1), keyOf = new Map(), cnt = [], owner = [];
    const idFor = (k, part) => { const kk = k * 4 + part; if (!keyOf.has(kk)) { keyOf.set(kk, cnt.length); cnt.push(0); owner.push(k); } return keyOf.get(kk); };
    const coreRow = (y, cx) => { cx = Math.round(cx); let x = -1; for (let d = 0; d <= 4 && x < 0; d++) { if (A(cx + d, y)) x = cx + d; else if (A(cx - d, y)) x = cx - d; } if (x < 0) return null; let a = x, b = x; while (a > bb.x0 && A(a - 1, y)) a--; while (b < bb.x1 && A(b + 1, y)) b++; return [a, b]; };
    for (let y = bb.y0; y <= bb.y1; y++) {
      let core = null;
      for (let x = bb.x0; x <= bb.x1; x++) {
        const id0 = base.own[y * W + x]; if (id0 < 0) continue; let part = 0;
        if (!base.horiz && id0 < S) { if (!core) { const sg = base.segs[id0], pa = base.pts[sg.a], pb = base.pts[sg.b]; core = coreRow(y, ax + (pa.x + pb.x) / 2) || [x, x]; } part = x < core[0] - 1 ? 1 : x > core[1] + 1 ? 2 : 0; }
        const id = idFor(id0, part); own[y * W + x] = id; cnt[id]++;
      }
    }
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { const id = own[y * W + x]; if (id >= 0 && cnt[id] < 5) own[y * W + x] = idFor(owner[id], 0); } // scraps rejoin their band
    const rects = tightRects(own, W, bb, cnt.length), pts = [], segs = [];
    rects.forEach((rc, i) => {
      if (rc.sw <= 0) { segs.push({ a: 0, b: 0, sx: 0, sy: 0, sw: 0, sh: 0, th0: 0, eP: 0, eN: 0, empty: 1 }); return; }
      const up = rc.sh >= rc.sw, cxp = rc.sx + rc.sw / 2 - ax, czp = ay - (rc.sy + rc.sh / 2);
      const pa = up ? { x: cxp, z: ay - (rc.sy + rc.sh - 1) } : { x: rc.sx - ax, z: czp }, pb = up ? { x: cxp, z: Math.max(ay - rc.sy, ay - (rc.sy + rc.sh - 1) + 1.5) } : { x: Math.max(rc.sx + rc.sw - 1, rc.sx + 1.5) - ax, z: czp };
      pts.push(pa, pb); const half = (up ? rc.sw : rc.sh) / 2;
      segs.push({ a: pts.length - 2, b: pts.length - 1, sx: rc.sx, sy: rc.sy, sw: rc.sw, sh: rc.sh, th0: up ? Math.PI / 2 : 0, eP: half, eN: half });
    });
    if (!pts.length) pts.push({ x: 0, z: 0 }, { x: 0, z: 1 });
    return (e[key] = { pts, segs, joints: [], legs: [], caps: [], broken: true, split: true, horiz: base.horiz, size: base.size, ax, ay, bb, own, rects, W });
  }
  // the pixels a part owns, cut out of whichever picture is being drawn (wounded frame, white flash ...), cached per picture
  const partCache = new WeakMap();
  function partsFor(P, img) {
    let m = partCache.get(img); if (!m) partCache.set(img, (m = new Map()));
    let arr = m.get(P); if (arr) return arr;
    const W = img.width, Hh = img.height, ok = W === P.W, sd = img.getContext('2d').getImageData(0, 0, W, Hh).data;
    arr = P.rects.map((rc, id) => {
      if (rc.sw <= 0) return null; const [cv, g] = G.Art.canvas(rc.sw, rc.sh), im = g.createImageData(rc.sw, rc.sh), d = im.data;
      for (let y = 0; y < rc.sh; y++) for (let x = 0; x < rc.sw; x++) { const X0 = rc.sx + x, Y0 = rc.sy + y; if (!ok) continue; const o = P.own[Y0 * W + X0];
        if (o !== id && !(rc.ext && y < rc.ext && o >= 0 && o < P.segs.length)) continue; /* a leg's overlap rows come from the body above it */ const i = (Y0 * W + X0) * 4, j = (y * rc.sw + x) * 4; d[j] = sd[i]; d[j + 1] = sd[i + 1]; d[j + 2] = sd[i + 2]; d[j + 3] = sd[i + 3]; }
      g.putImageData(im, 0, 0); return cv;
    });
    m.set(P, arr); return arr;
  }

  // ---------- a body in motion ----------
  // o: { f, src (canvas drawn: wounded frame), body, mat, x, y, face, alt, kd (+1 thrown forward / -1 backward, in the body's own facing),
  //      over (overkill 0..1), heavy (killed by a heavy hitter), ranged, mvx, wl, wr (field edges), big, noLegs }
  function make(o) {
    if (!KIND[o.body] || !o.f || !o.f.c) return null;
    const P = o.explode ? planX(o.f, o.body) : plan(o.f, o.body, o.noLegs);
    let pts = P.pts, segs = P.segs;
    if (P.broken && !P.split) { const np = [], ns = []; segs.forEach((s) => { np.push(pts[s.a], pts[s.b]); ns.push(Object.assign({}, s, { a: np.length - 2, b: np.length - 1 })); }); pts = np; segs = ns; }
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
    if (o.explode) { // blown apart: every piece flies out from the middle of the body, spinning, then bounces and lands
      const pw = o.explode; let bx = 0, bz = 0; for (const p of pts) { bx += p.x / n; bz += p.z / n; }
      for (const sg of segs) {
        if (sg.empty) continue; const a = sg.a, b = sg.b, mx = (pts[a].x + pts[b].x) / 2, mz = (pts[a].z + pts[b].z) / 2;
        let dx = mx - bx, dz = mz - bz + 2; const L0 = Math.hypot(dx, dz) || 1; dx /= L0; dz /= L0;
        const pm = clamp(Math.sqrt(sg.sw * sg.sh) / 8, 0.6, 5), sp = (34 + 26 * pw) * (0.7 + Math.random() * 0.6) / Math.sqrt(pm); // thrown, but not across the map
        const vx = dx * sp + o.kd * 12 * pw + mom * 0.5, vz = Math.max(0, dz) * sp * 0.5 + (65 + 28 * pw) * (0.6 + Math.random() * 0.6) / Math.sqrt(pm);
        const ux = pts[b].x - pts[a].x, uz = pts[b].z - pts[a].z, L = Math.hypot(ux, uz) || 1, w = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * (4 + 3 * pw)) / Math.sqrt(pm), t = w * L / 2;
        const qx = -uz / L * t, qz = ux / L * t; // spin: the two ends move opposite ways across the piece
        for (const [i, sgn2] of [[a, -1], [b, 1]]) { X[i] = pts[i].x; Z[i] = pts[i].z + (air ? o.alt : 0); PX[i] = X[i] - (vx + sgn2 * qx) * H; PZ[i] = Z[i] - (vz + sgn2 * qz) * H; }
      }
    } else for (let i = 0; i < n; i++) {
      const p = pts[i], w = P.horiz ? 1 : Math.pow(clamp(p.z / zTop, 0, 1), 0.9);
      let vx = kd * V * (P.horiz ? 0.8 : w) + mom, vz = U * (P.horiz ? 1 : 0.35 + 0.65 * w);
      if (style === 'crumple') { if (i === 1) vx += 26 * sgn / sq; if (i >= n - 2) vx -= 22 * sgn / sq; } // knees buckle forward, the upper body tips the other way and topples
      if (style === 'fwd' && i === 1) vx += kd * 14 / sq;
      if (o.body === 'spider') vz += 70;
      if (o.body === 'quad' && !air && xMax > cx) { const fq = clamp((p.x - cx) / (xMax - cx), 0, 1); vz += fq * (o.big ? 58 : 26) / Math.sqrt(sq); } // a last rear-up of the head and shoulders before the crash
      if (o.body === 'serpent') { vz += Math.sin(i * 1.3 + wph) * 55; vx += Math.cos(i * 1.3 + wph) * 14; } // death throes
      vx += -spin * (p.z - cz); vz += spin * (p.x - cx);
      if (!P.horiz && i === n - 1) vx += rnd() * 6; // break the symmetry so even an unpushed body folds somewhere
      X[i] = p.x; Z[i] = p.z + (air ? o.alt : 0); PX[i] = X[i] - vx * H; PZ[i] = Z[i] - vz * H;
    }
    if (P.broken && !P.split) for (let s = 0; s < segs.length; s++) { // pieces scatter and spin on their own
      const sc = o.body === 'construct' ? 0.4 : 1, a = segs[s].a, b = segs[s].b, kx = rnd() * 50 * sc, kz = Math.random() * 35 * sc, tw = rnd() * 40;
      PX[a] -= kx * H; PX[b] -= kx * H; PZ[a] -= (kz + tw) * H; PZ[b] -= (kz - tw) * H;
    }
    const legs = P.legs.map((l) => ({ l, tx: l.rx, tz: Math.max(0, l.rz - l.len), ptx: l.rx - (o.kd * V * 0.5 + l.splay * 22 + mom) * H, ptz: Math.max(0, l.rz - l.len), rx: l.rx, rz: l.rz }));
    if (air) for (const L of legs) { L.tz += o.alt; L.ptz += o.alt; L.rz += o.alt; }
    const toneT = air ? 0.05 : o.body === 'spider' ? 0.1 : P.horiz ? 0.28 + 0.07 * (m - 0.7) : 0.16 + 0.05 * (m - 0.7), x0 = o.x;
    let xMin = 1e9; for (const p of pts) xMin = Math.min(xMin, p.x);
    const supT = new Float64Array(n); for (let i = 0; i < n; i++) { const fq = xMax > xMin ? (pts[i].x - xMin) / (xMax - xMin) : 0.5; supT[i] = toneT * (1.3 - 0.75 * fq); }
    const lo = face > 0 ? o.wl - x0 : x0 - o.wr, hi = face > 0 ? o.wr - x0 : x0 - o.wl;
    let legSup = P.legs.length ? P.legs.reduce((a, l) => Math.max(a, l.len), 0) : 0;
    if (legSup && !air) { // the body's depth already reaches a little way down the legs: never start below the ground (it would pop up)
      let over = 0; const dep = new Float64Array(n);
      for (const s of segs) { const nz = Math.cos(s.th0), d = nz > 0 ? s.eN * nz : s.eP * -nz; dep[s.a] = Math.max(dep[s.a], d); dep[s.b] = Math.max(dep[s.b], d); }
      for (let i = 0; i < n; i++) over = Math.max(over, dep[i] + legSup - pts[i].z);
      legSup = Math.max(0, legSup - over);
    }
    // solid things in this body's plane (a palisade, a castle wall), in local space: { a..b along x, up to height h }
    // (side: which way, in the world, the field lies; anything landing on top is shed back that way)
    const walls = (o.walls || []).map((w) => (face > 0 ? { a: w.x0 - x0, b: w.x1 - x0, h: w.h, sd: (w.side || 0) * face } : { a: x0 - w.x1, b: x0 - w.x0, h: w.h, sd: (w.side || 0) * face }));
    return { walls, P, pts, segs, n, X, Z, PX, PZ, r, legs, face, x0, supT, y: o.y, src: o.src, f: o.f, mat: o.mat, big: !!o.big, m, toneT, age: 0, still: 0, acc: 0, lo, hi, hits: 0, hitCD: new Float64Array(n), legSup };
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
        // shared by size: a long heavy part (a beast's whole torso) barely turns, the small one (its head) does the moving;
        // swinging a long lever about a joint every step would pump energy into the body and fling it
        const p = j.p, A = si.a, Bq = sj.b, ax0 = X[A], az0 = Z[A], bx0 = X[Bq], bz0 = Z[Bq];
        const li = j.li || (j.li = Math.hypot(R.pts[si.b].x - R.pts[si.a].x, R.pts[si.b].z - R.pts[si.a].z) || 1), lj = j.lj || (j.lj = Math.hypot(R.pts[sj.b].x - R.pts[sj.a].x, R.pts[sj.b].z - R.pts[sj.a].z) || 1);
        const wj = li * li * li / (li * li * li + lj * lj * lj);
        rotPt(R, Bq, X[p], Z[p], corr * wj); rotPt(R, A, X[p], Z[p], -corr * (1 - wj));
        const sx = (X[A] - ax0 + X[Bq] - bx0) / 3, sz = (Z[A] - az0 + Z[Bq] - bz0) / 3;
        X[A] -= sx; Z[A] -= sz; X[Bq] -= sx; Z[Bq] -= sz; X[p] -= sx; Z[p] -= sz;
      }
      const last = it === ITER - 1;
      for (let i = 0; i < n; i++) {
        if (X[i] < R.lo) { X[i] = R.lo; if (last) PX[i] = X[i] + (X[i] - PX[i]) * 0.3; } else if (X[i] > R.hi) { X[i] = R.hi; if (last) PX[i] = X[i] + (X[i] - PX[i]) * 0.3; }
        for (const w of R.walls) { // a palisade or castle wall: pushed out the nearest way. Against a face it slides down; on top it slides off
          const rr = Math.max(1, r[i] * 0.8); if (X[i] <= w.a - rr || X[i] >= w.b + rr || Z[i] >= w.h + rr) continue;
          const dl = X[i] - (w.a - rr), dr = w.b + rr - X[i], du = w.h + rr - Z[i], vx0 = X[i] - PX[i];
          if (du <= dl && du <= dr) { Z[i] = w.h + rr; X[i] += (w.sd || (X[i] < (w.a + w.b) / 2 ? -1 : 1)) * 0.5; if (last) PZ[i] = Math.max(PZ[i], Z[i] - 0.2); } // anything landing on top slides back off, onto the field side
          else { X[i] = dl < dr ? w.a - rr : w.b + rr;
            if (last) { const into = dl < dr ? Math.max(0, vx0) : Math.min(0, vx0); PX[i] = X[i] + into * 0.3; PZ[i] = Z[i] - (Z[i] - PZ[i]) * 0.9; // bounce off a little, scrape down the face
              if (Math.abs(into) / H > 70 && R.hitCD[i] <= 0) { R.hitCD[i] = 0.25; ev.impact(R.x0 + R.face * X[i], Math.abs(into) / H, R); } } }
        }
        if (Z[i] < r[i]) {
          const vz = (Z[i] - PZ[i]) / H; Z[i] = r[i];
          if (last) {
            if (vz < -70 && R.hitCD[i] <= 0) { R.hitCD[i] = 0.25; ev.impact(R.x0 + R.face * X[i], -vz, R); R.hits++; }
            PZ[i] = Z[i] + vz * H * 0.25; PX[i] = X[i] - (X[i] - PX[i]) * (P.split ? 0.8 : 0.9); // bounce a little, scrape to a stop
          }
        } else if (last && Z[i] < r[i] + 0.6) PX[i] = X[i] - (X[i] - PX[i]) * (P.split ? 0.86 : 0.93); // resting on the ground still grips (no skating)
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
  // where the joints are DRAWN: the physics may stretch a stick for a moment (a hard landing pushes points off the ground
  // after the sticks are solved), so the drawing rebuilds the chain from the body's biggest part outward at the exact
  // rest lengths, along the simulated angles: parts always meet at their joints, nothing opens up across the body
  function drawPts(R) {
    const { X, Z, segs, pts, n } = R;
    if (R.P.broken || segs.length < 2) return [X, Z];
    const DX = R._dx || (R._dx = new Float64Array(n)), DZ = R._dz || (R._dz = new Float64Array(n));
    let k0 = 0, best = -1; segs.forEach((s, k) => { const v = s.sw * s.sh; if (v > best) { best = v; k0 = k; } });
    const L0 = (s) => Math.hypot(pts[s.b].x - pts[s.a].x, pts[s.b].z - pts[s.a].z), dir = (s) => { const a = Math.atan2(Z[s.b] - Z[s.a], X[s.b] - X[s.a]); return [Math.cos(a), Math.sin(a)]; };
    { const s = segs[k0], [ux, uz] = dir(s), l = L0(s), mx = (X[s.a] + X[s.b]) / 2, mz = (Z[s.a] + Z[s.b]) / 2;
      DX[s.a] = mx - ux * l / 2; DZ[s.a] = mz - uz * l / 2; DX[s.b] = mx + ux * l / 2; DZ[s.b] = mz + uz * l / 2; }
    for (let k = k0 + 1; k < segs.length; k++) { const s = segs[k], [ux, uz] = dir(s), l = L0(s); DX[s.b] = DX[s.a] + ux * l; DZ[s.b] = DZ[s.a] + uz * l; }
    for (let k = k0 - 1; k >= 0; k--) { const s = segs[k], [ux, uz] = dir(s), l = L0(s); DX[s.a] = DX[s.b] - ux * l; DZ[s.a] = DZ[s.b] - uz * l; }
    return [DX, DZ];
  }
  function drawParts(c, R, img, bounds) {
    const { segs, pts } = R, [X, Z] = drawPts(R), ax = R.P.ax, ay = R.P.ay, parts = img ? partsFor(R.P, img) : null, nS = R.P.segs.length;
    const put = (px, pz, ang, part, sw, sh, dx, dy) => {
      if (!sw || !sh) return;
      if (bounds) { const co = Math.cos(-ang), si = Math.sin(-ang); for (const [qx, qy] of [[dx, dy], [dx + sw, dy], [dx, dy + sh], [dx + sw, dy + sh]]) { const wx = px + qx * co - qy * si, wy = -pz + qx * si + qy * co; if (wx < bounds[0]) bounds[0] = wx; if (wy < bounds[1]) bounds[1] = wy; if (wx > bounds[2]) bounds[2] = wx; if (wy > bounds[3]) bounds[3] = wy; } return; }
      if (!part) return; c.save(); c.translate(px, -pz); if (Math.abs(ang) > 0.002) c.rotate(-ang); c.drawImage(part, dx, dy); c.restore();
    };
    R.legs.forEach((L, i) => { const l = L.l, ang = Math.atan2(L.tz - L.rz, L.tx - L.rx) + Math.PI / 2, sa = segs[l.seg].a, ox = X[sa] - R.X[sa], oz = Z[sa] - R.Z[sa]; put(L.rx + ox, L.rz + oz, ang, parts && parts[nS + i], l.sw, l.sh, l.sx - l.pc, l.sy - l.yb); });
    if (!R.P.broken && img !== null && !bounds && parts) for (const cp of R.P.caps) { // the wedge a bend opens is filled with the body's own pixels (behind the bands)
      // on the open side of a bend there is a wedge between the end of one part and the start of the next. Half of it, next
      // to the first part, is filled by the next part drawn as if the joint were straight (its first rows carry on
      // seamlessly from the first part); the other half by the first part drawn bent along with the next one.
      const jn = R.P.joints[cp.j]; if (!jn) continue; const si = segs[jn.i], sj = segs[jn.j], ai = segAng(R, si), aj = segAng(R, sj);
      const di = ai - si.th0, dj = aj - sj.th0, bend = wrap(dj - di); if (Math.abs(bend) < 0.03) continue;
      const px0 = X[cp.p], pz0 = Z[cp.p], ni = [-Math.sin(ai), Math.cos(ai)], nj = [-Math.sin(aj), Math.cos(aj)], ex = 1 / Math.cos(Math.min(1.2, Math.abs(bend) / 2));
      const pai = pts[si.a], paj = pts[sj.a], Li = Math.hypot(pts[si.b].x - pai.x, pts[si.b].z - pai.z), ua = si.th0 + dj;
      { const sg = bend > 0 ? -1 : 1, e = ((sg > 0 ? cp.eP : cp.eN) + 1) * ex; if (e < 1.5) continue; // the side that opens (the other side folds into itself)
        // each half is a sector that overlaps the other half and reaches well past its own cut line: the part drawn
        // there has no pixels beyond that line anyway, so the clip's soft edge never lands on anything that shows
        const aA = Math.atan2(sg * ni[1], sg * ni[0]), aB = Math.atan2(sg * nj[1], sg * nj[0]), d = wrap(aA - aB), sd = Math.sign(d) || 1, aM = aB + d / 2;
        const sector = (from, to) => { c.beginPath(); c.moveTo(px0, -pz0); const n = Math.max(2, Math.ceil(Math.abs(to - from) / 0.25)), rr = e * 1.08;
          for (let q = 0; q <= n; q++) { const t = from + (to - from) * q / n; c.lineTo(px0 + Math.cos(t) * rr, -(pz0 + Math.sin(t) * rr)); } c.closePath(); c.clip(); };
        c.save(); sector(aM - 0.12 * sd, aA + 0.45 * sd); put(px0, pz0, di, parts[jn.j], sj.sw, sj.sh, sj.sx - ax - paj.x, sj.sy - ay + paj.z); c.restore();
        c.save(); sector(aB - 0.45 * sd, aM + 0.12 * sd); put(px0 - Li * Math.cos(ua), pz0 - Li * Math.sin(ua), dj, parts[jn.i], si.sw, si.sh, si.sx - ax - pai.x, si.sy - ay + pai.z); c.restore();
      } }
    segs.forEach((s, k) => { if (s.empty) return; const ang = segAng(R, s) - s.th0, pa = pts[s.a]; put(X[s.a], Z[s.a], ang, parts && parts[k], s.sw, s.sh, s.sx - ax - pa.x, s.sy - ay + pa.z); });
  }
  // the body is composed in its own pixel buffer, then every soft edge is snapped to solid or clear: the rotated parts
  // and the joint fills meet without a hairline of ground showing through, and the outline stays crisp pixel art
  function compose(R, o, keep) {
    const b = [1e9, 1e9, -1e9, -1e9]; drawParts(null, R, null, b);
    const x0 = Math.floor(b[0]) - 4, y0 = Math.floor(b[1]) - 4, w = Math.ceil(b[2]) - x0 + 5, h = Math.ceil(b[3]) - y0 + 5;
    if (!(w > 0 && h > 0) || w > 2000 || h > 2000 || (!keep && w * h > 160000)) return null; // pieces flung far apart: drawn directly
    let cv = keep ? null : R._oc, g;
    if (!cv || cv.width < w || cv.height < h) { cv = document.createElement('canvas'); cv.width = keep ? w : Math.max(w, R._oc ? R._oc.width : 0); cv.height = keep ? h : Math.max(h, R._oc ? R._oc.height : 0); if (!keep) R._oc = cv; }
    g = cv.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false; g.translate(-x0, -y0);
    drawParts(g, R, R.src);
    if (o && o.darken > 0) { const tc = R.mat === 'flesh' ? '#280606' : '#0a080c'; g.globalAlpha = o.darken; drawParts(g, R, G.tintOf(R.src, tc)); g.globalAlpha = 1; }
    if (o && o.white > 0) { g.globalAlpha = o.white; drawParts(g, R, G.whiteOf(R.f.c)); g.globalAlpha = 1; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const im = g.getImageData(0, 0, w, h), d = im.data; let soft = false;
    for (let i = 3; i < d.length; i += 4) { const a = d[i]; if (a > 0 && a < 255) { d[i] = a >= 96 ? 255 : 0; soft = true; } }
    if (soft) g.putImageData(im, 0, 0);
    return { c: cv, ox: x0, oy: y0, w, h };
  }
  function draw(c, R, o) { // o: { darken, white }
    c.save(); c.translate(Math.round(R.x0), Math.round(R.y)); if (R.face < 0) c.scale(-1, 1);
    if (R.air > 2) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 0, Math.max(4, R.P.size * 0.35), Math.max(2, R.P.size * 0.12), 0, 0, 7); c.fill(); }
    let key = (o && o.darken || 0) * 7 + (o && o.white || 0) * 13; for (let i = 0; i < R.n; i++) key += Math.round(R.X[i] * 4) * (i + 1) + Math.round(R.Z[i] * 4) * (i + 31);
    for (const L of R.legs) key += Math.round(L.tx * 4) * 3 + Math.round(L.tz * 4) * 5;
    const k = R._ok && R._okey === key ? R._ok : (R._ok = compose(R, o)); R._okey = key; // a body that hasn't moved keeps last frame's picture
    if (k) c.drawImage(k.c, 0, 0, k.w, k.h, k.ox, k.oy, k.w, k.h);
    else { drawParts(c, R, R.src);
      if (o && o.darken > 0) { c.globalAlpha = o.darken; drawParts(c, R, G.tintOf(R.src, R.mat === 'flesh' ? '#280606' : '#0a080c')); c.globalAlpha = 1; }
      if (o && o.white > 0) { c.globalAlpha = o.white; drawParts(c, R, G.whiteOf(R.f.c)); c.globalAlpha = 1; } }
    c.restore();
  }
  // the final pose, baked into a ground decal { c, ox, oy } (local space, facing right; the decal layer mirrors it)
  function bake(R) { const k = compose(R, null, true); R._oc = R._ok = null; return k ? { c: k.c, ox: k.ox, oy: k.oy } : null; }
  return { ok: (body) => !!KIND[body], plan, make, step, draw, bake };
})();
