// ===== WARCAMP — ragdoll deaths: limp, jointed bodies that buckle, tumble or fly under rigid-body physics =====
// A dying unit's sprite frame is cut into body parts that hinge where a real body does: the head turns at the neck,
// arms at the shoulder and elbow, legs at the hip and knee (with what each hand holds staying in that hand). Every part
// is a rigid body; joints pin the parts together and keep anatomical limits (knees and elbows bend one way only, the
// neck has a short range). Four-legged bodies hinge at the neck, tail, hips/shoulders and knees; serpents bend all
// along. Muscle tone fades over a fraction of a second, so a body buckles, topples or is thrown by the killing blow,
// lands, and comes to rest limp; then it's baked into a ground decal. Skeletons and constructs fall apart instead.
// Where the joints are comes from the sprite's own rig when it records them (frame.joints, relative to the anchor);
// otherwise it is read off the silhouette. Used by fx.js (die / gibs / dyingUpdate / drawDying).
G.Ragdoll = (() => {
  const GRAV = 430, H = 1 / 120, ITER = 4, MU = 0.9, plans = new WeakMap(), rigs = new WeakMap(), picks = new WeakMap();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrap = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
  const KIND = { biped: 1, quad: 1, spider: 1, serpent: 1, bones: 1, construct: 1, wurm: 1 };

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
      if (body === 'quad' && !noLegs && bb.y1 - yb < Math.max(3, (bb.y1 - bb.y0) * 0.2)) yb = bb.y1 - Math.max(3, Math.round((bb.y1 - bb.y0) * 0.3)); // thick-legged beasts (bears): the lowest part is still legs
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
    // a four-legged body's head band is every column in front of the neck, so where the chest runs on down under the head
    // (a bear, an owlbear, a boar: no gap between jaw and chest) the head would carry that chest off with it, a big
    // chunk hanging under the skull. Below the chin, whatever in the head band joins the band behind (the body) and doesn't
    // reach out past the face is the body's; what hangs from the head alone (a jaw, tusks, a beard, a trunk)
    // stays with the head. The neck then pivots at the middle of the seam that is left.
    if (horiz && !broken && body === 'quad' && (f.mount || f.face) && S >= 2 && (f.ragNeck == null || f.mount)) {
      const fc = f.mount || f.face, hk = S - 1, tk = hk - 1; // (f.mount: a rider's beast's own head)
      // the chin: under the face circle when that is this beast's own head (in the front band, by the snout). A rider's
      // face sits up over the beast, so then it's read off the head band's front profile instead: below the snout the
      // profile falls back to the throat, then comes forward again at the chest; the chin is the deepest point between
      let chin = -1, fwdMax = -1;
      if (tk >= 0) {
        const lastY = legs.length ? Math.min(...legs.map((l) => l.yb)) : bb.y1, F = new Int32Array(H2).fill(-1); let sy = -1, sx = -1;
        for (let y = bb.y0; y <= lastY; y++) for (let x = bb.x1; x >= bb.x0; x--) if (own[y * W + x] === hk) { F[y] = x; if (x > sx) { sx = x; sy = y; } break; }
        if (sy >= 0 && fc.x >= segs[hk].c0 - fc.r * 0.5 && (f.mount || (Math.abs(fc.y - sy) <= fc.r * 2 && sx - fc.x <= fc.r * 3.2))) { chin = fc.y + fc.r * 1.15; fwdMax = fc.x + fc.r * 0.9; }
        else if (sy >= 0) { let best = -1, bv = 1e9;
          for (let y = sy + 1; y <= lastY; y++) { if (F[y] < 0) break; if (F[y] < bv) { let back = false; for (let y2 = y + 1; y2 <= lastY && F[y2] >= 0; y2++) if (F[y2] >= F[y] + 2) { back = true; break; } if (back) { bv = F[y]; best = y; } } }
          if (best >= 0 && best - sy >= 2) { chin = best + 0.5; fwdMax = sx - 2; } }
      }
      if (chin >= 0) {
        const seen = new Uint8Array(W * H2); let moved = 0;
        for (let y0 = Math.ceil(chin); y0 <= bb.y1; y0++) for (let x0 = bb.x0; x0 <= bb.x1; x0++) {
          const i0 = y0 * W + x0; if (own[i0] !== hk || seen[i0]) continue;
          const px = [i0]; seen[i0] = 1; let body2 = false, fwd = -1e9;
          for (let q = 0; q < px.length; q++) { const qi = px[q], qx = qi % W, qy = (qi / W) | 0; if (qx > fwd) fwd = qx;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = qx + dx, yy = qy + dy; if (xx < bb.x0 || xx > bb.x1 || yy < bb.y0 || yy > bb.y1) continue; const k = yy * W + xx, o2 = own[k];
              if (o2 === tk) body2 = true; else if (o2 === hk && yy > chin && !seen[k]) { seen[k] = 1; px.push(k); } } }
          // (a chest sits back under the head; anything reaching out past the face (a trunk, more necks and heads, the
          // beast's own head under a rider's face) is the head's, and stays)
          if (body2 && fwd <= fwdMax) { for (const qi of px) own[qi] = tk; moved += px.length; } }
        // the same over the head: a big piece above the crown that belongs to the body (the leading edge of a wing raised
        // over the neck) and lies wholly behind the face goes with the body; horns, ears, crests and manes are the head's
        { const crown = fc.y - fc.r * 1.35, seen2 = new Uint8Array(W * H2); let hn = 0; for (let i = 0; i < own.length; i++) if (own[i] === hk) hn++;
          for (let y0 = bb.y0; y0 < crown; y0++) for (let x0 = bb.x0; x0 <= bb.x1; x0++) {
            const i0 = y0 * W + x0; if (own[i0] !== hk || seen2[i0]) continue;
            const px = [i0]; seen2[i0] = 1; let body2 = false, fwd = -1e9;
            for (let q = 0; q < px.length; q++) { const qi = px[q], qx = qi % W, qy = (qi / W) | 0; if (qx > fwd) fwd = qx;
              for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = qx + dx, yy = qy + dy; if (xx < bb.x0 || xx > bb.x1 || yy < bb.y0 || yy > bb.y1) continue; const k = yy * W + xx, o2 = own[k];
                if (o2 === tk) body2 = true; else if (o2 === hk && yy < crown && !seen2[k]) { seen2[k] = 1; px.push(k); } } }
            if (body2 && fwd < fc.x && px.length >= Math.max(24, hn * 0.25)) { for (const qi of px) own[qi] = tk; moved += px.length; } } }
        if (moved) { // the neck pivot: halfway down the seam where the head band still meets the body
          let y0 = 1e9, y1 = -1; for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { if (own[y * W + x] !== hk) continue;
            if ((x > bb.x0 && own[y * W + x - 1] === tk) || (y < bb.y1 && own[(y + 1) * W + x] === tk) || (y > bb.y0 && own[(y - 1) * W + x] === tk)) { if (y < y0) y0 = y; if (y > y1) y1 = y; } }
          if (y1 >= 0) { pts[hk].z = ay - (y0 + y1) / 2;
            for (const k of [tk, hk]) { const sg = segs[k], pa = pts[sg.a], pb = pts[sg.b]; sg.th0 = Math.atan2(pb.z - pa.z, pb.x - pa.x); } } }
      }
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

  // =====================================================================================================================
  // RIGS: the parts a body is cut into, the joints between them, and how each part sits and weighs
  // =====================================================================================================================
  // A rig: { parts: [{ sx, sy, sw, sh (pixel rect in the frame), cx, cz (centre of mass, body space: x forward, z up,
  //   origin at the feet anchor), m, I (mass, inertia), hull (contact points, offsets from the centre), rad, role, layer }],
  //   joints: [{ a (parent), b (child), px, pz (pivot), rax, raz, rbx, rbz (pivot from each centre), lo, hi (limits of
  //   the child's turn relative to the parent, from the rest pose), fr (radius of the seam fill), tt (tone time factor) }],
  //   own (pixel owner map), ext (hidden pixels each part fills in: [dst, src] index pairs), order (draw order), fillAt,
  //   tree (joints walked out from the heaviest part), root, size, top, horiz, broken, split, ax, ay, W, bb }

  // centres, masses, inertias and contact hulls of parts, from the pixels each owns (plus any it fills in)
  function hullOf(rows) {
    const P = []; rows.forEach((r, y) => { if (r) P.push([r[0], y], [r[0], y + 1], [r[1] + 1, y], [r[1] + 1, y + 1]); });
    if (P.length < 3) return P;
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    up.pop(); lo.pop(); const h = lo.concat(up);
    while (h.length > 7) { // drop the corner that loses the least area
      let bi = 0, ba = 1e18; for (let i = 0; i < h.length; i++) { const a = h[(i + h.length - 1) % h.length], b = h[i], c = h[(i + 1) % h.length], ar = Math.abs(cr(a, b, c)); if (ar < ba) { ba = ar; bi = i; } }
      h.splice(bi, 1); }
    return h;
  }
  function mkParts(f, own, n, ext) {
    const W = f.c.width, ax = f.ax, ay = f.ay, bb = G.bboxOf(f.c), S = [];
    for (let k = 0; k < n; k++) S.push({ n: 0, sx: 0, sy: 0, sq: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1, rows: [] });
    const add = (k, x, y) => { const q = S[k], X = x + 0.5, Y = y + 0.5; q.n++; q.sx += X; q.sy += Y; q.sq += X * X + Y * Y;
      if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; if (y < q.y0) q.y0 = y; if (y > q.y1) q.y1 = y;
      const r = q.rows[y]; if (!r) q.rows[y] = [x, x]; else { if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; } };
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { const id = own[y * W + x]; if (id >= 0) add(id, x, y); }
    if (ext) ext.forEach((L, k) => { if (L) for (let i = 0; i < L.length; i += 2) add(k, L[i] % W, (L[i] / W) | 0); });
    return S.map((q) => {
      if (!q.n) return { n: 0, sx: 0, sy: 0, sw: 0, sh: 0, cx: 0, cz: 0, m: 1, I: 1, hull: new Float64Array(0), rad: 0 };
      const mx = q.sx / q.n, my = q.sy / q.n, I = Math.max(0.2, q.sq - q.n * (mx * mx + my * my) + q.n / 6);
      const cx = mx - ax, cz = ay - my, hl = hullOf(q.rows), hull = new Float64Array(hl.length * 2); let rad = 0;
      hl.forEach(([x, y], i) => { const dx = x - ax - cx, dz = ay - y - cz; hull[i * 2] = dx; hull[i * 2 + 1] = dz; rad = Math.max(rad, Math.hypot(dx, dz)); });
      return { n: q.n, sx: q.x0, sy: q.y0, sw: q.x1 - q.x0 + 1, sh: q.y1 - q.y0 + 1, cx, cz, m: q.n, I, hull, rad };
    });
  }
  // the same for a part with pixels of its own (rig.px): it weighs, and touches the ground with, its own; its round ends lie inside its neighbours
  function geoPx(f, p) { const W = f.c.width, ax = f.ax, ay = f.ay, m = p.i.length; if (!p.n) return { n: 0, sx: 0, sy: 0, sw: 0, sh: 0, cx: 0, cz: 0, m: 1, I: 1, hull: new Float64Array(0), rad: 0 };
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, sx = 0, sy = 0, sq = 0; const rows = []; for (let q = 0; q < m; q++) { const x = p.i[q] % W, y = (p.i[q] / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (q >= p.n) continue; sx += x + 0.5; sy += y + 0.5; sq += (x + 0.5) ** 2 + (y + 0.5) ** 2; if (p.bear && !p.bear(x + 0.5, y + 0.5)) continue; const r = rows[y]; if (!r) rows[y] = [x, x]; else { if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; } }
    const n = p.n, mx = sx / n, my = sy / n, cx = mx - ax, cz = ay - my, hl = hullOf(rows), hull = new Float64Array(hl.length * 2); let rad = 0; hl.forEach(([x, y], i) => { const dx = x - ax - cx, dz = ay - y - cz; hull[i * 2] = dx; hull[i * 2 + 1] = dz; rad = Math.max(rad, Math.hypot(dx, dz)); });
    return { n, sx: x0, sy: y0, sw: x1 - x0 + 1, sh: y1 - y0 + 1, cx, cz, m: n, I: Math.max(0.2, sq - n * (mx * mx + my * my) + n / 6), hull, rad }; }
  // finish a rig: geometry, joint offsets, draw order (low layers first; each seam fill just before the first of its two
  // parts to be drawn, so it only ever shows in the wedge a bend opens), the joint tree for drawing, size
  function finishRig(f, own, roles, layers, joints, ext, o) {
    const n = roles.length, geo = o.px ? o.px.map((p) => geoPx(f, p)) : mkParts(f, own, n, ext), parts = geo.map((g, k) => Object.assign(g, { role: roles[k], layer: layers[k] }));
    // a part that came out empty (an arm hidden whole behind the body): whatever hung from it hangs from its parent
    for (let pass = 0; pass < 3; pass++) for (const j of joints) if (!parts[j.a].n) { const up = joints.find((q) => q.b === j.a); if (up) j.a = up.a; }
    joints = joints.filter((j) => parts[j.a].n && parts[j.b].n && j.a !== j.b);
    for (const j of joints) { const A = parts[j.a], B = parts[j.b]; j.rax = j.px - A.cx; j.raz = j.pz - A.cz; j.rbx = j.px - B.cx; j.rbz = j.pz - B.cz; if (j.tt == null) j.tt = 1; if (j.tm == null) j.tm = 1; }
    const order = parts.map((p, k) => k).filter((k) => parts[k].n).sort((a, b) => parts[a].layer - parts[b].layer || a - b), pos = []; order.forEach((k, i) => (pos[k] = i));
    const fillAt = parts.map(() => []); joints.forEach((j, ji) => { if (j.fr > 0.6) fillAt[pos[j.a] < pos[j.b] ? j.a : j.b].push(ji); });
    let root = 0; if (o.root != null) root = o.root; else parts.forEach((p, k) => { if (p.m > parts[root].m) root = k; }); // (an anchored body walks out from its anchor)
    const tree = [], seen = new Uint8Array(n); seen[root] = 1; const q = [root];
    while (q.length) { const u = q.shift(); joints.forEach((j) => { const v = j.a === u ? j.b : j.b === u ? j.a : -1; if (v < 0 || seen[v]) return; seen[v] = 1; q.push(v);
      tree.push(j.a === u ? [u, v, j.rax, j.raz, j.rbx, j.rbz] : [u, v, j.rbx, j.rbz, j.rax, j.raz]); }); }
    // the weight each part swings with: a forearm holding a big bow or a shield is many pixels but not that heavy, and a
    // light part hung under a much heavier one makes the joints slip; so no part weighs more than 2.5x the part it hangs from
    for (const p of parts) { p.pm = p.m; p.pI = p.I; }
    if (o.skel !== 'bands' && o.skel !== 'pieces') { // an upright body weighs what a body does, part by part (a sprite's arm is a two-pixel line;
      // a sword is a lot of pixels): each part's share of the whole, with the spread of its own pixels round its centre
      let M = 0; for (const p of parts) M += p.m; const FR = { torso: 0.42, head: 0.08, uarm: 0.035, farm: 0.03, thigh: 0.1, shin: 0.055, prop: 0.03, wing: 0.04 };
      for (const p of parts) { if (!p.n || !FR[p.role]) continue; const g2 = Math.min(p.I / p.m, (p.rad * 0.6) ** 2 + 0.5); p.pm = M * FR[p.role]; p.pI = p.pm * g2; } }
    else for (const [u, v] of tree) { const p = parts[v], q = parts[u], cap = q.pm * 2.5; if (p.pm > cap) { p.pI *= cap / p.pm; p.pm = cap; } }
    let top = 1, bot = 1e9; for (const p of parts) for (let i = 1; i < p.hull.length; i += 2) { top = Math.max(top, p.cz + p.hull[i]); bot = Math.min(bot, p.cz + p.hull[i]); }
    return Object.assign({ parts, joints, own, ext, order, fillAt, tree, root, seen, top, bot, ax: f.ax, ay: f.ay, W: f.c.width, fc: f.c, bb: G.bboxOf(f.c) }, o);
  }

  // ---------- upright bodies: head, torso, upper arms, forearms, thighs, shins ----------
  // the joint skeleton (relative to the feet anchor, canvas pixels): neck, pelvis, head (+hr), tw (torso half width),
  // shF/elF/haF + shB/elB/haB (front / far arm: shoulder, elbow, hand; aw half width), hipF/knF/ftF + hipB/knB/ftB
  // (legs; lw), wpn / wpnB: [x0, y0, x1, y1, half width] of what each hand holds, robe: legs hidden in a robe or skirt
  // (loose / looseB: that hand's staff is a part of its own on a free grip; headX / bodyX: extra bones; wings: hinged parts)
  const PT_KEYS = ['neck', 'pelvis', 'head', 'shF', 'elF', 'haF', 'shB', 'elB', 'haB', 'hipF', 'knF', 'ftF', 'hipB', 'knB', 'ftB'];
  function validJ(f, J) {
    if (!J || !J.neck || !J.pelvis || !J.head) return null;
    const bb = G.bboxOf(f.c), D = bb.D, W = f.c.width, near = (v) => { const x = Math.round(f.ax + v[0]), y = Math.round(f.ay + v[1]);
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (X >= bb.x0 && X <= bb.x1 && Y >= bb.y0 && Y <= bb.y1 && D[(Y * W + X) * 4 + 3] > 40) return true; } return false; };
    const out = Object.assign({}, J);
    for (const k of PT_KEYS) if (out[k] && !(Array.isArray(out[k]) && isFinite(out[k][0]) && isFinite(out[k][1]) && near(out[k]))) { if (k === 'neck' || k === 'pelvis' || k === 'head') return null; out[k] = null; }
    for (const s of ['F', 'B']) { if (!(out['sh' + s] && out['el' + s] && out['ha' + s])) out['sh' + s] = out['el' + s] = out['ha' + s] = null;
      if (!(out['hip' + s] && out['kn' + s] && out['ft' + s])) out['hip' + s] = out['kn' + s] = out['ft' + s] = null; }
    if (!out.hipF && !out.robe) out.robe = true;
    return out;
  }
  // read a skeleton off the silhouette (sprites whose rig records none): hips and neck from the old cut, the head as the
  // head's own run above the neck, two legs tracked up from the feet (none: a robe or skirt). Arms stay with the torso.
  function guessJ(f, old) {
    const c = f.c, W = c.width, bb = G.bboxOf(c), D = bb.D, ax = f.ax, ay = f.ay, pts = old.pts;
    if (pts.length !== 4 || old.horiz) return null;
    const A = (x, y) => x >= bb.x0 && x <= bb.x1 && y >= bb.y0 && y <= bb.y1 && D[(y * W + x) * 4 + 3] > 40;
    const tall = ay - bb.y0; if (tall < 13) return null; // too small to show joints: the old three-part body
    const runAt = (y, cx) => { cx = Math.round(cx); let x = -1; for (let d = 0; d <= 4 && x < 0; d++) { if (A(cx + d, y)) x = cx + d; else if (A(cx - d, y)) x = cx - d; } if (x < 0) return null; let a = x, b = x; while (A(a - 1, y)) a--; while (A(b + 1, y)) b++; return [a, b]; };
    const runsAt = (y) => { const out = []; for (let x = bb.x0; x <= bb.x1;) { if (A(x, y)) { const s = x; while (x <= bb.x1 && A(x, y)) x++; out.push([s, x - 1]); } else x++; } return out; };
    const hipY = Math.round(ay - pts[1].z), neckY = Math.round(ay - pts[2].z), bot = bb.y1;
    const neck = [pts[2].x, -pts[2].z], pel = [pts[1].x, -pts[1].z];
    const ws = []; for (let y = neckY + 1; y < hipY; y++) { const t = (y - neckY) / Math.max(1, hipY - neckY), r = runAt(y, ax + neck[0] + (pel[0] - neck[0]) * t); if (r) ws.push((r[1] - r[0] + 1) / 2); }
    ws.sort((a, b) => a - b); const tw = clamp(ws.length ? ws[ws.length >> 1] : 2, 1.5, tall * 0.3);
    let hn = 0, hx = 0, hy = 0; for (let y = bb.y0; y <= neckY; y++) { const r = runAt(y, ax + neck[0]); if (!r || r[1] - r[0] + 1 > tw * 3.2) continue; for (let x = r[0]; x <= r[1]; x++) { hn++; hx += x + 0.5; hy += y + 0.5; } }
    if (hn < 4) return null;
    const J = { neck, pelvis: pel, head: [hx / hn - ax, hy / hn - ay], hr: clamp(Math.sqrt(hn / Math.PI), 1.2, tall * 0.25), tw, guessed: true };
    // legs: the two runs at the feet, followed up until they merge
    const legRows = bot - hipY; let L = null, R = null, ym = hipY, trL = [], trR = [];
    if (legRows >= 5) {
      const rs = runsAt(bot - 1).filter((r) => r[1] - r[0] >= 1).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).slice(0, 2).sort((a, b) => a[0] - b[0]);
      if (rs.length === 2) { L = rs[0]; R = rs[1];
        for (let y = bot - 1; y > hipY; y--) { const rr = runsAt(y), ov = (q) => rr.find((r) => r[0] <= q[1] + 1 && r[1] >= q[0] - 1);
          const l2 = ov(L), r2 = ov(R); if (!l2 || !r2 || l2 === r2) { ym = y; break; } L = l2; R = r2; trL[y] = L; trR[y] = R; } }
    }
    if (L && ym <= bot - Math.max(2, legRows * 0.25)) {
      const mid = (r) => (r[0] + r[1] + 1) / 2, kY = Math.round(hipY + legRows * 0.5), lwA = [];
      for (let y = ym + 1; y <= bot - 2; y++) { if (trL[y]) lwA.push((trL[y][1] - trL[y][0] + 1) / 2); if (trR[y]) lwA.push((trR[y][1] - trR[y][0] + 1) / 2); }
      lwA.sort((a, b) => a - b); const lw = clamp(lwA.length ? lwA[lwA.length >> 1] : 1.5, 1, tw);
      const leg = (tr, s) => { const foot = tr[bot - 2] || tr[bot - 1]; if (!foot) return false; const fx = mid(foot), top = tr[ym + 1];
        const hx2 = ax + pel[0] + ((top ? mid(top) : fx) - ax - pel[0]) * 0.55, kx = kY > ym && tr[kY] ? mid(tr[kY]) : (hx2 + fx) / 2;
        J['hip' + s] = [hx2 - ax, hipY + 0.5 - ay]; J['kn' + s] = [kx - ax, kY + 0.5 - ay]; J['ft' + s] = [fx - ax, bot - 1 - ay]; return true; };
      const fwd = mid(trR[bot - 1] || R) >= mid(trL[bot - 1] || L); // the forward leg is drawn nearer
      if (leg(fwd ? trR : trL, 'F') && leg(fwd ? trL : trR, 'B')) J.lw = lw; else J.robe = true;
    } else J.robe = true;
    if (J.robe) { delete J.hipF; delete J.knF; delete J.ftF; delete J.hipB; delete J.knB; delete J.ftB; }
    return J;
  }
  // cut the sprite along the skeleton. Each part owns the pixels inside its own bone (a capsule round the bone; the
  // torso a band along the spine), the nearest part winning where bones overlap: the near arm and what it holds over
  // the head, over the torso, over the near leg, over the far leg, over the far arm (the order they're drawn in). The
  // rest (a hat, a cape, wings, a quiver, a shield) goes whole to the part it hangs from. Where a part was hidden behind
  // a nearer one (the far leg behind the near one, the torso behind the near arm), the hidden stretch is filled in from
  // its own pixels along the bone, so a limb that swings away never leaves a hole or takes a bite out of the body.
  function buildBiped(f, J, old) {
    const c = f.c, W = c.width, Hh = c.height, bb = G.bboxOf(c), D = bb.D, ax = f.ax, ay = f.ay;
    const A = (x, y) => x >= bb.x0 && x <= bb.x1 && y >= bb.y0 && y <= bb.y1 && D[(y * W + x) * 4 + 3] > 40;
    const at = (v) => [ax + v[0], ay + v[1]], ang = (p, q) => Math.atan2(p[1] - q[1], q[0] - p[0]); // body-space angle of p → q (z up)
    const roles = [], layers = [], bones = [], jl = [];
    const part = (role, layer) => { roles.push(role); layers.push(layer); return roles.length - 1; };
    const neck = at(J.neck), pel = at(J.pelvis), hc = at(J.head), tall = ay - bb.y0;
    const tw = Math.max(1.2, J.tw), hr = Math.max(1.2, J.hr);
    const T = part('torso', 3), HD = part('head', 4);
    bones.push({ k: T, layer: 3, type: 'trunk', p0: pel, p1: neck, r: tw + 0.3 }, { k: HD, layer: 4, type: 'disc', p0: hc, r: hr + 0.7 });
    // rigs may add bones: headX [[x0, y0, x1, y1, w], ...] go with the head (great horns sweeping back over the shoulders);
    // bodyX with the body, under everything else (a long train or skirt trailing to the ground behind the legs)
    for (const h of J.headX || []) bones.push({ k: HD, layer: 4, type: 'cap', p0: at([h[0], h[1]]), p1: at([h[2], h[3]]), r: (h[4] || 1) + 0.35 });
    for (const h of J.bodyX || []) bones.push({ k: T, layer: -0.5, type: 'cap', p0: at([h[0], h[1]]), p1: at([h[2], h[3]]), r: (h[4] || 1) + 0.35 });
    // wings (J.wings [{ at: root on the back, near: over the body or behind it, segs: [[x0, y0, x1, y1, w], ...] }]) are parts
    // of their own, hinged at the root: a dead body's wings fold and fall with it instead of propping it up on the ground
    const WG = [];
    for (const w of J.wings || []) { const ly = (w.near ? 3.5 : -0.3) + (w.over || 0) * 0.01, k = part('wing', ly); WG.push({ k, at: at(w.at) });
      for (const h of w.segs) bones.push({ k, layer: ly, type: 'cap', p0: at([h[0], h[1]]), p1: at([h[2], h[3]]), r: (h[4] || 1) + 0.35, has: w.has }); } // (has(x, y): the very pixels that wing was painted with, px from the feet: 2 where it shows, 1 where something lies over it; over: how far up it lies among the others)
    const limbs = [];
    const chain = (kind, s, layer, r) => { const a = at(J[(kind === 'arm' ? 'sh' : 'hip') + s]), b = at(J[(kind === 'arm' ? 'el' : 'kn') + s]), e = at(J[(kind === 'arm' ? 'ha' : 'ft') + s]);
      const u = part(kind === 'arm' ? 'uarm' : 'thigh', layer), l = part(kind === 'arm' ? 'farm' : 'shin', layer);
      bones.push({ k: u, layer, type: 'cap', p0: a, p1: b, r }, { k: l, layer, type: 'cap', p0: b, p1: e, r });
      limbs.push({ kind, s, u, l, a, b, e, r, layer }); return l; };
    const aw = Math.max(0.7, J.aw || tw * 0.38) + 0.35, lw = Math.max(0.8, J.lw || tw * 0.42) + 0.35;
    let hF = -1, hB = -1;
    if (J.shF) hF = chain('arm', 'F', 5, aw);
    if (J.shB) hB = chain('arm', 'B', 0, aw);
    let robe = null;
    if (!J.robe) { chain('leg', 'F', 2, lw); if (J.hipB) chain('leg', 'B', 1, lw); }
    else { // a robe or skirt: the legs are hidden, so the body folds at the hip and knee as two bands of cloth
      const hipY = Math.round(pel[1]), bot = bb.y1, kY = Math.round(hipY + (bot - hipY) * 0.5);
      if (bot - hipY >= 6) { const u = part('thigh', 2), l = part('shin', 2);
        bones.push({ k: u, layer: 2, type: 'rows', y0: hipY + 1.2, y1: kY + 1 }, { k: l, layer: 2, type: 'rows', y0: kY + 1, y1: bot + 1 }); robe = { u, l, hipY, kY }; } }
    const mem = (b, px, py) => {
      if (b.has) return [-1, 0.9, 0.2][b.has(px - ax, py - ay)]; // (0: not its own, 1: hidden there, 2: seen)
      if (b.type === 'disc') { const d = Math.hypot(px - b.p0[0], py - b.p0[1]); return d <= b.r ? d / b.r : -1; }
      if (b.type === 'rows') return py >= b.y0 && py < b.y1 ? 0.5 : -1;
      const vx = b.p1[0] - b.p0[0], vy = b.p1[1] - b.p0[1], L2 = vx * vx + vy * vy || 1e-9, L = Math.sqrt(L2), t = ((px - b.p0[0]) * vx + (py - b.p0[1]) * vy) / L2;
      if (b.type === 'trunk') { const dp = Math.abs((px - b.p0[0]) * vy - (py - b.p0[1]) * vx) / L; return dp > b.r || t * L < -1.4 || t * L > L + 0.6 ? -1 : dp / b.r; }
      const tc = clamp(t, 0, 1), d = Math.hypot(px - b.p0[0] - vx * tc, py - b.p0[1] - vy * tc); return d <= b.r ? d / b.r : -1;
    };
    // what a hand holds: { at: hand, dir, w } is followed out from the hand as far as it shows in the open (not over the
    // torso or head, where it can't be told from them); [x0, y0, x1, y1, w] is taken as given
    const held = (w, k, layer) => {
      if (!w || k < 0) return;
      if (Array.isArray(w)) { bones.push({ k, layer, type: 'cap', p0: [ax + w[0], ay + w[1]], p1: [ax + w[2], ay + w[3]], r: (w[4] || 1) + 0.4 }); return; }
      const h = at(w.at), d = w.dir, r = (w.w || 1) + 0.35; if (!d || !h) return;
      const body = bones.filter((q) => q.k === T || q.k === HD), inBody = (x, y) => body.some((q) => mem(q, x, y) >= 0);
      let s0 = -1, L = 0, miss = 0;
      for (let s = 0.5; s <= 90; s += 0.5) { const x = h[0] + d[0] * s, y = h[1] + d[1] * s;
        if (inBody(x, y)) { if (s0 >= 0) break; continue; } if (s0 < 0) s0 = s;
        let op = false; for (const o of [-1, 0, 1]) if (A(Math.floor(x - d[1] * o), Math.floor(y + d[0] * o))) op = true;
        if (op) { L = s; miss = 0; } else if (++miss > 3) break; }
      if (s0 >= 0 && L > s0 + 1) bones.push({ k, layer, type: 'cap', p0: [h[0] + d[0] * Math.max(-1.5, s0 - 1), h[1] + d[1] * Math.max(-1.5, s0 - 1)], p1: [h[0] + d[0] * L, h[1] + d[1] * L], r });
    };
    // a staff or polearm held loosely (J.loose: one planted on the ground, say) is a part of its own, hinged freely at the
    // hand: it stays in the dead hand, but can't prop the body up like a crutch
    let PR = -1;
    if (J.loose && J.wpn && hF >= 0) { PR = part('prop', 6); held(J.wpn, PR, 6); } else held(J.wpn, hF, 6);
    let PB = -1; // (J.looseB: the same for the far hand's staff; over a robe's bands, which would otherwise take its foot)
    if (J.looseB && J.wpnB && hB >= 0) { const ly = J.robe ? 2.5 : 0.5; PB = part('prop', ly); held(J.wpnB, PB, ly); } else held(J.wpnB, hB, 0.5);
    const n = roles.length;
    // 1. pixels inside bones
    const own = new Int16Array(W * Hh).fill(-1), core = new Uint8Array(W * Hh);
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) {
      if (!A(x, y)) continue; let best = -1, bl = -1, bs = 1e9;
      for (const b of bones) { const s = mem(b, x + 0.5, y + 0.5); if (s < 0 || (b.has && s > 0.5)) continue; if (b.layer > bl || (b.layer === bl && s < bs)) { best = b.k; bl = b.layer; bs = s; } }
      if (best >= 0) { own[y * W + x] = best; core[y * W + x] = 1; }
    }
    // 2. each part's own edges (outline, a boot, a knuckle) just past its bone: a couple of pixels out from it
    { let front = []; for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) if (own[y * W + x] >= 0) front.push(y * W + x);
      for (let step = 0; step < 2; step++) { const nx = [];
        for (const qi of front) { const qx = qi % W, qy = (qi / W) | 0, id = own[qi];
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = qx + dx, yy = qy + dy; if (!A(xx, yy)) continue; const k = yy * W + xx; if (own[k] < 0) { own[k] = id; nx.push(k); } } }
        front = nx; } }
    // 3. everything else, whole, to the part it hangs from: what a hand holds to that hand; anything on the body (cape,
    //    wings, quiver, robe) to the torso; a hat or a halo to the head; a foot to its shin
    const lab = new Int32Array(W * Hh).fill(-1); let nc = 0;
    const coreN = new Float64Array(n); for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { const o = own[y * W + x]; if (o >= 0 && core[y * W + x]) coreN[o]++; }
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) {
      const i0 = y * W + x; if (own[i0] >= 0 || lab[i0] >= 0 || !A(x, y)) continue;
      const px = [i0], touch = new Float64Array(n); lab[i0] = nc; let sx = 0, sy = 0, hd8 = 0;
      for (let q = 0; q < px.length; q++) { const qi = px[q], qx = qi % W, qy = (qi / W) | 0; sx += qx; sy += qy;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const xx = qx + dx, yy = qy + dy; if (!A(xx, yy)) continue; const k = yy * W + xx;
          if (own[k] >= 0) { if (!dx || !dy) touch[own[k]]++; if (own[k] === HD) hd8++; } else if (lab[k] < 0) { lab[k] = nc; px.push(k); } } }
      let tot = 0; for (let k = 0; k < n; k++) tot += touch[k];
      let to = -1;
      // a small piece above the neck that touches the head (a halo, a hat, a horn) is the head's, whole, even where it
      // also brushes the shoulders or wings: split between the two it would tear apart when the neck bends
      if (hd8 > 0 && sy / px.length + 0.5 < neck[1] && px.length <= Math.PI * hr * hr * 1.6) to = HD;
      else if (tot > 0) {
        // (what a hand holds goes with the hand; something far bigger than the forearm it brushes (a wing behind the far
        // arm) hangs from the body instead)
        const holds = (h) => h >= 0 && touch[h] >= tot * 0.3 && px.length <= Math.max(30, coreN[h] * 3.5);
        let wg = -1, wt = 0; for (const w of WG) if (touch[w.k] > wt) { wt = touch[w.k]; wg = w.k; }
        if (holds(hF) && touch[hF] >= (hB >= 0 ? touch[hB] : 0)) to = hF;
        else if (holds(hB)) to = hB;
        else if (wg >= 0 && wt >= touch[T]) to = wg; // (a stretch of membrane between a wing's bones: the wing's)
        else if (touch[T] > 0 && px.length > coreN[HD]) to = T; // (bigger than the head and on the body: a wing, a cape)
        else { let bt = -1; for (let k = 0; k < n; k++) { const v = touch[k] * (k === T ? 1.5 : 1); if (v > bt) { bt = v; to = k; } } } // (the torso wins a tie: a cape or wings hang from it)
      } else if (sy / px.length + 0.5 < neck[1] && Math.hypot(sx / px.length + 0.5 - hc[0], sy / px.length + 0.5 - hc[1]) < hr * 2.6) to = HD; // a halo over the head
      else { // floating (a spark, a mote): the nearest bone
        const cx = sx / px.length + 0.5, cy = sy / px.length + 0.5; let bd = 1e9;
        for (const b of bones) { if (b.layer === 6 || b.layer === 0.5) continue; const d = b.type === 'disc' ? Math.hypot(cx - b.p0[0], cy - b.p0[1]) - b.r : b.type === 'rows' ? Math.abs(cy - (b.y0 + b.y1) / 2) : (() => { const vx = b.p1[0] - b.p0[0], vy = b.p1[1] - b.p0[1], L2 = vx * vx + vy * vy || 1e-9, t = clamp(((cx - b.p0[0]) * vx + (cy - b.p0[1]) * vy) / L2, 0, 1); return Math.hypot(cx - b.p0[0] - vx * t, cy - b.p0[1] - vy * t) - b.r; })();
          if (d < bd) { bd = d; to = b.k; } } }
      for (const qi of px) own[qi] = to; nc++;
    }
    // 4. each part keeps the one piece its bone runs through; a stray piece (a bit of cape caught in a leg's bone)
    //    joins the part it touches most
    for (let pass = 0; pass < 3; pass++) {
      const lb = new Int32Array(W * Hh).fill(-1), comps = []; let moved = false;
      for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) {
        const i0 = y * W + x, id = own[i0]; if (id < 0 || lb[i0] >= 0) continue;
        const L = comps.length, px = [i0], cm = { id, px, core: 0, touch: new Map() }; comps.push(cm); lb[i0] = L;
        for (let q = 0; q < px.length; q++) { const qi = px[q], qx = qi % W, qy = (qi / W) | 0; if (core[qi]) cm.core++;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = qx + dx, yy = qy + dy; if (!A(xx, yy)) continue; const k = yy * W + xx, o2 = own[k];
            if (o2 === id) { if (lb[k] < 0) { lb[k] = L; px.push(k); } } else if (o2 >= 0) cm.touch.set(o2, (cm.touch.get(o2) || 0) + 1); } } }
      const main = new Map(); comps.forEach((cm, L) => { const m = main.get(cm.id); if (m === undefined || cm.core > comps[m].core || (cm.core === comps[m].core && cm.px.length > comps[m].px.length)) main.set(cm.id, L); });
      comps.forEach((cm, L) => { if (main.get(cm.id) === L || !cm.touch.size) return; let to = -1, tn = 0; for (const [o2, c2] of cm.touch) if (c2 > tn) { tn = c2; to = o2; }
        if (to >= 0) { for (const qi of cm.px) { own[qi] = to; core[qi] = 0; } moved = true; } });
      if (!moved) break;
    }
    // 5. hidden stretches filled in from the part's own pixels: limbs along the bone (same offset across it), the
    //    torso across the spine
    const ext = []; for (let k = 0; k < n; k++) ext.push(null);
    for (const b of bones) {
      if (b.type === 'disc' || b.type === 'rows' || b.layer === 6 || b.layer === 0.5) continue;
      const k = b.k, vx = b.p1[0] - b.p0[0], vy = b.p1[1] - b.p0[1], L = Math.hypot(vx, vy) || 1, ux = vx / L, uy = vy / L, nx = -uy, ny = ux, trunk = b.type === 'trunk';
      const x0 = Math.max(bb.x0, Math.floor(Math.min(b.p0[0], b.p1[0]) - b.r - 1)), x1 = Math.min(bb.x1, Math.ceil(Math.max(b.p0[0], b.p1[0]) + b.r + 1));
      const y0 = Math.max(bb.y0, Math.floor(Math.min(b.p0[1], b.p1[1]) - b.r - 1)), y1 = Math.min(bb.y1, Math.ceil(Math.max(b.p0[1], b.p1[1]) + b.r + 1));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * W + x, o = own[i]; if (o < 0 || o === k || layers[o] <= b.layer || mem(b, x + 0.5, y + 0.5) < 0) continue;
        const rx = x + 0.5 - b.p0[0], ry = y + 0.5 - b.p0[1], t = rx * ux + ry * uy, s = rx * nx + ry * ny; let src = -1;
        for (let d = 1; d <= (trunk ? b.r * 2 + 2 : (b.has ? L * 3 : L) + b.r + 1) && src < 0; d++) for (const sg of [1, -1]) {
          const tt = trunk ? t : t + sg * d, ss = trunk ? s + sg * d : s, X = Math.floor(b.p0[0] + ux * tt + nx * ss), Y = Math.floor(b.p0[1] + uy * tt + ny * ss);
          if (X >= bb.x0 && X <= bb.x1 && Y >= bb.y0 && Y <= bb.y1 && own[Y * W + X] === k && core[Y * W + X] && !(b.has && (mem(b, X + 0.5, Y + 0.5) !== 0.2 || D[(Y * W + X) * 4] + D[(Y * W + X) * 4 + 1] + D[(Y * W + X) * 4 + 2] < 330))) { src = Y * W + X; break; } } // (a wing's hidden stretch is feathers, not its dark edge drawn out)
        if (b.has) { if (src >= 0) b.any = src; else if (b.any == null) { b.any = -1; for (let q = 0; q < own.length && b.any < 0; q++) if (own[q] === k && core[q] && D[q * 4] > 150) b.any = q; } if (src < 0) src = b.any; }
        if (src >= 0) (ext[k] || (ext[k] = [])).push(i, src);
      }
    }
    // the seam at each joint: how far the two parts meet across the body there (the fill covers that much)
    const seam = (p, i, j) => { let e = 0; const X = Math.round(p[0]), Y = Math.round(p[1]);
      for (let y = Y - 6; y <= Y + 6; y++) for (let x = X - 6; x <= X + 6; x++) { if (!A(x, y) || own[y * W + x] !== i) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (A(x + dx, y + dy) && own[(y + dy) * W + x + dx] === j) e = Math.max(e, Math.hypot(x + 0.5 + dx * 0.5 - p[0], y + 0.5 + dy * 0.5 - p[1])); }
      return e; };
    const J2 = (a, b, p, lo, hi, fr, role) => { lo = Math.min(lo, -0.03); hi = Math.max(hi, 0.03); jl.push({ a, b, px: p[0] - ax, pz: ay - p[1], lo, hi, fr: Math.min(fr, seam(p, a, b) + 0.6), role }); };
    const aT = ang(pel, neck);
    // seen side on, both hips turn about one axis (as do both shoulders): two hip pivots a stride apart would make the
    // legs and the pelvis a four-bar frame that can stand on its own, so a dead body would stay crouched on its feet
    const hipL = limbs.filter((L) => L.kind === 'leg'), hipP = hipL.length === 2 ? [(hipL[0].a[0] + hipL[1].a[0]) / 2, Math.max(hipL[0].a[1], hipL[1].a[1])] : null;
    // neck: the head tips forward (chin down) further than back
    { const o = wrap(ang(neck, hc) - aT); J2(T, HD, neck, -1.0 - o, 0.55 - o, Math.max(1.2, Math.min(hr, tw) * 0.75), 'neck'); }
    for (const L of limbs) {
      if (L.kind === 'arm') { const o1 = wrap(ang(L.a, L.b) - aT - Math.PI), o2 = wrap(ang(L.b, L.e) - ang(L.a, L.b));
        J2(T, L.u, L.a, -0.9 - o1, 2.9 - o1, L.r + 0.2, 'shoulder'); J2(L.u, L.l, L.b, -0.05 - o2, 2.5 - o2, L.r + 0.2, 'elbow'); } // the forearm folds forward
      else { const o1 = wrap(ang(L.a, L.b) - aT - Math.PI), o2 = wrap(ang(L.b, L.e) - ang(L.a, L.b));
        J2(T, L.u, hipP || L.a, -0.55 - o1, 2.0 - o1, L.r + 0.2, 'hip'); J2(L.u, L.l, L.b, -2.3 - o2, 0.05 - o2, L.r + 0.2, 'knee'); } // the shin folds back
    }
    if (PR >= 0 && J.haF) { J2(hF, PR, at(J.haF), -3.0, 3.0, 1.6, 'grip'); jl[jl.length - 1].tt = 0; } // (the grip: no tone, it swings free)
    if (PB >= 0 && J.haB) { J2(hB, PB, at(J.haB), -3.0, 3.0, 1.6, 'grip'); jl[jl.length - 1].tt = 0; }
    for (const w of WG) J2(T, w.k, w.at, -1.9, 1.9, 2.4, 'wing'); // (a wing swings about its root on the back, folding or flaring, never right round; dead, it can fold flat along the body)
    if (robe) { const run = (y) => { let a = 1e9, b = -1; for (let x = bb.x0; x <= bb.x1; x++) if (A(x, y) && (own[y * W + x] === robe.u || own[y * W + x] === robe.l || own[y * W + x] === T)) { a = Math.min(a, x); b = Math.max(b, x); } return b < 0 ? null : [a, b + 1]; };
      const rh = run(robe.hipY + 1), rk = run(robe.kY);
      const ph = [rh ? (rh[0] + rh[1]) / 2 : pel[0], robe.hipY + 1.2], pk = [rk ? rk[0] + 1 : pel[0], robe.kY + 1]; // (the knee fold at the back of the robe: folding about its middle, the back hem would dig in and prop the body up)
      J2(T, robe.u, ph, -0.3, 1.1, rh ? (rh[1] - rh[0]) / 2 + 1 : 3, 'hip'); J2(robe.u, robe.l, pk, -1.3, 0.05, rk ? (rk[1] - rk[0]) / 2 + 1 : 3, 'knee'); }
    return finishRig(f, own, roles, layers, jl, ext, { size: tall, horiz: false, broken: false, skel: J.guessed ? 'silhouette' : 'rig', up0: aT });
  }

  // ---------- the old band cut (four-legged bodies, serpents, spiders, skeletons, tiny or unreadable sprites) ----------
  // bands along the body become parts hinged where the bands meet; each leg below the belly becomes a thigh and a shin
  function fromBands(f, B, body) {
    const W = B.W, S = B.segs.length, own = new Int16Array(B.own), roles = [], layers = [], jl = [], ax = f.ax, ay = f.ay;
    for (let k = 0; k < S; k++) { roles.push(B.horiz ? 'band' : ['legs', 'torso', 'head'][k] || 'band'); layers.push(1); }
    if (!B.broken) B.joints.forEach((jn, ji) => {
      const rest = B.segs[jn.j].th0 - B.segs[jn.i].th0, cp = B.caps.find((q) => q.j === ji), p = B.pts[jn.p];
      jl.push({ a: jn.i, b: jn.j, px: p.x, pz: p.z, lo: Math.min(-0.02, wrap(jn.lo - rest)), hi: Math.max(0.02, wrap(jn.hi - rest)), fr: cp ? Math.max(cp.eP, cp.eN) : 1.5, role: 'band' });
      if (jn.rigid) { const q = jl[jl.length - 1]; q.lo = -0.02; q.hi = 0.02; }
    });
    // a sliver of a band (a dozen pixels between a big body and a heavy tail) can't hold the two together: it goes to the
    // heavier band beside it, and what hung from it hangs from that one
    const segOf = B.legs.map((l) => l.seg); // (the plan is shared and cached: never changed here)
    { const cnt = new Float64Array(S + B.legs.length + 1); for (let i = 0; i < own.length; i++) if (own[i] >= 0 && own[i] < cnt.length) cnt[own[i]]++;
      let tot = 0; for (let k = 0; k < S; k++) tot += cnt[k];
      for (let pass = 0; pass < 3; pass++) for (const j of jl) { if (j.a === j.b) continue;
        const tiny = (k) => k < S && cnt[k] > 0 && cnt[k] < Math.max(24, tot * 0.04), k = tiny(j.a) && cnt[j.a] <= cnt[j.b] ? j.a : tiny(j.b) ? j.b : -1; if (k < 0) continue;
        const t = k === j.a ? j.b : j.a; for (let i = 0; i < own.length; i++) if (own[i] === k) own[i] = t; cnt[t] += cnt[k]; cnt[k] = 0;
        for (const q of jl) { if (q.a === k) q.a = t; if (q.b === k) q.b = t; }
        segOf.forEach((g, i) => { if (g === k) segOf[i] = t; }); }
      for (let i = jl.length - 1; i >= 0; i--) if (jl[i].a === jl[i].b) jl.splice(i, 1); }
    let xMin = 1e9, xMax = -1e9; for (const p of B.pts) { xMin = Math.min(xMin, p.x); xMax = Math.max(xMax, p.x); }
    B.legs.forEach(() => { roles.push('thigh'); layers.push(0); }); // (leg i keeps its pixels' id S + i; shins are added after)
    B.legs.forEach((l, i) => {
      const id = S + i;
      let top = 1e9, bot = -1; for (let y = B.bb.y0; y <= B.bb.y1; y++) for (let x = B.bb.x0; x <= B.bb.x1; x++) if (own[y * W + x] === id) { top = Math.min(top, y); bot = Math.max(bot, y); }
      if (bot < 0) return;
      const mid = (y, k) => { let s = 0, n = 0, a = 1e9, b = -1; for (let x = B.bb.x0; x <= B.bb.x1; x++) if (own[y * W + x] === k) { s += x + 0.5; n++; a = Math.min(a, x); b = Math.max(b, x); } return n ? [s / n, (b - a + 1) / 2] : null; };
      const fq = xMax > xMin ? clamp((l.pc - ax - xMin) / (xMax - xMin), 0, 1) : 0.5, tt = 1.3 - 0.75 * fq;
      const hm = mid(top, id) || [l.pc, 1.5], spider = body === 'spider';
      jl.push({ a: segOf[i], b: id, px: hm[0] - ax, pz: ay - top, lo: spider ? -1.2 : -1.0, hi: spider ? 1.2 : 1.0, fr: hm[1] + 0.6, tt, role: 'hip', front: l.splay > 0 });
      const len = bot - top + 1;
      if (len >= 6) { const ky = top + Math.round(len * 0.5), sid = roles.length; roles.push('shin'); layers.push(0);
        for (let y = ky; y <= bot; y++) for (let x = B.bb.x0; x <= B.bb.x1; x++) if (own[y * W + x] === id) own[y * W + x] = sid;
        const km = mid(ky, sid) || hm, front = l.splay > 0;
        jl.push({ a: id, b: sid, px: km[0] - ax, pz: ay - ky, lo: spider ? -1.0 : front ? -1.6 : -0.05, hi: spider ? 1.0 : front ? 0.05 : 1.6, fr: km[1] + 0.6, tt, role: 'knee', front }); }
    });
    return finishRig(f, own, roles, layers, jl, null, { size: B.size, horiz: B.horiz, broken: B.broken, split: B.split, skel: 'bands' });
  }
  // ---------- a burrower's column (the purple wurm): links along the spine, the bottom one held in the hole ----------
  // The sprite records its spine (frame.spine: [x, y, r] from the hole up to the head, relative to the anchor). Each pixel
  // goes to the link of the spine point nearest it; the first link (the stretch in the hole and at its rim) never moves,
  // so the dead body stays rooted in its burrow and the rest sags, topples over the rim and drapes on the ground.
  function buildWurm(f) {
    const sp = f.spine; if (!sp || sp.length < 4) return null;
    const c = f.c, W = c.width, Hh = c.height, bb = G.bboxOf(c), D = bb.D, ax = f.ax, ay = f.ay, A = (x, y) => D[(y * W + x) * 4 + 3] > 40;
    const P = sp.map((q) => [ax + q[0], ay + q[1], q[2]]), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const tot = L[L.length - 1]; if (tot < 12) return null;
    const n = clamp(Math.round(tot / 16), 4, 7), cuts = [0, tot * 0.12]; for (let i = 1; i < n; i++) cuts.push(tot * 0.12 + (tot * 0.88) * i / n); cuts.push(tot + 1e9);
    const linkAt = (sv) => { let k = 0; while (k < cuts.length - 2 && sv >= cuts[k + 1]) k++; return k; }, nl = cuts.length - 1;
    const at = (sv) => { sv = clamp(sv, 0, tot); let i = 1; while (i < L.length - 1 && L[i] < sv) i++; const t = (sv - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
      return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, P[i - 1][2] + (P[i][2] - P[i - 1][2]) * t]; };
    const own = new Int16Array(W * Hh).fill(-1);
    for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { if (!A(x, y)) continue;
      const px = x + 0.5, py = y + 0.5; let bd = 1e18, bs = 0;
      for (let i = 1; i < P.length; i++) { const vx = P[i][0] - P[i - 1][0], vy = P[i][1] - P[i - 1][1], l2 = vx * vx + vy * vy || 1e-9, t = clamp(((px - P[i - 1][0]) * vx + (py - P[i - 1][1]) * vy) / l2, 0, 1);
        const d = (px - P[i - 1][0] - vx * t) ** 2 + (py - P[i - 1][1] - vy * t) ** 2; if (d < bd) { bd = d; bs = L[i - 1] + (L[i] - L[i - 1]) * t; } }
      // past the head's end of the spine (jaws, teeth) or below the hole's bottom point: the end links
      own[y * W + x] = linkAt(bs); }
    // each link keeps its one piece; a stray bit (a plate tip nearer another stretch of spine) joins the link it touches most
    for (let pass = 0; pass < 3; pass++) { const lb = new Int32Array(W * Hh).fill(-1), comps = []; let moved = false;
      for (let y = bb.y0; y <= bb.y1; y++) for (let x = bb.x0; x <= bb.x1; x++) { const i0 = y * W + x, id = own[i0]; if (id < 0 || lb[i0] >= 0) continue;
        const Lc = comps.length, px = [i0], cm = { id, px, touch: new Map() }; comps.push(cm); lb[i0] = Lc;
        for (let q = 0; q < px.length; q++) { const qi = px[q], qx = qi % W, qy = (qi / W) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = qx + dx, yy = qy + dy; if (xx < bb.x0 || xx > bb.x1 || yy < bb.y0 || yy > bb.y1 || !A(xx, yy)) continue; const k = yy * W + xx, o2 = own[k];
            if (o2 === id) { if (lb[k] < 0) { lb[k] = Lc; px.push(k); } } else if (o2 >= 0) cm.touch.set(o2, (cm.touch.get(o2) || 0) + 1); } } }
      const main = new Map(); comps.forEach((cm, Lc) => { const m = main.get(cm.id); if (m === undefined || cm.px.length > comps[m].px.length) main.set(cm.id, Lc); });
      comps.forEach((cm, Lc) => { if (main.get(cm.id) === Lc || !cm.touch.size) return; let to = -1, tn = 0; for (const [o2, c2] of cm.touch) if (c2 > tn) { tn = c2; to = o2; } if (to >= 0) { for (const qi of cm.px) own[qi] = to; moved = true; } });
      if (!moved) break; }
    const roles = [], layers = [], jl = [];
    for (let k = 0; k < nl; k++) { roles.push(k === 0 ? 'root' : 'band'); layers.push(1); }
    for (let k = 1; k < nl; k++) { const q = at(cuts[k]), lim = k === 1 ? 1.35 : 0.62; // over the rim it folds right over; along the body a worm still bends a lot
      jl.push({ a: k - 1, b: k, px: q[0] - ax, pz: ay - q[1], lo: -lim, hi: lim, fr: q[2] + 0.8, role: 'band' }); }
    const rig = finishRig(f, own, roles, layers, jl, null, { size: ay - bb.y0, horiz: false, broken: false, skel: 'spine', anchor: true, root: 0 });
    const b0 = rig.parts[0]; if (!b0.n) return null; b0.pm = 1e9; b0.pI = 1e12; // the root never moves
    return rig;
  }
  // =====================================================================================================================
  // WHOLE LIMBS: every part of a dead body a thing of its own, with nothing missing and nothing of its neighbour on it
  // =====================================================================================================================
  // A picture knows which of its parts each pixel belongs to (js/hyart.js GEO: ids, names). Head, trunk, each arm with what it holds, each leg, tail, neck
  // and wing are painted once more by themselves in the very pose the body dies in (js/eight.js p.only: G.Eight.alone), so an arm hidden behind the back is a
  // whole arm too. Where such a picture isn't there yet (it is asked for as the battle begins, js/eight.js 'rig'), it is made up here from the forms the part was
  // laid down from (GEO forms) in the part's own colours. A limb is then cut at its joints, each piece keeping a round end that reaches over the joint, so that
  // bent it shows no gap: an upper arm is an upper arm, a forearm a forearm, joined at the elbow. (rig.px: [{ i: where, c: the colours, n: how many are its own (the rest: its round ends) }])
  const SIDE = { '-1': 0, 0: 0, L: 0, F: 0, 1: 1, R: 1, N: 1 };
  const KN = [['arm', /^(?:arm|fist|hand|ua|fa|fi|eb|gt|sc|je|fore|cap|pad|padarm|toparm|sarm|claw|thumb|small)(-1|[10LRFN])/], ['leg', /^(?:leg|boot|ft|th|sh|kn|jk|kc|ro|clleg)(-1|[10LRFN])/], ['wing', /^wing(-1|[1FN])/],
    ['held', /^(?:weapon|wpn|axe|sword|blade|rapier|cleaver|club|spear|fork|mace|pole|tip|pennon|pennant|lance|knife|wand|tome|shield|bow|item|gem|staff|jav|fists?$)([LRN])?/], ['head', /^(?:head|jaw|hat|hair|beard|horn|ram|ear|helm|hood|face|crest|crown|cowl|braid|lock|brow|feather|plume|knot|ten\d|tO\d|eyes?|nose|lip|tusk|veil|beak|frill|bull|ant-?1)/], ['maybe', /^(?:mane|gear|skull|tuft)/]];
  const kindOf = (n) => { for (const [k, re] of KN) { const m = re.exec(n); if (m) return [k, m[1] != null ? SIDE[m[1]] : -1]; } return ['', -1]; };
  const segD = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1e-9, t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / L2, 0, 1); return Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t); };
  const lumOf = (c) => (c & 255) * 0.3 + (c >>> 8 & 255) * 0.59 + (c >>> 16 & 255) * 0.11, INK = 0xff160f13;
  // the hydra's painter notes only its forms: whose each pixel is, is told by the form that lies foremost there
  function claim(f, g) { const names = [''], no = new Map(), w = g.w, h = g.h, Z = new Float32Array(w * h).fill(-1e9), ids = new Uint16Array(w * h), dx = f.ax + (g.ox || 0), dy = f.ay + (g.oy || 0); for (const m of g.forms) { if (m.kind !== 't') continue; let v = no.get(m.name); if (v == null) { no.set(m.name, (v = names.length)); names.push(m.name); } const q = m.q; for (let k = 0; k + 4 < q.length; k += 4) { const a = [q[k] / 16 + dx, q[k + 1] / 16 + dy, q[k + 2] / 16 + 0.6, q[k + 3] / 16], b = [q[k + 4] / 16 + dx, q[k + 5] / 16 + dy, q[k + 6] / 16 + 0.6, q[k + 7] / 16], r = Math.max(a[2], b[2]), ux = b[0] - a[0], uy = b[1] - a[1], l2 = ux * ux + uy * uy || 1e-9;
        for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r)); y <= Math.min(h - 1, Math.max(a[1], b[1]) + r); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r)); x <= Math.min(w - 1, Math.max(a[0], b[0]) + r); x++) { const t = clamp(((x + 0.5 - a[0]) * ux + (y + 0.5 - a[1]) * uy) / l2, 0, 1), rr = a[2] + (b[2] - a[2]) * t, ex = x + 0.5 - a[0] - ux * t, ey = y + 0.5 - a[1] - uy * t, d = rr * rr - ex * ex - ey * ey; if (d <= 0) continue; const z = a[3] + (b[3] - a[3]) * t + Math.sqrt(d), i = y * w + x; if (z > Z[i]) { Z[i] = z; ids[i] = v; } } } }
    // (what stands out beyond the forms, a horn, a tongue: the nearest part's)
    for (let s = 0; s < 6; s++) { const add = []; for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) if (!ids[i] && g.d[i]) { const v = ids[i - 1] || ids[i + 1] || ids[i - w] || ids[i + w]; if (v) add.push(i, v); } if (!add.length) break; for (let k = 0; k < add.length; k += 2) ids[add[k]] = add[k + 1]; } g.ids = ids; g.names = names; }
  // what is known of a picture: its size, colours, which part each pixel is, and the points each part's forms run through (picture pixels)
  function read(f) {
    const g = G.Hy && G.Hy.geo.get(f.c); if (!g || !G.Hy.forms(g).length) return null; if (!g.ids) { if (!/^g\d+$/.test(g.forms[0].name)) return null; claim(f, g); }
    const W = f.c.width, H = f.c.height, N = W * H, bb = G.bboxOf(f.c), C = new Uint32Array(bb.D.buffer, bb.D.byteOffset, N), id = new Uint16Array(N), z = new Float32Array(N).fill(-1e9), ox = g.ox || 0, oy = g.oy || 0, cnt = new Float64Array(g.names.length), cx = new Float64Array(g.names.length), cy = new Float64Array(g.names.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x + ox, Y = y + oy; if (X >= g.w || Y >= g.h) continue; const i = y * W + x, j = Y * g.w + X, v = g.ids[j]; if (g.d[j]) z[i] = g.z0 + g.zs * g.d[j]; if (v && C[i] >>> 24 > 40) { id[i] = v; cnt[v]++; cx[v] += x + 0.5; cy[v] += y + 0.5; } }
    const F = new Map(); for (const m of g.forms) { const k = m.own || m.name; let l = F.get(k); if (!l) F.set(k, (l = [])); l.push(m); }
    return { f, g, W, H, N, C, id, z, names: g.names, cnt, at: (v) => (cnt[v] ? [cx[v] / cnt[v], cy[v] / cnt[v]] : null), forms: F };
  }
  const ptsOf = (R, n) => { const out = []; for (const m of R.forms.get(n) || []) { const q = m.q; if (m.kind === 't') for (let i = 0; i < q.length; i += 4) out.push([q[i] / 16 + R.f.ax, q[i + 1] / 16 + R.f.ay, q[i + 2] / 16, q[i + 3] / 16]); else if (m.kind === 'b') out.push([q[0] / 16 + R.f.ax, q[1] / 16 + R.f.ay, Math.min(q[3], q[4]) / 16, q[2] / 16]); else if (m.kind === 'e') out.push([q[0] / 16 + R.f.ax, q[1] / 16 + R.f.ay, Math.min(Math.hypot(q[3], q[4]), Math.hypot(q[6], q[7]), Math.hypot(q[9], q[10])) / 16 + 0.5, q[2] / 16]); else if (m.kind === 'w') { const Q = q.q, ni = q.ni - 1, nj = q.nj - 1; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { const j = (Math.round(u * ni) * q.nj + Math.round(v * nj)) * 3; out.push([Q[j] / 16 + R.f.ax, Q[j + 1] / 16 + R.f.ay, 0.6, Q[j + 2] / 16]); } } } return out; };
  // a plate: one group of parts by itself on the body's own picture grid. c: colours, s: 2 its own skin, 1 the dark line round it, z: how near, id: which part
  const plate = (R) => ({ c: new Uint32Array(R.N), s: new Uint8Array(R.N), z: new Float32Array(R.N).fill(-1e9), id: new Uint16Array(R.N), n: 0 });
  function fromSolo(R, S, out = plate(R)) {
    const g = G.Hy.geo.get(S.c); if (!g || !g.ids) return null; const w = S.c.width, h = S.c.height, D = new Uint32Array(S.c.getContext('2d').getImageData(0, 0, w, h).data.buffer), dx = Math.round(R.f.ax - S.ax), dy = Math.round(R.f.ay - S.ay), ox = g.ox || 0, oy = g.oy || 0, no = g.names.map((n) => Math.max(0, R.names.indexOf(n)));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = D[y * w + x], X = x + dx, Y = y + dy; if (v >>> 24 < 200 || X < 0 || Y < 0 || X >= R.W || Y >= R.H) continue; const i = Y * R.W + X, xx = x + ox, yy = y + oy, d = xx < g.w && yy < g.h ? g.d[yy * g.w + xx] : 0; out.c[i] = v; out.s[i] = d ? 2 : 1; if (d) { out.z[i] = g.z0 + g.zs * d; out.id[i] = no[g.ids[yy * g.w + xx]]; out.n++; } }
    return out;
  }
  // made up: its forms laid down once more, lit as js/hyart.js lights them, in the colours that are seen of it (of its twin on the other side where nothing is); what is seen of it is taken as it is
  function mime(R, has) {
    const P = plate(R), { W, H, N, C, id, names } = R, nx = new Float32Array(N), ny = new Float32Array(N), nz = new Float32Array(N), ax = R.f.ax, ay = R.f.ay, RP = [];
    // (the colour of a hidden pixel: that of the nearest one of its part that is seen, as it is in the light)
    const from = new Int32Array(N).fill(-1), hexOf = (c) => '#' + [c & 255, c >>> 8 & 255, c >>> 16 & 255].map((q) => q.toString(16).padStart(2, '0')).join('');
    if (!R.mean) { const n = names.length, a = new Float64Array(n), c = new Float64Array(n); R.lum = new Float32Array(N); for (let i = 0; i < N; i++) { if (!id[i]) continue; const l = (R.lum[i] = lumOf(C[i])); if (l > 46) { a[id[i]] += l; c[id[i]]++; } } R.mean = a.map((v, k) => (c[k] ? v / c[k] : 60)); }
    const LU = R.lum, nearLum = (v, m, hue) => { let b = 1e9, bc = 0; const t = hue && [(hue & 255) / (lumOf(hue) || 1), (hue >>> 16 & 255) / (lumOf(hue) || 1)]; for (let i = 0; i < N; i++) { if (id[i] !== v || LU[i] < 46 || (t && LU[i] < m)) continue; const l = LU[i], d = t ? Math.abs((C[i] & 255) / l - t[0]) + Math.abs((C[i] >>> 16 & 255) / l - t[1]) : Math.abs(l - m); if (d < b) { b = d; bc = C[i]; } } return bc; };
    const LIT = R.lit || (R.lit = new Map()), lit = (i) => { let r = LIT.get(i); if (r) return r; const x = i % W, y = (i / W) | 0, v = id[i], x0 = Math.max(0, x - 3), x1 = Math.min(W - 1, x + 3), y0 = Math.max(0, y - 3), y1 = Math.min(H - 1, y + 3); let s = 0, n = 0, c = C[i]; for (let b = y0; b <= y1; b++) for (let a = x0, j = b * W + a; a <= x1; a++, j++) if (id[j] === v) { s += LU[j]; n++; } const w = s / n * 1.12; let bd = 1e9; for (let b = y0; b <= y1; b++) for (let a = x0, j = b * W + a; a <= x1; a++, j++) if (id[j] === v) { const d = Math.abs(LU[j] - w); if (d < bd) { bd = d; c = C[j]; } }
      const m = R.mean[v] * 0.85; if (lumOf(c) < m) c = nearLum(v, m, c) || c; /* (seen only in the shade there: the lit pixel of that part most like it in hue) */ LIT.set(i, (r = G.Hy.ramp(hexOf(c)))); return r; };
    const ramp = (v) => { if (RP[v]) return RP[v]; let h = 0, far = 0; const n = names[v], bare = (q) => q.replace(/(-1|[1LRFN])/, ''), tw = names.findIndex((m, q) => q !== v && R.cnt[q] > 2 && m.length > 2 && bare(m) === bare(n)); if (tw >= 0) { h = nearLum(tw, R.mean[tw]); far = 1; } if (!h) for (let q = 1; q < names.length && !h; q++) if (has(q) && R.cnt[q] > 2) h = nearLum(q, R.mean[q]); if (!h) { let b = 0; for (let q = 1; q < names.length; q++) if (R.cnt[q] > R.cnt[b]) b = q; h = nearLum(b, R.mean[b]); } return (RP[v] = G.Hy.ramp(h ? hexOf(h) : '#806050', far)); };
    const lay = (i, z, a, b, c, v) => { if (z <= P.z[i]) return; P.z[i] = z; nx[i] = a; ny[i] = b; nz[i] = c; P.id[i] = v; P.s[i] = 2; }, box = (a, b, c, d, fn) => { for (let y = Math.max(0, Math.floor(b)); y <= Math.min(H - 1, Math.ceil(d)); y++) for (let x = Math.max(0, Math.floor(a)); x <= Math.min(W - 1, Math.ceil(c)); x++) fn(x + 0.5, y + 0.5, y * W + x); };
    for (let v = 1; v < names.length; v++) { if (!has(v)) continue; for (const m of R.forms.get(names[v]) || []) { const q = m.q; if (m.on && m.kind !== 't') continue;
      if (m.kind === 't') for (let k = 0; k + 4 < q.length || k === 0; k += 4) { const o = k + 4 < q.length ? k + 4 : k, a = [q[k] / 16 + ax, q[k + 1] / 16 + ay, q[k + 2] / 16, q[k + 3] / 16], b = [q[o] / 16 + ax, q[o + 1] / 16 + ay, q[o + 2] / 16, q[o + 3] / 16], r = Math.max(a[2], b[2]), dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-9; box(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, (x, y, i) => { const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1), rr = a[2] + (b[2] - a[2]) * t, ex = x - a[0] - dx * t, ey = y - a[1] - dy * t, d2 = ex * ex + ey * ey; if (d2 < rr * rr) { const e = Math.sqrt(rr * rr - d2); lay(i, a[3] + (b[3] - a[3]) * t + e, ex / rr, ey / rr, e / rr, v); } }); if (o === k) break; }
      else if (m.kind === 'b') { const x0 = q[0] / 16 + ax, y0 = q[1] / 16 + ay, z0 = q[2] / 16, A = q[3] / 16, B = q[4] / 16, c = Math.cos(q[5] / 4096), s = Math.sin(q[5] / 4096), rz = q[6] / 16, r = Math.max(A, B); box(x0 - r, y0 - r, x0 + r, y0 + r, (x, y, i) => { const p = ((x - x0) * c + (y - y0) * s) / A, u = (-(x - x0) * s + (y - y0) * c) / B, e = 1 - p * p - u * u; if (e > 0) { const n = Math.sqrt(e); lay(i, z0 + n * rz, p * c - u * s, p * s + u * c, n, v); } }); }
      else if (m.kind === 'e') { const x0 = q[0] / 16 + ax, y0 = q[1] / 16 + ay, z0 = q[2] / 16, hx = Math.hypot(q[3], q[6], q[9]) / 16 || 1, hy = Math.hypot(q[4], q[7], q[10]) / 16 || 1, xy = (q[3] * q[4] + q[6] * q[7] + q[9] * q[10]) / 256, dt = hx * hx * hy * hy - xy * xy || 1e-6, hz = Math.hypot(q[5], q[8], q[11]) / 16; box(x0 - hx, y0 - hy, x0 + hx, y0 + hy, (x, y, i) => { const a = x - x0, b = y - y0, e = 1 - (a * a * hy * hy - 2 * a * b * xy + b * b * hx * hx) / dt; if (e > 0) { const n = Math.sqrt(e); lay(i, z0 + n * hz, a / hx, b / hy, n, v); } }); }
      else if (m.kind === 'w') { const Q = m.q.q, ni = m.q.ni, nj = m.q.nj, pt = (i, j) => [Q[(i * nj + j) * 3] / 16 + ax, Q[(i * nj + j) * 3 + 1] / 16 + ay, Q[(i * nj + j) * 3 + 2] / 16], tri = (a, b, c) => { const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-3) return; box(Math.min(a[0], b[0], c[0]) - 0.5, Math.min(a[1], b[1], c[1]) - 0.5, Math.max(a[0], b[0], c[0]), Math.max(a[1], b[1], c[1]), (x, y, i) => { const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / ar, w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / ar; if (u >= -0.01 && w >= -0.01 && u + w <= 1.01) lay(i, a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * w, 0, -0.2, 0.9, v); }); }; for (let i = 0; i + 1 < ni; i++) for (let j = 0; j + 1 < nj; j++) { tri(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1)); tri(pt(i, j), pt(i + 1, j + 1), pt(i, j + 1)); } } } }
    { let Q = []; for (let i = 0; i < N; i++) if (id[i] && has(id[i]) && R.cnt[id[i]] > 5) { from[i] = i; if (P.s[i - 1] === 2 && !id[i - 1] || id[i - 1] !== id[i] || id[i + 1] !== id[i] || id[i - W] !== id[i] || id[i + W] !== id[i]) Q.push(i); } while (Q.length) { const q = []; for (const i of Q) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < N && from[j] < 0 && P.s[j] === 2 && P.id[j] === id[from[i]]) { from[j] = from[i]; q.push(j); } Q = q; } }
    for (let i = 0; i < N; i++) { if (id[i] && has(id[i])) { P.s[i] = 2; P.c[i] = C[i]; P.id[i] = id[i]; P.z[i] = Math.max(P.z[i], R.z[i]); } else if (P.s[i]) { const l = -0.42 * nx[i] - 0.72 * ny[i] + 0.55 * nz[i]; P.c[i] = (from[i] >= 0 ? lit(from[i]) : ramp(P.id[i]))[l < -0.42 ? 0 : l < -0.14 ? 1 : l < 0.1 ? 2 : l < 0.3 ? 3 : l < 0.8 ? 4 : 5]; } if (P.s[i]) P.n++; }
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (!P.s[i] && ((x && P.s[i - 1] === 2) || (x < W - 1 && P.s[i + 1] === 2) || (y && P.s[i - W] === 2) || (y < H - 1 && P.s[i + W] === 2))) { P.s[i] = 1; P.c[i] = INK; }
    return P;
  }
  // the dark line round a plate goes with the skin it runs along
  function rim(R, P, at, own) { const { W, N } = R; for (let i = 0; i < N; i++) if (P.s[i] === 1) for (const j of [i - W, i + W, i - 1, i + 1, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) if (j >= 0 && j < N && P.s[j] === 2) { at[i] = at[j]; own[at[j]].push(i); break; } }
  // each piece is one piece: a scrap of it lying apart from the rest goes to the piece it touches
  function tidy(R, P, at, own, more) { const { W, N } = R, seen = new Uint8Array(N); own.forEach((L, k) => { const C = []; for (const i0 of L) { if (seen[i0]) continue; const q = [i0], t = new Map(); seen[i0] = 1; for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) { if (j < 0 || j >= N || P.s[j] !== 2) continue; if (at[j] === k) { if (!seen[j]) { seen[j] = 1; q.push(j); } } else if (at[j] >= 0) t.set(at[j], (t.get(at[j]) || 0) + 1); } } C.push([q, t]); }
      if (C.length < 2) return; C.sort((a, b) => b[0].length - a[0].length); const gone = new Set(); for (const [q, t] of C.slice(1)) { let to = -1, m = 0; for (const [o, c] of t) if (c > m) { m = c; to = o; } if (to < 0) continue; for (const i of q) { at[i] = to; own[to].push(i); gone.add(i); } } if (gone.size) { own[k] = own[k].filter((i) => !gone.has(i)); more[k] = more[k].filter((i) => !gone.has(i)); } }); }
  // cut a plate along a chain of bones: pts: its joints, first the root; J[k]: how far piece k reaches round the joint at its end (px; null: as thick as the limb is there).
  // whole(v): the piece all of a named part goes to (what a hand holds: the last), or -1: by the nearest bone -> the pieces' pixels; at: which piece each pixel is; mid, rad: the middle of the limb at each joint, half its thickness
  function cut(R, P, pts, wide, whole, rd) {
    const { W, H, N } = R, n = pts.length - 1, at = new Int8Array(N).fill(-1), mid = pts.map((p) => p.slice(0, 2)), wd = (k) => (wide.length ? wide[k] : wide), rad = pts.map((p, k) => wd(k)), on = (x, y) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return false; const i = y * W + x; return P.s[i] === 2 && !(whole && whole(P.id[i]) >= 0); };
    const un = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, D = []; for (let k = 0; k < n; k++) D.push(un(pts[k], pts[k + 1]));
    const bis = []; for (let k = 1; k < n; k++) { let d = [D[k - 1][0] + D[k][0], D[k - 1][1] + D[k][1]]; if (Math.hypot(d[0], d[1]) < 0.35) d = [-D[k - 1][1], D[k - 1][0]]; const l = Math.hypot(d[0], d[1]); d = [d[0] / l, d[1] / l]; bis[k] = d; if (rd && rd[k] != null) { rad[k] = rd[k]; continue; }
      if (!on(mid[k][0], mid[k][1])) continue; const m = [-d[1], d[0]], go = (s) => { let t = 0; while (t < wd(k) * 2.4 + 2 && on(mid[k][0] + m[0] * s * (t + 0.5), mid[k][1] + m[1] * s * (t + 0.5))) t += 0.5; return t; }, a = go(1), b = go(-1); if (a + b > 1) { const lim = wd(k) * 1.7 + 1, q = Math.min(lim, (a + b) / 2); if ((a + b) / 2 <= lim) mid[k] = [mid[k][0] + m[0] * (a - b) / 2, mid[k][1] + m[1] * (a - b) / 2]; rad[k] = Math.max(0.9, q); } }
    const own = Array.from({ length: n }, () => []), more = Array.from({ length: n }, () => []);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { if (P.s[i] !== 2) continue; const px = x + 0.5, py = y + 0.5, wh = whole && P.id[i] ? whole(P.id[i]) : -1; let b = 0, bd = 1e9;
      if (wh >= 0) b = Math.min(n - 1, wh); else for (let k = 0; k < n; k++) { const d = segD(px, py, mid[k], mid[k + 1]); if (d < bd - 1e-6) { bd = d; b = k; } else if (d < bd + 1e-6 && k > b && bis[k] && (px - mid[k][0]) * bis[k][0] + (py - mid[k][1]) * bis[k][1] > 0) b = k; }
      at[i] = b; own[b].push(i); if (wh >= 0) continue; if (b < n - 1 && Math.hypot(px - mid[b + 1][0], py - mid[b + 1][1]) <= rad[b + 1]) more[b + 1].push(i); if (b > 0 && Math.hypot(px - mid[b][0], py - mid[b][1]) <= rad[b]) more[b - 1].push(i); }
    if (n > 1) { tidy(R, P, at, own, more); more.forEach((L, k) => { if (!L.length) return; const left = new Set(L), q = []; for (const i of L) if ([i - 1, i + 1, i - W, i + W].some((j) => at[j] === k)) { q.push(i); left.delete(i); } for (let h = 0; h < q.length; h++) for (const j of [q[h] - 1, q[h] + 1, q[h] - W, q[h] + W]) if (left.delete(j)) q.push(j); if (left.size) more[k] = q; }); }
    rim(R, P, at, own);
    return { own, more, at, mid, rad };
  }
  // a stretch of a bone that lies hidden in its own plate (a forearm folded over the upper arm, a shaft before it): filled along the bone from what is seen of it
  function mend(R, P, L, a, b, r, k) { const { W, H } = R, has = new Set(L), vx = b[0] - a[0], vy = b[1] - a[1], l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l, out = []; for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - r)); y <= Math.min(H - 1, Math.max(a[1], b[1]) + r); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - r)); x <= Math.min(W - 1, Math.max(a[0], b[0]) + r); x++) { const i = y * W + x; if (has.has(i) || P.s[i] !== 2) continue; const t = (x + 0.5 - a[0]) * ux + (y + 0.5 - a[1]) * uy, s = -(x + 0.5 - a[0]) * uy + (y + 0.5 - a[1]) * ux; if (t < -r * 0.3 || t > l + r * 0.3 || Math.abs(s) > r) continue;
      let src = -1; for (let d = 1; d < l + r && src < 0; d++) for (const g of [1, -1]) { const X = Math.floor(a[0] + ux * (t + g * d) - uy * s), Y = Math.floor(a[1] + uy * (t + g * d) + ux * s), j = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && has.has(j) && P.s[j] === 2) { src = j; break; } } if (src >= 0) out.push(i, src); } return out; }
  // the bones of a limb that no skeleton tells of: from its forms, the end nearest the body, the far end, and where it bends most
  function boneOf(R, names, root) {
    const T = []; for (const n of names) for (const m of R.forms.get(n) || []) if (m.kind === 't') for (let i = 0; i < m.q.length; i += 4) T.push([m.q[i] / 16 + R.f.ax, m.q[i + 1] / 16 + R.f.ay, m.q[i + 2] / 16]); if (T.length < 2) return null;
    let a = T[0], bd = 1e9; for (const p of T) { const d = Math.hypot(p[0] - root[0], p[1] - root[1]) - p[2] * 0.5; if (d < bd) { bd = d; a = p; } } let e = a, fd = 0; for (const p of T) { const d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > fd) { fd = d; e = p; } } if (fd < 2) return null;
    const ux = (e[0] - a[0]) / fd, uy = (e[1] - a[1]) / fd; let b = null, bb = -1; for (const p of T) { const t = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy, s = Math.abs((p[1] - a[1]) * ux - (p[0] - a[0]) * uy); if (t < fd * 0.22 || t > fd * 0.8) continue; const v = s + fd * 0.12 * (1 - Math.abs(t / fd - 0.5) * 2); if (v > bb) { bb = v; b = p; } } if (!b) b = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2]; return { a, b, e, r: Math.max(0.8, b[2]) }; }
  // who is who: the parts of an upright body by their names (or, where a sculptor numbered them, by which bone they lie along): -> { armF, armB, legF, legB: { n: names, h: what the hand holds }, head, wing: [[names]], rest }
  function sort2(R, J) {
    const ax = R.f.ax, ay = R.f.ay, at = (v) => [ax + v[0], ay + v[1]], line = (k) => (J[k[0]] && J[k[1]] && J[k[2]] ? k.map((q) => at(J[q])) : null), LN = { armF: line(['shF', 'elF', 'haF']), armB: line(['shB', 'elB', 'haB']), legF: line(['hipF', 'knF', 'ftF']), legB: line(['hipB', 'knB', 'ftB']) };
    const far = (p, L) => Math.min(segD(p[0], p[1], L[0], L[1]), segD(p[0], p[1], L[1], L[2])), hc = at(J.head), neck = at(J.neck), pel = at(J.pelvis), Q = { lost: [], armF: [], armB: [], legF: [], legB: [], heldF: [], heldB: [], head: [], wing: (J.wings || []).map(() => []), rest: [] }, S = { arm: [[], []], leg: [[], []] }, late = [], P = R.names.map((n, v) => (n ? ptsOf(R, n) : null)), mean = (v, fn) => { const p = P[v].length ? P[v] : R.at(v) ? [R.at(v)] : []; if (!p.length) return 1e9; let s = 0; for (const q of p) s += fn(q); return s / p.length; };
    const held = (n, v) => { let f = 1e9, b = 1e9; const pt = P[v].length ? P[v] : R.at(v) ? [R.at(v)] : []; for (const p of pt) { if (LN.armF) f = Math.min(f, Math.hypot(p[0] - LN.armF[2][0], p[1] - LN.armF[2][1]) - (p[2] || 0)); if (LN.armB) b = Math.min(b, Math.hypot(p[0] - LN.armB[2][0], p[1] - LN.armB[2][1]) - (p[2] || 0)); } if (f > 1e8 && b > 1e8) Q.rest.push(n); else if (b < f - 1) Q.heldB.push(n); else Q.heldF.push(n); };
    R.names.forEach((n, v) => { if (!n) return; if (/^\d+\|/.test(n)) { late.push(v); return; } const [k, s] = kindOf(n);
      if ((k === 'arm' || k === 'leg') && s >= 0) S[k][s].push(n); else if (k === 'held') late.push(v); else if (k === 'head') Q.head.push(n); else if (k === 'wing' && Q.wing.length) { let b = 0, bd = 1e9; J.wings.forEach((w, i) => { const d = mean(v, (p) => Math.min(...w.segs.map((h) => segD(p[0], p[1], at([h[0], h[1]]), at([h[2], h[3]]))))); if (d < bd) { bd = d; b = i; } }); Q.wing[b].push(n); }
      else if (k === 'maybe') late.push(v); else Q.rest.push(n); });
    // which of the two is the near one: by which of the skeleton's limbs its forms run along
    const pair = {}; for (const k of ['arm', 'leg']) { const c = (s, L) => { if (!L || !S[k][s].length) return 0; let t = 0, m = 0; for (const n of S[k][s]) { const v = R.names.indexOf(n), d = mean(v, (p) => far(p, L)); if (d < 1e8) { t += d; m++; } } return m ? t / m : 0; }, F = LN[k + 'F'], B = LN[k + 'B'], sw = F && B ? c(0, F) + c(1, B) < c(0, B) + c(1, F) - 1e-6 : !B && S[k][0].length && (!S[k][1].length || c(0, F) < c(1, F)); pair[k] = sw ? [k + 'F', k + 'B'] : [k + 'B', k + 'F']; for (const s of [0, 1]) Q[pair[k][s]].push(...S[k][s]); }
    for (const v of late) { const n = R.names[v], [k, s] = kindOf(n);
      if (k === 'held') { const a = s >= 0 && pair.arm[s]; if (a && Q[a].length && LN[a]) Q[a === 'armF' ? 'heldF' : 'heldB'].push(n); else held(n, v); continue; }
      const c = mean(v, (p) => Math.hypot(p[0] - hc[0], p[1] - hc[1])); if (k === 'maybe') { if (n === 'skull' && Q.heldF.length + Q.heldB.length) { Q[Q.heldF.length ? 'heldF' : 'heldB'].push(n); continue; } if (c < J.hr * 1.7 + 1 && mean(v, (p) => p[1]) < neck[1] + J.hr * 0.4) Q.head.push(n); else if (LN.armF && mean(v, (p) => Math.hypot(p[0] - LN.armF[2][0], p[1] - LN.armF[2][1])) < mean(v, (p) => segD(p[0], p[1], neck, pel)) * 0.8) held(n, v); else Q.rest.push(n); continue; }
      // (numbered, and its painter says itself whose it is: joints.of { the tag its pieces carry: 'armF' .. 'legB' | 'heldF' | 'head' | 'rest' | the number of a wing })
      if (J.of) { const m = /^\d+\|\d+\|(\d+)/.exec(n), w = m && J.of[m[1]]; if (w != null) { if (typeof w === 'number') { if (Q.wing[w]) Q.wing[w].push(n); else Q.rest.push(n); } else Q[w].push(n); continue; } }
      // (numbered: along which bone: the one whose flesh it lies in, or nearest to)
      const cand = [], aw = Math.max(1, (J.aw || J.tw * 0.38) * 1.4), lw = Math.max(1, (J.lw || J.tw * 0.42) * 1.4), by = (q, r, fn) => { let m = 0; const d = mean(v, (p) => { const e = fn(p), s = Math.max(0, e - r) * 0.6 + e / r * 0.5; if (s > m) m = s; return s; }), t = (d + m) / 2; if (d < 1e8) cand.push([q, q === 'rest' ? Math.min(5, t) : t]); }, seg = (h) => (p) => segD(p[0], p[1], at([h[0], h[1]]), at([h[2], h[3]]));
      by('rest', Math.max(1, J.tw * 1.05), (p) => segD(p[0], p[1], neck, pel)); by('head', Math.max(1, J.hr * 1.1), (p) => Math.hypot(p[0] - hc[0], p[1] - hc[1])); for (const q of ['armF', 'armB']) if (LN[q]) by(q, aw, (p) => far(p, LN[q])); for (const q of ['legF', 'legB']) if (LN[q]) by(q, lw, (p) => far(p, LN[q]));
      for (const h of J.headX || []) by('head', Math.max(1, h[4] || 1), seg(h)); for (const h of J.bodyX || []) by('rest', Math.max(1, h[4] || 1), seg(h)); (J.wings || []).forEach((w, i) => { for (const h of w.segs) by(i, Math.max(1, h[4] || 1), seg(h)); }); for (const [q, w] of [['heldF', J.wpn], ['heldB', J.wpnB]]) if (Array.isArray(w)) by(q, Math.max(1, (w[4] || 1) * 1.4), seg(w));
      const g = +n.split('|')[0], pr = { 1: 'rest', 2: 'head' }[g]; for (const q of cand) if (q[0] === pr) q[1] *= 0.5; cand.sort((a, b) => a[1] - b[1]); const w = cand[0]; if (!w) Q.lost.push(n); /* (nowhere to be seen, and too small to have been noted) */ else if (typeof w[0] === 'number') Q.wing[w[0]].push(n); else Q[w[0]].push(n); }
    return { Q, LN }; }
  // a skeleton read off the forms, for a body with arms and legs whose painter tells of none
  function apeJ(R) { const f = R.f, by = (k, s) => R.names.filter((n) => { if (!n) return false; const q = kindOf(n); return q[0] === k && (s == null || q[1] === s); }), tr = R.names.filter((n) => /^(torso|body|trunk|chest)(~|$)/.test(n)), hd = by('head'); if (!tr.length || !hd.length) return null; const C = (L) => { let x = 0, y = 0, w = 0, r = 0; for (const n of L) for (const p of ptsOf(R, n)) { const q = p[2] * p[2]; x += p[0] * q; y += p[1] * q; w += q; if (p[2] > r) r = p[2]; } return w ? [x / w, y / w, r] : null; }, c = C(tr), h = C(hd); if (!c || !h) return null; const B = [['arm', 1], ['arm', 0], ['leg', 1], ['leg', 0]].map(([k, s]) => boneOf(R, by(k, s), c)); if (B.some((b) => !b)) return null;
    const rl = (p) => [p[0] - f.ax, p[1] - f.ay], pel = [(B[2].a[0] + B[3].a[0]) / 2, (B[2].a[1] + B[3].a[1]) / 2], sh = [(B[0].a[0] + B[1].a[0]) / 2, (B[0].a[1] + B[1].a[1]) / 2], J = { neck: rl([(h[0] * 0.55 + sh[0] * 0.45), (h[1] * 0.55 + sh[1] * 0.45)]), pelvis: rl(pel), head: rl(h), hr: h[2] * 1.5, tw: c[2], aw: B[0].r, lw: B[2].r }; [['F', 0], ['B', 1]].forEach(([s, i]) => { J['sh' + s] = rl(B[i].a); J['el' + s] = rl(B[i].b); J['ha' + s] = rl(B[i].e); J['hip' + s] = rl(B[i + 2].a); J['kn' + s] = rl(B[i + 2].b); J['ft' + s] = rl(B[i + 2].e); }); return J; }
  const listed = (L) => L.join(',');
  // the pictures wanted for a frame: what to ask js/eight.js for (p.only), so that they are there when it dies
  function wants(f, body) { const o = recipe(f, body); return o ? o.map((g) => g.ask) : []; }
  // the groups a body is painted in: [{ id, n: names, ask }]; the last is all that is left (the trunk and what hangs on it)
  function recipe(f, body) {
    const e = f._rx || (f._rx = {}); if (e[body] !== undefined) return e[body]; e[body] = null; const R = read(f); if (!R) return null; let g = null; f._rd = R;
    if (body === 'quad' && ['torso', 'armN', 'armF', 'legN', 'legF', 'head'].every((n) => R.names.includes(n))) { g = recipe(f, 'biped'); if (g) g.up = 1; return (e[body] = g); } // (an ape goes on its knuckles, but it falls like a man)
    if (body === 'biped') { const J = validJ(f, f.joints) || apeJ(R); if (!J) return null; const { Q, LN } = sort2(R, J); g = []; const fish = Q.rest.filter((n) => /^(tail|fluke|hipfin)/.test(n)); if (J.robe && fish.length && pathOf(R, ['tail'], [f.ax + J.pelvis[0], f.ay + J.pelvis[1]])) { Q.fish = fish; Q.rest = Q.rest.filter((n) => !fish.includes(n)); } if (!J.robe && Q.legF.concat(Q.legB).every((n) => /^boot/.test(n)) && Q.rest.some((n) => /^robe/.test(n))) { J.robe = true; Q.rest.push(...Q.legF, ...Q.legB); Q.legF = []; Q.legB = []; } // (a long robe: only its boots show)
      const put = (id, n) => { if (n.length) g.push({ id, n, ask: listed(n) }); };
      for (const s of ['F', 'B']) if (LN['arm' + s] && Q['arm' + s].length) put('arm' + s, Q['arm' + s].concat(Q['held' + s])); if (!J.robe) for (const s of ['F', 'B']) if (LN['leg' + s] && Q['leg' + s].length) put('leg' + s, Q['leg' + s]); if (Q.fish) put('fish', Q.fish); put('head', Q.head); Q.wing.forEach((n, i) => put('wing' + i, n)); if (!g.length) return null;
      const all = g.flatMap((q) => q.n); g.push({ id: 'rest', n: R.names.filter((n) => n && !all.includes(n)), ask: '!' + listed(all.concat(Q.lost)) }); g.Q = Q; g.J = J; }
    else if (body === 'quad' || body === 'spider') g = recipe4(f, R, body);
    return (e[body] = g); }
  // -> the plates of a recipe: painted by themselves where those pictures are there, else made up
  function plates(f, R, g) { const out = {}; let mimed = 0; for (const q of g) { const S = COOK ? COOK.get(q.ask) : !G.LOW && G.Eight && G.Eight.alone && f._src ? G.Eight.alone(f, q.ask) : null; let P = S && fromSolo(R, S); if (!P || P.n < 1) { const set = new Uint8Array(R.names.length); for (const n of q.n) set[R.names.indexOf(n)] = 1; P = mime(R, (v) => set[v]); if (!S) mimed++; } out[q.id] = P; } out.mimed = mimed; return out; }
  // limbs: [{ P, at (which of its pieces each pixel is), first (the number of its first piece), n, has: Uint8Array over the names }], pieces: [{ role, base (layer), own, more, fill }] -> the rig
  function assemble(f, R, limbs, pieces, jl, o) {
    const { W, H, N, C, id } = R, n = pieces.length, over = new Float64Array(n * n), owner = new Int16Array(N).fill(-1), seen = new Int16Array(N).fill(-1), lim = [], of = new Int8Array(R.names.length).fill(-1); limbs.forEach((L, k) => { for (let v = 1; v < R.names.length; v++) if (L.has[v]) of[v] = k; for (let q = 0; q < L.n; q++) lim[L.first + q] = k; });
    // a drop, a spark or a flake that hangs in the air beside it (what a dragon drools) isn't of the body: it doesn't go down with it
    for (const p of pieces) { if (p.own.length < 40) continue; const S = new Set(p.own); if (p.more) for (const i of p.more) S.add(i); const C = []; for (const i0 of p.own) { if (!S.has(i0)) continue; S.delete(i0); const q = [i0]; for (let h = 0; h < q.length; h++) for (let y = -2 * W; y <= 2 * W; y += W) for (let x = -2; x < 3; x++) { const j = q[h] + x + y; if (S.has(j)) { S.delete(j); q.push(j); } } C.push(q); }
      if (C.length < 2) continue; const bad = new Set(), m = Math.max(...C.map((q) => q.length)); for (const q of C) if (q.length < 30 && q.length < m * 0.2) for (const i of q) bad.add(i); if (bad.size) { p.own = p.own.filter((i) => !bad.has(i)); if (p.more) p.more = p.more.filter((i) => !bad.has(i)); } }
    // which piece lies over which: what is seen says so, pixel by pixel; where neither is seen, what is nearer
    const here = new Int16Array(limbs.length), hz = new Float64Array(limbs.length); for (let i = 0; i < N; i++) { const v = id[i], k0 = v ? of[v] : -1; let vis = -1; if (k0 >= 0 && limbs[k0].at[i] >= 0) seen[i] = vis = limbs[k0].first + limbs[k0].at[i]; let m = 0; for (const L of limbs) if (L.P.s[i] === 2) { hz[m] = L.P.z[i]; here[m++] = L.first + L.at[i]; } if (m < 2) continue;
      for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) { const p = here[a], q = here[b]; if (vis === p) over[p * n + q]++; else if (vis === q) over[q * n + p]++; else if (hz[a] > -1e8 && hz[b] > -1e8) { if (hz[a] > hz[b]) over[p * n + q] += 0.3; else over[q * n + p] += 0.3; } } }
    for (const L of limbs) for (let k = 1; k < L.n; k++) { const a = L.first + k - 1, b = L.first + k, z = (l) => { let s = 0, c = 0; for (const i of l) if (L.P.z[i] > -1e8) { s += L.P.z[i]; c++; } return c ? s / c : 0; }, up = L.trunk != null ? b > L.first + L.trunk : z(pieces[b].own) < z(pieces[a].own) - 1.5; over[(up ? a : b) * n + (up ? b : a)] += 1e4; }
    for (const [a, b] of o.force || []) over[a * n + b] += 1e4; // (a near wing lies over the trunk, a far one behind it, wherever they fall)
    const left = pieces.map((p, k) => k), order = []; while (left.length) { let b = 0, bv = 1e18; left.forEach((k, j) => { let v = pieces[k].base * 0.01; for (const q of left) if (q !== k) v += Math.max(0, over[k * n + q] - over[q * n + k]); if (v < bv) { bv = v; b = j; } }); order.push(left.splice(b, 1)[0]); }
    const pos = []; order.forEach((k, i) => { pos[k] = i; pieces[k].layer = i; });
    // the dark line round a piece is left off where the living body shows none: there it grows out of what is under it (a shoulder out of the chest)
    const drop = (k, P, i) => P.s[i] === 1 && C[i] >>> 24 > 200 && seen[i] >= 0 && lim[seen[i]] !== lim[k] && pos[seen[i]] < pos[k] && lumOf(C[i]) > 62;
    for (let i = 0; i < N; i++) if (C[i] >>> 24 > 40) { if (seen[i] >= 0) { owner[i] = seen[i]; continue; } let b = -1; for (const L of limbs) if (L.at[i] >= 0) { const k = L.first + L.at[i]; if (b < 0 || pos[k] > b) b = pos[k]; } if (b >= 0) owner[i] = order[b]; }
    for (let step = 0; step < 3; step++) for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) if (owner[i] < 0 && C[i] >>> 24 > 200) { const q = Math.max(owner[i - 1], owner[i + 1], owner[i - W], owner[i + W]); if (q >= 0) owner[i] = q; }
    const px = pieces.map((p, k) => { const P = limbs[lim[k]].P, I = [], K = [], got = new Set(); for (const i of p.own) if (!drop(k, P, i)) { I.push(i); K.push(P.c[i]); got.add(i); } for (let q = 0; q < (p.fill || []).length; q += 2) if (!got.has(p.fill[q])) { I.push(p.fill[q]); K.push(P.c[p.fill[q + 1]]); got.add(p.fill[q]); } const m = I.length; for (const i of p.more) if (!got.has(i)) { I.push(i); K.push(P.c[i]); got.add(i); } return { i: Int32Array.from(I), c: Uint32Array.from(K), n: m, bear: p.bear }; });
    const rig = finishRig(f, owner, pieces.map((p) => p.role), pieces.map((p) => p.layer), jl, null, Object.assign({ px, whole: true, mime: !!o.mime }, o)); for (const p of px) delete p.bear; return rig;
  }
  const flags = (R, L) => { const a = new Uint8Array(R.names.length); for (const n of L) { const v = R.names.indexOf(n); if (v > 0) a[v] = 1; } return a; };
  // head, trunk, arms and legs of an upright body, each whole
  function wholeBiped(f) {
    const g = recipe(f, 'biped'); if (!g) return null; const R = f._rd || read(f), J = g.J, Q = g.Q, PL = plates(f, R, g), ax = f.ax, ay = f.ay, at = (v) => [ax + v[0], ay + v[1]], ang = (p, q) => Math.atan2(p[1] - q[1], q[0] - p[0]), W = R.W, bb = G.bboxOf(f.c);
    const limbs = [], pieces = [], jl = [], force = [], neck = at(J.neck), pel = at(J.pelvis), hc = at(J.head), aT = ang(pel, neck), aw = Math.max(0.7, J.aw || J.tw * 0.38) + 0.35, lw = Math.max(0.8, J.lw || J.tw * 0.42) + 0.35, tall = ay - bb.y0;
    const add = (names, P, C, roles, base, trunk) => { const L = { P, at: C.at, first: pieces.length, n: roles.length, has: flags(R, names), trunk }; limbs.push(L); roles.forEach((role, k) => pieces.push({ role, base, own: C.own[k], more: C.more[k], fill: null })); return L.first; }, one = (P) => { const c = { own: [[]], more: [[]], at: new Int8Array(R.N).fill(-1) }; for (let i = 0; i < R.N; i++) if (P.s[i]) { c.own[0].push(i); c.at[i] = 0; } return c; };
    const J2 = (a, b, p, lo, hi, role) => jl.push({ a, b, px: p[0] - ax, pz: ay - p[1], lo: Math.min(lo, -0.03), hi: Math.max(hi, 0.03), fr: 0, role });
    // the trunk; under a robe or a skirt no legs show: the cloth folds at the hip and the knee, as two bands of it
    const rest = g[g.length - 1], B = PL.rest; let T = 0, robe = null; if (!B || !B.n) return null;
    { let bot = -1; for (let i = R.N - 1; i >= 0 && bot < 0; i--) if (B.s[i] === 2) bot = (i / W) | 0; const hipY = pel[1] + 1.2;
      if (J.robe && !Q.fish && bot - hipY >= 5) { const kY = hipY + (bot - hipY) * 0.5, run = (y) => { let a = 1e9, b = -1; for (let x = 0, i = Math.round(y) * W; x < W; x++, i++) if (B.s[i] === 2 && !hang(B.id[i])) { if (x < a) a = x; if (x > b) b = x; } return b < 0 ? null : [a, b + 1]; }, loose = R.names.map((n) => /^(cape|cloak|mantle|pack|quiver|scarf|bird|train|tail|wing)/.test(n)), hang = (v) => loose[v], rh = run(hipY), rk = run(kY), mid = (r) => (r ? (r[0] + r[1]) / 2 : pel[0]);
        const ph = [mid(rh), hipY]; // (cut level: it is cloth)
        const lev = { own: [[], [], []], more: [[], [], []], at: new Int8Array(R.N).fill(-1) }, r1 = rh ? (rh[1] - rh[0]) / 2 + 0.6 : 3, bk = [rk ? rk[0] + 1 : pel[0], kY], r2 = rk ? rk[1] - rk[0] - 0.5 : 3;
        for (let i = 0; i < R.N; i++) { if (B.s[i] !== 2) continue; const x = i % W + 0.5, y = ((i / W) | 0) + 0.5, k = hang(B.id[i]) || y < hipY ? 0 : y < kY ? 1 : 2; lev.own[k].push(i); lev.at[i] = k; if (hang(B.id[i])) continue; if (Math.hypot(x - ph[0], y - ph[1]) <= r1) { if (k === 0) lev.more[1].push(i); else if (k === 1) lev.more[0].push(i); } if (Math.hypot(x - bk[0], y - bk[1]) <= r2) { if (k === 1) lev.more[2].push(i); else if (k === 2) lev.more[1].push(i); } }
        rim(R, B, lev.at, lev.own); T = add(rest.n, B, lev, ['torso', 'thigh', 'shin'], 3, 0); robe = { ph, pk: bk }; }
      else T = add(rest.n, B, one(B), ['torso'], 3); }
    { const r = J.tw * 0.85 + 0.6; pieces[T].bear = (x, y) => segD(x, y, neck, pel) <= r; } // (what it lies and sits on is the body in the clothes: no skirt or cape holds it up)
    let HD = -1; if (Q.head.length && PL.head && PL.head.n) { HD = add(Q.head, PL.head, one(PL.head), ['head'], 4); if (J.hb) pieces[HD].bear = (x, y) => Math.hypot(x - hc[0], y - hc[1]) <= J.hb; /* (hb: a crown or a collar round it does not hold it up: js/eight/facetaker.js) */ }
    if (HD >= 0) { const o = wrap(ang(neck, hc) - aT); J2(T, HD, neck, -1.0 - o, 0.55 - o, 'neck'); } // (the head tips forward (chin down) further than back)
    const hand = {}; for (const s of ['B', 'F']) { const id = 'arm' + s, P = PL[id]; if (!P || !P.n) continue; const a = at(J['sh' + s]), b = at(J['el' + s]), e = at(J['ha' + s]), H0 = flags(R, Q['held' + s]), cap = R.names.map((n) => /^(cap|pad|padarm|toparm|sc)(-1|[10LRFN])/.test(n)), C = cut(R, P, [a, b, e], aw, (v) => (H0[v] ? 1 : cap[v] ? 0 : -1)); let loose = s === 'F' ? J.loose && J.wpn : J.looseB && J.wpnB;
      if (loose && !Q['held' + s].length) loose = false; const k = add(Q[id].concat(Q['held' + s]), P, C, loose ? ['uarm', 'farm', 'prop'] : ['uarm', 'farm'], s === 'F' ? 5 : 0); if (loose) { const l = C.own[1]; C.own[2] = []; pieces[k + 1].own = l.filter((i) => !H0[P.id[i]]); pieces[k + 2].own = l.filter((i) => H0[P.id[i]]); pieces[k + 2].more = []; for (const i of pieces[k + 2].own) C.at[i] = 2; }
      if (!loose && C.own[1].length < 6) { const l = pieces[k + 1].own; pieces[k].own = pieces[k].own.concat(l); for (const i of l) C.at[i] = 0; pieces[k + 1].own = []; pieces[k + 1].more = []; } // (a crumb of a forearm: the arm is one piece)
      pieces[k].fill = mend(R, P, C.own[0], a, C.mid[1], Math.min(aw, C.rad[1])); if (Q['held' + s].length) pieces[k + 1].fill = null;
      const el = C.mid[1], o1 = wrap(ang(a, el) - aT - Math.PI), o2 = wrap(ang(el, e) - ang(a, el)); J2(T, k, a, -0.9 - o1, 2.9 - o1, 'shoulder'); J2(k, k + 1, el, -0.05 - o2, 2.5 - o2, 'elbow'); if (loose) { J2(k + 1, k + 2, e, -3, 3, 'grip'); jl[jl.length - 1].tt = 0; } hand[s] = k + 1; } // (the forearm folds forward)
    if (Q.fish && PL.fish.n) { const P = pathOf(R, ['tail'], pel), C = cut(R, PL.fish, [P[0], along(P, P.len * 0.5), P[P.length - 1]], [P[0][2], P[P.length >> 1][2], 1]), k = add(Q.fish, PL.fish, C, ['thigh', 'shin'], 2); J2(T, k, P[0], -0.8, 0.8, 'hip'); J2(k, k + 1, C.mid[1], -0.8, 0.8, 'knee'); } // (a tail to swim with)
    else if (robe) { J2(T, T + 1, robe.ph, -0.3, 1.1, 'hip'); J2(T + 1, T + 2, robe.pk, -1.3, 0.05, 'knee'); }
    else { const LG = ['B', 'F'].filter((s) => PL['leg' + s] && PL['leg' + s].n), hp = LG.map((s) => at(J['hip' + s])), hip = hp.length === 2 ? [(hp[0][0] + hp[1][0]) / 2, Math.max(hp[0][1], hp[1][1])] : null; // (both hips turn about one axis: two a stride apart would make the legs and the pelvis a frame that can stand on its own)
      for (const s of LG) { const id = 'leg' + s, P = PL[id], a = at(J['hip' + s]), b = at(J['kn' + s]), e = at(J['ft' + s]), C = cut(R, P, [a, b, e], lw), k = add(Q[id], P, C, ['thigh', 'shin'], s === 'F' ? 2 : 1), kn = C.mid[1], o1 = wrap(ang(a, kn) - aT - Math.PI), o2 = wrap(ang(kn, e) - ang(a, kn)); pieces[k].fill = mend(R, P, C.own[0], a, kn, Math.min(lw, C.rad[1])); J2(T, k, hip || a, -0.55 - o1, 2.0 - o1, 'hip'); J2(k, k + 1, kn, -2.3 - o2, 0.05 - o2, 'knee'); } } // (the shin folds back)
    (J.wings || []).forEach((w, i) => { const P = PL['wing' + i]; if (!P || !P.n) return; const k = add(Q.wing[i], P, one(P), ['wing'], (w.near ? 3.5 : -0.3) + (w.over || 0) * 0.01); J2(T, k, at(w.at), -1.9, 1.9, 'wing'); force.push(w.near ? [k, T] : [T, k]); }); // (a wing swings about its root on the back, folding or flaring; dead, it can fold flat along the body)
    return assemble(f, R, limbs, pieces, jl, { size: tall, horiz: false, broken: false, skel: 'rig', mime: PL.mimed > 0, up0: aT, force });
  }
  // ---------- bodies on four legs, dragons, birds, spiders ----------
  // the longest tube among some parts, as a path [x, y, r] from its end nearest `from` outwards
  function pathOf(R, names, from) { let b = null, bl = 0; for (const n of names) for (const m of R.forms.get(n) || []) { if (m.kind !== 't') continue; const q = m.q, P = []; let l = 0; for (let i = 0; i < q.length; i += 4) { P.push([q[i] / 16 + R.f.ax, q[i + 1] / 16 + R.f.ay, q[i + 2] / 16, q[i + 3] / 16]); if (i) l += Math.hypot(P[P.length - 1][0] - P[P.length - 2][0], P[P.length - 1][1] - P[P.length - 2][1]); } if (l > bl) { bl = l; b = P; } }
    if (!b || bl < 2) return null; if (from) { const a = b[0], e = b[b.length - 1]; if (Math.hypot(e[0] - from[0], e[1] - from[1]) < Math.hypot(a[0] - from[0], a[1] - from[1])) b.reverse(); } b.len = bl; return b; }
  // the same from pixels alone (px: their numbers), for limbs too thin to have been noted: [nearest the body, where it bends, the far end]
  function trail(px, W, from) { if (px.length < 4) return null; const at = (i) => [i % W + 0.5, ((i / W) | 0) + 0.5]; let a = null, e = null, b = null, v = 1e9; for (const i of px) { const p = at(i), d = Math.hypot(p[0] - from[0], p[1] - from[1]); if (d < v) { v = d; a = p; } } v = -1; for (const i of px) { const p = at(i), d = Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > v) { v = d; e = p; } } const l = v; if (l < 4) return null; const ux = (e[0] - a[0]) / l, uy = (e[1] - a[1]) / l; v = l * 0.12; for (const i of px) { const p = at(i), d = Math.abs((p[1] - a[1]) * ux - (p[0] - a[0]) * uy); if (d > v) { v = d; b = p; } } if (!b) b = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2]; const P = [a, b, e].map((p) => [p[0], p[1], 1, 0]); P.len = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(e[0] - b[0], e[1] - b[1]); return P; }
  // where a limb's path bends most (the knee, the hock, the elbow), or its middle
  function bendOf(P) { const a = P[0], e = P[P.length - 1], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, ux = (e[0] - a[0]) / l, uy = (e[1] - a[1]) / l; let s = 0, b = null, bb = -1; for (let i = 1; i < P.length - 1; i++) { s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const t = s / P.len; if (t < 0.22 || t > 0.75) continue; const v = Math.abs((P[i][1] - a[1]) * ux - (P[i][0] - a[0]) * uy) + P.len * 0.14 * (1 - Math.abs(t - 0.48) * 2); if (v > bb) { bb = v; b = P[i]; } } return b || [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2, (a[3] + e[3]) / 2]; }
  // the point `t` px along a path
  const along = (P, t) => { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (t <= l || i === P.length - 1) { const q = l ? clamp(t / l, 0, 1) : 0; return P[i].map((v, k) => P[i - 1][k] + (v - P[i - 1][k]) * q); } t -= l; } return P[0]; };
  const RIDER = /^(r_|r(leg|boot|body|arm|neck|head|horn)|man\d?$|box$|saddle|seat|cloth|strap|girth|rein|wpn|tip$|paint|trim)/, HEAD4 = /^(head|jaw|beak|ear|horn|ram|bull|frill|nose|ant-?1|tusk|trunk|face|eyes?|brow|crest|lip|disc|hood|lock|mand|lion|lear|mane\d|throat)/, GOAT = /^(gneck|goat|ghorn|gear)/, TAIL = /^(tail|train|stail|snake|shorn|sridge|tsp|fin|bulb|sting)/;
  // which part belongs to what: legs by name, wings, tail, neck, head; the rest is the trunk
  function recipe4(f, R, body) {
    const has = (n) => R.names.includes(n), g = [], legs = new Map(), Q = { head: [], neck: [], tail: [], goat: [], wing: { '-1': [], 1: [] }, rest: [] }, necks = [], clay = R.names.some((n) => /^\d+\|/.test(n)); if (clay && body === 'quad' && !R.names.some((n) => /^1[0-3]\|/.test(n))) return null; const hyd = /^g\d+$/.test(R.names[1] || ''), chim = has('lion'), onNeck = (n) => { const a = pathOf(R, ['neck']), b = pathOf(R, ['body']), c = R.at(R.names.indexOf(n)); if (!a || !b || !c) return true; const d = (P) => Math.min(...P.slice(1).map((p, i) => segD(c[0], c[1], P[i], p) - p[2])); return d(a) < d(b); };
    for (const n of R.names) { if (!n) continue; let m; if (hyd) { const v = +n.slice(1); if (v > 2 && v < 7) legs.set(n, [n]); else if (v >= 10) { const k = (v - 10) / 3 | 0; necks[k] = (necks[k] || []).concat(n).sort(); } else Q.rest.push(n); continue; }
      if (clay) { const v = +n.split('|')[0]; if (body === 'spider' ? v >= 20 && v < 28 : v >= 10 && v < 14) { const k = 'c' + v; if (!legs.has(k)) legs.set(k, []); legs.get(k).push(n); } else if (body === 'spider' && v === 1) Q.tail.push(n); else if (body === 'quad' && v === 2) Q.head.push(n); else Q.rest.push(n); continue; }
      if (RIDER.test(n) && !(n === 'tip' && has('ridge'))) Q.rest.push(n); else if ((m = /^([hf])(-1|1)$/.exec(n)) || (m = /^(?:cl)?(leg)(\d?-?\d+|[FN])$/.exec(n)) || (m = /^(arm|claw|thumb)(-1|1|[FN])$/.exec(n))) { const k = (/^(claw|thumb)$/.test(m[1]) ? 'arm' : m[1]) + m[2]; if (!legs.has(k)) legs.set(k, []); legs.get(k).push(n); } else if ((m = /^wing(-1|1)/.exec(n))) Q.wing[m[1]].push(n); else if (GOAT.test(n) && chim) Q.goat.push(n); else if (TAIL.test(n)) Q.tail.push(n); else if (/^(neck|hackle)/.test(n) || (n === 'mane' && has('neck') && onNeck(n))) Q.neck.push(n); else if (HEAD4.test(n)) Q.head.push(n); else Q.rest.push(n); }
    if (!Q.rest.length || !legs.size) return null; const put = (id, n, o) => { if (n.length) g.push(Object.assign({ id, n, ask: listed(n) }, o)); };
    const trunk = Q.rest.find((n) => /^(body|torso|thorax|g1)$/.test(n)) || (clay && Q.rest.find((n) => (body === 'spider' ? /^2\|/ : /^1\|/).test(n) && R.forms.get(n))) || Q.rest[0], tc = ((trunk === 'thorax' || clay) && ptsOf(R, trunk)[0]) || R.at(R.names.indexOf(trunk)) || [f.ax, f.ay - 10]; g.tc = tc; g.trunk = trunk;
    for (const [k, n] of legs) { let P = pathOf(R, n, tc); if (body === 'spider' && /^(leg|c)/.test(k)) { const v = flags(R, n), px = []; for (let i = 0; i < R.N; i++) if (v[R.id[i]]) px.push(i); const t = trail(px, R.W, tc); if (t) { t.forEach((p) => { p[3] = P ? P[0][3] : /-1$/.test(k) ? -1 : 1; }); P = t; } else P = null; } if (!P) { Q.rest.push(...n); continue; } if (P[0][1] > P[P.length - 1][1] && body === 'quad') P.reverse(); put('leg:' + k, n, { path: P }); }
    if (!g.length) return null; const P0 = pathOf(R, ['body', 'torso', 'g1'].filter(has)); necks.forEach((n, k) => { if (n && pathOf(R, n)) put('neck' + k, n, { neck: 1 }); }); if (Q.tail.length && (!pathOf(R, Q.tail) || !Q.tail.some((n) => /^(s?tail|train)/.test(n)))) { Q.rest.push(...Q.tail); Q.tail = []; } if (Q.neck.length && !pathOf(R, Q.neck)) { Q.rest.push(...Q.neck); Q.neck = []; } if (body === 'spider') { Q.rest.push(...Q.head); Q.head = []; } /* (a spider's or scorpion's head is one with its thorax) */
    for (const s of ['-1', '1']) put('wing' + s, Q.wing[s]); put('tail', Q.tail); put('goat', Q.goat); put('neck', Q.neck); put('head', Q.head); const all = g.flatMap((q) => q.n); g.push({ id: 'rest', n: R.names.filter((n) => n && !all.includes(n)), ask: '!' + listed(all) }); g.spine = P0; return g; }
  // a beast: its trunk; neck, head and tail that swing from it (a dragon's neck and tail, one with its trunk, are cut from it as links); legs with knees; wings on its back
  function whole4(f, body) {
    const g = recipe(f, body); if (!g) return null; const R = f._rd || read(f), PL = plates(f, R, g), ax = f.ax, ay = f.ay, W = R.W, bb = G.bboxOf(f.c), limbs = [], pieces = [], jl = [], by = {}, force = []; for (const q of g) by[q.id] = q; const B = PL.rest; if (!B || !B.n) return null;
    const add = (names, P, C, roles, base, trunk) => { const L = { P, at: C.at, first: pieces.length, n: roles.length, has: flags(R, names), trunk }; limbs.push(L); roles.forEach((role, k) => pieces.push({ role, base, own: C.own[k], more: C.more[k], fill: null })); return L.first; }, one = (P) => { const c = { own: [[]], more: [[]], at: new Int8Array(R.N).fill(-1) }; for (let i = 0; i < R.N; i++) if (P.s[i]) { c.own[0].push(i); c.at[i] = 0; } return c; };
    const J2 = (a, b, p, lo, hi, role, o) => { jl.push(Object.assign({ a, b, px: p[0] - ax, pz: ay - p[1], lo, hi, fr: 0, role }, o)); }, legs = g.filter((q) => q.path), hx = legs.map((q) => q.path[0][0]), x0 = Math.min(...hx), x1 = Math.max(...hx), mid = (x0 + x1) / 2, big = Math.max(bb.w, bb.h);
    // the trunk, and the links before and behind it that are of one piece with it
    let T = 0, NK = -1, end = null; const S = g.spine && g.spine.slice(), rm = S ? Math.max(...S.map((p) => p[2])) : 0; if (S) { S.len = g.spine.len; const hc = PL.head && by.head ? R.at(R.names.indexOf(by.head.n[0])) : null; if (S[0][0] > S[S.length - 1][0] === !(hc && hc[0] < g.tc[0])) S.reverse(); }
    const links = (l, r) => clamp(Math.round(l / Math.max(8, r * 3.4)), 1, 3);
    if (S && body === 'quad') { const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1])); const tot = L[L.length - 1]; let a = 0, b = S.length - 1; const back = legs.length > 2 || x1 - x0 > big * 0.15 ? x0 : mid, fore = legs.length > 2 || x1 - x0 > big * 0.15 ? x1 : mid;
      while (a < S.length - 1 && (S[a][0] < back - S[a][2] * 0.6 && S[a][2] < rm * 0.86)) a++; while (b > a && (S[b][0] > fore + S[b][2] * 0.4 && S[b][2] < rm * 0.8)) b--; let tl = by.tail ? 0 : L[a], nl = by.neck ? 0 : tot - L[b]; if (tl < Math.max(6, rm * 1.1)) tl = 0; if (nl < Math.max(4, rm * 0.8)) nl = 0;
      const nt = tl ? links(tl, rm * 0.6) : 0, nn = nl ? Math.min(2, links(nl, rm * 0.7)) : 0, pts = []; for (let k = 0; k <= nt; k++) if (k < nt || nt) pts.push(along(S, tl * k / Math.max(1, nt))); if (!nt) pts.push(S[0]); for (let k = nn; k >= 0; k--) if (k < nn || nn || k === 0) pts.push(along(S, tot - nl * k / Math.max(1, nn))); if (!nn) { pts.pop(); pts.push(S[S.length - 1]); }
      const rid = R.names.map((n) => RIDER.test(n) && n !== 'tip'), C = cut(R, B, pts, pts.map((p) => Math.max(1, p[2])), (v) => (rid[v] ? nt : -1)); T = add(by.rest.n, B, C, Array(nt + 1 + nn).fill('band'), 3, nt) + nt; end = pts[pts.length - 1];
      for (let k = nt; k > 0; k--) J2(T - (nt - k), T - (nt - k) - 1, C.mid[k], k === nt ? -0.9 : -0.6, k === nt ? 0.9 : 0.6, 'band', { tail: 1 }); for (let k = 1; k <= nn; k++) J2(T + k - 1, T + k, C.mid[nt + k], k === 1 ? -1.15 : -0.8, k === 1 ? 0.3 : 0.25, 'band', { nk: 1 }); NK = T + nn; }
    else { T = add(by.rest.n, B, one(B), ['band'], 3); NK = T; }
    const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (by.neck && PL.neck.n) { const P = pathOf(R, by.neck.n, end || g.tc), k = add(by.neck.n, PL.neck, one(PL.neck), ['band'], 3.5); J2(NK, k, P[0], -1.1, 0.3, 'band', { nk: 1 }); NK = k; end = P[P.length - 1]; }
    if (by.head && PL.head.n) { let p = end; if (!p) { let bd = 1e9; for (const n of by.head.n) for (const q of ptsOf(R, n)) { const d = near(q, g.tc); if (d < bd) { bd = d; p = q; } } } if (!p) p = g.tc; const k = add(by.head.n, PL.head, one(PL.head), ['band'], 4); const own = NK !== T; J2(NK, k, p, body === 'spider' ? -0.25 : own ? -0.45 : -1.1, body === 'spider' ? 0.25 : own ? 0.9 : 0.35, 'band', { nk: body === 'spider' || own ? 0 : 1 }); /* (at the end of a neck that has gone down it lies along the ground: it isn't tucked under the chest) */ pieces[k].head = 1; }
    for (const q of g) if (q.neck && PL[q.id].n) { const P = pathOf(R, [q.n[0]], g.tc), h = flags(R, q.n.slice(1)), C = cut(R, PL[q.id], [P[0], along(P, P.len * 0.5), P[P.length - 1]], [P[0][2], P[P.length >> 1][2], 1], (v) => (h[v] ? 1 : -1)), k = add(q.n, PL[q.id], C, ['band', 'band'], P[0][3] < 0 ? 0.5 : 3.6, 0); J2(T, k, P[0], -1.2, 0.4, 'band', { nk: 1 }); J2(k, k + 1, C.mid[1], -0.9, 0.6, 'band', { nk: 1 }); } // (many necks, each with its head)
    if (by.goat && PL.goat.n) { const P = pathOf(R, by.goat.n, g.tc), k = add(by.goat.n, PL.goat, one(PL.goat), ['band'], 3.2); J2(T, k, P[0], -0.9, 0.9, 'band'); }
    if (by.tail && PL.tail.n) { const n0 = by.tail.n.filter((n) => /^s?tail/.test(n)), P = pathOf(R, n0.length ? n0 : by.tail.n, S ? S[0] : g.tc), r = P[0][2], n = links(P.len, r * 0.8), pts = []; for (let k = 0; k <= n; k++) pts.push(along(P, P.len * k / n)); const C = cut(R, PL.tail, pts, pts.map((p) => Math.max(1, p[2]))), k0 = add(by.tail.n, PL.tail, C, Array(n).fill('band'), 1, 0); J2(T, k0, P[0], -1.0, 1.0, 'band', { tail: 1 }); for (let k = 1; k < n; k++) J2(k0 + k - 1, k0 + k, C.mid[k], -0.7, 0.7, 'band', { tail: 1 }); }
    const sp = body === 'spider', long = big > (sp ? 34 : 0);
    for (const q of legs) { const P = PL[q.id]; let p = q.path; if (!P || !P.n) continue; if (sp && /^leg:(leg|c)/.test(q.id)) { const px = []; for (let i = 0; i < R.N; i++) if (P.s[i] === 2) px.push(i); const t = trail(px, W, g.tc); if (t) { t.forEach((v) => { v[3] = p[0][3]; }); p = t; } } const front = p[0][0] > mid || /^leg:(f|arm)/.test(q.id), far = P.z ? (p[0][3] < 0 ? 0 : 2) : 1, tt = 1.3 - 0.75 * clamp((p[0][0] - bb.x0) / Math.max(1, bb.w), 0, 1), kn = bendOf(p), C = long ? cut(R, P, [p[0], kn, p[p.length - 1]], [p[0][2], Math.max(1, kn[2]), 1]) : one(P), k = add(q.n, P, C, long ? ['thigh', 'shin'] : ['thigh'], front ? far + 0.1 : far); if (long) pieces[k].fill = mend(R, P, C.own[0], p[0], C.mid[1], Math.max(1, Math.min(p[0][2], kn[2])));
      J2(T, k, p[0], sp ? -1.2 : -1.0, sp ? 1.2 : 1.0, 'hip', { tt, front }); if (long) { const el = C.mid[1], a1 = Math.atan2(p[0][1] - el[1], el[0] - p[0][0]), a2 = Math.atan2(el[1] - p[p.length - 1][1], p[p.length - 1][0] - el[0]), o = wrap(a2 - a1); /* (which way it bends already: it folds on that way, and straightens no further than straight) */ const s = Math.abs(o) > 0.12 ? Math.sign(o) : front ? -1 : 1, lo = sp ? -1 : s > 0 ? -Math.abs(o) - 0.05 : -1.7, hi = sp ? 1 : s > 0 ? 1.7 : Math.abs(o) + 0.05; J2(k, k + 1, el, lo, hi, 'knee', { tt, front }); } }
    for (const s of ['-1', '1']) { const q = by['wing' + s], P = PL['wing' + s]; if (!q || !P.n) continue; const w = pathOf(R, q.n, g.tc); let p = w ? w[0] : null; if (!p) { let bd = 1e9; const tr = S ? along(S, S.len * 0.62) : g.tc; for (const m of R.forms.get(q.n[0]) || []) if (m.kind === 'w') for (let i = 0; i < m.q.q.length; i += 3) { const x = m.q.q[i] / 16 + ax, y = m.q.q[i + 1] / 16 + ay, d = Math.hypot(x - tr[0], y - tr[1]); if (d < bd) { bd = d; p = [x, y]; } } } if (!p) p = g.tc; const k = add(q.n, P, one(P), ['wing'], s === '1' ? 3.8 : -0.4); J2(T, k, p, -1.5, 1.5, 'wing', { tt: 0.6 }); force.push(s === '1' ? [k, T] : [T, k]); }
    const rig = assemble(f, R, limbs, pieces, jl, { size: Math.max(ay - bb.y0, bb.w * 0.6), horiz: true, broken: false, skel: 'bands', mime: PL.mimed > 0, trunk: T, force }); return rig;
  }
  // a worm: links along its length
  function wholeWorm(f) { const R = read(f); if (!R) return null; const S = pathOf(R, R.names.filter((n) => /^(worm|body|torso)$/.test(n))); if (!S || S.len < 20) return null; if (S[0][0] > S[S.length - 1][0]) S.reverse(); const P = mime(R, () => 1), rm = Math.max(...S.map((p) => p[2])), n = clamp(Math.round(S.len / (rm * 2)), 4, 7), pts = []; for (let k = 0; k <= n; k++) pts.push(along(S, S.len * k / n)); const C = cut(R, P, pts, pts.map((p) => Math.max(1, p[2]))), T = n >> 1, jl = [];
    for (let k = 1; k < n; k++) jl.push({ a: k - 1, b: k, px: C.mid[k][0] - f.ax, pz: f.ay - C.mid[k][1], lo: -0.55, hi: 0.55, fr: 0, role: 'band' }); const bb = G.bboxOf(f.c); return assemble(f, R, [{ P, at: C.at, first: 0, n, has: flags(R, R.names.filter(Boolean)), trunk: T }], Array.from({ length: n }, (_, k) => ({ role: 'band', base: 1, own: C.own[k], more: C.more[k] })), jl, { size: Math.max(f.ay - bb.y0, bb.w * 0.6), horiz: true, broken: false, skel: 'bands' }); }
  function whole(f, body) { const g = body === 'quad' && recipe(f, body); return body === 'biped' || (g && g.up) ? wholeBiped(f) : body === 'quad' || body === 'spider' ? whole4(f, body) : body === 'serpent' ? wholeWorm(f) : null; }
  // ---------- made ready ahead: a death must not hold up a frame ----------
  // The rig of each kind that will fight is worked out as the battle begins (js/eight.js 'rig'), in the second painter's thread where there is one (js/easel.js), else a few ms at a time:
  // cook(key, tier, body, bare): one step of it, a picture or the cutting; undefined: call again; else { id, rig } as plain data (or null). give(r): here it is. idOf: which picture of which kind it is for
  let COOK = null; const pots = new Map(), given = new Map(); G.Mem.add(() => given.clear());
  const idOf = (f, body) => (f._src && G.Eight && G.Eight.sideId && G.Art.owns(f._src.key) ? G.Eight.sideId(f._src.pose, f._src.tier, f._src.key) + '|' + body : null);
  function cook(key, T, body, bare) {
    const k = key + '|' + T + body + (bare || ''); let p = pots.get(k); try {
      if (!p) { let S = G.Art.sprite(key, T); if (bare) { if (!G.hasUnarmed(S)) return null; S = G.barePick(S, bare); } if (!S || !S.walk || S.live) return null; pots.set(k, (p = { S, i: 0, got: new Map() })); }
      if (body === 'biped' && !p.S.limp && p.i < p.S.walk.length) { void p.S.walk[p.i++].joints; return undefined; }
      if (!p.f) { p.f = pick(p.S, body, null); p.L = wants(p.f, body).filter(Boolean); if (!p.L.length && body !== 'serpent') { pots.delete(k); return null; } return undefined; }
      if (p.got.size < p.L.length) { const a = p.L[p.got.size]; p.got.set(a, G.Eight.alone(p.f, a, true)); return undefined; }
      pots.delete(k); COOK = p.got; let r = null; try { r = whole(p.f, body); } finally { COOK = null; p.f._rd = null; } if (!r) return null; r = Object.assign({}, r, { mime: false }); delete r.fc; delete r.bb; return { id: idOf(p.f, body), rig: r };
    } catch (e) { pots.delete(k); COOK = null; console.warn('[warcamp] ragdoll ahead', key, e && e.stack); return null; } }
  const warm = (f, body, img) => { const r = rigFor(f, body); if (r.px) pixFor(r, img); };
  const once = [], give = (r) => { if (r && r.id && r.rig) { given.set(r.id, r.rig); if (r.id[0] === 'x' && once.push(r.id) > 60) given.delete(once.shift()); } }; // (x: worked out for one single picture, js/deaths.js: the last few of those are kept)
  // soon(S, body, u): a body is about to fall, and how it comes apart isn't worked out yet, or the picture it falls from isn't painted: both are asked of the painter's thread. -> a function: has it come?
  // null: it is ready, or nobody but the page can do it. (User's list, 1 Jan: "fall hydra_h7 T3 quad 49 ms": a hydra dies with stumps and half-grown necks nobody can foretell. js/fx.js lets it stand meanwhile)
  const has = (f, body) => { const e = rigs.get(f.c); return !!(e && e[body + 1]) || given.has(f._gid || idOf(f, body)); };
  function soon(S, body, u) { const E = G.Easel, Q = G.Eight; if (!E || !E.on || !Q || !Q.lacks || !S || !S.walk) return null; if (S.limp && S.limp.soon) return S.limp.soon(S, u, body);
    let f = null, asked = false; const here = () => { if (!E.on) return true; if (!f) { const L = Q.lacks(S.limp ? [S.limp(S, u)] : body === 'biped' ? S.walk : [S.walk[0]]); if (L.length) { if (!asked) { asked = true; Q.want(L, true); } return false; } f = pick(S, body, u) || S.walk[0]; asked = false; if (S.limp && f._src === S.walk[0]._src) return true; /* (it goes by another picture's name, the Mindspinner's: the thread would cut that one) */ }
      if (has(f, body)) return true; if (asked) return false; asked = true; const s = f._src, id = f._gid || idOf(f, body); return !(id && s && E.rise(id, s.key, s.tier, 'e', Q.sideP(s.pose, s.tier, s.key), true, { body })); }; // (true as well if it can't be asked: then it is done here, as ever)
    return here() ? null : here; }
  function rigFor(f, body, noLegs) {
    let e = rigs.get(f.c); if (!e) rigs.set(f.c, (e = {}));
    const key = body + (noLegs ? 0 : 1); if (e[key] && !(e[key].mime && given.size)) return e[key];
    let rig = null; if (given.size && !noLegs) { const g = given.get(f._gid || idOf(f, body)); if (g && g.W === f.c.width && g.own.length === f.c.width * f.c.height && g.ax === f.ax) { g.fc = f.c; g.bb = G.bboxOf(f.c); if (f._gid && f._gid[0] === 'x') given.delete(f._gid); /* (of this one picture only: js/deaths.js) */ return (e[key] = g); } } if (e[key]) return e[key];
    const mk0 = performance.now(), done = (r) => { if (G.Slow) G.Slow.made(() => 'fall ' + ((f._src && f._src.key + ' T' + f._src.tier) || '?') + ' ' + body, mk0); return r; }; if (body === 'wurm') { rig = buildWurm(f); if (!rig) body = 'serpent'; }
    if (!rig) try { rig = whole(f, body); f._rd = null; } catch (e) { console.warn('[warcamp] ragdoll', f._src && f._src.key, e && e.stack); rig = null; }
    if (!rig && body === 'biped') { const old = plan(f, 'biped', false), J = validJ(f, f.joints) || guessJ(f, old); if (J) rig = buildBiped(f, J, old); }
    if (!rig) rig = fromBands(f, plan(f, body, noLegs), body);
    return done(e[key] = rig);
  }
  function rigX(f, body) { // blown apart: the body comes apart at its joints, and every part (head, upper arm, forearm with
    // whatever the hand holds, thigh, shin, torso; a beast's neck, body bands, thighs and shins) flies, tumbles and lands on its own
    let e = rigs.get(f.c); if (!e) rigs.set(f.c, (e = {}));
    const key = 'X' + body; if (e[key]) return e[key];
    const J = KIND[body] ? rigFor(f, body, false) : null;
    if (J && !J.broken && J.order.length >= 3)
      return (e[key] = Object.assign({}, J, { joints: [], tree: [], fillAt: J.parts.map(() => []), _lim: [], broken: true, split: true, skel: J.skel + '-x' }));
    const B = planX(f, body), n = B.rects.length, roles = [], layers = [];
    for (let k = 0; k < n; k++) { roles.push('piece'); layers.push(1); }
    return (e[key] = finishRig(f, new Int16Array(B.own), roles, layers, [], null, { size: B.size, horiz: B.horiz, broken: true, split: true, skel: 'pieces' }));
  }
  // the frame a body dies from: for upright bodies the walk frame with the legs furthest apart (each leg then shows whole)
  function pick(S, body, u) { // (u: whose body it is, for those that look different one by one: a hydra's stumps)
    if (!S || !S.walk) return null; if (S.limp) return S.limp(S, u); if (body !== 'biped') return S.walk[0]; // (limp: the hydra's necks go slack)
    let r = picks.get(S); if (r) return r;
    let best = S.walk[0], bs = -1;
    for (const f of S.walk) {
      let s = 0; const J = f.joints;
      if (J && J.ftF && J.ftB) s = Math.abs(J.ftF[0] - J.ftB[0]);
      else { const bb = G.bboxOf(f.c), D = bb.D, W = f.c.width; for (let y = bb.y1 - 1; y >= bb.y1 - Math.max(2, (bb.y1 - bb.y0) * 0.22); y--) { let a = -1, b = -1, op = 0;
        for (let x = bb.x0; x <= bb.x1; x++) if (D[(y * W + x) * 4 + 3] > 40) { if (a < 0) a = x; b = x; op++; } if (a >= 0) s = Math.max(s, (b - a + 1) - op); } }
      if (s > bs + 0.5) { bs = s; best = f; }
    }
    picks.set(S, best); return best;
  }

  // the pixels of each part, as whichever picture is being drawn has them (wounded frame ...): one small sheet a part, kept per picture. A part with pixels of its own (rig.px)
  // takes over the marks that lie on what is seen of it (cuts, holes, the blood that dulls the whole of it), the rest of it keeps its own colours
  const partCache = new WeakMap(), DULL = [[60, 0, 0, 0.14], [10, 30, 0, 0.14], [0, 0, 0, 0.16]]; // (js/fx.js woundOf: what a badly hurt body is dulled with)
  const mixT = (c, t) => { const [r, g, b, a] = t; return ((c & 0xff000000) | Math.round((c >>> 16 & 255) * (1 - a) + b * a) << 16 | Math.round((c >>> 8 & 255) * (1 - a) + g * a) << 8 | Math.round((c & 255) * (1 - a) + r * a)) >>> 0; };
  const unlike = (a, b, e) => Math.abs((a & 255) - (b & 255)) > e || Math.abs((a >>> 8 & 255) - (b >>> 8 & 255)) > e || Math.abs((a >>> 16 & 255) - (b >>> 16 & 255)) > e;
  function pixFor(rig, img) {
    let m = partCache.get(img); if (!m) partCache.set(img, (m = new Map())); let arr = m.get(rig); if (arr) return arr;
    const W = img.width, Hh = img.height, ok = W === rig.W, D = ok ? img._num || new Uint32Array(img.getContext('2d').getImageData(0, 0, W, Hh).data.buffer) : null; // (_num: js/fx.js layNum)
   
    let dull = null, F = null; if (rig.px && ok && img !== rig.fc) { const bb = G.bboxOf(rig.fc); F = new Uint32Array(bb.D.buffer, bb.D.byteOffset, W * Hh); let best = 0; const at = []; for (let i = 0; i < F.length && at.length < 240; i += 7) if (F[i] >>> 24 > 200) at.push(i); for (const t of [null, ...DULL]) { let n = 0; for (const i of at) if (D[i] >>> 24 && !unlike(D[i], t ? mixT(F[i], t) : F[i], 2)) n++; if (n > best) { best = n; dull = t; } } }
    arr = rig.parts.map((p, id) => {
      if (!p.sw) return null; const d = new Uint32Array(p.sw * p.sh); if (!ok) return d;
      if (rig.px) { const { i: I, c: K } = rig.px[id]; for (let q = 0; q < I.length; q++) { const i = I[q], x = i % W - p.sx, y = ((i / W) | 0) - p.sy; let c = dull ? mixT(K[q], dull) : K[q]; if (F && rig.own[i] === id && F[i] >>> 24 > 200) { if (!(D[i] >>> 24)) c = 0; else if (unlike(D[i], dull ? mixT(F[i], dull) : F[i], 8)) c = D[i]; } d[y * p.sw + x] = c; } return d; }
      for (let y = 0; y < p.sh; y++) for (let x = 0; x < p.sw; x++) { const i = (p.sy + y) * W + p.sx + x; if (rig.own[i] === id) d[y * p.sw + x] = D[i]; }
      const L = rig.ext && rig.ext[id]; if (L) for (let q = 0; q < L.length; q += 2) { const dx = L[q] % W - p.sx, dy = ((L[q] / W) | 0) - p.sy; if (dx >= 0 && dy >= 0 && dx < p.sw && dy < p.sh) d[dy * p.sw + dx] = D[L[q + 1]]; }
      return d; });
    m.set(rig, arr); return arr;
  }

  // =====================================================================================================================
  // PHYSICS: every part a rigid body (position-based: velocities are what the positions did last step)
  // =====================================================================================================================
  // o: { f, src (canvas drawn: wounded frame), body, mat, x, y, face, alt, kd (+1 thrown forward / -1 backward, in the
  //      body's own facing), over (overkill 0..1), heavy, ranged, mvx, wl, wr (field edges), walls, big, noLegs, explode }
  function make(o) {
    if (!KIND[o.body] || !o.f || !o.f.c) return null;
    const rig = o.explode ? rigX(o.f, o.body) : rigFor(o.f, o.body, o.noLegs), PT = rig.parts, n = PT.length;
    if (!rig.order.length) return null;
    const X = new Float64Array(n), Z = new Float64Array(n), A = new Float64Array(n), PX = new Float64Array(n), PZ = new Float64Array(n), PA = new Float64Array(n), im = new Float64Array(n), iI = new Float64Array(n);
    const m = clamp(rig.size / 20, 0.7, 4.5), sq = Math.sqrt(m), air = o.alt > 6, face = o.face || 1;
    let V = (o.heavy ? 95 : 32) * (1 + 1.6 * (o.over || 0)), U = (o.heavy ? 85 : 18) * (1 + 2 * (o.over || 0));
    if (o.ranged) { V *= 0.55; U *= 0.35; }
    if (air) U = 8;
    V /= sq; U /= sq;
    if (!rig.horiz && !o.explode && rig.size > 80) V = Math.max(V, 0.5 * (rig.top || rig.size)); // (a huge upright body (a final boss) still has to topple in a second or two, not stand dead for three)
    const mom = clamp((o.mvx || 0) * face, -60, 60) * 0.55, zTop = rig.top || 1;
    let cx = 0, cz = 0, M = 0, xMax = -1e9, xMin = 1e9;
    PT.forEach((p) => { if (!p.n) return; cx += p.cx * p.m; cz += p.cz * p.m; M += p.m; xMax = Math.max(xMax, p.cx); xMin = Math.min(xMin, p.cx); }); cx /= M || 1; cz /= M || 1;
    const rnd = () => Math.random() - 0.5, sgn = Math.random() < 0.5 ? -1 : 1;
    const spin = o.body === 'spider' ? -o.kd * 8.5 / Math.pow(Math.max(1, m), 1.3) : air ? sgn * (1.8 + Math.random() * 1.6) / Math.sqrt(sq) * (rig.size > 60 ? Math.max(0.12, 1 - (rig.size - 60) / 50) : 1) : 0; // (one as tall as a house that hung a little over the ground comes down and topples; it doesn't turn a somersault: Vexhara)
    // upright bodies die one of three ways: thrown back by the blow, lurching forward onto the face, or crumpling at the knees
    let kd = o.kd, style = 'back';
    if (!rig.horiz && !rig.broken && !air && !o.heavy) { const q = Math.random(); if (q < 0.28) { style = 'crumple'; V *= 0.15; U = 0; } else if (q < 0.5) { style = 'fwd'; kd = -kd; V *= 0.75; } }
    const lift = rig.anchor ? 0 : air ? o.alt : Math.max(0, -(rig.bot || 0)); // never start below the ground (it would pop up); a body held in its burrow stays where it is
    for (let k = 0; k < n; k++) {
      const p = PT[k]; X[k] = p.cx; Z[k] = p.cz + lift; im[k] = p.n ? 1 / p.pm : 0; iI[k] = p.n ? 1 / p.pI : 0;
      let vx = 0, vz = 0, va = 0;
      if (o.explode) { // blown apart: every piece flies out from the middle of the body, spinning, then bounces and lands
        const pw = o.explode; let dx = p.cx - cx, dz = p.cz - cz + 2; const L0 = Math.hypot(dx, dz) || 1; dx /= L0; dz /= L0;
        const pm = clamp(Math.sqrt(p.m) / 8, 0.6, 5), sp = (34 + 26 * pw) * (0.7 + Math.random() * 0.6) / Math.sqrt(pm);
        vx = dx * sp + o.kd * 12 * pw + mom * 0.5; vz = Math.max(0, dz) * sp * 0.5 + (65 + 28 * pw) * (0.6 + Math.random() * 0.6) / Math.sqrt(pm);
        va = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * (4 + 3 * pw)) / Math.sqrt(pm);
      } else {
        const w = rig.horiz ? 1 : Math.pow(clamp(p.cz / zTop, 0, 1), 0.9);
        vx = kd * V * (rig.horiz ? 0.8 : w) + mom; vz = U * (rig.horiz ? 1 : 0.35 + 0.65 * w);
        if (!rig.horiz) va = -kd * V * 0.9 / zTop; // the blow topples the whole body
        if (style === 'crumple') { if (p.role === 'thigh' || p.role === 'shin' || p.role === 'legs') vx += 26 * sgn / sq; if (p.role === 'torso' || p.role === 'head' || p.role === 'uarm' || p.role === 'farm') vx -= 22 * sgn / sq; }
        if (style === 'fwd' && (p.role === 'torso' || p.role === 'thigh')) vx += kd * 7 / sq;
        if (o.body === 'spider') vz += 70 / Math.sqrt(Math.max(1, m));
        if (o.body === 'quad' && !air && xMax > cx && (p.role === 'band')) { const fq = clamp((p.cx - cx) / (xMax - cx), 0, 1); vz += fq * (o.big ? 58 : 26) / Math.sqrt(sq); } // a last rear-up of the head and shoulders before the crash
        if (o.body === 'serpent') { vz += Math.sin(k * 1.3 + 2.1) * 55; vx += Math.cos(k * 1.3 + 2.1) * 14; } // death throes
        vx += -spin * (p.cz - cz); vz += spin * (p.cx - cx); va += spin;
        if (!rig.horiz && p.role === 'head') vx += rnd() * 6; // break the symmetry so even an unpushed body folds somewhere
        if (rig.broken && !rig.split) { const sc = o.body === 'construct' ? 0.4 : 1; vx += rnd() * 50 * sc; vz += Math.random() * 35 * sc; va += rnd() * 6 * sc; } // pieces scatter and spin on their own
      }
      if (o.fl) { // killed by the hand that throws it: the body goes on the way it was flung, turning over, from just as it was turned in the hand (js/battle.js grabThrow)
        const r = -o.fl.dir * face * (o.fl.a0 || 0), c = Math.cos(r), s = Math.sin(r), dx = X[k] - cx, dz = Z[k] - lift - cz, w = -o.fl.dir * face * 9 / sq; X[k] = cx + dx * c - dz * s; Z[k] = lift + Math.max(cz, 4) + dx * s + dz * c; A[k] = r; vx = o.flv[0] * face - w * (dx * s + dz * c); vz = o.flv[1] + w * (dx * c - dz * s); va = w; }
      PX[k] = X[k] - vx * H; PZ[k] = Z[k] - vz * H; PA[k] = A[k] - va * H;
    }
    const toneT = air ? 0.05 : o.body === 'spider' ? 0.1 : rig.horiz ? 0.28 + 0.07 * (m - 0.7) : 0.16 + 0.05 * (m - 0.7), x0 = o.x;
    const SL = { knee: -160, hip: 90, neck: -40 }, crum = style === 'crumple' ? 2 : 1; // (angular push, rad/s², in each joint's folding direction)
    const J = rig.joints.map((j) => Object.assign({}, j, { tt: j.tt * toneT * (style === 'crumple' && (j.role === 'knee' || j.role === 'hip') ? 0.05 : 1),
      sl: rig.broken ? 0 : j.nk ? -55 : rig.horiz ? (o.body === 'quad' && j.front != null ? (j.role === 'hip' ? (j.front ? 70 : -70) : j.role === 'knee' ? (j.front ? -90 : 90) : 0) : 0) // a four-legged body: the legs splay and buckle under it
        : (SL[j.role] || 0) * crum }));
    let lo = face > 0 ? o.wl - x0 : x0 - o.wr, hi = face > 0 ? o.wr - x0 : x0 - o.wl;
    // solid things in this body's plane (a palisade, a castle wall), in local space: { a..b along x, up to height h }
    // (sd: which way, in the world, the field lies; anything landing on top is shed back that way)
    const walls = (o.walls || []).filter((w) => w.h >= rig.size * 0.15) // (a wall under a sixth of a huge body's height (a final boss at a palisade): it falls across it)
      .map((w) => (face > 0 ? { a: w.x0 - x0, b: w.x1 - x0, h: w.h, sd: (w.side || 0) * face } : { a: x0 - w.x1, b: x0 - w.x0, h: w.h, sd: (w.side || 0) * face }));
    // a body that dies with a limb reaching into a wall (a big unit swinging over a palisade) starts clear of it
    // (always back onto the field, whichever side most of it is seen on. User, 26 Dec: "watched the final dragon boss fly across the arena and glitch into the castle after her phase 2 death": with half of her long body in front of the castle she was put
    // behind it, thrown back at the field's edge, and drawn in again. One so huge that its tail or a wing lay across the wall while it lived isn't moved at all: for that body the wall, and the field's edge, begin where it ends)
    if (!rig.anchor) for (const w of walls) { let pen = 0; const left = w.sd ? w.sd < 0 : cx < (w.a + w.b) / 2;
      for (let k = 0; k < n; k++) { const p = PT[k]; if (!p.n) continue; for (let i = 0; i < p.hull.length; i += 2) { const hx = X[k] + p.hull[i], hz = Z[k] + p.hull[i + 1];
        if (hz >= w.h || (left ? hx <= w.a : hx >= w.b)) continue; pen = Math.max(pen, left ? hx - w.a : w.b - hx); } } // (into the wall, or right through it)
      if (pen > Math.max(12, rig.size * 0.14)) { const sh = (left ? 1 : -1) * (pen + 0.5); w.a += sh; w.b += sh; } else if (pen > 0) { const sh = (left ? -1 : 1) * (pen + 0.5); for (let k = 0; k < n; k++) { X[k] += sh; PX[k] += sh; } } }
    if (!rig.anchor) for (let k = 0; k < n; k++) { const p = PT[k]; if (p.n) for (let i = 0; i < p.hull.length; i += 2) { const hx = X[k] + p.hull[i]; if (hx < lo) lo = hx; else if (hx > hi) hi = hx; } }
    let Mt = 0; for (const p of PT) if (p.n) Mt += p.pm;
    if (rig.anchor) { const k = 0; PX[k] = X[k]; PZ[k] = Z[k]; PA[k] = 0; im[k] = 0; iI[k] = 0; }
    return { fixed: rig.anchor ? 0 : -1, rig, P: rig, n, X, Z, A, wt: Mt * GRAV * rig.size, PX, PZ, PA, im, iI, J, face, x0, y: o.y, src: o.src, f: o.f, mat: o.mat, big: !!o.big, m, toneT, kd0: kd, sunk: rig.whole && !rig.broken ? PT.map((p) => (rig.horiz ? (o.body === 'quad' && /^(thigh|shin|wing)$/.test(p.role) ? -rig.size * (p.role === 'wing' ? 0.05 : 0.1) : 0) : /^(uarm|farm|prop)$/.test(p.role) ? -rig.size * 0.1 : /^(thigh|shin)$/.test(p.role) ? -rig.size * 0.05 : 0)) : null, legs: rig.horiz ? null : PT.map((p) => (/^(thigh|shin)$/.test(p.role) ? 1 : 0)), /* (limbs slide out from under a dead body, and lie a little nearer to you than its trunk: they never hold it up) */ slow: !o.explode && rig.size > 100 ? 1.7 * H : 0, /* (a house-high body keels over like a tree: no part of it whips round) */ age: 0, still: 0, acc: 0, lo, hi, walls, hits: 0, hitCD: new Float64Array(n), vz0: new Float64Array(n), wallT: -9, touch: new Uint8Array(n), air: lift,
      upT: rig.horiz || rig.broken || o.explode ? -1 : PT.findIndex((p) => p.role === 'torso'), upZ: 0 };
  }

  // a positional push of part k at world offset (rx, rz) from its centre, along (nx, nz), by d: moves and turns it
  function push(R, k, rx, rz, nx, nz, d) { const cr = rx * nz - rz * nx, w = R.im[k] + R.iI[k] * cr * cr; if (w <= 0) return; const P = d / w; R.X[k] += nx * P * R.im[k]; R.Z[k] += nz * P * R.im[k]; R.A[k] += R.iI[k] * cr * P; }
  // the same push, as a correction only (moved in last step's positions too): it adds no speed
  function pushFree(R, k, rx, rz, nx, nz, d) { const x = R.X[k], z = R.Z[k], a = R.A[k]; push(R, k, rx, rz, nx, nz, d); R.PX[k] += R.X[k] - x; R.PZ[k] += R.Z[k] - z; R.PA[k] += R.A[k] - a; }
  // the two parts' pivot points must coincide
  function pin(R, j) {
    const { X, Z, A, im, iI } = R, a = j.a, b = j.b, ca = Math.cos(A[a]), sa = Math.sin(A[a]), cb = Math.cos(A[b]), sb = Math.sin(A[b]);
    const rax = j.rax * ca - j.raz * sa, raz = j.rax * sa + j.raz * ca, rbx = j.rbx * cb - j.rbz * sb, rbz = j.rbx * sb + j.rbz * cb;
    const dx = X[b] + rbx - X[a] - rax, dz = Z[b] + rbz - Z[a] - raz, C = Math.hypot(dx, dz); if (C < 1e-7) return;
    const nx = dx / C, nz = dz / C, cA = rax * nz - raz * nx, cB = rbx * nz - rbz * nx, w = im[a] + iI[a] * cA * cA + im[b] + iI[b] * cB * cB; if (w <= 0) return;
    const L = C / w; X[a] += nx * L * im[a]; Z[a] += nz * L * im[a]; A[a] += iI[a] * cA * L; X[b] -= nx * L * im[b]; Z[b] -= nz * L * im[b]; A[b] -= iI[b] * cB * L;
  }
  // turn the child by d relative to the parent, both about the joint (the lighter one turns more), without moving the
  // pair's shared centre: a joint must never push the body anywhere, or joints and the ground feed energy into each other
  function turn(R, j, d) {
    const { X, Z, A } = R, PT = R.rig.parts, a = j.a, b = j.b, cb = Math.cos(A[b]), sb = Math.sin(A[b]);
    const qx = X[b] + j.rbx * cb - j.rbz * sb, qz = Z[b] + j.rbx * sb + j.rbz * cb, mA = PT[a].pm, mB = PT[b].pm;
    const IA = PT[a].pI + mA * ((X[a] - qx) ** 2 + (Z[a] - qz) ** 2), IB = PT[b].pI + mB * ((X[b] - qx) ** 2 + (Z[b] - qz) ** 2), dB = d * IA / (IA + IB), dA = -d * IB / (IA + IB);
    const xa = X[a], za = Z[a], xb = X[b], zb = Z[b];
    let c = Math.cos(dA), s = Math.sin(dA), rx = xa - qx, rz = za - qz; X[a] = qx + rx * c - rz * s; Z[a] = qz + rx * s + rz * c; A[a] += dA;
    c = Math.cos(dB); s = Math.sin(dB); rx = xb - qx; rz = zb - qz; X[b] = qx + rx * c - rz * s; Z[b] = qz + rx * s + rz * c; A[b] += dB;
    const sx = (mA * (X[a] - xa) + mB * (X[b] - xb)) / (mA + mB), sz = (mA * (Z[a] - za) + mB * (Z[b] - zb)) / (mA + mB);
    X[a] -= sx; Z[a] -= sz; X[b] -= sx; Z[b] -= sz;
  }
  // hard limits, walked out from the heaviest part: a joint bent past its limit has the limb beyond it (and all that hangs
  // from that limb) turned back about the joint's pivot, rigidly, so every joint further out keeps its bend and its pin.
  // It's a correction only: the same move is made in last step's positions, so it adds no speed (a limb shoved past its
  // limit by the ground is put back without being flung)
  function limits(R) {
    const rig = R.rig, { X, Z, A, PX, PZ, PA } = R;
    if (!rig._lim) { const ch = rig.parts.map(() => []); for (const [u, v] of rig.tree) ch[u].push(v);
      rig._lim = rig.tree.map(([u, v]) => { const ji = rig.joints.findIndex((j) => (j.a === u && j.b === v) || (j.a === v && j.b === u)), out = [v];
        for (let q = 0; q < out.length; q++) out.push(...ch[out[q]]); return { ji, s: rig.joints[ji].b === v ? 1 : -1, parts: out }; }).filter((L) => L.ji >= 0); }
    for (const L of rig._lim) {
      const j = R.J[L.ji], rel = A[j.b] - A[j.a], tol = 0.04; let d = 0;
      if (rel < j.lo - tol) d = j.lo - tol - rel; else if (rel > j.hi + tol) d = j.hi + tol - rel; if (!d) continue;
      // a small overshoot (a limb leaning on its limit) is put back the ordinary way, both parts turning about the joint
      // by their weight and the speed into the limit taken out with it: turning the limb alone, again and again where
      // it rests on the ground, would feed the body motion and it would creep. A big one (the ground shoving a limb
      // the wrong way) is undone at once and rigidly, without changing any speed, so it can't fling anything
      const cS = clamp(d, -0.05, 0.05); d -= cS; if (!d) { turn(R, j, cS); continue; }
      const pa = L.s > 0 ? j.a : j.b, rx = L.s > 0 ? j.rax : j.rbx, rz = L.s > 0 ? j.raz : j.rbz, c = Math.cos(A[pa]), sn = Math.sin(A[pa]);
      const qx = X[pa] + rx * c - rz * sn, qz = Z[pa] + rx * sn + rz * c, th = d * L.s, co = Math.cos(th), si = Math.sin(th);
      for (const k of L.parts) { const dx = X[k] - qx, dz = Z[k] - qz, nx = qx + dx * co - dz * si, nz = qz + dx * si + dz * co;
        PX[k] += nx - X[k]; PZ[k] += nz - Z[k]; X[k] = nx; Z[k] = nz; A[k] += th; PA[k] += th; }
      turn(R, j, cS);
    }
  }
  // the ground, the field's edges and walls push every part's contact points out (first: the pass that reports hits)
  function contacts(R, first, ev) {
    const { X, Z, A, PX, PZ, PA, n } = R, PT = R.rig.parts;
    for (let k = 0; k < n; k++) {
      const p = PT[k], h = p.hull; if (!p.n || k === R.fixed) continue; const G1 = !R.sunk ? 0 : R.slip && R.slip[k] > R.age ? -R.rig.size * R.dip : R.legs && R.legs[k] ? R.sunk[k] * clamp((R.age - R.toneT - 0.35) * 2, 0, 1) : R.sunk[k], ld = R.ldip && R.limb[k] ? -R.rig.size * (R.limb[k] > 1 ? R.adip : R.ldip) : 0, G0 = Math.min(G1, ld), mu = ld && R.lgo ? 0.06 : R.rig.trunk != null && R.age - R.tipT < 0.05 ? 0.06 : G0 ? 0.28 : MU; // (G0: how far under the line of its feet it may lie: nearer to you than the trunk)
      // nothing to touch: well clear of the ground, the field's edges and any wall
      if (Z[k] - p.rad > 0.5 + G0 && X[k] - p.rad > R.lo && X[k] + p.rad < R.hi && !R.walls.some((w) => X[k] + p.rad > w.a && X[k] - p.rad < w.b && Z[k] - p.rad < w.h)) continue;
      let c = Math.cos(A[k]), s = Math.sin(A[k]), a0 = A[k];
      for (let i = 0; i < h.length; i += 2) {
        if (A[k] !== a0) { a0 = A[k]; c = Math.cos(a0); s = Math.sin(a0); }
        const rx = h[i] * c - h[i + 1] * s, rz = h[i] * s + h[i + 1] * c, qx = X[k] + rx;
        if (qx < R.lo) push(R, k, rx, rz, 1, 0, R.lo - qx); else if (qx > R.hi) push(R, k, rx, rz, -1, 0, qx - R.hi);
        for (const w of R.walls) { // a palisade or castle wall: pushed out the nearest way. Against a face it slides down; on top it slides off
          const wx = X[k] + rx, wz = Z[k] + rz; if (wz >= w.h) continue; if (wx > w.a - 1 && wx < w.b + 1) R.wallT = R.age;
          // (a long part, a giant's club, can reach right through a wall: a point past the far face is still in it, judged
          // by the side the part itself is on, unless the part only reaches over the top to it (a staff lying across a fence))
          const near = X[k] < (w.a + w.b) / 2 ? -1 : 1; if (near < 0 ? wx <= w.a : wx >= w.b) continue;
          if (near < 0 ? wx >= w.b : wx <= w.a) { const zAt = (x) => Z[k] + (wz - Z[k]) * (x - X[k]) / ((wx - X[k]) || 1e-9);
            if (Math.min(zAt(w.a), zAt(w.b)) >= w.h) continue;
            // (out the shorter way: lifted over the top when only just under it at the far corner, else back through; a
            // little each substep and without a kick, so a body straddling a fence or a staff across it never pops off)
            const back = near < 0 ? wx - w.a : w.b - wx, du = w.h - wz;
            if (du < back) pushFree(R, k, rx, rz, 0, 1, Math.min(du, 1.5)); else pushFree(R, k, rx, rz, near, 0, Math.min(back, 1.5)); continue; }
          const dl = wx - w.a, dr = w.b - wx, du = w.h - wz;
          if (first) { const cp = Math.cos(PA[k]), sp = Math.sin(PA[k]), vx0 = (wx - (PX[k] + h[i] * cp - h[i + 1] * sp)) / H, into = dl < dr ? Math.max(0, vx0) : -Math.min(0, vx0);
            if (du > Math.min(dl, dr) && into > 70 && R.hitCD[k] <= 0) { R.hitCD[k] = 0.25; ev.impact(R.x0 + R.face * wx, into, R); } }
          if (du <= dl && du <= dr) { push(R, k, rx, rz, 0, 1, du); push(R, k, rx, rz, w.sd || (wx < (w.a + w.b) / 2 ? -1 : 1), 0, 0.12); R.touch[k] = 1; }
          else push(R, k, rx, rz, dl < dr ? -1 : 1, 0, dl < dr ? dl : dr);
        }
        if (A[k] !== a0) { a0 = A[k]; c = Math.cos(a0); s = Math.sin(a0); }
        const gz = Z[k] + h[i] * s + h[i + 1] * c - G0;
        if (gz < 0) {
          const cp = Math.cos(PA[k]), sp = Math.sin(PA[k]);
          if (first) { const vz = (gz + G0 - (PZ[k] + h[i] * sp + h[i + 1] * cp)) / H; if (vz < -70 && R.hitCD[k] <= 0) { R.hitCD[k] = 0.25; ev.impact(R.x0 + R.face * (X[k] + rx), -vz, R); R.hits++; } }
          push(R, k, rx, rz, 0, 1, -gz);
          // friction: what the contact point slid this step is taken back, up to what the ground's push allows
          const c2 = Math.cos(A[k]), s2 = Math.sin(A[k]), gx = X[k] + h[i] * c2 - h[i + 1] * s2, slid = gx - (PX[k] + h[i] * cp - h[i + 1] * sp), lim = mu * -gz;
          push(R, k, rx, rz, 1, 0, clamp(-slid, -lim, lim)); R.touch[k] = 1;
        }
      }
    }
  }
  // the whole body turned as one about its middle (a push on the trunk alone is lost in a long neck and big wings)
  function roll(R, d) { const { X, Z, PX, PZ, PA, n } = R, P = R.rig.parts; let m = 0, x = 0, z = 0; for (let k = 0; k < n; k++) if (P[k].n) { m += P[k].pm; x += P[k].pm * X[k]; z += P[k].pm * Z[k]; } x /= m; z /= m;
    for (let k = 0; k < n; k++) if (P[k].n) { PX[k] += (Z[k] - z) * d; PZ[k] -= (X[k] - x) * d; PA[k] -= d; } }
  // ev: { impact(worldX, speed, R) } — dust, blood, shake and thuds are the battle's business
  function substep(R, ev) {
    const { X, Z, A, PX, PZ, PA, n } = R, PT = R.rig.parts;
    // a body that has landed and lost its tone comes to rest: past a second on the ground, motion bleeds away (a round
    // body rolled onto its back would otherwise rock like a chair for seconds); a body still in the air is never slowed
    // and past 1.7s whatever twitch is left (a light limb jostled between the ground and its joint) is bled off quickly
    // (a tall upright body topples slowly: while its torso is still well up it isn't at rest yet, so it isn't slowed; 4s at most)
    if (R.upT >= 0 && !R.upZ) { R.upZ = Z[R.upT] || 1; R.upA = A[R.upT]; }
    const up = R.upT >= 0 && R.age < 4 && Z[R.upT] > R.upZ * 0.55 && Math.abs(A[R.upT] - R.upA) < 0.9, t0 = R.upT >= 0 ? R.settleAt || 0 : 0; // (upright: the trunk still high and near vertical)
    if (R.upT >= 0 && up) R.settleAt = Math.max(0, R.age - 1.1); // (the clock to rest starts once it is down)
    const late = !up && R.age - t0 > 1.1 && R.air < 2, frz = late && R.age - t0 > 1.7, dl = frz ? 0.9 : late ? 0.986 : 0.999, da = frz ? 0.88 : late ? 0.975 : 0.997, dz = frz ? 0.97 : late ? 0.995 : 0.999;
    let z0 = 0, w0 = 0, u0 = 0, xs = 0; for (let k = 0; k < n; k++) { if (k === R.fixed || !PT[k].n) continue; const vx = (X[k] - PX[k]) * dl, vz = (Z[k] - PZ[k]) * dz; let va = (A[k] - PA[k]) * da; if (R.slow && Math.abs(va) > R.slow) va = Math.sign(va) * (R.slow + (Math.abs(va) - R.slow) * 0.6); PX[k] = X[k]; PZ[k] = Z[k]; PA[k] = A[k]; R.vz0[k] = vz; z0 += PT[k].pm * PZ[k]; w0 += PT[k].pm * vz; u0 += PT[k].pm * vx; xs += PT[k].pm * PX[k]; X[k] += vx; Z[k] += vz - GRAV * H * H; A[k] += va; }
    // joints are a little stiff with friction: the two parts' spin evens out a touch each step (their total spin kept)
    const jf = R.age > R.toneT ? 0.08 : 0.04;
    for (const j of R.J) { const a = j.a, bb = j.b, wa = A[a] - PA[a], wb = A[bb] - PA[bb], Ia = PT[a].pI, Ib = PT[bb].pI, dd = (wb - wa) * jf;
      PA[a] -= dd * Ib / (Ia + Ib); PA[bb] += dd * Ia / (Ia + Ib); }
    // as the muscles let go the body folds under its own weight: knees buckle, hips bend, the head drops (a torque in each
    // joint's folding direction, as strong as a fraction of the body's weight on a lever of its own size)
    // (the push dies away 0.6s after the tone is gone: the body has folded by then, and legs driven on for ever would paddle it along the ground)
    // (a tall upright body folds more slowly than a man-sized one: its push lasts longer, by the square root of its size)
    const slT = R.upT >= 0 ? 0.6 * Math.sqrt(Math.max(1, R.m)) : 0.6;
    for (const j of R.J) { if (!j.sl) continue; const tone = Math.max(0, 1 - R.age / j.tt), env = (1 - tone) * (j.front != null && R.rig.trunk != null && !R.touch[R.rig.trunk] && R.age < 2.4 ? 1 : clamp(1 - (R.age - j.tt) / slT, 0, 1)); if (env <= 0) continue;
      const rel = A[j.b] - A[j.a]; if ((j.sl < 0 && rel <= j.lo) || (j.sl > 0 && rel >= j.hi)) continue;
      turn(R, j, j.sl * env * H * H); }
    // nobody dies sitting up: a trunk that has come down on its seat, or is held up on its own arms, goes on over, the way it leans (legs out before it: onto its back; on its knees: onto its face)
    if (R.upT >= 0 && R.rig.up0 != null && R.age > R.toneT + 0.12 && !((R.fallT || 0) > 2.6)) { const T = R.upT, le = wrap(A[T] + R.rig.up0 - Math.PI / 2); let low = false; for (let k = 0; k < n; k++) if (R.touch[k] && /^(torso|thigh|farm|uarm|prop|head)$/.test(PT[k].role)) { low = true; break; } if (!low && Z[T] < R.upZ * 0.62) low = R.touch.some((v) => v);
      if (low && R.fallD > 0) for (const j of R.J) if (j.role === 'shoulder') { const q = A[j.b] - A[j.a] - 0.9 - j.lo; /* (from hanging straight down along the body) */ if (q < -0.15) { turn(R, j, Math.min(1, 0.3 - q) * 60 * H * H); const S = R.slip || (R.slip = new Float64Array(n)); R.dip = Math.abs(le) > 1.05 ? Math.max(0.13, (R.dip || 0.4) - 0.6 * H) : 0.4; S[j.b] = R.age + 0.06; for (const e of R.J) if (e.a === j.b) S[e.b] = S[j.b]; } } // (its arms slide round beside it: they don't stand behind it like props)
      if (low && (Math.abs(le) > 2 || Math.abs(le) < 1.3)) R.fallT = (R.fallT || 0) + H; if (low && Math.abs(le) > 2) { const d = -Math.sign(le); if ((A[T] - PA[T]) / H * d < 2.6 / Math.sqrt(R.m)) PA[T] -= d * (13 / Math.sqrt(R.m)) * H * H; R.tipT = R.age; } // (nor on its head)
      else if (low && Math.abs(le) < 1.3) { if (!R.fallD) { let h = 0, c = 0; for (const j of R.J) if (j.role === 'hip') { h += A[j.b] - A[j.a] - 0.55 - j.lo; c++; } R.fallD = Math.abs(le) > 0.3 ? Math.sign(le) : c && Math.abs(h / c) > 0.25 ? Math.sign(h) : R.kd0 > 0 ? -1 : 1; }
        const d = R.fallD, w = (A[T] - PA[T]) / H * d; if (w < 0.12 && !R.turned && Math.abs(le) < 0.8 && (R.fallS = (R.fallS || 0) + H) > 0.4) { R.turned = 1; R.fallD = -d; } /* (it can't go that way, its own legs are before it: the other way, then) */ if (w < 2.6 / Math.sqrt(R.m)) { PA[T] -= d * (10 / Math.sqrt(R.m)) * H * H; roll(R, d * (30 / R.m) * H * H); } R.tipT = R.age; } }
    // (and once it lies, the limbs under it don't hold it up: they slide out nearer to you until its trunk is on the ground)
    if (R.upT >= 0 && R.rig.up0 != null && R.age > R.toneT + 0.12) { const T = R.upT; if (!R.limb) { const h = PT[T].hull; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < h.length; i += 2) { a = Math.min(a, h[i]); b = Math.max(b, h[i]); c = Math.min(c, h[i + 1]); d = Math.max(d, h[i + 1]); } R.thick = Math.min(b - a, d - c) / 2; R.limb = PT.map((p) => (/^[uf]arm$/.test(p.role) ? 2 : /^(prop|thigh|shin)$/.test(p.role) ? 1 : 0)); }
      const le = Math.abs(wrap(A[T] + R.rig.up0 - Math.PI / 2)), ux = Math.cos(A[T] + R.rig.up0); let st = false;
      if (le > 1.05 && (R.fallL || 0) < 1.5) for (const j of R.J) { if (j.a !== T || (j.role !== 'shoulder' && j.role !== 'hip')) continue; const b = j.b, cb = Math.cos(A[b]), sb = Math.sin(A[b]), qx = X[b] + j.rbx * cb - j.rbz * sb, qz = Z[b] + j.rbx * sb + j.rbz * cb, e = R.J.find((q) => q.a === b), c = e && PT[e.b].n ? e.b : b, vx = X[c] - qx, vz = Z[c] - qz;
        if (vz > -0.55 * Math.hypot(vx, vz) || !(R.touch[b] || R.touch[c])) continue; /* (an arm or a leg standing like a post under it: it goes down flat, the leg out behind, the arm the way it leans) */ let s = j.role === 'hip' || Math.abs(vx) < 1 ? -Math.sign(ux) : Math.sign(vx); const rel = A[b] - A[T], no = (s) => (s > 0 ? rel > j.hi - 0.12 : rel < j.lo + 0.12); if (no(s)) { if (j.role === 'hip' || no(-s)) continue; s = -s; } turn(R, j, s * (30 / R.m) * H * H); st = true; }
      const go = (le > 1.05 ? Z[T] > R.thick * 1.2 : R.fallT > 0.45) && (R.fallL || 0) < 1.8; if (go) R.ldip = R.adip = Math.min(0.26, (R.ldip || 0) + 0.4 * H); else if (R.adip > 0.09) R.adip -= 0.13 * H; /* (and the arms lie flat beside it, once it is down) */ R.lgo = go || st || R.adip > 0.09; if (R.lgo) { if (le > 1.05) R.fallL = (R.fallL || 0) + H; R.tipT = R.age; } }
    if (R.rig.trunk != null && !R.rig.broken && R.age > 0.5 && !((R.fallT || 0) > 1.6 * Math.sqrt(Math.max(1, R.m)))) { const T = R.rig.trunk, le = wrap(A[T]), al = Math.abs(le); if (al > 0.32 && al < 2.8 && R.touch.some((v) => v)) { R.fallT = (R.fallT || 0) + H; const d = al < Math.PI / 2 ? -Math.sign(le) : Math.sign(le); if ((A[T] - PA[T]) / H * d < 2.4 / Math.sqrt(R.m)) roll(R, d * (5 / Math.sqrt(R.m)) * H * H); R.tipT = R.age; } } // (nor does a beast stay standing on end: it comes down on its belly, or on over onto its back)
    R.touch.fill(0);
    for (let it = 0; it < ITER; it++) {
      for (const j of R.J) pin(R, j);
      for (const j of R.J) { // limits, and fading muscle tone pulling back toward the standing pose
        const rel = R.A[j.b] - R.A[j.a]; let tg = rel < j.lo ? j.lo : rel > j.hi ? j.hi : rel;
        const tone = Math.max(0, 1 - R.age / j.tt); if (tone > 0) tg -= tg * 0.3 * tone * j.tm;
        // a joint pressed past its limit (an arm pinned under the body) is eased back, never snapped: a big snap fights
        // the ground and the other joints and feeds the body energy
        const d = clamp((tg - rel) * 0.6, -0.06, 0.06); if (Math.abs(d) > 1e-5) turn(R, j, d);
      }
      contacts(R, it === 0, ev);
    }
    // hard anatomical limits: whatever the ground or the other joints did this step, no joint ends it bent past its
    // limit by more than a hair (elbows and knees never fold the wrong way, the head never turns round on the neck)
    limits(R);
    contacts(R, false, ev); // (then the ground and walls have the last word)
    // a dead body never climbs, nor does it run: limbs propped against the ground and joints at their limits may lift its middle a little once (over its own
    // hip or wing), and give it no speed along the ground (a big beast coming down on its neck would else be wound up like a spring, and thrown off the field)
    if (R.rig.whole && !R.rig.broken && !R.rig.anchor && R.age - R.wallT > 0.15) { let m = 0, z = 0, u = 0, x1 = 0, xe = 0; for (let k = 0; k < n; k++) if (PT[k].n) { const q = PT[k].pm; m += q; z += q * Z[k]; u += q * (Z[k] - PZ[k]); x1 += q * (X[k] - PX[k]); xe += q * X[k]; }
      const g = GRAV * H * H, y = (z - z0) / m - Math.max(0, w0 / m - g), up = (R.climb || 0) < Math.max(4, R.rig.size * 0.05) ? g * 1.12 : 0, x = y - up, uz = u / m - Math.max(0, w0 / m - g) - up, vx = x1 / m, dn = R.age > 1.3 && R.air < 2, vm = Math.max(dn ? 0 : Math.abs(u0 / m), R.rig.size * 1.2 * H * (dn ? clamp(2.3 - R.age, 0.1, 1) : 1)), /* (what still slides when it has long been down comes to a stop) */ sx = (xe - xs) / m, dx = sx - clamp(sx, -vm, vm), px = dx + clamp(vx, -vm, vm) - vx; if (y > 0) R.climb = (R.climb || 0) + Math.min(y, y - x);
      if (x > 0 || uz > 0 || dx || px) { const h = Math.max(0, x), f = h - Math.max(0, uz); for (let k = 0; k < n; k++) { Z[k] -= h; PZ[k] -= f; X[k] -= dx; PX[k] -= px; } } }
    // a body wedged at a wall (a robe or a limb jammed between a fence and the ground) is never thrown up by it: while it
    // touches one, no part leaves this step rising much faster than it came in (the fix is kept; the kick it would give is not)
    if (R.age - R.wallT < 0.15) for (let k = 0; k < n; k++) { if (k === R.fixed || !PT[k].n) continue; const lim = Math.max(0, R.vz0[k]) + 0.3; if (Z[k] - PZ[k] > lim) PZ[k] = Z[k] - lim; } // (0.3px a step: enough to lift a part off the wall's top, far short of a hop)
    // a loose piece (a staff, a wing, a chunk torn off by an overkill) left standing on its end doesn't balance there: once
    // it has come to rest it is tipped over its leaning edge, a little each step (no kick), until gravity lays it flat
    // (standing: much taller above its lowest points than the footing they give it; on the ground, or a staff or wing held
    // up on a body that is down)
    if (R.age > 0.4) { if (!R.jp) { R.jp = new Uint8Array(n); for (const j of R.J) { R.jp[j.a] = 1; R.jp[j.b] = 1; } }
      for (let k = 0; k < n; k++) { const p = PT[k]; if (!p.n || k === R.fixed || !(p.role === 'prop' || p.role === 'wing' || !R.jp[k])) continue;
        if ((R.jp[k] && R.rig.whole) || (!R.touch[k] && (up || R.age < 1.2 || !R.jp[k]))) continue; // (a wing on its own hinge lies as it fell)
        if (Math.abs(X[k] - PX[k]) + Math.abs(Z[k] - PZ[k]) > 0.6) continue; // (still moving: let it be)
        const c = Math.cos(A[k]), s = Math.sin(A[k]), h = p.hull; let z0 = 1e9, z1 = -1e9, b0 = 1e9, b1 = -1e9;
        for (let i = 0; i < h.length; i += 2) { const z = h[i] * s + h[i + 1] * c; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        for (let i = 0; i < h.length; i += 2) { const z = h[i] * s + h[i + 1] * c; if (z < z0 + 1.5) { const x = h[i] * c - h[i + 1] * s; b0 = Math.min(b0, x); b1 = Math.max(b1, x); } }
        if (z1 - z0 < 6 || -z0 < 4 || -z0 < 0.8 * Math.max(2, b1 - b0)) continue; // (its middle well above a narrow footing, or a single point)
        if (!R.tp) R.tp = new Float64Array(n); if ((R.tp[k] += H) > 0.9) continue; // (it leans on something: let it lean)
        const sg = (b0 + b1) / 2 < 0 ? -1 : 1; if (R.jp[k]) { if (p.role === 'wing') { A[k] += sg * 0.006; R.tipT = R.age; } continue; } // (a wing still on the back: a gentle turn its joint can follow; a staff still in the hand is left to the hand)
        const qx = sg < 0 ? b1 : b0, th = sg * 0.02, ct = Math.cos(th), st = Math.sin(th);
        const dx = qx - (qx * ct - z0 * st), dz = z0 - (qx * st + z0 * ct); // (turned about that edge, which stays put)
        X[k] += dx; Z[k] += dz; A[k] += th; PX[k] += dx; PZ[k] += dz; PA[k] += th; R.tipT = R.age; } } // (and the body isn't at rest while it tips)
    // a joint at its limit stops dead there: the spin that would carry it further is taken out of both parts (an
    // inelastic stop; position fixes alone leave that spin in, and a limb keeps hammering at its limit)
    for (const j of R.J) { const rel = A[j.b] - A[j.a], wr = (A[j.b] - PA[j.b]) - (A[j.a] - PA[j.a]);
      if (!((rel <= j.lo + 0.02 && wr < 0) || (rel >= j.hi - 0.02 && wr > 0))) continue;
      const Ia = PT[j.a].pI, Ib = PT[j.b].pI; PA[j.b] += wr * Ia / (Ia + Ib); PA[j.a] -= wr * Ib / (Ia + Ib); }
    for (let k = 0; k < n; k++) {
      if (R.touch[k]) { // resting on the ground grips: no rolling or skating on. And the ground only stops a part: being
        // pushed back out of it (a joint pressed it in) must not launch it, or a pinned limb pumps the body full of energy
        PA[k] = A[k] - (A[k] - PA[k]) * 0.93; PX[k] = X[k] - (X[k] - PX[k]) * 0.985; if (Z[k] - PZ[k] > 15 * H) PZ[k] = Z[k] - 15 * H; }
      const w = A[k] - PA[k]; if (Math.abs(w) > 0.22) PA[k] = A[k] - Math.sign(w) * 0.22; // no part spins faster than ~26 rad/s
      if (R.hitCD[k] > 0) R.hitCD[k] -= H; }
    R.age += H;
  }
  function step(R, dt, ev) {
    R.acc += Math.min(dt, 1 / 20);
    while (R.acc >= H) { R.acc -= H; substep(R, ev); }
    const PT = R.rig.parts; let moved = 0, low = 1e9;
    for (let k = 0; k < R.n; k++) { const p = PT[k]; if (!p.n) continue; moved = Math.max(moved, Math.abs(R.X[k] - R.PX[k]) + Math.abs(R.Z[k] - R.PZ[k]) + Math.abs(R.A[k] - R.PA[k]) * p.rad);
      const c = Math.cos(R.A[k]), s = Math.sin(R.A[k]); for (let i = 0; i < p.hull.length; i += 2) low = Math.min(low, R.Z[k] + p.hull[i] * s + p.hull[i + 1] * c); }
    R.still = moved / H < 7 && !(R.age - (R.tipT || -9) < 0.05) ? R.still + dt : 0;
    if (R.still > 0.12 && R.age > 0.45) for (let k = 0; k < R.n; k++) { R.PX[k] = R.X[k]; R.PZ[k] = R.Z[k]; R.PA[k] = R.A[k]; } // all but still: no creeping on
    R.air = Math.max(0, low);
    return (R.still > 0.3 && R.age > 0.45) || R.age > 3.6;
  }

  // =====================================================================================================================
  // DRAWING (local space: x forward, canvas y down; the caller translates to the ground point and mirrors for facing)
  // =====================================================================================================================
  // where the parts are DRAWN: walked out from the heaviest part through the joints, each part placed so its pivot
  // lands exactly on its neighbour's (the physics may leave a joint a hair apart for a moment; the picture never does)
  function drawPos(R) {
    const { X, Z, A, n } = R, rig = R.rig, DX = R._dx || (R._dx = new Float64Array(n)), DZ = R._dz || (R._dz = new Float64Array(n));
    DX.set(X); DZ.set(Z);
    for (const [u, v, rux, ruz, rvx, rvz] of rig.tree) { const cu = Math.cos(A[u]), su = Math.sin(A[u]), cv = Math.cos(A[v]), sv = Math.sin(A[v]), qx = DX[u] + rux * cu - ruz * su, qz = DZ[u] + rux * su + ruz * cu;
      DX[v] = qx - (rvx * cv - rvz * sv); DZ[v] = qz - (rvx * sv + rvz * cv); }
    return [DX, DZ];
  }
  // weapons left stuck in the body (js/fx.js 'weapons stuck in bodies'): each goes with the part it went into, on the side it
  // went in from: round the far side it is drawn before the body, and what would run into the ground is snapped off short.
  // false: this body falls apart, so they fall off it (js/battle.js dropStuck)
  function stick(R, u) {
    const rig = R.rig, PT = rig.parts; if (rig.broken || !G.stuckAt) return false; const K = G.trunkOf(R.f), L = [], up = PT.findIndex((p) => p.n && p.role === 'torso'), bands = PT.filter((p) => p.n && p.role === 'band'), hv = bands.length < 4 ? bands.reduce((a, p) => (!a || p.m > a.m ? p : a), null) : null, core = (k) => k >= 0 && PT[k].n && (hv && !SQ.hd ? PT[k] === hv : /^(torso|band|legs|root)$/.test(PT[k].role)); // (a beast's trunk, not the head or tail that swings from it; a serpent: whichever length of it)
    const WG = G.Wounds && G.Wounds.geo(R.f.c);
    for (const w of u.stuckW) { const q = WG && w.at ? G.Wounds.place(WG, w.at) : null;
      if (q) { // the spot it is fixed to, on whichever piece of the body has that spot
        const own = (x, y) => { x = Math.floor(x + rig.ax); y = Math.floor(y + rig.ay); const i = x >= 0 && y >= 0 && x < rig.W && y * rig.W + x < rig.own.length ? rig.own[y * rig.W + x] : -1; return i != null && i >= 0 && PT[i] && PT[i].n ? i : -1; }; let k = own(q.x, q.y), x = q.x, y = q.y; for (let r = 1; r < 9 && k < 0; r++) for (let a = 0; a < 12 && k < 0; a++) { x = q.x + Math.cos(a * 0.5236) * r; y = q.y + Math.sin(a * 0.5236) * r; k = own(x, y); }
        if (k >= 0) { const f = WG ? (q.nd > 0 && G.Wounds.near(WG, Math.floor(q.x), Math.floor(q.y)) <= q.d + 3.4 ? 1 : -1) : 1; L.push({ w, k, x: x - PT[k].cx, z: -y - PT[k].cz, b: f * Math.acos(Math.max(-1, Math.min(1, q.nx)) * 0.9), nx: q.ux, nu: -q.uy, nz: 0, L: G.stuckLen(w, u.spr && u.spr.h) }); continue; } }
      const p = G.stuckAt(w, K, 0, R.face, false); SQ.hd = p.hd; let k = up;
      if (k < 0) { const n = Math.max(1, Math.ceil(Math.hypot(p.cx - p.x, p.cy - p.y))); for (let i = 0; i <= n && !core(k); i++) { const x = Math.floor(p.x + (p.cx - p.x) * i / n + rig.ax), y = Math.floor(p.y + (p.cy - p.y) * i / n + rig.ay); k = x >= 0 && x < rig.W ? rig.own[y * rig.W + x] : -1; if (k == null) k = -1; if (core(k)) { p.x = x + 0.5 - rig.ax; p.y = y + 0.5 - rig.ay; } } }
      if (k < 0 || !PT[k].n) { let b = 1e9; PT.forEach((q, i) => { if (!q.n || !core(i)) return; const d = Math.hypot(q.cx - p.x, q.cz + p.y); if (d < b) { b = d; k = i; } }); if (k < 0) return false; }
      const b = R.face * w.b, ce = Math.cos(w.e); L.push({ w, k, x: p.x - PT[k].cx, z: -p.y - PT[k].cz, b, nx: ce * Math.cos(b), nu: Math.sin(w.e), nz: ce * Math.sin(b), L: G.stuckLen(w, u.spr && u.spr.h) }); }
    R.stuck = L; R.blood = G.stuckBlood(u.def); return true;
  }
  // the wounds weapons left in it (u.scars, js/wounds.js): each on the piece of the body it was in, dry by now
  function mark(R, u, L) { const rig = R.rig, PT = rig.parts, WG = G.Wounds && G.Wounds.geo(R.f.c), look = G.scarLook(u); if (rig.broken || !WG || look[0] === 'spirit') return;
    for (const s of L) { const q = s.at && G.Wounds.place(WG, s.at); if (!q || G.Wounds.openTo(WG, q) == null) continue; const X = Math.floor(q.x + rig.ax), Y = Math.floor(q.y + rig.ay), k = X >= 0 && Y >= 0 && X < rig.W && Y * rig.W + X < rig.own.length ? rig.own[Y * rig.W + X] : -1; if (!(k >= 0) || !PT[k] || !PT[k].n) continue; (R.marks || (R.marks = [])).push({ s, k, look, f: Math.max(0.35, q.nd), x: q.x - PT[k].cx, z: -q.y - PT[k].cz }); }
    R._okey = null; }
  function marksOn(R, x0, y0, w, h) { const [DX, DZ] = drawPos(R), S = SC.width; for (const m of R.marks) { const A = R.A[m.k], co = Math.cos(A), si = Math.sin(A), cx = DX[m.k] + m.x * co - m.z * si - x0, cy = -(DZ[m.k] + m.x * si + m.z * co) - y0, a = (m.s.j || 0) * 0.6, turn = (x, y) => [x * co + y * si, -x * si + y * co], at = (x, y) => { const X = Math.floor(cx + x), Y = Math.floor(cy + y); return X >= 0 && Y >= 0 && X < w && Y < h ? Y * S + X : -1; }, L = [];
    G.Wounds.carve(m.s.k, m.look[0], m.look[1], turn(Math.sin(a) * m.f, Math.cos(a)), turn(Math.cos(a) * m.f, -Math.sin(a)), turn(0, 1), Math.max(0.65, Math.min(1.7, (m.s.n || 16) / 17)), ((m.s.j || 0) + 1) / 2, (x, y) => { const i = at(x, y); return i >= 0 && SD[i] ? SD[i] : 0xff808080; }, (x, y, c, o) => { const i = at(x, y); if (i >= 0 && SD[i]) L.push([o, i, c]); });
    L.sort((p, q) => p[0] - q[0]); for (const [, i, c] of L) SD[i] = c; } }
  // where weapon s of R.stuck is: [x on the field, how high]; and it is out (d: the body lies there for good: painted anew without it)
  function whereIs(R, s) { const [DX, DZ] = drawPos(R), a = R.A[s.k], co = Math.cos(a), si = Math.sin(a); return [R.x0 + R.face * (DX[s.k] + s.x * co - s.z * si), Math.max(1, DZ[s.k] + s.x * si + s.z * co)]; }
  function unstick(R, s, d) { if (R.stuck) { R.stuck = R.stuck.filter((q) => q !== s); if (!R.stuck.length) R.stuck = null; } R._okey = null; if (d) { const r = bake(R); if (r) d.r = r; } }
  const SQ = { x: 0, y: 0, ux: 0, uy: 0, bx: 0, by: -1, f: 0, hd: false };
  function drawStuck(c, R, front, bounds) {
    if (!R.stuck) return; const [DX, DZ] = drawPos(R);
    for (const s of R.stuck) { const a = R.A[s.k], co = Math.cos(a), si = Math.sin(a), f = Math.sin(s.b + (R.psi || 0)); if (!bounds && (f > -0.12 ? 1 : 0) !== front) continue; // (psi: the heading it died from, easing round to its side)
      const z = DZ[s.k] + s.x * si + s.z * co, nu = s.nx * si + s.nu * co, len = nu < -0.05 ? Math.max(0, z / -nu) : 1e9, q = Math.min(1, (len + 1) / (s.L * 1.35));
      SQ.x = DX[s.k] + s.x * co - s.z * si; SQ.y = -z; SQ.ux = s.nx * co - s.nu * si; SQ.uy = 0.55 * s.nz - nu; SQ.f = f; const bx = -s.nu * Math.cos(s.b), bu = Math.cos(s.w.e); SQ.bx = bx * co - bu * si; SQ.by = -(bx * si + bu * co);
      if (bounds) { const r = s.L * 1.4 + 3; bounds[0] = Math.min(bounds[0], SQ.x - r); bounds[1] = Math.min(bounds[1], SQ.y - r); bounds[2] = Math.max(bounds[2], SQ.x + r); bounds[3] = Math.max(bounds[3], SQ.y + r); continue; }
      G.putStuck(c, s.w, SQ, s.L, front ? R.blood : null, q); }
  }
  // The body is put together in plain memory: each part's sheet turned and laid into one buffer pixel by pixel (whole pixels only: nothing soft to clean up after), and
  // that buffer goes to the canvas in one stroke; nothing is ever read back from one, which is what a mass death used to pay for.
  let SC = null, SD = null, RA = new Int32Array(0), RB = RA; // (the buffer, used by every body in turn; RA, RB: from where to where each of its rows is painted)
  // part sheet d (sw x sh, its corner at dx, dy from its centre) with its centre at (px, py), turned by ang. (cr: only inside that circle)
  function blit(w, h, d, sw, sh, dx, dy, px, py, ang, cx, cy, cr) {
    const S = SC.width, co = Math.cos(ang), si = Math.sin(ang); let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let k = 0; k < 4; k++) { const u = dx + (k & 1 ? sw : 0), v = dy + (k & 2 ? sh : 0), X = px + u * co + v * si, Y = py - u * si + v * co; if (X < a) a = X; if (X > c) c = X; if (Y < b) b = Y; if (Y > e) e = Y; }
    if (cr) { a = Math.max(a, cx - cr); b = Math.max(b, cy - cr); c = Math.min(c, cx + cr); e = Math.min(e, cy + cr); } const xa = Math.max(0, Math.floor(a)), xb = Math.min(w - 1, Math.ceil(c)), ya = Math.max(0, Math.floor(b)), yb = Math.min(h - 1, Math.ceil(e)), r2 = cr ? cr * cr : 0;
    for (let y = ya; y <= yb; y++) { const V = y + 0.5 - py; let l = xa, r = xb, u0 = -V * si - dx - px * co, v0 = V * co - dy - px * si; // (u = u0 + co * (x + 0.5), v = v0 + si * (x + 0.5))
      if (co > 1e-9 || co < -1e-9) { const p = -u0 / co - 0.5, q = (sw - u0) / co - 0.5; l = Math.max(l, Math.ceil((co > 0 ? p : q) - 1e-6)); r = Math.min(r, Math.floor((co > 0 ? q : p) + 1e-6)); } else if (u0 < 0 || u0 >= sw) continue;
      if (si > 1e-9 || si < -1e-9) { const p = -v0 / si - 0.5, q = (sh - v0) / si - 0.5; l = Math.max(l, Math.ceil((si > 0 ? p : q) - 1e-6)); r = Math.min(r, Math.floor((si > 0 ? q : p) + 1e-6)); } else if (v0 < 0 || v0 >= sh) continue;
      if (l > r) continue; let n0 = -1, n1 = -1; for (let x = l, i = y * S + l; x <= r; x++, i++) { const u = Math.floor(u0 + co * (x + 0.5)), v = Math.floor(v0 + si * (x + 0.5)); if (u < 0 || v < 0 || u >= sw || v >= sh) continue; if (cr) { const ex = x + 0.5 - cx, ey = y + 0.5 - cy; if (ex * ex + ey * ey > r2) continue; } const q = d[v * sw + u]; if (q >>> 24 < 96) continue; SD[i] = q | 0xff000000; if (n0 < 0) n0 = x; n1 = x; }
      if (n0 >= 0) { if (n0 < RA[y]) RA[y] = n0; if (n1 > RB[y]) RB[y] = n1; } } }
  // the box all parts lie in: [x0, y0, x1, y1]
  function boxOf(R) { const rig = R.rig, [DX, DZ] = drawPos(R), b = [1e9, 1e9, -1e9, -1e9]; for (const k of rig.order) { const p = rig.parts[k]; if (!p.sw) continue; const dx = p.sx - (rig.ax + p.cx), dy = p.sy - (rig.ay - p.cz), co = Math.cos(R.A[k]), si = Math.sin(R.A[k]); for (let q = 0; q < 4; q++) { const u = dx + (q & 1 ? p.sw : 0), v = dy + (q & 2 ? p.sh : 0), X = DX[k] + u * co + v * si, Y = -DZ[k] - u * si + v * co; if (X < b[0]) b[0] = X; if (X > b[2]) b[2] = X; if (Y < b[1]) b[1] = Y; if (Y > b[3]) b[3] = Y; } } return b; }
  function layParts(R, img, x0, y0, w, h) {
    const rig = R.rig, PT = rig.parts, A = R.A, [DX, DZ] = drawPos(R), pix = pixFor(rig, img), put = (k, px, pz, ang, cx, cy, cr) => { const p = PT[k], d = pix[k]; if (d) blit(w, h, d, p.sw, p.sh, p.sx - (rig.ax + p.cx), p.sy - (rig.ay - p.cz), px - x0, -pz - y0, ang, cx, cy, cr); };
    for (const k of rig.order) {
      for (const ji of rig.fillAt[k]) { // the wedge a bend opens at a joint, filled with the two parts' own pixels
        // inside a disc round the pivot: the child drawn as if the joint were straight (carrying on from the parent) and
        // the parent drawn bent along with the child. Drawn before either part, so it only shows where they leave a gap
        const j = rig.joints[ji], a = j.a, b = j.b, bend = wrap(A[b] - A[a]); if (Math.abs(bend) < 0.03) continue;
        const ca = Math.cos(A[a]), sa = Math.sin(A[a]), cb = Math.cos(A[b]), sb = Math.sin(A[b]), qx = DX[a] + j.rax * ca - j.raz * sa, qz = DZ[a] + j.rax * sa + j.raz * ca;
        put(b, qx - (j.rbx * ca - j.rbz * sa), qz - (j.rbx * sa + j.rbz * ca), A[a], qx - x0, -qz - y0, j.fr);
        put(a, qx - (j.rax * cb - j.raz * sb), qz - (j.rax * sb + j.raz * cb), A[b], qx - x0, -qz - y0, j.fr); }
      put(k, DX[k], DZ[k], A[k]); }
  }
  // the box of blur on the hips of the two from the bush goes down with them and lies on the body (R.veil: js/fx.js, from the unit's def): it sits on the trunk at the pelvis, a little toward the knees
  const VEIL = ['#3f632b', '#507736', '#648e43', '#79a452', '#8eb964', '#a2cb79'].map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  function veilOn(R, x0, y0, w, h) { const J = R.f.joints, PT = R.rig.parts, S = SC.width; if (!J || !J.pelvis) return; const [DX, DZ] = drawPos(R), put = (k, p) => { const c = Math.cos(R.A[k]), s = Math.sin(R.A[k]), a = p[0] - PT[k].cx, b = -p[1] - PT[k].cz; return [DX[k] + a * c - b * s, -(DZ[k] + a * s + b * c)]; };
    const t = PT.findIndex((p) => p.n && p.role === 'torso'); if (t < 0) return; const L = J.ftF ? Math.max(3, J.ftF[1] - J.pelvis[1]) : 6, p = put(t, J.pelvis), q = put(t, [J.pelvis[0], J.pelvis[1] + L * 0.2]), hw = J.tw + 1.4, hh = Math.max(1.6, L * 0.27), cx = q[0] * 0.8 + p[0] * 0.2 - x0, cy = q[1] * 0.8 + p[1] * 0.2 - y0, xa = Math.round(cx - hw), xb = Math.round(cx + hw), ya = Math.round(cy - hh), yb = Math.round(cy + hh);
    for (let y = Math.max(0, ya); y <= yb && y < h; y++) for (let x = Math.max(0, xa); x <= xb && x < w; x++) { const X = Math.abs(x - cx) / hw, b = (y - ya) / Math.max(1, yb - ya), rim = Math.min(x - xa, xb - x, y - ya, yb - y), v = Math.max(0, Math.min(5, Math.round(4.3 - 1.7 * X * X - 1.5 * b * b))), c = VEIL[v], i = y * S + x, o = SD[i], a = rim < 1 ? 0.7 : 1; SD[i] = o ? mixT(o, [c[0], c[1], c[2], a]) | 0xff000000 : (Math.round(a * 255) << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; }
    for (let y = Math.max(0, ya); y <= yb && y < h; y++) { if (xa < RA[y]) RA[y] = Math.max(0, xa); if (xb > RB[y]) RB[y] = Math.min(w - 1, xb); } }
  function compose(R, o, keep) {
    const b = boxOf(R); drawStuck(null, R, 0, b);
    if (R.veil) { b[0] -= 3; b[1] -= 3; b[2] += 3; b[3] += 3; }
    const x0 = Math.floor(b[0]) - 4, y0 = Math.floor(b[1]) - 4, w = Math.ceil(b[2]) - x0 + 5, h = Math.ceil(b[3]) - y0 + 5;
    if (!(w > 0 && h > 0) || w > 2000 || h > 2000) return null;
    if (!SC || SC.width < w || SC.height < h) { SC = new ImageData(Math.max(SC ? SC.width : 0, Math.ceil(w / 64) * 64), Math.max(SC ? SC.height : 0, Math.ceil(h / 64) * 64)); SD = new Uint32Array(SC.data.buffer); RA = new Int32Array(SC.height); RB = new Int32Array(SC.height); }
    const S = SC.width; for (let y = 0; y < h; y++) SD.fill(0, y * S, y * S + w); RA.fill(1e9, 0, h); RB.fill(-1, 0, h); layParts(R, R.src, x0, y0, w, h); if (R.marks) marksOn(R, x0, y0, w, h);
    // the line round the outside, whole again: where a turned part's edge lost a pixel of it, or a bent joint shows skin that lay inside
    if (R.rig.whole) { for (let y = 1; y < h - 1; y++) { let a = Math.min(RA[y], RA[y - 1], RA[y + 1]) - 1, e = Math.max(RB[y], RB[y - 1], RB[y + 1]) + 1; if (e < 0) continue; if (a < 1) a = 1; if (e > w - 2) e = w - 2; for (let x = a, i = y * S + a; x <= e; x++, i++) { if (SD[i]) continue; const l = SD[i - 1], r = SD[i + 1], u = SD[i - S], d = SD[i + S]; if ((l && l !== INK && lumOf(l) > 52) || (r && lumOf(r) > 52) || (u && u !== INK && lumOf(u) > 52) || (d && lumOf(d) > 52)) SD[i] = INK; } } }
    for (const [k, r, g, bl] of [[o && o.darken || 0, ...(R.mat === 'flesh' ? [40, 6, 6] : [10, 8, 12])], [o && o.white || 0, 255, 255, 255]]) if (k > 0) for (let y = 0; y < h; y++) for (let x = Math.max(0, RA[y] - 1), i = y * S + x, e = Math.min(w - 1, RB[y] + 1); x <= e; x++, i++) { const c = SD[i]; if (c) SD[i] = mixT(c, [r, g, bl, k]); }
    if (R.veil) veilOn(R, x0, y0, w, h);
    let cv = keep ? null : R._oc;
    if (!cv || cv.width < w || cv.height < h) { if (keep) { cv = document.createElement('canvas'); cv.width = w; cv.height = h; } else { const o = R._oc; cv = R._oc = G.Art.spare.take(Math.max(w, o ? o.width : 0), Math.max(h, o ? o.height : 0))[0]; if (o) G.Art.spare.give(o); } } // (a used one)
    const g = cv.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (!R.stuck) { g.putImageData(SC, 0, 0, 0, 0, w, h); return { c: cv, ox: x0, oy: y0, w, h }; }
    // with weapons in it: some of them behind the body, some before it; their soft edges snapped to solid or clear
    const [t, q] = G.Art.spare.take(w, h); q.putImageData(SC, 0, 0, 0, 0, w, h); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false; g.translate(-x0, -y0); drawStuck(g, R, 0); g.drawImage(t, 0, 0, w, h, x0, y0, w, h); drawStuck(g, R, 1); g.setTransform(1, 0, 0, 1, 0, 0); G.Art.spare.give(t);
    const im = g.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer); let soft = false; for (let i = 0; i < d.length; i++) { const a = d[i] >>> 24; if (a > 0 && a < 255) { d[i] = a >= 96 ? d[i] | 0xff000000 : d[i] & 0xffffff; soft = true; } } if (soft) g.putImageData(im, 0, 0);
    return { c: cv, ox: x0, oy: y0, w, h };
  }
  function draw(c, R, o) { // o: { darken, white }
    c.save(); c.translate(Math.round(R.x0), Math.round(R.y)); if (R.face < 0) c.scale(-1, 1);
    if (R.air > 2) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 0, Math.max(4, R.rig.size * 0.35), Math.max(2, R.rig.size * 0.12), 0, 0, 7); c.fill(); }
    let key = (o && o.darken || 0) * 7 + (o && o.white || 0) * 13 + (R.stuck && R.psi ? Math.round(R.psi * 20) * 0.37 : 0); for (let i = 0; i < R.n; i++) key += Math.round(R.X[i] * 4) * (i + 1) + Math.round(R.Z[i] * 4) * (i + 31) + Math.round(R.A[i] * 300) * (i + 57);
    const k = R._ok && R._okey === key ? R._ok : (R._ok = compose(R, o)); R._okey = key; // a body that hasn't moved keeps last frame's picture
    if (k) c.drawImage(k.c, 0, 0, k.w, k.h, k.ox, k.oy, k.w, k.h);
    c.restore();
  }
  // the final pose, baked into a ground decal { c, ox, oy } (local space, facing right; the decal layer mirrors it)
  function bake(R) { const k = compose(R, null, true); if (R._oc) G.Art.spare.give(R._oc); R._oc = R._ok = null; return k ? { c: k.c, ox: k.ox, oy: k.oy } : null; }
  // for tests: every contact point in body space, and how far each joint is bent from its rest pose
  function points(R) { const out = []; R.rig.parts.forEach((p, k) => { if (!p.n) return; const c = Math.cos(R.A[k]), s = Math.sin(R.A[k]); for (let i = 0; i < p.hull.length; i += 2) out.push([R.X[k] + p.hull[i] * c - p.hull[i + 1] * s, R.Z[k] + p.hull[i] * s + p.hull[i + 1] * c, k]); }); return out; }
  function bends(R) { return R.J.map((j) => ({ role: j.role, rel: R.A[j.b] - R.A[j.a], lo: j.lo, hi: j.hi })); }
  function gap(R) { let g = 0; for (const j of R.J) { const ca = Math.cos(R.A[j.a]), sa = Math.sin(R.A[j.a]), cb = Math.cos(R.A[j.b]), sb = Math.sin(R.A[j.b]);
    g = Math.max(g, Math.hypot(R.X[j.a] + j.rax * ca - j.raz * sa - R.X[j.b] - (j.rbx * cb - j.rbz * sb), R.Z[j.a] + j.rax * sa + j.raz * ca - R.Z[j.b] - (j.rbx * sb + j.rbz * cb))); } return g; }
  return { ok: (body) => !!KIND[body], has, soon, plan, rig: rigFor, wants, recipe, cook, give, warm, idOf, pick, make, stick, mark, whereIs, unstick, step, draw, bake, points, bends, gap };
})();
