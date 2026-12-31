// ===== WARCAMP — Undead family: unit data, sprites and abilities (see CONTRACT.md) =====
// Zombies (infect), Plague Bearer, Skeleton Warriors, Skeleton Archers, Skeleton Minotaur, Draugr, Wraith, Spectre,
// King of the Undead (id 'necromancer': summons skeletons → skeleton minotaurs → a skeleton dragon), the uncommon Necromancer
// (id 'necromancer_adept'), the Pallbearer (id 'death_knight', epic hybrid; painter: js/eight/pallbearer.js), the Lich (mythic) + hidden summon units.
// Tier visuals: rags → rusty chain → black plate with runic blades (each unit has its own progression).
(() => {
  const A = G.Art, K = G.SCALE, shade = A.shade;
  const BONE = '#e4d8ba', RUST = '#8a5a34', RUSTD = '#5e3a20', IRON = '#5a5e68', PLATE = '#2a2e38', PLATEL = '#5a6272';
  const NECRO = '#8aff6a', SOUL = '#5affd8', FROST = '#8ad8ff', EMBER = '#ff6a3a', VIOLET = '#d0b8ff';

  // ---------- drawing toolkit ----------
  const frame = (w, h) => { const [c, g] = A.canvas(Math.ceil(w), Math.ceil(h)); return { c, g, P: A.pen(g) }; };
  const arcLine = (g, x, y, rx, ry, a0, a1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, a0, a1); g.stroke(); };
  // glowing pixel drawn after finish() so shading/outline never dims it
  const glow = (g, x, y, col, big) => {
    x = Math.round(x); y = Math.round(y);
    g.fillStyle = shade(col, -0.45); g.globalAlpha = 0.85;
    if (big) { g.fillRect(x - 1, y, 4, 1); g.fillRect(x, y - 1, 2, 3); } else { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    g.globalAlpha = 1; g.fillStyle = col; g.fillRect(x, y, big ? 2 : 1, 1); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1);
  };
  const dot = (g, x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  // the two eyes as layers of their own for a turned view: the near one on the cheek, the far one across the nose; eyeM: the one eye of a profile, standing for both; loose: sparks that float round it
  const eyeN = (g, r, s = 0.8) => A.part(g, 'eyeN', { z: 0, zp: r * s, t: 0.15, r }), eyeF = (g, r) => A.part(g, 'eyeF', { z: -0.001, zp: r * 0.72, t: 0.15, r }), eyeM = (g, r) => A.part(g, 'eyeN', { z: 0, zp: r * 0.8, t: 0.15, r, mirror: true }), loose = (g) => A.part(g, 'glow', { t: 0.5 });
  const motes = (g, R, n, x, y, w, h, col) => { for (let i = 0; i < n; i++) dot(g, x + R() * w, y + R() * h, i % 3 ? col : shade(col, 0.5)); };
  // dither the opaque pixels of a region with a second colour (ghostly translucency feel)
  const dither = (c, col, x0, y0, w, h, step = 2) => {
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, [r, gg, b] = A.hex(col);
    for (let y = Math.max(0, y0 | 0); y < Math.min(c.height, y0 + h); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(c.width, x0 + w); x++) {
      if ((x + y) % step) continue; const i = (y * c.width + x) * 4; if (d[i + 3] && !(d[i] < 30 && d[i + 1] < 30 && d[i + 2] < 30)) { d[i] = r; d[i + 1] = gg; d[i + 2] = b; }
    }
    g.putImageData(im, 0, 0);
  };
  // chainmail texture over a region (rusty or dark)
  const mail = (P, R, x, y, w, h, base, n) => { for (let i = 0; i < n; i++) P.px(x + R() * w, y + R() * h, i % 3 === 0 ? shade(base, 0.35) : i % 3 === 1 ? shade(base, -0.35) : base); };
  // bone limb: shaft + knobbed joint ends
  const boneLimb = (P, x1, y1, x2, y2, w, col) => { P.l(x1, y1, x2, y2, w, col); P.e(x1, y1, w * 0.62, w * 0.62, col); P.e(x2, y2, w * 0.62, w * 0.62, col); };
  // weapons that evolve with tier (angle a: 0 = pointing right). runes: glow colour list collected for post-finish
  function weapon(P, g, kind, hx, hy, a, u, tier, glows, rune = NECRO, nock = null) { // (nock: where the string is drawn back to)
    const dx = Math.cos(a), dy = Math.sin(a), at = (l) => [hx + dx * l * u, hy + dy * l * u], perp = (l) => [-dy * l * u, dx * l * u];
    if (kind === 'sword') {
      if (tier >= 3) { // runic black blade, longer, with a crossguard of bone
        const [tx, ty] = at(9); P.l(hx - dx * u, hy - dy * u, tx, ty, Math.max(1.6, u * 1.25), PLATE); P.l(hx + dx * 1.4 * u, hy + dy * 1.4 * u, tx - dx * u, ty - dy * u, 1, PLATEL);
        for (let i = 0; i < 3; i++) glows.push([hx + dx * (2.6 + i * 2) * u, hy + dy * (2.6 + i * 2) * u, rune]);
        const [px, py] = perp(2.2); P.l(hx - px, hy - py, hx + px, hy + py, Math.max(1, u * 0.9), BONE);
      } else if (tier >= 2) { const [tx, ty] = at(8); P.l(hx - dx * u, hy - dy * u, tx, ty, Math.max(1.3, u), '#b8bcc4'); P.l(hx + dx * u, hy + dy * u, tx, ty, 1, '#e0e4ea'); const [px, py] = perp(1.8); P.l(hx - px, hy - py, hx + px, hy + py, Math.max(1, u * 0.8), IRON); }
      else { const [tx, ty] = at(6.5); P.l(hx - dx * u, hy - dy * u, tx, ty, Math.max(1.2, u * 0.95), '#8a7a68'); P.px(hx + dx * 3 * u, hy + dy * 3 * u, RUST); P.px(hx + dx * 4.5 * u + 1, hy + dy * 4.5 * u, RUSTD); const [px, py] = perp(1.4); P.l(hx - px, hy - py, hx + px, hy + py, 1, '#5a4630'); }
    }
    if (kind === 'axe' || kind === 'greataxe' || kind === 'stoneaxe') {
      const great = kind !== 'axe', L = great ? 11 : 7.5, [tx, ty] = at(L * 0.85), bw = great ? 3.4 : 2.4;
      P.l(hx - dx * u, hy - dy * u, hx + dx * L * u, hy + dy * L * u, Math.max(1.3, u * (great ? 1.4 : 1)), kind === 'stoneaxe' ? '#6a5236' : '#4a3626');
      const metal = kind === 'stoneaxe' ? '#7a7670' : tier >= 3 ? PLATE : tier >= 2 ? '#a8a49c' : '#8a7a68';
      const blade = (s) => [[tx + s * dy * 0.3 * u, ty - s * dx * 0.3 * u], [tx + s * dy * bw * u - dx * 1.6 * u, ty - s * dx * bw * u - dy * 1.6 * u], [tx + s * dy * bw * 1.15 * u + dx * 1.8 * u, ty - s * dx * bw * 1.15 * u + dy * 1.8 * u]];
      P.p(blade(-1), metal); if (great || tier >= 3) P.p(blade(1), shade(metal, -0.15));
      if (kind === 'stoneaxe') { P.l(tx, ty, tx - dy * 1.4 * u, ty + dx * 1.4 * u, 1, '#c8b890'); } // lashed binding
      if (tier >= 3 && kind !== 'stoneaxe') { glows.push([tx - dy * bw * 0.7 * u, ty + dx * bw * 0.7 * u, rune]); glows.push([tx + dy * bw * 0.7 * u, ty - dx * bw * 0.7 * u, rune]); P.l(tx - dy * bw * u, ty + dx * bw * u, tx - dy * bw * u + dx * 1.6 * u, ty + dx * bw * u + dy * 1.6 * u, 1, PLATEL); }
    }
    if (kind === 'bow') {
      const col = tier >= 3 ? '#d8ccb0' : tier >= 2 ? '#5a3a22' : '#6a5236', len = tier >= 3 ? 6.4 : tier >= 2 ? 5.6 : 4.6;
      g.strokeStyle = col; g.lineWidth = Math.max(1.2, u * (tier >= 2 ? 0.9 : 0.75)); g.beginPath();
      if (tier >= 2) { g.moveTo(hx + u * 0.6, hy - len * u); g.quadraticCurveTo(hx + 4 * u, hy - len * 0.5 * u, hx + 2.8 * u, hy); g.quadraticCurveTo(hx + 4 * u, hy + len * 0.5 * u, hx + u * 0.6, hy + len * u); } // recurve / longbow
      else g.ellipse(hx + u, hy, 2.4 * u, len * u, 0, -1.35, 1.35);
      g.stroke();
      { const sc = tier >= 3 ? '#a8ffd0' : '#d8d0b8', sw = tier >= 3 ? 1 : 0.6; if (nock) { P.l(hx + u * 0.6, hy - len * u, nock[0], nock[1], sw, sc); P.l(nock[0], nock[1], hx + u * 0.6, hy + len * u, sw, sc); } else P.l(hx + u * 0.6, hy - len * u, hx + u * 0.6, hy + len * u, sw, sc); }
      if (tier >= 3) { glows.push([hx + u * 0.6, hy - len * 0.4 * u, rune]); glows.push([hx + u * 0.6, hy + len * 0.4 * u, rune]); P.e(hx + 3 * u, hy, 0.9 * u, 0.9 * u, BONE); }
      if (tier >= 2) P.r(hx + 2.6 * u, hy - 0.6 * u, 1, 1.2 * u, '#3a2618');
    }
    if (kind === 'staff') {
      const top = tier >= 3 ? 10.5 : 9.5;
      P.l(hx, hy + 7 * u, hx + dx * u * 0.4, hy - (top - 1) * u, Math.max(1.2, u * 0.9), tier >= 2 ? '#2a1c22' : '#4a3a2a');
      const sx = hx + dx * u * 0.4, sy = hy - top * u;
      if (tier >= 2) { P.e(sx, sy, 1.6 * u, 1.5 * u, BONE); P.r(sx - 0.2 * u, sy + 0.7 * u, 1.6 * u, 0.7 * u, shade(BONE, -0.25)); P.px(sx + 0.5 * u, sy - 0.1 * u, '#140c10'); P.px(sx - 0.5 * u, sy - 0.1 * u, '#140c10');
        P.l(sx - 1.4 * u, sy - 0.4 * u, sx - 2.6 * u, sy - 2.4 * u, 1, BONE); P.l(sx + 1.4 * u, sy - 0.4 * u, sx + 2.6 * u, sy - 2.4 * u, 1, BONE); }
      else { P.l(sx - 1.4 * u, sy + 0.4 * u, sx + 0.2 * u, sy - 1.6 * u, 1, '#4a3a2a'); P.l(sx + 1.2 * u, sy + 0.2 * u, sx + 0.4 * u, sy - 1.8 * u, 1, '#4a3a2a'); P.e(sx, sy - 0.6 * u, 0.9 * u, 0.9 * u, '#5a5048'); }
      if (tier >= 3) for (let i = 0; i < 2; i++) glows.push([sx + (i ? 0.5 : -0.5) * u, sy - 0.1 * u, NECRO]);
    }
    if (kind === 'scythe') {
      const [tx, ty] = at(11); P.l(hx - dx * 2 * u, hy - dy * 2 * u, tx, ty, Math.max(1.2, u * 0.85), '#2a2a34');
      g.strokeStyle = '#c8d8e0'; g.lineWidth = Math.max(1.4, u); g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + dy * 5 * u + dx * 2 * u, ty - dx * 5 * u + dy * 2 * u, tx + dy * 7 * u - dx * 3 * u, ty - dx * 7 * u - dy * 3 * u); g.stroke();
      glows.push([tx + dy * 4 * u, ty - dx * 4 * u, rune]);
    }
    if (kind === 'ghostblade') {
      const L = tier >= 3 ? 11 : 9, [tx, ty] = at(L); P.l(hx - dx * u, hy - dy * u, tx, ty, Math.max(1.4, u * (tier >= 3 ? 1.3 : 1)), '#e8e4ff'); P.l(hx + dx * u, hy + dy * u, tx, ty, 1, '#ffffff');
      const [px, py] = perp(tier >= 3 ? 2.4 : 1.6); P.l(hx - px, hy - py, hx + px, hy + py, 1, '#8a82d0');
      if (tier >= 3) glows.push([hx + dx * L * 0.6 * u, hy + dy * L * 0.6 * u, VIOLET]);
    }
  }

  // ---------- sculpting kit: every body is built from rounded, overlapping masses (contour, shadow, base, lit ridge; light from
  // the top left) on a posed skeleton with bent limbs, like the bears and the Cyclops. Drawn in canvas pixels, feet at (0, 0).
  // Shared with the constructs (giants.js) and the celestials through G.Sculpt.
  const PI = Math.PI, OLC = (c) => shade(c, -0.66);
  const mix2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function kit(g) {
    const P = A.pen(g); P.g = g;
    P.er = (x, y, rx, ry, rot, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot || 0, 0, 7); g.fill(); };
    P.cap = (x1, y1, x2, y2, r1, r2, c) => { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 0.01, nx = -dy / L, ny = dx / L; P.e(x1, y1, r1, r1, c); P.e(x2, y2, r2, r2, c);
      P.p([[x1 + nx * r1, y1 + ny * r1], [x2 + nx * r2, y2 + ny * r2], [x2 - nx * r2, y2 - ny * r2], [x1 - nx * r1, y1 - ny * r1]], c); };
    // a tapered limb segment; q > 0 lays a dark contour round it, so it reads against what is behind
    P.seg = (a, b, r1, r2, c, q = 0) => { if (q) P.cap(a[0], a[1], b[0], b[1], r1 + q, r2 + q, OLC(c)); P.cap(a[0], a[1], b[0], b[1], r1, r2, shade(c, -0.34));
      P.cap(a[0] - r1 * 0.2, a[1] - r1 * 0.22, b[0] - r2 * 0.2, b[1] - r2 * 0.22, r1 * 0.72, r2 * 0.7, c); P.cap(a[0] - r1 * 0.42, a[1] - r1 * 0.4, b[0] - r2 * 0.42, b[1] - r2 * 0.4, r1 * 0.26, r2 * 0.22, shade(c, 0.2)); };
    // a rounded mass
    P.mus = (x, y, rx, ry, rot, c, q = 0, hi = 0.22) => { if (q) P.er(x, y, rx + q, ry + q, rot, OLC(c)); P.er(x, y, rx, ry, rot, shade(c, -0.34)); P.er(x - rx * 0.1, y - ry * 0.16, rx * 0.84, ry * 0.8, rot, c); P.er(x - rx * 0.26, y - ry * 0.4, rx * 0.42, ry * 0.32, rot, shade(c, hi)); };
    P.poly = (pts, c, q = 0) => { if (q) { g.strokeStyle = OLC(c); g.lineWidth = q * 2; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); } P.p(pts, c); };
    P.curve = (x0, y0, x1, y1, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); };
    // hanging cloth: folds from (l0..r0) to (l1..r1), lit on the left and falling into shadow; the hem is ragged by `rag` pixels
    P.cloth = (l0, r0, l1, r1, c, o = {}) => { const n = o.n || 6, rag = o.rag == null ? 1.5 : o.rag, bow = o.bow || 0; if (o.q) P.poly([l0, r0, [r1[0], r1[1] - rag * 0.4], [l1[0], l1[1] - rag * 0.4]], c, o.q);
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n + 0.03, a = mix2(l0, r0, t0), b = mix2(l0, r0, Math.min(1, t1)), d = mix2(l1, r1, Math.min(1, t1)), e = mix2(l1, r1, t0), z = [0.3, 1, 0.1, 0.8, 0.45, 0][i % 6] * rag;
        const f = 0.2 - 0.5 * (i + 0.5) / n + (i % 2 ? -0.13 : 0.05); g.fillStyle = shade(c, Math.max(-0.5, f)); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
        g.quadraticCurveTo((b[0] + d[0]) / 2 + bow, (b[1] + d[1]) / 2, d[0], d[1] - z * 0.6); g.lineTo((d[0] + e[0]) / 2, (d[1] + e[1]) / 2 + rag * 0.4 - z * 0.4); g.lineTo(e[0], e[1] - z); g.quadraticCurveTo((a[0] + e[0]) / 2 + bow, (a[1] + e[1]) / 2, a[0], a[1]); g.fill(); } };
    return P;
  }
  function ik2(a, t, L1, L2, dir) { const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.max(0.01, Math.min(L1 + L2 - 0.01, Math.hypot(dx, dy))), base = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    return [a[0] + Math.cos(base - dir * k) * L1, a[1] + Math.sin(base - dir * k) * L1]; }
  // the posed body: every pose the game asks for (walk, wind-up, strike, shot, throw, block). o: hunch, build, headR (of h), legs, bow, reach (both arms out), stoop
  function posed(pose, h, o = {}) {
    const atk = pose.atk || 0, thr = pose.throw || 0, blk = pose.block || 0, shot = !!pose.shoot, still = atk || thr || shot, b = o.build || 1, hun = o.hunch || 0;
    const ph = (pose.walk || 0) * PI / 2, sw = still ? 0 : Math.sin(ph), cw = still ? 0 : Math.cos(ph), lk = o.legs || 1, rb = !!o.robe, GA = G.Gait && G.Gait.two(pose, Object.assign({ A: (rb ? 0.17 : 0.25) * h * lk, up: (rb ? 0.06 : 0.1) * h, leg: 0.42 * h * lk, bob: 0.045 * h, n: 0, f: 0.02 * h, L: 0.19 * h * Math.sqrt(b), fc: 0.035 * h, kind: 'boot' }, o.gait)), bob = GA ? 0.02 * h - GA.bob : still ? 0 : -Math.abs(cw) * 0.022 * h; // (GA: walking, js/gait.js: feet planted, the knees solved. o.gait: how this one goes; o.robe: under a robe)
    const lean = (atk === 2 || thr === 2 ? 0.075 : atk === 1 || thr === 1 ? -0.045 : shot && !o.bow ? 0.03 : 0) * h, crouch = (atk === 2 ? 0.03 : 0) * h;
    const hipY = -0.44 * h * lk + bob + crouch, hipC = [lean * 0.3, hipY], hipN = [hipC[0] + 0.05 * h * b, hipY], hipF = [hipC[0] - 0.05 * h * b, hipY];
    const st = atk === 2 || thr === 2 ? [0.1, -0.12] : atk === 1 || thr === 1 ? [0.03, -0.08] : shot ? [0.06, -0.06] : [sw * 0.125, -sw * 0.125], sp = (o.stance || 0.05) * h * b;
    const footN = [sp + st[0] * h, -Math.max(0, cw) * 0.05 * h], footF = [-sp + st[1] * h, -Math.max(0, -cw) * 0.05 * h], T = 0.232 * h * lk, S = 0.215 * h * lk, an = 0.03 * h;
    if (GA) for (const [q, F, x] of [[footN, GA.n, 0], [footF, GA.f, 0.02 * h]]) { q[0] = lean * 0.3 + x + F.x; q[1] = F.y; q.F = F; q.toe = q[0] + 0.09 * h; q.heel = q[0] - 0.03 * h; q.an = G.Gait.ankle(F, q[0], q[1] - an, q.toe, q.heel, q[1]); }
    const knN = ik2(hipN, footN.an || [footN[0], footN[1] - an], T, S, 1), knF = ik2(hipF, footF.an || [footF[0], footF[1] - an], T, S, 1);
    const chest = [lean + hun * 0.05 * h, hipY - (0.2 - hun * 0.02) * h], hr = (o.headR || 0.135) * h, neck = [chest[0] + (0.02 + hun * 0.06) * h, chest[1] - (0.12 - hun * 0.03) * h];
    const head = [neck[0] + (0.02 + hun * 0.07) * h + lean * 0.2, neck[1] - hr * (0.92 - hun * 0.35)];
    const shN = [chest[0] - 0.058 * h * b, chest[1] - 0.07 * h], shF = [chest[0] + 0.078 * h * b, chest[1] - 0.08 * h], aL = o.arms || 1, U = 0.176 * h * aL, F = 0.17 * h * aL, R = U + F; // (seen a little from the front: the near shoulder sits back on the trunk, the far one at its front edge, behind it)
    let hdN, hdF, wa; const at = (s, a, k) => [s[0] + Math.cos(a) * R * k, s[1] + Math.sin(a) * R * k]; // (angles: 0 points ahead, + is down)
    if (o.reach) { const up = atk === 1 ? -0.6 : atk === 2 ? 0.3 : 0; hdN = at(shN, 0.42 + up * (atk === 1 ? 0.5 : 0.8) + sw * 0.14, atk === 2 ? 0.99 : 0.95); hdF = at(shF, 0.08 + up - sw * 0.14, atk === 2 ? 0.99 : 0.9); wa = 0; }
    else { hdN = o.bow && !thr ? [chest[0] + (shot ? 0.13 : atk === 1 ? 0.16 : atk === 2 ? 0.02 : 0.19) * h, shN[1] + (shot || atk === 1 ? 0.03 : atk ? 0.05 : 0.07) * h] : atk === 1 ? at(shN, -2.02, 0.92) : atk === 2 ? at(shN, 0.32, 0.99) : thr === 1 ? at(shN, -2.3, 0.88) : thr === 2 ? at(shN, 0.1, 0.99) : blk ? at(shN, blk === 2 ? 2.3 : 1.9, 0.75) : shot ? at(shN, 0.02, 0.99) : o.empty || pose.unarmed ? at(shN, PI / 2 - sw * 0.45 - 0.2, 0.93) : o.shield ? at(shN, 0.4 - sw * 0.1, 0.92) : at(shN, 0.6 - sw * 0.1, 0.9); // (o.bow: at the string; the far hand holds the bow out)
      hdF = thr === 1 ? at(shF, -0.2, 0.9) : thr === 2 ? at(shF, o.shield ? 1 : 1.75, 0.85) : blk === 2 ? at(shF, -0.1, 0.85) : blk === 1 ? at(shF, 0.35, 0.78) : o.bow ? at(shF, shot || atk ? 0.02 : 0.12, shot || atk === 1 ? 0.94 : 0.84) : o.shield ? at(shF, (atk ? 0.95 : 1.15) + sw * 0.08, 0.72) : atk ? at(shF, atk === 1 ? 0.7 : 1.5, 0.85) : at(shF, PI / 2 - 0.38 + sw * 0.45, 0.9); // (o.shield: carried out ahead)
      wa = atk === 1 || thr === 1 ? -2.4 : atk === 2 ? 0.42 : thr === 2 ? 0.1 : blk ? -1.9 : shot || o.bow ? 0 : -0.95 + sw * 0.12; }
    const elN = ik2(shN, hdN, U, F, hdN[0] < shN[0] && hdN[1] < shN[1] - 0.05 * h ? 1 : -1), elF = ik2(shF, hdF, U, F, -1);
    const r2 = (v) => [v[0], v[1]], joints = { neck: r2(neck), pelvis: r2(hipC), head: r2(head), hr: hr * 1.1, tw: 0.12 * h * b, aw: (o.aw || 0.035) * h, lw: (o.lw || 0.045) * h, shF: shN, elF: elN, haF: hdN, shB: shF, elB: elF, haB: hdF, hipF: hipN, knF: knN, ftF: [footN[0], footN[1] - an * 0.6], hipB: hipF, knB: knF, ftB: [footF[0], footF[1] - an * 0.6] };
    return { h, b, sw, cw, ph, atk, thr, blk, shot, hipC, hipY, hipN, hipF, knN, knF, footN, footF, chest, neck, head, hr, shN, shF, elN, elF, hdN, hdF, wa, lean, joints, pose };
  }
  const stage = (h, wk = 2.6, hk = 1.75, fx = 0.45) => { const W = Math.ceil(h * wk) + 8, H = Math.ceil(h * hk) + 6, [c, g] = A.canvas(W, H), cx = Math.round(W * fx), fy = H - 4; g.translate(cx, fy); return { c, g, cx, fy, P: kit(g) }; };
  // a foot in mid-step is tipped on its toes or its heel (js/gait.js): ft carries how
  const tipped = (g, ft, draw) => (ft.F ? G.Gait.foot(g, ft.F, ft.toe, ft.heel, ft[1], draw) : draw());
  // a clothed or bare leg: thigh, shin, a boot or foot; r = thickness of the thigh
  const legOf = (P, hip, kn, ft, r, col, boot, q, o = {}) => { const an = ft.an || [ft[0], ft[1] - r * 0.7]; P.seg(hip, kn, r, r * 0.76, col, q); P.seg(kn, an, r * 0.8, r * 0.6, o.shin || col, q);
    if (o.cuff) P.seg(mix2(kn, ft.an || ft, 0.3), ft.an || [ft[0], ft[1] - r * 0.8], r * 0.95, r * 0.85, o.cuff, 0); tipped(P.g, ft, () => P.mus(ft[0] + r * 0.55, ft[1] - r * 0.42, r * 1.5, r * 0.66, 0, boot, q * 0.6, 0.16)); if (o.knee) P.mus(kn[0] + r * 0.15, kn[1], r * 0.85, r * 0.8, 0, o.knee, 0.5, 0.35); };
  const armOf = (P, sh0, el, hd, r, col, hand, q, o = {}) => { P.seg(sh0, el, r, r * 0.84, col, q); P.seg(el, hd, r * 0.88, r * 0.68, o.fore || col, q); if (o.cuff) P.seg(mix2(el, hd, 0.45), mix2(el, hd, 0.8), r * 0.98, r * 0.92, o.cuff, 0); if (hand) P.mus(hd[0], hd[1], r * 0.92, r * 0.88, 0, hand, q * 0.6, 0.25); };
  // a skull in three-quarter view (r = cranium radius), its jaw dropping by `open`
  const skullAt = (P, x, y, r, bone, open = 0) => {
    if (open) P.e(x + r * 0.42, y + r * 0.72, r * 0.5, r * 0.3 + open * r * 0.4, '#0a0608');
    P.mus(x + r * 0.32, y + r * (0.92 + open), r * 0.6, r * 0.28, 0.05, shade(bone, -0.14), 0.4, 0.1); // jaw
    P.mus(x + r * 0.42, y + r * 0.36, r * 0.58, r * 0.4, 0, bone, 0, 0.05); P.mus(x - r * 0.1, y - r * 0.24, r, r * 0.84, 0, bone, 0, 0.35); // cheeks, cranium
    P.er(x + r * 0.2, y + r * 0.1, r * 0.36, r * 0.38, 0, '#120a0c'); P.er(x + r * 0.84, y + r * 0.1, r * 0.22, r * 0.34, 0, '#120a0c'); P.px(x + r * 0.56, y + r * 0.5, '#2a1a18'); // sockets, nose
    P.l(x + r * 0.02, y + r * 0.74, x + r * 0.86, y + r * 0.74, 0.9, '#4a3a30'); for (let k = 0; k < 3; k++) P.px(x + r * (0.05 + k * 0.36), y + r * 0.72, '#f4ead2'); };
  // a bare bone: a thin shaft with knuckled ends, on a dark edge so crossing bones stay apart
  const boneAt = (P, a, b, r, col, q = 0.7) => { const w = Math.max(0.62, r * 0.8); if (q) P.cap(a[0], a[1], b[0], b[1], w + q, w + q, '#2a1c18'); P.cap(a[0], a[1], b[0], b[1], w, w, shade(col, -0.2)); P.l(a[0] - 0.3, a[1] - 0.3, b[0] - 0.3, b[1] - 0.3, 0.9, col); for (const p of [a, b]) { P.e(p[0], p[1], w * 1.55, w * 1.5, shade(col, -0.2)); P.e(p[0] - 0.3, p[1] - 0.3, w * 1.1, w, shade(col, 0.2)); } };
  const plateAt = (P, x, y, rx, ry, rot, col, trim) => { P.mus(x, y, rx, ry, rot, col, 0.7, 0.42); if (trim) { P.l(x - rx * 0.85, y + ry * 0.55, x + rx * 0.85, y + ry * 0.5, 0.9, trim); } };
  G.Sculpt = { kit, posed, stage, ik2, mix2, legOf, armOf, plateAt, tipped }; // (robed and sleeve join it below)
  // ---------- skeletons (warrior / archer / minion) and the draugr ----------
  // warriors: T1 bare bones, loin-rag, notched blade, board shield · T2 rusty chain shirt, iron cap, steel sword, studded round shield
  //           T3 black plate, horned black helm, runic blade, skull tower shield, tattered cape
  // archers:  T1 rags + short bow · T2 leather hood, recurve, quiver · T3 black cowl & mantle, bone longbow with a soul string
  // draugr:   T1 leathery corpse, leather jerkin, rusty axe, board shield · T2 rusty chain, horned helm, bearded axe · T3 frost-rimed black plate, dual runic axes
  function shieldArt(P, x, y, s, t, draugr, glows, rune) {
    if (t >= 3) { const o = [[-1, -1.25], [0, -1.45], [1, -1.25], [0.95, 0.55], [0, 1.5], [-0.95, 0.55]], at = (k, dx = 0, dy = 0) => o.map(([a, b]) => [x + dx + a * s * 0.92 * k, y + dy + b * s * k]);
      P.poly(at(1), '#14161e', 0.8); P.p(at(0.92), PLATEL); P.p(at(0.76, 0.2, 0.2), PLATE); P.mus(x, y - s * 0.25, s * 0.42, s * 0.42, 0, BONE); P.r(x - s * 0.22, y + s * 0.12, s * 0.48, s * 0.24, shade(BONE, -0.2)); P.px(x - s * 0.2, y - s * 0.25, '#0a0608'); P.px(x + s * 0.18, y - s * 0.25, '#0a0608'); glows.push([x, y + s * 0.8, rune]); return; }
    if (t >= 2) { const c = draugr ? '#7a4228' : '#6e5236'; P.mus(x, y, s, s * 1.12, 0, c, 0.8, 0.25); g8(P, x, y, s); P.mus(x, y, s * 0.34, s * 0.36, 0, '#8a8e98', 0.5, 0.5); return; }
    const c = draugr ? '#6f4d32' : '#83603c', o = [[-0.95, -1], [0.9, -1.1], [1, 0.75], [0.15, 1.2], [-0.95, 0.85]]; P.poly(o.map(([a, b]) => [x + a * s * 0.9, y + b * s]), shade(c, -0.3), 0.8);
    for (let k = 0; k < 3; k++) P.p([[x + (-0.85 + k * 0.58) * s, y - s * 0.95], [x + (-0.38 + k * 0.58) * s, y - s * 0.98], [x + (-0.38 + k * 0.58) * s, y + s * (0.9 + (k === 1 ? 0.15 : 0))], [x + (-0.85 + k * 0.58) * s, y + s * 0.8]], shade(c, 0.12 - k * 0.12));
    P.l(x - s * 0.8, y - s * 0.4, x + s * 0.8, y - s * 0.45, 1, '#6a6e78'); P.l(x - s * 0.8, y + s * 0.4, x + s * 0.8, y + s * 0.35, 1, '#4e525c');
  }
  const g8 = (P, x, y, s) => { for (let k = 0; k < 8; k++) { const a = k * PI / 4 + 0.2; P.px(x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.9, k > 4 ? '#e0e4ea' : '#9a9ea8'); } };
  function skeleton(pose, tier, v) {
    const t2 = tier >= 2, t3 = tier >= 3, draugr = v.kind === 'draugr', archer = v.weapon === 'bow', h = Math.round((draugr ? 32 : v.h >= 16 ? 29 : 27) * (t3 ? 1.04 : 1)), u = h / 21;
    const { c, g, cx, fy, P } = stage(h, 2.7, 1.8), glows = [], R = A.rng(17 + tier * 13 + (pose.walk || 0));
    const m = posed(pose, h, { bow: archer, shield: v.shield && !(draugr && t3), headR: 0.142, build: draugr ? 1.12 : 1, hunch: draugr ? 0.5 : 0.15, aw: 0.03, lw: 0.034, gait: draugr ? null : { kind: 'bone', L: 0.14 * h } }), { chest: ch, hipC: hp, head: hd, hr, shN, shF, hdN, hdF, elN, elF } = m;
    const bone = v.bone || BONE, far = shade(bone, -0.3), rune = draugr ? FROST : NECRO, eye = v.eye || NECRO, q = 0.6, br = 0.028 * h;
    const flesh = '#7d6f5a', fleshD = shade(flesh, -0.28), plate = draugr ? '#3c4b5c' : '#2f3542', cloth = draugr ? '#3a4c5c' : archer ? '#25222e' : '#5c141e';
    // cape and quiver
    A.part(g, 'cape'); if (t3) P.cloth([ch[0] - 0.13 * h, ch[1] - 0.11 * h], [ch[0] + 0.04 * h, ch[1] - 0.12 * h], [ch[0] - 0.3 * h - m.sw * 0.03 * h, -0.08 * h], [ch[0] - 0.02 * h, -0.05 * h], cloth, { n: 5, rag: 3, bow: -0.05 * h });
    A.part(g, 'flat', { t: 2 }); if (archer && t2) { P.seg([ch[0] - 0.13 * h, ch[1] - 0.08 * h], [ch[0] - 0.07 * h, ch[1] + 0.12 * h], 0.05 * h, 0.045 * h, t3 ? '#3a3040' : '#6b4527', q); for (let k = 0; k < 3; k++) { P.l(ch[0] + (-0.17 + k * 0.035) * h, ch[1] - 0.17 * h, ch[0] + (-0.14 + k * 0.03) * h, ch[1] - 0.09 * h, 0.9, '#a88a58'); P.px(ch[0] + (-0.18 + k * 0.035) * h, ch[1] - (0.18 + (k % 2) * 0.02) * h, t3 ? '#8affc0' : '#e8e0d0'); } }
    const hasShield = v.shield && !(draugr && t3), blk = hasShield && m.blk, ss = (t3 ? 0.155 : 0.15) * h;
    // the far arm (and the shield strapped to it)
    const arm = (s, e, d, near) => { const cc = near ? bone : far;
      if (draugr) armOf(P, s, e, d, 0.046 * h, near ? flesh : fleshD, near ? flesh : fleshD, near ? q : 0, t2 ? { cuff: near ? plate : shade(plate, -0.25) } : { cuff: near ? '#5a3c26' : '#3c281a' });
      else { boneAt(P, s, e, br, cc); boneAt(P, e, d, br * 0.92, cc); P.mus(d[0], d[1], br * 1.35, br * 1.25, 0, cc, 0.5); if (t3 && !archer) P.seg(mix2(e, d, 0.2), mix2(e, d, 0.8), 0.045 * h, 0.04 * h, near ? plate : shade(plate, -0.3), 0.4); } };
    A.part(g, 'armF'); arm(shF, elF, hdF, false); if (hasShield) { A.part(g, 'shieldF'); if (blk) shieldArt(P, hdF[0] + 0.08 * h, hdF[1] - 0.01 * h, ss, tier, draugr, glows, rune); else shieldArt(P, hdF[0] + 0.045 * h, hdF[1] - 0.01 * h, ss, tier, draugr, glows, rune); } // (held up out in front to block)
    A.part(g, 'weaponF'); if (draugr && t3 && !pose.unarmed) weapon(P, g, 'axe', hdF[0], hdF[1], (m.atk ? 0.2 : 0.15) - m.sw * 0.12, u, tier, glows, rune);
    if (archer && !pose.unarmed) { const nk = m.shot || m.atk === 1 ? [hdN[0] + 0.02 * h, hdN[1]] : null; weapon(P, g, 'bow', hdF[0], hdF[1], 0, u, tier, glows, rune, nk); if (nk || !m.atk) { P.l(nk ? nk[0] : hdN[0], nk ? nk[1] : hdN[1], hdF[0] + (nk ? 0.13 : 0.1) * h, hdF[1], 0.9, '#d8ccb0'); P.px(hdF[0] + (nk ? 0.14 : 0.11) * h, hdF[1], '#c8ccd4'); } A.part(g, 'armF'); P.mus(hdF[0], hdF[1], 0.036 * h, 0.034 * h, 0, far, 0.4); } // (the bow in the far hand, an arrow on the string)
    A.part(g, 'armF'); if (t2 && !archer) P.mus(shF[0] + 0.01 * h, shF[1], 0.05 * h, 0.042 * h, 0, t3 ? shade(plate, -0.2) : '#6b4527', 0.4);
    // legs
    const leg = (hip, kn, ft, near) => { const cc = near ? bone : far, an = ft.an || [ft[0], ft[1] - 0.03 * h];
      if (draugr) legOf(P, hip, kn, ft, 0.058 * h, near ? '#574a3c' : '#3f352b', near ? '#4a3626' : '#33251a', near ? q : 0, { cuff: t3 ? (near ? plate : shade(plate, -0.3)) : near ? '#6b4a30' : '#4a3220', knee: near && t3 ? '#5e7488' : 0 });
      else { boneAt(P, hip, kn, br * 1.15, cc); boneAt(P, kn, an, br, cc); tipped(g, ft, () => { P.seg([ft[0] - 0.01 * h, ft[1] - 0.018 * h], [ft[0] + 0.085 * h, ft[1] - 0.012 * h], 0.026 * h, 0.018 * h, cc, 0); P.px(ft[0] + 0.06 * h, ft[1] - 1, shade(cc, -0.45)); });
        if (t2 && !archer) { P.seg(mix2(kn, an, 0.15), mix2(kn, an, 0.85), 0.044 * h, 0.038 * h, t3 ? (near ? plate : shade(plate, -0.3)) : near ? '#8a5a34' : '#5e3e26', 0.4); if (t3 && near) P.mus(kn[0] + 0.01 * h, kn[1], 0.042 * h, 0.04 * h, 0, '#5a6478', 0.4, 0.5); }
        else if (archer) { P.seg(mix2(kn, an, 0.45), an, 0.036 * h, 0.034 * h, near ? '#5e4630' : '#40301f', 0); } } };
    A.part(g, 'legF'); leg(m.hipF, m.knF, m.footF, false); A.part(g, 'legN'); leg(m.hipN, m.knN, m.footN, true);
    // pelvis, spine, ribs, or what is worn over them
    const top = ch[1] - 0.1 * h;
    A.part(g, 'torso'); if (!draugr) { P.mus(hp[0], hp[1] - 0.01 * h, 0.082 * h, 0.04 * h, 0, bone, 0.4); P.e(hp[0] - 0.025 * h, hp[1] + 0.004 * h, 0.02 * h, 0.016 * h, '#1c1210'); P.e(hp[0] + 0.035 * h, hp[1] + 0.004 * h, 0.02 * h, 0.016 * h, '#1c1210');
      for (let k = 0; k < 5; k++) { const s = mix2([ch[0] - 0.02 * h, ch[1]], [hp[0], hp[1] - 0.03 * h], k / 4); P.mus(s[0], s[1], 0.026 * h, 0.02 * h, 0, k % 2 ? bone : shade(bone, -0.12), 0.3); } }
    if (!draugr && (!t2 || archer)) {
      P.er(ch[0], ch[1], 0.135 * h, 0.13 * h, 0.1, '#1e1213'); // the dark inside
      { const x0 = Math.round(ch[0]), y0 = Math.round(ch[1] - 0.09 * h), W3 = [4, 4, 4, 3]; for (let k = 0; k < 4; k++) { const y = y0 + k * 2, w = W3[k]; for (let q2 = -w; q2 <= w; q2++) P.px(x0 + q2, y + (Math.abs(q2) === w ? 1 : 0), q2 < -1 ? shade(bone, 0.15) : q2 < 2 ? shade(bone, -0.06 - k * 0.03) : shade(bone, -0.24)); } P.l(x0 + 1, y0, x0 + 1, y0 + 6, 0.9, bone); } // ribs
      P.seg([shF[0], shF[1] + 0.005 * h], [shN[0], shN[1] - 0.005 * h], 0.02 * h, 0.022 * h, bone, 0.3); // collarbones
    }
    if (draugr || (t2 && !archer)) { // jerkin, mail or plate over the ribs
      const bc = t3 ? plate : t2 ? '#80552f' : '#5f4430', wd = (draugr ? 0.15 : 0.135) * h;
      P.mus((ch[0] + hp[0]) / 2, hp[1] - 0.06 * h, wd * 0.8, 0.095 * h, 0, shade(bc, -0.12), q); P.mus(ch[0], ch[1] - 0.005 * h, wd, 0.118 * h, 0.08, bc, q, 0.28);
      if (!t2) { for (let k = 0; k < 4; k++) P.l(ch[0] + 0.03 * h - k * 0.3, ch[1] + (-0.05 + k * 0.045) * h, ch[0] + 0.075 * h, ch[1] + (-0.03 + k * 0.045) * h, 0.8, '#c0a880'); P.l(ch[0] - 0.1 * h, ch[1] - 0.09 * h, ch[0] + 0.1 * h, ch[1] + 0.1 * h, 1.3, '#3a2618'); P.mus(ch[0] - 0.09 * h, ch[1] + 0.02 * h, 0.02 * h, 0.028 * h, 0, '#ddd0ae'); } // lacing, a baldric, ribs through a tear
      else if (!t3) { const Rs = A.rng(5); for (let y = -0.1 * h; y < 0.19 * h; y += 1) for (let x = -wd * 0.92; x < wd * 0.92; x += 1) if (((Math.round(x) + Math.round(y)) & 1) && Math.hypot(x / wd, (y - 0.03 * h) / (0.17 * h)) < 0.92) P.px(ch[0] + x, ch[1] + y, shade(bc, (x < 0 && y < 0.03 * h ? 0.3 : -0.32) + Rs() * 0.12)); }
      else { P.l(ch[0] + 0.035 * h, ch[1] - 0.1 * h, ch[0] + 0.03 * h, ch[1] + 0.09 * h, 1, shade(plate, 0.42)); P.curve(ch[0] - wd * 0.8, ch[1] + 0.06 * h, ch[0], ch[1] + 0.13 * h, ch[0] + wd * 0.85, ch[1] + 0.05 * h, 0.9, shade(plate, -0.5)); glows.push([ch[0] - 0.05 * h, ch[1] - 0.01 * h, rune], [ch[0] + 0.085 * h, ch[1] - 0.01 * h, rune]); }
      // skirt and belt
      const sk = t3 ? shade(plate, -0.05) : t2 ? '#6b4527' : '#4c3727'; P.cloth([hp[0] - wd * 0.85, hp[1] - 0.03 * h], [hp[0] + wd * 0.85, hp[1] - 0.03 * h], [hp[0] - wd * 1.05 - m.sw * 0.02 * h, hp[1] + 0.12 * h], [hp[0] + wd * 1.05 + m.sw * 0.02 * h, hp[1] + 0.12 * h], sk, { n: 5, rag: t3 ? 1 : 2 });
      P.l(hp[0] - wd * 0.85, hp[1] - 0.03 * h, hp[0] + wd * 0.85, hp[1] - 0.03 * h, 1.6, '#2e1e14'); P.e(hp[0] + 0.03 * h, hp[1] - 0.03 * h, 1.1, 1, t3 ? shade(rune, -0.2) : '#c8a050');
    } else { const rag = archer && t3 ? '#2b2735' : archer ? '#6b5236' : '#6b5847'; P.cloth([hp[0] - 0.075 * h, hp[1] - 0.02 * h], [hp[0] + 0.08 * h, hp[1] - 0.02 * h], [hp[0] - 0.07 * h, hp[1] + 0.13 * h], [hp[0] + 0.085 * h + m.sw * 0.02 * h, hp[1] + 0.12 * h], rag, { n: 4, rag: 3 }); P.l(hp[0] - 0.08 * h, hp[1] - 0.02 * h, hp[0] + 0.085 * h, hp[1] - 0.02 * h, 1.1, '#3a281a');
      if (archer) { P.l(ch[0] - 0.1 * h, ch[1] - 0.1 * h, ch[0] + 0.1 * h, ch[1] + 0.09 * h, 1.4, t3 ? '#3a3040' : '#7a5230'); if (t2) P.mus(ch[0] - 0.01 * h, ch[1] - 0.09 * h, 0.13 * h, 0.055 * h, 0.05, t3 ? '#2f2b3c' : '#74492a', 0.5); } }
    // pauldrons, near arm and weapon: over everything
    const nearArm = () => {
      A.part(g, 'armN'); arm(shN, elN, hdN, true); if (t2 && !archer) { P.mus(shN[0], shN[1] - 0.008 * h, 0.062 * h, 0.05 * h, 0.1, t3 ? plate : '#8a5a34', q, 0.45); if (t3) for (const s of [-1, 0.6]) P.p([[shN[0] + s * 0.03 * h - 1, shN[1] - 0.04 * h], [shN[0] + s * 0.05 * h, shN[1] - 0.12 * h], [shN[0] + s * 0.03 * h + 1, shN[1] - 0.04 * h]], draugr ? '#d8f4ff' : BONE); }
      if (!pose.unarmed && m.thr !== 2 && !archer) { A.part(g, 'weaponN'); weapon(P, g, v.weapon, hdN[0], hdN[1], m.wa, u, tier, glows, rune); A.part(g, 'armN'); P.mus(hdN[0], hdN[1], 0.04 * h, 0.036 * h, 0, draugr ? flesh : bone, 0.4); } };
    // neck and head
    const [x, y] = hd, open = m.atk === 2 ? 0.35 : 0; A.part(g, 'neck'); P.seg([ch[0] + 0.01 * h, top], [x - hr * 0.1, y + hr * 0.4], 0.024 * h, 0.022 * h, draugr ? fleshD : far, 0.3);
    A.part(g, 'head'); if (archer && t2) { const hc = t3 ? '#2f2b3c' : '#74492a'; P.mus(x - hr * 0.3, y - hr * 0.05, hr * 1.22, hr * 1.25, 0.2, hc, 0.5); P.poly([[x - hr * 1.2, y + hr * 0.2], [x - hr * 1.75, y + hr * 1.1], [x - hr * 0.2, y + hr * 1.3]], shade(hc, -0.2)); }
    skullAt(P, x, y, hr * 0.98, draugr ? '#8f8069' : bone, open);
    if (draugr) { const bd = t3 ? '#e6f2fc' : t2 ? '#b8a68c' : '#c4a67c'; P.p([[x - hr * 0.35, y + hr * 0.45], [x + hr * 0.95, y + hr * 0.6], [x + hr * 0.75, y + hr * 1.4], [x + hr * 0.3, y + hr * 2.3], [x - hr * 0.1, y + hr * 1.5]], shade(bd, -0.25)); P.l(x, y + hr * 0.7, x + hr * 0.2, y + hr * 1.8, 1.4, bd); P.l(x + hr * 0.55, y + hr * 0.75, x + hr * 0.45, y + hr * 1.5, 1.2, bd); P.px(x + hr * 0.25, y + hr * 1.9, '#c8a050'); } // braided beard
    // headgear
    const helm = (cc, brow) => { P.p([[x - hr * 1.1, y + hr * 0.02], [x - hr * 0.98, y - hr * 0.75], [x - hr * 0.3, y - hr * 1.28], [x + hr * 0.5, y - hr * 1.15], [x + hr * 0.98, y - hr * 0.5], [x + hr * 1.02, y - hr * 0.12]], shade(cc, -0.25)); P.mus(x - hr * 0.15, y - hr * 0.68, hr * 0.85, hr * 0.56, -0.05, cc, 0, 0.5); P.l(x - hr * 1.12, y - hr * 0.12, x + hr * 1.08, y - hr * 0.16, 1.4, brow); };
    const horn = (s, L, cc) => P.poly([[x + s * hr * 0.75, y - hr * 0.85], [x + s * hr * 1.5, y - hr * (0.95 + L * 0.35)], [x + s * hr * 1.45, y - hr * (1.1 + L)], [x + s * hr * 1.05, y - hr * (0.95 + L * 0.6)], [x + s * hr * 0.35, y - hr * 1.1]], cc, 0);
    if (archer) { if (t2) { const hc = t3 ? '#2f2b3c' : '#74492a'; P.poly([[x - hr * 1.15, y + hr * 0.1], [x - hr * 0.9, y - hr * 0.9], [x, y - hr * 1.3], [x + hr * 0.95, y - hr * 0.75], [x + hr * 0.7, y - hr * 0.5], [x - hr * 0.15, y - hr * 0.55], [x - hr * 0.5, y + hr * 0.4]], hc); P.curve(x - hr * 0.8, y - hr * 0.7, x, y - hr * 1.2, x + hr * 0.7, y - hr * 0.8, 0.9, shade(hc, 0.3)); } else P.l(x - hr, y - hr * 0.35, x + hr * 0.9, y - hr * 0.45, 1.2, '#7a3428'); }
    else if (t2) { const cc = t3 ? plate : draugr ? '#7a7e88' : '#8a5a34'; if (t3 || draugr) { A.part(g, 'horn', { z: 0.4, mirror: false }); horn(-1, t3 ? 1.5 : 1.1, shade(t3 && draugr ? '#dcecf8' : BONE, -0.12)); A.part(g, 'horn', { z: -0.4, mirror: false }); horn(1, t3 ? 1.5 : 1.1, t3 && draugr ? '#eaf6ff' : BONE); } A.part(g, 'head'); helm(cc, shade(cc, t3 ? 0.4 : -0.35)); P.l(x + hr * 0.55, y - hr * 0.2, x + hr * 0.58, y + hr * 0.42, 1.3, shade(cc, t3 ? 0.15 : -0.1)); if (t3) P.poly([[x - hr * 1.1, y - hr * 0.1], [x - hr * 0.3, y - hr * 0.1], [x - hr * 0.25, y + hr * 0.75], [x - hr * 0.9, y + hr * 0.6]], cc); }
    else if (draugr) { P.mus(x - hr * 0.2, y - hr * 0.72, hr * 0.98, hr * 0.5, 0, '#4e3524', 0, 0.2); P.l(x - hr * 1.1, y - hr * 0.35, x + hr * 0.95, y - hr * 0.45, 1.5, '#8a6a4a'); }
    else { P.l(x - hr * 0.45, y - hr * 0.95, x - hr * 0.2, y - hr * 0.5, 0.8, shade(bone, -0.55)); P.l(x - hr * 0.2, y - hr * 0.5, x - hr * 0.4, y - hr * 0.25, 0.8, shade(bone, -0.55)); } // a crack
    nearArm();
    A.finish(c, { seed: 3 + tier + (pose.walk || 0), noise: 0.05, grad: 0.08 });
    eyeN(g, hr); dot(g, x + hr * 0.24, y + hr * 0.08, shade(eye, 0.35)); eyeF(g, hr); dot(g, x + hr * 0.86, y + hr * 0.08, eye); eyeN(g, hr); if (t2) dot(g, x + hr * 0.24 - 1, y + hr * 0.08, shade(eye, -0.45)); A.part(g, null);
    for (const [gx, gy, gc] of glows) { dot(g, gx, gy, shade(gc, 0.3)); dot(g, gx, gy + 1, shade(gc, -0.35)); }
    if (t3) { loose(g); motes(g, R, 4, x - hr * 1.6, y - hr * 1.6, hr * 3, hr * 4, eye); }
    return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.25, y: fy + y + hr * 0.1, r: hr * 1.35 }, hand: archer && !pose.unarmed ? hdF.slice() : hdN.slice(), joints: m.joints };
  }

  // ---------- zombie: T1 shambler in a torn shirt · T2 bloated & shirtless, boils, wrist/ankle shackles with broken chains
  //            T3 hulking stitched abomination: grafted flesh, bone spikes, an extra bone arm, a cleaver stuck in its back, glowing pustules ----------
  function zombie(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3, h = [0, 29, 30, 34][tier], { c, g, cx, fy, P } = stage(h, 2.7, 1.75), glows = [], R = A.rng(41 + tier * 9 + (pose.walk || 0));
    const m = posed(pose, h, { reach: true, hunch: t3 ? 1.5 : 1.15, build: t3 ? 1.4 : t2 ? 1.18 : 1, headR: t3 ? 0.12 : 0.138, arms: 1.08, aw: t3 ? 0.055 : 0.042, lw: 0.06, gait: { kind: 'bare', A: 0.22 * h, dMin: 0.5, legs: [{ c: 0.25, x: 0, z: 1.5, up: 0.8 }, { c: 0.75, x: 0.02 * h, z: -1.5, up: 0.3 }] } }), { chest: ch, hipC: hp, head: hd, hr, shN, shF, hdN, hdF, elN, elF, b } = m;
    const skin = t3 ? '#7d9a5c' : t2 ? '#87a463' : '#93ae74', far = shade(skin, -0.3), shirt = '#5d6a88', pants = t3 ? '#4a4038' : '#5a4835', graft = '#a98a76', gore = '#8a1a1c', q = 0.6, r = (t3 ? 0.062 : 0.045) * h;
    const hand = (d, e, col, near) => { const a = Math.atan2(d[1] - e[1], d[0] - e[0]); P.mus(d[0], d[1], r * 1.05, r * 0.9, a, col, near ? 0.4 : 0); for (let k = -1; k <= 1; k++) P.l(d[0] + Math.cos(a) * r * 0.6, d[1] + Math.sin(a) * r * 0.6 + k * r * 0.45, d[0] + Math.cos(a + 0.35 + k * 0.3) * r * 2, d[1] + Math.sin(a + 0.35 + k * 0.3) * r * 2 + k * 0.3, 1, t3 && near ? '#f0e6cc' : shade(col, k ? -0.12 : 0.08)); };
    const shackle = (e, d) => { const p = mix2(e, d, 0.78); P.mus(p[0], p[1], r * 1.15, r * 1.2, 0, '#70757f', 0.5, 0.5); P.l(p[0], p[1] + r, p[0] - 1, p[1] + r + 0.1 * h, 1, '#8a8e96'); P.px(p[0] - 1.6, p[1] + r + 0.12 * h, '#b8bcc4'); };
    A.part(g, 'armF', { z: 0.1 }); if (t3) { const s = [ch[0] - 0.13 * h, ch[1] - 0.08 * h], e = [s[0] - 0.12 * h, s[1] - 0.12 * h + m.sw], d = [e[0] + 0.12 * h, e[1] - 0.1 * h]; boneAt(P, s, e, 0.024 * h, BONE); boneAt(P, e, d, 0.022 * h, BONE); for (let k = 0; k < 3; k++) P.l(d[0], d[1], d[0] + (0.03 + k * 0.03) * h, d[1] - (0.06 - k * 0.025) * h, 1, '#f0e6cc'); }
    A.part(g, 'armF'); armOf(P, shF, elF, hdF, r, far, 0, 0); hand(hdF, elF, far, false); if (t2 && !t3) shackle(elF, hdF);
    A.part(g, 'legF'); legOf(P, m.hipF, m.knF, m.footF, 0.062 * h * (t3 ? 1.15 : 1), shade(pants, -0.3), shade(far, -0.1), 0, { shin: t2 ? far : 0 }); A.part(g, 'legN'); legOf(P, m.hipN, m.knN, m.footN, 0.066 * h * (t3 ? 1.15 : 1), pants, skin, q, { shin: t2 ? skin : 0 });
    tipped(g, m.footN, () => P.l(m.footN[0] + 0.05 * h, m.footN[1] - 1, m.footN[0] + 0.11 * h, m.footN[1] - 1, 1, shade(skin, -0.35))); if (!t2) P.mus(m.knN[0] + 0.01 * h, m.knN[1], 0.035 * h, 0.03 * h, 0, skin);
    A.part(g, 'legF'); if (t2) { const p = m.footF.an ? mix2(m.footF.an, m.knF, 0.25) : [m.footF[0], m.footF[1] - 0.06 * h]; P.mus(p[0], p[1], 0.06 * h, 0.035 * h, 0, '#70757f', 0.4, 0.5); for (let k = 1; k < 4; k++) P.px(p[0] - k * 2, p[1] + 1 + (k % 2), '#9a9ea6'); }
    // body: a sagging back, ribs, a gut
    A.part(g, 'torso', { zs: 1.2 }); const bc = t2 ? skin : shirt; P.mus(hp[0], hp[1] - 0.03 * h, 0.1 * h * b, 0.07 * h, 0, pants, q); P.mus(ch[0] - 0.03 * h, ch[1] + 0.02 * h, 0.125 * h * b, 0.145 * h, 0.35, bc, q); P.mus(ch[0] + 0.015 * h, ch[1] - 0.02 * h, 0.118 * h * b, 0.105 * h, 0.25, bc, 0, 0.26);
    if (t2) { P.mus((ch[0] + hp[0]) / 2 + 0.05 * h, hp[1] - 0.075 * h, 0.11 * h * b, 0.09 * h, 0.1, skin, 0.3, 0.3); P.px((ch[0] + hp[0]) / 2 + 0.1 * h, hp[1] - 0.06 * h, shade(skin, -0.5)); }
    else P.cloth([hp[0] - 0.11 * h, hp[1] - 0.08 * h], [hp[0] + 0.1 * h, hp[1] - 0.08 * h], [hp[0] - 0.13 * h, hp[1] + 0.05 * h], [hp[0] + 0.12 * h, hp[1] + 0.04 * h], shirt, { n: 5, rag: 3 });
    const wx = ch[0] + 0.03 * h, wy = ch[1] + 0.015 * h; // the open ribs
    P.er(wx, wy, 0.055 * h, 0.055 * h, 0.2, '#4a1014'); for (let k = 0; k < 3; k++) P.curve(wx - 0.05 * h, wy + (-0.04 + k * 0.035) * h, wx, wy + (-0.015 + k * 0.035) * h, wx + 0.045 * h, wy + (-0.035 + k * 0.035) * h, 0.95, k ? shade(BONE, -0.12) : BONE);
    if (!t2) { P.l(wx + 0.02 * h, wy + 0.055 * h, wx + 0.03 * h, wy + 0.11 * h, 1, gore); P.l(hp[0] - 0.1 * h, hp[1] - 0.02 * h, hp[0] + 0.1 * h, hp[1] - 0.03 * h, 1.2, '#a08a5a'); }
    if (t2 && !t3) { P.l(ch[0] - 0.12 * h, ch[1] - 0.09 * h, hp[0] + 0.1 * h, hp[1] - 0.08 * h, 1.8, shirt); for (const [dx, dy] of [[-0.09, 0.07], [0.11, 0.13], [-0.11, -0.02]]) { P.e(ch[0] + dx * h, ch[1] + dy * h, 1.3, 1.2, '#7a8a2c'); P.px(ch[0] + dx * h - 0.5, ch[1] + dy * h - 0.5, '#e6ee7a'); } }
    if (t3) { P.mus(ch[0] - 0.07 * h, ch[1] + 0.05 * h, 0.09 * h, 0.1 * h, 0.3, graft, 0.4); for (let k = 0; k < 6; k++) { const a = -1.2 + k * 0.55, sx = ch[0] - 0.07 * h + Math.cos(a) * 0.09 * h, sy = ch[1] + 0.05 * h + Math.sin(a) * 0.1 * h; P.l(sx - 1, sy - 1, sx + 1, sy + 1, 0.9, '#2a1a16'); }
      for (let k = 0; k < 4; k++) { const s = [ch[0] - (0.06 + k * 0.045) * h, ch[1] - (0.125 - k * 0.055) * h]; P.poly([[s[0] - 1.3, s[1] + 1], [s[0] - 0.06 * h, s[1] - 0.11 * h + k], [s[0] + 1.5, s[1]]], k % 2 ? shade(BONE, -0.15) : '#f2e8d0'); }
      P.l(ch[0] + 0.02 * h, ch[1] - 0.1 * h, ch[0] - 0.01 * h, ch[1] - 0.2 * h, 1.4, '#5a3a24'); P.poly([[ch[0] - 0.01 * h, ch[1] - 0.17 * h], [ch[0] - 0.13 * h, ch[1] - 0.2 * h], [ch[0] - 0.14 * h, ch[1] - 0.27 * h], [ch[0] - 0.02 * h, ch[1] - 0.24 * h]], '#aab0ba', 0.4); P.l(ch[0] - 0.13 * h, ch[1] - 0.265 * h, ch[0] - 0.03 * h, ch[1] - 0.235 * h, 0.8, '#eef2f6');
      glows.push([hp[0] + 0.13 * h, hp[1] - 0.09 * h, NECRO], [ch[0] - 0.09 * h, ch[1] + 0.03 * h, NECRO], [hp[0] + 0.05 * h, hp[1] - 0.05 * h, NECRO]); }
    // the near arm, over everything
    const nearArm = () => {
    A.part(g, 'armN'); armOf(P, shN, elN, hdN, r, t2 ? skin : skin, 0, q); if (!t2) { P.seg(shN, mix2(shN, elN, 0.75), r * 1.25, r * 1.2, shirt, q); const e = mix2(shN, elN, 0.85); P.px(e[0], e[1] + r * 1.2, shade(shirt, -0.3)); P.px(e[0] - 2, e[1] + r * 1.5, shirt); }
    if (t3) { boneAt(P, mix2(elN, hdN, 0.35), hdN, 0.03 * h, BONE); P.mus(shN[0], shN[1], r * 1.5, r * 1.3, 0.2, skin, 0.5); } hand(hdN, elN, skin, true); if (t2 && !t3) shackle(elN, hdN);
    };
    // head hanging forward: sunken eyes, a slack broken jaw
    const [x, y] = hd, open = m.atk === 2 ? 0.5 : 0.18; A.part(g, 'neck'); P.seg([ch[0] + 0.05 * h, ch[1] - 0.09 * h], [x - hr * 0.3, y + hr * 0.3], 0.045 * h, 0.04 * h, far);
    A.part(g, 'head'); P.mus(x + hr * 0.3, y + hr * (0.72 + open), hr * 0.62, hr * 0.36, 0.15, shade(skin, -0.12), 0.4); P.er(x + hr * 0.45, y + hr * 0.58, hr * 0.48, hr * (0.16 + open * 0.5), 0.1, '#3a0c10');
    P.mus(x, y - hr * 0.1, hr * 1.02, hr * 0.95, 0.1, skin, q, 0.26); P.mus(x + hr * 0.35, y + hr * 0.2, hr * 0.62, hr * 0.42, 0, skin, 0, 0.12); P.er(x - hr * 0.55, y + hr * 0.12, hr * 0.2, hr * 0.28, 0, shade(skin, -0.4)); // ear
    P.er(x + hr * 0.25, y - hr * 0.02, hr * 0.32, hr * 0.28, 0, '#2a2418'); P.er(x + hr * 0.82, y - hr * 0.02, hr * 0.2, hr * 0.26, 0, '#2a2418'); P.px(x + hr * 0.6, y + hr * 0.32, shade(skin, -0.55)); for (const k of [0.15, 0.5, 0.8]) P.px(x + hr * k, y + hr * 0.52, '#efe4c4'); P.px(x + hr * 0.35, y + hr * (0.7 + open), '#d8caa0');
    if (t3) { P.curve(x - hr * 0.9, y - hr * 0.4, x - hr * 0.1, y - hr * 0.5, x + hr * 0.5, y - hr * 0.95, 1, '#2a1a16'); for (let k = 0; k < 4; k++) P.px(x + (-0.7 + k * 0.35) * hr, y - hr * (0.62 + k * 0.06), '#d8c8a8'); P.r(x - hr * 1.1, y - hr * 0.35, 1.5, 3, '#8a8e98'); }
    else { P.p([[x - hr * 1.05, y + hr * 0.1], [x - hr * 0.95, y - hr * 0.85], [x - hr * 0.2, y - hr * 1.2], [x + hr * 0.6, y - hr * 0.95], [x + hr * 0.1, y - hr * 0.65], [x - hr * 0.15, y - hr * 0.35], [x - hr * 0.55, y - hr * 0.5]], '#3c3026'); P.l(x - hr * 0.7, y - hr * 0.8, x - hr * 0.2, y - hr * 1.02, 0.9, '#6a5844'); P.l(x - hr * 0.95, y, x - hr * 1.15, y + hr * 0.5, 1, '#3c3026'); P.l(x - hr * 0.05, y + hr * 0.3, x + hr * 0.12, y + hr * 0.6, 1, gore); }
    nearArm();
    A.finish(c, { seed: 91 + tier + (pose.walk || 0), noise: 0.06, grad: 0.08 });
    const eye = t3 ? NECRO : t2 ? '#e4f87a' : '#fff6b8'; eyeN(g, hr); if (t3) glow(g, x + hr * 0.28, y - hr * 0.02, eye, false); else dot(g, x + hr * 0.28, y - hr * 0.02, eye); eyeF(g, hr); dot(g, x + hr * 0.82, y - hr * 0.02, shade(eye, -0.15)); A.part(g, null);
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    loose(g); if (t2) for (let k = 0; k < 3; k++) dot(g, x - hr * 1.4 + R() * 10, y - hr * 1.2 - R() * 4, '#1a1a14'); // flies
    return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.2, y: fy + y, r: hr * 1.4 }, joints: m.joints };
  }

  // swung censers and the wraith's soul lantern are physics ropes (battle.js rope section)
  const PLAGUE_CENSER = { 1: { kind: 'rope', len: 6, segs: 3, width: 1, tip: 'censer', potC: '#6a5a3a', fumeC: '#c8e070', smoke: 5, smokeC: '#8aa04a' },
    2: { kind: 'chain', len: 7, segs: 3, width: 1, tip: 'censer', potC: '#4a4a3a', potH: '#8a8a72', fumeC: '#9aff6a', smoke: 7, smokeC: '#6ac83a' },
    3: { kind: 'chain', len: 8, segs: 4, width: 1, tip: 'censer', potC: '#5a5440', potH: '#a89a6a', fumeC: '#b8ff7a', smoke: 9, smokeC: '#6ac83a' } };
  const PLAGUE_LEFT = { kind: 'chain', len: 6, segs: 3, width: 1, tip: 'censer', potC: '#5a5440', potH: '#a89a6a', fumeC: '#b8ff7a', smoke: 5, smokeC: '#6ac83a' }; // (T3: one in each fist; it used to hang from the belt, across legs and cloak. User, 25 Dec)
  const WRAITH_LANTERN = { kind: 'chain', len: 7, segs: 3, width: 1, tip: 'lantern', lampC: '#5af0d0', damp: 0.97 };
  const WRAITH_CHAIN = { kind: 'chain', len: 6, segs: 3, width: 1, back: true };
  const SKD_CHAIN = { kind: 'chain', len: 14, segs: 5, width: 2, colors: { out: '#1a120c', a: '#b0703c', b: '#6a3a1c' }, damp: 0.975 }; // skeleton dragon's broken collar chain (rusty)
  // ---------- plague bearer: T1 hooded bloated corpse with a rag censer · T2 beaked plague mask, iron censer · T3 bone-horned, two censers, rune-cloth ----------
  function plague(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3, h = [0, 32, 34, 36][tier], { c, g, cx, fy, P } = stage(h, 2.7, 1.8), glows = [];
    const m = posed(pose, h, { hunch: 1.35, build: 1.35, headR: 0.125, arms: 1, stance: 0.055, aw: 0.05, lw: 0.06, gait: { A: 0.2 * h, up: 0.07 * h, dMin: 0.56 } }), { chest: ch, hipC: hp, head: hd, hr, shN, shF, hdN, hdF, elN, elF } = m;
    const robe = t3 ? '#3a3120' : t2 ? '#4a4230' : '#5c5038', flesh = '#a4bc74', far = shade(flesh, -0.3), q = 0.6, r = 0.056 * h, bx = (ch[0] + hp[0]) / 2 + 0.075 * h, by = hp[1] - 0.075 * h;
    A.part(g, 'cape'); P.cloth([ch[0] - 0.2 * h, ch[1] - 0.06 * h], [ch[0] + 0.02 * h, ch[1] - 0.12 * h], [hp[0] - 0.3 * h - m.sw * 0.03 * h, -0.07 * h], [hp[0] - 0.02 * h, -0.05 * h], shade(robe, -0.2), { n: 6, rag: 3, q: 0.5, bow: -0.04 * h }); // the mantle down its back
    A.part(g, 'armF'); armOf(P, shF, elF, hdF, r, shade(robe, -0.3), far, 0);
    A.part(g, 'legF'); legOf(P, m.hipF, m.knF, m.footF, 0.07 * h, far, '#33271c', 0, { cuff: '#4a3e2c' }); A.part(g, 'legN'); legOf(P, m.hipN, m.knN, m.footN, 0.074 * h, flesh, '#3e2f22', q, { cuff: '#6b5a40' });
    A.part(g, 'torso', { zs: 1.15 }); P.mus(ch[0] - 0.05 * h, ch[1] + 0.03 * h, 0.2 * h, 0.17 * h, 0.4, robe, q); // hump
    P.cloth([ch[0] - 0.19 * h, ch[1] + 0.04 * h], [bx - 0.08 * h, by - 0.05 * h], [hp[0] - 0.2 * h, hp[1] + 0.15 * h], [hp[0] - 0.02 * h, hp[1] + 0.13 * h], robe, { n: 4, rag: 3 }); // the open robe at its side
    P.mus(bx, by, 0.185 * h, 0.175 * h, 0.1, flesh, 0.6, 0.26); P.curve(bx - 0.13 * h, by + 0.07 * h, bx + 0.02 * h, by + 0.17 * h, bx + 0.16 * h, by + 0.04 * h, 1, shade(flesh, -0.45)); // the swollen gut and its fold
    P.curve(bx - 0.02 * h, by - 0.13 * h, bx + 0.09 * h, by - 0.03 * h, bx + 0.06 * h, by + 0.11 * h, 1, '#5a2a2a'); for (let k = 0; k < 4; k++) P.l(bx + (0.01 + k * 0.022) * h, by + (-0.09 + k * 0.05) * h, bx + (0.075 + k * 0.012) * h, by + (-0.1 + k * 0.05) * h, 0.8, '#2a2018'); // a stitched wound
    for (const [dx, dy, s] of [[-0.11, -0.02, 1.7], [-0.07, 0.07, 1.4], [0.12, 0.02, 1.6], [0.14, -0.07, 1.2]].concat(t2 ? [[-0.02, 0.11, 1.5]] : [], t3 ? [[-0.13, 0.06, 1.3]] : [])) { P.e(bx + dx * h, by + dy * h, s, s, '#5e7224'); P.e(bx + dx * h - 0.3, by + dy * h - 0.3, s * 0.65, s * 0.6, '#c6d84a'); P.px(bx + dx * h - 0.6, by + dy * h - 0.8, '#f4ffb0'); }
    if (t3) for (let k = 0; k < 3; k++) glows.push([hp[0] - (0.17 - k * 0.045) * h, hp[1] + 0.03 * h, NECRO]);
    P.l(hp[0] - 0.17 * h, hp[1] + 0.03 * h, bx + 0.15 * h, by + 0.13 * h, 1.5, t2 ? '#33241a' : '#9a8456'); if (t2) { P.seg([hp[0] + 0.02 * h, hp[1] + 0.05 * h], [hp[0] + 0.02 * h, hp[1] + 0.1 * h], 1.2, 1.4, '#8ac04a', 0.5); P.px(hp[0] + 0.02 * h, hp[1] + 0.03 * h, '#c8a878'); }
    // near arm: a wide sleeve, the censer's chain in its fist
    const nearArm = () => {
    A.part(g, 'armN'); armOf(P, shN, elN, hdN, r, robe, flesh, q); P.cloth([elN[0] - 0.02 * h, elN[1]], [hdN[0] - 0.01 * h, hdN[1] - 0.02 * h], [elN[0] - 0.02 * h, elN[1] + 0.11 * h], [hdN[0] - 0.03 * h, hdN[1] + 0.07 * h], robe, { n: 3, rag: 2 });
    };
    // hood and head
    const [x, y] = hd; A.part(g, 'head'); P.poly([[x - hr * 1.5, y + hr * 1.3], [x - hr * 1.45, y - hr * 0.3], [x - hr * 0.7, y - hr * 1.35], [x + hr * 0.4, y - hr * 1.35], [x + hr * 1.0, y - hr * 0.5], [x + hr * 0.7, y + hr * 1.3], [x - hr * 0.3, y + hr * 1.75]], shade(robe, -0.25), 0.5);
    P.mus(x - hr * 0.35, y - hr * 0.35, hr * 1.05, hr * 0.95, -0.2, robe, 0, 0.25); P.er(x + hr * 0.3, y + hr * 0.12, hr * 0.78, hr * 0.86, 0, '#171209');
    if (t2) { P.poly([[x - hr * 0.2, y - hr * 0.4], [x + hr * 0.7, y - hr * 0.5], [x + hr * 1.5, y + hr * 0.05], [x + hr * 2.5, y + hr * 1.25], [x + hr * 1.1, y + hr * 0.85], [x + hr * 0.1, y + hr * 0.85]], '#b8a888', 0.5); P.p([[x - hr * 0.1, y - hr * 0.35], [x + hr * 0.7, y - hr * 0.42], [x + hr * 1.45, y + hr * 0.1], [x + hr * 2.3, y + hr * 1.1], [x + hr * 1.0, y + hr * 0.4], [x, y + hr * 0.2]], '#e2d6b8');
      P.l(x + hr * 0.5, y + hr * 0.52, x + hr * 2.0, y + hr * 1.02, 0.8, '#6a5c40'); P.e(x + hr * 0.42, y, hr * 0.36, hr * 0.36, '#6a4a2a'); P.e(x + hr * 0.42, y, hr * 0.22, hr * 0.22, '#141008'); P.px(x + hr * 1.5, y + hr * 0.42, '#5a4c34'); } // the beaked mask
    else { P.mus(x + hr * 0.42, y + hr * 0.22, hr * 0.62, hr * 0.66, 0, flesh, 0, 0.2); P.er(x + hr * 0.3, y + hr * 0.08, hr * 0.2, hr * 0.2, 0, '#1e2410'); P.er(x + hr * 0.82, y + hr * 0.08, hr * 0.15, hr * 0.2, 0, '#1e2410'); P.l(x + hr * 0.15, y + hr * 0.62, x + hr * 0.9, y + hr * 0.58, 1.4, '#3a1a14'); P.px(x + hr * 0.3, y + hr * 0.55, '#e8dcb8'); P.px(x + hr * 0.7, y + hr * 0.62, '#e8dcb8'); }
    if (t3) for (const [s, k] of [[-0.75, 1], [0.35, 0.9]]) { A.part(g, 'horn', { z: s < 0 ? 0.35 : -0.35, mirror: false }); P.poly([[x + hr * (s - 0.25), y - hr * 1.0], [x + hr * (s - 0.65), y - hr * 1.9 * k], [x + hr * (s - 0.35), y - hr * 2.9 * k], [x + hr * (s - 0.1), y - hr * 1.95 * k], [x + hr * (s + 0.25), y - hr * 1.1]], shade(BONE, -0.18), 0.5); P.l(x + hr * (s - 0.2), y - hr * 1.2, x + hr * (s - 0.42), y - hr * 2.3 * k, 0.9, '#f4ead0'); }
    nearArm();
    A.finish(c, { seed: 51 + tier + (pose.walk || 0), noise: 0.07 });
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    const eye = t2 ? '#9aff6a' : '#f0ffb0'; if (t2) { glow(g, x + hr * 0.42, y, eye, false); } else { eyeN(g, hr); dot(g, x + hr * 0.3, y + hr * 0.08, eye); eyeF(g, hr); dot(g, x + hr * 0.82, y + hr * 0.08, eye); } A.part(g, null);
    const a = Math.atan2(hdN[1] - elN[1], hdN[0] - elN[0]), ropes = [{ x: cx + hdN[0], y: fy + hdN[1], a, s: PLAGUE_CENSER[tier] || PLAGUE_CENSER[1] }]; if (t3) ropes.push({ x: cx + hdF[0], y: fy + hdF[1], a: 1.6, s: PLAGUE_LEFT });
    return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.4, y: fy + y, r: hr * 1.5 }, ropes, joints: m.joints };
  }

  // ---------- skeleton minotaur (pixel-precise): T1 bare bones, loin-rag, crude stone axe, chipped horn
  //            T2 rusty chain lashed across the ribs, iron horn-bands & nose ring, rusty pauldron, mail skirt, steel greataxe
  //            T3 black plate pauldrons with bone spikes, gorget, greaves & tassets, iron-capped horns, two runic axes ----------
  // the skeletal bull: a barrel of ribs on heavy, hoofed legs, a long horned skull slung forward. T1 bare, a loin-rag, a stone axe ·
  // T2 rusty mail skirt, a chain lashed over the ribs, iron-ringed horns, a great axe · T3 black plate, spiked pauldrons, two runic axes
  function minotaur(pose, tier, minion) {
    const t2 = tier >= 2, t3 = tier >= 3, h = 47, { c, g, cx, fy, P } = stage(h, 2.3, 1.7, 0.46), R = A.rng(19 + tier + (pose.walk || 0) + (minion ? 7 : 0)), glows = [];
    const ph = (pose.walk || 0) * PI / 2, atk = pose.atk || 0, sw = atk ? 0 : Math.sin(ph), cw = atk ? 0 : Math.cos(ph), lf = atk === 2 ? 2.5 : atk === 1 ? -1 : 0, GA = G.Gait && G.Gait.two(pose, { A: 9.6, up: 4.4, leg: 17, bob: 2, n: 1.6, f: 0.6, L: 5.2, fc: 0.6, kind: 'cloven' }), by = GA ? 1 - GA.bob : atk ? 0 : -Math.abs(cw) * 0.8;
    const bone = minion ? '#d6ccb2' : BONE, far = shade(bone, -0.3), dk = '#2a1c18', hollow = '#160c10', hornC = minion ? '#e4dcc4' : '#efe6cc', eye = minion ? NECRO : EMBER, rune = eye;
    const hip = [0, -17.5 + by], ch = [1 + lf * 0.6, -28.5 + by], shN = [ch[0] - 3.4, ch[1] - 4.8], shF = [ch[0] + 5.6, ch[1] - 5.2], hd = [ch[0] + 7.5 + lf * 0.4, ch[1] - 9.5 + (atk === 2 ? 1 : 0)];
    const at = (s, a, r) => [s[0] + Math.cos(a) * r, s[1] + Math.sin(a) * r], arms = (s, e, d, cc) => { boneAt(P, s, e, 1.9, cc, 0.9); boneAt(P, e, d, 1.7, cc, 0.9); };
    // far arm, at the front edge of the ribs (T3: a second axe, carried low ahead)
    { const e = at(shF, (atk === 1 ? 0.9 : atk ? 1.5 : 1.35) + sw * 0.3, 7), d = at(e, (atk === 1 ? 0.3 : atk ? 0.9 : 0.75) + sw * 0.3, 6.5); A.part(g, 'armF'); arms(shF, e, d, far); if (t3) P.seg(mix2(e, d, 0.15), mix2(e, d, 0.8), 2.2, 1.9, shade(PLATE, -0.1), 0.5);
      if (t3 && !pose.unarmed) { A.part(g, 'weaponF'); weapon(P, g, 'axe', d[0], d[1], 0.55 - sw * 0.15, 1.5, tier, glows, rune); } A.part(g, 'armF'); P.mus(d[0], d[1], 1.9, 1.7, 0, far, 0.5); var haB = d, elB = e; }
    A.part(g, 'armF'); P.mus(shF[0], shF[1], 2.5, 2.3, 0, far, 0.6);
    if (t3) { P.mus(shF[0] + 0.4, shF[1] - 1, 3.4, 2.7, 0.2, shade(PLATE, -0.1), 0.6, 0.4); P.p([[shF[0] + 0.4, shF[1] - 2.6], [shF[0] + 3.2, shF[1] - 6], [shF[0] + 2.4, shF[1] - 2.4]], shade(BONE, -0.2)); }
    // legs: up on the hocks. hip, knee thrust forward, hock set back, a split hoof
    const J = {}, leg = (o, st, near) => { const cc = near ? bone : far, Fg = GA && (near ? GA.n : GA.f), D = Fg && G.Gait.digi(Fg, [hip[0] + (near ? 1.4 : -1.6), hip[1] + 0.5], Fg.X - Fg.x, -1.8, [-1.8, -3.8], 9.4, 8.6, 1), lift = Fg ? -Fg.y : Math.max(0, near ? cw : -cw) * 1.6, hp = [hip[0] + (Fg ? (near ? 1.4 : -1.6) : o), hip[1] + 0.5], kn = Fg ? D.kn : [o + 3.4 + st * 0.6, -10.8 - lift * 0.6], hk = Fg ? D.hk : [o - 1 + st, -5.4 - lift], ft = Fg ? [Fg.X, -1.8 - lift] : [o + 0.8 + st, -1.8 - lift];
      boneAt(P, hp, kn, 2.2, cc, 0.9); boneAt(P, kn, hk, 1.9, cc, 0.9); boneAt(P, hk, ft, 1.6, cc, 0.8);
      (Fg ? (d) => G.Gait.foot(g, Fg, ft[0] + 2.6, ft[0] - 1.6, -lift, d) : (d) => d())(() => { P.p([[ft[0] - 1.8, -2.9 - lift], [ft[0] + 1.7, -2.9 - lift], [ft[0] + 3.2, 0 - lift], [ft[0] - 2, 0 - lift]], near ? '#4a3c32' : '#30261e'); P.l(ft[0] - 1.2, -2.3 - lift, ft[0] + 1.2, -2.3 - lift, 0.9, near ? '#7a6654' : '#4a3c32'); P.px(ft[0] + 1, -1 - lift, '#140e0a'); }); // the hoof
      if (t3) { P.seg(mix2(kn, hk, 0.1), mix2(kn, hk, 0.95), 2.4, 1.9, near ? PLATE : shade(PLATE, -0.25), 0.5); P.mus(kn[0] + 0.4, kn[1], 2.3, 2.1, 0, near ? PLATEL : PLATE, 0.5, 0.4); } else if (t2 && near) P.seg(mix2(hk, ft, 0.1), mix2(hk, ft, 0.5), 2, 1.9, RUST, 0.4);
      J[near ? 'N' : 'F'] = [hp, kn, ft]; };
    A.part(g, 'legF'); leg(-3 - sw * 0.4, -sw * 3.4, false); A.part(g, 'legN'); leg(2.4 + sw * 0.4, sw * 3.4, true);
    // pelvis and lumbar spine
    A.part(g, 'torso', { zs: 1.15 }); P.mus(hip[0], hip[1], 5, 2.6, 0, bone, 0.7, 0.3); P.e(hip[0] - 1.6, hip[1] + 0.4, 1.2, 1, hollow); P.e(hip[0] + 2, hip[1] + 0.4, 1.2, 1, hollow);
    for (let k = 0; k < 4; k++) { const s = mix2([ch[0] - 0.5, ch[1] + 6], [hip[0], hip[1] - 2], k / 3); P.mus(s[0], s[1], 2, 1.3, 0, k % 2 ? bone : shade(bone, -0.12), 0.6, 0.25); }
    // the great ribcage: a dark barrel, ribs curling round it from the spine to the breastbone, each on its own shadow
    P.er(ch[0], ch[1], 8.6, 7.4, 0.05, dk); P.er(ch[0], ch[1] + 0.2, 7.8, 6.6, 0.05, hollow); P.er(ch[0] - 1, ch[1] + 0.5, 2.6, 4.6, 0, '#3a1c1c');
    for (let k = 0; k < 5; k++) { const y = ch[1] - 5.2 + k * 2.5, w = [6.6, 7.6, 7.8, 7, 5.4][k]; P.curve(ch[0] - w, y - 0.4, ch[0] - w * 0.2, y + 3, ch[0] + w * 0.78, y + 0.3, 1.5, k > 2 ? shade(bone, -0.16) : bone); P.curve(ch[0] - w * 0.9, y - 0.9, ch[0] - w * 0.45, y + 0.9, ch[0], y + 1.1, 0.7, shade(bone, 0.3)); P.l(ch[0] + w * 0.78, y + 0.3, ch[0] + w, y + 1.4, 1, shade(bone, -0.32)); }
    P.seg([ch[0] + 4.7, ch[1] - 5], [ch[0] + 4.3, ch[1] + 2], 1.2, 0.9, bone, 0.4); // breastbone
    P.seg([shF[0] - 1, shF[1]], [shN[0] + 1, shN[1] - 0.4], 1.3, 1.4, bone, 0.6);
    if (t2 && !t3) for (let k = 0; k < 9; k++) { const s = mix2([ch[0] - 6.5, ch[1] - 5.5], [ch[0] + 5.5, ch[1] + 6], k / 8); P.er(s[0], s[1], k % 2 ? 1 : 1.5, k % 2 ? 1.4 : 0.9, 0.8, k % 2 ? RUSTD : '#a8784a'); } // the chain
    // the skirt
    if (t3) { for (let k = 0; k < 4; k++) P.poly([[-5.4 + k * 2.8, hip[1] - 0.6], [-2.8 + k * 2.8, hip[1] - 0.6], [-2.6 + k * 2.9 + sw * 0.4, hip[1] + 5 - (k % 2)], [-5.6 + k * 2.9 + sw * 0.4, hip[1] + 5 - (k % 2)]], k % 2 ? PLATE : shade(PLATE, 0.14), 0.5); P.l(-5.4, hip[1] - 0.8, 5.8, hip[1] - 0.8, 1.6, PLATEL); glows.push([0.5, hip[1] - 0.8, rune]); }
    else { const cc = t2 ? RUST : minion ? '#3f4032' : '#5a3228'; P.cloth([-5, hip[1] - 1], [5.4, hip[1] - 1], [-5.8 - sw * 0.6, hip[1] + 6], [6 + sw * 0.8, hip[1] + 5.4], cc, { n: 5, rag: t2 ? 1 : 3.4 }); if (t2) { const Rs = A.rng(5); for (let y = 0; y < 5; y++) for (let x = -5; x < 6; x++) if ((x + y) & 1) P.px(x, hip[1] + y, shade(RUST, Rs() < 0.4 ? 0.3 : -0.35)); } P.l(-5.2, hip[1] - 1.1, 5.6, hip[1] - 1.1, 1.5, '#3a2618'); if (t2) P.e(1.4, hip[1] - 1.1, 1.2, 1.1, '#c8a050'); }
    // near arm: pauldron and weapon, over everything
    const a = atk === 1 ? -2.45 : atk === 2 ? 0.5 : -0.5 + sw * 0.08, e = at(shN, atk === 1 ? -2.35 : atk === 2 ? 0.5 : 1.05 - sw * 0.2, 8.2), d = at(e, atk === 1 ? -1.35 : atk === 2 ? 0.15 : -0.02 - sw * 0.15, 8);
    const nearArm = () => {
    A.part(g, 'armN'); arms(shN, e, d, bone); if (t3) P.seg(mix2(e, d, 0.15), mix2(e, d, 0.8), 2.3, 2, PLATE, 0.5);
    P.mus(shN[0], shN[1], 2.7, 2.5, 0, bone, 0.6, 0.35);
    if (t3) { P.mus(shN[0] + 0.2, shN[1] - 0.8, 3.9, 3.1, 0.15, PLATE, 0.7, 0.5); for (const q of [-1.8, 1.4]) P.p([[shN[0] + q - 1, shN[1] - 3], [shN[0] + q * 1.7, shN[1] - 7], [shN[0] + q + 1.1, shN[1] - 3]], BONE); glows.push([shN[0], shN[1] - 0.4, rune]); } else if (t2) { P.mus(shN[0] + 0.2, shN[1] - 0.7, 3.5, 2.7, 0.1, RUST, 0.6, 0.4); P.px(shN[0], shN[1] - 1, '#e0b860'); }
    A.part(g, 'weaponN'); if (!pose.unarmed) weapon(P, g, t3 ? 'axe' : t2 || minion ? 'greataxe' : 'stoneaxe', d[0], d[1], a, t3 ? 1.75 : 1.75, minion ? Math.min(2, tier) : tier, glows, rune);
    A.part(g, 'armN'); P.mus(d[0], d[1], 2, 1.8, 0, bone, 0.6, 0.35);
    };
    // neck vertebrae
    A.part(g, 'neck'); for (let k = 0; k < 4; k++) { const s = mix2([ch[0] + 1, ch[1] - 6], [hd[0] - 2.6, hd[1] + 1.6], k / 3); P.mus(s[0], s[1], 2.1, 1.7, 0.5, k % 2 ? bone : shade(bone, -0.14), 0.7, 0.25); }
    if (t3) { P.mus(ch[0] + 2.4, ch[1] - 6.6, 4.2, 2.1, -0.25, PLATE, 0.6, 0.45); glows.push([ch[0] + 3, ch[1] - 6.6, rune]); } // gorget
    // the skull: horns, broad brow, a long tapering muzzle, a hanging jaw
    const [x, y] = hd, X = (v) => x + v, Y = (v) => y + v, op = atk === 2 ? 2 : 0, tipC = t3 ? '#2a2c36' : hornC, L = t2 || minion ? 1.12 : 1;
    const horn = (pts, cc) => { for (let i = 0; i < 3; i++) { const r = 1.75 - i * 0.45; P.cap(X(pts[i][0]), Y(pts[i][1]), X(pts[i + 1][0]), Y(pts[i + 1][1]), r + 0.5, r + 0.05, OLC(cc)); } for (let i = 0; i < 3; i++) P.seg([X(pts[i][0]), Y(pts[i][1])], [X(pts[i + 1][0]), Y(pts[i + 1][1])], 1.75 - i * 0.45, 1.3 - i * 0.42, i > 1 ? tipC : cc); if (t2) P.mus(X(mix2(pts[0], pts[1], 0.7)[0]), Y(mix2(pts[0], pts[1], 0.7)[1]), 1.9, 1.5, 0.6, t3 ? PLATE : IRON, 0.3, 0.5); };
    A.part(g, 'horn', { z: -0.3, mirror: false }); horn([[2.4, -3], [6 * L, -4.6 * L], [8 * L, -7.4 * L], [7.2 * L, -10.4 * L]], shade(hornC, -0.2));
    A.part(g, 'head'); P.poly([[X(1), Y(3 + op * 0.4)], [X(8.6), Y(4.6 + op)], [X(8), Y(6.4 + op)], [X(0.6), Y(5 + op * 0.4)]], shade(bone, -0.2), 0.5); if (op) P.p([[X(2), Y(3)], [X(9), Y(3.4)], [X(8.4), Y(4.8 + op)], [X(2), Y(4 + op * 0.4)]], hollow);
    for (const v of [3, 5, 7]) P.l(X(v), Y(4.2 + op * 0.9), X(v), Y(3.4 + op * 0.8), 0.9, '#f4ead2');
    P.poly([[X(0), Y(-3.4)], [X(4), Y(-2.6)], [X(10), Y(0.6)], [X(10.6), Y(2.6)], [X(9.4), Y(4)], [X(2), Y(4)], [X(-1.6), Y(2)]], shade(bone, -0.2), 0.7);
    P.p([[X(0), Y(-3)], [X(4), Y(-2.3)], [X(9.6), Y(0.8)], [X(9.6), Y(2.2)], [X(3), Y(2.6)], [X(-1), Y(1.4)]], bone); P.mus(X(-0.2), Y(-0.9), 4, 3.3, 0, bone, 0, 0.35); P.l(X(3.4), Y(-2), X(8.8), Y(0.7), 0.9, shade(bone, 0.3));
    for (const v of [3.2, 5.2, 7.2, 9]) P.l(X(v), Y(3.6), X(v), Y(4.6), 0.9, '#f8f0dc');
    P.er(X(1.6), Y(-0.3), 1.9, 1.7, 0.3, hollow); P.l(X(-0.6), Y(-2.5), X(3.8), Y(-1.8), 1.2, shade(bone, -0.1)); P.er(X(8.8), Y(1.7), 1, 0.75, 0.4, hollow); P.l(X(4.2), Y(0.9), X(6.8), Y(1.6), 0.8, shade(bone, -0.4)); // socket, brow, nostril, cheek seam
    if (!t2) { P.l(X(-2.6), Y(-2.6), X(-1.4), Y(-0.6), 0.8, shade(bone, -0.55)); P.l(X(-1.4), Y(-0.6), X(-2.2), Y(0.6), 0.8, shade(bone, -0.55)); } else { g.strokeStyle = t3 ? '#8a94a6' : '#9a9ea6'; g.lineWidth = 0.9; g.beginPath(); g.arc(X(10), Y(4.4), 1.5, -0.8, 3.6); g.stroke(); }
    A.part(g, 'horn', { z: 0.3, mirror: false }); horn([[-1.8, -2.6], [-5 * L, -4.6 * L], [-6 * L, -8 * L], [-4 * L, -11 * L]], hornC);
    nearArm();
    A.finish(c, { seed: 33 + tier + (pose.walk || 0), noise: 0.05, grad: 0.08 });
    glow(g, X(1.8), Y(-0.3), eye, true); A.part(g, null); for (const [gx, gy, gc] of glows) { dot(g, gx, gy, shade(gc, 0.3)); dot(g, gx, gy + 1, shade(gc, -0.35)); }
    loose(g); if (t3 || minion) motes(g, R, t3 ? 5 : 3, ch[0] - 9, ch[1] - 10, 18, 14, eye);
    return { c, ax: cx, ay: fy, h: 45, face: { x: cx + X(3), y: fy + Y(0), r: 7 }, grip: [d[0], d[1]], // (grip: the front fist, relative to the anchor; js/props.js)
      joints: { headX: [[X(-1), Y(0), X(9), Y(2.4), 3.6], [X(4), Y(-3.4), X(8 * L), Y(-7 * L), 2.2], [X(8 * L), Y(-7 * L), X(7.2 * L), Y(-10.4 * L), 1.8], [X(-3), Y(-3.6), X(-6 * L), Y(-7.6 * L), 2.2], [X(-6 * L), Y(-7.6 * L), X(-4 * L), Y(-11 * L), 1.8]], neck: [ch[0] + 2.5, ch[1] - 6.5], pelvis: hip.slice(), head: hd.slice(), hr: 5.5, tw: 7, aw: 1.9, lw: 2.2, shF: shN, elF: e, haF: d, shB: shF, elB, haB, hipF: J.N[0], knF: J.N[1], ftF: J.N[2], hipB: J.F[0], knB: J.F[1], ftB: J.F[2] } };
  }

  // ---------- wraith & spectre (floating, legless) ----------
  // No weapons: both fight with clawed, ghostly hands and feed on souls. The attack draws in (arms up, a breath in),
  // then lunges with both claws thrust out and the maw gaping while the victim's soul streams into it (the stream
  // itself is drawn live in battle by PAS.u_ghostly.onHit → soulStream).
  // wraith:  T1 hooded shroud with claws · T2 wrapped in chains, a soul lantern held out in its near hand · T3 spectral crown, longer glowing talons, the lantern still in its grip
  // spectre: T1 screaming ghost in tattered mail · T2 great helm with a jaw that drops open · T3 crowned, soul-chains, glowing talons
  function ghost(pose, tier, spectre) {
    const t2 = tier >= 2, t3 = tier >= 3, h = Math.round((spectre ? 35 : 31) * (t3 ? 1.08 : 1)), { c, g, cx, fy, P } = stage(h, 2.9, 1.75, 0.47), glows = [], R = A.rng((spectre ? 61 : 63) + tier + (pose.walk || 0));
    const ph = (pose.walk || 0) * PI / 2, wv = Math.sin(ph), fl = Math.cos(ph) * 0.03 * h, suck = pose.atk === 2, draw = pose.atk === 1, lean = (suck ? 0.09 : draw ? -0.05 : 0.02) * h;
    const body = spectre ? '#7268c0' : '#36465a', lit = spectre ? '#b0a6f2' : '#5a7088', dk = shade(body, -0.42), soul = spectre ? VIOLET : SOUL, bone = spectre ? '#e2dcff' : '#c8d8d4', q = 0.6;
    const top = -0.86 * h - fl, ch = [lean, top + 0.27 * h], hr = (spectre ? 0.15 : 0.135) * h, x = lean + 0.07 * h + (suck ? 0.05 * h : 0), y = top + hr, S = (dx) => [ch[0] + dx * h, ch[1] - 0.07 * h];
    // the shroud: strips of torn cloth streaming back from the shoulders to nothing
    const strip = (x0, w, len, bend, col, k) => { const s0 = [ch[0] + x0 * h, ch[1] + 0.02 * h], e = [s0[0] - (0.12 + bend) * h - lean * 0.8 + wv * (k % 2 ? 0.05 : -0.04) * h, ch[1] + len * h + (k % 2 ? wv : -wv) * 0.02 * h], mid = [s0[0] + (0.02 - bend * 0.2) * h, ch[1] + len * 0.55 * h];
      g.fillStyle = col; g.beginPath(); g.moveTo(s0[0] - w * h, s0[1]); g.quadraticCurveTo(mid[0] - w * 0.8 * h, mid[1], e[0], e[1]); g.quadraticCurveTo(mid[0] + w * 0.9 * h, mid[1] + 0.04 * h, s0[0] + w * h, s0[1]); g.fill(); };
    const lamp = !spectre && t2, arm = (sh0, a, len, near) => { const col = near ? body : dk, el = [sh0[0] + Math.cos(a + 0.5) * len * 0.45 * h, sh0[1] + Math.sin(a + 0.5) * len * 0.45 * h], hdp = [el[0] + Math.cos(a - 0.15) * len * 0.55 * h, el[1] + Math.sin(a - 0.15) * len * 0.55 * h], r = 0.05 * h;
      P.seg(sh0, el, r * 1.1, r, col, near ? q : 0); P.seg(el, mix2(el, hdp, 0.75), r, r * 1.15, col, near ? q : 0); // a sleeve that widens to a torn cuff
      P.cloth([el[0], el[1] + r * 0.4], [hdp[0] - Math.cos(a) * 0.04 * h, hdp[1] + r * 0.4], [el[0] - 0.04 * h, el[1] + 0.17 * h + wv * 0.02 * h], [hdp[0] - 0.05 * h, hdp[1] + 0.14 * h], col, { n: 3, rag: 3 });
      const cc = near ? bone : shade(bone, -0.32), n = 4, L = (t3 ? 0.17 : t2 ? 0.15 : 0.13) * h; P.mus(hdp[0], hdp[1], 0.032 * h, 0.028 * h, a, cc, 0.4);
      if (near && lamp) { for (let k = 0; k < 3; k++) { const kx = hdp[0] + (0.035 - k * 0.04) * h, ky = hdp[1] - 0.012 * h; P.curve(kx, ky, kx + 0.075 * h, ky + 0.03 * h, kx + 0.01 * h, ky + 0.085 * h, 1.05, k ? shade(cc, 0.15) : shade(cc, 0.3)); } return hdp; } // the hand that carries the lantern: its claws closed over the chain
      for (let k = 0; k < n; k++) { const ca = a + (k - 1.4) * (suck ? 0.42 : 0.3) + (suck ? 0 : 0.2), m0 = [hdp[0] + Math.cos(ca) * L * 0.55, hdp[1] + Math.sin(ca) * L * 0.55], t = [m0[0] + Math.cos(ca + 0.65) * L * 0.5, m0[1] + Math.sin(ca + 0.65) * L * 0.5]; P.l(hdp[0], hdp[1], m0[0], m0[1], 1.05, cc); P.l(m0[0], m0[1], t[0], t[1], 0.95, shade(cc, near ? 0.3 : 0)); if (t3 && near && k % 2) glows.push([t[0], t[1], soul]); }
      return hdp; };
    A.part(g, 'cape', { t: 3 }); strip(-0.1, 0.07, 0.42, 0.2, dk, 0); strip(0.03, 0.09, 0.62, 0.14, shade(body, -0.28), 1);
    const aF = suck ? -0.1 : draw ? -1.15 : 0.3 - wv * 0.1, aN = suck ? 0.1 : draw ? -0.12 : (lamp ? 0.2 : 0.5) + wv * 0.1; A.part(g, 'armF'); arm(S(0.07), aF, suck ? 0.33 : 0.3, false);
    A.part(g, 'robe'); strip(-0.07, 0.08, 0.55, 0.06, body, 0); strip(0.07, 0.08, 0.56, 0.04, shade(body, -0.16), 1); strip(-0.02, 0.07, 0.66, 0.02, shade(body, 0.08), 0); strip(-0.1, 0.035, 0.5, 0.1, lit, 1); strip(0.05, 0.03, 0.48, 0, lit, 0);
    // chest: ribs showing through (spectre) or a gathered shroud
    P.mus(ch[0], ch[1], 0.15 * h, 0.15 * h, 0.15, body, q, 0.28);
    if (spectre && !t2) { P.er(ch[0] + 0.03 * h, ch[1] + 0.01 * h, 0.085 * h, 0.09 * h, 0.1, '#332a66'); for (let k = 0; k < 3; k++) P.curve(ch[0] - 0.05 * h, ch[1] + (-0.05 + k * 0.05) * h, ch[0] + 0.03 * h, ch[1] + (-0.02 + k * 0.05) * h, ch[0] + 0.11 * h, ch[1] + (-0.05 + k * 0.05) * h, 1.05, k ? '#cfc8ff' : '#eae6ff'); }
    else if (spectre) { P.mus(ch[0] + 0.02 * h, ch[1], 0.14 * h, 0.12 * h, 0.1, '#a59cec', 0.6, 0.45); P.l(ch[0] + 0.05 * h, ch[1] - 0.1 * h, ch[0] + 0.05 * h, ch[1] + 0.1 * h, 1, '#e6e0ff'); P.curve(ch[0] - 0.1 * h, ch[1] + 0.05 * h, ch[0] + 0.03 * h, ch[1] + 0.13 * h, ch[0] + 0.14 * h, ch[1] + 0.04 * h, 1, '#5a50a0'); }
    else { P.curve(ch[0] - 0.08 * h, ch[1] - 0.1 * h, ch[0] - 0.02 * h, ch[1] + 0.02 * h, ch[0] - 0.08 * h, ch[1] + 0.16 * h, 1, dk); P.curve(ch[0] + 0.03 * h, ch[1] - 0.09 * h, ch[0] + 0.06 * h, ch[1] + 0.03 * h, ch[0] + 0.02 * h, ch[1] + 0.17 * h, 1, dk); P.curve(ch[0] - 0.03 * h, ch[1] - 0.09 * h, ch[0] + 0.02 * h, ch[1] + 0.03 * h, ch[0] - 0.03 * h, ch[1] + 0.15 * h, 0.9, lit); }
    if (t2) { const cc = spectre ? '#d8d2ff' : '#9aa6b2'; for (const o of t3 ? [0, 0.1] : [0.03]) for (let k = 0; k < 8; k++) { const px = ch[0] + (-0.14 + k * 0.042) * h, py = ch[1] + (-0.03 + o + k * 0.018) * h; P.e(px, py, 1.1, 0.9, k % 2 ? shade(cc, -0.4) : cc); } }
    let hdN; const nearArm = () => { A.part(g, 'armN'); hdN = arm([ch[0] - 0.05 * h, ch[1] - 0.02 * h], aN, suck ? 0.5 : draw ? 0.44 : 0.42, true); }; // (the near shoulder, back on the shroud)
    // the head
    A.part(g, 'head'); if (spectre) { // no flesh to it: the veil simply rises into a head, with two lights burning in its shadow. Feeding, the cloth hollows below them
      const op = suck ? 1 : draw ? 0.4 : 0;
      for (let k = 0; k < 3; k++) P.curve(x - hr * 0.7, y - hr * (0.5 - k * 0.45), x - hr * 1.7, y - hr * (0.3 - k * 0.45) + wv, x - hr * (2.3 - k * 0.25) - lean * 0.3, y + hr * (0.75 + k * 0.4) - wv, 1.7 - k * 0.2, k % 2 ? lit : shade(body, -0.1)); // its edge trailing off behind
      const vl = shade(body, 0.2); // the veil runs down over the shoulders and chest in torn points, one cloth with the rest of it
      P.poly([[x - hr * 0.9, y - hr * 0.8], [x - hr * 0.1, y - hr * 1.25], [x + hr * 0.7, y - hr * 1.0], [x + hr * 1.1, y - hr * 0.2], [x + hr * 0.95, y + hr * 0.7], [x + hr * (0.62 + op * 0.25), y + hr * (1.5 + op * 0.2)], [x + hr * 0.35, y + hr * 2.5], [x - hr * 0.05, y + hr * 1.75], [x - hr * 0.55, y + hr * 3.1], [x - hr * 0.95, y + hr * 1.95], [x - hr * 1.75, y + hr * 2.5], [x - hr * 1.55, y + hr * 1.1], [x - hr * 1.15, y + hr * 0.1]], vl);
      P.mus(x - hr * 0.2, y - hr * 0.48, hr * 0.92, hr * 0.74, -0.1, lit, 0, 0.3); P.poly([[x - hr * 1.0, y - hr * 0.3], [x - hr * 0.55, y - hr * 0.1], [x - hr * 0.75, y + hr * 1.0], [x - hr * 1.25, y + hr * 1.9], [x - hr * 1.3, y + hr * 0.8]], shade(body, 0.34)); // the lit crown, the light running down its back
      P.er(x + hr * 0.45, y + hr * 0.02, hr * 0.66, hr * 0.27, 0.05, shade(body, -0.34)); // the brow's shadow, where its eyes are
      P.curve(x + hr * 0.05, y + hr * 0.7, x - hr * 0.1, y + hr * 1.3, x - hr * 0.4, y + hr * 2.3, 1, shade(body, -0.05)); // one long fold falling from the cheek
      if (op) P.er(x + hr * 0.55, y + hr * (0.72 + op * 0.12), hr * 0.24, hr * (0.1 + op * 0.3), 0.05, shade(body, -0.45)); }
    else { const op = suck ? 0.45 : 0; P.poly([[x - hr * 1.35, y + hr * 1.3], [x - hr * 1.4, y + hr * 0.1], [x - hr * 1.15, y - hr * 0.8], [x - hr * 0.55, y - hr * 1.95], [x + hr * 0.1, y - hr * 1.6], [x + hr * 0.85, y - hr * 0.95], [x + hr * 1.2, y - hr * 0.15], [x + hr * 0.95, y + hr * 1.0], [x + hr * 0.2, y + hr * 1.5]], shade(body, -0.22), 0.5); // a peaked cowl
      P.mus(x - hr * 0.45, y - hr * 0.5, hr * 0.85, hr * 0.98, -0.3, body, 0, 0.35); P.er(x + hr * 0.38, y + hr * (0.12 + op * 0.5), hr * 0.76, hr * (0.8 + op), 0.05, '#080c12'); P.er(x + hr * 0.42, y - hr * 0.02, hr * 0.62, hr * 0.26, 0, '#123c3a'); // the void inside, lit faintly by its own eyes
      P.curve(x - hr * 0.3, y + hr * 0.6, x - hr * 0.42, y - hr * 0.7, x + hr * 0.6, y - hr * 0.78, 1.1, lit); }
    if (t3) { const cr = spectre ? '#f0ecff' : '#a8f4e4'; for (let k = 0; k < 4; k++) P.poly([[x + hr * (-0.95 + k * 0.5), y - hr * 0.85], [x + hr * (-0.8 + k * 0.5), y - hr * (k % 2 ? 1.75 : 2.35)], [x + hr * (-0.45 + k * 0.5), y - hr * 0.9]], k % 2 ? shade(cr, -0.2) : cr); P.l(x - hr * 0.98, y - hr * 0.88, x + hr * 1.0, y - hr * 0.95, 1.5, cr); glows.push([x + hr * 0.1, y - hr * 0.92, soul]); }
    nearArm();
    A.finish(c, { seed: 71 + tier + (pose.walk || 0), noise: 0.05, outline: spectre ? '#1a1430' : '#0a1014' });
    if (spectre) { eyeN(g, hr); glow(g, x + hr * 0.12, y, '#ffffff', false); eyeF(g, hr); glow(g, x + hr * 0.78, y, '#ffffff', false); } else { eyeN(g, hr); glow(g, x + hr * 0.15, y - hr * 0.05, SOUL, false); eyeF(g, hr); glow(g, x + hr * 0.72, y - hr * 0.05, SOUL, false); } A.part(g, null);
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    loose(g); if (suck) for (let k = 0; k < 4; k++) dot(g, x + hr * (1.4 + k * 0.7), y + hr * (0.7 - Math.sin(k * 1.6) * 0.4), k === 0 ? shade(soul, 0.5) : soul); // the tail of a soul being drawn in
    loose(g); motes(g, R, t3 ? 8 : t2 ? 5 : 3, -0.35 * h, -0.5 * h, 0.4 * h, 0.45 * h, soul);
    const ropes = !spectre && t2 ? [{ x: cx + ch[0] - 0.12 * h, y: fy + ch[1] + 0.2 * h, a: 1.8, s: WRAITH_CHAIN }] : null; if (ropes) ropes.push({ x: cx + hdN[0], y: fy + hdN[1] + 0.05 * h, a: 1.5, s: WRAITH_LANTERN }); // (the soul lantern swings from its hand)
    return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.35, y: fy + y + hr * 0.1, r: hr * 1.35 }, ropes, ex: cx + hdN[0], ey: fy + hdN[1] };
  }

  // robed casters share a body: a mantle, a long robe with folds over the legs, boots at the hem
  function robed(P, m, h, robe, o = {}) { const { chest: ch, hipC: hp, sw } = m, w = o.w || 1;
    if (o.mark) A.part(o.mark, 'cape'); if (o.back !== false) P.cloth([ch[0] - 0.13 * h * w, ch[1] - 0.1 * h], [ch[0] + 0.04 * h, ch[1] - 0.12 * h], [hp[0] - 0.29 * h * w - sw * 0.03 * h, -0.025 * h], [hp[0] + 0.02 * h, -0.02 * h], o.cloak || shade(robe, -0.32), { n: 6, rag: 3.5, q: 0.5, bow: -0.035 * h });
    if (o.mark) A.part(o.mark, 'robe'); tipped(P.g, m.footF, () => P.mus(m.footF[0] + 0.03 * h, m.footF[1] - 0.02 * h, 0.06 * h, 0.028 * h, 0, '#2c2019')); tipped(P.g, m.footN, () => P.mus(m.footN[0] + 0.035 * h, m.footN[1] - 0.02 * h, 0.065 * h, 0.03 * h, 0, '#3a2a20'));
    const l = Math.min(m.footN[0], m.footF[0]) - 0.1 * h * w, r = Math.max(m.footN[0], m.footF[0]) + 0.07 * h * w; P.cloth([hp[0] - 0.115 * h * w, hp[1] - 0.05 * h], [hp[0] + 0.12 * h * w, hp[1] - 0.05 * h], [l, -0.035 * h], [r, -0.03 * h], robe, { n: 7, rag: o.rag == null ? 2.2 : o.rag, q: 0.6, bow: 0.012 * h });
    P.mus(Math.min(m.knN[0] - 0.01 * h, r - 0.075 * h), m.knN[1] + 0.02 * h, 0.04 * h, 0.08 * h, 0.1, shade(robe, 0.06), 0, 0.14); // the leading knee under the cloth
    P.mus((ch[0] + hp[0]) / 2, hp[1] - 0.08 * h, 0.12 * h * w, 0.09 * h, 0, shade(robe, -0.06)); P.mus(ch[0], ch[1] - 0.005 * h, 0.145 * h * w, 0.12 * h, 0.1, robe, 0.6, 0.26); P.curve(ch[0] + 0.05 * h, ch[1] - 0.09 * h, ch[0] + 0.02 * h, ch[1] + 0.03 * h, hp[0] + 0.03 * h, hp[1] - 0.05 * h, 1, shade(robe, -0.45)); return [l, r]; }
  const sleeve = (P, s, e, d, r, col, hand, q, h, drop = 0.1) => { P.seg(s, e, r, r * 0.95, col, q); P.seg(e, mix2(e, d, 0.8), r * 0.95, r * 1.2, col, q); const k = mix2(e, d, 0.85); if (drop) P.cloth([e[0], e[1] + r * 0.3], [k[0] + r * 0.4, k[1]], [e[0] + (k[0] - e[0]) * 0.2, e[1] + drop * h * 0.7], [k[0] - r * 0.1, k[1] + drop * h], col, { n: 3, rag: 1.6 }); P.er(k[0] + r * 0.15, k[1], r * 0.7, r * 0.95, Math.atan2(d[1] - e[1], d[0] - e[0]), shade(col, -0.6)); P.mus(d[0], d[1], r * 0.8, r * 0.72, 0, hand, 0.4); };
  const smallSkull = (P, x, y, r) => { P.mus(x, y - r * 0.15, r, r * 0.9, 0, BONE, 0.5, 0.3); P.r(x - r * 0.35, y + r * 0.5, r * 1.0, r * 0.5, shade(BONE, -0.22)); P.px(x - r * 0.15, y, '#120a0c'); P.px(x + r * 0.55, y, '#120a0c'); };
  // a cowl: the hood's outer shape, its lit crown, the hollow the face looks out of
  const cowl = (P, x, y, hr, c, peak = 0) => { P.poly([[x - hr * 1.3, y + hr * 1.35], [x - hr * (1.45 + peak * 0.6), y + hr * 0.1], [x - hr * (1.15 + peak), y - hr * 0.95], [x - hr * 0.2, y - hr * 1.5], [x + hr * 0.75, y - hr * 1.15], [x + hr * 1.15, y - hr * 0.35], [x + hr * 0.95, y + hr * 1.15], [x + hr * 0.1, y + hr * 1.6]], shade(c, -0.25), 0.5);
    P.mus(x - hr * 0.42, y - hr * 0.42, hr * 0.98, hr * 0.98, -0.3, c, 0, 0.3); P.er(x + hr * 0.35, y + hr * 0.12, hr * 0.78, hr * 0.94, 0.05, '#0a080c'); P.curve(x - hr * 0.35, y + hr * 0.7, x - hr * 0.4, y - hr * 0.7, x + hr * 0.6, y - hr * 0.86, 1, shade(c, 0.28)); };

  Object.assign(G.Sculpt, { robed, sleeve, eyeN, eyeF, eyeM, loose });

  // ---------- necromancer (bare bones at every tier): T1 patched rags, an iron circlet, a gnarled staff · T2 skull pauldrons, golden crown, skull staff · T3 lich-lord: black robes, runes, floating grimoire, orbiting skulls ----------
  function necromancer(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3, h = t3 ? 38 : 36, u = h / 21, { c, g, cx, fy, P } = stage(h, 2.7, 1.95), glows = [], R = A.rng(101 + tier + (pose.walk || 0));
    const m = posed(pose, h, { hunch: 0.3, headR: 0.122, robe: true }); if (!pose.unarmed && !m.atk) { m.hdN[0] += 0.03 * h; m.hdN[1] += 0.01 * h; const e = ik2(m.shN, m.hdN, 0.18 * h, 0.18 * h, -1); m.elN[0] = e[0]; m.elN[1] = e[1]; } const { chest: ch, hipC: hp, head: hd, hr, shN, shF, hdN, hdF, elN, elF } = m, [x, y] = hd, pa = m.ph;
    const robe = t3 ? '#33204a' : t2 ? '#4a2a5e' : '#57504c', trim = t3 ? '#8a62b8' : '#b09a68', q = 0.6;
    A.part(g, 'flat', { z: 0.5, t: 2 }); if (t3) smallSkull(P, ch[0] - 0.33 * h + Math.cos(pa) * 1.5, ch[1] - 0.14 * h, 0.055 * h);
    A.part(g, 'armF'); sleeve(P, shF, elF, hdF, 0.045 * h, shade(robe, -0.35), shade(BONE, -0.2), 0, h);
    A.part(g, 'armF'); if (t2) smallSkull(P, shF[0] - 0.01 * h, shF[1] - 0.02 * h, 0.055 * h);
    A.part(g, 'weaponF'); if (t3) { const bx = ch[0] - 0.27 * h, by = ch[1] + 0.12 * h - Math.cos(pa) * 1; P.poly([[bx - 0.1 * h, by - 0.05 * h], [bx, by - 0.03 * h], [bx + 0.1 * h, by - 0.06 * h], [bx + 0.1 * h, by + 0.06 * h], [bx, by + 0.085 * h], [bx - 0.1 * h, by + 0.065 * h]], '#5a2438', 0.6); P.p([[bx - 0.085 * h, by - 0.05 * h], [bx, by - 0.025 * h], [bx, by + 0.06 * h], [bx - 0.085 * h, by + 0.045 * h]], '#efe4c8'); P.p([[bx + 0.085 * h, by - 0.055 * h], [bx, by - 0.025 * h], [bx, by + 0.06 * h], [bx + 0.085 * h, by + 0.04 * h]], '#d0c2a0'); glows.push([bx - 0.045 * h, by, NECRO], [bx + 0.045 * h, by, NECRO]); } // the floating grimoire
    const [l, r] = robed(P, m, h, robe, { cloak: t3 ? '#1d1428' : t2 ? '#2e1c3a' : '#3c3633', mark: g });
    A.part(g, 'robe'); if (t2) { P.l(l + 0.02 * h, -0.085 * h, r - 0.01 * h, -0.08 * h, 1.4, trim); if (t3) for (let k = 0; k < 4; k++) glows.push([l + (r - l) * (0.2 + k * 0.2), -0.14 * h, NECRO]); }
    else for (const [dx, dy, s] of [[-0.06, 0.12, 1], [0.05, 0.24, 1.2]]) { P.r(hp[0] + dx * h, hp[1] + dy * h, 0.07 * h * s, 0.06 * h, '#7a6a52'); P.px(hp[0] + dx * h, hp[1] + dy * h, '#2a2420'); P.px(hp[0] + (dx + 0.05) * h, hp[1] + (dy + 0.04) * h, '#2a2420'); } // patches
    P.l(hp[0] - 0.115 * h, hp[1] - 0.045 * h, hp[0] + 0.12 * h, hp[1] - 0.045 * h, 1.7, t2 ? '#3a271c' : '#a08c5c'); if (t2) for (let k = 0; k < 3; k++) smallSkull(P, hp[0] + (-0.075 + k * 0.075) * h, hp[1] - 0.025 * h, 0.036 * h); else P.l(hp[0] + 0.04 * h, hp[1] - 0.04 * h, hp[0] + 0.05 * h, hp[1] + 0.08 * h, 1, '#a08c5c');
    for (let k = 0; k < 3; k++) P.curve(ch[0] - 0.05 * h, ch[1] + (-0.05 + k * 0.045) * h, ch[0] + 0.03 * h, ch[1] + (-0.02 + k * 0.045) * h, ch[0] + 0.1 * h, ch[1] + (-0.055 + k * 0.045) * h, 0.95, k ? shade(BONE, -0.15) : BONE); // a necklace of ribs
    // the staff and the near sleeve over it
    const nearArm = () => {
    A.part(g, 'weaponN'); if (!pose.unarmed) weapon(P, g, 'staff', hdN[0], hdN[1], m.atk ? m.wa * 0.4 : -0.9, u, tier, glows);
    A.part(g, 'armN'); sleeve(P, shN, elN, hdN, 0.05 * h, robe, BONE, q, h); if (t2) { P.mus(shN[0] - 0.005 * h, shN[1] + 0.015 * h, 0.075 * h, 0.042 * h, 0.15, shade(BONE, -0.12), 0.6); P.l(shN[0] - 0.055 * h, shN[1] + 0.03 * h, shN[0] + 0.05 * h, shN[1] + 0.04 * h, 0.9, '#6a5a44'); for (let k = 0; k < 3; k++) P.px(shN[0] + (-0.035 + k * 0.032) * h, shN[1] + 0.045 * h, '#f4ead2'); if (t3) for (let k = 0; k < 3; k++) P.poly([[shN[0] + (-0.065 + k * 0.035) * h, shN[1] - 0.02 * h], [shN[0] + (-0.11 + k * 0.03) * h, shN[1] - 0.15 * h], [shN[0] + (-0.035 + k * 0.035) * h, shN[1] - 0.03 * h]], k % 2 ? shade(BONE, -0.2) : BONE); }
    };
    A.part(g, 'head'); { // a high collar (at the first tier the hood thrown back), the skull, the crown (first an iron circlet)
      if (!t2) P.mus(x - hr * 0.4, y + hr * 1.15, hr * 1.35, hr * 0.7, 0.1, robe, 0.5); else {      P.poly([[x - hr * 1.0, y + hr * 1.6], [x - hr * 1.9, y + hr * 0.3], [x - hr * 1.75, y - hr * 1.35], [x - hr * 0.8, y - hr * 0.9], [x + hr * 0.4, y + hr * 0.9], [x + hr * 1.3, y + hr * 0.7], [x + hr * 0.6, y + hr * 1.8]], shade(robe, -0.2), 0.5); P.curve(x - hr * 1.65, y - hr * 1.2, x - hr * 1.6, y + hr * 0.4, x - hr * 0.8, y + hr * 1.4, 1, trim); }
      skullAt(P, x, y, hr, BONE, m.atk === 2 ? 0.3 : 0); const cc = t3 ? '#584878' : t2 ? '#d8c898' : '#77716c', hk = t2 ? 1 : 0.55; for (let k = 0; k < 4; k++) { const a = x + hr * (-0.95 + k * 0.52); P.poly([[a, y - hr * 0.62], [a + hr * 0.1, y - hr * (0.62 + (k % 2 ? 0.98 : 1.58) * hk)], [a + hr * 0.48, y - hr * 0.7]], k % 2 ? shade(cc, -0.2) : cc); } P.l(x - hr * 0.98, y - hr * 0.62, x + hr * 0.92, y - hr * 0.7, 1.7, cc); P.l(x - hr * 0.9, y - hr * 0.75, x + hr * 0.4, y - hr * 0.84, 0.8, shade(cc, 0.45)); if (t3) glows.push([x + hr * 0.2, y - hr * 0.75, '#c890ff']); }
    nearArm();
    A.part(g, 'flat', { z: -0.5, t: 2 }); if (t3) smallSkull(P, ch[0] + 0.4 * h + Math.sin(pa) * 1.5, ch[1] - 0.24 * h, 0.05 * h);
    A.finish(c, { seed: 61 + tier + (pose.walk || 0), noise: 0.06 });
    eyeN(g, hr); dot(g, x + hr * 0.24, y + hr * 0.08, '#c8ff9a'); eyeF(g, hr); dot(g, x + hr * 0.84, y + hr * 0.08, NECRO); eyeN(g, hr); if (t3) glow(g, x + hr * 0.24, y + hr * 0.08, NECRO, false); A.part(g, 'weaponN');
    if (!pose.unarmed) for (let k = 0; k < (t3 ? 11 : t2 ? 7 : 5); k++) { g.fillStyle = k % 3 ? NECRO : '#e8ffd8'; g.fillRect(Math.round(hdN[0] + (R() - 0.4) * 3 * u), Math.round(hdN[1] - (t3 ? 12.2 : 11.2) * u - R() * 3 * u), 1, k % 2 ? 2 : 1); }
    A.part(g, null); for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false); loose(g); motes(g, R, t3 ? 9 : t2 ? 5 : 3, -0.3 * h, -0.9 * h, 0.6 * h, 0.8 * h, NECRO);
    return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.35, y: fy + y, r: hr * 1.5 }, joints: m.joints };
  }

  // ---------- necromancer (uncommon): a hooded grave-acolyte reading from an open tome, a bone wand spitting necrotic bolts
  //   T1 patched moss-black robe, rope belt, a leather tome, a plain bone wand with a green ember
  //   T2 deep-green robe with a bone-bead stole, a bone half-mask, a skull pauldron, an iron-clasped tome, the wand capped with a tiny skull
  //   T3 black-green vestments with glowing hem runes, a fan of finger bones behind the cowl, a floating tome shedding pages, a skull familiar ----------
  function necroAdept(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3, h = 33, { c, g, cx, fy, P } = stage(h, 2.7, 1.85), glows = [], R = A.rng(131 + tier * 7 + (pose.walk || 0) + (pose.shoot ? 40 : 0) + (pose.atk || 0) * 11);
    const m = posed(pose, h, { hunch: 0.6, headR: 0.125, robe: true }), { chest: ch, hipC: hp, head: hd, hr, shN, shF, hdN, hdF, elN, elF } = m, [x, y] = hd, cast = m.shot, up = m.atk === 1, down = m.atk === 2;
    const robe = t3 ? '#22484a' : t2 ? '#2f5a56' : '#5a4e48', skin = '#c2b8a4', trim = t3 ? '#5a9a4a' : '#d0be90', q = 0.6;
    const fam = t3 ? [ch[0] - 0.27 * h, ch[1] - 0.34 * h + Math.sin(m.ph) * 1] : null;
    A.part(g, 'flat', { t: 2 }); if (fam) { for (let k = 0; k < 4; k++) P.curve(fam[0] - 2 + k, fam[1] + 1.5, fam[0] - 3 + k, fam[1] + 4, fam[0] - 5 + k * 1.2 - m.sw, fam[1] + 6 + (k % 2) * 2, 1.2, k % 2 ? NECRO : '#3ab82a'); smallSkull(P, fam[0], fam[1], 0.08 * h); }
    A.part(g, 'spine'); if (t3) for (let k = 0; k < 5; k++) { const a = -2.95 + k * 0.32; P.l(x - hr * 0.6, y + hr * 0.4, x - hr * 0.6 + Math.cos(a) * hr * 2.5, y + hr * 0.4 + Math.sin(a) * hr * 2.5, 1.1, k % 2 ? BONE : shade(BONE, -0.25)); }
    // the open tome on its far arm, behind the robe and held out past it (T3: it floats)
    const bh = [ch[0] + 0.24 * h, ch[1] + (cast ? 0.17 : 0.2) * h - (up || cast ? 0 : m.sw * 0.5)], tb = t3 ? [ch[0] + 0.35 * h, ch[1] + 0.2 * h - Math.cos(m.ph)] : [bh[0] + 0.05 * h, bh[1] - 0.01 * h], cov = t3 ? '#2e5436' : t2 ? '#5a3524' : '#7a5230';
    A.part(g, 'armF'); const eF = ik2(shF, bh, 0.165 * h, 0.16 * h, -1); sleeve(P, shF, eF, bh, 0.045 * h, shade(robe, -0.2), t2 ? '#d8ccb0' : skin, 0.4, h, 0.07);
    A.part(g, 'weaponF'); P.poly([[tb[0] - 0.12 * h, tb[1] - 0.075 * h], [tb[0], tb[1] - 0.045 * h], [tb[0] + 0.12 * h, tb[1] - 0.085 * h], [tb[0] + 0.12 * h, tb[1] + 0.06 * h], [tb[0], tb[1] + 0.1 * h], [tb[0] - 0.12 * h, tb[1] + 0.07 * h]], cov, 0.6); P.p([[tb[0] - 0.1 * h, tb[1] - 0.075 * h], [tb[0], tb[1] - 0.045 * h], [tb[0], tb[1] + 0.07 * h], [tb[0] - 0.1 * h, tb[1] + 0.045 * h]], '#f0e6cc'); P.p([[tb[0] + 0.1 * h, tb[1] - 0.085 * h], [tb[0], tb[1] - 0.045 * h], [tb[0], tb[1] + 0.07 * h], [tb[0] + 0.1 * h, tb[1] + 0.035 * h]], '#cfc1a0');
    for (let k = 0; k < 2; k++) { P.l(tb[0] - 0.075 * h, tb[1] + (-0.03 + k * 0.04) * h, tb[0] - 0.025 * h, tb[1] + (-0.015 + k * 0.04) * h, 0.8, '#7a6a54'); P.l(tb[0] + 0.03 * h, tb[1] + (-0.015 + k * 0.04) * h, tb[0] + 0.075 * h, tb[1] + (-0.035 + k * 0.04) * h, 0.8, '#7a6a54'); }
    if (t2) { P.px(tb[0] - 0.12 * h, tb[1], '#a8acb4'); P.px(tb[0] + 0.11 * h, tb[1], '#a8acb4'); } if (t3) { glows.push([tb[0] - 0.05 * h, tb[1], NECRO], [tb[0] + 0.05 * h, tb[1], NECRO]); for (let k = 0; k < 2; k++) P.p([[tb[0] - (0.2 + k * 0.1) * h, tb[1] - (0.1 + k * 0.1) * h], [tb[0] - (0.13 + k * 0.1) * h, tb[1] - (0.13 + k * 0.1) * h], [tb[0] - (0.12 + k * 0.1) * h, tb[1] - (0.05 + k * 0.1) * h], [tb[0] - (0.19 + k * 0.1) * h, tb[1] - (0.03 + k * 0.1) * h]], k ? '#c8bc9e' : '#efe4c8'); }
    const [l, r] = robed(P, m, h, robe, { cloak: shade(robe, -0.42), mark: g });
    if (t2) P.l(l + 0.02 * h, -0.085 * h, r - 0.01 * h, -0.08 * h, 1.3, trim); if (t3) for (let k = 0; k < 4; k++) glows.push([l + (r - l) * (0.2 + k * 0.2), -0.145 * h, NECRO]);
    if (!t2) { P.r(hp[0] - 0.09 * h, hp[1] + 0.1 * h, 0.08 * h, 0.07 * h, '#7d6c54'); P.px(hp[0] - 0.09 * h, hp[1] + 0.1 * h, '#2a261e'); }
    A.part(g, 'robe'); P.l(hp[0] - 0.115 * h, hp[1] - 0.045 * h, hp[0] + 0.12 * h, hp[1] - 0.045 * h, 1.6, t2 ? '#33241a' : '#a08c5c'); if (t3) smallSkull(P, hp[0] + 0.03 * h, hp[1] - 0.03 * h, 0.045 * h); else P.l(hp[0] + 0.05 * h, hp[1] - 0.04 * h, hp[0] + 0.06 * h, hp[1] + 0.07 * h, 1, t2 ? BONE : '#a08c5c');
    if (t2) for (let k = 0; k < 6; k++) P.px(ch[0] + (-0.08 + k * 0.035) * h, ch[1] + (-0.06 + Math.sin(k / 5 * PI) * 0.08) * h, k % 2 ? '#f0e6cc' : '#8a7a5c'); // bone beads
    // the bone wand and near arm (0 = pointing ahead), over everything
    const a = cast ? -0.12 : up ? -1.95 : down ? 0.6 : -0.75 + m.sw * 0.1, dx = Math.cos(a), dy = Math.sin(a), L = (t3 ? 0.26 : 0.22) * h; let ember = null;
    const nearArm = () => {
    A.part(g, 'weaponN'); if (!pose.unarmed) { const tip = [hdN[0] + dx * L, hdN[1] + dy * L]; boneAt(P, [hdN[0] - dx * 0.05 * h, hdN[1] - dy * 0.05 * h], tip, 0.022 * h, BONE, 0); if (t2) smallSkull(P, tip[0], tip[1], 0.05 * h); if (t3) for (const s of [-1, 1]) P.l(tip[0], tip[1], tip[0] + dx * 2.4 - dy * s * 1.8, tip[1] + dy * 2.4 + dx * s * 1.8, 1, BONE); ember = [tip[0] + dx * (t2 ? 2.4 : 1.4), tip[1] + dy * (t2 ? 2.4 : 1.4)]; }
    A.part(g, 'armN'); sleeve(P, shN, elN, hdN, 0.05 * h, robe, t2 ? '#d8ccb0' : skin, q, h, 0.09); if (t2) { P.mus(shN[0], shN[1], 0.07 * h, 0.045 * h, 0, shade(robe, -0.2), 0.4); smallSkull(P, shN[0] - 0.01 * h, shN[1] + 0.005 * h, 0.05 * h); }
    };
    A.part(g, 'head'); cowl(P, x, y, hr, robe, 0.5);
    if (!t3) { P.mus(x + hr * 0.42, y + hr * 0.5, hr * 0.56, hr * 0.5, 0, t2 ? BONE : skin, 0, 0.2); P.l(x + hr * 0.2, y + hr * 0.72, x + hr * 0.8, y + hr * 0.7, 0.8, '#4a342c'); P.l(x - hr * 0.1, y + hr * 0.18, x + hr * 1.0, y + hr * 0.14, 1.6, t2 ? shade(BONE, -0.4) : '#1a1214'); }
    nearArm();
    A.finish(c, { seed: 133 + tier + (pose.walk || 0), noise: 0.06 });
    eyeN(g, hr); dot(g, x + hr * 0.2, y + hr * 0.12, '#c8ff9a'); eyeF(g, hr); dot(g, x + hr * 0.78, y + hr * 0.12, NECRO); if (t3) { eyeN(g, hr); glow(g, x + hr * 0.2, y + hr * 0.1, NECRO, false); eyeF(g, hr); glow(g, x + hr * 0.82, y + hr * 0.1, NECRO, false); }
    A.part(g, 'weaponN'); if (ember) { glow(g, ember[0], ember[1], NECRO, cast || t3); if (cast || up || down) for (let k = 0; k < (t3 ? 9 : 6); k++) dot(g, ember[0] + (R() - 0.5) * 7, ember[1] + (R() - 0.5) * 7, k % 3 ? NECRO : '#e8ffd8'); }
    A.part(g, null); if (fam) { dot(g, fam[0] - 0.4, fam[1], NECRO); dot(g, fam[0] + 1.5, fam[1], NECRO); } for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    loose(g); if (down) for (let k = 0; k < 7; k++) dot(g, 0.32 * h + (R() - 0.5) * 10, -R() * 3, k % 2 ? NECRO : '#3ab82a'); // the ground stirs
    loose(g); motes(g, R, t3 ? 7 : t2 ? 4 : 2, -0.2 * h, -0.8 * h, 0.5 * h, 0.6 * h, NECRO);
    return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.35, y: fy + y + hr * 0.1, r: hr * 1.5 }, joints: m.joints };
  }

  // ---------- death knight (epic): a skeletal champion in black plate with a runic greatsword. A hybrid: it hurls necrotic
  // orbs while foes are far and cleaves two-handed once one closes in (the Solar's mechanic)
  //   T1 dented grave-iron, a closed iron mask under a pointed crown, a ragged grey cloak, a notched rune-sword with two dim runes
  //   T2 black plate edged in bone, a horned great helm with a glowing slit, a blood-red cloak, spiked pauldrons, a brighter rune-blade
  //   T3 frost-rimed black plate seamed with runes, a horned helm crowned in frost-iron, a skull pauldron, a long blade wreathed in cold ----------
  function deathKnight(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3, h = t3 ? 41 : 39, { c, g, cx, fy, P } = stage(h, 2.9, 1.95, 0.42), glows = [], R = A.rng(151 + tier * 9 + (pose.walk || 0) + (pose.atk || 0) * 5 + (pose.shoot ? 3 : 0)), ice = [];
    const m = posed(pose, h, { build: 1.3, headR: 0.112, stance: 0.06, aw: 0.045, lw: 0.055 }), { chest: ch, hipC: hp, head: hd, hr, shN, shF } = m, [x, y] = hd, cast = m.shot, wind = m.atk === 1, cleave = m.atk === 2, RUNE = '#7ae8ff', q = 0.7;
    const plate = t3 ? '#36425e' : t2 ? '#3c4252' : '#686c76', far = shade(plate, -0.35), trim = t3 ? '#a8e4f4' : t2 ? BONE : '#8a7458', cloak = t3 ? '#33284e' : t2 ? '#7a1c24' : '#5a5456';
    const grip = cast ? [ch[0] + 0.03 * h, ch[1] + 0.12 * h] : wind ? [ch[0] - 0.13 * h, ch[1] - 0.27 * h] : cleave ? [ch[0] + 0.27 * h, ch[1] + 0.05 * h] : [ch[0] + 0.17 * h, hp[1] - 0.05 * h + m.sw * 0.4], sa = cast ? -2.25 : wind ? -2.4 : cleave ? 0.3 : 0.92 + m.sw * 0.04, L = (t3 ? 0.64 : t2 ? 0.58 : 0.53) * h, dx = Math.cos(sa), dy = Math.sin(sa), at = (l, s = 0) => [grip[0] + dx * l - dy * s, grip[1] + dy * l + dx * s];
    const sword = () => { if (pose.unarmed) return; const gc = t3 ? '#a8e4f4' : t2 ? BONE : '#7a7e88', st = t3 ? '#4a5672' : t2 ? '#565c6c' : '#7e828c', w = (t3 ? 0.052 : 0.046) * h; P.l(...at(-0.13 * h), ...at(0), 1.6, '#3a271c'); P.mus(...at(-0.14 * h), 1.5, 1.4, 0, gc, 0.4);
      const b = [at(0.03 * h, -w), at(L * 0.84, -w * 0.85), at(L), at(L * 0.84, w * 0.85), at(0.03 * h, w)]; P.poly(b, shade(st, -0.3), 0.6); P.p([at(0.03 * h, -w), at(L * 0.84, -w * 0.85), at(L), at(0.03 * h, 0)], shade(st, 0.12)); P.l(...at(0.05 * h, -w * 0.8), ...at(L * 0.84, -w * 0.7), 0.9, t3 ? '#dcf6ff' : '#d2d8e0'); P.l(...at(0.05 * h, w * 0.1), ...at(L * 0.78, w * 0.1), 0.9, shade(st, -0.55));
      P.l(...at(0.02 * h, -0.095 * h), ...at(0.02 * h, 0.095 * h), 1.8, gc); if (t2) for (const s of [-1, 1]) P.l(...at(0.02 * h, s * 0.095 * h), ...at(0.07 * h, s * 0.125 * h), 1.3, gc); if (!t2) { P.px(...at(L * 0.5, w), '#22222a'); P.px(...at(L * 0.68, -w), '#22222a'); }
      const n = t3 ? 5 : t2 ? 3 : 2; for (let k = 0; k < n; k++) glows.push([...at(0.12 * h + k * (L * 0.62) / Math.max(1, n - 1)), RUNE]); if (t3) for (let k = 0; k < 6; k++) ice.push(at(0.1 * h + R() * L * 0.85, (R() - 0.5) * 0.2 * h)); };
    A.part(g, 'cape'); P.cloth([ch[0] - 0.16 * h, ch[1] - 0.1 * h], [ch[0] + 0.04 * h, ch[1] - 0.12 * h], [hp[0] - 0.33 * h - m.sw * 0.04 * h, -0.07 * h], [hp[0] - 0.02 * h, -0.05 * h], cloak, { n: 6, rag: 4, q: 0.5, bow: -0.05 * h }); if (t3) for (let k = 0; k < 3; k++) glows.push([hp[0] - (0.27 - k * 0.07) * h, -0.15 * h, RUNE]);
    let orb = null; A.part(g, 'armF'); if (cast) { const hdp = [ch[0] + 0.33 * h, ch[1] - 0.05 * h], e = ik2(shF, hdp, 0.21 * h, 0.21 * h, -1); armOf(P, shF, e, hdp, 0.05 * h, far, shade(plate, -0.15), 0.4); orb = [hdp[0] + 0.1 * h, hdp[1] - 0.02 * h]; P.mus(orb[0], orb[1], 0.09 * h, 0.09 * h, 0, '#2f9a40', 0.4, 0.5); }
    if (!cast) { const p = at(-0.1 * h), e = ik2(shF, p, 0.21 * h, 0.21 * h, -1); armOf(P, shF, e, p, 0.048 * h, far, shade(plate, -0.2), 0.4); } // the far hand low on the grip
    A.part(g, 'armF'); P.mus(shF[0], shF[1] - 0.005 * h, 0.08 * h, 0.06 * h, 0, far, 0.5);
    const lg = (hip, kn, ft, near) => { const c2 = near ? plate : far; legOf(P, hip, kn, ft, 0.066 * h, c2, near ? shade(plate, -0.12) : far, near ? q : 0, { cuff: near ? shade(plate, 0.06) : far, knee: near ? shade(plate, 0.2) : 0 }); tipped(g, ft, () => P.p([[ft[0] + 0.1 * h, ft[1] - 0.045 * h], [ft[0] + 0.17 * h, ft[1]], [ft[0] + 0.08 * h, ft[1]]], shade(c2, -0.1))); if (near) { P.poly([[kn[0] + 0.035 * h, kn[1] - 0.02 * h], [kn[0] + 0.09 * h, kn[1] - 0.06 * h], [kn[0] + 0.05 * h, kn[1] + 0.02 * h]], t2 ? trim : shade(plate, 0.2)); if (t3) glows.push([kn[0] + 0.01 * h, kn[1] + 0.09 * h, RUNE]); } };
    A.part(g, 'legF'); lg(m.hipF, m.knF, m.footF, false); A.part(g, 'legN'); lg(m.hipN, m.knN, m.footN, true);
    // tassets, waist, breastplate
    A.part(g, 'torso', { zs: 1.25 }); P.mus(hp[0], hp[1] - 0.07 * h, 0.115 * h, 0.08 * h, 0, shade(plate, -0.3), 0.5); for (const [o, k] of [[-0.09, 0], [0.1, 1], [0.005, 2]]) { const tx = hp[0] + o * h; P.poly([[tx - 0.055 * h, hp[1] - 0.035 * h], [tx + 0.055 * h, hp[1] - 0.035 * h], [tx + 0.06 * h, hp[1] + 0.09 * h], [tx, hp[1] + 0.125 * h], [tx - 0.06 * h, hp[1] + 0.09 * h]], shade(plate, -0.12 + k * 0.05), 0.5); P.l(tx - 0.035 * h, hp[1] - 0.02 * h, tx - 0.04 * h, hp[1] + 0.07 * h, 0.9, shade(plate, 0.3)); if (t2) P.l(tx - 0.055 * h, hp[1] + 0.085 * h, tx, hp[1] + 0.115 * h, 0.9, trim); }
    plateAt(P, ch[0], ch[1] - 0.005 * h, 0.17 * h, 0.13 * h, 0.08, plate); P.curve(ch[0] - 0.13 * h, ch[1] + 0.04 * h, ch[0] + 0.02 * h, ch[1] + 0.12 * h, ch[0] + 0.15 * h, ch[1] + 0.03 * h, 1, shade(plate, -0.5)); P.curve(ch[0] + 0.045 * h, ch[1] - 0.11 * h, ch[0] + 0.065 * h, ch[1], ch[0] + 0.045 * h, ch[1] + 0.08 * h, 1, shade(plate, 0.45)); P.l(hp[0] - 0.12 * h, hp[1] - 0.045 * h, hp[0] + 0.13 * h, hp[1] - 0.045 * h, 1.7, '#2e2019'); smallSkull(P, hp[0] + 0.025 * h, hp[1] - 0.045 * h, 0.036 * h);
    if (t2) P.curve(ch[0] - 0.11 * h, ch[1] - 0.09 * h, ch[0] + 0.03 * h, ch[1] - 0.05 * h, ch[0] + 0.13 * h, ch[1] - 0.09 * h, 1.1, trim); else { P.er(ch[0] - 0.05 * h, ch[1] + 0.03 * h, 0.04 * h, 0.04 * h, 0, '#140d10'); P.l(ch[0] - 0.08 * h, ch[1] + 0.02 * h, ch[0] - 0.02 * h, ch[1] + 0.03 * h, 0.9, BONE); P.l(ch[0] - 0.075 * h, ch[1] + 0.045 * h, ch[0] - 0.025 * h, ch[1] + 0.055 * h, 0.9, shade(BONE, -0.2)); P.px(ch[0] + 0.09 * h, ch[1] + 0.02 * h, RUST); P.px(ch[0] + 0.02 * h, ch[1] + 0.07 * h, RUST); P.px(ch[0] - 0.09 * h, ch[1] - 0.05 * h, RUST); }
    if (t3) glows.push([ch[0] + 0.1 * h, ch[1] - 0.02 * h, RUNE], [ch[0] - 0.02 * h, ch[1] - 0.01 * h, RUNE], [ch[0] + 0.05 * h, ch[1] + 0.06 * h, RUNE]);
    // the sword passes between its two hands; then the near arm and its pauldron, over everything
    let e; const blade = () => { A.part(g, 'weaponN', { z: 0.4 }); sword(); }, nearArm = () => {
    A.part(g, 'armN'); e = ik2(shN, grip, 0.19 * h, 0.19 * h, wind ? 1 : -1); armOf(P, shN, e, grip, 0.05 * h, plate, shade(plate, -0.1), q, { fore: shade(plate, 0.05), cuff: shade(plate, 0.12) }); P.mus(e[0], e[1], 0.05 * h, 0.046 * h, 0, shade(plate, 0.15), 0.4, 0.4);
    plateAt(P, shN[0] + 0.005 * h, shN[1] + 0.035 * h, 0.075 * h, 0.045 * h, 0.1, shade(plate, -0.12)); if (t2) for (let k = 0; k < 3; k++) P.poly([[shN[0] + (-0.07 + k * 0.045) * h, shN[1] - 0.04 * h], [shN[0] + (-0.095 + k * 0.045) * h, shN[1] - (k === 1 ? 0.17 : 0.14) * h], [shN[0] + (-0.03 + k * 0.045) * h, shN[1] - 0.05 * h]], k % 2 ? shade(trim, -0.2) : trim); plateAt(P, shN[0], shN[1] - 0.005 * h, 0.095 * h, 0.065 * h, 0.05, plate, trim); if (t3) smallSkull(P, shN[0] + 0.005 * h, shN[1] - 0.005 * h, 0.05 * h);
    };
    // skull and helm
    A.part(g, 'head'); P.seg([ch[0] + 0.02 * h, ch[1] - 0.12 * h], [x - hr * 0.1, y + hr * 0.5], 0.045 * h, 0.04 * h, far); skullAt(P, x, y, hr, BONE, cleave ? 0.3 : 0);
    { const hc = t3 ? '#e0e8f0' : '#4a3c40', horn = (s, k, cc) => { if (!t2) return; P.poly([[x + hr * (s - 0.3), y - hr * 0.7], [x + hr * (s * 1.9 - 0.7), y - hr * 1.35 * k], [x + hr * (s * 1.9 - 1.0), y - hr * 2.7 * k], [x + hr * (s * 1.5 - 0.25), y - hr * 1.75 * k], [x + hr * (s + 0.25), y - hr * 0.95]], cc, 0.4); P.l(x + hr * (s * 1.8 - 0.65), y - hr * 1.4 * k, x + hr * (s * 1.9 - 0.9), y - hr * 2.3 * k, 0.9, shade(cc, 0.35)); }; A.part(g, 'horn', { z: -0.4, mirror: false }); horn(0.6, t3 ? 1.15 : 0.95, shade(hc, -0.25));
      A.part(g, 'head'); P.poly([[x - hr * 1.1, y + hr * 1.1], [x - hr * 1.2, y - hr * 0.45], [x - hr * 0.45, y - hr * 1.25], [x + hr * 0.7, y - hr * 1.1], [x + hr * 1.2, y - hr * 0.3], [x + hr * 1.2, y + hr * 0.7], [x + hr * 0.6, y + hr * 1.25], [x - hr * 0.3, y + hr * 1.3]], shade(plate, -0.22), 0.6); P.mus(x - hr * 0.25, y - hr * 0.45, hr * 0.85, hr * 0.72, -0.2, plate, 0, 0.5); P.p([[x - hr * 0.15, y - hr * 0.12], [x + hr * 1.18, y - hr * 0.2], [x + hr * 1.18, y + hr * 0.22], [x + hr * 0.6, y + hr * 0.28], [x + hr * 0.05, y + hr * 0.24]], '#05060c'); P.l(x + hr * 0.62, y + hr * 0.45, x + hr * 0.6, y + hr * 1.05, 1, '#05060c'); P.l(x - hr * 0.95, y - hr * 0.22, x + hr * 1.1, y - hr * 0.34, 1.1, trim); if (!t2) { P.poly([[x - hr * 0.8, y - hr * 0.95], [x - hr * 0.1, y - hr * 1.95], [x + hr * 0.8, y - hr * 0.95]], plate, 0.5); P.px(x + hr * 0.3, y - hr * 0.9, RUST); P.px(x - hr * 0.6, y - hr * 0.7, '#33363e'); } A.part(g, 'horn', { z: 0.4, mirror: false }); horn(-0.5, t3 ? 1.2 : 1, hc); A.part(g, 'hat'); if (t3) for (let k = 0; k < 3; k++) P.p([[x + hr * (-0.4 + k * 0.45), y - hr * 0.95], [x + hr * (-0.2 + k * 0.45), y - hr * 1.95], [x + hr * (k * 0.45), y - hr * 0.95]], k % 2 ? '#e4faff' : '#a8e4f4'); }
    blade(); nearArm();
    A.finish(c, { seed: 157 + tier + (pose.walk || 0), noise: 0.05, outline: '#0a0810' });
    if (t2) { eyeN(g, hr); glow(g, x + hr * 0.3, y + hr * 0.02, RUNE, t3); eyeF(g, hr); glow(g, x + hr * 0.92, y + hr * 0.02, RUNE, false); } else { eyeN(g, hr); dot(g, x + hr * 0.24, y + hr * 0.08, '#d0f6ff'); eyeF(g, hr); dot(g, x + hr * 0.84, y + hr * 0.08, RUNE); }
    A.part(g, null); for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false); for (const [a, b] of ice) dot(g, a, b, R() < 0.5 ? '#e8faff' : RUNE);
    A.part(g, 'weaponF', { t: 2 }); if (orb) { glow(g, orb[0], orb[1], NECRO, true); for (let k = 0; k < 8; k++) { const aa = R() * 6.283, rr = 4 + R() * 3; dot(g, orb[0] + Math.cos(aa) * rr, orb[1] + Math.sin(aa) * rr, k % 3 ? NECRO : '#e8ffd8'); } }
    if (t3) { loose(g); motes(g, R, 5, x - hr, y - hr, hr * 3.4, hr * 2, '#d8f6ff'); } // cold breath
    loose(g); if (cleave) for (let k = 0; k < (t3 ? 7 : 4); k++) dot(g, ...at(L * (0.5 + R() * 0.5), (R() - 0.7) * 0.25 * h), t2 ? RUNE : '#c8d0d8');
    const jn = Object.assign({}, m.joints, { haF: grip, elF: e }); return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.3, y: fy + y, r: hr * 1.5 }, joints: jn };
  }

  // ---------- vampire: T1 noble (tailcoat, claws) → T2 count (cape + rapier) → T3 lord (high collar, circlet, blood magic) ----------
  function vampire(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3, h = t3 ? 32 : 31, { c, g, cx, fy, P } = stage(h, 2.8, 1.8), m = posed(pose, h, { headR: 0.138, empty: !t2 }), { chest: ch, hipC: hp, head: hd, hr, shN, shF, hdN, hdF, elN, elF } = m, [x, y] = hd, q = 0.6;
    const coat = t3 ? '#4a1626' : t2 ? '#562034' : '#4e2a40', sl = shade(coat, 0.04), skin = '#efe2dc', legs = '#33283a', gold = '#f0c038';
    A.part(g, 'cape'); if (t2) { P.cloth([ch[0] - 0.16 * h, ch[1] - 0.11 * h], [ch[0] + 0.06 * h, ch[1] - 0.12 * h], [hp[0] - 0.34 * h - m.sw * 0.05 * h, -0.05 * h], [hp[0] + 0.02 * h, -0.04 * h], '#241420', { n: 6, rag: 2, q: 0.5, bow: -0.06 * h }); P.cloth([ch[0] - 0.06 * h, ch[1] - 0.08 * h], [ch[0] + 0.05 * h, ch[1] - 0.1 * h], [hp[0] - 0.16 * h - m.sw * 0.03 * h, -0.07 * h], [hp[0] + 0.02 * h, -0.06 * h], '#b01828', { n: 4, rag: 1.5 }); }
    A.part(g, 'armF'); armOf(P, shF, elF, hdF, 0.042 * h, shade(sl, -0.32), shade(skin, -0.2), 0);
    A.part(g, 'legF'); legOf(P, m.hipF, m.knF, m.footF, 0.052 * h, shade(legs, -0.3), '#1c1418', 0); A.part(g, 'legN'); legOf(P, m.hipN, m.knN, m.footN, 0.055 * h, legs, '#2c2026', q, { cuff: '#2c2026' });
    A.part(g, 'torso', { zs: 1.2 }); for (const s of [-1, 1]) P.cloth([hp[0] - 0.09 * h * (s < 0 ? 1 : -0.1), hp[1] - 0.05 * h], [hp[0] + (s < 0 ? 0.02 : 0.095) * h, hp[1] - 0.05 * h], [hp[0] - (s < 0 ? 0.17 : -0.05) * h - m.sw * 0.02 * h, hp[1] + (s < 0 ? 0.24 : 0.15) * h], [hp[0] + (s < 0 ? -0.03 : 0.12) * h, hp[1] + (s < 0 ? 0.23 : 0.13) * h], coat, { n: 3, rag: 1 }); // coat tails
    P.mus((ch[0] + hp[0]) / 2, hp[1] - 0.06 * h, 0.095 * h, 0.085 * h, 0, shade(coat, -0.08), 0.5); P.mus(ch[0], ch[1] - 0.005 * h, 0.13 * h, 0.115 * h, 0.08, coat, q, 0.3);
    P.p([[ch[0] + 0.0 * h, ch[1] - 0.11 * h], [ch[0] + 0.105 * h, ch[1] - 0.09 * h], [ch[0] + 0.06 * h, ch[1] + 0.12 * h]], t3 ? '#1a0c12' : '#2a1420'); P.p([[ch[0] + 0.02 * h, ch[1] - 0.12 * h], [ch[0] + 0.1 * h, ch[1] - 0.11 * h], [ch[0] + 0.085 * h, ch[1] - 0.01 * h], [ch[0] + 0.05 * h, ch[1] + 0.02 * h]], '#f6f0f4'); P.e(ch[0] + 0.06 * h, ch[1] - 0.07 * h, 1.1, 1.1, t3 ? '#ff3040' : '#c01828'); P.l(ch[0] - 0.01 * h, ch[1] - 0.1 * h, ch[0] + 0.05 * h, ch[1] + 0.1 * h, 1, shade(coat, 0.35)); // waistcoat, cravat, lapel
    if (t2) for (let k = 0; k < 3; k++) P.px(ch[0] + (0.01 + k * 0.012) * h, ch[1] + (0.03 + k * 0.045) * h, gold); P.l(hp[0] - 0.09 * h, hp[1] - 0.045 * h, hp[0] + 0.095 * h, hp[1] - 0.045 * h, 1.5, t3 ? gold : '#7a1c2c');
    A.part(g, 'cape', { zs: 1 }); if (t2) { const k = t3 ? 1.2 : 0.85; P.poly([[ch[0] - 0.13 * h, ch[1] - 0.06 * h], [x - hr * 1.6 * k, y + hr * (0.4 - k * 0.6)], [x - hr * 1.0, y + hr * 0.5], [x - hr * 0.2, y + hr * 1.35], [ch[0] + 0.02 * h, ch[1] - 0.05 * h]], '#241420', 0.4); P.p([[x - hr * 1.45 * k, y + hr * (0.55 - k * 0.6)], [x - hr * 0.95, y + hr * 0.6], [x - hr * 0.3, y + hr * 1.3], [ch[0] - 0.07 * h, ch[1] - 0.09 * h]], '#b01828'); } // the raised collar
    // the near arm and the rapier, over everything
    const nearArm = () => {
    A.part(g, 'armN'); armOf(P, shN, elN, hdN, 0.046 * h, sl, skin, q, { cuff: '#f0e8ee' }); if (t2) P.mus(shN[0], shN[1], 0.06 * h, 0.05 * h, 0, t3 ? '#6a1c30' : sl, 0.4, 0.3);
    A.part(g, 'weaponN'); if (!pose.unarmed) { const a = m.wa, dx = Math.cos(a), dy = Math.sin(a); if (!t2) { const a2 = Math.atan2(hdN[1] - elN[1], hdN[0] - elN[0]); for (let k = -1; k <= 1; k++) P.l(hdN[0], hdN[1], hdN[0] + Math.cos(a2 + k * 0.38) * 0.1 * h, hdN[1] + Math.sin(a2 + k * 0.38) * 0.1 * h, 0.95, '#fbf4f6'); }
      else { const L = (t3 ? 0.44 : 0.38) * h; P.l(hdN[0] - dx * 0.05 * h, hdN[1] - dy * 0.05 * h, hdN[0], hdN[1], 1.3, '#2a1a1c'); P.l(hdN[0], hdN[1], hdN[0] + dx * L, hdN[1] + dy * L, 1.3, '#a8aebb'); P.l(hdN[0] - dy * -0.3, hdN[1] - 0.4, hdN[0] + dx * L, hdN[1] + dy * L - 0.3, 0.8, '#ffffff'); P.curve(hdN[0] - dx * 0.06 * h, hdN[1] - dy * 0.06 * h, hdN[0] - dy * 0.07 * h + dx * 1, hdN[1] + dx * 0.07 * h + dy, hdN[0] + dx * 0.05 * h, hdN[1] + dy * 0.05 * h, 1.1, t3 ? gold : '#c8a050'); P.l(hdN[0] + dx * 1.5 + dy * 2, hdN[1] + dy * 1.5 - dx * 2, hdN[0] + dx * 1.5 - dy * 2, hdN[1] + dy * 1.5 + dx * 2, 1.1, t3 ? gold : '#c8a050'); } }
    };
    A.part(g, 'neck'); P.seg([ch[0] + 0.02 * h, ch[1] - 0.1 * h], [x, y + hr * 0.5], 0.035 * h, 0.033 * h, shade(skin, -0.2));
    A.part(g, 'head'); P.mus(x + hr * 0.02, y - hr * 0.1, hr * 0.95, hr * 0.95, 0, skin, 0.4, 0.3); P.p([[x - hr * 0.5, y + hr * 0.3], [x + hr * 0.95, y + hr * 0.1], [x + hr * 0.85, y + hr * 0.75], [x + hr * 0.45, y + hr * 1.15], [x + hr * 0.05, y + hr * 1.0]], shade(skin, -0.1)); P.mus(x + hr * 0.95, y + hr * 0.22, hr * 0.18, hr * 0.24, 0.3, skin); // a narrow jaw, a sharp nose
    P.p([[x - hr * 0.35, y + hr * 0.1], [x - hr * 1.15, y - hr * 0.45], [x - hr * 0.55, y + hr * 0.5]], shade(skin, -0.12)); // pointed ear
    P.p([[x - hr * 0.95, y + hr * 0.45], [x - hr * 1.12, y - hr * 0.45], [x - hr * 0.55, y - hr * 1.15], [x + hr * 0.4, y - hr * 1.15], [x + hr * 0.85, y - hr * 0.8], [x + hr * 0.55, y - hr * 0.75], [x + hr * 0.4, y - hr * 0.42], [x + hr * 0.1, y - hr * 0.72], [x - hr * 0.35, y - hr * 0.55], [x - hr * 0.5, y - hr * 0.05]], '#1c1622'); P.curve(x - hr * 0.8, y - hr * 0.55, x - hr * 0.2, y - hr * 1.1, x + hr * 0.5, y - hr * 0.9, 1, '#5a4e6a'); // slicked hair, a widow's peak
    if (t3) { P.l(x - hr * 0.95, y - hr * 0.62, x + hr * 0.95, y - hr * 0.7, 1.4, gold); P.e(x + hr * 0.5, y - hr * 0.72, 1.1, 1.2, '#ff3040'); }
    P.l(x + hr * 0.1, y - hr * 0.22, x + hr * 0.5, y - hr * 0.1, 1, '#1c1622'); const bite = m.atk === 2; P.l(x + hr * 0.35, y + hr * 0.62, x + hr * 0.85, y + hr * 0.58, bite ? 1.8 : 1, '#7a1020'); P.px(x + hr * 0.4, y + hr * 0.72, '#ffffff'); P.px(x + hr * 0.75, y + hr * 0.72, '#ffffff');
    nearArm();
    A.finish(c, { seed: 241 + tier + (pose.walk || 0), noise: 0.05 });
    eyeN(g, hr); dot(g, x + hr * 0.32, y + hr * 0.08, '#ff3040'); eyeF(g, hr); dot(g, x + hr * 0.82, y + hr * 0.04, '#e02030'); loose(g);
    if (t3) { const o = [hdF[0] - 1, hdF[1] + 1]; for (let k = 0; k < 6; k++) dot(g, o[0] + Math.cos(k * 1.05 + m.ph) * 3, o[1] + Math.sin(k * 1.05 + m.ph) * 2.6, k % 2 ? '#ff4050' : '#b01020'); if (!pose.unarmed) glow(g, hdN[0] + Math.cos(m.wa) * 0.44 * h, hdN[1] + Math.sin(m.wa) * 0.44 * h, '#ff3a4a', false); } // blood orbiting its hand
    return { c, ax: cx, ay: fy, h, face: { x: cx + x + hr * 0.25, y: fy + y, r: hr * 1.45 }, joints: m.joints };
  }

  // ---------- lich (mythic): a crowned skeletal archmage floating in grave-robes, its phylactery blazing on its chest
  //   T1 faded blue-black robes, an iron circlet with a sapphire, a gnarled staff holding a frost crystal, a dim phylactery
  //   T2 royal robes trimmed in tarnished gold, a high collar, a spiked gold crown, a bone staff crowned with a skull and crystal
  //   T3 night-black vestments seamed with glowing runes, a mantle of bone spikes, a tall crown burning with cold blue fire,
  //      a blazing phylactery, a floating grimoire and runes circling it ----------
  function lich(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const h = Math.round((t3 ? 34 : t2 ? 33 : 32) * K * G.artScale('u_lich', tier)), u = h / 16;
    const f = frame(h * 2.7, h * 2.25), P = f.P, g = f.g, R = A.rng(171 + tier * 7 + (pose.walk || 0) + (pose.atk || 0) * 5 + (pose.shoot ? 3 : 0)), glows = [];
    const cx = Math.round(f.c.width * 0.47), fy = Math.round(h * 2.05);
    const ph = pose.walk || 0, wave = Math.sin(ph * Math.PI / 2), float = Math.cos(ph * Math.PI / 2) * 0.45 * u;
    const cast = !!pose.shoot, raise = pose.atk === 1, sweep = pose.atk === 2;
    const ICE = '#8ae8ff', PHY = t3 ? '#e888ff' : '#c47aff';
    const robe = t3 ? '#1c1838' : t2 ? '#2e2660' : '#363c50', robeL = shade(robe, t3 ? 0.42 : 0.32), robeD = shade(robe, -0.42), inner = t3 ? '#0a0818' : '#12101e';
    const gold = t3 ? '#e8c050' : '#c09a40', goldD = shade(gold, -0.35), bone = '#e6dcc0', boneS = shade(bone, -0.24), boneD = shade(bone, -0.5);
    const bot = fy - 2.4 * u - float, shY = fy - 13.6 * u - float, hr = 2.15 * u, hx = cx + 1.1 * u, hy = shY - hr * 1.15;
    const perp = (a) => [-Math.sin(a), Math.cos(a)];
    // a bell sleeve along shoulder → elbow → wrist: narrow at the elbow, flaring to a cuff that hangs open; returns the wrist
    const sleeve = (sh, el, wr, col, near) => {
      P.l(sh[0], sh[1], el[0], el[1], 2.2 * u, col);
      const a = Math.atan2(wr[1] - el[1], wr[0] - el[0]), [px, py] = perp(a), w0 = 1.1 * u, w1 = (near ? 2.4 : 2) * u, drop = 1.6 * u;
      P.p([[el[0] + px * w0, el[1] + py * w0], [wr[0] + px * w1, wr[1] + py * w1 + drop], [wr[0] - px * w1 * 0.6, wr[1] - py * w1 * 0.6], [el[0] - px * w0, el[1] - py * w0]], col);
      P.l(el[0] + px * w0 * 0.3, el[1] + py * w0 * 0.3, wr[0] + px * w1 * 0.4, wr[1] + py * w1 * 0.4 + drop * 0.5, 1, shade(col, -0.3)); // a fold down the sleeve
      P.e(wr[0] + px * w1 * 0.15, wr[1] + py * w1 * 0.15 + drop * 0.3, 0.7 * u, w1 * 0.55, inner); // the dark mouth of the cuff
      if (t2) P.l(wr[0] + px * w1, wr[1] + py * w1 + drop, wr[0] - px * w1 * 0.6, wr[1] - py * w1 * 0.6, Math.max(1, 0.5 * u), gold);
      return a; };
    // the cape: falls from the shoulders behind it and trails off into rags
    A.part(g, 'cape'); P.p([[cx - 1.6 * u, shY - 0.6 * u], [cx + 1.4 * u, shY - 0.4 * u], [cx - 1 * u, bot - 1 * u], [cx - 3.6 * u + wave * 0.6 * u, bot + 1.2 * u], [cx - 5.8 * u + wave * u, bot - 0.4 * u], [cx - 5.6 * u + wave * 0.6 * u, bot - 5 * u], [cx - 4 * u, shY + 3 * u]], robeD);
    for (let k = 0; k < 4; k++) { const x0 = cx - 5.6 * u + k * 1.2 * u + wave * u, y0 = bot - 0.6 * u - (k % 2) * 0.6 * u; P.p([[x0, y0], [x0 + 1 * u, y0], [x0 + 0.2 * u - wave * 0.5 * u, y0 + (1.4 + (k % 3) * 0.6) * u]], shade(robeD, -0.2)); }
    if (t3) for (let k = 0; k < 3; k++) glows.push([cx - 5.6 * u + k * 1.5 * u + wave * u, bot - 2.4 * u, ICE]);
    // the staff, upright ahead of it in the far hand (thrust up when it raises the dead)
    const lift = raise ? 2.8 * u : 0, sx = cx + 5 * u, sTop = shY - 7.4 * u - lift, sBot = bot + 1.4 * u - lift;
    A.part(g, 'weaponF'); P.l(sx, sBot, sx + 0.7 * u, sTop, Math.max(1.4, 0.95 * u), t2 ? '#d6caa8' : '#4e3c2a');
    if (!t2) { P.l(sx + 0.7 * u, sTop, sx - 0.7 * u, sTop - 1.8 * u, Math.max(1, 0.6 * u), '#4e3c2a'); P.l(sx + 0.7 * u, sTop, sx + 2.1 * u, sTop - 1.6 * u, Math.max(1, 0.6 * u), '#4e3c2a'); for (let k = 0; k < 3; k++) P.px(sx + 0.4 * u + k * 0.1 * u, sTop + (3 + k * 3) * u, '#2e2218'); } // gnarled tines, knots
    else { for (let k = 0; k < 3; k++) P.e(sx + 0.4 * u + k * 0.05 * u, sTop + (3.4 + k * 3.2) * u, 0.55 * u, 0.4 * u, boneS); // vertebrae knuckles down the shaft
      P.e(sx + 0.7 * u, sTop, 1.45 * u, 1.35 * u, bone); P.r(sx - 0.05 * u, sTop + 0.6 * u, 1.5 * u, 0.7 * u, boneS); P.e(sx + 0.35 * u, sTop - 0.1 * u, 0.35 * u, 0.4 * u, '#0c0a10'); P.e(sx + 1.05 * u, sTop - 0.1 * u, 0.3 * u, 0.38 * u, '#0c0a10');
      if (t3) for (const s of [-1, 1]) { P.l(sx + 0.7 * u, sTop - 0.7 * u, sx + 0.7 * u + s * 1.8 * u, sTop - 2.2 * u, Math.max(1, 0.65 * u), bone); P.l(sx + 0.7 * u + s * 1.8 * u, sTop - 2.2 * u, sx + 0.7 * u + s * 1.2 * u, sTop - 3.6 * u, Math.max(1, 0.55 * u), bone); } } // bone horns cradling the crystal
    const crys = [sx + 0.7 * u, sTop - (t3 ? 3 : t2 ? 2.4 : 1.8) * u];
    P.p([[crys[0], crys[1] - 1.7 * u], [crys[0] + 0.9 * u, crys[1] - 0.2 * u], [crys[0], crys[1] + 1.2 * u], [crys[0] - 0.9 * u, crys[1] - 0.2 * u]], '#6ac8ec');
    P.p([[crys[0], crys[1] - 1.7 * u], [crys[0] + 0.9 * u, crys[1] - 0.2 * u], [crys[0], crys[1] - 0.1 * u]], '#c8f4ff');
    // far arm on the staff
    A.part(g, 'armF'); sleeve([cx + 2 * u, shY + 0.9 * u], [cx + 3.6 * u, shY + 4.2 * u - lift * 0.5], [sx - 0.2 * u, shY + 4.6 * u - lift], robeD, false);
    P.e(sx + 0.45 * u, shY + 5 * u - lift, 0.8 * u, 0.75 * u, boneS); // its hand
    // the robe: long and flaring, falling to wisps that drift above the ground
    const hemL = cx - 3.9 * u - wave * 0.5 * u, hemR = cx + 3.8 * u + wave * 0.4 * u;
    A.part(g, 'robe'); P.p([[cx - 2.8 * u, shY], [cx + 2.8 * u, shY], [hemR, bot - 1 * u], [hemL, bot - 1 * u]], robe);
    for (let k = 0; k < 6; k++) { const x0 = hemL + 0.2 * u + k * (hemR - hemL - 1.4 * u) / 5, w = Math.sin(ph * 1.57 + k * 1.3); P.p([[x0, bot - 1.2 * u], [x0 + 1.4 * u, bot - 1.2 * u], [x0 + 0.5 * u + w * 0.6 * u, bot + (0.9 + (k % 2) * 0.9) * u]], k % 2 ? robeD : robe); } // the hem trails off into rags
    P.p([[cx + 0.6 * u, shY + 1.2 * u], [cx + 2.3 * u, shY + 1 * u], [hemR - 0.6 * u, bot - 1.2 * u], [cx + 1.2 * u, bot - 1.2 * u]], robeL); // the lit front
    P.p([[cx - 2.6 * u, shY + 0.6 * u], [cx - 1.6 * u, shY + 1 * u], [cx - 2.4 * u, bot - 1.2 * u], [hemL + 0.4 * u, bot - 1.2 * u]], robeD); // the shadowed back
    for (const [x0, x1] of [[cx - 0.6 * u, cx - 1.2 * u], [cx + 0.9 * u, cx + 1.6 * u], [cx + 2.4 * u, hemR - 1.2 * u]]) P.l(x0, shY + 3.2 * u, x1, bot - 1.3 * u, 1, shade(robe, -0.3)); // long folds
    P.r(hemL + 0.4 * u, bot - 2.4 * u, hemR - hemL - 0.8 * u, Math.max(1, 0.55 * u), t2 ? gold : '#5a5e70'); // hem band
    if (t2) { // a stole hanging down the front, edged in gold, with sigils
      P.p([[cx - 0.1 * u, shY + 0.6 * u], [cx + 1.5 * u, shY + 0.6 * u], [cx + 1.9 * u, bot - 1.4 * u], [cx - 0.2 * u, bot - 1.4 * u]], t3 ? '#2c2450' : '#46327a');
      P.l(cx - 0.1 * u, shY + 0.6 * u, cx - 0.2 * u, bot - 1.4 * u, 1, gold); P.l(cx + 1.5 * u, shY + 0.6 * u, cx + 1.9 * u, bot - 1.4 * u, 1, gold);
      for (let k = 0; k < 3; k++) { const yy = shY + 5 * u + k * 2.2 * u; P.l(cx + 0.4 * u, yy, cx + 1.2 * u, yy, 1, gold); P.px(cx + 0.8 * u, yy - 0.6 * u, gold); }
      if (t3) for (let k = 0; k < 3; k++) glows.push([cx + 0.8 * u, shY + 5.4 * u + k * 2.2 * u, ICE]); }
    // shoulders: a mantle, then the collar rising behind the skull
    P.p([[cx - 3 * u, shY + 0.8 * u], [cx - 2.2 * u, shY - 0.8 * u], [cx + 2.4 * u, shY - 0.8 * u], [cx + 3.4 * u, shY + 1 * u], [cx + 2.6 * u, shY + 2.2 * u], [cx - 2.4 * u, shY + 2.2 * u]], t2 ? shade(robe, -0.15) : robeD);
    if (t2) P.l(cx - 2.8 * u, shY + 2.1 * u, cx + 2.8 * u, shY + 2.1 * u, 1, gold);
    if (t3) for (let k = 0; k < 5; k++) P.p([[cx - 2.8 * u + k * 1.2 * u, shY - 0.4 * u], [cx - 3.4 * u + k * 1.25 * u, shY - 2.8 * u - (k % 2) * 1 * u], [cx - 2.2 * u + k * 1.2 * u, shY - 0.6 * u]], k % 2 ? boneS : bone); // bone spikes
    A.part(g, 'cape', { zs: 1 }); if (t2) { P.p([[hx - hr * 1.9, hy + hr * 1.3], [hx - hr * 2.2, hy - hr * 0.8], [hx - hr * 1.3, hy - hr * 1.7], [hx - hr * 0.6, hy - hr * 0.2], [hx - hr * 0.2, hy + hr * 1.4]], robeD); P.l(hx - hr * 2.2, hy - hr * 0.8, hx - hr * 1.3, hy - hr * 1.7, 1, gold); } // the high collar
    // the phylactery: a gem in a gold cage on a chain
    A.part(g, 'robe'); for (let k = 0; k < 7; k++) P.px(cx - 0.8 * u + k * 0.55 * u, shY + 0.7 * u + Math.sin(k / 6 * Math.PI) * 1.8 * u, gold);
    const phy = [cx + 1 * u, shY + 3.2 * u];
    A.part(g, 'eye1'); P.p([[phy[0], phy[1] - 1.7 * u], [phy[0] + 1.25 * u, phy[1]], [phy[0], phy[1] + 1.7 * u], [phy[0] - 1.25 * u, phy[1]]], goldD); P.e(phy[0], phy[1], 0.85 * u, 1.05 * u, PHY);
    // the near arm: a bell sleeve and a skeletal hand, casting
    const sh0 = [cx - 1.4 * u, shY + 1 * u]; // (back on the mantle: seen a little from the front)
    const wr = cast ? [cx + 7.2 * u, shY + 1.8 * u] : raise ? [cx - 3.6 * u, shY - 5.2 * u] : sweep ? [cx + 6.2 * u, shY + 5.4 * u] : [cx + 1.4 * u, shY + 6.3 * u + wave * 0.3 * u];
    const el = raise ? [cx - 4.4 * u, shY - 0.6 * u] : cast ? [cx + 2.6 * u, shY + 2.9 * u] : sweep ? [cx + 2 * u, shY + 4.2 * u] : [cx - 1.7 * u, shY + 4.4 * u];
    let hd; const da = Math.atan2(wr[1] - el[1], wr[0] - el[0]), nearArm = () => {
    A.part(g, 'armN'); sleeve(sh0, el, wr, robe, true);
    hd = [wr[0] + Math.cos(da) * 0.9 * u, wr[1] + Math.sin(da) * 0.9 * u];
    P.e(hd[0], hd[1], 0.8 * u, 0.7 * u, bone);
    for (let k = 0; k < 4; k++) { const fa = da + (k - 1.5) * (cast ? 0.38 : raise ? 0.3 : 0.25) - (raise ? 0.2 : 0), l1 = 1.1 * u, l2 = 0.9 * u, m = [hd[0] + Math.cos(fa) * l1, hd[1] + Math.sin(fa) * l1];
      P.l(hd[0], hd[1], m[0], m[1], 1, k % 2 ? boneS : bone); P.l(m[0], m[1], m[0] + Math.cos(fa + (cast ? 0 : 0.6)) * l2, m[1] + Math.sin(fa + (cast ? 0 : 0.6)) * l2, 1, k % 2 ? boneS : bone); } // long jointed finger bones
    };
    // the skull: deep sockets, a hinged jaw, teeth; crowned
    A.part(g, 'head'); P.e(hx, hy - hr * 0.1, hr * 1.05, hr * 1.0, bone); // cranium
    P.e(hx + hr * 0.2, hy - hr * 0.55, hr * 0.7, hr * 0.38, shade(bone, 0.12)); // its lit dome
    P.p([[hx - hr * 0.2, hy + hr * 0.45], [hx + hr * 1.0, hy + hr * 0.35], [hx + hr * 0.95, hy + hr * 0.75], [hx - hr * 0.1, hy + hr * 0.8]], boneS); // upper teeth row / maxilla
    P.r(hx - hr * 0.05, hy + hr * 0.78, hr * 1.0, Math.max(1, hr * 0.14), '#06040a'); // the gap at the jaw
    P.p([[hx - hr * 0.3, hy + hr * 0.95], [hx + hr * 0.9, hy + hr * 0.95], [hx + hr * 0.8, hy + hr * 1.45], [hx - hr * 0.05, hy + hr * 1.4]], boneS); // jaw
    for (let k = 0; k < 4; k++) { P.px(hx + hr * 0.05 + k * hr * 0.24, hy + hr * 0.62, '#faf2dc'); P.px(hx + hr * 0.1 + k * hr * 0.22, hy + hr * 1.05, '#faf2dc'); } // teeth
    P.e(hx + hr * 0.25, hy + hr * 0.0, hr * 0.4, hr * 0.42, '#06040a'); P.e(hx + hr * 0.88, hy + hr * 0.02, hr * 0.27, hr * 0.38, '#06040a'); // sockets
    P.p([[hx + hr * 0.62, hy + hr * 0.42], [hx + hr * 0.78, hy + hr * 0.2], [hx + hr * 0.86, hy + hr * 0.42]], '#06040a'); // nasal hole
    P.l(hx - hr * 0.85, hy + hr * 0.1, hx - hr * 0.45, hy + hr * 0.65, 1, boneD); P.l(hx - hr * 0.6, hy - hr * 0.6, hx - hr * 0.9, hy - hr * 0.1, 1, boneS); // cheek hollow, temple
    const crownC = t2 ? gold : '#707482', cY = hy - hr * 0.8;
    A.part(g, 'hat'); P.r(hx - hr * 1.0, cY, hr * 2.05, Math.max(1, hr * 0.42), crownC); P.l(hx - hr * 1.0, cY, hx + hr * 1.0, cY, 1, shade(crownC, 0.3));
    if (t2) for (let k = 0; k < 4; k++) P.p([[hx - hr * 0.95 + k * hr * 0.52, cY], [hx - hr * 0.72 + k * hr * 0.52, cY - hr * (t3 ? (k % 2 ? 1.2 : 1.9) : (k % 2 ? 0.75 : 1.2))], [hx - hr * 0.48 + k * hr * 0.52, cY]], k % 2 ? goldD : crownC);
    glows.push([hx + hr * 0.05, cY + hr * 0.2, t2 ? '#ff4a6a' : '#6a8aff']);
    nearArm();
    A.finish(f.c, { seed: 177 + tier + (pose.walk || 0), noise: 0.07, outline: '#08060e' });
    eyeN(g, hr); glow(g, hx + hr * 0.25, hy + hr * 0.02, ICE, true); eyeF(g, hr); glow(g, hx + hr * 0.88, hy + hr * 0.04, ICE, false); A.part(g, null); // eyes of cold light
    glow(g, phy[0], phy[1], PHY, true);
    loose(g); for (let k = 0; k < (t3 ? 9 : t2 ? 6 : 3); k++) { const aa = R() * 6.283, rr = (1.6 + R() * 2.2) * u; dot(g, phy[0] + Math.cos(aa) * rr, phy[1] + Math.sin(aa) * rr, k % 2 ? PHY : '#ffe8ff'); } // it pulses
    A.part(g, 'weaponF'); glow(g, crys[0], crys[1] - 0.2 * u, ICE, t2); A.part(g, null);
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    if (t3) { A.part(g, 'glow', { t: 1.5 }); for (let k = 0; k < 5; k++) { const fx2 = hx - hr * 0.8 + k * hr * 0.42, fh = (1.4 + R() * 2.2) * u; for (let q = 0; q < fh; q += 1) dot(g, fx2 + (R() - 0.5) * 1.4, cY - hr * 1.0 - q, q < fh * 0.55 ? ICE : '#e8fbff'); } // cold fire licks up from the crown
      loose(g); for (let k = 0; k < 6; k++) { const aa = ph * 0.6 + k * 1.047, ox = cx + Math.cos(aa) * 7.4 * u, oy = shY + 5 * u + Math.sin(aa) * 2.2 * u; if (Math.sin(aa) > -0.2) glow(g, ox, oy, k % 2 ? ICE : PHY, false); } } // runes circling it
    A.part(g, 'weaponN', { t: 2 }); if (cast || raise || sweep) { const c0 = [hd[0] + Math.cos(da) * 2.4 * u, hd[1] + Math.sin(da) * 2.4 * u], col = raise ? PHY : ICE; glow(g, c0[0], c0[1], col, true);
      for (let k = 0; k < (cast ? 14 : 10); k++) { const aa = R() * 6.283, rr = (1 + R() * 3.4) * u; dot(g, c0[0] + Math.cos(aa) * rr, c0[1] + Math.sin(aa) * rr, k % 3 ? col : '#ffffff'); } }
    loose(g); motes(g, R, t3 ? 12 : t2 ? 7 : 4, cx - 6 * u, shY - 3 * u, 12 * u, 15 * u, ICE);
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas px from the feet; the robe folds for the legs, the staff hangs loose in the far hand
    const rl = (x, y) => [x - cx, y - fy], fhd = [sx + 0.45 * u, shY + 5 * u - lift], stTop = crys[1] - 1.2 * u;
    const joints = { neck: rl(cx + 0.6 * u, shY), pelvis: rl(cx, shY + 6.4 * u), head: rl(hx, hy - hr * 0.1), hr: hr * 1.15, tw: 2.1 * u, aw: 1.2 * u, robe: true,
      shF: rl(...sh0), elF: rl(...el), haF: rl(...hd), shB: rl(cx + 2 * u, shY + 0.9 * u), elB: rl(cx + 3.6 * u, shY + 4.2 * u - lift * 0.5), haB: rl(...fhd),
      wpnB: [...rl(sx, sBot), ...rl(sx + 0.7 * u, stTop), 0.7 * u], looseB: true, bodyX: [[...rl(cx - 2 * u, shY + 1 * u), ...rl(cx - 4.4 * u, shY + 6 * u), 1.8 * u], [...rl(cx - 4.4 * u, shY + 6 * u), ...rl(cx - 4.6 * u, bot - 1 * u), 1.4 * u]], headX: [[...rl(hx - hr * 0.9, cY - hr * 0.2), ...rl(hx + hr * 0.9, cY - hr * 0.2), hr * (t3 ? 0.9 : t2 ? 0.6 : 0.35)]] };
    return { c: f.c, ax: cx, ay: fy, h: Math.round(fy - (cY - hr * 0.6)), face: { x: hx + hr * 0.5, y: hy + hr * 0.3, r: hr * 1.6 }, joints };
  }

  // ---------- skeleton dragon (summon) ----------
  // T1 yellowed bones in burial-shroud rags, wings mere tatters, one horn snapped, dim eyes
  // T2 bleached bones bound in rusty chain, iron collar with a broken chain, torn hide wings
  // T3 black-plate barding (skull helm, spined back plates, wing pauldrons, bladed tail), full rune-lit wings, necrotic flame eyes
  function boneDragon(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const k = (0.62 + tier * 0.06) * K * G.artScale('u_skel_dragon', tier), DW = 158, DH = 116, W = Math.ceil(DW * k), H = Math.ceil(DH * k);
    const f = frame(W, H), P = f.P, g = f.g;
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), open = pose.atk ? 1 : 0, wing = pose.wing || 0;
    const bone = t3 ? '#eee8d8' : t2 ? '#ddd3b6' : '#c9ba92', boneS = shade(bone, -0.2), boneD = shade(bone, -0.42), boneF = shade(bone, -0.5);
    const mem = t3 ? '#3e2650' : t2 ? '#4c4250' : '#5c5046', memF = shade(mem, -0.32), hollow = '#1c1220';
    const R = A.rng(900 + tier * 7 + wing * 3 + ph), Rs = A.rng(900 + tier * 7), glows = [];
    const curve = (x1, y1, cx, cy, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke(); };
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const hb = wing === 1 ? -1 : wing === 2 ? 1 : Math.round(sw); // head bob
    // ---- wings: arm (shoulder → elbow → wrist), four finger struts, scalloped membrane punched with rot holes ----
    const SH = [86, 54];
    const WINGS = {
      0: { e: [85, 41], w: [82, 27], f: [[25, 22], [27, 34], [35, 44], [51, 52]], root: [73, 62] }, // at rest: shut like an umbrella but still large: the arm rises along the leading edge, the fingers sweep back over the hips
      1: { e: [95, 31], w: [76, 8], f: [[40, 6], [22, 13], [18, 30], [38, 48]], root: [64, 54] },
      2: { e: [76, 66], w: [58, 84], f: [[20, 92], [26, 106], [42, 112], [58, 104]], root: [72, 60] },
    };
    const hsz = () => (t3 ? 2.4 : t2 ? 3.6 : 5.4);
    function drawWing(dx, dy, far) {
      A.part(g, far ? 'wingF' : 'wingN', { root: [SH[0] + dx, SH[1] + dy], out: wing ? 0.95 : 0.35 }); const d = WINGS[wing], o = (p) => [p[0] + dx, p[1] + dy], sh = o(SH), e = o(d.e), wr = o(d.w), fs = d.f.map(o), root = o(d.root), shut = !wing;
      const bc = far ? boneF : bone, bs = far ? shade(boneF, -0.15) : boneS;
      // membrane on its own layer so rot holes never cut the body behind it
      const [mc, mg] = A.canvas(W, H), MP = A.pen(mg); mg.scale(k, k);
      const pts = shut ? [sh, lerp(lerp(sh, wr, 0.5), e, 0.3), wr] : [sh, e, wr];
      fs.forEach((p, i) => { pts.push(p); const nx = fs[i + 1] || root; pts.push(lerp(lerp(p, nx, 0.5), wr, shut ? 0.13 : t3 ? 0.24 : 0.32)); });
      pts.push(root);
      MP.p(pts, far ? memF : mem);
      const inner = shut ? [root, sh, lerp(sh, wr, 0.5), lerp(wr, fs[fs.length - 1], 0.45)] : [root, sh, e, lerp(wr, fs[fs.length - 1], 0.45)];
      MP.p(inner, shade(far ? memF : mem, -0.14)); // membrane nearest the body sits in shadow
      if (shut) for (let i = fs.length - 1; i >= 0; i--) { const n = fs[i + 1] || root; MP.p([wr, lerp(fs[i], n, 0.55), n], shade(far ? memF : mem, -0.24)); MP.p([wr, fs[i], lerp(fs[i], n, 0.3)], shade(far ? memF : mem, 0.1)); } // the skin hangs between the closed fingers in pleats: each lit under its finger, falling into the shade of the next
      if (!shut) MP.l(e[0], e[1], lerp(fs[fs.length - 1], root, 0.5)[0], lerp(fs[fs.length - 1], root, 0.5)[1], 1, shade(far ? memF : mem, -0.3)); // fold
      for (let i = 0; i < (t3 ? 1 : t2 ? 4 : 8); i++) { const u1 = Rs(), u2 = Rs() * (1 - u1), q = [inner[0][0] * (1 - u1 - u2) + inner[2][0] * u1 + inner[3][0] * u2, inner[0][1] * (1 - u1 - u2) + inner[2][1] * u1 + inner[3][1] * u2];
        mg.clearRect(q[0], q[1], 1.5 + Rs() * hsz(), 1.2 + Rs() * hsz() * 0.7); }
      if (!shut) for (let i = 0; i < fs.length; i++) MP.l(wr[0], wr[1], (fs[i][0] + (fs[i + 1] || root)[0]) / 2, (fs[i][1] + (fs[i + 1] || root)[1]) / 2, 1, shade(far ? memF : mem, -0.25)); // membrane folds
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0;
      const holes = (t3 ? 5 : t2 ? 14 : 30) * (shut ? 0.45 : 1), hs = t3 ? 2.4 : t2 ? 3.6 : 5.4;
      for (let i = 0; i < holes; i++) { const hx = x0 + Rs() * bw, hy = y0 + Rs() * bh; mg.clearRect(hx, hy, 1.4 + Rs() * hs, 1.2 + Rs() * hs * 0.6); }
      // ragged trailing edge: bite notches near each scallop
      // ragged trailing edge: rot tears running from each scallop toward the wrist (long strips at T1, nicks at T3)
      mg.globalCompositeOperation = 'destination-out'; mg.lineCap = 'butt';
      fs.forEach((p, i) => { const nx = fs[i + 1] || root, m = lerp(lerp(p, nx, 0.5), wr, 0.28);
        for (let j = 0; j < (t3 ? 1 : t2 ? 2 : 3); j++) { const s = lerp(m, lerp(p, nx, 0.25 + j * 0.25), 0.5), e2 = lerp(s, wr, t3 ? 0.08 : t2 ? 0.22 : 0.42);
          mg.lineWidth = t3 ? 1.2 : 1.6 + Rs(); mg.beginPath(); mg.moveTo(s[0], s[1]); mg.lineTo(e2[0], e2[1]); mg.stroke(); } });
      mg.globalCompositeOperation = 'source-over';
      for (const q of fs) MP.l(wr[0], wr[1], q[0], q[1], 1, far ? memF : mem); // (every strip of skin hangs on its finger)
      { const w = mc.width, h = mc.height, im = mg.getImageData(0, 0, w, h), D = new Uint32Array(im.data.buffer), keep = new Uint8Array(w * h), st = [], pd = mc._pad || [0, 0], at = (p) => Math.min(h - 1, Math.max(0, Math.round(p[1] * k) + pd[1])) * w + Math.min(w - 1, Math.max(0, Math.round(p[0] * k) + pd[0])); // scraps torn clean off are gone
        for (const p of [wr, sh, ...fs.map((q) => lerp(wr, q, 0.5))]) { const i0 = at(p); for (const i of [i0, i0 + 1, i0 - 1, i0 + w, i0 - w]) if (D[i] && !keep[i]) { keep[i] = 1; st.push(i); } }
        while (st.length) { const i = st.pop(); for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < D.length && !keep[j] && (D[j] >>> 24) > 90) { keep[j] = 1; st.push(j); } }
        for (let i = 0; i < D.length; i++) if (!keep[i]) D[i] = 0; mg.save(); mg.setTransform(1, 0, 0, 1, 0, 0); mg.putImageData(im, 0, 0); mg.restore(); }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(mc, 0, 0); g.restore();
      // bones on top of the membrane
      boneLimb(P, sh[0], sh[1], e[0], e[1], 3.4, bs); boneLimb(P, e[0], e[1], wr[0], wr[1], 2.8, bc);
      fs.forEach((p, i) => { const m = lerp(wr, p, 0.55); P.l(wr[0], wr[1], m[0], m[1], 1.9, bc); P.l(m[0], m[1], p[0], p[1], 1.25, bs); P.e(m[0], m[1], 1.1, 1.1, bc);
        if (t3 && !far && i < 3) glows.push([m[0], m[1], NECRO]); });
      P.e(wr[0], wr[1], 2.2, 2.2, bc);
      P.p([[wr[0] - 1, wr[1] - 1], [wr[0] + 3, wr[1] - 5], [wr[0] + 1.5, wr[1] + 0.5]], far ? boneF : '#f6f0e0'); // thumb claw
      if (t3) { P.e(sh[0], sh[1], 5, 4, far ? shade(PLATE, -0.2) : PLATE); P.p([[sh[0] - 3, sh[1] - 2], [sh[0] - 6, sh[1] - 9], [sh[0], sh[1] - 3]], far ? PLATE : PLATEL); } // pauldron
    }
    g.save(); g.scale(k, k);
    drawWing(wing ? 14 : 6, wing ? -3 : -5, true);
    // ---- far legs ----
    // a long bone: a dark edge, a waisted shaft lit along the top, two knuckles at each end
    const OLB = '#241a1a', longBone = (a, z, w, col) => { const dx = z[0] - a[0], dy = z[1] - a[1], LL = Math.hypot(dx, dy) || 1, nx = -dy / LL, ny = dx / LL, kn = (p, r, c2) => { P.e(p[0] + nx * w * 0.34, p[1] + ny * w * 0.34, r, r, c2); P.e(p[0] - nx * w * 0.34, p[1] - ny * w * 0.34, r, r, c2); };
      kn(a, w * 0.66 + 0.9, OLB); kn(z, w * 0.62 + 0.9, OLB); P.l(a[0], a[1], z[0], z[1], w * 0.86 + 1.8, OLB); P.l(a[0], a[1], z[0], z[1], w * 0.86, shade(col, -0.24)); P.l(a[0] - 0.4, a[1] - 0.4, z[0] - 0.4, z[1] - 0.4, w * 0.5, col); kn(a, w * 0.66, shade(col, -0.2)); kn(z, w * 0.62, shade(col, -0.2)); P.e(a[0] - 0.6, a[1] - 0.6, w * 0.5, w * 0.44, shade(col, 0.14)); P.e(z[0] - 0.5, z[1] - 0.5, w * 0.44, w * 0.4, shade(col, 0.12)); };
    const leg = (hip, knee, ank, col, w, claws) => {
      const m = [ank[0] + 1.4, ank[1] + 3.4]; longBone(knee, ank, w * 0.92, col); P.l(knee[0] - w * 0.8, knee[1] + 1.5, ank[0] - w * 0.55, ank[1] - 1, 1.1, shade(col, -0.3)); longBone(hip, knee, w * 1.18, col); // the splint bone behind the shin, the thigh over it
      // three long toes fanned out and one back from the heel, bone by bone, each with a hooked claw that grows with the beast; loose and curling in
      // flight. Set in whole pixels, a dark line round each, so they stay apart
      const ax = ank[0], ay = ank[1], gy = ay + 7.2, L = [3.8, 5.2, 7][tier - 1], cc = claws === '#3a3028' ? '#8a8070' : '#f6eed8', CP = CanvasRenderingContext2D.prototype, M4 = CP.getTransform.call(g);
      const TO = wing ? [[6, 4, 9, 6.6, 1.1, 2], [-2.6, 4.6, -4.6, 7, 1.7, 0.9], [3.2, 5.4, 4.6, 9, 1.4, 2.1], [0, 5.4, -0.2, 9.4, 1.6, 2.2]].map(([a, b, c, d, e, h]) => [ax + a, ay + b, ax + c, ay + d, e, h]) : [[ax + 5.4, gy - 8.8, ax + 9, gy - 7.6, -0.15, 0.95], [ax - 3, gy - 4.6, ax - 5.6, gy - 3.4, Math.PI + 0.2, Math.PI - 0.95], [ax + 5.4, gy - 5.6, ax + 9, gy - 4.2, -0.15, 0.85], [ax + 2.6, gy - 3.4, ax + 5, gy - 1.6, -0.1, 0.6]];
      g.save(); CP.setTransform.call(g, 1, 0, 0, 1, 0, 0);
      TO.forEach(([kx, ky, tx, ty, a0, a1], i) => { const Q = [[ax + 0.4, ay + 1.8, 1], [kx, ky, 0.95], [tx, ty, 0.9]], n = 5, l = L * (i === 1 ? 0.72 : i === 3 ? 0.92 : 1) / n; let x = tx, y = ty; for (let j = 0; j < n; j++) { const a = a0 + (a1 - a0) * j / (n - 1); x += Math.cos(a) * l; y += Math.sin(a) * l; Q.push([x, wing ? y : Math.min(gy, y), 1.15 * (1 - (j + 1) / n) + 0.3]); }
        const V = Q.map(([a, b, r]) => [M4.a * a + M4.e, M4.d * b + M4.f, Math.max(0.55, r * M4.a)]), xs = V.map((q) => q[0]), ys = V.map((q) => q[1]), fill = [], rim = [];
        for (let Y = Math.floor(Math.min(...ys)) - 3; Y <= Math.max(...ys) + 3; Y++) for (let X = Math.floor(Math.min(...xs)) - 3; X <= Math.max(...xs) + 3; X++) { let b = 9, bi = 0, up = 0; for (let j = 0; j < V.length - 1; j++) { const [x0, y0, r0] = V[j], [x1, y1, r1] = V[j + 1], dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((X + 0.5 - x0) * dx + (Y + 0.5 - y0) * dy) / (dx * dx + dy * dy || 1))), ex = X + 0.5 - x0 - dx * t, ey = Y + 0.5 - y0 - dy * t, d = Math.hypot(ex, ey) - (r0 + (r1 - r0) * t); if (d < b) { b = d; bi = j; up = ey; } }
          if (b <= 0) fill.push([X, Y, bi < 2 ? shade(col, up < -0.2 ? 0.08 : -0.16) : up < 0.3 ? cc : shade(cc, -0.2)]); else if (b <= 1) rim.push([X, Y]); }
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = OLB; for (const [X, Y] of rim) g.fillRect(X, Y, 1, 1); g.globalCompositeOperation = 'source-over'; for (const [X, Y, c] of fill) { g.fillStyle = c; g.fillRect(X, Y, 1, 1); } }); g.restore(); // toes and talons
    };
    A.part(g, 'legF'); leg([60, 64], [70 - sw * 3, 78], [62 - sw * 3, 90], boneF, 3, '#3a3028');
    leg([94, 60], [90 + sw * 3, 74], [98 + sw * 3, 86], boneF, 2.6, '#3a3028');
    // ---- tail: tapering vertebrae with dorsal barbs, swaying; a quarter longer than it was (DRAGON-TAILS), ending in bone ----
    A.part(g, 'tail'); const tailPt = (t) => [52 - t * 60, 66 + Math.sin(t * Math.PI * 0.9) * 10 - t * t * 15 + Math.sin(t * 5 + ph * 1.57 + wing) * 2.2 * t];
    for (let i = 21; i >= 0; i--) { const t = i / 21, [tx, ty] = tailPt(t); if (!t2 && (i === 13 || i === 16)) continue; // T1: vertebrae lost to rot
      P.e(tx, ty, 3.4 - t * 2.2, 2.8 - t * 1.7, i % 2 ? bone : boneS);
      if (i % 2 === 0 && i < 20) P.p([[tx - 1.2, ty - 1.5], [tx - 0.4, ty - 5.2 + t * 2.8], [tx + 1, ty - 1.5]], t3 ? PLATE : boneS); }
    { const [tx, ty] = tailPt(1), [px, py] = tailPt(0.95);
      // the end: a broken, hooked bone spur (T1); a barbed bone arrowhead (T2); a sickle blade of grave-iron with a soul-fire edge (T3)
      if (t3) { P.p([[px, py - 1], [tx - 3, ty - 6], [tx - 10, ty - 7], [tx - 14, ty - 3], [tx - 9, ty - 2], [tx - 5, ty + 3], [px, py + 2]], PLATE); P.p([[tx - 3, ty - 5], [tx - 10, ty - 6.4], [tx - 13, ty - 3.4], [tx - 8, ty - 3.4]], PLATEL);
        P.l(tx - 3, ty - 5.6, tx - 12.6, ty - 3.6, 0.8, NECRO); P.p([[tx - 4, ty + 1], [tx - 8, ty + 5], [tx - 6, ty]], PLATE); glows.push([tx - 7, ty - 4, NECRO]); }
      else if (t2) { P.p([[px, py - 1], [tx - 3, ty - 5], [tx - 2, ty - 1.5], [tx - 8, ty], [tx - 2, ty + 1.5], [tx - 3, ty + 4.5], [px, py + 1.5]], boneS); P.p([[tx - 2, ty - 3.4], [tx - 7, ty - 0.2], [tx - 1, ty - 0.6]], bone); P.px(tx - 8, ty, boneD); }
      else { P.p([[px, py - 1.4], [tx - 3.5, ty - 5.5], [tx - 7, ty - 4.5], [tx - 4, ty - 2.6], [tx - 3.5, ty + 1.6], [px, py + 2]], boneS); P.p([[tx - 1, ty - 2], [tx - 3.5, ty - 4.8], [tx - 6, ty - 4.4], [tx - 2.5, ty - 1]], bone); P.l(tx - 1, ty - 1.2, tx - 2.6, ty + 1.2, 0.7, boneF); } }
    // ---- ribcage: hollow chest with a necrotic soul-core, far ribs, spine, near ribs, sternum ----
    const spine = (t) => [54 + t * 34 + 0, 64 - t * 10 - Math.sin(t * Math.PI) * 5];
    A.part(g, 'body', { zs: 0.95 }); P.p([spine(0.12), spine(0.5), spine(0.9), [86, 68], [80, 75], [68, 78], [59, 75]], hollow);
    P.e(75, 72, 7, 6, '#16301a'); P.e(75, 72, 4.4, 3.8, '#3a9a2a'); P.e(75, 71.4, 2.4, 2, '#9aff7a');
    const ribs = 6;
    for (let i = 0; i < ribs; i++) { const [bx, by] = spine(0.18 + i * 0.13), len = 24 - Math.abs(i - 2.4) * 3;
      curve(bx + 2.5, by - 1.5, bx - 3, by + len * 0.55, bx + 2 + i * 0.6, by + len, 1.8, boneF); }
    for (let i = 0; i <= 12; i++) { const [sx, sy] = spine(i / 12); P.e(sx, sy, 2.7, 2.4, i % 2 ? bone : boneS);
      if (!t3 && i % 2 === 0) { const hgt = 4 + Math.sin(i / 12 * Math.PI) * 3; P.p([[sx - 1.4, sy - 1.6], [sx - 0.6, sy - 1.6 - hgt], [sx + 1.2, sy - 1.6]], boneS); } }
    P.e(54, 65, 6.4, 4.8, boneS); P.e(52.6, 63.6, 4, 2.8, bone); P.e(55, 66.4, 1.6, 1.3, hollow); // pelvis + hip socket
    const ends = [];
    for (let i = 0; i < ribs; i++) { const [bx, by] = spine(0.18 + i * 0.13), len = 24 - Math.abs(i - 2.4) * 3, end = [bx - 1 + i * 0.6, by + len];
      if (!t2 && i === 4) { curve(bx, by, bx - 5, by + len * 0.3, bx - 4, by + len * 0.5, 2, i % 2 ? boneS : bone); continue; } // T1: a snapped rib
      curve(bx, by, bx - 6, by + len * 0.55, end[0], end[1], 2.1, i % 2 ? boneS : bone); ends.push(end); }
    for (let i = 0; i < ends.length - 1; i++) P.l(ends[i][0], ends[i][1], ends[i + 1][0], ends[i + 1][1], 1.5, boneD);
    // ---- neck: S-curve of shrinking vertebrae up to the skull ----
    let collarAt = null;
    const neckPt = (t) => [90 + t * 28 - Math.sin(t * Math.PI) * 5, 54 - t * 22 - Math.sin(t * Math.PI) * 3 + hb * t];
    A.part(g, 'neck'); { const V = []; for (let i = 0; i <= 8; i++) { const t = i / 8, [nx, ny] = neckPt(t), [mx, my] = neckPt(t + 0.02), a = Math.atan2(my - ny, mx - nx); V.push([nx, ny, 4.7 - t * 1.2, a]); } // stout vertebrae: a drum with a tall spine above and a hook below, each overlapping the next
      const at = ([x, y, , a], p, q) => [x + Math.cos(a) * p - Math.sin(a) * q, y + Math.sin(a) * p + Math.cos(a) * q];
      for (const v of V) P.e(v[0], v[1], v[2] + 0.8, v[2] * 0.9 + 0.8, OLB);
      V.forEach((v, i) => { const r = v[2], sp = (4.4 + (i % 2) * 2.6) * (1 - i * 0.04); P.p([at(v, -r * 0.5, -r * 0.5), at(v, -r * 0.9, -r - sp - 0.8), at(v, r * 0.6, -r * 0.6)], OLB); P.p([at(v, -r * 0.35, -r * 0.5), at(v, -r * 0.8, -r - sp + 0.4), at(v, r * 0.35, -r * 0.6)], t3 ? (i % 2 ? PLATEL : PLATE) : boneS); P.p([at(v, -r * 0.3, r * 0.5), at(v, -r * 0.7, r + 2.4), at(v, r * 0.4, r * 0.5)], boneD); });
      V.forEach((v, i) => { const r = v[2]; P.e(v[0], v[1], r, r * 0.88, shade(bone, -0.26)); P.e(v[0] - 0.4, v[1] - 0.6, r * 0.8, r * 0.62, i % 2 ? bone : shade(bone, -0.07)); P.e(v[0] - 0.8, v[1] - 1.3, r * 0.42, r * 0.24, shade(bone, 0.24)); const e0 = at(v, r * 0.86, -r * 0.7), e1 = at(v, r * 0.86, r * 0.7); P.l(e0[0], e0[1], e1[0], e1[1], 0.9, OLB); }); }
    // ---- skull ----
    const hx = 122, hy = 30 + hb, hinge = [118, hy + 5], a = open ? 0.5 : 0;
    const rot = ([x, y]) => [hinge[0] + (x - hinge[0]) * Math.cos(a) - (y - hinge[1]) * Math.sin(a), hinge[1] + (x - hinge[0]) * Math.sin(a) + (y - hinge[1]) * Math.cos(a)];
    // horns (behind)
    const hornC = t3 ? '#2a2632' : boneS;
    A.part(g, 'horn', { z: 0.4 }); curve(hx - 4, hy - 5, hx - 14, hy - 12, t2 ? hx - 22 : hx - 15, t2 ? hy - 22 : hy - 15, 3, hornC); // T1: snapped
    curve(hx - 1, hy - 6, hx - 8, hy - 14, hx - 10, hy - 20, 2.2, t3 ? PLATEL : bone);
    if (t3) { curve(hx + 3, hy - 6, hx - 1, hy - 13, hx - 1, hy - 17, 1.8, hornC); curve(hx - 6, hy - 1, hx - 16, hy - 2, hx - 22, hy - 7, 1.8, hornC); }
    // lower jaw (rotates open): the ramus rising behind the cheek, a long tooth-row, a hooked chin
    const Jp = (l) => l.map(rot), jaw = Jp([[115, hy + 0.5], [119.5, hy + 0.5], [121, hy + 5.6], [130, hy + 7.4], [146, hy + 7], [148, hy + 9.6], [143, hy + 11.6], [130, hy + 11.8], [119, hy + 10.6], [114.6, hy + 6]]);
    A.part(g, 'head'); G.Sculpt.kit(g).poly(jaw, boneD, 0.8); P.p(Jp([[115.6, hy + 1], [118.8, hy + 1], [120.4, hy + 6.2], [130, hy + 8], [146, hy + 7.6], [146.6, hy + 9], [130, hy + 10], [119.4, hy + 9.2], [115.4, hy + 5.6]]), boneS); P.p(Jp([[121, hy + 6.8], [130, hy + 8.2], [145, hy + 7.8], [145, hy + 8.6], [130, hy + 9]]), bone);
    for (let i = 0; i < 7; i++) P.p(Jp([[123.4 + i * 3, hy + 7.8], [124.6 + i * 3, hy + 4.4 - (i % 2) * 0.8], [125.6 + i * 3, hy + 7.8]]), i % 2 ? '#f8f2e2' : '#dcd2b8');
    // cranium + snout: a high domed braincase, a heavy brow, a long muzzle dipping before the nose
    for (const [p, q] of [[[[hx - 4, hy + 1], [hx - 15.5, hy + 1.6], [hx - 6, hy + 5]], 0], [[[hx - 4, hy + 4], [hx - 13, hy + 9.6], [hx - 2, hy + 7.4]], 1]]) { G.Sculpt.kit(g).poly(p, q ? boneD : boneS, 0.8); } // cheek spikes
    const SK = [[hx - 9, hy + 4], [hx - 9.6, hy - 2], [hx - 6, hy - 7.6], [hx + 0.5, hy - 8.8], [hx + 6.5, hy - 7], [hx + 10, hy - 3.6], [hx + 17, hy - 2.2], [hx + 22, hy - 2.8], [hx + 26.4, hy - 1], [hx + 28.6, hy + 3], [hx + 27.4, hy + 6.8], [hx + 12, hy + 6.4], [hx + 4, hy + 7.6], [hx - 4, hy + 7.4]];
    G.Sculpt.kit(g).poly(SK, boneD, 0.9); P.p(SK.map(([x, y]) => [hx + 9 + (x - hx - 9) * 0.965 - 0.5, hy + (y - hy) * 0.86 - 0.8]), bone); P.p([[hx - 7.4, hy - 3.4], [hx - 4.8, hy - 6.8], [hx + 0.4, hy - 7.9], [hx + 5.6, hy - 6.4], [hx + 9.4, hy - 3], [hx + 17, hy - 1.4], [hx + 24.6, hy - 1.4], [hx + 17, hy - 0.4], [hx + 8, hy - 1.6], [hx + 2, hy - 4.6], [hx - 4, hy - 4.8]], shade(bone, 0.24)); // lit along the crown and the bridge
    P.p([[hx - 6, hy + 4.4], [hx + 4, hy + 4.2], [hx + 13, hy + 5], [hx + 26.4, hy + 5], [hx + 26.4, hy + 6.4], [hx + 12, hy + 6.2], [hx + 4, hy + 7.2], [hx - 4, hy + 7]], shade(bone, -0.28)); // the cheekbone's and lip's shaded edge
    for (let i = 0; i < 7; i++) { const l = i % 3 === 1 ? 4.6 : 3; P.p([[hx + 5 + i * 2.9, hy + 5.8], [hx + 6.2 + i * 2.9, hy + 5.8 + l], [hx + 7.4 + i * 2.9, hy + 5.8]], i % 2 ? '#f8f2e2' : '#e2d8be'); } // upper teeth
    P.p([[hx + 23.4, hy + 5.6], [hx + 25.2, hy + 12.4], [hx + 27.2, hy + 5.4]], '#fffaf0'); // long front fang
    P.e(hx + 5, hy - 0.8, 4.6, 3.8, boneD); P.e(hx + 5.2, hy - 0.6, 3.9, 3.1, '#120a10'); // eye socket, deep under the brow
    P.p([[hx + 11.4, hy + 3.6], [hx + 13.4, hy + 1], [hx + 17, hy + 2.4], [hx + 14.4, hy + 4]], '#2a1c1c'); // antorbital slit
    P.p([[hx + 23, hy + 1.4], [hx + 25.4, hy + 0.2], [hx + 26, hy + 2]], '#120a10'); // nostril
    P.e(hx - 4.4, hy + 0.6, 2, 2.4, '#2a1c1c'); // temporal hollow
    P.l(hx - 1, hy - 6.6, hx + 1, hy - 4.2, 0.8, boneD); P.l(hx + 1, hy - 4.2, hx - 0.4, hy - 3, 0.8, boneD); P.l(hx + 18, hy - 1.8, hx + 19, hy + 0.6, 0.8, boneD); // cracks
    P.p([[hx - 1.6, hy - 4.6], [hx + 1, hy - 7.4], [hx + 11, hy - 3], [hx + 9.4, hy - 1.6], [hx + 3, hy - 4]], boneD); P.p([[hx - 0.6, hy - 5.2], [hx + 1.2, hy - 7], [hx + 9.8, hy - 3.1], [hx + 3, hy - 5]], shade(bone, 0.3)); // the heavy brow over the socket
    // ---- gear by tier ----
    if (!t2) { // T1: rotten burial shroud draped over the hips, a rag snagged on the horn
      A.part(g, 'saddle'); for (let i = 0; i < 6; i++) { const x = 45 + i * 3.4, top = 60 - Math.sin(i / 5 * Math.PI) * 3, len = 9 + R() * 9; P.r(x, top, 3.2, len, i % 2 ? '#6e665a' : '#5a5248'); P.px(x + 1, top + len, '#5a5248'); }
      P.l(44, 60, 66, 58, 2, '#7a7264');
      A.part(g, 'horn', { z: 0.4 }); P.p([[hx - 13, hy - 10], [hx - 9, hy - 9], [hx - 12, hy - 2], [hx - 14, hy - 4]], '#6e665a');
    } else if (!t3) { // T2: rusty chain wrapped through the ribs, iron collar with a broken dangling chain, banded horn
      A.part(g, 'saddle'); for (let i = 0; i < 9; i++) { const p = lerp([60, 57], [84, 76], i / 8); P.e(p[0], p[1], i % 2 ? 1.4 : 2.2, i % 2 ? 1.1 : 1.6, i % 2 ? RUSTD : RUST); P.px(p[0] - 0.6, p[1] - 0.6, '#c88a54'); }
      A.part(g, 'neck'); const [cx, cy] = neckPt(0.2); P.e(cx, cy, 3.8, 4.6, IRON); P.e(cx, cy, 3.8, 1.3, shade(IRON, 0.25)); P.px(cx - 2, cy, '#c8ccd4'); P.px(cx + 2, cy, '#c8ccd4');
      collarAt = [cx, cy + 3.6]; // the broken chain dangling from the collar is a physics rope (SKD_CHAIN)
      A.part(g, 'horn', { z: 0.4 }); P.l(hx - 11, hy - 10, hx - 9, hy - 13, 2.4, IRON);
    } else { // T3: black plate barding
      A.part(g, 'spine', { t: 3 }); for (let i = 0; i <= 5; i++) { const [sx, sy] = spine(i / 5), [qx, qy] = spine(Math.min(1, i / 5 + 0.2));
        P.p([[sx - 3, sy + 1.5], [sx - 1, sy - 2.6], [qx + 1, qy - 2.4], [qx + 1, qy + 1.6]], PLATE);
        P.p([[sx - 1.2, sy - 2.2], [sx - 0.6, sy - 9 - Math.sin(i / 5 * Math.PI) * 3], [sx + 1.6, sy - 2.2]], i % 2 ? PLATE : '#3a3e4a');
        P.l(sx - 1, sy - 2.6, qx + 1, qy - 2.4, 0.9, PLATEL); if (i % 2) glows.push([sx + 0.5, sy, NECRO]); }
      A.part(g, 'neck'); const [cx, cy] = neckPt(0.15); P.e(cx, cy, 4.4, 5, PLATE); P.l(cx - 2.6, cy - 3.6, cx - 2.6, cy + 3.6, 0.9, PLATEL); glows.push([cx, cy, NECRO]); // gorget
      A.part(g, 'head'); P.p([[hx - 10, hy - 3], [hx - 6, hy - 8], [hx + 6, hy - 7], [hx + 14, hy - 4], [hx + 3, hy - 3]], PLATE); // skull helm
      P.l(hx - 6, hy - 7.6, hx + 10, hy - 5.6, 0.9, PLATEL);
      for (let i = 0; i < 3; i++) P.p([[hx - 6 + i * 4, hy - 7.6], [hx - 7 + i * 4, hy - 12 + i], [hx - 3.6 + i * 4, hy - 7.4]], PLATE);
      glows.push([hx + 1, hy - 5.4, NECRO]);
    }
    // ---- near legs (dangling while it flies, pawing while it walks) ----
    A.part(g, 'legN'); leg([56, 67], [66 + sw * 3, 80], [58 + sw * 3, 92], bone, 3.4, '#2a2018');
    leg([90, 63], [86 - sw * 3, 77], [94 - sw * 3, 89], bone, 3, '#2a2018');
    drawWing(0, 0, false);
    g.restore();
    A.finish(f.c, { seed: 404 + tier * 11 + wing + ph, noise: 0.1, grad: 0.12 });
    // ---- glow pass (after finish so shading never dims it) ----
    const S = (x, y) => [x * k, y * k];
    for (const [x, y, c] of glows) glow(g, x * k, y * k, c, false);
    { const [ex, ey] = S(hx + 5, hy - 1); if (t2) glow(g, ex, ey, NECRO, true); else { dot(g, ex, ey, '#a8ff8a'); dot(g, ex + 1, ey, '#5ad83a'); }
      if (t3) for (let i = 0; i < 7; i++) dot(g, ex - 2 - i * 1.6 - R(), ey - 1 - i * 0.7 + (R() - 0.5) * 2, i % 2 ? NECRO : '#d8ffc8'); } // flame trail
    A.part(g, null); { const [cx, cy] = S(75, 71.4); glow(g, cx, cy, '#d8ffc8', true); }
    loose(g);
    if (open) { const m = rot([140, hy + 6]); const [mx, my] = S(m[0], m[1] - 1); for (let i = 0; i < (wing ? 14 : 8); i++) dot(g, mx + R() * 16 * k, my + (R() - 0.5) * 8 * k, i % 3 ? NECRO : '#e8ffd8'); }
    loose(g); motes(g, R, t3 ? 14 : t2 ? 7 : 3, 50 * k, 50 * k, 50 * k, 40 * k, NECRO);
    return { c: f.c, ax: Math.round(74 * k), ay: Math.round(100 * k), h: Math.round(88 * k), face: { x: (hx + 8) * k, y: (hy + 1) * k, r: 15 * k }, ropes: collarAt ? [{ x: collarAt[0] * k, y: collarAt[1] * k, a: Math.PI / 2, s: SKD_CHAIN }] : null };
  }

  // ---------- register sprites ----------
  A.register('u_skeleton', (p, t) => skeleton(p, t, { h: 16, weapon: 'sword', shield: true }), { throwPose: true });
  A.register('u_skel_archer', (p, t) => skeleton(p, t, { h: 16, weapon: 'bow', bone: '#dcd0b4' }), { shoot: true });
  A.register('u_skel_minion', (p, t) => skeleton(p, t, { h: 15, weapon: 'sword', bone: '#d0c4a6' }), { throwPose: true });
  A.register('u_draugr', (p, t) => skeleton(p, t, { h: 17.5, weapon: 'axe', shield: true, kind: 'draugr', eye: FROST, build: 1.15 }), { block: (t) => t < 3, throwPose: true }); // T3 trades the shield for a second axe
  A.register('u_zombie', (p, t) => zombie(p, t));
  A.register('u_plague', (p, t) => plague(p, t));
  A.register('u_skel_minotaur', (p, t) => minotaur(p, t, false));
  A.register('u_skel_minotaur_m', (p, t) => minotaur(p, t, true));
  A.register('u_wraith', (p, t) => ghost(p, t, false));
  A.register('u_spectre', (p, t) => ghost(p, t, true));
  A.register('u_necro', (p, t) => necromancer(p, t));
  A.register('u_necro_adept', (p, t) => necroAdept(p, t), { shoot: true });
  A.register('u_deathknight', (p, t) => deathKnight(p, t), { shoot: true });
  A.register('beast_vampire', (p, t) => vampire(p, t)); // (its unit data lives with the beasts)
  A.register('u_lich', (p, t) => lich(p, t), { shoot: true });
  A.register('u_skel_dragon', (p, t) => boneDragon(p, t), { fly: true });

  // ---------- unit data ----------
  const U = {
    zombies: { name: 'Shambling Zombies', race: 'Undead', cls: 'brawler', rarity: 'common', count: 3, hp: 13, atk: 2, armor: 0,
      range: 10, speed: 20, aspd: 1.2, cost: 1, sprite: 'u_zombie', weapon: 'fists', infect: true, foot: [2, 'bare'], resist: { poison: 0.5 }, biomes: ['caves', 'styx', 'throne'],
      ability: { id: 'u_hunger', mana: 50, name: 'Grave Hunger', desc: 'Bite the target for double damage, healing for most of it.',
        up: ['T2: Bite also poisons for 3s.', 'T3: Triple damage, and the bite heals fully.'] } },
    skeletons: { name: 'Skeleton Warriors', race: 'Undead', cls: 'tank', rarity: 'common', count: 3, hp: 10, atk: 3, armor: 15,
      range: 11, speed: 27, aspd: 1.05, cost: 1, sprite: 'u_skeleton', weapon: 'sword', shield: true, foot: [2, 'bare'], resist: { poison: 1 }, biomes: ['caves', 'styx', 'throne'],
      ability: { id: 'u_reassemble', mana: 50, name: 'Reassemble', desc: 'Snap scattered bones back together, healing 35% HP.',
        up: ['T2: Heals 45% and gains +20 armor for 4s.', 'T3: Heals 60%, +20 armor and +30% damage for 4s.'] } },
    skeleton_archers: { name: 'Skeleton Archers', race: 'Undead', cls: 'marksman', rarity: 'common', count: 3, hp: 7, atk: 3, armor: 8,
      range: 115, speed: 27, aspd: 1.4, cost: 1, sprite: 'u_skel_archer', ranged: true, kite: true, proj: 'arrow', weapon: 'bow', foot: [2, 'bare'], resist: { poison: 1 }, biomes: ['caves', 'styx'],
      ability: { id: 'u_blackarrow', mana: 55, name: 'Cursed Arrow', desc: 'A black arrow for 2.5× damage that poisons the target.',
        up: ['T2: 3× damage and a longer poison.', 'T3: Looses three cursed arrows at different enemies.'] } },
    plague_bearer: { name: 'Plague Bearer', race: 'Undead', cls: 'support', rarity: 'uncommon', count: 1, hp: 42, atk: 4, armor: 5,
      range: 13, speed: 32, aspd: 1.3, cost: 2, sprite: 'u_plague', weapon: 'club', infect: true, infectK: { hp: 0.75, atk: 0.75, own: true }, /* (own: of what the slain one really had, its people's bonuses and a leader's strength too) */ foot: [3, 'bare'], dmgType: 'poison', onHit: { status: 'poison', dur: 3, power: 1.5, chance: 0.5 },
      resist: { poison: 1 }, passive: 'u_plaguedeath', passiveDesc: 'When it dies, it poisons every enemy close by.', biomes: ['caves', 'styx', 'throne'],
      ability: { id: 'u_miasma', mana: 55, name: 'Miasma', desc: 'Swings the censer, poisoning every enemy nearby.',
        up: ['T2: Bigger, longer-lasting cloud.', 'T3: The cloud also heals nearby undead allies.'] } },
    wraith: { name: 'Wraith', race: 'Undead', cls: 'brawler', rarity: 'epic', count: 1, hp: 115, atk: 12, armor: 12,
      range: 11, speed: 42, aspd: 1.0, cost: 4, sprite: 'u_wraith', weapon: 'fists', fly: true, hover: true, poise: 22, lifesteal: 0.3, resist: { poison: 1, frost: 0.5 },
      passive: 'u_ghostly', biomes: ['styx', 'caves', 'grotto'],
      ability: { id: 'u_drain', mana: 50, name: 'Soul Drain', desc: 'Tears at the target\'s soul for 2.5× damage, healing that much.',
        up: ['T2: 3× damage.', 'T3: 3.5× damage, and the victim freezes in terror.'] } },
    skeleton_minotaur: { name: 'Skeleton Minotaur', race: 'Undead', cls: 'brawler', rarity: 'rare', count: 1, hp: 110, atk: 13, armor: 20,
      range: 16, speed: 25, aspd: 1.45, cost: 3, sprite: 'u_skel_minotaur', weapon: 'greataxe', heavy: true, rad: 10, foot: [4, 'paw'], resist: { poison: 1 }, biomes: ['caves', 'throne'],
      ability: { id: 'u_gore', mana: 52, name: 'Bone Charge', desc: 'Charges the target, goring it for 2× damage and scattering foes.',
        up: ['T2: 2.5× damage.', 'T3: 3× damage, and the target is stunned.'] } },
    draugr: { name: 'Draugr', race: 'Undead', cls: 'brawler', rarity: 'rare', count: 1, hp: 72, atk: 11, armor: 30,
      range: 13, speed: 28, aspd: 1.0, cost: 3, sprite: 'u_draugr', weapon: 'axe', shield: [1, 2], foot: [2, 'boot'], dmgType: 'frost', onHit: { status: 'frost', dur: 2, power: 1, chance: 0.35 },
      resist: { poison: 1, frost: 1 }, biomes: ['tundra', 'grotto'],
      ability: { id: 'u_gravecleave', mana: 55, name: 'Grave Cleave', desc: 'A whirling frost-cleave around itself that chills enemies.',
        up: ['T2: More damage and a wider arc.', 'T3: Dual axes: the cleave freezes enemies solid.'] } },
    spectre: { name: 'Spectre', race: 'Undead', cls: 'mage', rarity: 'rare', count: 1, hp: 55, atk: 9, armor: 0,
      range: 95, speed: 32, aspd: 1.3, cost: 3, sprite: 'u_spectre', ranged: true, kite: true, proj: 'bolt', projColor: '#d4c4ff', fly: true, hover: true, poise: 30, lifesteal: 0.2,
      dmgType: 'frost', resist: { poison: 1, frost: 1 }, passive: 'u_ghostly', biomes: ['styx', 'grotto', 'tundra'],
      ability: { id: 'u_wail', mana: 60, name: 'Banshee Wail', desc: 'A wail that damages and chills its target, everyone beside it and every enemy close by.',
        up: ['T2: Wider wail, more damage.', 'T3: The wail also stuns.'] } },
    necromancer: { name: 'King of the Undead', tierNames: ['King of the Undead', 'Emperor of the Undead', 'Tyrant of the Undead'], material: 'bone', race: 'Undead', cls: 'summoner', rarity: 'legendary', count: 1, hp: 300, atk: 24, armor: 10,
      range: 120, speed: 26, aspd: 1.4, cost: 6, sprite: 'u_necro', ranged: true, kite: true, proj: 'arcane', projColor: '#8aff6a', ray: true, weapon: 'staff', foot: [2, 'boot'], resist: { poison: 1 }, passive: 'u_necro', biomes: ['styx', 'throne', 'caves'],
      ability: { id: 'u_raise', mana: 70, name: 'Raise Dead', desc: 'Raises 4 skeletons from the earth.',
        up: ['T2: Raises 2 skeleton minotaurs and 3 skeletons.', 'T3: Raises a skeleton dragon (once), then minotaurs.'] } },
    // (v0.9.14) the plain Necromancer: an uncommon grave-acolyte who raises a skeleton or two ('necromancer' is the King of the Undead)
    necromancer_adept: { name: 'Necromancer', race: 'Undead', cls: 'summoner', rarity: 'uncommon', count: 1, hp: 30, atk: 5.2, armor: 0,
      range: 105, speed: 26, aspd: 1.35, cost: 2, sprite: 'u_necro_adept', ranged: true, kite: true, proj: 'bolt', projColor: NECRO, weapon: 'staff', foot: [2, 'boot'], resist: { poison: 0.5 }, passive: 'u_necro', biomes: ['styx', 'caves', 'throne'],
      ability: { id: 'u_raise_minor', mana: 50, name: 'Raise Skeletons', desc: 'Raises a skeleton warrior from the earth to fight for it (no more than 4 at a time).',
        up: ['T2: Raises 2 skeletons.', 'T3: Raises 3 tougher skeletons.'] } },
    death_knight: { name: 'Pallbearer', tierNames: ['Pallbearer', 'Wakewarden', 'Lord of the Wake'], race: 'Undead', cls: 'tank', rarity: 'epic', count: 1, hp: 210, atk: 15, armor: 35,
      range: 105, speed: 27, aspd: 1.2, cost: 5, sprite: 'u_deathknight', ranged: true, proj: 'bolt', projColor: NECRO, weapon: 'greatsword', heavy: true, rad: 9, poise: 40, foot: [3, 'boot'],
      // hybrid, like the Solar, but he'd rather use his sword (keen): a bolt or two of grave light on the way, then he walks in and strikes
      hybrid: { range: 15, on: 48, off: 90, shot: 0.78, melee: 1.42, keen: 1.9 }, passive: 'u_deathknight', resist: { poison: 1, frost: 0.5 }, biomes: ['styx', 'throne', 'tundra'],
      ability: { id: 'u_dk_doom', mana: 52, name: 'Grave Toll', desc: 'From afar, a bolt of grave light bursts on its target and poisons everything around it. Up close, it whirls its sword, striking every enemy near it and healing for 40% of the damage.',
        up: ['T2: A wider burst, and a wider, harder whirl that slows.', 'T3: Whatever the Pallbearer slays gets up again as a skeleton warrior on its side.'] } },
    lich: { name: 'Lich', race: 'Undead', cls: 'mage', rarity: 'mythic', count: 1, hp: 930, atk: 66, armor: 30,
      range: 150, speed: 28, aspd: 1.3, cost: 9, sprite: 'u_lich', ranged: true, kite: true, proj: 'frost', projColor: '#8ae8ff', ray: true, fly: true, hover: true, poise: 90, rad: 10, onHit: { status: 'frost', dur: 2, power: 1, chance: 0.5 }, // (frost on every bolt froze everything solid)
      passive: 'u_lich', resist: { poison: 1, frost: 1 }, biomes: ['styx', 'throne', 'tundra'],
      ability: { id: 'u_lich_spell', mana: 50, name: 'Grave Sorcery', desc: 'In turn: a Death Ray, a Blizzard over the thickest crowd, and Raise Dead. The first time it falls, it reforms at 35% health.',
        up: ['T2: Stronger spells.', 'T3: The Death Ray hits harder and freezes its victim longer.'] } },
    // ----- hidden summons -----
    skeleton_minion: { name: 'Risen Skeleton', race: 'Undead', cls: 'brawler', rarity: 'common', count: 1, hp: 14, atk: 3.5, armor: 10,
      range: 11, speed: 30, aspd: 1.0, cost: 0, sprite: 'u_skel_minion', weapon: 'sword', foot: [2, 'bare'], hidden: true, resist: { poison: 1 } },
    skeleton_minotaur_minion: { name: 'Risen Minotaur', race: 'Undead', cls: 'brawler', rarity: 'rare', count: 1, hp: 70, atk: 9, armor: 15,
      range: 16, speed: 26, aspd: 1.45, cost: 0, sprite: 'u_skel_minotaur_m', weapon: 'greataxe', heavy: true, rad: 9.5, foot: [4, 'paw'], hidden: true, resist: { poison: 1 } },
    skeleton_dragon: { name: 'Skeleton Dragon', race: 'Undead', cls: 'brawler', rarity: 'legendary', count: 1, hp: 260, atk: 18, armor: 35,
      range: 26, speed: 26, aspd: 1.5, cost: 0, sprite: 'u_skel_dragon', weapon: 'bite', fly: true, hover: true, poise: 110, big: true, rad: 22, foot: [7, 'claw'], hidden: true, resist: { poison: 1, frost: 0.5 },
      passive: 'u_bonedragon', dmgType: 'poison',
      ability: { id: 'u_necrobreath', mana: 65, name: 'Necrotic Breath', desc: 'Breathes a cone of grave-fire that poisons everything it touches.',
        up: ['T2: Longer breath.', 'T3: Longer, wider breath.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // ---------- abilities ----------
  const AB = G.ABILITIES, PAS = G.PASSIVES;
  const fn = (api, k) => api && typeof api[k] === 'function';
  const st = (api, t, type, dur, pow, src) => { if (fn(api, 'status')) api.status(t, type, dur, pow, src); };
  const dmg = (api, src, t, amt, o) => { const r = api.damage(src, t, amt, o || {}); return typeof r === 'number' ? r : amt * (1 - G.armorPct(t.armor || 0) / 100); };
  const head = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6;
  const parts = (api, n, x, y, col, vx = 0, vy = 0, spread = 20) => { const P = api.B && api.B.parts; if (!P) return; for (let i = 0; i < n; i++) P.push({ k: 'p', x: x + (api.R() - 0.5) * 6, y, z: (api.R() * 6) | 0, vx: vx + (api.R() - 0.5) * spread, vy: vy + (api.R() - 0.5) * spread * 0.5, vz: 10 + api.R() * 20, life: 0.5 + api.R() * 0.5, c: col, s: 1 + (api.R() < 0.3 ? 1 : 0), g: 0, fade: 1 }); };
  const near = (api, u, list, r) => list.filter((v) => api.gap(u, v) < r + (v.rad || 0));
  const stun = (t, s) => { if (t && t.alive && !t.stunImm) t.stun = Math.max(t.stun || 0, s); };
  // a soul torn out of its victim: pale wisps stream from the victim's chest along a curling path into the feeder's
  // maw, drawn live over everything (both ends follow the two units); the victim blanches as it goes (fx.js tint)
  const soulStream = (api, u, t, o = {}) => {
    const B = api.B; if (!B || !u || !t || !t.spr || !u.spr) return; const L = B.airFx || (B.airFx = []); if (L.length > 80) return;
    const t0 = B.time, big = !!o.big, n = o.n || (big ? 16 : 9), col = o.col || SOUL, core = o.core || '#eafff8', dur = big ? 1.1 : 0.8, seed = api.R() * 6.28;
    const mouth = (q) => { const S = q.spr, w0 = S.walk && S.walk[0], fc = S.face, dx = w0 && fc ? fc.x - w0.ax : 2, dy = w0 && fc ? fc.y - w0.ay : -S.h * 0.7; return [q.x + (q.face || 1) * (dx + 2), q.y - (q.alt || 0) - (q.z || 0) + dy + 1.5]; };
    const chest = (q) => [q.x, q.y - (q.alt || 0) - (q.z || 0) - q.spr.h * 0.5];
    t.soulT = t0 + (big ? 0.55 : 0.32); t.soulCol = col;
    let P1 = mouth(u), P0 = chest(t);
    L.push({ draw(c, bt) {
      const e = bt - t0; if (e > dur || e < 0) return e < 0 ? true : false;
      if (u.alive) P1 = mouth(u); if (t.alive) P0 = chest(t);
      const [x0, y0] = P0, [x1, y1] = P1, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, tr = Math.min(0.48, Math.max(0.2, d / 210)) * (big ? 1.15 : 1);
      const at = (q, bend) => { const cx = (x0 + x1) / 2 + nx * bend, cy = (y0 + y1) / 2 + ny * bend - 5, a = 1 - q; return [a * a * x0 + 2 * a * q * cx + q * q * x1, a * a * y0 + 2 * a * q * cy + q * q * y1]; };
      c.save();
      // the faint ribbon of the stream
      const fade = Math.max(0, 1 - e / dur); c.globalAlpha = 0.22 * fade; c.strokeStyle = col; c.lineWidth = big ? 2 : 1; c.beginPath();
      for (let k = 0; k <= 10; k++) { const [px, py] = at(k / 10, Math.sin(e * 9 + seed) * 4); k ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
      // a pale burst where it is torn out
      if (e < 0.22) { const r = 2 + e * 22; c.globalAlpha = 0.7 * (1 - e / 0.22); c.fillStyle = core; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + seed; c.fillRect(Math.round(x0 + Math.cos(a) * r), Math.round(y0 + Math.sin(a) * r * 0.7), 1, 1); } }
      // the wisps: each is pulled out of a different spot on the victim's body, curls along its own bend (wide even at
      // arm's length, so a melee feed reads) and speeds up into the maw, trailing a fading tail
      const bw = Math.max(4, (t.rad || 6) * 0.8), bh = t.spr.h * 0.32;
      for (let i = 0; i < n; i++) { const p = (e - i * (big ? 0.042 : 0.034)) / tr; if (p <= 0 || p >= 1) continue;
        const ox = Math.sin(i * 2.4 + seed) * bw, oy = Math.cos(i * 1.9 + seed) * bh; // where on the body it tears loose (fades out toward the maw)
        const bend = (i % 2 ? 1 : -1) * Math.max(12, d * 0.25) * (0.6 + (i % 3) * 0.25) * (1 - p * 0.7), q = Math.pow(p, 1.45), w = Math.sin(q * 10 + i * 1.7 + seed) * 1.6 * (1 - q);
        const a = Math.min(1, p * 5) * (1 - Math.pow(p, 5));
        for (let k = 3; k >= 0; k--) { const qq = Math.max(0, q - k * 0.06), [px, py] = at(qq, bend), fo = 1 - qq; c.globalAlpha = a * (k === 0 ? 1 : k === 1 ? 0.6 : k === 2 ? 0.35 : 0.18);
          c.fillStyle = k === 0 ? core : col; const s = k === 0 ? 2 : 1; c.fillRect(Math.round(px + ox * fo + nx * w - s / 2), Math.round(py + oy * fo + ny * w - s / 2), s, s); } }
      c.restore(); return true; } });
  };

  const act = (u, v, sec, o) => { if (G.Moves) G.Moves.act(u, v, sec, o); }; // (what it does with itself meanwhile: js/moves/undead.js; for the eye alone. hit 0: js/battle.js has turned it into it already, G.AOE.cast)
  AB.u_hunger = (api, u, t, tier) => {
    if (!t || !t.alive) return; act(u, 'ud_zfeast', 0.95, { hit: 0.1 });
    const d = dmg(api, u, t, u.atk * (tier >= 3 ? 3 : 2) * (u.ap || 1), { knock: 10 });
    api.heal(u, d * (tier >= 3 ? 1 : 0.6));
    if (tier >= 2) st(api, t, 'poison', 3, u.atk * 0.5 * (u.ap || 1), u);
    api.FX.blood(t.x, t.y, t.spr.h * 0.5, 8, Math.sign(t.x - u.x) || 1, t); api.S.play('splat');
  };
  AB.u_reassemble = (api, u, t, tier) => { act(u, 'ud_smend', 1, { hit: 0.13 });
    api.mend(u, u, tier >= 3 ? 0.6 : tier >= 2 ? 0.45 : 0.35);
    if (tier >= 2) api.buff(u, 'armor', 20, 4);
    if (tier >= 3) api.buff(u, 'atk', 1.3, 4);
    parts(api, 10, u.x, u.y - u.spr.h * 0.5, BONE); api.S.play('clank');
  };
  AB.u_blackarrow = (api, u, t, tier) => { act(u, 'ud_ablack', 0.85, { hit: 0.06 });
    const pool = api.enemies(u).filter((v) => !(v.invis > 0));
    const targets = tier >= 3 ? pool.sort(() => api.R() - 0.5).slice(0, 3) : [t];
    for (const v of targets) if (v && v.alive) api.shoot(u, v, { kind: 'arrow', dmg: u.atk * (tier >= 2 ? 3 : 2.5) * (u.ap || 1), speed: 270, type: 'poison', crit: 1,
      onHit: (a2, tg) => st(a2, tg, 'poison', tier >= 2 ? 5 : 3, u.atk * 0.6 * (u.ap || 1), u) });
  };
  AB.u_miasma = (api, u, t, tier) => { act(u, 'ud_pmiasma', 0.95, { hit: 0 });
    const r = tier >= 2 ? 54 : 42, dur = tier >= 2 ? 5 : 4;
    for (const v of near(api, u, api.enemies(u), r)) { st(api, v, 'poison', dur, u.atk * (tier >= 2 ? 0.7 : 0.55) * (u.ap || 1), u); dmg(api, u, v, u.atk * 0.6 * (u.ap || 1), { type: 'poison', pierce: true }); }
    if (tier >= 3) for (const v of near(api, u, api.allies(u), r)) if (v.def.race === 'Undead') api.mend(u, v, 0.15);
    api.FX.ring(u.x, u.y, r, '#7aff5a'); for (let i = 0; i < 6; i++) api.FX.smoke(u.x + (api.R() - 0.5) * r, u.y + (api.R() - 0.5) * r * 0.5);
    parts(api, 18, u.x, u.y, '#7aff5a', 0, 0, r * 1.6); api.S.play('sizzle');
  };
  AB.u_drain = (api, u, t, tier) => {
    if (!t || !t.alive) return; act(u, 'ud_wdrain', 1.2, { hit: 0.08 });
    const d = dmg(api, u, t, u.atk * (tier >= 3 ? 3.5 : tier >= 2 ? 3 : 2.5) * (u.ap || 1), { pierce: true });
    api.heal(u, d);
    if (tier >= 3 && t.alive && !t.stunImm) { stun(t, 0.9); api.text(t.x, head(t) - 8, 'TERROR', '#5affd8', 0.9); }
    soulStream(api, u, t, { big: true }); // the whole soul, torn out in one long pull
    api.S.play('zap');
  };
  // Bone Charge (user, 31 Dec: "... and he uses his horns to use his ability"): he draws back a step and lowers his horns (g.w: how far he is with that), runs at his target head first, and it lands as they meet it: up goes the head with it (the pictures: js/eight.js goreAt)
  AB.u_gore = (api, u, t, tier) => {
    if (!t || !t.alive || api.flying(t)) return; const g = (u._gore = { t0: api.B.time, hit: null, w: 0 }), wind = 0.14; api.S.play('roar');
    const land = () => { g.hit = api.B.time;
      dmg(api, u, t, u.atk * (tier >= 3 ? 3 : tier >= 2 ? 2.5 : 2) * (u.ap || 1), { knock: 80 });
      for (const v of near(api, t, api.enemies(u), 18)) if (v !== t) dmg(api, u, v, u.atk * 0.8 * (u.ap || 1), { knock: 60 });
      if (tier >= 3 && t.alive && !t.stunImm) { stun(t, 1); api.text(t.x, head(t) - 8, 'STUNNED', '#ffd23a', 0.9); }
      api.FX.dust(u.x, u.y, 14); if (api.B) api.B.shake = Math.max(api.B.shake || 0, 4); };
    api.channel(u, 0.95, (a2, uu, dt, el) => { if (g.hit != null) { const q = t.alive && !t.gone ? Math.min(170 * dt, Math.max(0, api.gap(uu, t) - uu.rad - (t.rad || 6) - 2)) : 0; uu.x += g.vx * q; uu.y += g.vy * q; if (api.clamp) api.clamp(uu); return; } // (he drives on after it, as far as it is thrown)
      if (!t.alive || t.gone || api.flying(t)) { const n = near(api, uu, api.enemies(uu), 70).filter((v) => !api.flying(v) && !(v.invis > 0)).sort((p, q) => api.gap(uu, p) - api.gap(uu, q))[0]; if (!n) { u._gore = null; uu.channel.t = 0; return; } t = n; } // (it fell, or took wing, before he was there: the next one)
      const dx = t.x - uu.x, dy = t.y - uu.y, d = Math.hypot(dx, dy) || 1, far = api.gap(uu, t) - uu.rad - (t.rad || 6); if (Math.abs(dx) > 1) uu.face = dx > 0 ? 1 : -1;
      if (el < wind) { g.w = el / wind; const b = Math.min(1, 14 / Math.max(14, far)) * 26 * dt; uu.x -= dx / d * b; uu.y -= dy / d * b; if (api.clamp) api.clamp(uu); return; } g.w = 1;
      const shut = g.d != null && far < 40 && d > g.d - 60 * dt; g.d = d; if (far <= 4 || shut /* (large bodies are kept apart by their length: he comes no nearer) */) { g.vx = dx / d; g.vy = dy / d; land(); uu.channel.t = Math.min(uu.channel.t, 0.16); return; } // (and the toss of the head goes on over whatever he does next)
      const s = Math.min(280 * dt, Math.max(0, far - 2)); uu.x += dx / d * s; uu.y += dy / d * s; uu.moving = true; uu.anim += dt * 14; if (api.R() < 0.6) api.FX.dust(uu.x, uu.y, 2); });
  };
  AB.u_gravecleave = (api, u, t, tier) => { act(u, 'ud_dwhirl', 0.66, { hit: 0 });
    const r = tier >= 2 ? 30 : 24; u.spinFor = 0.28; u.spinRate = 22; u.spinTrail = 1; // one whirling turn of the blade
    for (const v of near(api, u, api.enemies(u), r)) {
      if (api.flying(v)) continue;
      dmg(api, u, v, u.atk * (tier >= 2 ? 2 : 1.6) * (u.ap || 1), { knock: 25, type: 'frost' });
      for (let i = 0; i < (tier >= 3 ? 3 : 1); i++) st(api, v, 'frost', 3, 1, u);
      if (tier >= 3 && !fn(api, 'status')) stun(v, 1.2);
    }
    api.FX.ring(u.x, u.y, r, FROST); parts(api, 16, u.x, u.y - 6, '#d8f4ff', 0, 0, r * 2); api.S.play('swish');
  };
  G.WAIL = [34, 42, 46]; // (how far round its target the Spectre's wail reaches, by tier)
  AB.u_wail = (api, u, t, tier) => { act(u, 'ud_swail', 1.2, { hit: 0.1 });
    // it rolls out to whoever it is feeding on and bursts among those beside it, too (user, 30 Dec: "look at spectre balance": it keeps its distance, and seven wails in ten had nobody within its reach)
    const r = tier >= 2 ? 74 : 60, w = t && t.alive ? t : u.tgt && u.tgt.alive ? u.tgt : null, r2 = G.WAIL[tier - 1], L = near(api, u, api.enemies(u), r); if (w) for (const v of near(api, w, api.enemies(u), r2)) if (!L.includes(v)) L.push(v);
    for (const v of L) {
      dmg(api, u, v, u.atk * (tier >= 2 ? 1.8 : 1.4) * (u.ap || 1), { type: 'frost', pierce: true });
      st(api, v, 'frost', 3, 1, u);
      if (tier >= 3) stun(v, 1);
    }
    api.FX.ring(u.x, u.y, r, VIOLET); api.FX.ring(u.x, u.y, r * 0.6, '#ffffff'); if (w) { api.FX.ring(w.x, w.y, r2, VIOLET); api.FX.ring(w.x, w.y, r2 * 0.55, '#ffffff'); } api.text(u.x, head(u) - 10, 'WAIL', '#d0b8ff', 1.1); api.S.play('roar');
  };
  AB.u_raise = (api, u, t, tier) => {
    u._minions = (u._minions || []).filter((m) => m && m.alive);
    const dragon = tier >= 3 && !(u._dragonUnit && u._dragonUnit.alive) && !u._dragonUsed;
    const plan = dragon ? [['skeleton_dragon', 3]]
      : tier >= 2 ? [['skeleton_minotaur_minion', tier], ['skeleton_minotaur_minion', tier], ['skeleton_minion', tier], ['skeleton_minion', tier], ['skeleton_minion', tier]]
      : [['skeleton_minion', 1], ['skeleton_minion', 1], ['skeleton_minion', 1], ['skeleton_minion', 1]];
    const room = dragon ? 1 : Math.max(1, 8 - u._minions.length), list = plan.slice(0, room);
    let made = 0;
    list.forEach(([id, tr], i) => {
      const x = dragon ? u.x + u.face * 30 : u.x + u.face * (14 + (i % 2) * 10), y = dragon ? u.y : u.y + (i - (list.length - 1) / 2) * 14;
      const m = fn(api, 'summon') ? api.summon(u, id, tr, x, y, {}) : null;
      api.castTo(u, x, y, NECRO, { flash: i ? 0 : 1, r: 9, wait: i * 0.04 }); api.FX.ring(x, y, dragon ? 34 : 12, NECRO); api.FX.dust(x, y, dragon ? 22 : 6); if (api.T && api.T.crater) api.T.crater(x, y, dragon ? 10 : 4);
      parts(api, dragon ? 26 : 8, x, y, NECRO, 0, 0, 24);
      if (m) { made++; u._minions.push(m); if (dragon) { u._dragonUnit = m; u._dragonUsed = true; } }
    });
    act(u, made ? 'ud_kraise' : 'ud_kstrike', made ? 1.6 : 0.6, { hit: made ? 0.12 : 0.06 });
    if (made) { api.text(u.x, head(u) - 12, dragon ? 'RISE, WYRM!' : 'RISE!', '#8aff6a', 1.2); api.S.play(dragon ? 'roar' : 'thud'); }
    else if (t && t.alive) { // summoning unavailable: hurl a death coil instead
      api.shoot(u, t, { kind: 'arcane', dmg: u.atk * 3 * (u.ap || 1), speed: 200, type: 'poison', onHit: (a2, tg) => st(a2, tg, 'poison', 3, u.atk * 0.5, u) });
      api.heal(u, u.maxhp * 0.1);
    }
  };
  AB.u_necrobreath = (api, u, t, tier) => {
    const dur = tier >= 2 ? 3 : 2.4, wide = tier >= 3 ? 0.62 : 0.45; let tick = 0;
    api.S.play('roar'); api.S.play('whoosh');
    api.channel(u, dur, (a2, me, dt, el) => {
      const tg = me.tgt && me.tgt.alive ? me.tgt : a2.nearest(me, a2.enemies(me)); if (!tg) return;
      // a strafing run (battle.js breathPass): flies across the line facing its way and breathes ahead, banking round
      const k = (0.62 + 0.06 * (me.tier || 3)) * K, len = 130, P = a2.breathPass ? a2.breathPass(me, tg, dt, { len, mouth: 72 * k, spd: 1.7, turn: 0.55 }) : null;
      if (!P) me.face = Math.sign(tg.x - me.x) || me.face;
      if (P && !P.on) { me.swing = Math.min(me.swing || 0, 0.06); return; } // banking round, closing in or flying clear: no flame, jaws shut
      me.swing = 0.2; // jaws open only while the flame pours out
      const mx = me.x + me.face * 72 * k, ox = P ? P.ox : mx, oy = P ? P.oy : me.y, bk = P ? P.back : 0;
      const ang = (P ? P.ang : Math.atan2(tg.y - me.y, tg.x - mx)) + Math.sin(el * 3) * 0.2;
      const vm = (G.mouthOf && G.mouthOf(me, a2.B, 0, ang)) || { x: mx, z: (me.alt || 0) + 63 * k }, Pp = a2.B && a2.B.parts, z0 = vm.z; // (its mouth as it is drawn)
      if (Pp) for (let i = 0; i < 3; i++) { const sp = 130 + a2.R() * 60, aa = ang + (a2.R() - 0.5) * wide; Pp.push({ k: 'p', x: vm.x, y: me.y, z: z0, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp * 0.6, vz: -z0 / (len / sp), life: len / sp, c: a2.R() < 0.5 ? '#8aff6a' : '#3ab82a', s: 3, g: 0, fade: 1, grow: 1 }); }
      tick -= dt; if (tick > 0) return; tick = 0.15;
      const fk = G.breathFocus ? G.breathFocus(me, me.tier || 1) : 1; // the foe it is after takes the heart of the flame (DRAGON-BREATH, balance.js)
      for (const v of a2.enemies(me)) { const a = Math.atan2(v.y - oy, v.x - ox), d = Math.hypot(v.x - ox, v.y - oy);
        if (d < len + bk + v.rad && Math.abs(((a - ang + 9.42) % 6.283) - 3.14) < wide + Math.atan2(v.rad, Math.max(4, d))) { const nk = [0.64, 1, 1.5][Math.min(3, Math.max(1, me.tier || 1)) - 1]; dmg(a2, me, v, me.atk * 0.22 * (me.ap || 1) * nk * (v === tg ? fk : 1), { type: 'poison', pierce: true }); st(a2, v, 'poison', 3, me.atk * 0.15 * (me.ap || 1) * nk, me); } } // (nk: provisional per-tier factor for the strafing breath, DRAGON-FLIGHT; see BALANCE_NOTES.md)
    });
  };

  // the Necromancer (uncommon): a skeleton or two from the earth; with no room for more, a heavier bolt instead
  AB.u_raise_minor = (api, u, t, tier) => {
    u._minions = (u._minions || []).filter((m) => m && m.alive);
    const n = Math.min(tier >= 3 ? 3 : tier >= 2 ? 2 : 1, Math.max(0, 4 - u._minions.length));
    let made = 0;
    for (let i = 0; i < n; i++) {
      const x = u.x + u.face * (13 + (i % 2) * 8), y = u.y + (i - (n - 1) / 2) * 13;
      const m = fn(api, 'summon') ? api.summon(u, 'skeleton_minion', tier >= 3 ? 2 : 1, x, y, {}) : null;
      api.castTo(u, x, y, NECRO, { flash: i ? 0 : 1, r: 7, wait: i * 0.04 }); api.FX.ring(x, y, 11, NECRO); api.FX.dust(x, y, 5); parts(api, 7, x, y, NECRO, 0, 0, 18);
      if (m) { made++; u._minions.push(m); }
    }
    act(u, made ? 'ud_nraise' : 'ud_njab', made ? 1.25 : 0.5, { hit: made ? 0.12 : 0.06 });
    if (made) { api.text(u.x, head(u) - 10, 'RISE!', '#8aff6a', 1); api.S.play('thud'); }
    else if (t && t.alive) api.shoot(u, t, { kind: 'bolt', color: NECRO, size: 4, dmg: u.atk * 2.4 * (u.ap || 1), speed: 210, type: 'poison' });
  };
  // the Pallbearer: a bolt out of the crack in his mask at range; close up his sword whirled all round, its wrappings flying (G.Pall: js/eight/pallbearer.js), which heals him
  // (how far his whirl and his burst of light reach, by tier. v0.9.171, user, 27 Dec: "Ensure pallbearer is balanced": even in duels, but weak in an army at tiers 1 and 2; 26 / 31 / 31 and 24 / 30 / 30 before; the burst x2.8 his attack, 2.2 before, mana 52, 60 before)
  const PALL = (G.PALL = { whirl: [34, 38, 34], burst: [32, 38, 32] });
  AB.u_dk_doom = (api, u, t, tier) => {
    const tg = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tg) return;
    const close = u.meleeMode || api.gap(u, tg) < 32 + (tg.rad || 0) + (u.rad || 0);
    if (close) {
      const r = PALL.whirl[tier - 1]; u.spinFor = 0.3; u.spinRate = 20; u.spinTrail = 1; u.swingKind = 'melee'; u.swing = 0.25; act(u, 'ud_btoll', 0.9, { hit: 0 }); let tot = 0;
      for (const v of near(api, u, api.enemies(u), r)) { if (api.flying(v) && (v.alt || 0) > 12) continue;
        tot += dmg(api, u, v, u.atk * (tier >= 2 ? 2.4 : 2) * (u.ap || 1), { knock: 40 }); if (tier >= 2) st(api, v, 'frost', 2, 1, u); }
      if (tot > 0) api.heal(u, tot * 0.4);
      api.FX.ring(u.x, u.y, r, '#6aea94'); parts(api, 14, u.x, u.y - 6, '#d8f8d0', 0, 0, r * 2); if (G.Pall) G.Pall.toll(api.B, u, r); api.text(u.x, head(u) - 10, 'UNWOUND', '#a8ffb8', 1); api.S.play('swish');
    } else {
      api.shoot(u, tg, { kind: 'bolt', color: NECRO, size: 5, dmg: u.atk * 2.8 * (u.ap || 1), speed: 190, aoe: PALL.burst[tier - 1], type: 'poison', knock: 30 });
      u.swingKind = 'shot'; u.swing = 0.25; api.text(u.x, head(u) - 10, 'GRAVE LIGHT', '#8aff6a', 1); api.S.play('zap');
    }
  };
  // the Lich: three great spells, cast in turn
  const ICEC = '#8ae8ff';
  const lichRay = (api, u, tg, tier) => {
    const B = api.B; if (!tg || !B) return;
    // one focused beam at one enemy: heavy damage, no splash (the Blizzard is the Lich's area spell). It strikes the
    // first enemy standing in the line to its target (a body in the way takes it instead), and stops there.
    const x0 = u.x + u.face * 8, y0 = u.y, z0 = (u.alt || 0) + (u.z || 0) + u.spr.h * 0.62, len = 260, w = 6 + tier;
    const a0 = Math.atan2(tg.y - y0, tg.x - x0); let vic = null, best = 1e9;
    for (const v of api.enemies(u)) { const dx = v.x - x0, dy = v.y - y0, along = dx * Math.cos(a0) + dy * Math.sin(a0), off = Math.abs(-dx * Math.sin(a0) + dy * Math.cos(a0));
      if (along > 0 && along < len && off < w * 0.5 + (v.rad || 0) && along < best) { best = along; vic = v; } }
    if (!vic) vic = tg;
    dmg(api, u, vic, u.atk * (tier >= 3 ? 3.8 : tier >= 2 ? 3.2 : 2.6) * (u.ap || 1), { pierce: true, type: 'frost', knock: 30, dust: ICEC }); st(api, vic, 'frost', tier >= 3 ? 3.5 : 2, 1, u);
    act(u, 'ud_lray', 0.95, { hit: 0.06 }); const ex = vic.x, ey = vic.y - (vic.alt || 0) - (vic.z || 0) - (vic.spr ? vic.spr.h * 0.45 : 8);
    api.castFlash(u, ICEC, 11); const t0 = B.time; (B.airFx || (B.airFx = [])).push({ draw(c, bt) { const e = bt - t0; if (e < 0) return true; if (e > 0.55) return false; const a = 1 - e / 0.55, cp = api.castPt(u), x0 = cp.x, y0 = cp.y, z0 = cp.z; c.save();
      { const x1 = ex, y1 = ey; // from the crystal of the Lich's staff to the victim's chest
        c.globalAlpha = a * 0.3; c.strokeStyle = ICEC; c.lineWidth = w * 1.4; c.beginPath(); c.moveTo(x0, y0 - z0); c.lineTo(x1, y1); c.stroke();
        c.globalAlpha = a * 0.75; c.lineWidth = Math.max(2, w * 0.45); c.beginPath(); c.moveTo(x0, y0 - z0); c.lineTo(x1, y1); c.stroke();
        c.globalAlpha = a; c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y0 - z0); c.lineTo(x1, y1); c.stroke();
        for (let k = 0; k < 10; k++) { const q = ((k * 0.137 + e * 2.2) % 1), px = x0 + (x1 - x0) * q, py = y0 - z0 + (y1 - y0 + z0) * q; c.fillStyle = k % 2 ? '#ffffff' : ICEC; c.fillRect(Math.round(px + Math.sin(k * 3 + bt * 20) * 3), Math.round(py + Math.cos(k * 2 + bt * 18) * 3), 1, 1); }
        c.globalAlpha = a; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex, ey, 3 + (1 - a) * 5, 0, 7); c.fill(); } // the burst where it lands
      c.restore(); return true; } });
    api.text(u.x, head(u) - 12, 'DEATH RAY', ICEC, 1.1); api.S.play('zap'); B.shake = Math.max(B.shake || 0, 3);
  };
  const lichBlizzard = (api, u, tg, tier) => {
    const B = api.B, es = api.enemies(u); if (!B || !es.length) return;
    let best = tg && tg.alive ? tg : es[0], bn = -1; // centred on the thickest crowd within its reach
    for (const v of es) { if (api.dist(u, v) > u.range + 70) continue; const n = es.filter((q) => Math.hypot(q.x - v.x, q.y - v.y) < 42).length; if (n > bn) { bn = n; best = v; } }
    const X = best.x, Y = best.y; api.castTo(u, X, Y - 52, ICEC, { r: 11, w: 4 }); const r = tier >= 3 ? 54 : tier >= 2 ? 48 : 42, dur = tier >= 2 ? 3.6 : 3; let tick = 0;
    api.channel(u, dur, (a2, me, dt) => { me.swing = Math.max(me.swing || 0, 0.15); me.swingKind = 'shot'; tick -= dt; if (tick > 0) return; tick = 0.3;
      for (const v of a2.enemies(me)) if (Math.hypot(v.x - X, v.y - Y) < r + (v.rad || 0)) { dmg(a2, me, v, me.atk * 0.32 * (me.ap || 1), { type: 'frost', pierce: true, noStatus: true }); st(a2, v, 'frost', 1.6, 1, me); } });
    act(u, 'ud_lbliz', dur, { loop: [0.5, 0.84, 1.3], hit: 0.2, out: 0.45 });
    const t0 = B.time; (B.airFx || (B.airFx = [])).push({ draw(c, bt) { const e = bt - t0; if (e < 0) return true; if (e > dur + 0.4) return false;
      const a = Math.min(1, e * 3) * Math.min(1, (dur + 0.4 - e) * 2.5); c.save();
      c.globalAlpha = 0.16 * a; c.fillStyle = '#d4f2ff'; c.beginPath(); c.ellipse(X, Y, r, r * 0.55, 0, 0, 7); c.fill();
      c.globalAlpha = 0.45 * a; c.strokeStyle = '#eafaff'; c.lineWidth = 1; for (let k = 0; k < 3; k++) { const sp = bt * (2.2 + k * 0.7) + k; c.beginPath(); c.ellipse(X, Y - 8 - k * 9, r * (0.95 - k * 0.22), r * (0.42 - k * 0.1), 0, sp, sp + 2.4); c.stroke(); }
      for (let k = 0; k < 46; k++) { const q = (bt * (0.8 + (k % 5) * 0.14) + (k * 0.618) % 1) % 1, ox = Math.cos(k * 2.39) * r * (((k * 37) % 97) / 97), oy = Math.sin(k * 2.39) * r * 0.5 * (((k * 53) % 89) / 89);
        c.globalAlpha = 0.9 * a * (1 - q * 0.3); c.fillStyle = k % 3 ? '#ffffff' : '#a8dcff'; c.fillRect(Math.round(X + ox - q * 12), Math.round(Y + oy - 52 + q * 52), k % 7 ? 1 : 2, 1); }
      c.restore(); return true; } });
    api.text(X, Y - 34, 'BLIZZARD', ICEC, 1.1); api.S.play('whoosh');
  };
  const lichRaise = (api, u, tg, tier) => {
    u._minions = (u._minions || []).filter((m) => m && m.alive);
    const plan = [['skeleton_minotaur_minion', Math.max(1, tier - 1)], ['skeleton_minion', tier], ['skeleton_minion', tier]];
    if (tier >= 2) plan.push(['skeleton_minion', tier]);
    const room = Math.max(0, 7 - u._minions.length), list = plan.slice(0, room); let made = 0;
    list.forEach(([id, tr], i) => { const x = u.x + u.face * (16 + (i % 2) * 12), y = u.y + (i - (list.length - 1) / 2) * 15;
      const m = fn(api, 'summon') ? api.summon(u, id, tr, x, y, {}) : null;
      api.castTo(u, x, y, '#c47aff', { flash: i ? 0 : 1, r: 10, wait: i * 0.04 }); api.FX.ring(x, y, id === 'skeleton_minion' ? 12 : 18, '#c47aff'); api.FX.dust(x, y, 7); parts(api, 9, x, y, '#c47aff', 0, 0, 22); if (api.T && api.T.crater) api.T.crater(x, y, 4);
      if (m) { made++; u._minions.push(m); } });
    if (made) { act(u, 'ud_lraise', 1.5, { hit: 0.12 }); api.text(u.x, head(u) - 12, 'RISE!', '#d8a0ff', 1.2); api.S.play('thud'); }
    else lichRay(api, u, tg, tier); // the field is full of its dead already: another ray instead
  };
  AB.u_lich_spell = (api, u, t, tier) => {
    const tg = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tg) return;
    const k = (u._lichN = ((u._lichN == null ? -1 : u._lichN) + 1) % 3);
    if (k === 0) lichRay(api, u, tg, tier); else if (k === 1) lichBlizzard(api, u, tg, tier); else lichRaise(api, u, tg, tier);
  };

  // ---------- passives ----------
  // the Pallbearer (T3): whatever it slays rises as a skeleton warrior on its side (no more than 4 at a time)
  PAS.u_deathknight = { onKill(api, u, v) {
    if ((u.tier || 1) < 3 || !v || v.summoned && v.def && v.def.id === 'skeleton_minion' || !fn(api, 'summon')) return;
    u._risen = (u._risen || []).filter((m) => m && m.alive); if (u._risen.length >= 4) return;
    const m = api.summon(u, 'skeleton_minion', 2, v.x, v.y, {}); if (!m) return; v._taken = 1; // (nobody else raises it or takes its bones: js/units/bonecolossus.js)
    u._risen.push(m); api.FX.ring(v.x, v.y, 12, NECRO); parts(api, 8, v.x, v.y, NECRO, 0, 0, 16); api.text(v.x, v.y - 18, 'RISEN', '#8aff6a', 0.9);
  } };
  // the Lich: it floats, starts a little charged, and its phylactery brings it back once
  PAS.u_lich = { onStart(api, u) { u.hover = true; u.alt = Math.max(u.alt || 0, 12); u.mana = Math.max(u.mana || 0, (u.manaMax || 0) * 0.3); },
    onDeath(api, u) {
      if (u._phyl) return false; u._phyl = true;
      u.hp = u.maxhp * 0.35; u.stun = Math.max(u.stun || 0, 0.7); u.burn = 0; if (u.status) { u.status.poison = null; u.status.acid = null; }
      api.FX.ring(u.x, u.y, 34, '#c47aff'); api.FX.ring(u.x, u.y, 20, '#ffffff'); parts(api, 22, u.x, u.y - 10, '#e0a8ff', 0, 0, 40);
      api.text(u.x, head(u) - 14, 'PHYLACTERY', '#e0a8ff', 1.3); api.S.play('roar'); if (G.Rising) G.Rising.lich(api.B, u, u.stun); return true; // (seen to fall into its bones and rise from them while it is stunned: js/rising.js)
    } };
  PAS.u_ghostly = { onStart(api, u) { u.hover = true; u.alt = Math.max(u.alt || 0, 10); u.dodge = Math.max(u.dodge || 0, 0.2); if (u.def.ranged) u.drainDip = true; }, // (a ranged ghost must swoop into reach to feed: battle.js dipWant)
    onHit(api, u, t) { if (t && t.alive !== undefined) soulStream(api, u, t, u.def.id === 'spectre' ? { col: VIOLET, core: '#f4eeff' } : {}); } }; // every hit feeds: the victim's soul streams into its maw
  PAS.u_necro = { onStart(api, u) { u.mana = Math.max(u.mana || 0, u.manaMax * 0.45); } };
  PAS.u_bonedragon = { onStart(api, u) { u.hover = true; u.alt = Math.max(u.alt || 0, 14); } };
  PAS.u_plaguedeath = { onDeath(api, u) { // bursts into a poison cloud when destroyed
    for (const v of api.enemies(u)) if (api.gap(u, v) < 36 + (v.rad || 0)) st(api, v, 'poison', 3, u.atk * 0.6, u);
    api.FX.ring(u.x, u.y, 36, '#7aff5a'); api.FX.smoke(u.x, u.y - 4); return false; } };
})();
