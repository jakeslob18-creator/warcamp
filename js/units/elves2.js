// ===== WARCAMP — elves of the high eyries: Hawk Riders (uncommon), the Eagle Knight (rare) and the Roc Rider (legendary; an epic until v0.9.261) =====
// Unit data, sprite generators and abilities. The Roc's Sky Snatch uses the battle's carry grab (js/battle.js: snatch /
// carryTick / fallLand): it swoops on a small enemy, climbs with it helpless in its talons, then drops it.
(() => {
  const A = G.Art, K = G.SCALE, sh = A.shade;
  const GOLD = '#f2c44a', GOLD_D = '#a87a1c', SILVER = '#d8dee6', SILVER_D = '#8a94a2';

  // ---------- drawing toolkit (base units, scaled by G.SCALE) ----------
  function cv(w, h) { const [c, g] = A.canvas(Math.ceil(w * K), Math.ceil(h * K)); g.scale(K, K); const P = A.pen(g); P.B = A.beastKit(P, g); P.g = g; P.m = (name, o) => A.part(g, name, o); return [c, g, P]; } // (P.B: the shared anatomy kit of beasts.js; P.m: names the layer drawn next)
  function ball(P, x, y, rx, ry, col, hl = 0.3) { P.e(x, y, rx, ry, sh(col, -0.3)); P.e(x - rx * 0.1, y - ry * 0.12, rx * 0.86, ry * 0.84, col); P.e(x - rx * 0.36, y - ry * 0.4, rx * 0.36, ry * 0.3, sh(col, hl)); }
  function limb(P, x1, y1, x2, y2, w, col) { P.l(x1, y1, x2, y2, w, sh(col, -0.3)); P.l(x1 - w * 0.12, y1 - w * 0.14, x2 - w * 0.12, y2 - w * 0.14, w * 0.62, col); }
  function glow(c, x, y, r, col, a = 0.5) {
    const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.fillStyle = col;
    for (let i = 3; i >= 1; i--) { g.globalAlpha = a * (0.16 + (3 - i) * 0.17); g.beginPath(); g.arc(Math.round(x * K), Math.round(y * K), Math.max(1, r * K * i / 3), 0, 7); g.fill(); }
    g.restore();
  }
  // the two-pixel eye (elves: white, then the black pupil on the forward side), drawn after the finish so it stays crisp
  function eye2(c, x, y, white = '#ffffff', pupil = '#140c10') { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const X = Math.round(x * K), Y = Math.round(y * K); g.fillStyle = white; g.fillRect(X, Y, 1, 1); g.fillStyle = pupil; g.fillRect(X + 1, Y, 1, 1); g.restore(); }
  function dot(c, x, y, col) { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.fillRect(Math.round(x * K), Math.round(y * K), 1, 1); g.restore(); }

  // feathered wing (same build as the celestial wings): mode 0 folded, 1 up-stroke, 2 down-stroke; points back (−x)
  const WING = [
    { a: -1.95, al: 0.3, f: -2.7, fl: 0.2, s0: 1.62, s1: 1.88, sl: [0.62, 0.86], p0: 1.95, p1: 2.18, pl: [0.95, 1.02, 0.92] },
    { a: -2.15, al: 0.42, f: -1.8, fl: 0.38, s0: 2.5, s1: 2.95, sl: [0.4, 0.5], p0: -2.95, p1: -1.88, pl: [0.6, 0.74, 0.84, 0.86, 0.74] },
    { a: 3.0, al: 0.4, f: 2.55, fl: 0.34, s0: 1.55, s1: 1.95, sl: [0.38, 0.48], p0: 2.0, p1: 2.7, pl: [0.58, 0.7, 0.78, 0.8, 0.7] },
  ];
  function wing(P, sx, sy, mode, size, cols, o = {}) {
    const w = WING[mode] || WING[0], tl = o.tilt || 0, lerp = (a, b, t) => a + (b - a) * t;
    const A1 = w.a + tl, F1 = w.f + tl, E = [sx + Math.cos(A1) * w.al * size, sy + Math.sin(A1) * w.al * size];
    const Wr = [E[0] + Math.cos(F1) * w.fl * size, E[1] + Math.sin(F1) * w.fl * size];
    const at = (t) => (t < 0.5 ? [lerp(sx, E[0], t * 2), lerp(sy, E[1], t * 2)] : [lerp(E[0], Wr[0], t * 2 - 1), lerp(E[1], Wr[1], t * 2 - 1)]);
    const feather = (r, d, L, fw, col, edge) => {
      const ux = Math.cos(d), uy = Math.sin(d), qx = -uy, qy = ux, tip = [r[0] + ux * L, r[1] + uy * L];
      P.p([[r[0] + qx * fw / 2, r[1] + qy * fw / 2], [r[0] + ux * L * 0.7 + qx * fw * 0.5, r[1] + uy * L * 0.7 + qy * fw * 0.5], tip,
        [r[0] + ux * L * 0.8 - qx * fw * 0.32, r[1] + uy * L * 0.8 - qy * fw * 0.32], [r[0] - qx * fw / 2, r[1] - qy * fw / 2]], col);
      P.l(r[0] + qx * fw * 0.42, r[1] + qy * fw * 0.42, tip[0] + qx * 0.2, tip[1] + qy * 0.2, 0.75, edge);
      return tip;
    };
    const tips = [], np = w.pl.length, ns = Math.max(4, Math.min(7, Math.round((o.n || 9) * 0.6)));
    for (let i = np - 1; i >= 0; i--) { const t = np === 1 ? 1 : i / (np - 1);
      tips.push(feather(at(0.8 + t * 0.2), lerp(w.p0, w.p1, t) + tl, w.pl[i] * size, size * 0.14, i % 2 ? cols.base : sh(cols.base, -0.05), cols.line)); }
    for (let j = ns - 1; j >= 0; j--) { const t = j / (ns - 1);
      tips.push(feather(at(0.06 + t * 0.74), lerp(w.s0, w.s1, t) + tl, lerp(w.sl[0], w.sl[1], t) * size, size * 0.15, j % 2 ? cols.base : sh(cols.base, -0.04), cols.shade)); }
    const band = (k, col) => { const pts = []; for (let i = 0; i <= 6; i++) pts.push(at(i / 6)); for (let i = 6; i >= 0; i--) { const t = i / 6, d = lerp(w.s0, w.s1, Math.min(1, t * 1.1)) + tl, q = at(t); pts.push([q[0] + Math.cos(d) * size * k, q[1] + Math.sin(d) * size * k]); } P.p(pts, col); };
    band(0.3, cols.shade); band(0.2, cols.covert);
    if (o.bars) for (let i = 1; i <= 4; i++) { const t = i / 4.6, d = lerp(w.s0, w.s1, t) + tl, q = at(t); P.l(q[0] + Math.cos(d) * size * 0.34, q[1] + Math.sin(d) * size * 0.34, q[0] + Math.cos(d) * size * 0.42, q[1] + Math.sin(d) * size * 0.42, Math.max(0.8, size * 0.05), o.bars); }
    for (let i = 1; i <= 6; i++) { const t = i / 6.5, d = lerp(w.s0, w.s1, t) + tl, q = at(t), x = q[0] + Math.cos(d) * size * 0.19, y = q[1] + Math.sin(d) * size * 0.19;
      P.e(x, y, size * 0.065, size * 0.055, cols.covert); P.l(x - size * 0.05, y + size * 0.04, x + size * 0.05, y + size * 0.04, 0.6, o.trim || cols.shade); }
    P.l(sx, sy, E[0], E[1], size * 0.13, cols.covert); P.l(E[0], E[1], Wr[0], Wr[1], size * 0.11, cols.covert);
    P.l(sx, sy - 0.3, E[0], E[1] - 0.3, 0.8, cols.light); P.l(E[0], E[1] - 0.3, Wr[0], Wr[1] - 0.3, 0.7, cols.light);
    if (o.trim) P.e(E[0], E[1], size * 0.06, size * 0.06, o.trim);
    const tp = tips[np - 1] || Wr; return { tx: tp[0], ty: tp[1], tips: tips.slice(0, np) };
  }
  const wingCols = (base, far, light) => { const b = far ? sh(base, -0.24) : base; return { base: b, shade: sh(b, -0.28), line: sh(b, -0.55), light: far ? sh(b, 0.06) : light || sh(base, 0.5), covert: sh(b, far ? 0.02 : 0.1) }; };

  // ---------- a raptor in profile, facing right ----------
  // o: { s, cx, by (body centre), fy (ground), fly, mode, atk, ph, pal, span, gear, crest, bars }
  function bird(P, o) {
    const s = o.s, { cx, by, fy, pal } = o, fly = o.fly, mode = o.mode, atk = o.atk || 0, ph = o.ph || 0, gear = o.gear || 0;
    const hop = fly ? 0 : Math.abs(Math.sin(ph * Math.PI / 2)) * 0.5 * s;
    const B = by - hop, perch = !fly && !atk;
    const hx = cx + (fly ? 8.2 : 7.4) * s + (atk === 1 ? -0.8 * s : atk === 2 ? 0.8 * s : 0), hy = B - (fly ? 2.6 : 4.6) * s, hr = 2.7 * s;
    // tail fan (barred), streaming behind
    G._H.unseen(P.g, (Q) => { const g = P.g; // the breast and the rump, seen from in front or behind
      g.beginPath(); g.ellipse(cx + 2.3 * s, B + 0.1 * s, 5 * s, 4.4 * s, 0.35, 0, 7); Q.strip(1, { t: 2.9 * s * K }, (y) => (gear >= 2 && y < B + 2.4 * s ? pal.metal : sh(pal.belly, y > B + 2 * s ? -0.16 : 0.02)), 1); Q.strip(1, { zp: 1.5 * s * K, mirror: true, t: 0.4 }, (y) => (gear >= 2 && y < B + 2.4 * s ? null : Math.round(y * K) % 3 ? null : pal.streak), 2);
      g.beginPath(); g.ellipse(cx - 2.2 * s, B - 0.2 * s, 6 * s, 4.2 * s, -0.12, 0, 7); Q.strip(0, { t: 2.8 * s * K }, () => sh(pal.body, -0.08), 1); });
    P.m('tail', { zs: 2.2, t: 3.4 * s * K });
    const tx = cx - 6.4 * s, ty = B + (fly ? 0 : 0.8 * s), fan = 5;
    for (let i = 0; i < fan; i++) {
      const a = Math.PI + (fly ? -0.04 : 0.22) + (i - 2) * 0.11 + Math.sin(ph * 1.3 + i) * 0.02, L = (8.2 + (i === 2 ? 0.8 : 0)) * s;
      const ux = Math.cos(a), uy = Math.sin(a), qx = -uy, qy = ux, w2 = 1.2 * s;
      P.p([[tx + qx * w2, ty + qy * w2], [tx + ux * L + qx * w2 * 1.1, ty + uy * L + qy * w2 * 1.1], [tx + ux * (L + 1.1 * s), ty + uy * (L + 1.1 * s)], [tx + ux * L - qx * w2 * 1.1, ty + uy * L - qy * w2 * 1.1], [tx - qx * w2, ty - qy * w2]], i % 2 ? sh(pal.tail, -0.12) : pal.tail);
      for (let b = 0.45; b < 1; b += 0.22) P.l(tx + ux * L * b - qx * w2 * 0.9, ty + uy * L * b - qy * w2 * 0.9, tx + ux * L * b + qx * w2 * 0.9, ty + uy * L * b + qy * w2 * 0.9, 0.7, pal.bar);
    }
    // far wing
    const span = o.span * s;
    P.m('wingF', { root: [cx - 0.4 * s, B - 2.4 * s], out: mode ? 0.95 : 0.3 });
    wing(P, cx - 0.4 * s, B - 2.4 * s, mode, span * (mode ? 0.86 : 0.7), wingCols(pal.wing, true), { n: 8, bars: o.bars ? sh(o.bars, -0.2) : null, tilt: mode ? 0 : 0.32 }); // folded wings lie along the back
    // legs: perched on the ground, tucked back in flight, or thrust forward to strike
    const leg = (x0, y0, x1, y1, near) => {
      const tal = near ? pal.talon : sh(pal.talon, -0.25), pants = near ? pal.belly : sh(pal.belly, -0.2);
      const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], k = at(0.5); P.l(k[0], k[1], x1, y1, 1.5 * s, sh(tal, -0.35)); P.l(k[0] - 0.2 * s, k[1], x1 - 0.2 * s, y1, 0.8 * s, tal);
      P.B.seg(at(-0.1), at(0.52), 2.3 * s, 1.1 * s, pants, near); P.B.tufts([[k[0] - 0.7 * s, k[1] - 0.6 * s, 1.9, 1.7 * s], [k[0] + 0.5 * s, k[1] - 0.5 * s, 1.4, 1.6 * s]], sh(pants, -0.2), 0.6 * s); // feathered thigh over a scaly shank
      return [x1, y1, tal];
    };
    const claws = (x, y, dir, open, tal) => { // three toes forward, one back, black hooked claws
      const cl = '#1a1416';
      for (const [dx, dy] of open ? [[2.4, -0.6], [2.6, 0.8], [1.8, 1.8]] : [[2.2, 0.2], [2, 0.9], [1.4, 1.3]]) { const ex = x + dir * dx * s, ey = y + dy * s; P.l(x, y, ex, ey, 0.75 * s, tal); P.l(ex, ey, ex + dir * 0.5 * s, ey + 0.5 * s, 0.6 * s, cl); }
      P.l(x, y, x - dir * 1.3 * s, y + 0.5 * s, 0.7 * s, tal); P.px(x - dir * 1.6 * s, y + 0.8 * s, cl);
    };
    P.m('legF');
    if (atk) { // talons forward (strike) — the near foot reaches furthest
      const far = leg(cx + 0.5 * s, B + 3 * s, cx + (atk === 2 ? 8 : 5.8) * s, B + (atk === 2 ? 6.2 : 5.2) * s, false); claws(far[0], far[1], 1, atk === 1, far[2]);
    } else if (fly) { const far = leg(cx - 0.6 * s, B + 3.2 * s, cx - 4.2 * s, B + 5 * s, false); claws(far[0], far[1], 1, false, far[2]); }
    else { const far = leg(cx + 0.2 * s, B + 3.4 * s, cx + 0.8 * s, fy - 0.6 * s, false); claws(far[0], far[1], 1, false, far[2]); }
    // body
    P.m('body', { zs: 0.95 }); const V = P.B; V.vol(cx - 2.2 * s, B - 0.2 * s, 6 * s, 4.2 * s, -0.12, pal.body, { lo: -0.34, hi: 0.12 }); // rump and back
    V.er(cx + 2.4 * s, B + 0.4 * s, 5.4 * s, 4.7 * s, 0.35, sh(pal.belly, -0.34)); V.vol(cx + 2.3 * s, B + 0.1 * s, 4.9 * s, 4.2 * s, 0.35, pal.belly, { lo: -0.18, hi: 0.18 }); // the deep keel of the breast
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r === 2 ? 1 : 0); i++) { const x = cx + (0.2 + i * 1.7 + (r % 2) * 0.8) * s, y = B + (-0.6 + r * 1.6) * s; P.l(x - 0.6 * s, y, x, y + 0.7 * s, 0.6, pal.streak); P.l(x, y + 0.7 * s, x + 0.6 * s, y, 0.6, pal.streak); } // scalloped breast feathers
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) P.e(cx - 4 * s + i * 2.2 * s + r * 1.1 * s, B - 2.6 * s + r * 1.5 * s, 1.2 * s, 0.8 * s, sh(pal.body, 0.1 - r * 0.08)); // back coverts
    // gear: saddle / barding
    if (gear >= 1) {
      P.p([[cx - 3.2 * s, B - 3.6 * s], [cx + 2.6 * s, B - 3.9 * s], [cx + 3 * s, B - 1.8 * s], [cx - 3.4 * s, B - 1.4 * s]], pal.saddle);
      P.l(cx - 3.2 * s, B - 1.5 * s, cx + 3 * s, B - 1.9 * s, 0.7 * s, gear >= 2 ? GOLD : sh(pal.saddle, 0.25)); // trim
      P.l(cx + 0.2 * s, B - 1.6 * s, cx + 0.8 * s, B + 3.8 * s, 0.8 * s, sh(pal.saddle, -0.3)); // girth strap
    }
    if (gear >= 2) { // chest plate and a chanfron
      P.p([[cx + 4.4 * s, B - 1.6 * s], [cx + 7 * s, B - 0.6 * s], [cx + 6.6 * s, B + 2.4 * s], [cx + 4 * s, B + 2.6 * s]], pal.metal);
      P.l(cx + 4.6 * s, B - 1.2 * s, cx + 6.8 * s, B - 0.3 * s, 0.6, '#ffffff');
    }
    // perched near leg in front of the body
    P.m('legN');
    if (!atk && !fly) { const nr = leg(cx + 2 * s, B + 3.6 * s, cx + 2.8 * s, fy - 0.6 * s, true); claws(nr[0], nr[1], 1, false, nr[2]); }
    else if (fly && !atk) { const nr = leg(cx + 0.6 * s, B + 3.4 * s, cx - 3 * s, B + 5.6 * s, true); claws(nr[0], nr[1], 1, false, nr[2]); }
    else { const nr = leg(cx + 1.4 * s, B + 3.2 * s, cx + (atk === 2 ? 9 : 7) * s, B + (atk === 2 ? 5.4 : 4.4) * s, true); claws(nr[0], nr[1], 1, atk === 1, nr[2]); }
    // neck and head: a raptor's flat crown, heavy brow, hooked beak
    P.m('neck', { zs: 1 });
    V.seg([cx + 3.4 * s, B - 1.2 * s], [hx - 0.8 * s, hy + 0.8 * s], 3.4 * s, 2.2 * s, pal.neck, true);
    V.tufts([[cx + 3.4 * s, B + 0.4 * s, 1.6, 2 * s], [cx + 5 * s, B + 0.1 * s, 1.3, 1.9 * s], [cx + 6.2 * s, B - 0.9 * s, 1, 1.7 * s], [cx + 1.6 * s, B - 0.6 * s, 2, 2 * s]], sh(pal.neck, -0.06), 0.9 * s); // the ruff, ragged over the breast
    if (o.collar) { P.m('neck', { zs: 1.08, zp: 0.4 }); o.collar({ n0: [cx + 3.4 * s, B - 1.2 * s], r0: 3.4 * s, n1: [hx - 0.8 * s, hy + 0.8 * s], r1: 2.2 * s }); } // (round the neck, under the head and the near wing)
    P.m('head', { zs: 1 }); V.vol(hx, hy, hr, hr * 0.92, 0, pal.head, { lo: -0.28, hi: 0.2 }); V.vol(hx + 0.4 * s, hy + 0.9 * s, hr * 0.62, hr * 0.5, 0.1, sh(pal.head, 0.06), { lo: -0.16, hi: 0 }); // cheek
    if (o.crest) for (let i = o.crest - 1; i >= 0; i--) { // the crest: long feathers laid back over the nape, each tapering to its own tip, a dark edge between them
      const a = -2.86 - i * 0.17, L = (4.9 - i * 0.45) * s, x0 = hx - (0.5 + i * 0.42) * s, y0 = hy - (2 - i * 0.42) * s, ux = Math.cos(a), uy = Math.sin(a), qx = -uy, qy = ux, tip = [x0 + ux * L, y0 + uy * L - 0.7 * s], f = (w) => [[x0 + qx * w, y0 + qy * w], [x0 + ux * L * 0.55 + qx * w, y0 + uy * L * 0.55 + qy * w], tip, [x0 + ux * L * 0.55 - qx * w, y0 + uy * L * 0.55 - qy * w], [x0 - qx * w, y0 - qy * w]];
      P.p(f(1.05 * s), sh(pal.crest, -0.45)); P.p(f(0.72 * s), i % 2 ? sh(pal.crest, -0.12) : pal.crest); P.l(x0, y0, x0 + ux * L * 0.6, y0 + uy * L * 0.6, 0.45, sh(pal.crest, 0.35)); }
    P.p([[hx - 1 * s, hy - 1.5 * s], [hx + 2.4 * s, hy - 1.3 * s], [hx + 1.8 * s, hy - 0.6 * s], [hx - 0.6 * s, hy - 0.7 * s]], sh(pal.head, -0.38)); // brow ridge
    const open = atk === 1 && o.screech;
    P.e(hx + 2.4 * s, hy - 0.2 * s, 1 * s, 1 * s, pal.cere); // cere
    P.p([[hx + 2.2 * s, hy - 1.1 * s], [hx + 4.6 * s, hy - 0.9 * s], [hx + 5.8 * s, hy + 0.2 * s], [hx + 5.5 * s, hy + 1.6 * s], [hx + 4.8 * s, hy + 1 * s], [hx + 2.4 * s, hy + (open ? 0.2 : 1) * s]], pal.beak); // upper beak with its hook
    P.p([[hx + 4.9 * s, hy + 0.4 * s], [hx + 5.8 * s, hy + 0.3 * s], [hx + 5.5 * s, hy + 1.6 * s]], '#3a3434'); // dark tip
    P.p([[hx + 2.3 * s, hy + (open ? 1.2 : 1) * s], [hx + 4.4 * s, hy + (open ? 2.4 : 1.4) * s], [hx + 2.6 * s, hy + (open ? 2.2 : 1.7) * s]], sh(pal.beak, -0.2)); // lower beak
    P.l(hx + 2.2 * s, hy + 0.9 * s, hx + 4.6 * s, hy + 1.1 * s, 0.5, sh(pal.beak, -0.5)); // gape
    if (gear >= 2) { P.p([[hx - 0.6 * s, hy - 1.9 * s], [hx + 2.2 * s, hy - 1.6 * s], [hx + 2.6 * s, hy - 0.4 * s], [hx + 0.2 * s, hy - 0.6 * s]], pal.metal); P.px(hx + 1 * s, hy - 1.4 * s, '#ffffff'); } // chanfron
    // near wing: last of the bird. A rider's cloak and quiver go behind it, the rider over it (o.late: rider() draws it in between)
    const nearWing = () => { P.m('wingN', { root: [cx + 0.6 * s, B - 2.7 * s], out: mode ? 0.95 : 0.3 });
      return wing(P, cx + 0.6 * s, B - 2.7 * s, mode, span * (mode ? 1 : 0.8), wingCols(pal.wing, false, pal.wingLight), { n: 10, trim: gear >= 2 ? GOLD : null, bars: o.bars || null, tilt: mode ? 0 : 0.32 }); };
    if (!o.late) nearWing();
    return { hx, hy, hr, eye: [hx + 0.9 * s, hy - 0.6 * s], seat: [cx - 0.4 * s, B - 3.9 * s], nearWing, B };
  }

  // ---------- an elf rider in the saddle (facing right) ----------
  // o: { r, T, fly, atk, ph, weapon: 'bow' | 'lance', cols }
  function rider(P, X, Y, o) {
    const r = o.r, T = o.T, C = o.cols, atk = o.atk || 0, flut = Math.sin((o.ph || 0) * 1.7) * 0.6 * r + (o.fly ? 0.6 * r : 0);
    const lean = o.foot ? 0.06 : o.fly ? 0.32 : 0.18, sx = X + 6 * lean * r, sy = Y - 6 * r; // (o.foot: standing on the ground, thrown from a fallen mount)
    const B = P.B, OUT = (q) => sh(q, -0.62);
    const side = (z, o) => Object.assign({ z: z < 0 ? -0.01 : 0.01, zp: Math.abs(z) * r * K }, o); // (how far to either side, whatever the mount's girth)
    G._H.unseen(P.g, (Q) => { // the chest and the face, and a pair of eyes, seen from in front
      const g = P.g, hx = sx + 0.9 * r, hy = sy - 2.4 * r, X1 = hx + 2.5 * r, at = (z, t) => ({ zp: z * r * K, mirror: true, t }), skin = sh(C.skin, 0.06), ey = Math.round((hy - 0.2 * r) * K) / K;
      g.beginPath(); [[X - 1.6 * r, Y - 1 * r], [sx - 2 * r, sy + 0.6 * r], [sx + 2.1 * r, sy + 0.6 * r], [X + 1.8 * r, Y - 1.2 * r], [X + 2.1 * r, Y + 0.8 * r], [X - 1.6 * r, Y + 0.8 * r]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      Q.strip(1, { t: 1.5 * r * K }, (y) => (y > Y - 2 * r && y < Y - 1 * r ? C.belt : T >= 2 && y < Y - 2 * r ? C.metal : sh(C.cloth, 0.05)));
      for (let y = ey - 1.2 * r; y < hy + 2.1 * r; y += 1 / K) Q.dot({ t: (Math.abs(y - ey) < 0.6 / K ? 0.55 : 1.4) * r * K }, X1, y, 1, 1, skin);
      Q.dot(at(0.8, 0.3), X1, ey, 1, 1, '#140c10'); Q.dot(at(0.8 + 0.95 / (r * K), 0.35), X1, ey, 1, 1, '#ffffff'); Q.dot(at(0.8 + 1.95 / (r * K), 0.3), X1, ey, 1, 1, skin); });
    // back to front: the far arm with the bow it holds out (string drawn), a far leg, cloak and quiver, the near wing or leg, the
    // trunk, the head, the near arm with what it holds
    const armTo = (a, b, w, col, near) => { const e = B.ik(a, b, 3.2 * r, 3.1 * r, b[1] < a[1] - 2 * r && b[0] < a[0] ? 1 : -1); if (near) { B.cap(a, e, w + 0.4 * r, w + 0.3 * r, OUT(col)); B.cap(e, b, w + 0.3 * r, w + 0.1 * r, OUT(col)); } B.seg(a, e, w, w * 0.9, col, near); B.seg(e, b, w * 0.9, w * 0.72, T >= 2 && near ? C.metal : sh(col, -0.08), near); P.e(b[0], b[1], 0.85 * r, 0.8 * r, near ? C.skin : sh(C.skin, -0.2)); if (near && T >= 2) B.vol(a[0], a[1] - 0.2 * r, 1.45 * r, 1.15 * r, 0.15, C.metal, { lo: -0.4, hi: 0.35 }); };
    const armN = () => P.m('armN', side(2.3)), wpn = () => P.m('weaponN', side(2.4, { t: 0.9 }));
    const isBow = o.weapon === 'bow' && !o.empty;
    const draw = atk === 1, bowX = draw ? sx + 6.2 * r : sx + 4.6 * r, bowY = draw ? sy + 0.2 * r : sy + 2.2 * r, bh = 4.8 * r;
    const wood = T >= 3 ? '#f0e0a0' : T >= 2 ? '#c8a060' : '#7a4a24';
    const ang = draw ? 0 : 0.5; // the bow stands upright when drawn, slants when held
    const tipU = [bowX + Math.cos(-1.05) * 1.6 * r - Math.sin(ang) * Math.sin(-1.05) * bh, bowY + Math.sin(-1.05) * bh * Math.cos(ang)], tipD = [bowX + Math.cos(1.05) * 1.6 * r - Math.sin(ang) * Math.sin(1.05) * bh, bowY + Math.sin(1.05) * bh * Math.cos(ang)];
    const bowWood = () => {
      for (let i = -6; i < 6; i++) { const a1 = (i / 6) * 1.05, a2 = ((i + 1) / 6) * 1.05;
        const p1 = [bowX + Math.cos(a1) * 1.6 * r - Math.sin(ang) * Math.sin(a1) * bh, bowY + Math.sin(a1) * bh * Math.cos(ang)], p2 = [bowX + Math.cos(a2) * 1.6 * r - Math.sin(ang) * Math.sin(a2) * bh, bowY + Math.sin(a2) * bh * Math.cos(ang)];
        P.l(p1[0], p1[1], p2[0], p2[1], 0.9 * r, wood); }
      if (T >= 2) { P.px(tipU[0], tipU[1], SILVER); P.px(tipD[0], tipD[1], SILVER); }
    };
    // seen a little from the front: the near shoulder (fs) sits back on the trunk, the far one (fb) at its front edge, behind it
    const fs = [sx - 0.9 * r, sy + 1 * r], fb = [sx + 1.5 * r, sy + 1 * r], lance = !isBow && !o.empty, nock = draw ? [sx + 1.9 * r, sy + 0.4 * r] : [bowX - 0.4 * r, bowY];
    const la = atk === 1 ? -0.05 : atk === 2 ? 0.06 : -0.62, gx = sx + (2.2 + (atk === 2 ? 2.2 : 0)) * r, gy = sy + 1.9 * r; // (the lance: its slant, the near hand on it)
    const farH = isBow ? [bowX, bowY] : lance && o.foot ? [gx + Math.cos(la) * 3 * r, gy + Math.sin(la) * 3 * r] : o.empty && atk ? [sx + (atk === 1 ? 5 : 2.6) * r, sy + (atk === 1 ? 2.4 : 4.6) * r] : [sx + 3.5 * r, sy + 3.9 * r];
    if (isBow) { P.m('weaponF', side(-1.6, { t: 0.9 })); bowWood(); P.l(tipU[0], tipU[1], nock[0], nock[1], 0.4, '#e8e0d0'); P.l(nock[0], nock[1], tipD[0], tipD[1], 0.4, '#e8e0d0'); if (draw) { P.l(nock[0], nock[1], bowX + 2.6 * r, bowY, 0.6, '#d8c8a0'); P.px(bowX + 2.8 * r, bowY, SILVER); } }
    P.m('armF', side(-2)); armTo(fb, farH, 0.85 * r, sh(C.cloth, -0.18), false);
    if (o.farLeg) o.farLeg(); else if (o.under && !o.fly) o.under(); // (a folded wing lies along the bird's back, under the cloak; a spread one is nearer you than the cloak)
    // cloak streaming back in three folds
    P.m('cape', { zs: 3, t: 1.9 * r * K });
    P.p([[sx - 0.6 * r, sy - 0.2 * r], [sx - 7.4 * r, sy + 1.6 * r + flut], [sx - 6.6 * r, sy + 3.4 * r + flut], [sx - 7 * r, sy + 5 * r + flut * 0.7], [X - 1.4 * r, Y - 0.4 * r]], sh(C.cloak, -0.3));
    P.p([[sx - 0.8 * r, sy], [sx - 7 * r, sy + 1.8 * r + flut], [sx - 6.2 * r, sy + 3.2 * r + flut], [X - 1.2 * r, Y - 2.6 * r]], C.cloak); P.l(sx - 1 * r, sy + 0.1 * r, sx - 6.6 * r, sy + 1.9 * r + flut, 0.8, sh(C.cloak, 0.35)); P.l(sx - 1.2 * r, sy + 1.8 * r, sx - 6 * r, sy + 3.5 * r + flut, 0.7, sh(C.cloak, -0.45));
    if (o.weapon === 'bow') { P.m('pack', { zs: 1 }); const q0 = [sx - 2.6 * r, sy - 0.8 * r], q1 = [X - 1.9 * r, Y - 1.2 * r]; for (let i = 0; i < 3; i++) { P.l(q0[0] - i * 0.7 * r, q0[1], q0[0] - (0.7 + i * 0.8) * r, q0[1] - 2.2 * r, 0.6, '#c8a870'); P.px(q0[0] - (0.7 + i * 0.8) * r, q0[1] - 2.4 * r, T >= 3 ? GOLD : '#f4f0e4'); } B.cap(q0, q1, 1.45 * r, 1.15 * r, '#2a1a10'); B.seg(q0, q1, 1.1 * r, 0.85 * r, '#8a5a34', true); } // quiver
    if (o.under && (o.farLeg || o.fly)) o.under();
    // near leg: thigh forward along the bird's back, shin down its side, boot in the stirrup
    if (!o.foot) { P.m('legN', side(3.1, { mirror: true })); const h0 = [X, Y - 0.1 * r], kn = [X + 2.9 * r, Y + 0.6 * r], an = [X + 1.9 * r, Y + 3.4 * r]; B.cap(h0, kn, 1.75 * r, 1.5 * r, OUT(C.pants)); B.cap(kn, an, 1.5 * r, 1.3 * r, OUT(C.pants)); B.seg(h0, kn, 1.4 * r, 1.15 * r, C.pants, true); B.seg(kn, an, 1.1 * r, 0.9 * r, C.boots, true); B.vol(an[0] + 0.8 * r, an[1] + 0.5 * r, 1.7 * r, 0.8 * r, 0, C.boots, { lo: -0.35, hi: 0.2 });
      if (T >= 2) B.vol(kn[0] - 0.1 * r, kn[1] + 0.2 * r, 1.1 * r, 1 * r, 0, C.metal, { lo: -0.35, hi: 0.3 }); } // knee guard
    // torso: a lean chest over a belted waist, the tunic's skirt below it
    P.m('torso', { zs: 1.25 }); const mid = [(X + sx) / 2, (Y + sy) / 2]; B.cap([X + 0.2 * r, Y - 0.6 * r], [sx + 0.1 * r, sy + 1.6 * r], 1.9 * r, 2.3 * r, OUT(C.cloth));
    P.p([[X - 1.5 * r, Y - 1.4 * r], [X + 1.7 * r, Y - 1.4 * r], [X + 2.2 * r, Y + 0.9 * r], [X + 0.4 * r, Y + 0.4 * r], [X - 1.7 * r, Y + 1 * r]], sh(C.cloth, -0.16)); B.vol(mid[0], mid[1] + 0.6 * r, 1.65 * r, 1.9 * r, 0.1, C.cloth, { lo: -0.32, hi: 0.1 }); B.vol(sx + 0.1 * r, sy + 1.5 * r, 2 * r, 2 * r, 0.1, C.cloth, { lo: -0.3, hi: 0.18 });
    if (T >= 2) { B.vol(sx + 0.3 * r, sy + 1.9 * r, 1.9 * r, 2 * r, 0.1, C.metal, { lo: -0.38, hi: 0.3 }); P.l(sx + 0.9 * r, sy + 0.4 * r, sx + 0.8 * r, sy + 3.4 * r, 0.6, sh(C.metal, -0.4)); if (T >= 3) P.l(sx - 1.2 * r, sy + 3.2 * r, sx + 2 * r, sy + 3.2 * r, 0.7, GOLD); }
    P.l(X - 1.4 * r, Y - 1.4 * r, X + 1.8 * r, Y - 1.5 * r, 1 * r, C.belt); P.px(X + 1 * r, Y - 1.5 * r, GOLD);
    // head: long hair blowing back, a fine-boned face, the swept ear
    const hx = sx + 0.9 * r, hy = sy - 2.4 * r, hr = 2.15 * r, hdk = sh(C.hair, -0.28); P.m('head', { zs: 1 }); B.cap([sx + 0.2 * r, sy + 0.4 * r], [hx - 0.2 * r, hy + 1.2 * r], 0.9 * r, 0.85 * r, sh(C.skin, -0.3));
    P.p([[hx - 0.6 * r, hy - 2 * r], [hx - 3.2 * r, hy - 0.6 * r], [hx - 6.2 * r, hy + 1.4 * r + flut * 0.6], [hx - 4.4 * r, hy + 1.6 * r + flut * 0.4], [hx - 4.6 * r, hy + 3 * r + flut * 0.4], [hx - 1.4 * r, hy + 2 * r]], hdk); P.l(hx - 1.4 * r, hy - 1.2 * r, hx - 5.4 * r, hy + 1.2 * r + flut * 0.6, 0.9 * r, C.hair); P.l(hx - 1.4 * r, hy + 0.4 * r, hx - 4 * r, hy + 2 * r + flut * 0.4, 0.8 * r, C.hair);
    B.er(hx - 0.2 * r, hy - 0.1 * r, hr * 1.12, hr * 1.12, 0, hdk); B.vol(hx + 0.35 * r, hy + 0.25 * r, hr * 0.86, hr * 0.92, 0, C.skin, { lo: -0.26, hi: 0.16 }); P.e(hx + 0.8 * r, hy + 1.6 * r, 0.9 * r, 0.6 * r, C.skin); // face and chin
    P.p([[hx - 1.9 * r, hy + 0.4 * r], [hx - 1.6 * r, hy - 1.7 * r], [hx + 0.2 * r, hy - 2.4 * r], [hx + 1.9 * r, hy - 1.5 * r], [hx + 1.8 * r, hy - 0.8 * r], [hx + 0.6 * r, hy - 1.1 * r], [hx - 0.3 * r, hy - 0.4 * r], [hx - 0.8 * r, hy + 1.5 * r]], C.hair); P.l(hx - 1 * r, hy - 1.6 * r, hx + 0.9 * r, hy - 1.7 * r, 0.7, sh(C.hair, 0.4)); // parted hair
    P.m('ear', { z: 0, zp: 2.1 * r * K, t: 0.6 }); P.p([[hx - 0.2 * r, hy - 0.1 * r], [hx - 3.4 * r, hy - 2.1 * r], [hx - 0.7 * r, hy + 1.1 * r]], sh(C.skin, -0.3)); P.p([[hx - 0.3 * r, hy - 0.1 * r], [hx - 2.8 * r, hy - 1.7 * r], [hx - 0.7 * r, hy + 0.7 * r]], C.skin); // the long elf ear
    P.m('hat', { zs: T >= 3 ? 1.5 : 30, t: 2.1 * r * K });
    if (T === 2) { P.l(hx - 1.7 * r, hy - 1 * r, hx + 1.9 * r, hy - 1.1 * r, 0.8 * r, C.metal); P.px(hx + 1.2 * r, hy - 1.2 * r, '#9affc8'); } // circlet with a leaf-green gem
    if (T >= 3) { // a gilt winged helm: close over the crown, two short feathers laid back from the temple
      P.p([[hx - 0.9 * r, hy - 1.6 * r], [hx - 4.4 * r, hy - 3.6 * r], [hx - 3.8 * r, hy - 2.4 * r], [hx - 4.2 * r, hy - 1.9 * r], [hx - 1.2 * r, hy - 0.5 * r]], '#c8c2b4'); P.p([[hx - 0.9 * r, hy - 1.6 * r], [hx - 4 * r, hy - 3.3 * r], [hx - 1.4 * r, hy - 1 * r]], '#fffaf0');
      P.p([[hx - hr * 1.05, hy - 0.3 * r], [hx - hr * 0.95, hy - hr * 0.95], [hx - hr * 0.1, hy - hr * 1.35], [hx + hr * 0.75, hy - hr * 1.05], [hx + hr * 1.08, hy - hr * 0.4], [hx + hr * 0.4, hy - hr * 0.5], [hx - hr * 0.4, hy - hr * 0.15]], sh(C.metal, -0.2)); B.vol(hx - 0.2 * r, hy - 1.75 * r, 1.7 * r, 1 * r, 0, C.metal, { lo: -0.1, hi: 0.3 }); P.l(hx - 1.4 * r, hy - 0.6 * r, hx + 2.2 * r, hy - 1 * r, 0.7, GOLD); }
    P.m('nose', { t: 0.5 }); P.px(hx + hr * 1.02, hy + 0.5 * r, sh(C.skin, -0.12)); P.px(hx + 1.2 * r, hy + 1.6 * r, sh(C.skin, -0.45)); // nose, mouth
    // arms and weapon
    let top = hy - hr * (T >= 3 ? 1.9 : 1.4);
    armN(); const rest = [sx + 2.5 * r, sy + 3.9 * r]; // (at the reins, or before the belt)
    if (o.empty) armTo(fs, atk === 1 ? [sx - 2.6 * r, sy - 2.8 * r] : atk === 2 ? [sx + 5 * r, sy + 1 * r] : rest, 1 * r, C.cloth, true); // bare-handed
    else if (o.weapon === 'bow') {
      armTo(fs, draw ? nock : atk === 2 ? [sx + 0.8 * r, sy + 1.4 * r] : rest, 1 * r, C.cloth, true); // the hand at the string
      top = Math.min(top, tipU[1]);
    } else { // lance with a pennant
      const ang = la, len = (T >= 3 ? 17 : 15) * r;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const bx = gx - ux * 4 * r, by2 = gy - uy * 4 * r, tx = gx + ux * len, ty = gy + uy * len;
      wpn(); P.l(bx, by2, tx, ty, 0.95 * r, T >= 3 ? '#e8d8a8' : '#8a6a40'); P.l(gx - ux * 0.6 * r, gy - uy * 0.6 * r, gx + ux * 1.2 * r, gy + uy * 1.2 * r, 1.6 * r, T >= 2 ? C.metal : '#6a4a28'); // grip guard
      P.p([[tx, ty], [tx + ux * 3.2 * r, ty + uy * 3.2 * r], [tx - uy * 0.9 * r, ty + ux * 0.9 * r]], SILVER); P.p([[tx, ty], [tx + ux * 3.2 * r, ty + uy * 3.2 * r], [tx + uy * 0.9 * r, ty - ux * 0.9 * r]], SILVER_D); // leaf blade
      const pk = 0.32, px0 = bx + (tx - bx) * (1 - pk), py0 = by2 + (ty - by2) * (1 - pk), wv = Math.sin((o.ph || 0) * 2) * 0.8 * r;
      P.p([[px0, py0], [px0 - ux * 3.6 * r + uy * 0.2, py0 - uy * 3.6 * r - 2.6 * r + wv], [px0 - ux * 5.4 * r, py0 - uy * 5.4 * r - 1 * r + wv], [px0 - ux * 0.6 * r, py0 - uy * 0.6 * r + 1.2 * r]], C.pennant); // pennant
      if (T >= 2) P.l(px0, py0, px0 - ux * 4.4 * r, py0 - uy * 4.4 * r - 1.8 * r + wv, 0.5, GOLD);
      armN(); armTo(fs, [gx, gy], 1.05 * r, C.cloth, true); // the hand over the haft
      top = Math.min(top, ty - 1 * r, py0 - 3 * r);
    }
    return { hx, hy, hr, eye: [hx + hr * 0.12, hy - 0.2 * r], top, rein: isBow ? (draw ? null : rest) : farH };
  }

  // ---------- palettes ----------
  const HAWK = [
    { body: '#8a5a32', belly: '#ecdcbc', streak: '#a87a4a', wing: '#7a4e2c', wingLight: '#e8d0a8', neck: '#8e6038', head: '#946640', tail: '#b4582e', bar: '#5a2e18', beak: '#d8c060', cere: '#f0c840', talon: '#e8c040', saddle: '#5a3a22', metal: SILVER, crest: '#6a4428' },
    { body: '#7e5230', belly: '#ecdcbc', streak: '#a07040', wing: '#70482a', wingLight: '#f0dcb4', neck: '#86583a', head: '#8c6040', tail: '#b85c30', bar: '#4e2814', beak: '#d8c060', cere: '#f0c840', talon: '#e8c040', saddle: '#2f5a3a', metal: SILVER, crest: '#6a4428' },
    { body: '#c8ccd4', belly: '#f8f8f6', streak: '#8a909c', wing: '#b4bac6', wingLight: '#ffffff', neck: '#d2d6de', head: '#e2e6ec', tail: '#d0d4dc', bar: '#6a7080', beak: '#e8d070', cere: '#f4d860', talon: '#f0d050', saddle: '#2a5a48', metal: '#e8eef6', crest: '#a8b0bc' },
  ];
  const EAGLE = [
    { body: '#5a3a22', belly: '#6c4a2c', streak: '#4a2e18', wing: '#4c321e', wingLight: '#c8a068', neck: '#b88a44', head: '#c89a4a', tail: '#5a4028', bar: '#2e1e10', beak: '#e0c050', cere: '#f0c840', talon: '#e8c040', saddle: '#4a2e1a', metal: SILVER, crest: '#d0a050' },
    { body: '#52361f', belly: '#664428', streak: '#44291a', wing: '#462e1c', wingLight: '#d8b070', neck: '#c49448', head: '#d4a650', tail: '#56402a', bar: '#2a1a0e', beak: '#e0c050', cere: '#f0c840', talon: '#e8c040', saddle: '#24486a', metal: SILVER, crest: '#e0b860' },
    { body: '#3e2a1a', belly: '#4e3420', streak: '#2e1e12', wing: '#3a2818', wingLight: '#ffffff', neck: '#f4f2ea', head: '#fbfaf4', tail: '#f2f0e8', bar: '#c8c4b8', beak: '#f0cc40', cere: '#f4d040', talon: '#f0d040', saddle: '#1e3e6a', metal: '#f0e2a8', crest: '#ffffff' },
  ];
  const ROC = [
    { body: '#6a4a2c', belly: '#8a6640', streak: '#4e3420', wing: '#5c3e24', wingLight: '#d8b478', neck: '#b8873e', head: '#c8964a', tail: '#5e4226', bar: '#3a2614', beak: '#d8c06a', cere: '#e8c860', talon: '#d8b040', saddle: '#5a3a22', metal: GOLD, crest: '#c8964a' },
    { body: '#64462a', belly: '#86623e', streak: '#4a321e', wing: '#563a22', wingLight: '#e8c488', neck: '#cc9a46', head: '#dcaa52', tail: '#5a4026', bar: '#3a2614', beak: '#e0c46a', cere: '#ecc860', talon: '#dcb440', saddle: '#2e5a3a', metal: GOLD, crest: '#f0c050' },
    { body: '#4a4c5a', belly: '#6a6e80', streak: '#383a46', wing: '#40424e', wingLight: '#f0f6ff', neck: '#dde2ea', head: '#eef1f6', tail: '#3e404c', bar: '#e8eef6', beak: '#f0d070', cere: '#f4d660', talon: '#f0cc40', saddle: '#2a3e6a', metal: GOLD, crest: '#bfe4ff' },
  ];
  const ELF = [
    { skin: '#f0caa0', hair: '#f0e08a', cloth: '#3f8a5a', cloak: '#2f6a46', pants: '#2f5a3a', boots: '#4a3220', belt: '#5a3a20', metal: SILVER, pennant: '#4cc05a' },
    { skin: '#f0caa0', hair: '#f4e8a0', cloth: '#2f6a4a', cloak: '#245a40', pants: '#24402f', boots: '#3a2818', belt: '#4a3018', metal: SILVER, pennant: '#4cc05a' },
    { skin: '#f2d0aa', hair: '#f8f0c8', cloth: '#f2efe4', cloak: '#2e8a5e', pants: '#3a6a52', boots: '#3a2a1a', belt: '#a87a1c', metal: '#f0e2a8', pennant: '#ffffff' },
  ];
  const KNIGHT = [
    { skin: '#ecc8a0', hair: '#e8ecf0', cloth: '#2a5a7a', cloak: '#1e4460', pants: '#22405a', boots: '#3a2a1a', belt: '#4a3018', metal: SILVER, pennant: '#4cc05a' },
    { skin: '#ecc8a0', hair: '#eef2f6', cloth: '#24507a', cloak: '#1a3e62', pants: '#1e3a56', boots: '#2e2216', belt: '#3a2614', metal: '#dfe6ee', pennant: '#3d8bff' },
    { skin: '#efcfa8', hair: '#ffffff', cloth: '#f4f0e2', cloak: '#1e4a8a', pants: '#2a4a7a', boots: '#2e2216', belt: GOLD_D, metal: '#f2e4aa', pennant: '#ffffff' },
  ];

  // (the roc's rider: silver and gold; painted for every side in js/eight/plumage8.js rocman and js/eight/folk3.js, here only for his size)
  const SWORDS = [
    { skin: '#f0cba2', hair: '#f1e4b8', cloth: '#e9e4d6', cloak: '#1f6f86', pants: '#d8d2c2', boots: '#4a3422', belt: GOLD, metal: '#cfd8e4' },
    { skin: '#f0cba2', hair: '#f4e9c2', cloth: '#efeadd', cloak: '#1f5c92', pants: '#dcd8cc', boots: '#3e2c1e', belt: GOLD, metal: '#d8e1ec' },
    { skin: '#f2d0aa', hair: '#f8efcc', cloth: '#f6f2e6', cloak: '#2a4694', pants: '#e4e2da', boots: '#3a2c22', belt: GOLD, metal: '#e8eef6' },
  ];

  // ---------- generators ----------
  function rideGen(kind) {
    return (pose, T) => {
      const knight = kind === 'eagle', s = knight ? [1.22, 1.3, 1.38][T - 1] : [1.02, 1.08, 1.14][T - 1], r = knight ? 1.12 : 1.04;
      const W = 76 * s, H = 72 * s, [c, g, P] = cv(W, H);
      const fly = !!pose.wing, mode = fly ? pose.wing : 0, atk = pose.atk || 0, ph = pose.walk || 0;
      const cx = W * 0.5, fy = H - 12 * s, by = fly ? fy - 15 * s - (mode === 1 ? 1.2 : -0.8) * s : fy - 9.6 * s;
      const pal = (knight ? EAGLE : HAWK)[T - 1], cols = (knight ? KNIGHT : ELF)[T - 1];
      const b = bird(P, { s, cx, by, fy, fly, mode, atk: knight ? atk : 0, ph, pal, span: knight ? [18, 19.5, 21][T - 1] : [16, 17, 18.5][T - 1], gear: Math.min(2, T - 1 + (knight ? 1 : 0)), crest: knight && T >= 2 ? T : 0, bars: knight && T >= 3 ? '#ffffff' : null, screech: !knight, late: !pose.unarmed });
      const rd = pose.unarmed ? null : rider(P, b.seat[0], b.seat[1], { under: b.nearWing, r, T, fly, atk: knight ? atk : atk, ph, weapon: knight ? 'lance' : 'bow', cols });
      // reins from the rider's hand to the beak
      if (rd) { P.m('flat', { t: 0.5 }); const [hx0, hy0] = rd.rein || [b.seat[0] + (fly ? 2.4 : 1.6) * r, b.seat[1] - 2.6 * r], n = 8; for (let i = 0; i <= n; i++) { const t = i / n, x = hx0 + (b.hx + 2.6 * s - hx0) * t, y = hy0 + (b.hy + 0.6 * s - hy0) * t + Math.sin(t * Math.PI) * 1.2; P.px(x, y, T >= 3 ? GOLD : '#4a2c16'); } }
      G._H.seal(c); A.finish(c, { seed: (knight ? 501 : 401) + T * 7 + ph * 3 + mode * 5 + atk * 11, noise: 0.06, outline: '#140c10' });
      eye2(c, b.eye[0], b.eye[1], '#f4d040', '#140c10'); // the bird's fierce yellow eye
      if (rd) eye2(c, rd.eye[0], rd.eye[1]);
      if (knight && T >= 3) glow(c, b.hx, b.hy - 1 * s, 3 * s, '#fff6d0', 0.2);
      const topY = Math.min(rd ? rd.top : b.hy - b.hr, b.hy - b.hr);
      const fx = rd ? (rd.hx + b.hx) / 2 : b.hx, fyy = rd ? (rd.hy + b.hy) / 2 : b.hy;
      return { c, ax: cx * K, ay: fy * K, h: (fy - topY) * K, face: { x: fx * K, y: fyy * K, r: Math.max(5 * s, Math.hypot((rd ? rd.hx : b.hx) - b.hx, (rd ? rd.hy : b.hy) - b.hy) / 2 + 3 * s) * K } };
    };
  }
  // a rider on foot (hidden units): thrown from a dead hawk / eagle, the same elf, bow or lance, striding on the ground
  function footGen(kind) {
    return (pose, T) => {
      const knight = kind === 'eagle', roc = kind === 'roc', r = roc ? 1.2 : knight ? 1.12 : 1.04, W = 50 * r, H = 44 * r, [c, g, P] = cv(W, H);
      const atk = pose.atk || 0, ph = pose.walk || 0, st = atk ? (atk === 2 ? 1.2 : -0.4) * r : Math.sin(ph * Math.PI / 2) * 1.7 * r;
      const GA = G.Gait && G.Gait.two(pose, { k: K, A: 4.8 * r, up: 2.4 * r, leg: 7.6 * r, bob: 0.9 * r, n: 0.2 * r, f: 0.6 * r, L: 3.4 * r, fc: 0.7 * r, kind: 'boot' }), cx = W * 0.36, fy = H - 3 * r, X = cx, Y = fy - 8.6 * r + (GA ? 0.6 * r - GA.bob : atk ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.4 * r);
      const cols = (roc ? SWORDS : knight ? KNIGHT : ELF)[T - 1];
      const leg = (o, q, near) => { const V = P.B, pc = near ? cols.pants : sh(cols.pants, -0.28), bc = near ? cols.boots : sh(cols.boots, -0.25), lift = atk ? 0 : Math.max(0, near ? Math.cos(ph * Math.PI / 2) : -Math.cos(ph * Math.PI / 2)) * 0.7 * r, F = GA && (near ? GA.n : GA.f), fX = F && cx + F.X, h0 = [X + o * r, Y - 0.2 * r], an = F ? G.Gait.ankle(F, fX, fy + F.y - 1.4 * r, fX + 2.2 * r, fX - 0.9 * r, fy + F.y) : [X + o * r + q, fy - 1.4 * r - lift], kn = V.ik(h0, an, 4 * r, 3.9 * r, 1);
        if (near) { V.cap(h0, kn, 1.75 * r, 1.45 * r, sh(pc, -0.62)); V.cap(kn, an, 1.45 * r, 1.25 * r, sh(pc, -0.62)); } V.seg(h0, kn, 1.4 * r, 1.1 * r, pc, near); V.seg(kn, an, 1.1 * r, 0.9 * r, bc, near); G.Gait.put(g, F, fX + 2.2 * r, fX - 0.9 * r, fy, () => V.vol((F ? fX : an[0]) + 0.7 * r, fy - 0.9 * r - (F ? 0 : lift), 1.7 * r, 0.85 * r, 0, bc, { lo: -0.35, hi: near ? 0.2 : 0 })); if (T >= 2) V.vol(kn[0], kn[1], 1.1 * r, 1 * r, 0, near ? cols.metal : sh(cols.metal, -0.3), { lo: -0.35, hi: 0.3 }); };
      const rd = rider(P, X, Y, { farLeg: () => { P.m('legF', { z: -0.01, zp: 1.5 * r * K }); leg(-0.5, -0.4 * r - st, false); }, under: () => { P.m('legN', { z: 0.01, zp: 1.5 * r * K }); leg(0.6, 0.5 * r + st, true); }, empty: pose.unarmed || roc, r, T, fly: false, foot: true, atk, ph, weapon: knight ? 'lance' : 'bow', cols });
      G._H.seal(c); A.finish(c, { seed: (knight ? 531 : 431) + T * 7 + ph * 3 + atk * 11, noise: 0.06, outline: '#140c10' });
      if (rd) eye2(c, rd.eye[0], rd.eye[1]);
      const topY = rd ? rd.top : Y - 14 * r;
      return { c, ax: cx * K, ay: fy * K, h: (fy - topY) * K, face: { x: (rd ? rd.hx : X) * K, y: (rd ? rd.hy : Y - 10 * r) * K, r: 4.6 * r * K } };
    };
  }
  // elven gifts, worn round the neck: they follow its girth, sagging toward the breast like anything that hangs there. T2: a
  // braided cord with feather charms. T3: a broad golden war collar, chased and jewelled, with charms on fine chains under it
  function rocCollar(P, s, T, N) {
    const dx = N.n1[0] - N.n0[0], dy = N.n1[1] - N.n0[1], L = Math.hypot(dx, dy), d = [dx / L, dy / L], q = [-d[1], d[0]], tt = T >= 3 ? 0.46 : 0.4, C = [N.n0[0] + dx * tt, N.n0[1] + dy * tt], r = (N.r0 + (N.r1 - N.r0) * tt) * 1.02;
    // a point on the band: u -1 (nape) .. 1 (throat), v across it (+ toward the head)
    const at = (u, v = 0) => { const sag = (1 - u * u) * 1.5 * s; return [C[0] + q[0] * r * u - d[0] * sag + d[0] * v * s, C[1] + q[1] * r * u - d[1] * sag + d[1] * v * s]; };
    const band = (v0, v1, col, u0 = -1, u1 = 1) => { const a = [], b = []; for (let i = 0; i <= 14; i++) { const u = u0 + (u1 - u0) * i / 14; a.push(at(u, v0)); b.unshift(at(u, v1)); } P.p(a.concat(b), col); };
    const charm = (u, len, col) => { const [x, y] = at(u, T >= 3 ? -1.1 : -0.4), y2 = y + len * s; P.l(x, y, x, y2, 0.45, T >= 3 ? '#b07a1c' : '#4a2c16'); P.p([[x - 0.55 * s, y2], [x + 0.55 * s, y2], [x + 0.35 * s, y2 + 1.5 * s], [x, y2 + 2.1 * s], [x - 0.35 * s, y2 + 1.5 * s]], sh(col, -0.35)); P.p([[x - 0.3 * s, y2 + 0.1 * s], [x + 0.3 * s, y2 + 0.1 * s], [x, y2 + 1.7 * s]], col); P.e(x, y2, 0.5 * s, 0.45 * s, '#ffe08a'); };
    if (T >= 3) { for (const [u, l, col] of [[-0.05, 0.9, '#4cc05a'], [0.72, 0.7, '#4cc05a']]) charm(u, l, col);
      band(-1.25, 1.2, '#5a3408'); band(-0.95, 0.95, sh(GOLD, -0.28)); band(-0.55, 0.95, GOLD); band(0.5, 0.9, '#fff2b0'); // its dark edge, the underside in shadow, the lit rim
      for (const u of [-0.72, -0.42, -0.1, 0.72]) { const [x, y] = at(u, 0); P.px(x, y, '#8a5a12'); } // chased studs
      const g = at(0.36, -0.35); P.e(g[0], g[1], 1.25 * s, 1.3 * s, '#5a3408'); P.e(g[0], g[1], 0.98 * s, 1.02 * s, '#ffe08a'); P.e(g[0], g[1], 0.66 * s, 0.7 * s, '#2a6ae0'); P.px(g[0] - 0.25 * s, g[1] - 0.3 * s, '#dff0ff'); } // the jewel at its front
    else { for (const [u, l, col] of [[0.12, 0.5, '#3d8bff'], [0.55, 0.6, '#4cc05a']]) charm(u, l, col); band(-0.5, 0.5, '#3a2010'); band(-0.2, 0.3, '#a8743a'); for (const u of [-0.6, -0.2, 0.35, 0.8]) { const [x, y] = at(u, 0); P.px(x, y, '#e8c080'); } }
  }
  function rocGen(pose, T) { // a great raptor; ~1.25× the phoenix
    const s = [2.38, 2.67, 3][T - 1] * G.artScale('elf_roc', T), W = 80 * s, H = 70 * s, [c, g, P] = cv(W, H);
    const fly = !!pose.wing, mode = fly ? pose.wing : 0, atk = pose.atk || 0, ph = pose.walk || 0;
    const cx = W * 0.52, fy = H - 12 * s, by = fly ? fy - 14 * s - (mode === 1 ? 1.2 : -0.8) * s : fy - 9.4 * s;
    const pal = ROC[T - 1];
    const b = bird(P, { s, cx, by, fy, fly, mode, atk, ph, pal, span: [19, 20.5, 22][T - 1], gear: 0, crest: T >= 2 ? T + 1 : 0, bars: T >= 3 ? pal.bar : null, screech: true, collar: T >= 2 ? (N) => rocCollar(P, s, T, N) : null });
    G._H.seal(c); A.finish(c, { seed: 611 + T * 9 + ph * 3 + mode * 5 + atk * 11, noise: 0.07, outline: '#140c10' });
    eye2(c, b.eye[0], b.eye[1], T >= 3 ? '#bfe4ff' : '#fff2b0', '#140c10');
    if (T >= 3) glow(c, b.eye[0], b.eye[1], 2.2 * s, '#bfe4ff', 0.35);
    return { c, ax: cx * K, ay: fy * K, h: (fy - (b.hy - b.hr) + 1.5 * s) * K, face: { x: b.hx * K, y: b.hy * K, r: 4.4 * s * K }, claw: fly ? [-3.4 * s * K, (b.B + 5.8 * s - fy) * K] : null }; // claw: where carried prey hangs (Sky Snatch)
  }
  A.register('elf_hawkrider', rideGen('hawk'), { fly: true });
  A.register('elf_eagleknight', rideGen('eagle'), { fly: true });
  A.register('elf_hawkrider_foot', footGen('hawk'), {});
  A.register('elf_eagleknight_foot', footGen('eagle'), {});
  A.register('elf_roc', rocGen, { fly: true }); A.register('elf_rocrider_foot', footGen('roc'), {});
  // the giant eagle: the mount of the riders without a rider, a good deal bigger (user, 27 Dec: "essentialy what the elves ride on as they shoot but slightly bigger")
  A.register('beast_eagle', (pose, T) => { const s = [1.3, 1.45, 1.62][T - 1] * G.artScale('beast_eagle', T), W = 80 * s, H = 70 * s, [c, g, P] = cv(W, H), fly = !!pose.wing, mode = fly ? pose.wing : 0, atk = pose.atk || 0, ph = pose.walk || 0, cx = W * 0.52, fy = H - 12 * s, by = fly ? fy - 14 * s - (mode === 1 ? 1.2 : -0.8) * s : fy - 9.4 * s, pal = EAGLE[T - 1];
    const b = bird(P, { s, cx, by, fy, fly, mode, atk, ph, pal, span: [18, 19.5, 21][T - 1], gear: 0, crest: T >= 2 ? T : 0, bars: T >= 3 ? '#ffffff' : null, screech: true }); G._H.seal(c); A.finish(c, { seed: 711 + T * 9 + ph * 3 + mode * 5 + atk * 11, noise: 0.07, outline: '#140c10' }); eye2(c, b.eye[0], b.eye[1], '#f4d040', '#140c10');
    return { c, ax: cx * K, ay: fy * K, h: (fy - (b.hy - b.hr) + 1.5 * s) * K, face: { x: b.hx * K, y: b.hy * K, r: 4.4 * s * K }, claw: fly ? [-3.4 * s * K, (b.B + 5.8 * s - fy) * K] : null }; }, { fly: true });

  // ---------- unit data ----------
  const U = {
    hawk_riders: { name: 'Hawk Riders', tierNames: ['Hawk Riders', 'Skywatch Riders', 'Gyrfalcon Riders'], race: 'Elves', cls: 'ranger', rarity: 'uncommon', count: 2, hp: 15, atk: 4.1, armor: 5,
      range: 120, speed: 40, aspd: 1.15, cost: 2, tierMul: [0.9, 1.6, 2.6], sprite: 'elf_hawkrider', ranged: true, kite: true, proj: 'arrow', fly: true, hover: true, poise: 12, body: 'quad', foot: [2, 'claw'], biomes: ['forest', 'tundra'],
      transform: { at: 0, into: 'hawk_rider_foot', heal: 1 },
      ability: { id: 'elf_hawkvolley', mana: 50, name: 'Talon Volley', desc: 'Looses 3 arrows at different enemies from the saddle. When a hawk falls, its rider drops to the ground and keeps shooting.', up: ['T2: 4 arrows, and the enemies hit are pinned (slowed) for 2s.', 'T3: 5 arrows, and the hawk stoops on the nearest enemy for heavy talon damage.'] } },
    eagle_knight: { name: 'Eagle Knight', tierNames: ['Eagle Knight', 'Eagle Lord', 'Sky Marshal'], race: 'Elves', cls: 'brawler', rarity: 'rare', count: 1, hp: 66, atk: 10.5, armor: 15,
      range: 18, speed: 46, aspd: 1.2, cost: 3, tierMul: [1, 1.74, 2.92], sprite: 'elf_eagleknight', weapon: 'spear', fly: true, hover: true, poise: 30, rad: 11, body: 'quad', foot: [3, 'claw'], biomes: ['forest', 'tundra'],
      transform: { at: 0, into: 'eagle_knight_foot', heal: 1 },
      ability: { id: 'elf_divinglance', mana: 50, name: 'Diving Lance', desc: 'Dives onto the farthest enemy, lancing it for 2.4× damage and stunning it. When the eagle falls, the knight fights on.', up: ['T2: The impact also strikes the enemies around it.', 'T3: Climbs again and dives on a second target.'] } },
    hawk_rider_foot: { name: 'Grounded Hawk Rider', tierNames: ['Grounded Hawk Rider', 'Grounded Skywatch', 'Grounded Gyrfalcon'], race: 'Elves', cls: 'ranger', rarity: 'uncommon', hidden: true, count: 1, hp: 6, atk: 2.4, armor: 5,
      range: 110, speed: 34, aspd: 1.15, cost: 2, tierMul: [1, 1.9, 3.4], sprite: 'elf_hawkrider_foot', ranged: true, hover: false, kite: true, proj: 'arrow', foot: [2, 'boot'], passive: 'dismounted',
      fromMount: { sprite: 'elf_hawkrider', unarmed: true, race: 'Beasts', body: 'quad', rad: 8, off: 3 } },
    eagle_knight_foot: { name: 'Grounded Eagle Knight', tierNames: ['Grounded Eagle Knight', 'Grounded Eagle Lord', 'Grounded Sky Marshal'], race: 'Elves', cls: 'brawler', rarity: 'rare', hidden: true, count: 1, hp: 15, atk: 5.2, armor: 15,
      range: 16, speed: 36, aspd: 1.15, cost: 3, tierMul: [1, 1.74, 2.92], sprite: 'elf_eagleknight_foot', weapon: 'spear', hover: false, foot: [2, 'boot'], passive: 'dismounted',
      fromMount: { sprite: 'elf_eagleknight', unarmed: true, race: 'Beasts', body: 'quad', rad: 11, off: 5 } },
    roc: { name: 'Roc Rider', tierNames: ['Roc Rider', 'Roc Captain', 'Storm Rider'], race: 'Elves', cls: 'brawler', rarity: 'legendary', count: 1, hp: 250, atk: 20, armor: 25,
      range: 20, speed: 40, aspd: 1.25, cost: 6, tierMul: [1, 1.66, 2.85], sprite: 'elf_roc', weapon: 'bite', fly: true, hover: true, poise: 80, rad: [15, 16, 17], body: 'quad', foot: [5, 'claw'], biomes: ['forest', 'tundra'],
      transform: { at: 0, into: 'roc_rider_foot', heal: 1 },
      ability: { id: 'elf_skysnatch', mana: 60, name: 'Sky Snatch', desc: 'Carries a smaller enemy high into the sky and drops it onto its friends, hurting them all. With nothing to lift, it rakes its target and dazes it. When the roc falls, its rider fights on: {hp} health, {atk} attack.', up: ['T2: Lifts bigger prey and climbs higher: a harder fall.', 'T3: Higher still, and it snatches a second victim straight after.'] } },
    roc_rider_foot: { name: 'Grounded Roc Rider', tierNames: ['Grounded Roc Rider', 'Grounded Roc Captain', 'Grounded Storm Rider'], race: 'Elves', cls: 'brawler', rarity: 'legendary', hidden: true, count: 1, hp: 59, atk: 8.8, armor: 28,
      range: 14, speed: 40, aspd: 1, cost: 6, tierMul: [1, 2.17, 2.94], sprite: 'elf_rocrider_foot', weapon: 'twinblades', hover: false, foot: [2, 'boot'], passive: 'dismounted',
      fromMount: { sprite: 'elf_roc', unarmed: true, race: 'Beasts', body: 'quad', rad: 16, off: 6, big: true } },
    giant_eagle: { name: 'Giant Eagle', tierNames: ['Giant Eagle', 'Mountain Eagle', 'King of the Peaks'], race: 'Beasts', cls: 'brawler', rarity: 'rare', count: 1, hp: 77, atk: 11.2, armor: 10,
      range: 18, speed: 45, aspd: 1.15, cost: 3, tierMul: [1, 1.74, 2.8], sprite: 'beast_eagle', weapon: 'bite', fly: true, hover: true, poise: 30, rad: [12, 12.5, 13], body: 'quad', foot: [4, 'claw'], grabP: 0.08, tameable: true, biomes: ['forest', 'tundra'],
      ability: { id: 'eagle_drop', mana: 60, name: 'Talon Drop', desc: 'Carries a smaller enemy up into the sky and drops it onto its friends, hurting them all. With nothing to lift, it rakes its target.', up: ['T2: Climbs higher: a harder fall.', 'T3: Higher still, and it wheels round for a second victim.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });
  // the numbers on the roc's card are the bird's, so its text says what its rider has on foot, at the tier of the card at hand (ability.at: js/balance.js G.abDesc), read from his own numbers
  { const a = G.UNITS.roc.ability, d = a.desc; a.at = (T) => { const s = G.tierStats(G.UNITS.roc_rider_foot, T); return d.replace('{hp}', s.hp).replace('{atk}', s.atk); }; Object.defineProperty(a, 'desc', { get: () => a.at(1), enumerable: true, configurable: true }); }

  // ---------- abilities ----------
  const ABI = G.ABILITIES;
  const ap = (u) => u.ap || 1;
  ABI.elf_hawkvolley = (api, u, t, T) => {
    const foes = api.enemies(u).filter((v) => !(v.invis > 0)).sort((a, b) => api.dist(u, a) - api.dist(u, b)); if (!foes.length) return;
    const n = T >= 3 ? 5 : T >= 2 ? 4 : 3, list = foes.slice(0, n); if (t && t.alive && !list.includes(t)) list[0] = t;
    for (let i = 0; i < n; i++) { const v = list[i % list.length]; api.shoot(u, v, { kind: 'arrow', dmg: u.atk * ap(u) * 1.1, speed: 250 + i * 14, arc: 3 + i * 3 });
      if (T >= 2 && i < list.length && v.alive) v.buffs.push({ k: 'spd', v: 0.6, t: 2 }); }
    api.S.play('bow'); api.FX.sparkle(u.x, u.y - u.alt - u.spr.h * 0.7, '#e8f0d8', 5); if (G.Moves && T < 3) G.Moves.act(u, 'el_hr_volley', 0.85, { hit: 0.13 });
    if (T >= 3) { // the hawk stoops on the nearest foe
      const tg = foes[0], a0 = u.alt; let hit = false;
      api.channel(u, 0.55, (api, u, dt, el) => {
        if (!tg.alive && !hit) { u.alt += (24 - u.alt) * Math.min(1, dt * 6); return; }
        if (el < 0.25) { const k = el / 0.25; u.alt = a0 + (3 - a0) * k; u.x += (tg.x - u.face * (u.rad + tg.rad) - u.x) * Math.min(1, dt * 10); u.y += (tg.y - u.y) * Math.min(1, dt * 10); u.moving = true; u.swing = 0.2; }
        else { if (!hit) { hit = true; api.damage(u, tg, u.atk * ap(u) * 2.2, { knock: 30 }); api.FX.blood(tg.x, tg.y, 8, 5, u.face, tg); api.S.play('hit'); } u.alt += (24 - u.alt) * Math.min(1, dt * 7); }
      }); if (G.Moves) G.Moves.act(u, 'el_hr_stoop', 0.62, { hit: 0.25 });
    }
  };
  ABI.elf_divinglance = (api, u, t, T) => {
    const pick = (not) => api.enemies(u).filter((v) => v !== not && !(v.invis > 0) && api.dist(u, v) < 260).sort((a, b) => api.dist(u, b) - api.dist(u, a))[0];
    let tg = pick(null); if (!tg) return;
    const D = 0.78, dives = T >= 3 ? 2 : 1; let n = 0, hit = false, x0 = u.x, y0 = u.y, a0 = u.alt;
    u.face = Math.sign(tg.x - u.x) || u.face; api.S.play('whoosh'); api.label(u, 'Diving Lance!'); if (G.Moves) G.Moves.act(u, 'el_ek_dive', 1.05, { hit: 0.72 });
    api.channel(u, D * dives, (api, u, dt, el) => {
      const e = el - n * D;
      if (e >= D && n + 1 < dives) { n++; hit = false; x0 = u.x; y0 = u.y; a0 = u.alt; tg = pick(tg) || tg; u.face = Math.sign(tg.x - u.x) || u.face; api.S.play('whoosh'); if (G.Moves) G.Moves.act(u, 'el_ek_dive', 1.05, { hit: 0.72 }); return; }
      if (!tg || !tg.alive) { if (!hit) { const nt = pick(null); if (nt) tg = nt; else return; } }
      u.moving = true;
      if (e < 0.3) u.alt = a0 + (54 - a0) * (e / 0.3);
      else if (e < 0.6) { const k = (e - 0.3) / 0.3, gx = tg.x - u.face * (u.rad + tg.rad - 2), gy = tg.y; u.x = x0 + (gx - x0) * k; u.y = y0 + (gy - y0) * k; u.alt = 54 - 12 * k; u.face = Math.sign(tg.x - x0) || u.face; }
      else { const k = Math.min(1, (e - 0.6) / 0.12); u.alt = 42 * (1 - k) + 2 * k; u.swing = 0.25; u.atkVar = null;
        if (!hit && k >= 1) { hit = true;
          api.damage(u, tg, u.atk * ap(u) * 2.4, { knock: 50, crit: 1 }); if (tg.alive) api.stun(tg, 0.8);
          api.FX.dust(tg.x, tg.y, 12); api.FX.ring(tg.x, tg.y, 20, '#e8f0ff'); api.S.play('hit'); api.B.shake = Math.max(api.B.shake || 0, 4);
          if (T >= 2) for (const w of api.enemies(u)) if (w !== tg && w.alive && !api.flying(w) && api.dist(tg, w) < 19 + w.rad) { api.damage(u, w, u.atk * ap(u) * 0.55, { knock: 40 }); /* (0.75 until v0.9.210: he won much in armies and little one to one) */ }
        } }
    });
  };
  ABI.eagle_drop = (api, u, t, T) => {
    const h = T >= 3 ? 74 : T >= 2 ? 66 : 56, mul = (T >= 3 ? 0.78 : T >= 2 ? 0.74 : 0.72) * ap(u), prey = api.enemies(u).filter((v) => api.canSnatch(u, v, true) && api.dist(u, v) < 200);
    if (!prey.length) { const tg = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tg) return; api.damage(u, tg, u.atk * ap(u) * (T >= 3 ? 2.2 : 1.9), { knock: 30 }); api.FX.blood(tg.x, tg.y, 10, 6, u.face, tg); api.S.play('hit'); return; }
    // the one whose friends stand thickest about it, archers and casters before the others
    const friends = (v) => api.enemies(u).filter((w) => w !== v && !api.flying(w) && api.dist(v, w) < 60).length, worth = (v) => Math.min(3, friends(v)) * 60 + (v.def.ranged ? 90 : 0) + v.atk * 3 - api.dist(u, v) * 0.5; prey.sort((a, b) => worth(b) - worth(a));
    if (api.snatch(u, prey[0], { h, mul, splash: true, again: T >= 3, medium: true })) { api.label(u, 'Talon Drop!'); api.S.play('roar'); } };
  // (a legendary since v0.9.262. User, 1 Jan: "I would like their roc rider to be buffed up to match their legendary": it drops its prey onto the others from Tier 1 on (was Tier 2), lifts bigger prey from Tier 2 on (was Tier 3), and what it can't lift it rakes harder, and dazes)
  // (fall: how hard it falls, x; h: from how high, px; bigger, again: from which tier on. rake: x its attack; daze: seconds, half as long for the great ones. fall and rake stand in js/balance.js since half its strength is its rider's)
  const SS = (G.SKYSNATCH = { fall: [1, 1.12, 1.4], h: [58, 70, 78], splash: 1, bigger: 2, again: 3, rake: [3, 3.1, 3.2], daze: 0.6, big: 0.5 });
  ABI.elf_skysnatch = (api, u, t, T) => {
    const medium = T >= SS.bigger, mul = SS.fall[T - 1], h = SS.h[T - 1], est = u.atk * ap(u) * mul * (1 + h / 40);
    const prey = api.enemies(u).filter((v) => api.canSnatch(u, v, medium) && api.dist(u, v) < 220);
    if (!prey.length) { // nothing it can lift: a raking stoop on its target instead
      const tg = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tg) return; if (api.dist(u, tg) > u.rad + tg.rad + 30) { u.mana = u.manaMax * 0.9; return; } // (its claws don't reach him yet: in a moment)
      api.damage(u, tg, u.atk * ap(u) * SS.rake[T - 1], { knock: 40 }); if (tg.alive) api.stun(tg, SS.daze * (tg.big || tg.heavy || /legendary|mythic/.test(tg.def.rarity) ? SS.big : 1)); api.FX.blood(tg.x, tg.y, 10, 6, u.face, tg); api.S.play('hit'); return;
    }
    // prefer prey the fall will kill, then the most dangerous (ranged / casters), then the nearest
    prey.sort((a, b) => ((b.hp <= est ? 1000 : 0) + (b.def.ranged ? 200 : 0) + b.atk * 4 - api.dist(u, b) * 0.5) - ((a.hp <= est ? 1000 : 0) + (a.def.ranged ? 200 : 0) + a.atk * 4 - api.dist(u, a) * 0.5));
    const ok = api.snatch(u, prey[0], { h, mul: mul * ap(u), splash: T >= SS.splash, again: T >= SS.again, medium });
    if (ok) { api.label(u, 'Sky Snatch!'); api.S.play('roar'); }
  };
})();
