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
  // finish a rig: geometry, joint offsets, draw order (low layers first; each seam fill just before the first of its two
  // parts to be drawn, so it only ever shows in the wedge a bend opens), the joint tree for drawing, size
  function finishRig(f, own, roles, layers, joints, ext, o) {
    const n = roles.length, geo = mkParts(f, own, n, ext), parts = geo.map((g, k) => Object.assign(g, { role: roles[k], layer: layers[k] }));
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
    return Object.assign({ parts, joints, own, ext, order, fillAt, tree, root, seen, top, bot, ax: f.ax, ay: f.ay, W: f.c.width, bb: G.bboxOf(f.c) }, o);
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
    return finishRig(f, own, roles, layers, jl, ext, { size: tall, horiz: false, broken: false, skel: J.guessed ? 'silhouette' : 'rig' });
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
  function rigFor(f, body, noLegs) {
    let e = rigs.get(f.c); if (!e) rigs.set(f.c, (e = {}));
    const key = body + (noLegs ? 0 : 1); if (e[key]) return e[key];
    let rig = null;
    if (body === 'wurm') { rig = buildWurm(f); if (!rig) body = 'serpent'; }
    if (body === 'biped') { const old = plan(f, 'biped', false), J = validJ(f, f.joints) || guessJ(f, old); if (J) rig = buildBiped(f, J, old); }
    if (!rig) rig = fromBands(f, plan(f, body, noLegs), body);
    return (e[key] = rig);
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

  // the pixels a part owns (and the hidden stretch it fills in), cut out of whichever picture is being drawn (wounded
  // frame, white flash ...), cached per picture
  const partCache = new WeakMap();
  function partsFor(rig, img) {
    let m = partCache.get(img); if (!m) partCache.set(img, (m = new Map()));
    let arr = m.get(rig); if (arr) return arr;
    const W = img.width, Hh = img.height, ok = W === rig.W, sd = img.getContext('2d').getImageData(0, 0, W, Hh).data;
    arr = rig.parts.map((p, id) => {
      if (!p.sw) return null; const [cv, g] = G.Art.canvas(p.sw, p.sh), im = g.createImageData(p.sw, p.sh), d = im.data;
      if (ok) {
        for (let y = 0; y < p.sh; y++) for (let x = 0; x < p.sw; x++) { const X0 = p.sx + x, Y0 = p.sy + y; if (rig.own[Y0 * W + X0] !== id) continue;
          const i = (Y0 * W + X0) * 4, j = (y * p.sw + x) * 4; d[j] = sd[i]; d[j + 1] = sd[i + 1]; d[j + 2] = sd[i + 2]; d[j + 3] = sd[i + 3]; }
        const L = rig.ext && rig.ext[id]; if (L) for (let q = 0; q < L.length; q += 2) { const dx = L[q] % W - p.sx, dy = ((L[q] / W) | 0) - p.sy, i = L[q + 1] * 4, j = (dy * p.sw + dx) * 4;
          if (dx < 0 || dy < 0 || dx >= p.sw || dy >= p.sh) continue; d[j] = sd[i]; d[j + 1] = sd[i + 1]; d[j + 2] = sd[i + 2]; d[j + 3] = sd[i + 3]; }
      }
      g.putImageData(im, 0, 0); return cv;
    });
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
    if (!rig.horiz && !air && !o.explode && rig.size > 80) V = Math.max(V, 0.5 * (rig.top || rig.size)); // (a huge upright body (a final boss) still has to topple in a second or two, not stand dead for three)
    const mom = clamp((o.mvx || 0) * face, -60, 60) * 0.55, zTop = rig.top || 1;
    let cx = 0, cz = 0, M = 0, xMax = -1e9, xMin = 1e9;
    PT.forEach((p) => { if (!p.n) return; cx += p.cx * p.m; cz += p.cz * p.m; M += p.m; xMax = Math.max(xMax, p.cx); xMin = Math.min(xMin, p.cx); }); cx /= M || 1; cz /= M || 1;
    const rnd = () => Math.random() - 0.5, sgn = Math.random() < 0.5 ? -1 : 1;
    const spin = o.body === 'spider' ? -o.kd * 8.5 : air ? sgn * (1.8 + Math.random() * 1.6) / Math.sqrt(sq) : 0;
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
        if (o.body === 'spider') vz += 70;
        if (o.body === 'quad' && !air && xMax > cx && (p.role === 'band')) { const fq = clamp((p.cx - cx) / (xMax - cx), 0, 1); vz += fq * (o.big ? 58 : 26) / Math.sqrt(sq); } // a last rear-up of the head and shoulders before the crash
        if (o.body === 'serpent') { vz += Math.sin(k * 1.3 + 2.1) * 55; vx += Math.cos(k * 1.3 + 2.1) * 14; } // death throes
        vx += -spin * (p.cz - cz); vz += spin * (p.cx - cx); va += spin;
        if (!rig.horiz && p.role === 'head') vx += rnd() * 6; // break the symmetry so even an unpushed body folds somewhere
        if (rig.broken && !rig.split) { const sc = o.body === 'construct' ? 0.4 : 1; vx += rnd() * 50 * sc; vz += Math.random() * 35 * sc; va += rnd() * 6 * sc; } // pieces scatter and spin on their own
      }
      PX[k] = X[k] - vx * H; PZ[k] = Z[k] - vz * H; PA[k] = -va * H;
    }
    const toneT = air ? 0.05 : o.body === 'spider' ? 0.1 : rig.horiz ? 0.28 + 0.07 * (m - 0.7) : 0.16 + 0.05 * (m - 0.7), x0 = o.x;
    const SL = { knee: -160, hip: 90, neck: -40 }, crum = style === 'crumple' ? 2 : 1; // (angular push, rad/s², in each joint's folding direction)
    const J = rig.joints.map((j) => Object.assign({}, j, { tt: j.tt * toneT * (style === 'crumple' && (j.role === 'knee' || j.role === 'hip') ? 0.05 : 1),
      sl: rig.broken ? 0 : rig.horiz ? (o.body === 'quad' && j.front != null ? (j.role === 'hip' ? (j.front ? 70 : -70) : j.role === 'knee' ? (j.front ? -90 : 90) : 0) : 0) // a four-legged body: the legs splay and buckle under it
        : (SL[j.role] || 0) * crum }));
    const lo = face > 0 ? o.wl - x0 : x0 - o.wr, hi = face > 0 ? o.wr - x0 : x0 - o.wl;
    // solid things in this body's plane (a palisade, a castle wall), in local space: { a..b along x, up to height h }
    // (sd: which way, in the world, the field lies; anything landing on top is shed back that way)
    const walls = (o.walls || []).filter((w) => w.h >= rig.size * 0.15) // (a wall under a sixth of a huge body's height (a final boss at a palisade): it falls across it)
      .map((w) => (face > 0 ? { a: w.x0 - x0, b: w.x1 - x0, h: w.h, sd: (w.side || 0) * face } : { a: x0 - w.x1, b: x0 - w.x0, h: w.h, sd: (w.side || 0) * face }));
    // a body that dies with a limb reaching into a wall (a big unit swinging over a palisade) starts clear of it
    if (!rig.anchor) for (const w of walls) { let pen = 0; const left = cx < (w.a + w.b) / 2;
      for (let k = 0; k < n; k++) { const p = PT[k]; if (!p.n) continue; for (let i = 0; i < p.hull.length; i += 2) { const hx = X[k] + p.hull[i], hz = Z[k] + p.hull[i + 1];
        if (hz >= w.h || (left ? hx <= w.a : hx >= w.b)) continue; pen = Math.max(pen, left ? hx - w.a : w.b - hx); } } // (into the wall, or right through it)
      if (pen > 0) { const sh = (left ? -1 : 1) * (pen + 0.5); for (let k = 0; k < n; k++) { X[k] += sh; PX[k] += sh; } } }
    let Mt = 0; for (const p of PT) if (p.n) Mt += p.pm;
    if (rig.anchor) { const k = 0; PX[k] = X[k]; PZ[k] = Z[k]; PA[k] = 0; im[k] = 0; iI[k] = 0; }
    return { fixed: rig.anchor ? 0 : -1, rig, P: rig, n, X, Z, A, wt: Mt * GRAV * rig.size, PX, PZ, PA, im, iI, J, face, x0, y: o.y, src: o.src, f: o.f, mat: o.mat, big: !!o.big, m, toneT, age: 0, still: 0, acc: 0, lo, hi, walls, hits: 0, hitCD: new Float64Array(n), vz0: new Float64Array(n), wallT: -9, touch: new Uint8Array(n), air: lift,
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
      const p = PT[k], h = p.hull; if (!p.n || k === R.fixed) continue;
      // nothing to touch: well clear of the ground, the field's edges and any wall
      if (Z[k] - p.rad > 0.5 && X[k] - p.rad > R.lo && X[k] + p.rad < R.hi && !R.walls.some((w) => X[k] + p.rad > w.a && X[k] - p.rad < w.b && Z[k] - p.rad < w.h)) continue;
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
        const gz = Z[k] + h[i] * s + h[i + 1] * c;
        if (gz < 0) {
          const cp = Math.cos(PA[k]), sp = Math.sin(PA[k]);
          if (first) { const vz = (gz - (PZ[k] + h[i] * sp + h[i + 1] * cp)) / H; if (vz < -70 && R.hitCD[k] <= 0) { R.hitCD[k] = 0.25; ev.impact(R.x0 + R.face * (X[k] + rx), -vz, R); R.hits++; } }
          push(R, k, rx, rz, 0, 1, -gz);
          // friction: what the contact point slid this step is taken back, up to what the ground's push allows
          const c2 = Math.cos(A[k]), s2 = Math.sin(A[k]), gx = X[k] + h[i] * c2 - h[i + 1] * s2, slid = gx - (PX[k] + h[i] * cp - h[i + 1] * sp), lim = MU * -gz;
          push(R, k, rx, rz, 1, 0, clamp(-slid, -lim, lim)); R.touch[k] = 1;
        }
      }
    }
  }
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
    for (let k = 0; k < n; k++) { if (k === R.fixed || !PT[k].n) continue; const vx = (X[k] - PX[k]) * dl, vz = (Z[k] - PZ[k]) * dz, va = (A[k] - PA[k]) * da; PX[k] = X[k]; PZ[k] = Z[k]; PA[k] = A[k]; R.vz0[k] = vz; X[k] += vx; Z[k] += vz - GRAV * H * H; A[k] += va; }
    // joints are a little stiff with friction: the two parts' spin evens out a touch each step (their total spin kept)
    const jf = R.age > R.toneT ? 0.08 : 0.04;
    for (const j of R.J) { const a = j.a, bb = j.b, wa = A[a] - PA[a], wb = A[bb] - PA[bb], Ia = PT[a].pI, Ib = PT[bb].pI, dd = (wb - wa) * jf;
      PA[a] -= dd * Ib / (Ia + Ib); PA[bb] += dd * Ia / (Ia + Ib); }
    // as the muscles let go the body folds under its own weight: knees buckle, hips bend, the head drops (a torque in each
    // joint's folding direction, as strong as a fraction of the body's weight on a lever of its own size)
    // (the push dies away 0.6s after the tone is gone: the body has folded by then, and legs driven on for ever would paddle it along the ground)
    // (a tall upright body folds more slowly than a man-sized one: its push lasts longer, by the square root of its size)
    const slT = R.upT >= 0 ? 0.6 * Math.sqrt(Math.max(1, R.m)) : 0.6;
    for (const j of R.J) { if (!j.sl) continue; const tone = Math.max(0, 1 - R.age / j.tt), env = (1 - tone) * clamp(1 - (R.age - j.tt) / slT, 0, 1); if (env <= 0) continue;
      const rel = A[j.b] - A[j.a]; if ((j.sl < 0 && rel <= j.lo) || (j.sl > 0 && rel >= j.hi)) continue;
      turn(R, j, j.sl * env * H * H); }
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
    // a body wedged at a wall (a robe or a limb jammed between a fence and the ground) is never thrown up by it: while it
    // touches one, no part leaves this step rising much faster than it came in (the fix is kept; the kick it would give is not)
    if (R.age - R.wallT < 0.15) for (let k = 0; k < n; k++) { if (k === R.fixed || !PT[k].n) continue; const lim = Math.max(0, R.vz0[k]) + 0.3; if (Z[k] - PZ[k] > lim) PZ[k] = Z[k] - lim; } // (0.3px a step: enough to lift a part off the wall's top, far short of a hop)
    // a loose piece (a staff, a wing, a chunk torn off by an overkill) left standing on its end doesn't balance there: once
    // it has come to rest it is tipped over its leaning edge, a little each step (no kick), until gravity lays it flat
    // (standing: much taller above its lowest points than the footing they give it; on the ground, or a staff or wing held
    // up on a body that is down)
    if (R.age > 0.4) { if (!R.jp) { R.jp = new Uint8Array(n); for (const j of R.J) { R.jp[j.a] = 1; R.jp[j.b] = 1; } }
      for (let k = 0; k < n; k++) { const p = PT[k]; if (!p.n || k === R.fixed || !(p.role === 'prop' || p.role === 'wing' || !R.jp[k])) continue;
        if (!R.touch[k] && (up || R.age < 1.2 || !R.jp[k])) continue;
        if (Math.abs(X[k] - PX[k]) + Math.abs(Z[k] - PZ[k]) > 0.6) continue; // (still moving: let it be)
        const c = Math.cos(A[k]), s = Math.sin(A[k]), h = p.hull; let z0 = 1e9, z1 = -1e9, b0 = 1e9, b1 = -1e9;
        for (let i = 0; i < h.length; i += 2) { const z = h[i] * s + h[i + 1] * c; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        for (let i = 0; i < h.length; i += 2) { const z = h[i] * s + h[i + 1] * c; if (z < z0 + 1.5) { const x = h[i] * c - h[i + 1] * s; b0 = Math.min(b0, x); b1 = Math.max(b1, x); } }
        if (z1 - z0 < 6 || -z0 < 4 || -z0 < 0.8 * Math.max(2, b1 - b0)) continue; // (its middle well above a narrow footing, or a single point)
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
  const SQ = { x: 0, y: 0, ux: 0, uy: 0, bx: 0, by: -1, f: 0, hd: false };
  function drawStuck(c, R, front, bounds) {
    if (!R.stuck) return; const [DX, DZ] = drawPos(R);
    for (const s of R.stuck) { const a = R.A[s.k], co = Math.cos(a), si = Math.sin(a), f = Math.sin(s.b + (R.psi || 0)); if (!bounds && (f > -0.12 ? 1 : 0) !== front) continue; // (psi: the heading it died from, easing round to its side)
      const z = DZ[s.k] + s.x * si + s.z * co, nu = s.nx * si + s.nu * co, len = nu < -0.05 ? Math.max(0, z / -nu) : 1e9, q = Math.min(1, (len + 1) / (s.L * 1.35));
      SQ.x = DX[s.k] + s.x * co - s.z * si; SQ.y = -z; SQ.ux = s.nx * co - s.nu * si; SQ.uy = 0.55 * s.nz - nu; SQ.f = f; const bx = -s.nu * Math.cos(s.b), bu = Math.cos(s.w.e); SQ.bx = bx * co - bu * si; SQ.by = -(bx * si + bu * co);
      if (bounds) { const r = s.L * 1.4 + 3; bounds[0] = Math.min(bounds[0], SQ.x - r); bounds[1] = Math.min(bounds[1], SQ.y - r); bounds[2] = Math.max(bounds[2], SQ.x + r); bounds[3] = Math.max(bounds[3], SQ.y + r); continue; }
      G.putStuck(c, s.w, SQ, s.L, front ? R.blood : null, q); }
  }
  function drawParts(c, R, img, bounds) {
    const rig = R.rig, PT = rig.parts, A = R.A, [DX, DZ] = drawPos(R), parts = img ? partsFor(rig, img) : null;
    const put = (k, px, pz, ang) => { // part k with its centre at (px, pz), turned by ang
      const p = PT[k]; if (!p.sw) return; const dx = p.sx - (rig.ax + p.cx), dy = p.sy - (rig.ay - p.cz);
      if (bounds) { const co = Math.cos(-ang), si = Math.sin(-ang); for (const [qx, qy] of [[dx, dy], [dx + p.sw, dy], [dx, dy + p.sh], [dx + p.sw, dy + p.sh]]) { const wx = px + qx * co - qy * si, wy = -pz + qx * si + qy * co; if (wx < bounds[0]) bounds[0] = wx; if (wy < bounds[1]) bounds[1] = wy; if (wx > bounds[2]) bounds[2] = wx; if (wy > bounds[3]) bounds[3] = wy; } return; }
      const cv = parts && parts[k]; if (!cv) return; c.save(); c.translate(px, -pz); if (Math.abs(ang) > 0.002) c.rotate(-ang); c.drawImage(cv, dx, dy); c.restore();
    };
    for (const k of rig.order) {
      if (parts && !bounds) for (const ji of rig.fillAt[k]) { // the wedge a bend opens at a joint, filled with the two parts' own pixels
        // inside a disc round the pivot: the child drawn as if the joint were straight (carrying on from the parent) and
        // the parent drawn bent along with the child. Drawn before either part, so it only shows where they leave a gap
        const j = rig.joints[ji], a = j.a, b = j.b, bend = wrap(A[b] - A[a]); if (Math.abs(bend) < 0.03) continue;
        const ca = Math.cos(A[a]), sa = Math.sin(A[a]), cb = Math.cos(A[b]), sb = Math.sin(A[b]), qx = DX[a] + j.rax * ca - j.raz * sa, qz = DZ[a] + j.rax * sa + j.raz * ca;
        c.save(); c.beginPath(); c.arc(qx, -qz, j.fr, 0, 2 * Math.PI); c.clip();
        put(b, qx - (j.rbx * ca - j.rbz * sa), qz - (j.rbx * sa + j.rbz * ca), A[a]);
        put(a, qx - (j.rax * cb - j.raz * sb), qz - (j.rax * sb + j.raz * cb), A[b]);
        c.restore();
      }
      put(k, DX[k], DZ[k], A[k]);
    }
  }
  // the body is composed in its own pixel buffer, then every soft edge is snapped to solid or clear: the turned parts
  // and the joint fills meet without a hairline of ground showing through, and the outline stays crisp pixel art
  function compose(R, o, keep) {
    const b = [1e9, 1e9, -1e9, -1e9]; drawParts(null, R, null, b); drawStuck(null, R, 0, b);
    const x0 = Math.floor(b[0]) - 4, y0 = Math.floor(b[1]) - 4, w = Math.ceil(b[2]) - x0 + 5, h = Math.ceil(b[3]) - y0 + 5;
    if (!(w > 0 && h > 0) || w > 2000 || h > 2000 || (!keep && w * h > 160000)) return null; // pieces flung far apart: drawn directly
    let cv = keep ? null : R._oc;
    if (!cv || cv.width < w || cv.height < h) { if (keep) { cv = document.createElement('canvas'); cv.width = w; cv.height = h; } else { const o = R._oc; cv = R._oc = G.Art.spare.take(Math.max(w, o ? o.width : 0), Math.max(h, o ? o.height : 0))[0]; if (o) G.Art.spare.give(o); } } // (a used one)
    const g = cv.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false; g.translate(-x0, -y0);
    drawStuck(g, R, 0); drawParts(g, R, R.src);
    if (o && o.darken > 0) { const tc = R.mat === 'flesh' ? '#280606' : '#0a080c'; g.globalAlpha = o.darken; drawParts(g, R, G.tintOf(R.src, tc)); g.globalAlpha = 1; }
    if (o && o.white > 0) { g.globalAlpha = o.white; drawParts(g, R, G.whiteOf(R.f.c)); g.globalAlpha = 1; }
    drawStuck(g, R, 1);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const im = g.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer); let soft = false;
    for (let i = 0; i < d.length; i++) { const a = d[i] >>> 24; if (a > 0 && a < 255) { d[i] = a >= 96 ? d[i] | 0xff000000 : d[i] & 0xffffff; soft = true; } }
    if (soft) g.putImageData(im, 0, 0);
    return { c: cv, ox: x0, oy: y0, w, h };
  }
  function draw(c, R, o) { // o: { darken, white }
    c.save(); c.translate(Math.round(R.x0), Math.round(R.y)); if (R.face < 0) c.scale(-1, 1);
    if (R.air > 2) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 0, Math.max(4, R.rig.size * 0.35), Math.max(2, R.rig.size * 0.12), 0, 0, 7); c.fill(); }
    let key = (o && o.darken || 0) * 7 + (o && o.white || 0) * 13 + (R.stuck && R.psi ? Math.round(R.psi * 20) * 0.37 : 0); for (let i = 0; i < R.n; i++) key += Math.round(R.X[i] * 4) * (i + 1) + Math.round(R.Z[i] * 4) * (i + 31) + Math.round(R.A[i] * 300) * (i + 57);
    const k = R._ok && R._okey === key ? R._ok : (R._ok = compose(R, o)); R._okey = key; // a body that hasn't moved keeps last frame's picture
    if (k) c.drawImage(k.c, 0, 0, k.w, k.h, k.ox, k.oy, k.w, k.h);
    else { drawStuck(c, R, 0); drawParts(c, R, R.src);
      if (o && o.darken > 0) { c.globalAlpha = o.darken; drawParts(c, R, G.tintOf(R.src, R.mat === 'flesh' ? '#280606' : '#0a080c')); c.globalAlpha = 1; }
      if (o && o.white > 0) { c.globalAlpha = o.white; drawParts(c, R, G.whiteOf(R.f.c)); c.globalAlpha = 1; } drawStuck(c, R, 1); }
    c.restore();
  }
  // the final pose, baked into a ground decal { c, ox, oy } (local space, facing right; the decal layer mirrors it)
  function bake(R) { const k = compose(R, null, true); if (R._oc) G.Art.spare.give(R._oc); R._oc = R._ok = null; return k ? { c: k.c, ox: k.ox, oy: k.oy } : null; }
  // for tests: every contact point in body space, and how far each joint is bent from its rest pose
  function points(R) { const out = []; R.rig.parts.forEach((p, k) => { if (!p.n) return; const c = Math.cos(R.A[k]), s = Math.sin(R.A[k]); for (let i = 0; i < p.hull.length; i += 2) out.push([R.X[k] + p.hull[i] * c - p.hull[i + 1] * s, R.Z[k] + p.hull[i] * s + p.hull[i + 1] * c, k]); }); return out; }
  function bends(R) { return R.J.map((j) => ({ role: j.role, rel: R.A[j.b] - R.A[j.a], lo: j.lo, hi: j.hi })); }
  function gap(R) { let g = 0; for (const j of R.J) { const ca = Math.cos(R.A[j.a]), sa = Math.sin(R.A[j.a]), cb = Math.cos(R.A[j.b]), sb = Math.sin(R.A[j.b]);
    g = Math.max(g, Math.hypot(R.X[j.a] + j.rax * ca - j.raz * sa - R.X[j.b] - (j.rbx * cb - j.rbz * sb), R.Z[j.a] + j.rax * sa + j.raz * ca - R.Z[j.b] - (j.rbx * sb + j.rbz * cb))); } return g; }
  return { ok: (body) => !!KIND[body], plan, rig: rigFor, pick, make, stick, step, draw, bake, points, bends, gap };
})();
