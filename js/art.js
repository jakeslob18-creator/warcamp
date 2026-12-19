// ===== WARCAMP — procedural pixel art =====
// Every sprite is drawn with simple shapes at native pixel size, then post-processed:
// hard alpha, top-left rim light, bottom-right shade, texture noise and a dark outline.
G.SCALE = 1.35;
G.Art = (() => {
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const shade = (c, f) => { const [r, g, b] = hex(c); const k = (v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
    return '#' + [k(r), k(g), k(b)].map((v) => v.toString(16).padStart(2, '0')).join(''); };

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; }

  // drawing helpers bound to a context
  function pen(g) {
    return {
      e: (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, 7); g.fill(); },
      r: (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); },
      p: (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); },
      l: (x1, y1, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); },
      px: (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); },
    };
  }

  // Post-process: hard alpha + rim light + shade + noise + outline
  function finish(c, opts = {}) {
    const g = c.getContext('2d'), w = c.width, h = c.height;
    const im = g.getImageData(0, 0, w, h), d = im.data, R = rng(opts.seed || 7);
    const A = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { A[i] = d[i * 4 + 3] > 110 ? 1 : 0; d[i * 4 + 3] = A[i] ? 255 : 0; }
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : A[y * w + x]);
    const out = new Uint8ClampedArray(d);
    const ol = hex(opts.outline || '#140c10');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (A[y * w + x]) {
        let f = 0;
        if (!at(x - 1, y - 1) || !at(x, y - 1)) f += 0.22;
        if (!at(x + 1, y + 1) || !at(x, y + 1)) f -= 0.25;
        if (opts.noise !== 0) f += (R() - 0.5) * (opts.noise || 0.1);
        f -= (y / h) * (opts.grad || 0.12);
        for (let k = 0; k < 3; k++) { const v = d[i + k]; out[i + k] = f > 0 ? v + (255 - v) * f : v * (1 + f); }
      } else if (opts.outline !== false && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) {
        out[i] = ol[0]; out[i + 1] = ol[1]; out[i + 2] = ol[2]; out[i + 3] = 255;
      }
    }
    im.data.set(out); g.putImageData(im, 0, 0);
    return c;
  }

  // Glowing veins (dragon reference) over existing opaque pixels
  function veins(c, color, seed, n, region) {
    const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, R = rng(seed);
    const [r1, g1, b1] = hex(color), [r2, g2, b2] = hex(shade(color, 0.55));
    for (let k = 0; k < n; k++) {
      let x = region[0] + R() * region[2], y = region[1] + R() * region[3];
      for (let s = 0; s < 14; s++) {
        const i = ((y | 0) * w + (x | 0)) * 4;
        if (d[i + 3] && d[i] + d[i + 1] + d[i + 2] < 400) { const core = s % 3 === 0; d[i] = core ? r2 : r1; d[i + 1] = core ? g2 : g1; d[i + 2] = core ? b2 : b1; }
        x += R() * 2.4 - 1.2; y += R() * 2 - 0.7;
      }
    }
    g.putImageData(im, 0, 0);
  }

  // ---------- HUMANOIDS ----------
  const SPEC = {
    goblin:       { h: 12, skin: '#73b23e', cloth: '#6b4a2e', ears: 'gob', eyes: '#ffe04a', head: 1.2, build: 0.9, weapon: 'shank' },
    goblin_sling: { h: 12, skin: '#7cb846', cloth: '#7a5a34', ears: 'gob', eyes: '#ffe04a', head: 1.2, build: 0.9, weapon: 'sling' },
    goblin_sneak: { h: 12, skin: '#5f9a36', cloth: '#2b2838', ears: 'gob', eyes: '#ff5a3a', head: 1.2, build: 0.85, weapon: 'shank', hood: '#22202e' },
    farmer:       { h: 15, skin: '#e3a57c', cloth: '#5a7bb0', pants: '#6b4a2e', hat: 'straw', weapon: 'pitchfork' },
    hobbit:       { h: 11, skin: '#eab48c', cloth: '#3f7a3a', pants: '#7a5a34', hair: '#7a4a20', weapon: 'dagger', head: 1.15 },
    archer:       { h: 15, skin: '#e0a07a', cloth: '#7a5a3a', pants: '#4a3a2a', hood: '#4f6f3a', weapon: 'bow' },
    orc:          { h: 17, skin: '#5e8f3a', cloth: '#5a3a2a', pants: '#3a2a1e', tusks: 1, build: 1.25, eyes: '#ff4a2a', weapon: 'axe' },
    kobold:       { h: 11, skin: '#c4643a', cloth: '#5a4030', snout: 1, tail: 1, eyes: '#ffe04a', weapon: 'spear' },
    elf:          { h: 16, skin: '#f0caa0', cloth: '#3f8a5a', pants: '#2f5a3a', hair: '#f0e08a', ears: 'elf', build: 0.85, weapon: 'bow' },
    elf_ranger:   { h: 16, skin: '#e8c098', cloth: '#2f5f4a', pants: '#24402f', hood: '#2a4a38', ears: 'elf', build: 0.85, weapon: 'bow' },
    footman:      { h: 16, skin: '#e0a07a', cloth: '#9aa8b6', pants: '#5a6470', helmet: '#b8c4d0', shield: '#3a5aa0', build: 1.1, weapon: 'sword' },
    berserker:    { h: 19, skin: '#5a8a36', cloth: '#6b2a2a', pants: '#3a2418', tusks: 1, build: 1.45, mohawk: '#c0301a', eyes: '#ff4a2a', weapon: 'greataxe' },
    pyro:         { h: 16, skin: '#e0a07a', cloth: '#b0302a', robe: 1, hood: '#7a1a14', weapon: 'staff', orb: '#ff8a2a' },
    shadowblade:  { h: 16, skin: '#d8b890', cloth: '#2a2440', pants: '#1e1a30', hood: '#1a1628', ears: 'elf', mask: 1, build: 0.85, weapon: 'twin', eyes: '#c070ff' },
    warchief:     { h: 22, skin: '#4f7f30', cloth: '#5a5a62', pants: '#3a2418', tusks: 1, build: 1.55, horns: '#e8dcb0', eyes: '#ff4a2a', weapon: 'greataxe' },
    troll:        { h: 30, skin: '#5f7a5a', cloth: '#6b4a2e', build: 1.5, loin: '#6b5a3a', eyes: '#ffe04a', longarms: 1, hunch: 1, weapon: 'club', muscles: 1 },
    archmage:     { h: 17, skin: '#e0a07a', cloth: '#3a3ab0', robe: 1, hat: 'wizard', beard: '#e8e8e8', weapon: 'staff', orb: '#8af0ff' },
    cyclops:      { h: 46, skin: '#6b5a48', cloth: '#d08a30', build: 1.7, loin: '#d08a30', eyes: '#ffe04a', cyc: 1, tusks: 1, muscles: 1, weapon: 'fists', longarms: 1 },
  };

  function weapon(P, kind, hx, hy, ang, u, s) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const W = (len, wid, col) => P.l(hx - dx * u, hy - dy * u, hx + dx * len * u, hy + dy * len * u, wid, col);
    const tip = (len) => [hx + dx * len * u, hy + dy * len * u];
    switch (kind) {
      case 'shank': case 'dagger': W(3.5, 1, '#c8ccd4'); break;
      case 'sword': W(7, 1.4, '#dfe4ea'); P.l(hx - dy * 1.5 * u, hy + dx * 1.5 * u, hx + dy * 1.5 * u, hy - dx * 1.5 * u, 1, '#a07a30'); break;
      case 'pitchfork': { W(10, 1, '#8a6238'); const [tx, ty] = tip(10); for (const o of [-1.2, 0, 1.2]) P.l(tx - dy * o * u, ty + dx * o * u, tx + dx * 2.5 * u - dy * o * u, ty + dy * 2.5 * u + dx * o * u, 1, '#b8bcc4'); break; }
      case 'spear': { W(11, 1, '#7a5a34'); const [tx, ty] = tip(11); P.p([[tx - dy * u, ty + dx * u], [tx + dx * 3 * u, ty + dy * 3 * u], [tx + dy * u, ty - dx * u]], '#d0d4dc'); break; }
      case 'axe': { W(6, 1.3, '#6b4a2e'); const [tx, ty] = tip(5); P.e(tx - dy * 1.2 * u, ty + dx * 1.2 * u, 2 * u, 2.2 * u, '#b8bcc4'); break; }
      case 'greataxe': { W(10, 1.6, '#5a3a22'); const [tx, ty] = tip(8.5); P.e(tx - dy * 2 * u, ty + dx * 2 * u, 3 * u, 3.4 * u, '#c4c8d0'); P.e(tx + dy * 1.5 * u, ty - dx * 1.5 * u, 2 * u, 2.4 * u, '#a8acb4'); break; }
      case 'club': { W(9, 2.6 * u, '#6b4a2e'); const [tx, ty] = tip(9); P.e(tx, ty, 2.4 * u, 2.4 * u, '#7a5636'); break; }
      case 'bow': P.l(hx + dx * 2 * u - 4 * u * dy, hy - 4 * u, hx + dx * 2 * u, hy + 4 * u, 1, '#8a6238'); P.e(hx + dx * 3 * u, hy, 1.2 * u, 4.5 * u, 'rgba(0,0,0,0)');
        { const g = s.g; g.strokeStyle = '#8a6238'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(hx + u, hy, 2.4 * u, 5 * u, 0, -1.4, 1.4); g.stroke(); P.l(hx + u, hy - 5 * u, hx + u, hy + 5 * u, 0.6, '#e8e0c8'); } break;
      case 'sling': P.l(hx, hy, hx + dx * 3 * u, hy + dy * 3 * u + 2 * u, 0.8, '#a08050'); P.e(hx + dx * 3 * u, hy + dy * 3 * u + 2 * u, 0.8 * u, 0.8 * u, '#888'); break;
      case 'staff': { P.l(hx, hy + 6 * u, hx + dx * u, hy - 8 * u, 1.2, '#6b4a2e'); P.e(hx + dx * u, hy - 9 * u, 1.6 * u, 1.6 * u, s.orb); break; }
      case 'twin': W(4.5, 1, '#d8c8ff'); P.l(hx - 2 * u, hy, hx - 2 * u + 3 * u, hy - 3 * u, 1, '#d8c8ff'); break;
      case 'fists': break;
    }
  }

  function humanoid(s, pose) {
    const h = Math.round(s.h * G.SCALE), u = h / 16, b = s.build || 1;
    const W = Math.ceil(h * 2.4), H = Math.ceil(h * 1.9);
    const [c, g] = canvas(W, H), P = pen(g);
    const cx = W / 2, fy = Math.round(h * 1.75);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.6 * u;
    const legL = (s.hunch ? 5.5 : 5) * u, hipY = fy - legL - bob;
    const tH = 5.5 * u * (s.cyc ? 1.15 : 1), tW = 5 * u * b, tTop = hipY - tH + (s.hunch ? u : 0);
    const hr = 2.4 * u * (s.head || 1) * (s.cyc ? 0.75 : 1);
    const hx = cx + (s.hunch ? 2.2 * u : 0.4 * u), hy = tTop - hr * 0.8;
    const skinD = shade(s.skin, -0.3), clothD = shade(s.cloth, -0.3);
    const leg = (o, col) => { P.r(cx + o - 0.9 * u * b, hipY, 1.9 * u * b, legL, col); P.r(cx + o - 0.9 * u * b, fy - 1.2 * u, 2.6 * u * b, 1.2 * u, '#3a2a1e'); };
    // tail (kobold)
    if (s.tail) P.l(cx - 2 * u, hipY, cx - 6 * u, fy - u, 2 * u, skinD);
    // back arm
    const shY = tTop + 1.2 * u, armL = (s.longarms ? 7.5 : 5) * u;
    const back = -sw * 0.6;
    P.l(cx - tW * 0.45, shY, cx - tW * 0.45 + Math.sin(back) * armL, shY + Math.cos(back) * armL, 2 * u * b, skinD);
    // legs
    const legCol = s.pants || (s.robe ? clothD : skinD);
    leg(-sw * 1.6 * u - u * 0.6, shade(legCol, -0.15)); leg(sw * 1.6 * u + u * 0.6, legCol);
    // torso
    if (s.robe) P.p([[cx - tW * 0.55, tTop], [cx + tW * 0.55, tTop], [cx + tW * 0.8, fy - u], [cx - tW * 0.8, fy - u]], s.cloth);
    else P.e(cx, tTop + tH * 0.5, tW * 0.6, tH * 0.55, s.muscles ? s.skin : s.cloth);
    if (s.muscles) { // pecs + abs like the reference brute
      P.e(cx - tW * 0.2, tTop + tH * 0.3, tW * 0.25, tH * 0.16, shade(s.skin, 0.1));
      P.e(cx + tW * 0.22, tTop + tH * 0.3, tW * 0.25, tH * 0.16, shade(s.skin, 0.1));
      for (let k = 0; k < 3; k++) P.r(cx - u * 0.6, tTop + tH * (0.5 + k * 0.14), u * 1.2 + 1, 1, skinD);
    }
    if (s.loin) { P.p([[cx - tW * 0.6, hipY - u], [cx + tW * 0.6, hipY - u], [cx + tW * 0.5, hipY + 3 * u], [cx, hipY + 2 * u], [cx - tW * 0.5, hipY + 3.4 * u]], s.loin); }
    else if (!s.robe) P.r(cx - tW * 0.55, hipY - u, tW * 1.1, 1.3 * u, '#3a2618');
    // head
    if (s.hood) P.e(hx, hy, hr * 1.25, hr * 1.2, s.hood);
    P.e(hx, hy, hr, hr * (s.cyc ? 1.05 : 1), s.skin);
    if (s.ears === 'gob') { P.p([[hx - hr * 0.6, hy - hr * 0.3], [hx - hr * 2.1, hy - hr * 0.9], [hx - hr * 0.6, hy + hr * 0.3]], s.skin); }
    if (s.ears === 'elf') { P.p([[hx - hr * 0.7, hy - hr * 0.1], [hx - hr * 1.7, hy - hr * 0.9], [hx - hr * 0.7, hy + hr * 0.3]], s.skin); }
    if (s.snout) P.e(hx + hr * 0.9, hy + hr * 0.25, hr * 0.7, hr * 0.45, s.skin);
    if (s.hair) P.e(hx - hr * 0.2, hy - hr * 0.55, hr * 0.95, hr * 0.55, s.hair);
    if (s.mohawk) P.r(hx - hr * 0.5, hy - hr * 1.6, hr * 0.9, hr * 0.9, s.mohawk);
    if (s.helmet) { P.e(hx, hy - hr * 0.35, hr * 1.1, hr * 0.8, s.helmet); P.r(hx + hr * 0.2, hy - hr * 0.1, hr * 0.8, 1, '#3a4450'); }
    if (s.horns) { P.l(hx - hr * 0.5, hy - hr * 0.6, hx - hr * 1.6, hy - hr * 1.7, 1.4 * u, s.horns); P.l(hx + hr * 0.5, hy - hr * 0.6, hx + hr * 1.3, hy - hr * 1.8, 1.4 * u, s.horns); }
    if (s.hat === 'straw') { P.e(hx, hy - hr * 0.6, hr * 1.9, hr * 0.45, '#e8c860'); P.e(hx, hy - hr * 0.95, hr * 0.95, hr * 0.6, '#d8b850'); }
    if (s.hat === 'wizard') { P.e(hx, hy - hr * 0.6, hr * 1.7, hr * 0.4, s.cloth); P.p([[hx - hr, hy - hr * 0.7], [hx + hr, hy - hr * 0.7], [hx - hr * 0.6, hy - hr * 3.4]], s.cloth); }
    if (s.beard) P.p([[hx - hr * 0.4, hy + hr * 0.1], [hx + hr * 1.1, hy + hr * 0.1], [hx + hr * 0.3, hy + hr * 2.4]], s.beard);
    if (s.mask) P.r(hx - hr * 0.2, hy + hr * 0.15, hr * 1.2, hr * 0.5, '#14101e');
    // eyes
    const eye = s.eyes || '#1a1414';
    if (s.cyc) { P.e(hx + hr * 0.35, hy - hr * 0.1, hr * 0.38, hr * 0.32, '#f4f0d0'); P.px(hx + hr * 0.5, hy - hr * 0.1, '#140c08'); P.r(hx - hr * 0.2, hy - hr * 0.55, hr, 1, skinD); }
    else { P.px(hx + hr * 0.45, hy - hr * 0.05, eye); if (hr > 3) P.px(hx + hr * 0.05, hy - hr * 0.05, eye); }
    if (s.tusks) { P.px(hx + hr * 0.4, hy + hr * 0.55, '#f0ead0'); P.px(hx + hr * 0.8, hy + hr * 0.5, '#f0ead0'); if (hr > 4) P.r(hx + hr * 0.1, hy + hr * 0.45, hr * 0.8, 1, '#f0ead0'); }
    // front arm + weapon
    const a = s.weapon === 'fists' ? (pose.atk === 1 ? -2.6 : pose.atk === 2 ? -1.05 : 0.15 + sw * 0.2)
      : pose.atk === 1 ? -2.4 : pose.atk === 2 ? 0.5 : (s.weapon === 'bow' && pose.shoot ? -0.05 : -0.9 + sw * 0.25);
    const fsx = cx + tW * 0.35, ex = fsx + Math.cos(a + 1.2) * armL * 0.95, ey = shY + Math.sin(a + 1.2) * armL * 0.95;
    const handX = s.weapon === 'bow' ? fsx + armL * 0.9 : ex, handY = s.weapon === 'bow' ? shY + u : ey;
    if (s.shield) P.e(cx + tW * 0.55, tTop + tH * 0.55, 1.6 * u, 3 * u, s.shield);
    P.l(fsx, shY, handX, handY, 2 * u * b, s.robe ? s.cloth : s.skin);
    if (s.weapon === 'fists') P.e(handX, handY, 1.7 * u, 1.7 * u, s.skin);
    if (!pose.unarmed) weapon(P, s.weapon, handX, handY, a, u, { orb: s.orb, g });
    return { c: finish(c, { seed: h * 13 + (pose.walk || 0) }), ax: cx, ay: fy, h };
  }

  // ---------- QUADRUPEDS ----------
  function wolf(pose) {
    const K = G.SCALE, [c, g] = canvas(Math.ceil(30 * K), Math.ceil(20 * K)), P = pen(g); g.scale(K, K); const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2);
    const fur = '#7a7068', d = '#56504a';
    P.l(6, 9, 1, 5 + sw, 2.4, fur); // tail
    for (const [x, o, col] of [[9, -sw, d], [19, sw, d], [10, sw, fur], [20, -sw, fur]]) P.l(x, 11, x + o * 2, 17, 2, col);
    P.e(14, 10, 8, 4, fur); P.e(14, 12, 6, 2, '#a09890');
    const jaw = pose.atk ? 2 : 0;
    P.e(23, 7, 4, 3.4, fur); P.p([[25, 6], [30, 7 - jaw * 0.3], [25, 9]], fur); P.p([[25, 9], [29, 10 + jaw], [25, 10]], d);
    P.p([[21, 5], [22, 1], [24, 5]], d); P.px(25, 6, '#ffd040');
    g.setTransform(1, 0, 0, 1, 0, 0);
    return { c: finish(c, { seed: 3 }), ax: 15 * K, ay: 18 * K, h: 12 * K };
  }

  // Dragon family (drake / elder / wyrm). k = scale, pal = colours
  function dragon(pose, k, pal) {
    const W = Math.ceil(132 * k), H = Math.ceil(96 * k);
    const [c, g] = canvas(W, H), P = pen(g); g.scale(k, k);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), wing = pose.wing || 0, open = pose.atk ? 1 : 0;
    const body = pal.body, dk = shade(body, -0.35), belly = pal.belly, bone = pal.bone, mem = pal.mem;
    // far wing
    const wingPts = (o) => wing === 1 ? [[64 + o, 42], [38 + o, 2], [58 + o, 6], [80 + o, 0], [92 + o, 14], [74 + o, 44]]
      : wing === 2 ? [[64 + o, 42], [30 + o, 58], [50 + o, 66], [70 + o, 72], [84 + o, 60], [76 + o, 44]]
      : [[58 + o, 44], [44 + o, 16], [60 + o, 20], [76 + o, 14], [80 + o, 44]];
    P.p(wingPts(-6), shade(mem, -0.3));
    // tail
    for (let i = 0; i < 14; i++) { const t = i / 13; P.e(40 - t * 36, 62 + Math.sin(t * 3 + 1) * 10 + t * 6, 9 - t * 7.5, 8 - t * 6.5, i % 2 ? body : dk); }
    // far legs
    P.l(46, 62, 44 - sw * 4, 84, 7, dk); P.l(82, 62, 84 + sw * 4, 84, 6, dk);
    // body
    P.e(64, 56, 28, 17, body); P.e(66, 64, 22, 8, belly);
    for (let i = 0; i < 6; i++) P.r(52 + i * 5, 62, 1, 7, shade(belly, -0.25));
    // neck
    for (let i = 0; i < 7; i++) { const t = i / 6; P.e(86 + t * 14, 48 - t * 22, 9 - t * 2.5, 8 - t * 2, body); }
    // head
    const hx = 110, hy = 24;
    P.e(hx, hy, 11, 7, body); P.p([[hx + 4, hy - 4], [hx + 20, hy - 1], [hx + 19, hy + 3], [hx + 4, hy + 4]], body);
    P.p([[hx + 2, hy + 3], [hx + 18, hy + 4 + open * 8], [hx + 2, hy + 8 + open * 3]], dk);
    if (open) { P.p([[hx + 4, hy + 4], [hx + 17, hy + 4], [hx + 15, hy + 9]], '#7a1a1a'); for (let i = 0; i < 4; i++) P.r(hx + 6 + i * 3, hy + 4, 1, 2, '#f0ead0'); }
    else for (let i = 0; i < 4; i++) P.r(hx + 6 + i * 3, hy + 4, 1, 2, '#f0ead0');
    P.l(hx - 4, hy - 4, hx - 18, hy - 14, 3, bone); P.l(hx, hy - 5, hx - 10, hy - 16, 2.4, bone);
    P.e(hx + 5, hy - 2, 1.4, 1.1, pal.eye);
    // near legs + claws
    P.l(50, 62, 48 + sw * 4, 86, 8, body); P.l(80, 62, 82 - sw * 4, 86, 7, body);
    for (const x of [48 + sw * 4, 82 - sw * 4]) for (let i = 0; i < 3; i++) P.l(x, 86, x + 2 + i * 2, 89, 1.2, bone);
    // near wing (membrane + bones)
    const wp = wingPts(4); P.p(wp, mem);
    for (let i = 1; i < wp.length - 1; i++) P.l(wp[0][0], wp[0][1], wp[i][0], wp[i][1], 1.6, bone);
    // spines
    for (let i = 0; i < 6; i++) P.p([[46 + i * 8, 41 - (i > 3 ? (i - 3) * 2 : 0)], [49 + i * 8, 35 - i], [52 + i * 8, 41]], bone);
    g.setTransform(1, 0, 0, 1, 0, 0);
    finish(c, { seed: 99, noise: 0.14, grad: 0.15 });
    if (pal.vein) veins(c, pal.vein, 11 + (pose.walk || 0), Math.round(30 * k), [20 * k, 18 * k, 100 * k, 70 * k]);
    return { c, ax: 64 * k, ay: 88 * k, h: 80 * k };
  }
  const DRAGONS = {
    drake:  [0.42, { body: '#4a7a3a', belly: '#c8b870', bone: '#d8c890', mem: '#6a4a3a', eye: '#ffcc30' }],
    dragon: [1.0,  { body: '#3e3d4c', belly: '#5a5868', bone: '#b8a868', mem: '#4a4658', eye: '#ff3030', vein: '#4a62ff' }],
    wyrm:   [1.22, { body: '#4a4440', belly: '#6a5e54', bone: '#e8dcc0', mem: '#5a2a1a', eye: '#ffa020', vein: '#ff7a1a' }],
  };

  // ---------- SPRITE SETS ----------
  const cache = {};
  function sprite(key) {
    if (cache[key]) return cache[key];
    const set = {};
    const gen = (pose) => key === 'wolf' ? wolf(pose) : DRAGONS[key] ? dragon(pose, DRAGONS[key][0] * G.SCALE, DRAGONS[key][1]) : humanoid(SPEC[key], pose);
    set.walk = [0, 1, 2, 3].map((w) => gen({ walk: w }));
    set.atk = [gen({ atk: 1 }), gen({ atk: 2 })];
    set.unarmed = [0, 1, 2, 3].map((w) => gen({ walk: w, unarmed: true }));
    if (DRAGONS[key]) set.fly = [gen({ wing: 1, walk: 0 }), gen({ wing: 2, walk: 0 }), gen({ wing: 1, atk: 1 })];
    if (SPEC[key] && SPEC[key].weapon === 'bow') set.shoot = gen({ shoot: true });
    set.h = set.walk[0].h;
    return (cache[key] = set);
  }

  // ---------- SCENERY ----------
  function tree(type, seed, burnt) {
    const R = rng(seed);
    if (type === 'pine' || type === 'icicle') {
      const [c, g] = canvas(30, 46), P = pen(g);
      if (type === 'icicle') { P.p([[15, 2], [21, 44], [9, 44]], '#bfe6f8'); P.p([[8, 18], [11, 44], [4, 44]], '#9fd0ea'); P.p([[23, 14], [26, 44], [19, 44]], '#a8d8f0'); return finish(c, { seed }); }
      P.r(13, 34, 4, 10, burnt ? '#1a1410' : '#5a3a22');
      if (!burnt) for (let i = 0; i < 4; i++) { const y = 6 + i * 8, w = 6 + i * 3; P.p([[15, y - 6], [15 + w, y + 8], [15 - w, y + 8]], i % 2 ? '#2f5a46' : '#3a6a52'); P.e(15, y + 6, w * 0.8, 2, '#f0f6fa'); }
      else { P.l(15, 36, 15, 6, 2, '#1a1410'); P.l(15, 20, 8, 14, 1, '#1a1410'); P.l(15, 16, 22, 10, 1, '#1a1410'); }
      return finish(c, { seed });
    }
    if (type === 'shroom') { const [c, g] = canvas(34, 40), P = pen(g); P.r(14, 16, 6, 24, burnt ? '#2a2220' : '#c8c0b0'); if (!burnt) { P.e(17, 14, 16, 9, '#5a8ac8'); for (let i = 0; i < 5; i++) P.e(8 + R() * 18, 10 + R() * 6, 1.5, 1.2, '#b0e8ff'); } return finish(c, { seed }); }
    const [c, g] = canvas(44, 52), P = pen(g);
    if (type === 'dead' || burnt) {
      const col = burnt ? '#1c1612' : '#4a3a30';
      P.r(19, 22, 6, 30, col); P.l(22, 30, 8, 14, 2, col); P.l(22, 26, 36, 10, 2, col); P.l(12, 18, 6, 8, 1, col); P.l(32, 14, 38, 6, 1, col);
      if (burnt) for (let i = 0; i < 6; i++) P.px(16 + R() * 12, 26 + R() * 24, '#ff7a2a');
      return finish(c, { seed });
    }
    P.r(18, 30, 8, 22, '#6a4628'); P.l(22, 50, 14, 52, 3, '#5a3a22'); P.l(22, 50, 30, 52, 3, '#5a3a22');
    const greens = ['#2e6b2a', '#3a7d32', '#4a9038'];
    for (let i = 0; i < 9; i++) P.e(10 + R() * 24, 10 + R() * 18, 8 + R() * 5, 7 + R() * 4, greens[i % 3]);
    for (let i = 0; i < 5; i++) P.e(12 + R() * 20, 6 + R() * 10, 4, 3, '#5ea844');
    return finish(c, { seed, noise: 0.18 });
  }
  function decor(type, seed) {
    const R = rng(seed);
    if (type === 'mushroom') { const [c, g] = canvas(9, 9), P = pen(g); P.r(3.5, 4, 2, 4, '#efe6d2'); P.e(4.5, 4, 4, 2.6, '#d8342a'); P.px(3, 3, '#fff'); P.px(6, 4, '#fff'); return finish(c, { seed, noise: 0 }); }
    if (type === 'crystal' || type === 'icerock') { const [c, g] = canvas(10, 12), P = pen(g); const col = type === 'crystal' ? '#8a6ad8' : '#cfe8f4'; P.p([[5, 0], [8, 11], [2, 11]], col); P.p([[2, 5], [3, 11], [0, 11]], shade(col, -0.2)); return finish(c, { seed }); }
    if (type === 'ember') { const [c, g] = canvas(10, 7), P = pen(g); P.e(5, 4, 4.5, 2.8, '#3a2e28'); P.px(4, 3, '#ff7a2a'); P.px(6, 4, '#ffb040'); return finish(c, { seed }); }
    if (type === 'bones') { const [c, g] = canvas(10, 7), P = pen(g); P.l(1, 5, 9, 2, 1.4, '#e8dcc0'); P.e(3, 3, 2, 1.8, '#e8dcc0'); return finish(c, { seed }); }
    const [c, g] = canvas(12, 8), P = pen(g); P.e(6, 5, 5.5, 3, '#7a7a80'); P.e(5, 4, 3, 1.5, '#9a9aa0'); return finish(c, { seed });
  }

  // ---------- ICONS ----------
  function icon(kind, col) {
    const [c, g] = canvas(16, 16), P = pen(g);
    switch (kind) {
      case 'coin': P.e(8, 8, 6, 6, '#f0c030'); P.e(8, 8, 3.5, 3.5, '#d89a18'); P.r(7, 5, 2, 6, '#fff0a0'); break;
      case 'gem': P.p([[8, 2], [14, 7], [8, 14], [2, 7]], col); P.p([[8, 2], [11, 7], [8, 9], [5, 7]], shade(col, 0.4)); break;
      case 'scroll': P.r(3, 4, 10, 8, '#e8d8a8'); P.e(3, 8, 1.6, 4.2, '#c8b080'); P.e(13, 8, 1.6, 4.2, '#c8b080'); P.r(5, 6, 6, 1, '#7a5a34'); P.r(5, 9, 5, 1, '#7a5a34'); break;
      case 'chest': P.r(2, 6, 12, 8, '#8a5a2a'); P.e(8, 6, 6, 3, '#9a6a34'); P.r(2, 8, 12, 1, '#e0b040'); P.r(7, 8, 2, 3, '#e0b040'); break;
      case 'clover': for (const [x, y] of [[6, 5], [10, 5], [6, 9], [10, 9]]) P.e(x, y, 2.6, 2.6, '#4cc05a'); P.l(8, 9, 10, 15, 1, '#2e8a3a'); break;
      case 'banner': P.r(3, 1, 1, 14, '#6b4a2e'); P.p([[4, 2], [14, 2], [12, 6], [14, 10], [4, 10]], '#3d6bff'); P.e(9, 6, 2, 2, '#ffc531'); break;
      case 'stone': P.e(8, 9, 6, 3.4, '#8a8a92'); P.l(3, 6, 13, 6, 1, '#cfd4dc'); break;
      case 'belt': P.r(1, 7, 14, 3, '#6b4a2e'); for (const x of [3, 7, 11]) P.r(x, 4, 2, 4, ['#ff4a4a', '#4a8aff', '#4cc05a'][x % 3]); break;
      case 'skull': P.e(8, 7, 5, 4.6, '#e8e0cc'); P.r(5, 10, 6, 3, '#e8e0cc'); P.r(5, 6, 2, 2, '#1a1414'); P.r(9, 6, 2, 2, '#1a1414'); break;
      case 'pack': P.r(3, 2, 10, 12, '#b04dff'); P.r(4, 3, 8, 3, '#e8d0ff'); break;
      case 'sword': P.l(3, 13, 12, 3, 2, '#dfe4ea'); P.l(4, 9, 7, 12, 1.4, '#a07a30'); break;
      case 'shield': P.p([[3, 3], [13, 3], [13, 8], [8, 14], [3, 8]], '#5a7ab0'); P.r(7, 4, 2, 8, '#c8d0dc'); break;
      case 'heart': P.e(5.5, 6, 3, 3, '#e8384a'); P.e(10.5, 6, 3, 3, '#e8384a'); P.p([[2.6, 7], [13.4, 7], [8, 14]], '#e8384a'); break;
      case 'flame': P.e(8, 10, 4, 4, '#ff6a1a'); P.p([[4, 10], [8, 1], [12, 10]], '#ff8a2a'); P.e(8, 11, 2, 2.4, '#ffe060'); break;
      case 'bolt': P.p([[9, 1], [4, 9], [8, 9], [6, 15], [12, 6], [8, 6]], '#ffe060'); break;
      case 'drum': P.e(8, 5, 6, 2.4, '#e8d8b0'); P.r(2, 5, 12, 7, '#a0402a'); P.e(8, 12, 6, 2.4, '#802a1a'); break;
      case 'meteor': P.l(14, 2, 6, 10, 3, '#ff8a2a'); P.e(5, 11, 4, 4, '#6a5040'); P.e(4, 10, 1.6, 1.6, '#ff6a1a'); break;
      case 'map': P.r(2, 3, 12, 10, '#d8c090'); P.l(4, 11, 7, 6, 1, '#a03020'); P.l(7, 6, 12, 8, 1, '#a03020'); break;
      case 'tent': P.p([[8, 2], [15, 14], [1, 14]], '#c0503a'); P.p([[8, 6], [10, 14], [6, 14]], '#2a1a14'); break;
      case 'castle': P.r(2, 6, 12, 9, '#8a8a92'); for (const x of [2, 6, 10]) P.r(x, 3, 3, 3, '#8a8a92'); P.r(7, 10, 3, 5, '#2a2020'); P.p([[12, 0], [15, 2], [12, 3]], '#e8384a'); break;
      case 'paw': P.e(8, 10, 3.4, 3, '#c09060'); for (const [x, y] of [[4, 6], [7, 4], [10, 4], [13, 6]]) P.e(x, y, 1.4, 1.6, '#c09060'); break;
      case 'question': P.e(8, 8, 6.5, 6.5, '#3d8bff'); P.l(6, 6, 9, 4, 1.6, '#fff'); P.l(9.5, 5, 8, 9, 1.6, '#fff'); P.px(8, 12, '#fff'); break;
      case 'crown': P.p([[2, 12], [2, 5], [5, 8], [8, 3], [11, 8], [14, 5], [14, 12]], '#ffc531'); P.e(8, 9, 1.4, 1.4, '#ff3d5e'); break;
      case 'shop': P.r(2, 7, 12, 8, '#a06a3a'); P.p([[1, 7], [15, 7], [13, 3], [3, 3]], '#e8384a'); P.r(6, 10, 4, 5, '#2a1a14'); break;
    }
    return finish(c, { seed: 5, noise: 0.05 });
  }

  return { sprite, tree, decor, icon, shade, hex, rng, finish, canvas, pen, SPEC };
})();
