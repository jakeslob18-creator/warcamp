// ===== WARCAMP — Undead family: unit data, sprites and abilities (see CONTRACT.md) =====
// Zombies (infect), Plague Bearer, Skeleton Warriors, Skeleton Archers, Skeleton Minotaur, Draugr, Wraith, Spectre,
// King of the Undead (id 'necromancer': summons skeletons → skeleton minotaurs → a skeleton dragon), the uncommon Necromancer
// (id 'necromancer_adept'), the Death Knight (epic hybrid), the Lich (mythic) + hidden summon units.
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
  function weapon(P, g, kind, hx, hy, a, u, tier, glows, rune = NECRO) {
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
      P.l(hx + u * 0.6, hy - len * u, hx + u * 0.6, hy + len * u, tier >= 3 ? 1 : 0.6, tier >= 3 ? '#a8ffd0' : '#d8d0b8');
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

  // ---------- skeleton (warrior / archer / minion / draugr) — pixel-precise so bones stay readable at small size ----------
  // warriors: T1 bare bones, loin-rag, notched blade, board shield · T2 rusty chain shirt, iron cap, steel sword, studded round shield
  //           T3 black plate, horned black helm with T-visor, runic blade, skull tower shield, tattered cape
  // archers:  T1 rags + short bow · T2 leather hood, recurve, quiver · T3 black cowl & mantle, bone longbow with a soul string
  // draugr:   T1 leathery corpse, leather jerkin, rusty axe, board shield · T2 rusty chain, horned helm, bearded axe · T3 frost-rimed black plate, dual runic axes
  function skeleton(pose, tier, v) {
    const t2 = tier >= 2, t3 = tier >= 3, draugr = v.kind === 'draugr', archer = v.weapon === 'bow';
    const W = 46, H = 40, f = frame(W, H), P = f.P, g = f.g, R = A.rng(17 + tier * 13 + (pose.walk || 0) + (archer ? 50 : draugr ? 90 : 0)), Rs = A.rng(17 + tier * 13 + (archer ? 50 : draugr ? 90 : 0)), glows = []; // Rs: markings fixed on the body; R: per-frame particles
    const px = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const pl = (x0, y0, x1, y1, c, w = 1) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { rect(x0, y0, w, w, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
    const thr = archer ? 0 : pose.throw || 0, cx = 20, ph = pose.walk || 0, sw = thr ? 1 : Math.round(Math.sin(ph * Math.PI / 2)), bob = thr ? 1 : ph % 2 ? 0 : 1, fy = H - 4; // thr: a throw (battle.js throwAct)
    const big = draugr ? 1 : 0, B = fy - bob; // body baseline (bobs)
    const bone = v.bone || BONE, boneS = shade(bone, -0.28), boneD = shade(bone, -0.55), skin = draugr ? '#6a6050' : bone, skinS = shade(skin, -0.28);
    const eye = v.eye || NECRO, rune = draugr ? FROST : NECRO;
    const armor = t3 ? (draugr ? '#34414f' : PLATE) : RUST, armorL = t3 ? (draugr ? '#5a7084' : PLATEL) : shade(RUST, 0.3), armorD = shade(armor, -0.35);
    const hipY = B - 8, ribTop = B - 17 - big, skY = B - 24 - big; // skull top row
    // --- T3 cape / mantle behind
    if (t3) { const cc = draugr ? '#24323e' : archer ? '#1c1a22' : '#4a1018'; P.p([[cx - 2, ribTop], [cx + 1, ribTop], [cx - 2, fy - 1], [cx - 4 + sw, fy], [cx - 7 + sw, fy - 2], [cx - 5, ribTop + 5]], cc); for (let k = 0; k < 3; k++) px(cx - 6 + k * 2 + sw, fy - 1, shade(cc, -0.4)); }
    // --- shield: gripped in the back hand (carried at the side, a little behind, so the ribcage stays visible); raised in front of the body to block
    const hasShield = v.shield && !(draugr && t3), blk = hasShield ? pose.block || 0 : 0;
    const shieldAt = (sx, sy) => { // a dark rim first, so the shield reads against the body when it's raised in front
      if (t3) rect(sx - 3, sy - 2, 7, 11, '#100a0e'); else if (t2) P.e(sx + 0.5, sy + 3.5, 4.2, 5.2, '#100a0e'); else rect(sx - 3, sy - 1, 7, 9, '#100a0e');
      if (t3) { rect(sx - 2, sy - 1, 5, 9, PLATE); rect(sx - 1, sy, 3, 7, '#3a4050'); rect(sx - 2, sy - 1, 5, 1, PLATEL); px(sx, sy + 2, BONE); px(sx - 1, sy + 2, BONE); px(sx + 1, sy + 2, BONE); px(sx, sy + 3, '#120a0e'); glows.push([sx, sy + 5, rune]); }
      else if (t2) { const sc = draugr ? '#6a3a24' : '#5a4632'; P.e(sx + 0.5, sy + 3.5, 3.2, 4.2, sc); P.e(sx + 0.5, sy + 3.5, 2.2, 3.2, shade(sc, 0.12)); px(sx, sy + 3, IRON); px(sx + 1, sy + 3, IRON); for (let k = 0; k < 6; k++) { const a = k * 1.05; px(sx + 0.5 + Math.cos(a) * 2.6, sy + 3.5 + Math.sin(a) * 3.4, '#a8acb4'); } }
      else { const sc = draugr ? '#6a4a30' : '#7a5a3a'; rect(sx - 2, sy, 5, 7, sc); pl(sx - 1, sy + 1, sx + 1, sy + 6, shade(sc, -0.45)); rect(sx - 2, sy + 3, 5, 1, shade(sc, -0.3)); px(sx + 1, sy + 1, '#140c10'); }
    };
    const bS = [cx - 2, ribTop + 1], bE = blk ? [cx - 1, ribTop + 5] : thr === 1 && !hasShield ? [cx + 1, ribTop + 1] : thr === 2 && !hasShield ? [cx - 4, ribTop + 4] : [cx - 3 - sw, ribTop + 4]; // (a throw: the free arm points the way, then swings back)
    const bH = blk === 2 ? [cx + 4, ribTop + 3] : blk === 1 ? [cx + 2, ribTop + 6] : thr === 1 && !hasShield ? [cx + 5, ribTop - 1] : thr === 2 && !hasShield ? [cx - 6, ribTop + 7] : draugr && t3 ? [cx - 6, ribTop + 2] : hasShield ? [cx - 4 - sw, ribTop + 7] : [cx - 3 - sw, ribTop + 7];
    if (hasShield && !blk) shieldAt(bH[0] - 1, bH[1] - 5); // the hand bone (drawn next) grips it
    // --- archer quiver(s)
    if (archer && t2) { rect(cx - 4, ribTop - 1, 2, 7, t3 ? '#2a2228' : '#5a3a22'); for (let k = 0; k < 3; k++) px(cx - 4 + (k % 2), ribTop - 2 - (k % 2), t3 ? BONE : '#d8ccb0'); if (t3) { rect(cx - 6, ribTop, 2, 6, '#2a2228'); glows.push([cx - 5, ribTop - 1, SOUL]); } }
    // --- back arm
    pl(bS[0], bS[1], bE[0], bE[1], draugr ? skinS : boneS); pl(bE[0], bE[1], bH[0], bH[1], draugr ? skinS : boneS); px(bE[0], bE[1], boneD);
    if (draugr && t3 && !pose.unarmed) weapon(P, g, 'axe', bH[0], bH[1], -2.3 - sw * 0.2, 1.2, tier, glows, rune);
    // --- legs: hip → knee → foot (1px bones, knobbed joints)
    const leg = (o, col, back) => { const kx = cx + o, ky = hipY + 4; pl(cx + (back ? -1 : 1), hipY + 1, kx, ky, col, draugr ? 2 : 1); pl(kx, ky, kx - (back ? 1 : 0), fy - 1, col, draugr ? 2 : 1); px(kx + 1, ky, col);
      rect(kx - (back ? 1 : 0), fy - 1, 3, 1, t3 ? PLATE : col);
      if (t2) { rect(kx - 1, ky + 1, 3, 2, t3 ? armor : draugr ? '#4a4038' : RUST); if (t3) px(kx, ky + 1, armorL); } else if (draugr || archer) rect(kx - 1, ky + 1, 2, 2, '#4a3424'); };
    leg(-2 * sw - 1, draugr ? skinS : boneS, true); leg(2 * sw + 1, skin, false);
    // --- pelvis
    rect(cx - 2, hipY, 5, 1, skin); px(cx - 2, hipY + 1, skin); px(cx + 2, hipY + 1, skin); px(cx, hipY + 1, boneS);
    // --- spine, ribcage (gaps!) or armour
    const armoured = t2 && !archer;
    if (!armoured) {
      rect(cx - 2, ribTop + 1, 5, 6, '#0c070a'); // dark chest cavity
      for (let y = ribTop; y <= hipY - 1; y++) px(cx - 1, y, y % 2 ? boneS : skin); // spine
      for (let k = 0; k < 3; k++) { const ry = ribTop + 1 + k * 2; rect(cx - 1, ry, 4 - (k === 2 ? 1 : 0), 1, k === 1 ? skin : boneS); px(cx + 3 - (k === 2 ? 1 : 0), ry + 1, boneD); } // ribs curl down at the front
      rect(cx - 3, ribTop, 7, 1, skin); // collarbones
      if (draugr) { for (let y = ribTop + 1; y < ribTop + 7; y++) for (let x = cx - 2; x <= cx + 2; x++) if (Rs() < 0.45) px(x, y, (x + y) % 2 ? '#5a4030' : '#4a3424'); rect(cx - 2, ribTop + 6, 5, 1, '#3a2a1e'); } // leather jerkin
      if (archer) { pl(cx - 3, ribTop, cx + 3, ribTop + 6, t2 ? (t3 ? '#1c1a22' : '#5a3a22') : '#6a5236'); if (t2) { rect(cx - 3, ribTop, 7, 2, t3 ? '#1c1a22' : '#5a3a22'); } }
      // loin-rag
      const rag = archer && t3 ? '#1c1a22' : '#5a4a3a'; rect(cx - 2, hipY, 5, 1, rag); px(cx - 1, hipY + 1, rag); px(cx + 1, hipY + 2, rag); px(cx, hipY + 1, rag);
    } else if (!t3) { // rusty chain shirt + hip skirt
      rect(cx - 3, ribTop, 7, 8, '#5a3a24'); for (let y = ribTop; y < ribTop + 8; y++) for (let x = cx - 3; x <= cx + 3; x++) px(x, y, (x + y) % 2 ? (Rs() < 0.3 ? '#a8784a' : RUST) : RUSTD);
      rect(cx - 3, hipY, 7, 2, RUSTD); for (let x = cx - 3; x <= cx + 3; x += 2) px(x, hipY + 2, RUST);
      rect(cx - 3, hipY - 1, 7, 1, '#3a2618'); px(cx + 1, hipY - 1, '#c8a050'); // belt + buckle
    } else { // black plate cuirass, ridge, tassets, runes
      rect(cx - 3, ribTop, 7, 7, armor); rect(cx - 3, ribTop, 7, 1, armorL); rect(cx, ribTop + 1, 1, 5, armorL); rect(cx - 3, ribTop + 6, 7, 1, armorD);
      for (let k = 0; k < 4; k++) rect(cx - 3 + k * 2, hipY - 1, 1, 3, k % 2 ? armor : armorD); rect(cx - 3, hipY - 1, 7, 1, armorL);
      glows.push([cx - 2, ribTop + 3, rune], [cx + 2, ribTop + 3, rune]);
      if (draugr) for (let k = 0; k < 6; k++) px(cx - 3 + Rs() * 7, ribTop + Rs() * 7, '#d8f4ff');
    }
    // back pauldron
    if (armoured) { rect(cx - 4, ribTop - 1, 3, 2, armorD); }
    const frontArm = () => {
    // --- front arm + weapon
    const a = blk ? (blk === 2 ? -2.0 : -1.5) : pose.atk === 1 ? -2.3 : pose.atk === 2 ? 0.45 : (archer && pose.shoot ? -0.05 : -0.85 + sw * 0.25);
    const fS = [cx + 2, ribTop + 1];
    const eA = thr === 1 ? -2.75 : thr === 2 ? 0.3 : a + 1.35, hA = thr === 1 ? -1.75 : thr === 2 ? 0.05 : a + 1.0; // (a throw: elbow back, hand up behind the skull; then whipped through)
    const fE = archer ? [cx + 5, ribTop + 2] : [fS[0] + Math.cos(eA) * 3.4, fS[1] + Math.sin(eA) * 3.4];
    const fH = archer ? [cx + 8, ribTop + 2] : [fE[0] + Math.cos(hA) * 3.2, fE[1] + Math.sin(hA) * 3.2]; handAt = fH;
    if (archer) { pl(cx - 1, ribTop + 2, cx + 4, ribTop + 2, skin); } // draw-hand pulling the string
    pl(fS[0], fS[1], fE[0], fE[1], skin, draugr ? 2 : 1); pl(fE[0], fE[1], fH[0], fH[1], skin); px(fE[0], fE[1], boneS);
    if (armoured) { rect(fS[0] - 1, fS[1] - 2, 3, 2, armor); px(fS[0], fS[1] - 2, armorL); if (t3) { pl(fS[0], fS[1] - 2, fS[0] - 1, fS[1] - 4, draugr ? '#d8f4ff' : BONE); rect(fE[0] - 1, fE[1] - 1, 2, 2, armor); } }
    if (!pose.unarmed && thr !== 2) weapon(P, g, v.weapon, fH[0], fH[1], thr === 1 ? -2.75 : a, 1.25, tier, glows, rune);
    };
    let handAt = null; if (thr === 1) frontArm(); // (cocked back: the arm behind the skull)
    // --- skull / head (6×6, sockets 2×2 dark, nose, teeth)
    const sx0 = cx - 2, sy0 = skY, open = pose.atk === 2 ? 1 : 0;
    rect(sx0 + 1, sy0, 4, 1, skin); rect(sx0, sy0 + 1, 6, 3, skin); rect(sx0, sy0 + 4, 5, 1, skin); rect(sx0 + 1, sy0 + 5 + open, 4, 1, draugr ? skinS : boneS); // cranium + jaw
    if (open) rect(sx0 + 1, sy0 + 5, 4, 1, '#0c070a');
    px(sx0 + 2, sy0 + 5 + open, '#f8f0dc'); px(sx0 + 4, sy0 + 5 + open, '#f8f0dc'); px(sx0 + 3, sy0 + 4, '#f8f0dc');
    rect(sx0 + 2, sy0 + 2, 2, 2, '#0a0608'); rect(sx0 + 5, sy0 + 2, 1, 2, '#0a0608'); px(sx0 + 4, sy0 + 4, '#0a0608'); // sockets, nose
    px(sx0, sy0 + 2, boneS); px(sx0, sy0 + 3, boneS); if (!draugr) px(sx0 + 1, sy0 + 1, shade(bone, 0.2));
    if (!t2 && !draugr && !archer) px(sx0 + 1, sy0 + 2, boneD); // crack
    px(cx, sy0 + 6, boneS); // neck
    if (draugr) { for (let k = 0; k < 4; k++) pl(sx0 + 1 + k, sy0 + 5, sx0 + k, sy0 + (t2 ? 9 : 8), t3 ? '#e8f4ff' : '#c8c0b0'); px(sx0 + 1, sy0 + 1, '#4a4038'); } // braided beard
    // --- headgear
    if (archer) { if (t2) { const hc = t3 ? '#1c1a22' : '#5a3a22'; rect(sx0 - 1, sy0 - 1, 6, 2, hc); rect(sx0 - 1, sy0, 2, 6, hc); px(sx0 + 4, sy0 + 1, hc); if (t3) pl(sx0 - 1, sy0, sx0 - 4, sy0 + 3, hc); } }
    else if (draugr) { if (t2) { const hm = t3 ? '#34414f' : IRON, hl = t3 ? '#6a8096' : '#7a7e88'; rect(sx0, sy0 - 1, 6, 3, hm); rect(sx0 + 1, sy0 - 2, 4, 1, hm); rect(sx0 + 1, sy0 - 1, 3, 1, hl); rect(sx0 + 4, sy0 + 1, 1, 3, hm);
        const hc = t3 ? '#e8f4ff' : '#d8ccb0'; pl(sx0, sy0 - 1, sx0 - 2, sy0 - 4, hc, 1); px(sx0 - 3, sy0 - 5, hc); pl(sx0 + 5, sy0 - 1, sx0 + 6, sy0 - 4, hc, 1); px(sx0 + 6, sy0 - 5, hc); if (t3) rect(sx0, sy0 + 2, 1, 3, hm); }
      else { rect(sx0, sy0 - 1, 6, 2, '#5a4030'); px(sx0 + 2, sy0 - 1, '#6a5038'); } }
    else if (t3) { rect(sx0 - 1, sy0 - 1, 7, 6, PLATE); rect(sx0, sy0 - 2, 5, 1, PLATE); rect(sx0, sy0 - 1, 5, 1, PLATEL); rect(sx0 + 2, sy0 + 2, 4, 1, '#060406'); rect(sx0 + 3, sy0 + 3, 1, 2, '#060406'); // helm + T-visor
      pl(sx0 - 1, sy0, sx0 - 3, sy0 - 3, '#22242c'); px(sx0 - 3, sy0 - 4, BONE); px(sx0 - 3, sy0 - 5, BONE); pl(sx0 + 5, sy0 - 1, sx0 + 6, sy0 - 3, '#22242c'); px(sx0 + 6, sy0 - 4, BONE); px(sx0 + 6, sy0 - 5, BONE); }
    else if (t2) { rect(sx0, sy0 - 1, 6, 2, RUST); rect(sx0 + 1, sy0 - 2, 4, 1, RUST); px(sx0 + 2, sy0 - 1, shade(RUST, 0.35)); rect(sx0 + 4, sy0 + 1, 1, 2, RUSTD); }
    if (blk) { shieldAt(bH[0] + 1, bH[1] - 4); px(bH[0] - 1, bH[1] + 2, draugr ? skinS : boneS); } // shield up in front, the back hand's fingers round its rim
    if (thr !== 1) frontArm();
    A.finish(f.c, { seed: 3 + tier + (pose.walk || 0), noise: 0.06, grad: 0.08 });
    if (!(t3 && !archer && !draugr)) { px(sx0 + 2, sy0 + 3, eye); px(sx0 + 5, sy0 + 3, shade(eye, -0.25)); if (t2) px(sx0 + 3, sy0 + 2, shade(eye, 0.5)); }
    else glow(g, sx0 + 3, sy0 + 2, eye, false);
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    if (t3) motes(g, R, 4, cx - 6, skY - 2, 12, 14, eye);
    const hgt = fy - skY + 2;
    return { c: f.c, ax: cx, ay: fy, h: hgt, face: { x: sx0 + 3, y: sy0 + 3, r: 4.5 }, hand: handAt ? [handAt[0] - cx, handAt[1] - fy] : undefined };
  }

  // ---------- zombie (pixel-precise): T1 shambler in a torn shirt · T2 bloated & shirtless, boils, wrist/ankle shackles with broken chains
  //            T3 hulking stitched abomination: grafted flesh panels, bone spikes, an extra bone arm, a cleaver stuck in its back, glowing pustules ----------
  function zombie(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const W = 46, H = 42, f = frame(W, H), P = f.P, g = f.g, R = A.rng(41 + tier * 9 + (pose.walk || 0)), Rs = A.rng(41 + tier * 9), glows = [];
    const px = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const pl = (x0, y0, x1, y1, c, w = 1) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { rect(x0, y0, w, w, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
    const cx = 18, ph = pose.walk || 0, sw = Math.round(Math.sin(ph * Math.PI / 2)), bob = ph % 2 ? 0 : 1, fy = H - 4, B = fy - bob;
    const big = t3 ? 2 : t2 ? 1 : 0, atk = pose.atk || 0;
    const skin = t3 ? '#728e54' : t2 ? '#7e9a5a' : '#8aa46a', skinS = shade(skin, -0.24), skinD = shade(skin, -0.46);
    const shirt = '#56607a', shirtS = shade(shirt, -0.3), pants = '#4e4030', pantsS = shade(pants, -0.32), graft = '#9a8270', gore = '#7a1414', goreD = '#3a0c10';
    const hipY = B - (t3 ? 9 : 8), shY = hipY - 7 - big, lean = (y) => Math.round((hipY - y) * (atk === 2 ? 0.42 : 0.3));
    const top = lean(shY), sxR = cx + top; // shoulder line x (front edge of the torso top)
    // --- extra bone arm (T3) and back arm, reaching forward a row higher than the front arm
    const reachY = atk === 1 ? -4 : atk === 2 ? 3 : 0, swayB = -sw;
    if (t3) { pl(cx - 2 + top, shY + 1, cx - 5 + top, shY - 3 + sw, BONE); pl(cx - 5 + top, shY - 3 + sw, cx - 2 + top, shY - 6 + sw, shade(BONE, -0.2)); px(cx - 1 + top, shY - 7 + sw, '#f8f0dc'); px(cx - 3 + top, shY - 7 + sw, '#f8f0dc'); }
    { const y = shY + 1 + reachY + swayB, x0 = sxR - 1, x1 = sxR + 7 + (atk === 2 ? 2 : 0); pl(x0, shY + 1, x1, y, skinS, t3 ? 2 : 1);
      px(x1 + 1, y + (t3 ? 1 : 0), skinD); px(x1 + 1, y + (t3 ? 2 : 1), skinD);
      if (t2) { rect(x1 - 2, y - (t3 ? 0 : 1), 2, t3 ? 3 : 2, IRON); pl(x1 - 2, y + 1, x1 - 3, y + 4, '#6a6e74'); px(x1 - 3, y + 5, '#8a8e94'); } } // wrist shackle + broken chain
    // --- legs: back one drags its foot, front one shuffles
    const legC = t3 ? skinS : pantsS, legF = t3 ? skin : pants;
    { const kx = cx - 1 - sw, ky = hipY + 4; pl(cx - 1, hipY + 1, kx, ky, legC, 2); pl(kx, ky, kx - 1, fy - 2, legC, 2); rect(kx - 3, fy - 1, 3, 1, t3 ? skinD : '#3a2e22'); px(kx - 3, fy - 2, skinD); // toes dragging
      if (t2) { rect(kx - 2, fy - 3, 4, 1, IRON); pl(kx - 3, fy - 2, kx - 6, fy - 1, '#6a6e74'); px(kx - 7, fy - 1, '#8a8e94'); } }
    { const kx = cx + 2 + sw, ky = hipY + 4; pl(cx + 1, hipY + 1, kx, ky, legF, 2); pl(kx, ky, kx - 1 + (sw > 0 ? 1 : 0), fy - 1, legF, 2); rect(kx - 1 + (sw > 0 ? 1 : 0), fy - 1, 4, 1, t3 ? skinD : '#2e261c');
      if (!t2) { px(kx, ky, skin); px(kx + 1, ky + 1, skinS); } // torn knee
      if (t3) { px(kx + 1, ky, '#2a1a14'); px(kx + 1, ky + 2, '#2a1a14'); px(kx + 2, ky + 1, BONE); } } // stitched knee
    // --- torso: hunched (leans forward with height), bloats with tier
    for (let y = shY; y <= hipY; y++) {
      const l = lean(y), belly = (y >= hipY - 4 && y < hipY) ? (t3 ? 2 : t2 ? 1 : 0) : 0, x0 = cx - 2 - (big > 1 ? 1 : 0) + l, w = 5 + big + belly;
      rect(x0, y, w, 1, t2 ? skin : shirt); px(x0, y, t2 ? skinS : shirtS);
      if (t3 && y > shY) { rect(x0 + Math.ceil(w / 2), y, Math.floor(w / 2), 1, graft); px(x0 + Math.ceil(w / 2) - 1, y, y % 2 ? '#2a1a14' : '#d8c8a8'); } // grafted panel + stitches
    }
    rect(cx - 2 - (big > 1 ? 1 : 0), hipY, 5 + big, 1, '#3a2e22'); px(cx + 1, hipY, '#8a7a4a'); // rope belt
    if (!t2) { // torn shirt: rip showing ribs, torn sleeve hem, blood
      const rx = cx + 1 + lean(shY + 3), ry = shY + 2; rect(rx, ry, 2, 3, goreD); px(rx, ry, BONE); px(rx, ry + 2, BONE); px(rx + 1, ry + 1, shade(BONE, -0.2));
      px(cx - 1 + lean(hipY - 1), hipY - 1, gore); px(cx + 2 + lean(shY + 1), shY + 1, gore); px(cx - 2 + lean(hipY - 2), hipY - 1, shirtS);
    } else if (!t3) { // bloated: rag strap, side ribs, boils
      pl(cx - 2 + top, shY, cx + 3 + lean(hipY - 2), hipY - 2, shirt);
      for (let k = 0; k < 3; k++) { px(cx - 1 + lean(shY + 2 + k * 2), shY + 2 + k * 2, BONE); px(cx + lean(shY + 2 + k * 2), shY + 2 + k * 2, shade(BONE, -0.25)); px(cx - 1 + lean(shY + 3 + k * 2), shY + 3 + k * 2, goreD); }
      for (let k = 0; k < 4; k++) px(cx + 1 + Rs() * 4 + lean(hipY - 3), hipY - 1 - Rs() * 5, k % 2 ? '#b8c848' : '#d8e060');
    } else { // abomination: back spikes, staples, cleaver, pustules
      for (let k = 0; k < 3; k++) { const bx = cx - 3 + lean(shY + 1 + k * 2), by = shY + 1 + k * 2; pl(bx, by, bx - 2, by - 2 - (k === 1 ? 1 : 0), BONE); px(bx - 3, by - 3 - (k === 1 ? 1 : 0), '#f8f0dc'); }
      rect(cx - 4 + top, shY - 2, 1, 3, '#4a3020'); rect(cx - 6 + top, shY - 3, 3, 2, '#9aa0a8'); px(cx - 6 + top, shY - 3, '#d8dce2'); // cleaver buried in the shoulder
      glows.push([cx + 3 + lean(hipY - 3), hipY - 3, NECRO], [cx + lean(shY + 3), shY + 3, NECRO], [cx + 4 + lean(hipY - 2), hipY - 1, NECRO]);
    }
    // --- head (5×5, ¾ view): drooping forward on a stub neck, slack jaw, sunken sockets, patchy hair
    const hx0 = sxR + 2 + (atk === 2 ? 1 : 0), hy0 = shY - 5 + (atk === 2 ? 1 : 0), open = atk === 2 ? 1 : 0;
    rect(hx0 - 1, shY - 1, 2, 2, skinS); // neck
    rect(hx0 + 1, hy0, 3, 1, skin); rect(hx0, hy0 + 1, 5, 3, skin); rect(hx0 + 1, hy0 + 4 + open, 4, 1, skinS); px(hx0, hy0 + 4, skinS);
    if (open) { rect(hx0 + 1, hy0 + 4, 4, 1, goreD); px(hx0 + 4, hy0 + 4, '#e8dcc0'); }
    px(hx0 + 2, hy0 + 4 + open, '#e8dcc0'); px(hx0 + 4, hy0 + 4 + open, '#e8dcc0'); // broken teeth
    rect(hx0 + 2, hy0 + 2, 1, 1, '#1a1012'); px(hx0 + 4, hy0 + 2, '#1a1012'); px(hx0 + 5, hy0 + 3, skinS); // sockets, nose
    if (t3) { rect(hx0, hy0, 5, 1, skinS); pl(hx0, hy0 + 1, hx0 + 3, hy0, '#2a1a14'); px(hx0 + 1, hy0 - 1, '#d8c8a8'); px(hx0 + 3, hy0 - 1, '#d8c8a8'); rect(hx0 - 1, hy0 + 1, 1, 2, IRON); } // scalp stitches + iron staple
    else { rect(hx0, hy0, 3, 1, '#3a3028'); px(hx0, hy0 + 1, '#3a3028'); px(hx0 + 3, hy0 - 1, '#3a3028'); } // patchy hair
    px(hx0 + 1, hy0 + 3, gore); // torn cheek
    if (t2) px(hx0 + 1, hy0 + 2, BONE); // cheekbone through the skin
    // --- front arm: reaching, sleeve torn at the elbow (T1) / bare (T2) / bone forearm + claws (T3)
    { const y0 = shY + 2, y = y0 + reachY + sw, x0 = sxR, x1 = sxR + 8 + (atk === 2 ? 2 : 0);
      if (!t2) { pl(x0, y0, x0 + 3, y0 + Math.round((y - y0) * 0.4), shirt, 1); px(x0 + 3, y0 + Math.round((y - y0) * 0.4) + 1, shirtS); }
      pl(x0 + (t2 ? 0 : 3), y0 + (t2 ? 0 : Math.round((y - y0) * 0.4)), x1, y, skin, t3 ? 2 : 1);
      if (t3) { pl(x1 - 3, y, x1, y, BONE); for (let k = 0; k < 3; k++) { px(x1 + 2, y - 1 + k, '#f0e6cc'); px(x1 + 3, y + k, '#f0e6cc'); } }
      else { px(x1 + 1, y, skinS); px(x1 + 1, y + 1, skinD); px(x1 + 2, y + 1, skinD); }
      if (t2 && !t3) { rect(x1 - 2, y - 1, 2, 2, IRON); px(x1 - 2, y - 1, '#a8acb4'); } }
    A.finish(f.c, { seed: 91 + tier + (pose.walk || 0), noise: 0.08, grad: 0.08 });
    const eye = t3 ? NECRO : t2 ? '#d8f06a' : '#f0f0b0';
    if (t3) glow(g, hx0 + 2, hy0 + 2, eye, false); else { px(hx0 + 2, hy0 + 2, eye); px(hx0 + 4, hy0 + 2, shade(eye, -0.4)); }
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    if (t2) for (let k = 0; k < (t3 ? 4 : 3); k++) dot(g, hx0 - 3 + R() * 10, hy0 - 2 - R() * 4, '#1a1a14'); // flies
    const rl = (x, y) => [x - cx, y - fy], yF = shY + 2 + reachY + sw, yB = shY + 1 + reachY + swayB, x1F = sxR + 8 + (atk === 2 ? 2 : 0), x1B = sxR + 7 + (atk === 2 ? 2 : 0);
    const joints = { neck: rl(hx0 - 0.5, shY), pelvis: rl(cx + 0.5, hipY + 0.5), head: rl(hx0 + 2.5, hy0 + 2.5), hr: 3, tw: 3 + big * 0.5, aw: t3 ? 1.1 : 0.8, lw: 1.1, // where the body bends, for the ragdoll (js/ragdoll.js)
      shF: rl(sxR + 0.5, shY + 2.5), elF: rl((sxR + x1F) / 2 + 0.5, (shY + 2 + yF) / 2 + 0.5), haF: rl(x1F + 0.5, yF + 0.5), shB: rl(sxR - 0.5, shY + 1.5), elB: rl((sxR - 1 + x1B) / 2 + 0.5, (shY + 1 + yB) / 2 + 0.5), haB: rl(x1B + 0.5, yB + 0.5),
      hipB: rl(cx, hipY + 1.5), knB: rl(cx - sw, hipY + 4.5), ftB: rl(cx - 1 - sw, fy - 1.5), hipF: rl(cx + 2, hipY + 1.5), knF: rl(cx + 3 + sw, hipY + 4.5), ftF: rl(cx + 2 + sw + (sw > 0 ? 1 : 0), fy - 1) };
    return { c: f.c, ax: cx, ay: fy, h: fy - hy0 + 3, face: { x: hx0 + 2.5, y: hy0 + 2.5, r: 4.5 }, joints };
  }

  // swung censers and the wraith's soul lantern are physics ropes (battle.js rope section)
  const PLAGUE_CENSER = { 1: { kind: 'rope', len: 6, segs: 3, width: 1, tip: 'censer', potC: '#6a5a3a', fumeC: '#c8e070', smoke: 5, smokeC: '#8aa04a' },
    2: { kind: 'chain', len: 7, segs: 3, width: 1, tip: 'censer', potC: '#4a4a3a', potH: '#8a8a72', fumeC: '#9aff6a', smoke: 7, smokeC: '#6ac83a' },
    3: { kind: 'chain', len: 8, segs: 4, width: 1, tip: 'censer', potC: '#5a5440', potH: '#a89a6a', fumeC: '#b8ff7a', smoke: 9, smokeC: '#6ac83a' } };
  const PLAGUE_BELT = { kind: 'chain', len: 5, segs: 3, width: 1, tip: 'censer', back: true, potC: '#3a3a2e', fumeC: '#9aff6a', smoke: 4, smokeC: '#5aa83a' };
  const WRAITH_LANTERN = { kind: 'chain', len: 7, segs: 3, width: 1, tip: 'lantern', lampC: '#5af0d0', damp: 0.97 };
  const WRAITH_CHAIN = { kind: 'chain', len: 6, segs: 3, width: 1, back: true };
  const SKD_CHAIN = { kind: 'chain', len: 14, segs: 5, width: 2, colors: { out: '#1a120c', a: '#b0703c', b: '#6a3a1c' }, damp: 0.975 }; // skeleton dragon's broken collar chain (rusty)
  // ---------- plague bearer: T1 hooded bloated corpse with a rag censer · T2 beaked plague mask, iron censer · T3 bone-horned, two censers, rune-cloth ----------
  function plague(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const h = Math.round((t3 ? 21.5 : t2 ? 20 : 19) * K), u = h / 16;
    const f = frame(h * 2.7, h * 2.15), P = f.P, g = f.g, R = A.rng(77 + tier + (pose.walk || 0)), Rs = A.rng(77 + tier), glows = [];
    const cx = f.c.width / 2 - 1.5 * u, fy = Math.round(h * 1.92);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.5 * u;
    const robe = t3 ? '#2a2418' : t2 ? '#3a3426' : '#4a4232', robeD = shade(robe, -0.35), flesh = '#8aa064', fleshD = shade(flesh, -0.3);
    const legL = 3.4 * u, hipY = fy - legL - bob, bellyY = hipY - 3.2 * u, tTop = hipY - 7 * u, hr = 2.1 * u;
    const hx = cx + 1.8 * u, hy = tTop - hr * 0.4;
    const censer = (x0, y0, big) => { const cxn = x0 + 1.6 * u, cyn = y0 + 5.2 * u; P.l(x0, y0, cxn, cyn - 1.4 * u, 1, t2 ? '#6a6458' : '#7a6a4a');
      if (t2) { P.e(cxn, cyn, (big ? 2.1 : 1.7) * u, 1.5 * u, '#3e3e30'); P.r(cxn - 1.7 * u, cyn - 0.4 * u, 3.4 * u, 0.7 * u, '#6a6a52'); for (let k = 0; k < 3; k++) P.px(cxn - u + k * u, cyn + 0.3 * u, '#1a1a12'); }
      else { P.e(cxn, cyn, 1.6 * u, 1.4 * u, '#6a5a3a'); P.l(cxn - 1.4 * u, cyn - 0.4 * u, cxn + 1.4 * u, cyn + 0.4 * u, 1, '#4a3a22'); } // knotted rag pouch
      return [cxn, cyn]; };
    // T3: second censer chained to the belt (behind) — a physics rope now (PLAGUE_BELT), anchored here
    const belt = t3 ? [cx - 3.4 * u, hipY - 1 * u] : null;
    // legs
    P.l(cx - 1.4 * u - sw * u, hipY, cx - 1.6 * u - sw * 1.4 * u, fy - 0.6 * u, 2.2 * u, fleshD); P.l(cx + 1.4 * u + sw * u, hipY, cx + 1.6 * u + sw * 1.4 * u, fy - 0.6 * u, 2.2 * u, flesh);
    P.r(cx - 3 * u - sw * 1.4 * u, fy - u, 2.6 * u, u, '#2a2018'); P.r(cx + 0.6 * u + sw * 1.4 * u, fy - u, 2.6 * u, u, '#2a2018');
    // bloated belly + robe
    P.e(cx + 0.4 * u, bellyY, (t3 ? 5.2 : 4.6) * u, (t3 ? 4.8 : 4.4) * u, flesh);
    P.p([[cx - 4.2 * u, tTop + 1.2 * u], [cx + 2.8 * u, tTop + 0.4 * u], [cx + 1.6 * u, bellyY - 1.4 * u], [cx - 1.4 * u, hipY + 1.4 * u], [cx - 5 * u, hipY + 0.6 * u]], robe);
    P.p([[cx - 5 * u, hipY + 0.6 * u], [cx - 1.4 * u, hipY + 1.4 * u], [cx - 2.2 * u, fy - 1.2 * u], [cx - 4.4 * u, fy - 1.6 * u]], robeD);
    if (t3) for (let k = 0; k < 3; k++) glows.push([cx - 4 * u + k * 0.9 * u, hipY + 0.2 * u + k * 0.6 * u, NECRO]); // rune-cloth
    for (let k = 0; k < (t3 ? 11 : 7); k++) P.e(cx + 0.4 * u + (Rs() - 0.3) * 6 * u, bellyY + (Rs() - 0.5) * 6 * u, 0.6 * u, 0.6 * u, k % 2 ? '#a8c040' : '#c8d848'); // pustules
    P.l(cx - 1.4 * u, bellyY - 2.4 * u, cx + 3 * u, bellyY + 1.4 * u, 1, fleshD); for (let k = 0; k < 4; k++) P.px(cx - 0.6 * u + k * 1.1 * u, bellyY - 1.7 * u + k * 0.9 * u, '#2a2018');
    if (t2) { P.r(cx - 3 * u, hipY - 1.4 * u, 6.4 * u, 0.9 * u, '#3a2a1e'); P.e(cx + 2.4 * u, hipY - 1 * u, 0.7 * u, 0.7 * u, '#8a8a72'); } // belt with a vial
    // hood + head
    P.e(hx - 0.4 * u, hy - 0.2 * u, hr * 1.4, hr * 1.35, robe);
    P.e(hx, hy, hr, hr, flesh);
    if (t2) { P.e(hx + 0.2 * u, hy - 0.1 * u, hr, hr * 0.95, '#d8ccb0'); P.p([[hx + hr * 0.5, hy - hr * 0.1], [hx + hr * (t3 ? 2.9 : 2.6), hy + hr * 0.9], [hx + hr * 0.5, hy + hr * 0.8]], '#c8bca0');
      P.l(hx + hr * 0.6, hy + hr * 0.35, hx + hr * 2.2, hy + hr * 0.85, 1, '#8a7e64'); P.e(hx + hr * 0.35, hy - hr * 0.1, hr * 0.35, hr * 0.35, '#2a2a20'); }
    else { P.r(hx + hr * 0.05, hy + hr * 0.45, hr * 0.9, hr * 0.5, fleshD); for (let k = 0; k < 3; k++) P.px(hx + hr * 0.2 + k * hr * 0.3, hy + hr * 0.45, '#e0d4b8'); }
    if (t3) { P.l(hx - hr * 0.6, hy - hr * 0.8, hx - hr * 1.8, hy - hr * 2.2, 1.2 * u, BONE); P.l(hx - hr * 1.8, hy - hr * 2.2, hx - hr * 1.6, hy - hr * 2.9, 1, BONE); P.l(hx + hr * 0.1, hy - hr * 0.95, hx + hr * 0.3, hy - hr * 2.4, 1.2 * u, BONE); }
    // arm + censer
    const a = pose.atk === 1 ? -1.8 : pose.atk === 2 ? 0.7 : 0.2 + sw * 0.2;
    const sx = cx + 2 * u, sy = tTop + 1.8 * u, hx2 = sx + Math.cos(a + 0.6) * 4.6 * u, hy2 = sy + Math.sin(a + 0.6) * 4.6 * u;
    P.l(sx, sy, hx2, hy2, 2 * u, robe); P.e(hx2, hy2, 0.9 * u, 0.9 * u, flesh); // the censer itself swings on a physics chain (PLAGUE_CENSER)
    A.finish(f.c, { seed: 51 + tier + (pose.walk || 0), noise: 0.15 });
    const fume = (x0, y0, n) => { for (let k = 0; k < n; k++) { g.fillStyle = k % 2 ? '#7aff5a' : '#4ac83a'; g.globalAlpha = 0.85; g.fillRect(Math.round(x0 + (R() - 0.5) * 4 * u), Math.round(y0 - 1.6 * u - R() * 5 * u), k % 3 ? 1 : 2, 1); g.globalAlpha = 1; } };
    void fume; void censer;
    for (let k = 0; k < (t3 ? 5 : 3); k++) glow(g, cx - 1.6 * u + k * (t3 ? 1.1 : 1.8) * u, bellyY + ((k % 3) - 1) * 1.3 * u, '#c8ff5a', false);
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    const eye = t2 ? '#7aff5a' : '#e0f0a0'; glow(g, hx + hr * 0.3, hy - hr * 0.1, eye, false); if (!t2) glow(g, hx + hr * 0.75, hy - hr * 0.1, eye, false);
    const ropes = [{ x: hx2, y: hy2, a: a + 0.6, s: PLAGUE_CENSER[tier] || PLAGUE_CENSER[1] }];
    if (belt) ropes.push({ x: belt[0], y: belt[1], a: 1.6, s: PLAGUE_BELT });
    const rl = (x, y) => [x - cx, y - fy], lg = (o, k) => [rl(cx + o * 1.4 * u + o * sw * u * k, hipY), rl(cx + o * 1.5 * u + o * sw * 1.2 * u * k, (hipY + fy) / 2), rl(cx + o * 1.6 * u + o * sw * 1.4 * u * k, fy - 0.8 * u)];
    const [hB, kB, fB] = lg(-1, 1), [hF, kF, fF] = lg(1, 1);
    const joints = { neck: rl(hx - 0.6 * u, tTop + 0.8 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr: hr * 1.3, tw: 4.4 * u, aw: u, lw: 1.1 * u, // where the body bends, for the ragdoll (js/ragdoll.js)
      shF: rl(sx, sy), elF: rl((sx + hx2) / 2, (sy + hy2) / 2), haF: rl(hx2, hy2), hipF: hF, knF: kF, ftF: fF, hipB: hB, knB: kB, ftB: fB };
    return { c: f.c, ax: cx, ay: fy, h, face: { x: hx + hr * 0.4, y: hy, r: hr * 1.35 }, ropes, joints };
  }

  // ---------- skeleton minotaur (pixel-precise): T1 bare bones, loin-rag, crude stone axe, chipped horn
  //            T2 rusty chain lashed across the ribs, iron horn-bands & nose ring, rusty pauldron, mail skirt, steel greataxe
  //            T3 black plate pauldrons with bone spikes, gorget, greaves & tassets, iron-capped horns, two runic axes ----------
  function minotaur(pose, tier, minion) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const W = 72, H = 68, f = frame(W, H), P = f.P, g = f.g, R = A.rng(19 + tier + (pose.walk || 0) + (minion ? 7 : 0)), Rs = A.rng(19 + tier + (minion ? 7 : 0)), glows = [];
    const px = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const pl = (x0, y0, x1, y1, c, w = 1) => { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { rect(x0, y0, w, w, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
    const cx = 30, ph = pose.walk || 0, sw = Math.round(Math.sin(ph * Math.PI / 2)), bob = ph % 2 ? 0 : 1, fy = H - 4, B = fy - bob, atk = pose.atk || 0;
    const bone = minion ? '#d6ccb2' : BONE, boneS = shade(bone, -0.26), boneD = shade(bone, -0.5), hollow = '#120a0e', horn = minion ? '#e4dcc4' : '#efe6cc';
    const eye = minion ? NECRO : EMBER, rune = minion ? NECRO : EMBER;
    const hipY = B - 15, ribTop = hipY - 15, ribBot = hipY - 6, lf = atk === 2 ? 1 : 0; // lean forward on the strike
    // --- back arm (T3: second axe)
    { const s = [cx - 7, ribTop], e = [cx - 9 - sw, ribTop + 6], h = t3 ? [cx - 10 - sw, ribTop + 10] : [cx - 8 - sw, ribTop + 11];
      pl(s[0], s[1], e[0], e[1], boneS, 2); pl(e[0], e[1], h[0], h[1], boneS, 2); rect(h[0], h[1], 2, 2, boneD);
      if (t3 && !pose.unarmed) weapon(P, g, 'axe', h[0] + 1, h[1] + 1, -2.2 - sw * 0.2, 1.55, tier, glows, rune); }
    // --- digitigrade legs: hip → forward knee → back-set hock → hoof
    const leg = (o, col, back) => { const hx = cx + o, k = [hx + 3, hipY + 7], hk = [hx - 1, hipY + 11], hf = [hx + 1, fy - 2];
      pl(hx, hipY + 2, k[0], k[1], col, 2); pl(k[0], k[1], hk[0], hk[1], col, 2); pl(hk[0], hk[1], hf[0], hf[1], col, 2);
      rect(k[0] + 1, k[1], 1, 1, back ? boneD : boneS); // kneecap
      rect(hf[0] - 1, fy - 1, 4, 2, back ? '#2a2018' : '#3a3028'); px(hf[0] + 1, fy - 1, '#1a1410'); // split hoof
      if (t3) { rect(k[0] - 1, k[1] + 1, 3, 3, back ? shade(PLATE, -0.2) : PLATE); px(k[0] - 1, k[1] + 1, PLATEL); } // greave
      else if (t2 && !back) { rect(hk[0], hk[1] + 1, 3, 1, RUSTD); } }; // rusty ankle band
    leg(-3 - 2 * sw, boneS, true); leg(2 + 2 * sw, bone, false);
    // --- pelvis + skirt (T1 loin-rag · T2 rusty mail · T3 black tassets)
    rect(cx - 3, hipY, 8, 2, bone); px(cx, hipY + 1, hollow); px(cx - 3, hipY + 1, boneS);
    if (t3) { for (let k = 0; k < 4; k++) { rect(cx - 4 + k * 2.5, hipY + 1, 2, 4 - (k % 2), k % 2 ? PLATE : shade(PLATE, 0.12)); px(cx - 4 + k * 2.5, hipY + 1, PLATEL); } }
    else if (t2) { for (let y = hipY + 1; y <= hipY + 4; y++) for (let x = cx - 4; x <= cx + 5; x++) if (y < hipY + 4 || x % 2) px(x, y, (x + y) % 2 ? (Rs() < 0.3 ? '#a8784a' : RUST) : RUSTD); rect(cx - 4, hipY, 10, 1, '#3a2618'); px(cx + 2, hipY, '#c8a050'); }
    else { const rag = minion ? '#3a3a2e' : '#4a2a22'; rect(cx - 3, hipY + 1, 8, 2, rag); px(cx - 2, hipY + 3, rag); px(cx, hipY + 4, rag); px(cx + 1, hipY + 3, rag); px(cx + 3, hipY + 3, rag); px(cx + 4, hipY + 4, rag); }
    // --- lumbar spine (narrow skeletal waist)
    for (let y = ribBot + 1; y < hipY; y++) rect(cx - 1, y, 2, 1, y % 2 ? boneD : bone);
    // --- great ribcage: dark cavity, spine, 4 curling ribs with gaps, sternum
    const halfW = (r) => 6 - Math.floor(r * 0.3);
    for (let y = ribTop; y <= ribBot; y++) { const r = y - ribTop, hw = halfW(r); rect(cx + 1 + lf - hw, y, hw * 2, 1, hollow); }
    for (let y = ribTop; y <= ribBot; y++) rect(cx - 1 + lf, y, 2, 1, y % 2 ? boneS : bone); // thoracic spine
    for (let k = 0; k < 4; k++) { const y = ribTop + 1 + k * 2, hw = halfW(y - ribTop); rect(cx + 2 + lf - hw, y, hw * 2 - 2, 1, k % 2 ? boneS : bone); px(cx + 1 + lf - hw, y + 1, boneD); px(cx + lf + hw, y + 1, boneS); }
    rect(cx + lf + halfW(0) - 1, ribTop + 1, 1, 6, boneS); // sternum
    // --- collarbones + shoulder knobs
    rect(cx - 7, ribTop - 1, 16, 1, bone); rect(cx - 9, ribTop - 2, 3, 3, boneS); rect(cx + 7 + lf, ribTop - 2, 3, 3, bone); px(cx + 7 + lf, ribTop - 2, '#f8f0dc');
    if (t2 && !t3) { pl(cx - 6, ribTop, cx + 6, ribBot, RUSTD, 1); for (let k = 0; k < 7; k++) px(cx - 5 + k * 2, ribTop + 1 + k * 1.3, k % 2 ? '#a8784a' : RUST); } // chain lashed across the ribs
    // --- skull: thick neck vertebrae up to a forward-slung bull skull
    const hx0 = cx + 4 + lf * 2, hy0 = ribTop - 9 + lf, open = atk === 2 ? 1 : 0;
    pl(cx + 2, ribTop - 1, hx0 + 1, hy0 + 6, boneS, 2); px(cx + 3, ribTop - 3, bone); px(hx0, hy0 + 5, bone);
    if (t3) { rect(cx + 1, ribTop - 3, 4, 3, PLATE); px(cx + 1, ribTop - 3, PLATEL); glows.push([cx + 3, ribTop - 2, rune]); } // gorget
    // horns (back one first)
    const hornTip = t3 ? '#22242c' : horn;
    pl(hx0 + 1, hy0, hx0 - 3, hy0 - 2, boneS, 2); pl(hx0 - 3, hy0 - 2, hx0 - 5, hy0 - 5, hornTip, 1); px(hx0 - 5, hy0 - 6, hornTip);
    pl(hx0 + 5, hy0, hx0 + 8, hy0 - 2, horn, 2); pl(hx0 + 9, hy0 - 2, hx0 + 9, hy0 - (t2 || minion ? 5 : 4), hornTip, 1); if (t2 || minion) px(hx0 + 10, hy0 - 6, hornTip);
    if (!t2 && !minion) px(hx0 + 10, hy0 - 4, boneD); // chipped tip
    if (t2) { rect(hx0 - 1, hy0 - 2, 2, 2, t3 ? PLATE : IRON); rect(hx0 + 7, hy0 - 2, 2, 2, t3 ? PLATE : IRON); if (!t3) { px(hx0 - 1, hy0 - 2, '#8a8e94'); px(hx0 + 7, hy0 - 2, '#8a8e94'); } }
    // cranium + long muzzle
    rect(hx0 + 1, hy0, 5, 1, bone); rect(hx0, hy0 + 1, 7, 1, bone); rect(hx0, hy0 + 2, 10, 1, bone); rect(hx0, hy0 + 3, 11, 1, bone); rect(hx0 + 1, hy0 + 4, 10, 1, bone); rect(hx0 + 2, hy0 + 5, 9, 1, boneS);
    rect(hx0 + 2, hy0 + 1, 4, 1, boneS); // heavy brow
    rect(hx0 + 3, hy0 + 2, 2, 2, hollow); // eye socket
    rect(hx0 + 6, hy0 + 3, 3, 1, boneD); px(hx0 + 10, hy0 + 4, hollow); px(hx0 + 9, hy0 + 4, boneD); // nasal ridge, nostril
    rect(hx0 + 4, hy0 + 6, 6, 1, boneS); for (const x of [5, 7, 9]) px(hx0 + x, hy0 + 6, '#f8f0dc'); // upper teeth
    if (open) rect(hx0 + 4, hy0 + 7, 6, 1, hollow);
    rect(hx0 + 3, hy0 + 7 + open, 6, 1, boneS); px(hx0 + 5, hy0 + 7 + open, '#f8f0dc'); px(hx0 + 7, hy0 + 7 + open, '#f8f0dc'); // jaw
    if (t2) { rect(hx0 + 10, hy0 + 5, 2, 3, t3 ? '#6a7282' : IRON); px(hx0 + 10, hy0 + 6, hollow); } // nose ring
    if (!t2) px(hx0 + 1, hy0 + 3, boneD); // crack
    // --- pauldrons
    if (t3) { for (const [sx, d] of [[cx - 10, -1], [cx + 6 + lf, 1]]) { rect(sx, ribTop - 3, 5, 3, d < 0 ? shade(PLATE, -0.15) : PLATE); rect(sx, ribTop - 3, 5, 1, PLATEL);
        pl(sx + 1, ribTop - 4, sx + 1 - d, ribTop - 6, BONE); pl(sx + 3, ribTop - 4, sx + 3 - d, ribTop - 7, BONE); } glows.push([cx + 8 + lf, ribTop - 2, rune]); }
    else if (t2) { rect(cx + 6 + lf, ribTop - 3, 5, 3, RUST); rect(cx + 6 + lf, ribTop - 3, 5, 1, shade(RUST, 0.3)); px(cx + 8 + lf, ribTop - 2, '#c8a050'); }
    // --- front arm + main weapon
    const a = atk === 1 ? -2.5 : atk === 2 ? 0.55 : -1 + sw * 0.2;
    const s = [cx + 8 + lf, ribTop], e = [s[0] + Math.cos(a + 1.4) * 5, s[1] + Math.sin(a + 1.4) * 5], h = [e[0] + Math.cos(a + 1.0) * 5, e[1] + Math.sin(a + 1.0) * 5];
    pl(s[0], s[1], e[0], e[1], bone, 2); pl(e[0], e[1], h[0], h[1], bone, 2); px(e[0] + 1, e[1], boneS);
    if (t3) rect(e[0] - 1, e[1] - 1, 3, 2, PLATE); // vambrace
    if (!pose.unarmed) weapon(P, g, t3 ? 'axe' : t2 || minion ? 'greataxe' : 'stoneaxe', h[0] + 1, h[1] + 1, a, t3 ? 1.7 : t2 || minion ? 1.85 : 1.6, minion ? Math.min(2, tier) : tier, glows, rune);
    rect(h[0], h[1], 2, 2, bone); // knuckles over the haft
    A.finish(f.c, { seed: 33 + tier + (pose.walk || 0), noise: 0.06, grad: 0.08 });
    glow(g, hx0 + 3, hy0 + 2, eye, true);
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    if (t3 || minion) motes(g, R, t3 ? 6 : 3, cx - 8, ribTop - 6, 18, 14, eye);
    return { c: f.c, ax: cx, ay: fy, h: fy - hy0 + 4, face: { x: hx0 + 5, y: hy0 + 3, r: 7 }, grip: [h[0] + 1 - cx, h[1] + 1 - fy] }; // (grip: the front fist, relative to the anchor; js/props.js)
  }

  // ---------- wraith & spectre (floating, legless) ----------
  // No weapons: both fight with clawed, ghostly hands and feed on souls. The attack draws in (arms up, a breath in),
  // then lunges with both claws thrust out and the maw gaping while the victim's soul streams into it (the stream
  // itself is drawn live in battle by PAS.u_ghostly.onHit → soulStream).
  // wraith:  T1 hooded shroud with claws · T2 wrapped in chains with a soul lantern at its belt · T3 spectral crown, longer glowing talons
  // spectre: T1 helmless screaming ghost in tattered mail · T2 great helm with a jaw that drops open · T3 crowned, soul-chains, glowing talons
  function ghost(pose, tier, spectre) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const h = Math.round((spectre ? 23 : 19) * K * (t3 ? 1.08 : 1)), u = h / 16;
    const f = frame(h * 2.9, h * 2.2), P = f.P, g = f.g, R = A.rng((spectre ? 61 : 63) + tier + (pose.walk || 0)), Rs = A.rng((spectre ? 61 : 63) + tier), glows = [];
    const cx = f.c.width / 2 - u, fy = Math.round(h * 1.9);
    const ph = pose.walk || 0, wave = Math.sin(ph * Math.PI / 2), float = Math.cos(ph * Math.PI / 2) * 0.6 * u;
    const body = spectre ? '#8a82d0' : '#2c3644', bodyL = spectre ? '#c4bcff' : '#46586a', bodyD = shade(body, -0.4);
    const suck = pose.atk === 2, draw = pose.atk === 1, lean = suck ? 1 : draw ? -0.6 : 0; // draw a breath in, then lunge and feed
    const soulC = spectre ? VIOLET : SOUL, clawC = spectre ? (t2 ? '#f0ecff' : '#dcd6ff') : (t3 ? '#c8fff0' : '#d8e8ec');
    const top = fy - 13 * u - float + (suck ? 0.6 * u : 0), hr = 2.3 * u, hx = cx + 1.6 * u + lean * 1.4 * u, hy = top + hr + lean * 0.5 * u;
    // a clawed ghost arm: a ragged sleeve tapering from the shoulder, a bony hand and long splayed claws
    const arm = (sx, sy, a, len, col, near) => {
      const ex = sx + Math.cos(a) * len * u, ey = sy + Math.sin(a) * len * u;
      P.l(sx, sy, ex, ey, (near ? 1.7 : 1.4) * u, col); // sleeve
      for (let k = 1; k <= 2; k++) { const qx = sx + (ex - sx) * (0.35 + k * 0.25), qy = sy + (ey - sy) * (0.35 + k * 0.25); P.l(qx, qy, qx - Math.sin(a) * 0.4 * u - 0.4 * u, qy + 1.4 * u + k * 0.3 * u + wave * 0.3 * u, Math.max(1, 0.6 * u), shade(col, -0.25)); } // tattered cuff hanging off it
      const n = near ? 3 : 2, spread = suck ? 0.62 : draw ? 0.5 : 0.42, cl = (t3 ? 3.8 : t2 ? 3.4 : 3) * (near ? 1 : 0.8), cc = near ? clawC : shade(clawC, -0.3);
      P.e(ex, ey, 0.9 * u, 0.8 * u, shade(col, near ? 0.15 : -0.1)); // a bony palm
      for (let k = 0; k < n; k++) { const ca = a + (k - (n - 1) / 2) * spread + (suck ? 0 : 0.3), kx = ex + Math.cos(ca) * cl * 0.6 * u, ky = ey + Math.sin(ca) * cl * 0.6 * u,
          tx = kx + Math.cos(ca + 0.7) * cl * 0.4 * u, ty = ky + Math.sin(ca + 0.7) * cl * 0.4 * u;
        P.l(ex, ey, kx, ky, 1, cc); P.l(kx, ky, tx, ty, 1, cc); // a long finger, then a talon hooking down
        if (t3 && near) glows.push([tx, ty, soulC]); }
      return [ex, ey];
    };
    // arm angles: hanging forward while drifting, flung up on the in-breath, both thrust straight at the victim to feed
    const aFar = suck ? -0.12 : draw ? -1.0 : 0.55 + wave * 0.12, aNear = suck ? 0.08 : draw ? -0.75 : 0.25 + wave * 0.1; // drawing in, the claws rise over the victim
    const sh = (dx) => [cx + dx * u + lean * 0.8 * u, top + 3.6 * u];
    // wispy tail streaming back/down
    P.p([[cx - 2.6 * u, top + 4 * u], [cx + 3 * u, top + 4.4 * u], [cx + 2.2 * u, fy - 5 * u], [cx + 0.4 * u + wave * u, fy - 2.4 * u], [cx - 1.8 * u - wave * 1.4 * u, fy - 0.6 * u], [cx - 3.4 * u + wave * u, fy - 3 * u], [cx - 5.4 * u - wave * u - lean * u, fy - 3.6 * u], [cx - 3.6 * u, fy - 6 * u]], body);
    for (let k = 0; k < 4; k++) P.l(cx - 3.6 * u + k * 1.4 * u, fy - 6 * u + k * 0.4 * u, cx - 4.8 * u + k * 1.4 * u - wave * u - lean * u, fy - 2.4 * u + (k % 2) * u, Math.max(1, 0.7 * u), k % 2 ? bodyD : bodyL);
    // far arm (behind the body)
    arm(...sh(-0.4), aFar, suck ? 5.6 : 4.4, bodyD, false);
    // torso (leans with the lunge)
    P.p([[cx - 2.8 * u + lean * 0.8 * u, top + 2.6 * u], [cx + 2.8 * u + lean * 1.1 * u, top + 2 * u], [cx + 3.6 * u, top + 8 * u], [cx - 3.6 * u, top + 8.6 * u]], body);
    if (spectre) { if (t2) { P.e(cx + 0.2 * u + lean * 0.5 * u, top + 4.6 * u, 2.4 * u, 2.2 * u, '#a49cf0'); P.r(cx - 0.4 * u + lean * 0.5 * u, top + 3 * u, 1.2 * u, 3.6 * u, '#d8d2ff'); } // ghostly breastplate
      else for (let k = 0; k < 10; k++) P.px(cx - 2 * u + Rs() * 4.4 * u, top + 2.6 * u + Rs() * 4.4 * u, k % 2 ? '#b8b0f8' : '#6a62b0'); } // tattered ghost-mail
    else for (let k = 0; k < 3; k++) P.l(cx - 2 * u + k * 1.6 * u + lean * 0.5 * u, top + 3 * u, cx - 2.6 * u + k * 1.8 * u, top + 8 * u, 1, bodyD);
    if (t2) { const ch = spectre ? '#d8d2ff' : '#9aa2ac'; for (const off of t3 ? [0, 2.2] : [0]) { P.l(cx - 3 * u, top + 4 * u + off * u, cx + 3.2 * u, top + 6.6 * u + off * u, 1, ch); for (let k = 0; k < 5; k++) P.px(cx - 2.6 * u + k * 1.4 * u, top + 4.3 * u + off * u + k * 0.55 * u, shade(ch, 0.3)); }
      } // (the hanging chain and the soul lantern are physics ropes: WRAITH_CHAIN / WRAITH_LANTERN)
    // hood / helm + face void; feeding, the maw gapes
    if (spectre) {
      if (t2) { P.e(hx, hy, hr * 1.15, hr * 1.1, '#b8b0f8'); P.r(hx - hr * 0.3, hy - hr * 0.1, hr * 1.4, hr * 0.5, '#2a2050'); // great helm + visor
        if (suck) { P.p([[hx - hr * 0.2, hy + hr * 0.55], [hx + hr * 1.15, hy + hr * 0.45], [hx + hr * 1.0, hy + hr * 1.75], [hx + hr * 0.1, hy + hr * 1.5]], '#b8b0f8'); P.e(hx + hr * 0.55, hy + hr * 0.95, hr * 0.55, hr * 0.55, '#120c26'); } } // its jaw drops open
      else { P.e(hx, hy, hr, hr * 1.05, '#c8c0ff'); P.e(hx + hr * 0.2, hy + hr * (suck ? 0.6 : 0.45), hr * (suck ? 0.62 : 0.5), hr * (suck ? 0.75 : 0.35), '#2a2050'); } // gaunt screaming face
      P.p([[hx - hr * 1.1, hy - hr * 0.2], [hx - hr * 2.6 - wave * u - lean * u, hy + hr * 1.4], [hx - hr * 1.6, hy + hr * 1.8], [hx - hr * 0.8, hy + hr * 0.6]], '#9a92e0');
    } else { P.e(hx - 0.3 * u, hy, hr * 1.3, hr * 1.35, body); P.p([[hx - hr * 1.1, hy - hr * 0.6], [hx - hr * 0.4, hy - hr * 1.9], [hx + hr * 0.6, hy - hr * 0.9]], body);
      P.e(hx + hr * 0.25, hy + hr * (suck ? 0.3 : 0.15), hr * (suck ? 0.9 : 0.8), hr * (suck ? 1.15 : 0.85), '#0c0a10'); // the void under the hood (stretches open to feed)
      if (suck) { P.p([[hx - hr * 0.2, hy + hr * 1.1], [hx + hr * 0.9, hy + hr * 0.9], [hx + hr * 0.6, hy + hr * 1.9]], body); P.e(hx + hr * 0.35, hy + hr * 0.95, hr * 0.45, hr * 0.5, '#04040a'); } } // a slack jaw of shroud
    if (t3) { const cr = spectre ? '#f0ecff' : '#9af0e0'; P.r(hx - hr * 0.95, hy - hr * 1.05, hr * 1.9, Math.max(1, 0.6 * u), cr); for (let k = 0; k < 4; k++) P.p([[hx - hr * 0.9 + k * hr * 0.55, hy - hr * 1.0], [hx - hr * 0.7 + k * hr * 0.55, hy - hr * (k % 2 ? 1.7 : 2.3)], [hx - hr * 0.45 + k * hr * 0.55, hy - hr * 1.0]], cr); glows.push([hx - hr * 0.15, hy - hr * 1.5, soulC]); } // spectral crown
    // near arm (in front)
    const [ex, ey] = arm(...sh(0.9), aNear, suck ? 6.2 : 5, bodyL, true);
    const lantern = !spectre && t2 && !t3; // soul lantern hanging at the belt
    A.finish(f.c, { seed: 71 + tier + (pose.walk || 0), noise: 0.1, outline: spectre ? '#1a1430' : '#0a1014' });
    dither(f.c, spectre ? '#a8a0f0' : '#3a4a58', cx - 6 * u, top, 12 * u, 13 * u, 3);
    if (spectre) { if (t2) { glow(g, hx + hr * 0.15, hy + hr * 0.1, '#e8e0ff', true); glow(g, hx + hr * 0.75, hy + hr * 0.1, '#e8e0ff', false); } else { glow(g, hx - hr * 0.05, hy - hr * 0.1, '#e8e0ff', false); glow(g, hx + hr * 0.55, hy - hr * 0.1, '#e8e0ff', false); } }
    else { glow(g, hx + hr * 0.05, hy + hr * (suck ? -0.15 : 0.1), SOUL, true); glow(g, hx + hr * 0.6, hy + hr * (suck ? -0.15 : 0.1), SOUL, true); }
    for (const [gx, gy, gc, gb] of glows) glow(g, gx, gy, gc, !!gb);
    if (suck) { const mx = hx + hr * 0.6, my = hy + hr * (spectre && !t2 ? 0.6 : 0.95); for (let k = 0; k < 3; k++) dot(g, mx + (2.2 + k * 1.8) * u, my - Math.sin(k * 1.6) * 0.8 * u, k === 0 ? shade(soulC, 0.5) : soulC); } // the tail of a soul being drawn in
    motes(g, R, t3 ? 10 : t2 ? 7 : 4, cx - 6 * u, top + 2 * u, 9 * u, 12 * u, soulC);
    const ropes = !spectre && t2 ? [{ x: cx - 2.4 * u, y: top + 8 * u, a: 1.8, s: WRAITH_CHAIN }] : null;
    if (lantern) ropes.push({ x: cx + 1.8 * u, y: top + 8.2 * u, a: 1.5, s: WRAITH_LANTERN });
    return { c: f.c, ax: cx, ay: fy, h, face: { x: hx + hr * 0.35, y: hy + hr * 0.1, r: hr * 1.3 }, ropes, ex, ey };
  }

  // ---------- necromancer: T1 tattered hermit with a gnarled staff · T2 skull pauldrons, bone crown, skull staff · T3 lich-lord: black robes, runes, floating grimoire, orbiting skulls ----------
  function necromancer(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const h = Math.round((t3 ? 24.5 : 23) * K), u = h / 16;
    const f = frame(h * 2.8, h * 2.3), P = f.P, g = f.g, R = A.rng(101 + tier + (pose.walk || 0)), Rs = A.rng(101 + tier), glows = [];
    const cx = f.c.width / 2 - u, fy = Math.round(h * 2.0);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.5 * u;
    const robe = t3 ? '#1c1022' : t2 ? '#2e1a3a' : '#3a3434', robeL = shade(robe, 0.22), robeD = shade(robe, -0.45), trim = t3 ? '#6a4a8a' : t2 ? '#8a7a5a' : '#5a5048';
    const tTop = fy - 12 * u - bob, hr = 2.2 * u, hx = cx + 1 * u, hy = tTop - hr * 0.55;
    // T3 orbiting skulls (behind)
    if (t3) { const ang = (pose.walk || 0) * 1.57; P.e(cx - 5 * u + Math.cos(ang) * u, tTop + 1 * u, 1 * u, 0.9 * u, BONE); }
    // cape
    P.p([[cx - 2.4 * u, tTop + 0.6 * u], [cx + 1.4 * u, tTop + 0.6 * u], [cx - 3 * u, fy - 0.4 * u], [cx - 4.4 * u + sw * u, fy], [cx - 5.6 * u + sw * u, fy - 1.6 * u], [cx - 6 * u, fy - 4 * u]], robeD);
    for (let k = 0; k < 4; k++) P.r(cx - 5.4 * u + k * 1.1 * u + sw * u, fy - 1.2 * u - (k % 2) * 0.6 * u, 1, 1.2 * u, '#140a1a');
    // back arm (bony hand) + T3 floating grimoire
    P.l(cx - 1.6 * u, tTop + 1.4 * u, cx - 2.6 * u - sw * u, tTop + 6.4 * u, 1.6 * u, robeD); P.e(cx - 2.6 * u - sw * u, tTop + 6.8 * u, 0.8 * u, 0.8 * u, BONE);
    if (t3) { const bx = cx - 4.6 * u, by = tTop + 4 * u - Math.cos((pose.walk || 0) * 1.57) * 0.6 * u; P.r(bx - 1.6 * u, by - 1.2 * u, 3.2 * u, 2.4 * u, '#3a1a2a'); P.r(bx - 1.4 * u, by - 1 * u, 1.3 * u, 2 * u, '#e8dcc0'); P.r(bx + 0.1 * u, by - 1 * u, 1.3 * u, 2 * u, '#d8ccb0'); glows.push([bx - 0.7 * u, by, NECRO], [bx + 0.8 * u, by - 0.3 * u, NECRO]); }
    // robe body flaring to the ground
    P.p([[cx - 2.4 * u, tTop], [cx + 2.6 * u, tTop], [cx + 3.8 * u + sw * 0.6 * u, fy - 0.4 * u], [cx - 3.8 * u - sw * 0.6 * u, fy - 0.4 * u]], robe);
    P.p([[cx + 0.2 * u, tTop + 2 * u], [cx + 1.6 * u, tTop + 2 * u], [cx + 2.4 * u + sw * 0.6 * u, fy - 0.4 * u], [cx + 0.4 * u, fy - 0.4 * u]], robeL);
    for (let k = 0; k < 5; k++) P.r(cx - 3.6 * u + k * 1.7 * u, fy - 1.2 * u, 1, 0.8 * u, '#140a1a');
    if (t2) P.r(cx - 3.8 * u, fy - 2.4 * u, 7.6 * u, Math.max(1, 0.6 * u), trim);
    if (t3) for (let k = 0; k < 5; k++) glows.push([cx - 3 * u + k * 1.5 * u, fy - 3.4 * u, NECRO]); // glowing hem runes
    if (!t2) for (let k = 0; k < 6; k++) P.px(cx - 3 * u + Rs() * 6 * u, tTop + 3 * u + Rs() * 8 * u, '#2a2424'); // patches & grime
    // belt: rope (T1) / skulls (T2+)
    P.r(cx - 2.6 * u, tTop + 4.4 * u, 5.4 * u, 0.9 * u, t2 ? '#3a2a22' : '#7a6a4a');
    if (t2) for (let k = 0; k < 3; k++) { const bx = cx - 1.8 * u + k * 1.8 * u; P.e(bx, tTop + 5.4 * u, 0.75 * u, 0.7 * u, BONE); P.px(bx - 0.2 * u, tTop + 5.3 * u, '#120a0e'); P.px(bx + 0.3 * u, tTop + 5.3 * u, '#120a0e'); }
    else P.l(cx + 1 * u, tTop + 5 * u, cx + 1.4 * u, tTop + 7.4 * u, 1, '#7a6a4a');
    for (let k = 0; k < 3; k++) arcLine(g, cx + 0.4 * u, tTop + 1.2 * u + k * 0.9 * u, 1.4 * u, 0.5 * u, Math.PI * 0.95, Math.PI * 2.05, 1, '#d8ccb0');
    if (t2) { for (const sx of [cx - 2.2 * u, cx + 2.4 * u]) { P.e(sx, tTop + 0.4 * u, 1.3 * u, 1.1 * u, BONE); P.px(sx - 0.3 * u, tTop + 0.3 * u, '#120a0e'); P.px(sx + 0.4 * u, tTop + 0.3 * u, '#120a0e'); }
      if (t3) for (let k = 0; k < 3; k++) P.p([[cx - 3 * u + k * 0.8 * u, tTop - 0.2 * u], [cx - 3.6 * u + k * 0.8 * u, tTop - 2.6 * u], [cx - 2.4 * u + k * 0.8 * u, tTop - 0.4 * u]], BONE); }
    // collar + hood (T1 plain hood, T2+ high collar)
    if (t2) P.p([[hx - hr * 1.5, hy + hr * 0.6], [hx - hr * 1.1, hy - hr * 1.6], [hx + hr * 0.4, hy - hr * 1.9], [hx + hr * 1.3, hy - hr * 0.4], [hx + hr * 1.2, hy + hr * 0.9]], robe);
    else P.e(hx - 0.2 * u, hy - 0.1 * u, hr * 1.4, hr * 1.35, robe);
    // face: gaunt living man (T1) → skull (T2+)
    if (t2) { P.e(hx + hr * 0.2, hy, hr, hr * 0.95, '#d8ccb0'); P.r(hx + hr * 0.1, hy + hr * 0.5, hr * 0.95, hr * 0.4, '#a89a80'); for (let k = 0; k < 4; k++) P.px(hx + hr * 0.2 + k * hr * 0.25, hy + hr * 0.5, '#f4ead4');
      P.e(hx + hr * 0.3, hy - hr * 0.05, hr * 0.3, hr * 0.32, '#0e0812'); P.e(hx + hr * 0.85, hy - hr * 0.05, hr * 0.24, hr * 0.3, '#0e0812'); }
    else { P.e(hx + hr * 0.2, hy, hr * 0.9, hr * 0.95, '#a8a090'); P.e(hx + hr * 0.3, hy + hr * 0.15, hr * 0.7, hr * 0.5, '#8a8274'); P.l(hx + hr * 0.1, hy + hr * 0.55, hx + hr * 0.7, hy + hr * 0.6, 1, '#4a3a3a');
      P.p([[hx - hr * 0.3, hy + hr * 0.5], [hx + hr * 0.9, hy + hr * 0.5], [hx + hr * 0.3, hy + hr * 2.0]], '#b8b4aa'); P.e(hx + hr * 0.3, hy - hr * 0.05, hr * 0.22, hr * 0.2, '#1a1014'); P.e(hx + hr * 0.8, hy - hr * 0.05, hr * 0.2, hr * 0.2, '#1a1014'); } // grey beard
    if (t2) { const cc = t3 ? '#2a2230' : BONE; for (let k = 0; k < 4; k++) P.p([[hx - hr * 0.8 + k * hr * 0.55, hy - hr * 0.75], [hx - hr * 0.6 + k * hr * 0.55, hy - hr * (k % 2 ? 1.5 : 2.2)], [hx - hr * 0.35 + k * hr * 0.55, hy - hr * 0.75]], cc); P.r(hx - hr * 0.9, hy - hr * 0.85, hr * 2.2, Math.max(1, 0.6 * u), t3 ? '#4a3a5a' : BONE);
      if (t3) glows.push([hx + hr * 0.2, hy - hr * 0.95, '#c890ff']); }
    // front arm + staff
    const a = pose.atk === 1 ? -1.6 : pose.atk === 2 ? -0.5 : -1.2 + sw * 0.15;
    const sx = cx + 2 * u, sy = tTop + 1.4 * u, hx2 = sx + Math.cos(a + 1.3) * 4.4 * u, hy2 = sy + Math.sin(a + 1.3) * 4.4 * u;
    P.l(sx, sy, hx2, hy2, 1.7 * u, robe); P.e(hx2, hy2, 0.8 * u, 0.8 * u, t2 ? BONE : '#a8a090');
    if (!pose.unarmed) weapon(P, g, 'staff', hx2, hy2, a, u, tier, glows);
    if (t3) { const ang = (pose.walk || 0) * 1.57; P.e(cx + 4.4 * u + Math.sin(ang) * u, tTop - 1.4 * u, 1 * u, 0.9 * u, BONE); }
    A.finish(f.c, { seed: 61 + tier + (pose.walk || 0), noise: 0.1 });
    if (t2) { glow(g, hx + hr * 0.32, hy - hr * 0.05, NECRO, t3); glow(g, hx + hr * 0.86, hy - hr * 0.05, NECRO, false); }
    else { dot(g, hx + hr * 0.32, hy - hr * 0.05, '#a8ff8a'); dot(g, hx + hr * 0.82, hy - hr * 0.05, '#a8ff8a'); }
    const fx2 = hx2 + Math.cos(a) * 0.4 * u, fy2 = hy2 - (t3 ? 12.4 : 11.4) * u;
    if (!pose.unarmed) for (let k = 0; k < (t3 ? 11 : t2 ? 7 : 4); k++) { g.fillStyle = k % 3 ? NECRO : '#e8ffd8'; g.fillRect(Math.round(fx2 + (R() - 0.5) * 3 * u), Math.round(fy2 - R() * 3.6 * u), 1, k % 2 ? 2 : 1); }
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    if (t3) { const ang = (pose.walk || 0) * 1.57; glow(g, cx - 5 * u + Math.cos(ang) * u, tTop + 1 * u, NECRO, false); glow(g, cx + 4.4 * u + Math.sin(ang) * u, tTop - 1.4 * u, NECRO, false); }
    motes(g, R, t3 ? 12 : t2 ? 6 : 3, cx - 5 * u, tTop - 3 * u, 11 * u, 14 * u, NECRO);
    return { c: f.c, ax: cx, ay: fy, h, face: { x: hx + hr * 0.5, y: hy - hr * 0.1, r: hr * 1.35 } };
  }

  // ---------- necromancer (uncommon): a hooded grave-acolyte reading from an open tome, a bone wand spitting necrotic bolts
  //   T1 patched moss-black robe, rope belt, a leather tome, a plain bone wand with a green ember
  //   T2 deep-green robe with a bone-bead stole, a bone half-mask, a skull pauldron, an iron-clasped tome, the wand capped with a tiny skull
  //   T3 black-green vestments with glowing hem runes, a fan of finger bones behind the cowl, a floating tome shedding pages, a skull familiar ----------
  function necroAdept(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const h = Math.round(22 * K), u = h / 16;
    const f = frame(h * 2.7, h * 2.3), P = f.P, g = f.g, R = A.rng(131 + tier * 7 + (pose.walk || 0) + (pose.shoot ? 40 : 0) + (pose.atk || 0) * 11), Rs = A.rng(131 + tier * 7), glows = [];
    const cx = Math.round(f.c.width / 2 - u * 1.5), fy = Math.round(h * 2.0);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.45 * u;
    const cast = !!pose.shoot, up = pose.atk === 1, down = pose.atk === 2;
    const robe = t3 ? '#142a2e' : t2 ? '#1f3c40' : '#3a3230', robeL = shade(robe, 0.3), robeD = shade(robe, -0.5), cuff = t2 ? '#bfae84' : '#5e4e38';
    const trim = t3 ? '#3e6a34' : '#bfae84', skinC = '#b4ad9c';
    const tTop = fy - 10.6 * u - bob, hr = 2.05 * u, hx = cx + 1.2 * u + (cast ? 0.5 * u : 0), hy = tTop - hr * 0.55;
    // T3: a skull familiar bobbing behind the shoulder, trailing green flame
    const fam = t3 ? [cx - 3.4 * u, tTop - 5.6 * u + Math.sin(ph * 1.57) * 0.7 * u] : null;
    if (fam) { for (let k = 0; k < 4; k++) P.l(fam[0] - 1.1 * u + k * 0.5 * u, fam[1] + 0.9 * u, fam[0] - 2 * u + k * 0.45 * u - sw * 0.4 * u, fam[1] + 3 * u + (k % 2) * u, Math.max(1, 0.6 * u), k % 2 ? NECRO : '#3ab82a');
      P.e(fam[0], fam[1], 1.5 * u, 1.35 * u, BONE); P.r(fam[0] - 0.8 * u, fam[1] + 0.6 * u, 1.7 * u, 0.8 * u, shade(BONE, -0.25)); P.e(fam[0] - 0.4 * u, fam[1] - 0.5 * u, 0.5 * u, 0.4 * u, shade(BONE, 0.2)); }
    // the cloak hanging behind
    P.p([[cx - 2 * u, tTop + 0.4 * u], [cx + 1 * u, tTop + 0.4 * u], [cx - 2.6 * u, fy - 0.6 * u], [cx - 4.2 * u + sw * 0.6 * u, fy - 0.2 * u], [cx - 5.4 * u + sw * 0.8 * u, fy - 1.8 * u], [cx - 5 * u, fy - 5 * u], [cx - 3.4 * u, tTop + 2.6 * u]], robeD);
    for (let k = 0; k < 4; k++) P.l(cx - 4.9 * u + k * 0.9 * u + sw * 0.6 * u, fy - 2.2 * u, cx - 5.2 * u + k * 0.9 * u + sw * 0.9 * u, fy - 0.5 * u - (k % 2) * 0.6 * u, 1, shade(robeD, -0.35)); // tattered edge
    // back arm + the tome (open against the hip; T3: floating free, pages drifting off)
    const bHand = cast ? [cx - 1.4 * u, tTop + 4.4 * u] : up ? [cx - 2.4 * u, tTop + 3.6 * u] : [cx - 2.4 * u - sw * 0.5 * u, tTop + 5.2 * u];
    P.l(cx - 1.4 * u, tTop + 1.2 * u, bHand[0], bHand[1], 1.5 * u, robeD);
    const tb = t3 ? [cx - 4.6 * u, tTop + 5.4 * u - Math.cos(ph * 1.57) * 0.5 * u] : [bHand[0] - 0.8 * u, bHand[1] - 0.2 * u], cov = t3 ? '#1e3424' : t2 ? '#3a2418' : '#5a3a22';
    P.r(tb[0] - 1.9 * u, tb[1] - 1.35 * u, 3.8 * u, 2.7 * u, cov);
    P.r(tb[0] - 1.6 * u, tb[1] - 1.1 * u, 1.5 * u, 2.15 * u, '#e8dcc0'); P.r(tb[0] + 0.15 * u, tb[1] - 1.1 * u, 1.5 * u, 2.15 * u, '#d2c6a8'); // pages
    P.l(tb[0], tb[1] - 1.2 * u, tb[0], tb[1] + 1.1 * u, 1, shade(cov, -0.4)); // the crease
    for (let k = 0; k < 3; k++) { P.px(tb[0] - 1.3 * u + k * 0.35 * u, tb[1] - 0.6 * u + k * 0.45 * u, '#6a5a48'); P.px(tb[0] + 0.5 * u + k * 0.3 * u, tb[1] - 0.7 * u + k * 0.45 * u, '#6a5a48'); } // scrawl
    if (t2) { P.r(tb[0] - 2.1 * u, tb[1] - 0.3 * u, 0.7 * u, 0.7 * u, IRON); P.r(tb[0] + 1.5 * u, tb[1] - 0.3 * u, 0.7 * u, 0.7 * u, IRON); } // iron clasps
    if (t3) { glows.push([tb[0] - 0.8 * u, tb[1] - 0.2 * u, NECRO], [tb[0] + 0.9 * u, tb[1] + 0.2 * u, NECRO]);
      for (let k = 0; k < 2; k++) P.r(tb[0] - 2.8 * u - k * 1.5 * u, tb[1] - 1.8 * u - k * 1.2 * u + sw * 0.4 * u, 1.1 * u, 1.3 * u, k ? '#c8bc9e' : '#e0d4b8'); } // loose pages drift away
    else P.e(bHand[0], bHand[1] + 0.3 * u, 0.7 * u, 0.6 * u, t2 ? '#c8c0ac' : skinC);
    // the robe, flaring to the ground
    const flare = sw * 0.5 * u;
    P.p([[cx - 2.2 * u, tTop], [cx + 2.4 * u, tTop], [cx + 3.4 * u + flare, fy - 0.4 * u], [cx - 3.4 * u - flare, fy - 0.4 * u]], robe);
    P.p([[cx + 0.4 * u, tTop + 1.4 * u], [cx + 1.9 * u, tTop + 1.4 * u], [cx + 2.7 * u + flare, fy - 0.4 * u], [cx + 0.6 * u, fy - 0.4 * u]], robeL); // the lit front panel
    P.l(cx + 0.5 * u, tTop + 2 * u, cx + 0.3 * u, fy - 0.6 * u, 1, robeD); P.l(cx - 1.5 * u, tTop + 3 * u, cx - 2 * u - flare * 0.5, fy - 0.6 * u, 1, robeD); // folds
    for (let k = 0; k < 5; k++) P.r(cx - 3.2 * u + k * 1.5 * u, fy - 1.1 * u, Math.max(1, 0.6 * u), 0.7 * u, '#0c140e'); // ragged hem
    if (!t2) for (let k = 0; k < 2; k++) { const x0 = cx - 2.2 * u + Rs() * 3 * u, y0 = tTop + 4.4 * u + Rs() * 3.6 * u; P.r(x0, y0, 1.4 * u, 1.2 * u, '#4a443a'); P.px(x0, y0, '#2a261e'); } // patches
    if (t2) P.r(cx - 3.2 * u - flare, fy - 2.4 * u, 6.6 * u + flare * 2, Math.max(1, 0.55 * u), trim); // hem band
    if (t3) for (let k = 0; k < 4; k++) glows.push([cx - 2.6 * u + k * 1.7 * u, fy - 3.3 * u, NECRO]);
    // belt: rope (T1), pouch and a dangling finger bone (T2), a skull buckle (T3)
    P.r(cx - 2.4 * u, tTop + 3.9 * u, 4.9 * u, 0.85 * u, t2 ? '#2a1e16' : '#7a6a48');
    if (t3) { P.e(cx + 0.5 * u, tTop + 4.3 * u, 0.9 * u, 0.85 * u, BONE); P.px(cx + 0.2 * u, tTop + 4.2 * u, '#0c080a'); P.px(cx + 0.8 * u, tTop + 4.2 * u, '#0c080a'); }
    else if (t2) { P.r(cx - 1.7 * u, tTop + 4.6 * u, 1.3 * u, 1.4 * u, '#4a3224'); P.l(cx + 1.2 * u, tTop + 4.7 * u, cx + 1.4 * u, tTop + 6.6 * u, 1, BONE); P.px(cx + 1.5 * u, tTop + 6.9 * u, BONE); }
    else P.l(cx + 0.8 * u, tTop + 4.6 * u, cx + 1.1 * u, tTop + 6.8 * u, 1, '#7a6a48');
    if (t2) for (let k = 0; k < 6; k++) P.px(cx - 1.8 * u + k * 0.75 * u, tTop + 0.9 * u + Math.sin(k / 5 * Math.PI) * 1.6 * u, k % 2 ? BONE : '#3a2a22'); // a stole of bone beads
    // the cowl, peaked at the back (T3: a fan of finger bones rising behind it)
    if (t3) for (let k = 0; k < 5; k++) { const a = -2.95 + k * 0.34; P.l(hx - 0.7 * u, hy + 0.5 * u, hx - 0.7 * u + Math.cos(a) * 3.6 * u, hy + 0.5 * u + Math.sin(a) * 3.6 * u, Math.max(1, 0.55 * u), k % 2 ? BONE : shade(BONE, -0.2)); }
    P.p([[hx - hr * 1.4, hy + hr * 1.2], [hx - hr * 1.5, hy - hr * 0.2], [hx - hr * 0.9, hy - hr * 1.3], [hx + hr * 0.2, hy - hr * 1.55], [hx + hr * 1.15, hy - hr * 0.7], [hx + hr * 1.35, hy + hr * 0.6], [hx + hr * 0.9, hy + hr * 1.3]], robe);
    P.p([[hx - hr * 1.5, hy - hr * 0.2], [hx - hr * 2.3, hy + hr * 0.5 + sw * 0.2 * u], [hx - hr * 1.3, hy + hr * 0.9]], robeD); // the peak hangs behind
    P.l(hx - hr * 0.7, hy - hr * 1.15, hx + hr * 0.6, hy - hr * 1.25, 1, robeL); // lit rim of the cowl
    // the face in its shadow: a gaunt pale jaw (T1), a bone half-mask (T2), only eyes in the dark (T3)
    P.e(hx + hr * 0.35, hy + hr * 0.05, hr * 0.85, hr * 0.95, '#0a080c');
    if (!t3) P.p([[hx - hr * 0.1, hy + hr * 0.35], [hx + hr * 0.95, hy + hr * 0.3], [hx + hr * 0.75, hy + hr * 0.95], [hx + hr * 0.15, hy + hr * 0.9]], t2 ? BONE : skinC);
    if (t2 && !t3) { P.px(hx + hr * 0.3, hy + hr * 0.62, '#2a2024'); P.px(hx + hr * 0.62, hy + hr * 0.62, '#2a2024'); }
    if (t2) { P.e(cx + 2.1 * u, tTop + 0.5 * u, 1.35 * u, 1.15 * u, BONE); P.e(cx + 1.8 * u, tTop + 0.1 * u, 0.6 * u, 0.4 * u, shade(BONE, 0.2)); P.px(cx + 1.8 * u, tTop + 0.5 * u, '#0c080a'); P.px(cx + 2.5 * u, tTop + 0.5 * u, '#0c080a'); } // skull pauldron
    // front arm + the bone wand (0 = pointing ahead)
    const a = cast ? -0.12 : up ? -1.95 : down ? 0.75 : -0.7 + sw * 0.15;
    const sx = cx + 1.8 * u, sy = tTop + 1.3 * u, el = cast ? [sx + 2.4 * u, sy + 0.8 * u] : up ? [sx + 1.2 * u, sy - 1.4 * u] : [sx + 1.2 * u, sy + 2.2 * u];
    const hd = cast ? [el[0] + 2.4 * u, el[1] - 0.2 * u] : up ? [el[0] + 0.4 * u, el[1] - 2.2 * u] : down ? [el[0] + 2 * u, el[1] + 1.2 * u] : [el[0] + 1.6 * u, el[1] + 0.4 * u];
    P.l(sx, sy, el[0], el[1], 1.7 * u, robe); P.l(el[0], el[1], hd[0], hd[1], 1.5 * u, robe); P.l(el[0], el[1], hd[0], hd[1], 1, robeL); // sleeve (a lit crease along it)
    P.e(hd[0] - (hd[0] - el[0]) * 0.18, hd[1] - (hd[1] - el[1]) * 0.18, 0.85 * u, 0.85 * u, cuff); // the cuff
    P.e(hd[0], hd[1], 0.7 * u, 0.7 * u, t2 ? '#c8c0ac' : skinC); // the bony hand
    let ember = null;
    if (!pose.unarmed) {
      const L = t3 ? 5.2 : 4.4, dx = Math.cos(a), dy = Math.sin(a), tip = [hd[0] + dx * L * u, hd[1] + dy * L * u];
      P.l(hd[0] - dx * 0.8 * u, hd[1] - dy * 0.8 * u, tip[0], tip[1], Math.max(1, 0.75 * u), BONE);
      P.e(hd[0] + dx * 1.7 * u, hd[1] + dy * 1.7 * u, 0.45 * u, 0.45 * u, shade(BONE, -0.25)); // a knuckle in the wand
      if (t2) { P.e(tip[0], tip[1], 1 * u, 0.9 * u, BONE); P.px(tip[0] - 0.3 * u, tip[1] - 0.1 * u, '#0c080a'); P.px(tip[0] + 0.3 * u, tip[1] - 0.1 * u, '#0c080a'); } // a tiny skull cap
      if (t3) for (const s of [-1, 1]) P.l(tip[0], tip[1], tip[0] + dx * 1.3 * u - dy * s * 1 * u, tip[1] + dy * 1.3 * u + dx * s * 1 * u, 1, BONE); // finger bones cupping the ember
      ember = [tip[0] + dx * (t3 ? 1.3 : 0.8) * u, tip[1] + dy * (t3 ? 1.3 : 0.8) * u];
    }
    A.finish(f.c, { seed: 133 + tier + (pose.walk || 0), noise: 0.1 });
    if (t2) { glow(g, hx + hr * 0.2, hy - hr * 0.05, NECRO, false); glow(g, hx + hr * 0.8, hy - hr * 0.05, shade(NECRO, -0.15), false); }
    else { dot(g, hx + hr * 0.2, hy - hr * 0.05, '#a8ff8a'); dot(g, hx + hr * 0.75, hy - hr * 0.05, '#7ad86a'); }
    if (ember) { glow(g, ember[0], ember[1], NECRO, cast || t3); if (cast || up || down) for (let k = 0; k < (t3 ? 9 : 6); k++) dot(g, ember[0] + (R() - 0.5) * 4 * u, ember[1] + (R() - 0.5) * 4 * u, k % 3 ? NECRO : '#e8ffd8'); }
    if (fam) { glow(g, fam[0] - 0.4 * u, fam[1] - 0.1 * u, NECRO, false); glow(g, fam[0] + 0.5 * u, fam[1] - 0.1 * u, NECRO, false); }
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    if (down) for (let k = 0; k < 7; k++) dot(g, cx + 5 * u + (R() - 0.5) * 6 * u, fy - R() * 2 * u, k % 2 ? NECRO : '#3ab82a'); // the ground stirs
    motes(g, R, t3 ? 8 : t2 ? 4 : 2, cx - 4 * u, tTop - 2 * u, 9 * u, 12 * u, NECRO);
    return { c: f.c, ax: cx, ay: fy, h, face: { x: hx + hr * 0.45, y: hy + hr * 0.1, r: hr * 1.4 } };
  }

  // ---------- death knight (epic): a skeletal champion in black plate with a runic greatsword. A hybrid: it hurls necrotic
  // orbs while foes are far and cleaves two-handed once one closes in (the Solar's mechanic)
  //   T1 dented grave-iron, a battered kettle helm on a bare skull, a ragged grey cloak, a notched rune-sword with two dim runes
  //   T2 black plate edged in bone, a horned great helm with a glowing slit, a blood-red cloak, spiked pauldrons, a brighter rune-blade
  //   T3 frost-rimed black plate seamed with runes, a horned helm crowned in frost-iron, a skull pauldron, a long blade wreathed in cold ----------
  function deathKnight(pose, tier) {
    const t2 = tier >= 2, t3 = tier >= 3;
    const h = Math.round((t3 ? 25 : 24) * K), u = h / 16;
    const f = frame(h * 3.2, h * 2.5), P = f.P, g = f.g, R = A.rng(151 + tier * 9 + (pose.walk || 0) + (pose.atk || 0) * 5 + (pose.shoot ? 3 : 0)), Rs = A.rng(151 + tier * 9), glows = [], motesAt = [];
    const cx = Math.round(f.c.width * 0.42), fy = Math.round(h * 2.2);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.4 * u;
    const cast = !!pose.shoot, wind = pose.atk === 1, cleave = pose.atk === 2;
    const RUNE = '#7ae8ff';
    const plate = t3 ? '#232a40' : t2 ? '#2c303c' : '#55575e', plateL = t3 ? '#6a7c9e' : t2 ? '#6e7890' : '#8e9098', plateD = shade(plate, -0.42);
    const trimC = t3 ? '#9adcf0' : t2 ? BONE : '#6a5a48', cloak = t3 ? '#1a1428' : t2 ? '#5a1418' : '#3e3a3c', cloakD = shade(cloak, -0.4);
    const hip = fy - 7.2 * u - bob, shY = fy - 12.8 * u - bob, hr = 1.95 * u;
    const lean = cleave ? 0.9 * u : wind ? -0.5 * u : cast ? 0.4 * u : 0, tx0 = cx + lean, hx = cx + 0.9 * u + lean, hy = shY - 1.9 * u;
    // where the sword is gripped and which way it points (0 = straight ahead)
    const grip = cast ? [tx0 + 1.9 * u, shY + 2.6 * u] : wind ? [tx0 + 1.2 * u, shY - 3.2 * u] : cleave ? [tx0 + 4.4 * u, shY + 2.6 * u] : [tx0 + 2.7 * u, hip - 1.6 * u + sw * 0.2 * u];
    const sa = cast ? -2.25 : wind ? -2.35 : cleave ? 0.3 : 0.95 + sw * 0.04, L = (t3 ? 13.5 : t2 ? 12.2 : 11) * u;
    const drawSword = () => { if (pose.unarmed) return;
      const dx = Math.cos(sa), dy = Math.sin(sa), nx = -dy, ny = dx, at = (l, s = 0) => [grip[0] + dx * l + nx * s, grip[1] + dy * l + ny * s];
      const guardC = t3 ? '#9adcf0' : t2 ? BONE : '#5a5c62', pm = at(-2.6 * u);
      P.l(pm[0], pm[1], grip[0], grip[1], Math.max(1, 0.8 * u), '#2a1c16'); P.e(pm[0], pm[1], 0.65 * u, 0.65 * u, guardC); // the long grip and its pommel
      const g0 = at(0.6 * u, -2.1 * u), g1 = at(0.6 * u, 2.1 * u); P.l(g0[0], g0[1], g1[0], g1[1], Math.max(1, 0.8 * u), guardC); // crossguard
      if (t2) { P.l(g0[0], g0[1], ...at(-0.5 * u, -2.7 * u), 1, guardC); P.l(g1[0], g1[1], ...at(-0.5 * u, 2.7 * u), 1, guardC); } // its quillons sweep back
      const bw = (t3 ? 0.95 : 0.85) * u, steel = t3 ? '#2e3444' : t2 ? '#3a3e4a' : '#5e6068';
      P.p([at(1 * u, -bw), at(L - 2 * u, -bw * 0.8), at(L), at(L - 2 * u, bw * 0.8), at(1 * u, bw)], steel);
      P.l(...at(1.2 * u, -bw * 0.7), ...at(L - 1.2 * u, -bw * 0.25), 1, t3 ? '#c8f0ff' : '#a8aeb8'); // the honed edge catches the light
      P.l(...at(1.6 * u, 0), ...at(L - 2.8 * u, 0), 1, shade(steel, -0.5)); // fuller
      if (!t2) { P.px(...at(L * 0.55, bw * 0.9), '#2a2a30'); P.px(...at(L * 0.72, -bw * 0.9), '#2a2a30'); } // notches
      const nr = t3 ? 5 : t2 ? 3 : 2; for (let k = 0; k < nr; k++) glows.push([...at(2.6 * u + k * (L - 5 * u) / Math.max(1, nr - 1), 0), RUNE, t3 && k % 2 === 0]);
      if (t3) for (let k = 0; k < 6; k++) motesAt.push(at(2 * u + R() * (L - 3 * u), (R() - 0.5) * 4 * u));
    };
    // the cloak, behind everything
    P.p([[tx0 - 1.8 * u, shY], [tx0 + 1.2 * u, shY + 0.3 * u], [cx - 2.4 * u, fy - 2.4 * u], [cx - 3.6 * u + sw * 0.6 * u, fy - 0.8 * u], [cx - 5 * u + sw * u, fy - 1.8 * u], [cx - 5.6 * u + sw * u, fy - 4.6 * u], [tx0 - 3.8 * u, shY + 3 * u]], cloak);
    for (let k = 0; k < 4; k++) { const x0 = cx - 5 * u + k * 0.8 * u + sw * u, y0 = fy - 2.1 * u - (k % 2) * 0.8 * u; P.l(x0, y0, x0 - 0.3 * u, y0 + 1.3 * u, 1, cloakD); } // tattered hem
    P.l(tx0 - 2 * u, shY + 1 * u, cx - 4.4 * u, fy - 3 * u, 1, cloakD); P.l(tx0 - 1 * u, shY + 1.4 * u, cx - 3 * u, fy - 2.6 * u, 1, shade(cloak, 0.15)); // folds
    if (t3) for (let k = 0; k < 3; k++) glows.push([cx - 4.9 * u + k * 1.1 * u + sw * u, fy - 2.9 * u, RUNE]);
    // casting: the far arm reaches forward past the chest, a necrotic orb swirling in its palm
    let orb = null;
    if (cast) { const bs = [tx0 - 1.2 * u, shY + 0.7 * u], be = [tx0 + 2.4 * u, shY + 1.6 * u], bh = [tx0 + 6 * u, shY + 1.2 * u];
      P.l(bs[0], bs[1], be[0], be[1], 1.6 * u, plateD); P.l(be[0], be[1], bh[0], bh[1], 1.5 * u, plateD); P.e(bh[0], bh[1], 0.9 * u, 0.85 * u, shade(plateD, 0.15));
      orb = [bh[0] + 1.6 * u, bh[1] - 0.4 * u]; P.e(orb[0], orb[1], 1.7 * u, 1.7 * u, '#1e5a2a'); P.e(orb[0], orb[1], 1.15 * u, 1.15 * u, '#3ab84a'); }
    // legs: plated cuisses, knee cops, greaves, pointed sabatons
    const leg = (o, back) => { const col = back ? plateD : plate, kx = cx + o, ky = hip + 3.6 * u, fx = cx + o * 1.25 - (back ? 0.4 * u : 0);
      P.l(cx + (back ? -0.6 : 0.6) * u, hip + 0.4 * u, kx, ky, 2.3 * u, col); P.l(kx, ky, fx, fy - 1.2 * u, 1.9 * u, col);
      P.e(kx + 0.3 * u, ky, 1.15 * u, 1.05 * u, back ? shade(plateD, 0.1) : plateL);
      P.p([[fx - 1.2 * u, fy - 1.7 * u], [fx + 1.8 * u, fy - 1.2 * u], [fx + 2.3 * u, fy], [fx - 1.2 * u, fy]], back ? shade(plateD, -0.2) : plateD);
      if (!back) { P.l(kx - 0.6 * u, ky + 1 * u, fx - 0.5 * u, fy - 1.9 * u, 1, plateL); if (t2) P.px(kx + 1 * u, ky - 0.7 * u, trimC); if (t3) glows.push([kx + 0.3 * u, ky, RUNE]); } };
    leg(-(1.6 * sw + 0.6) * u, true);
    leg((1.6 * sw + 0.6) * u, false);
    // faulds, then the breastplate (broad at the chest, nipped at the waist)
    P.p([[tx0 - 2.6 * u, hip - 1 * u], [tx0 + 2.8 * u, hip - 1 * u], [tx0 + 3.1 * u, hip + 1.9 * u], [tx0 - 2.9 * u, hip + 1.9 * u]], plateD);
    for (let k = 0; k < 3; k++) P.l(tx0 - 2.3 * u + k * 1.9 * u, hip - 0.6 * u, tx0 - 2.4 * u + k * 1.95 * u, hip + 1.7 * u, 1, shade(plateD, -0.35));
    if (t2) P.l(tx0 - 2.8 * u, hip + 1.8 * u, tx0 + 3 * u, hip + 1.8 * u, 1, trimC);
    P.p([[tx0 - 2.6 * u, shY - 0.2 * u], [tx0 + 2.6 * u, shY - 0.4 * u], [tx0 + 3.1 * u, shY + 2.6 * u], [tx0 + 2.2 * u, hip - 0.8 * u], [tx0 - 2.2 * u, hip - 0.8 * u], [tx0 - 2.9 * u, shY + 2.4 * u]], plate);
    P.p([[tx0 + 0.4 * u, shY + 0.2 * u], [tx0 + 2.4 * u, shY], [tx0 + 2.8 * u, shY + 2.4 * u], [tx0 + 1.8 * u, hip - 1.2 * u], [tx0 + 0.6 * u, hip - 1.2 * u]], plateL); // its lit half
    P.l(tx0 + 0.4 * u, shY + 0.4 * u, tx0 + 0.5 * u, hip - 1 * u, 1, plateD); // centre ridge
    P.l(tx0 - 2.2 * u, shY + 2.6 * u, tx0 + 2.6 * u, shY + 2.4 * u, 1, plateD); // the plate's lower lame
    P.r(tx0 - 2.3 * u, hip - 1.3 * u, 4.8 * u, 0.8 * u, t2 ? '#1a1418' : '#3a2a20'); if (t2) P.e(tx0 + 0.6 * u, hip - 0.9 * u, 0.6 * u, 0.5 * u, trimC); // belt + buckle
    if (!t2) { for (let k = 0; k < 4; k++) P.px(tx0 - 2 * u + Rs() * 4.4 * u, shY + 0.6 * u + Rs() * 4 * u, k % 2 ? RUST : '#2a2a30');
      P.r(tx0 - 1.7 * u, shY + 2.9 * u, 1.6 * u, 1.5 * u, '#0c080a'); P.px(tx0 - 1.3 * u, shY + 3.2 * u, BONE); P.px(tx0 - 1.3 * u, shY + 3.9 * u, BONE); } // rust, and ribs through a broken plate
    if (t2) P.l(tx0 - 2.6 * u, shY - 0.1 * u, tx0 + 2.6 * u, shY - 0.3 * u, 1, trimC); // bone-edged collar
    if (t3) glows.push([tx0 + 1.3 * u, shY + 1.1 * u, RUNE], [tx0 + 1.5 * u, shY + 3.4 * u, RUNE], [tx0 - 1 * u, shY + 2 * u, RUNE]);
    // a wound-up sword passes behind the head; otherwise it's carried in front
    if (wind || cast) drawSword();
    // the skull, under its helm
    P.e(hx + 0.2 * u, hy, hr * 1.05, hr * 1.1, BONE); P.r(hx - 0.2 * u, hy + hr * 0.5, hr * 1.3, hr * 0.55, shade(BONE, -0.2));
    P.e(hx + hr * 0.45, hy - hr * 0.05, hr * 0.34, hr * 0.34, '#0a0608'); P.px(hx + hr * 0.95, hy + hr * 0.3, '#0a0608');
    for (let k = 0; k < 3; k++) P.px(hx + hr * 0.1 + k * hr * 0.35, hy + hr * 0.78, '#f4ead4');
    if (t2) { // a horned great helm with a visor slit and a breathing slot
      P.p([[hx - hr * 1.2, hy + hr * 0.9], [hx - hr * 1.25, hy - hr * 0.6], [hx - hr * 0.4, hy - hr * 1.35], [hx + hr * 0.9, hy - hr * 1.15], [hx + hr * 1.3, hy - hr * 0.2], [hx + hr * 1.25, hy + hr * 1.0], [hx + hr * 0.2, hy + hr * 1.2]], plate);
      P.l(hx - hr * 0.9, hy - hr * 0.9, hx + hr * 0.8, hy - hr * 1.0, 1, plateL); P.l(hx - hr * 1.1, hy - hr * 0.3, hx - hr * 1.1, hy + hr * 0.7, 1, plateD);
      P.r(hx + hr * 0.05, hy - hr * 0.25, hr * 1.25, Math.max(1, hr * 0.38), '#05040a'); P.l(hx + hr * 0.55, hy + hr * 0.25, hx + hr * 0.55, hy + hr * 0.95, 1, '#05040a');
      const hornC = t3 ? '#d4dce4' : '#2a2226', hornD = shade(hornC, -0.25);
      P.p([[hx - hr * 0.5, hy - hr * 1.1], [hx - hr * 1.7, hy - hr * 2.0], [hx - hr * 2.7, hy - hr * (t3 ? 3.8 : 2.9)], [hx - hr * 1.9, hy - hr * 1.9], [hx - hr * 0.9, hy - hr * 0.7]], hornC);
      P.p([[hx + hr * 0.4, hy - hr * 1.2], [hx + hr * 0.3, hy - hr * 2.2], [hx - hr * 0.2, hy - hr * (t3 ? 3.5 : 2.8)], [hx + hr * 0.9, hy - hr * 2.1], [hx + hr * 1.0, hy - hr * 1.0]], hornD);
      if (t3) { P.r(hx - hr * 1.1, hy - hr * 1.4, hr * 2.3, Math.max(1, hr * 0.38), '#9adcf0'); for (let k = 0; k < 3; k++) P.p([[hx - hr * 0.8 + k * hr * 0.7, hy - hr * 1.35], [hx - hr * 0.6 + k * hr * 0.7, hy - hr * 2.1], [hx - hr * 0.35 + k * hr * 0.7, hy - hr * 1.35]], '#9adcf0'); } // a crown of frost-iron points
    } else { // a battered open kettle helm, the grinning skull under its brim
      P.p([[hx - hr * 1.15, hy - hr * 0.25], [hx - hr * 0.6, hy - hr * 1.35], [hx + hr * 0.8, hy - hr * 1.3], [hx + hr * 1.2, hy - hr * 0.35]], '#5a5c62');
      P.r(hx - hr * 1.6, hy - hr * 0.4, hr * 3.2, Math.max(1, hr * 0.38), '#4a4c52'); P.px(hx + hr * 0.1, hy - hr * 0.9, RUST); P.px(hx - hr * 0.6, hy - hr * 0.6, '#2a2a30');
    }
    // the near pauldron (T2 bone spikes, T3 a skull boss)
    const pdx = tx0 + 1.7 * u, pdy = shY + 0.3 * u;
    P.e(pdx, pdy, 1.9 * u, 1.45 * u, plate); P.e(pdx + 0.3 * u, pdy - 0.4 * u, 1.3 * u, 0.7 * u, plateL); P.l(pdx - 1.7 * u, pdy + 0.9 * u, pdx + 1.8 * u, pdy + 0.7 * u, 1, plateD);
    if (t2) for (let k = 0; k < 3; k++) P.p([[pdx - 1.1 * u + k * 1 * u, pdy - 1.1 * u], [pdx - 1.5 * u + k * 1 * u, pdy - 2.7 * u - (k === 1 ? 0.6 * u : 0)], [pdx - 0.6 * u + k * 1 * u, pdy - 1.2 * u]], t3 ? '#d4dce4' : BONE);
    if (t3) { P.e(pdx + 0.2 * u, pdy + 0.3 * u, 0.95 * u, 0.85 * u, BONE); P.px(pdx - 0.1 * u, pdy + 0.2 * u, '#0a0608'); P.px(pdx + 0.5 * u, pdy + 0.2 * u, '#0a0608'); }
    // arms on the hilt: the far one (darker) a hand-length down the grip, then the sword, then the near arm over it
    const nsh = [tx0 + 1.6 * u, shY + 0.8 * u], el = [(nsh[0] + grip[0]) / 2 + 0.5 * u, (nsh[1] + grip[1]) / 2 + 0.9 * u];
    if (!cast) { const dx = Math.cos(sa), dy = Math.sin(sa), g2 = [grip[0] - dx * 1.5 * u, grip[1] - dy * 1.5 * u], fs = [tx0 - 0.8 * u, shY + 0.9 * u], fe = [(fs[0] + g2[0]) / 2 + 0.2 * u, (fs[1] + g2[1]) / 2 + 1 * u];
      P.l(fs[0], fs[1], fe[0], fe[1], 1.5 * u, plateD); P.l(fe[0], fe[1], g2[0], g2[1], 1.4 * u, plateD); P.e(g2[0], g2[1], 0.85 * u, 0.85 * u, shade(plateD, 0.1)); }
    if (!wind && !cast) drawSword();
    P.l(nsh[0], nsh[1], el[0], el[1], 1.7 * u, plate); P.l(el[0], el[1], grip[0], grip[1], 1.6 * u, plateL); P.e(el[0], el[1], 0.9 * u, 0.85 * u, plateL); // rerebrace, couter, vambrace
    P.e(grip[0], grip[1], 0.95 * u, 0.95 * u, plate); P.px(grip[0] + 0.3 * u, grip[1] - 0.4 * u, plateL); // gauntlet
    A.finish(f.c, { seed: 157 + tier + (pose.walk || 0), noise: 0.08, outline: '#0a0810' });
    // eyes: cold fire in the sockets / behind the visor
    if (t2) { glow(g, hx + hr * 0.4, hy - hr * 0.1, RUNE, t3); glow(g, hx + hr * 1.0, hy - hr * 0.1, shade(RUNE, -0.2), false); } else glow(g, hx + hr * 0.45, hy - hr * 0.05, RUNE, false);
    for (const [gx, gy, gc, gb] of glows) glow(g, gx, gy, gc, !!gb);
    if (orb) { glow(g, orb[0], orb[1], NECRO, true); for (let k = 0; k < 8; k++) { const aa = R() * 6.283, rr = (1.6 + R() * 1.6) * u; dot(g, orb[0] + Math.cos(aa) * rr, orb[1] + Math.sin(aa) * rr, k % 3 ? NECRO : '#e8ffd8'); } }
    for (const [mx, my] of motesAt) dot(g, mx, my, R() < 0.5 ? '#e8faff' : RUNE);
    if (t3) motes(g, R, 6, hx - 3 * u, hy - 2 * u, 7 * u, 4 * u, '#d8f6ff'); // cold breath curling from the helm
    if (cleave) for (let k = 0; k < 5; k++) { const aa = -0.9 + k * 0.32; dot(g, grip[0] + Math.cos(aa) * L * 0.9, grip[1] + Math.sin(aa) * L * 0.9, k % 2 ? RUNE : '#ffffff'); } // the arc it cut
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas px from the feet
    const rl = (x, y) => [x - cx, y - fy], sdx = Math.cos(sa), sdy = Math.sin(sa), oL = (1.6 * sw + 0.6) * u;
    const lgJ = (o, back) => [rl(cx + (back ? -0.6 : 0.6) * u, hip + 0.4 * u), rl(cx + o, hip + 3.6 * u), rl(cx + o * 1.25 - (back ? 0.4 * u : 0), fy - 1.2 * u)];
    const [hipB, knB, ftB] = lgJ(-oL, true), [hipF, knF, ftF] = lgJ(oL, false);
    const g2 = [grip[0] - sdx * 1.5 * u, grip[1] - sdy * 1.5 * u], fs = [tx0 - 0.8 * u, shY + 0.9 * u], fe = [(fs[0] + g2[0]) / 2 + 0.2 * u, (fs[1] + g2[1]) / 2 + 1 * u];
    const far = cast ? [[tx0 - 1.2 * u, shY + 0.7 * u], [tx0 + 2.4 * u, shY + 1.6 * u], [tx0 + 6 * u, shY + 1.2 * u]] : [fs, fe, g2];
    const hornX = t2 ? [[...rl(hx - hr * 0.7, hy - hr * 1.0), ...rl(hx - hr * 2.5, hy - hr * (t3 ? 3.5 : 2.7)), hr * 0.45], [...rl(hx + hr * 0.6, hy - hr * 1.1), ...rl(hx - hr * 0.1, hy - hr * (t3 ? 3.3 : 2.6)), hr * 0.45]]
      : [[...rl(hx - hr * 1.5, hy - hr * 0.2), ...rl(hx + hr * 1.5, hy - hr * 0.2), hr * 0.3]];
    const joints = { neck: rl(tx0 + 0.4 * u, shY), pelvis: rl(tx0, hip), head: rl(hx + 0.2 * u, hy), hr: hr * 1.2, tw: 2.8 * u, aw: 0.85 * u, lw: 1.1 * u,
      shF: rl(...nsh), elF: rl(...el), haF: rl(...grip), ...(cast ? { shB: rl(...far[0]), elB: rl(...far[1]), haB: rl(...far[2]) } : {}), hipF, knF, ftF, hipB, knB, ftB, headX: hornX,
      wpn: pose.unarmed ? undefined : [...rl(grip[0] + sdx * 0.6 * u, grip[1] + sdy * 0.6 * u), ...rl(grip[0] + sdx * L, grip[1] + sdy * L), 0.8 * u], loose: true };
    return { c: f.c, ax: cx, ay: fy, h, face: { x: hx + hr * 0.6, y: hy, r: hr * 1.7 }, joints };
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
    P.p([[cx - 1.6 * u, shY - 0.6 * u], [cx + 1.4 * u, shY - 0.4 * u], [cx - 1 * u, bot - 1 * u], [cx - 3.6 * u + wave * 0.6 * u, bot + 1.2 * u], [cx - 5.8 * u + wave * u, bot - 0.4 * u], [cx - 5.6 * u + wave * 0.6 * u, bot - 5 * u], [cx - 4 * u, shY + 3 * u]], robeD);
    for (let k = 0; k < 4; k++) { const x0 = cx - 5.6 * u + k * 1.2 * u + wave * u, y0 = bot - 0.6 * u - (k % 2) * 0.6 * u; P.p([[x0, y0], [x0 + 1 * u, y0], [x0 + 0.2 * u - wave * 0.5 * u, y0 + (1.4 + (k % 3) * 0.6) * u]], shade(robeD, -0.2)); }
    if (t3) for (let k = 0; k < 3; k++) glows.push([cx - 5.6 * u + k * 1.5 * u + wave * u, bot - 2.4 * u, ICE]);
    // the staff, upright in the far hand (thrust up when it raises the dead)
    const lift = raise ? 2.8 * u : 0, sx = cx - 3.4 * u, sTop = shY - 7.4 * u - lift, sBot = bot + 1.4 * u - lift;
    P.l(sx, sBot, sx + 0.7 * u, sTop, Math.max(1.4, 0.95 * u), t2 ? '#d6caa8' : '#4e3c2a');
    if (!t2) { P.l(sx + 0.7 * u, sTop, sx - 0.7 * u, sTop - 1.8 * u, Math.max(1, 0.6 * u), '#4e3c2a'); P.l(sx + 0.7 * u, sTop, sx + 2.1 * u, sTop - 1.6 * u, Math.max(1, 0.6 * u), '#4e3c2a'); for (let k = 0; k < 3; k++) P.px(sx + 0.4 * u + k * 0.1 * u, sTop + (3 + k * 3) * u, '#2e2218'); } // gnarled tines, knots
    else { for (let k = 0; k < 3; k++) P.e(sx + 0.4 * u + k * 0.05 * u, sTop + (3.4 + k * 3.2) * u, 0.55 * u, 0.4 * u, boneS); // vertebrae knuckles down the shaft
      P.e(sx + 0.7 * u, sTop, 1.45 * u, 1.35 * u, bone); P.r(sx - 0.05 * u, sTop + 0.6 * u, 1.5 * u, 0.7 * u, boneS); P.e(sx + 0.35 * u, sTop - 0.1 * u, 0.35 * u, 0.4 * u, '#0c0a10'); P.e(sx + 1.05 * u, sTop - 0.1 * u, 0.3 * u, 0.38 * u, '#0c0a10');
      if (t3) for (const s of [-1, 1]) { P.l(sx + 0.7 * u, sTop - 0.7 * u, sx + 0.7 * u + s * 1.8 * u, sTop - 2.2 * u, Math.max(1, 0.65 * u), bone); P.l(sx + 0.7 * u + s * 1.8 * u, sTop - 2.2 * u, sx + 0.7 * u + s * 1.2 * u, sTop - 3.6 * u, Math.max(1, 0.55 * u), bone); } } // bone horns cradling the crystal
    const crys = [sx + 0.7 * u, sTop - (t3 ? 3 : t2 ? 2.4 : 1.8) * u];
    P.p([[crys[0], crys[1] - 1.7 * u], [crys[0] + 0.9 * u, crys[1] - 0.2 * u], [crys[0], crys[1] + 1.2 * u], [crys[0] - 0.9 * u, crys[1] - 0.2 * u]], '#6ac8ec');
    P.p([[crys[0], crys[1] - 1.7 * u], [crys[0] + 0.9 * u, crys[1] - 0.2 * u], [crys[0], crys[1] - 0.1 * u]], '#c8f4ff');
    // far arm on the staff
    sleeve([cx - 1.2 * u, shY + 0.8 * u], [cx - 2.6 * u, shY + 3.4 * u - lift * 0.5], [sx + 0.4 * u, shY + 4.8 * u - lift], robeD, false);
    P.e(sx + 0.45 * u, shY + 5 * u - lift, 0.8 * u, 0.75 * u, boneS); // its hand
    // the robe: long and flaring, falling to wisps that drift above the ground
    const hemL = cx - 3.9 * u - wave * 0.5 * u, hemR = cx + 3.8 * u + wave * 0.4 * u;
    P.p([[cx - 2.8 * u, shY], [cx + 2.8 * u, shY], [hemR, bot - 1 * u], [hemL, bot - 1 * u]], robe);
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
    if (t2) { P.p([[hx - hr * 1.9, hy + hr * 1.3], [hx - hr * 2.2, hy - hr * 0.8], [hx - hr * 1.3, hy - hr * 1.7], [hx - hr * 0.6, hy - hr * 0.2], [hx - hr * 0.2, hy + hr * 1.4]], robeD); P.l(hx - hr * 2.2, hy - hr * 0.8, hx - hr * 1.3, hy - hr * 1.7, 1, gold); } // the high collar
    // the phylactery: a gem in a gold cage on a chain
    for (let k = 0; k < 7; k++) P.px(cx - 0.8 * u + k * 0.55 * u, shY + 0.7 * u + Math.sin(k / 6 * Math.PI) * 1.8 * u, gold);
    const phy = [cx + 1 * u, shY + 3.2 * u];
    P.p([[phy[0], phy[1] - 1.7 * u], [phy[0] + 1.25 * u, phy[1]], [phy[0], phy[1] + 1.7 * u], [phy[0] - 1.25 * u, phy[1]]], goldD); P.e(phy[0], phy[1], 0.85 * u, 1.05 * u, PHY);
    // the skull: deep sockets, a hinged jaw, teeth; crowned
    P.e(hx, hy - hr * 0.1, hr * 1.05, hr * 1.0, bone); // cranium
    P.e(hx + hr * 0.2, hy - hr * 0.55, hr * 0.7, hr * 0.38, shade(bone, 0.12)); // its lit dome
    P.p([[hx - hr * 0.2, hy + hr * 0.45], [hx + hr * 1.0, hy + hr * 0.35], [hx + hr * 0.95, hy + hr * 0.75], [hx - hr * 0.1, hy + hr * 0.8]], boneS); // upper teeth row / maxilla
    P.r(hx - hr * 0.05, hy + hr * 0.78, hr * 1.0, Math.max(1, hr * 0.14), '#06040a'); // the gap at the jaw
    P.p([[hx - hr * 0.3, hy + hr * 0.95], [hx + hr * 0.9, hy + hr * 0.95], [hx + hr * 0.8, hy + hr * 1.45], [hx - hr * 0.05, hy + hr * 1.4]], boneS); // jaw
    for (let k = 0; k < 4; k++) { P.px(hx + hr * 0.05 + k * hr * 0.24, hy + hr * 0.62, '#faf2dc'); P.px(hx + hr * 0.1 + k * hr * 0.22, hy + hr * 1.05, '#faf2dc'); } // teeth
    P.e(hx + hr * 0.25, hy + hr * 0.0, hr * 0.4, hr * 0.42, '#06040a'); P.e(hx + hr * 0.88, hy + hr * 0.02, hr * 0.27, hr * 0.38, '#06040a'); // sockets
    P.p([[hx + hr * 0.62, hy + hr * 0.42], [hx + hr * 0.78, hy + hr * 0.2], [hx + hr * 0.86, hy + hr * 0.42]], '#06040a'); // nasal hole
    P.l(hx - hr * 0.85, hy + hr * 0.1, hx - hr * 0.45, hy + hr * 0.65, 1, boneD); P.l(hx - hr * 0.6, hy - hr * 0.6, hx - hr * 0.9, hy - hr * 0.1, 1, boneS); // cheek hollow, temple
    const crownC = t2 ? gold : '#707482', cY = hy - hr * 0.8;
    P.r(hx - hr * 1.0, cY, hr * 2.05, Math.max(1, hr * 0.42), crownC); P.l(hx - hr * 1.0, cY, hx + hr * 1.0, cY, 1, shade(crownC, 0.3));
    if (t2) for (let k = 0; k < 4; k++) P.p([[hx - hr * 0.95 + k * hr * 0.52, cY], [hx - hr * 0.72 + k * hr * 0.52, cY - hr * (t3 ? (k % 2 ? 1.2 : 1.9) : (k % 2 ? 0.75 : 1.2))], [hx - hr * 0.48 + k * hr * 0.52, cY]], k % 2 ? goldD : crownC);
    glows.push([hx + hr * 0.05, cY + hr * 0.2, t2 ? '#ff4a6a' : '#6a8aff']);
    // the near arm: a bell sleeve and a skeletal hand, casting
    const sh0 = [cx + 1.9 * u, shY + 0.9 * u];
    const wr = cast ? [cx + 7.4 * u, shY + 1.6 * u] : raise ? [cx + 4.2 * u, shY - 4.4 * u] : sweep ? [cx + 6.6 * u, shY + 5.2 * u] : [cx + 3.8 * u, shY + 5 * u + wave * 0.3 * u];
    const el = raise ? [cx + 3.8 * u, shY - 0.4 * u] : cast ? [cx + 4.4 * u, shY + 2.6 * u] : sweep ? [cx + 4.2 * u, shY + 3.4 * u] : [cx + 3.2 * u, shY + 3 * u];
    const da = sleeve(sh0, el, wr, robe, true);
    const hd = [wr[0] + Math.cos(da) * 0.9 * u, wr[1] + Math.sin(da) * 0.9 * u];
    P.e(hd[0], hd[1], 0.8 * u, 0.7 * u, bone);
    for (let k = 0; k < 4; k++) { const fa = da + (k - 1.5) * (cast ? 0.38 : raise ? 0.3 : 0.25) - (raise ? 0.2 : 0), l1 = 1.1 * u, l2 = 0.9 * u, m = [hd[0] + Math.cos(fa) * l1, hd[1] + Math.sin(fa) * l1];
      P.l(hd[0], hd[1], m[0], m[1], 1, k % 2 ? boneS : bone); P.l(m[0], m[1], m[0] + Math.cos(fa + (cast ? 0 : 0.6)) * l2, m[1] + Math.sin(fa + (cast ? 0 : 0.6)) * l2, 1, k % 2 ? boneS : bone); } // long jointed finger bones
    A.finish(f.c, { seed: 177 + tier + (pose.walk || 0), noise: 0.07, outline: '#08060e' });
    glow(g, hx + hr * 0.25, hy + hr * 0.02, ICE, true); glow(g, hx + hr * 0.88, hy + hr * 0.04, ICE, false); // eyes of cold light
    glow(g, phy[0], phy[1], PHY, true);
    for (let k = 0; k < (t3 ? 9 : t2 ? 6 : 3); k++) { const aa = R() * 6.283, rr = (1.6 + R() * 2.2) * u; dot(g, phy[0] + Math.cos(aa) * rr, phy[1] + Math.sin(aa) * rr, k % 2 ? PHY : '#ffe8ff'); } // it pulses
    glow(g, crys[0], crys[1] - 0.2 * u, ICE, t2);
    for (const [gx, gy, gc] of glows) glow(g, gx, gy, gc, false);
    if (t3) { for (let k = 0; k < 5; k++) { const fx2 = hx - hr * 0.8 + k * hr * 0.42, fh = (1.4 + R() * 2.2) * u; for (let q = 0; q < fh; q += 1) dot(g, fx2 + (R() - 0.5) * 1.4, cY - hr * 1.0 - q, q < fh * 0.55 ? ICE : '#e8fbff'); } // cold fire licks up from the crown
      for (let k = 0; k < 6; k++) { const aa = ph * 0.6 + k * 1.047, ox = cx + Math.cos(aa) * 7.4 * u, oy = shY + 5 * u + Math.sin(aa) * 2.2 * u; if (Math.sin(aa) > -0.2) glow(g, ox, oy, k % 2 ? ICE : PHY, false); } } // runes circling it
    if (cast || raise || sweep) { const c0 = [hd[0] + Math.cos(da) * 2.4 * u, hd[1] + Math.sin(da) * 2.4 * u], col = raise ? PHY : ICE; glow(g, c0[0], c0[1], col, true);
      for (let k = 0; k < (cast ? 14 : 10); k++) { const aa = R() * 6.283, rr = (1 + R() * 3.4) * u; dot(g, c0[0] + Math.cos(aa) * rr, c0[1] + Math.sin(aa) * rr, k % 3 ? col : '#ffffff'); } }
    motes(g, R, t3 ? 12 : t2 ? 7 : 4, cx - 6 * u, shY - 3 * u, 12 * u, 15 * u, ICE);
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas px from the feet; the robe folds for the legs, the staff hangs loose in the far hand
    const rl = (x, y) => [x - cx, y - fy], fhd = [sx + 0.45 * u, shY + 5 * u - lift], stTop = crys[1] - 1.2 * u;
    const joints = { neck: rl(cx + 0.6 * u, shY), pelvis: rl(cx, shY + 6.4 * u), head: rl(hx, hy - hr * 0.1), hr: hr * 1.15, tw: 2.1 * u, aw: 1.2 * u, robe: true,
      shF: rl(...sh0), elF: rl(...el), haF: rl(...hd), shB: rl(cx - 1.2 * u, shY + 0.8 * u), elB: rl(cx - 2.6 * u, shY + 3.4 * u - lift * 0.5), haB: rl(...fhd),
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
      0: { e: [93, 38], w: [72, 14], f: [[32, 6], [16, 26], [22, 46], [42, 58]], root: [64, 55] },
      1: { e: [95, 31], w: [76, 8], f: [[40, 6], [22, 13], [18, 30], [38, 48]], root: [64, 54] },
      2: { e: [76, 66], w: [58, 84], f: [[20, 92], [26, 106], [42, 112], [58, 104]], root: [72, 60] },
    };
    const hsz = () => (t3 ? 2.4 : t2 ? 3.6 : 5.4);
    function drawWing(dx, dy, far) {
      const d = WINGS[wing], o = (p) => [p[0] + dx, p[1] + dy], sh = o(SH), e = o(d.e), wr = o(d.w), fs = d.f.map(o), root = o(d.root);
      const bc = far ? boneF : bone, bs = far ? shade(boneF, -0.15) : boneS;
      // membrane on its own layer so rot holes never cut the body behind it
      const [mc, mg] = A.canvas(W, H), MP = A.pen(mg); mg.scale(k, k);
      const pts = [sh, e, wr];
      fs.forEach((p, i) => { pts.push(p); const nx = fs[i + 1] || root; pts.push(lerp(lerp(p, nx, 0.5), wr, t3 ? 0.24 : 0.32)); });
      pts.push(root);
      MP.p(pts, far ? memF : mem);
      const inner = [root, sh, e, lerp(wr, fs[fs.length - 1], 0.45)];
      MP.p(inner, shade(far ? memF : mem, -0.14)); // membrane nearest the body sits in shadow
      MP.l(e[0], e[1], lerp(fs[fs.length - 1], root, 0.5)[0], lerp(fs[fs.length - 1], root, 0.5)[1], 1, shade(far ? memF : mem, -0.3)); // fold
      for (let i = 0; i < (t3 ? 1 : t2 ? 4 : 8); i++) { const u1 = Rs(), u2 = Rs() * (1 - u1), q = [inner[0][0] * (1 - u1 - u2) + inner[2][0] * u1 + inner[3][0] * u2, inner[0][1] * (1 - u1 - u2) + inner[2][1] * u1 + inner[3][1] * u2];
        mg.clearRect(q[0], q[1], 1.5 + Rs() * hsz(), 1.2 + Rs() * hsz() * 0.7); }
      for (let i = 0; i < fs.length; i++) MP.l(wr[0], wr[1], (fs[i][0] + (fs[i + 1] || root)[0]) / 2, (fs[i][1] + (fs[i + 1] || root)[1]) / 2, 1, shade(far ? memF : mem, -0.25)); // membrane folds
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0;
      const holes = t3 ? 5 : t2 ? 14 : 30, hs = t3 ? 2.4 : t2 ? 3.6 : 5.4;
      for (let i = 0; i < holes; i++) { const hx = x0 + Rs() * bw, hy = y0 + Rs() * bh; mg.clearRect(hx, hy, 1.4 + Rs() * hs, 1.2 + Rs() * hs * 0.6); }
      // ragged trailing edge: bite notches near each scallop
      // ragged trailing edge: rot tears running from each scallop toward the wrist (long strips at T1, nicks at T3)
      mg.globalCompositeOperation = 'destination-out'; mg.lineCap = 'butt';
      fs.forEach((p, i) => { const nx = fs[i + 1] || root, m = lerp(lerp(p, nx, 0.5), wr, 0.28);
        for (let j = 0; j < (t3 ? 1 : t2 ? 2 : 3); j++) { const s = lerp(m, lerp(p, nx, 0.25 + j * 0.25), 0.5), e2 = lerp(s, wr, t3 ? 0.08 : t2 ? 0.22 : 0.42);
          mg.lineWidth = t3 ? 1.2 : 1.6 + Rs(); mg.beginPath(); mg.moveTo(s[0], s[1]); mg.lineTo(e2[0], e2[1]); mg.stroke(); } });
      mg.globalCompositeOperation = 'source-over';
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
    drawWing(14, -3, true);
    // ---- far legs ----
    const leg = (hip, knee, ank, col, w, claws) => {
      boneLimb(P, hip[0], hip[1], knee[0], knee[1], w, col); boneLimb(P, knee[0], knee[1], ank[0], ank[1], w * 0.8, col);
      for (let i = 0; i < 3; i++) { const tx = ank[0] + 1 + i * 2.2, ty = ank[1] + 5 - (i === 1 ? 0 : 1); P.l(ank[0], ank[1], tx, ty, 1.3, col); P.px(tx + 0.6, ty + 0.6, claws); }
    };
    leg([60, 64], [70 - sw * 3, 78], [62 - sw * 3, 90], boneF, 3, '#3a3028');
    leg([94, 60], [90 + sw * 3, 74], [98 + sw * 3, 86], boneF, 2.6, '#3a3028');
    // ---- tail: tapering vertebrae with dorsal barbs, swaying; a quarter longer than it was (DRAGON-TAILS), ending in bone ----
    const tailPt = (t) => [52 - t * 60, 66 + Math.sin(t * Math.PI * 0.9) * 10 - t * t * 15 + Math.sin(t * 5 + ph * 1.57 + wing) * 2.2 * t];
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
    P.p([spine(0.12), spine(0.5), spine(0.9), [86, 68], [80, 75], [68, 78], [59, 75]], hollow);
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
    for (let i = 0; i <= 9; i++) { const t = i / 9, [nx, ny] = neckPt(t); P.e(nx, ny, 3.2 - t * 0.9, 2.9 - t * 0.7, i % 2 ? bone : boneS);
      if (i % 2 === 1 && i < 9) P.p([[nx - 1.5, ny - 1.8], [nx - 2.6, ny - 5.6], [nx + 0.8, ny - 2]], t3 ? PLATE : boneS); }
    // ---- skull ----
    const hx = 122, hy = 30 + hb, hinge = [118, hy + 5], a = open ? 0.5 : 0;
    const rot = ([x, y]) => [hinge[0] + (x - hinge[0]) * Math.cos(a) - (y - hinge[1]) * Math.sin(a), hinge[1] + (x - hinge[0]) * Math.sin(a) + (y - hinge[1]) * Math.cos(a)];
    // horns (behind)
    const hornC = t3 ? '#2a2632' : boneS;
    curve(hx - 4, hy - 5, hx - 14, hy - 12, t2 ? hx - 22 : hx - 15, t2 ? hy - 22 : hy - 15, 3, hornC); // T1: snapped
    curve(hx - 1, hy - 6, hx - 8, hy - 14, hx - 10, hy - 20, 2.2, t3 ? PLATEL : bone);
    if (t3) { curve(hx + 3, hy - 6, hx - 1, hy - 13, hx - 1, hy - 17, 1.8, hornC); curve(hx - 6, hy - 1, hx - 16, hy - 2, hx - 22, hy - 7, 1.8, hornC); }
    // lower jaw (rotates open)
    const jaw = [[116, hy + 4], [145, hy + 7], [143, hy + 10], [121, hy + 11]].map(rot);
    P.p(jaw, boneS);
    for (let i = 0; i < 6; i++) { const b = rot([125 + i * 3, hy + 7.4]), tp = rot([126 + i * 3, hy + 5.6]); P.p([[b[0] - 0.8, b[1]], [tp[0], tp[1]], [b[0] + 0.9, b[1]]], '#f8f2e2'); }
    // cranium + snout
    P.p([[hx - 5, hy + 3], [hx - 14, hy + 5], [hx - 7, hy + 6]], boneS); P.p([[hx - 4, hy + 5], [hx - 12, hy + 10], [hx - 3, hy + 7]], boneS); // cheek spikes
    P.e(hx, hy, 8.4, 6.8, bone);
    P.p([[hx + 1, hy - 5], [hx + 14, hy - 3], [hx + 24, hy], [hx + 28, hy + 3.4], [hx + 26, hy + 6.4], [hx + 3, hy + 7]], bone);
    P.l(hx - 5, hy - 6, hx + 10, hy - 3.6, 2.8, boneS); // heavy brow ridge
    for (let i = 0; i < 6; i++) P.p([[hx + 6 + i * 3.1, hy + 6], [hx + 7 + i * 3.1, hy + 8.4], [hx + 8 + i * 3.1, hy + 6]], '#f8f2e2'); // upper teeth
    P.p([[hx + 22, hy + 5.6], [hx + 23.4, hy + 11], [hx + 25, hy + 5.6]], '#fffaf0'); // long front fang
    P.e(hx + 5, hy - 0.6, 3.8, 3, '#120a10'); // eye socket
    P.e(hx + 13, hy + 2.6, 3, 1.4, '#120a10'); // antorbital hole
    P.e(hx + 24, hy + 1.4, 1.3, 1, '#120a10'); // nostril
    P.e(hx - 3, hy + 2, 2, 1.8, '#120a10'); // temporal hole
    // ---- gear by tier ----
    if (!t2) { // T1: rotten burial shroud draped over the hips, a rag snagged on the horn
      for (let i = 0; i < 6; i++) { const x = 45 + i * 3.4, top = 60 - Math.sin(i / 5 * Math.PI) * 3, len = 9 + R() * 9; P.r(x, top, 3.2, len, i % 2 ? '#6e665a' : '#5a5248'); P.px(x + 1, top + len, '#5a5248'); }
      P.l(44, 60, 66, 58, 2, '#7a7264');
      P.p([[hx - 13, hy - 10], [hx - 9, hy - 9], [hx - 12, hy - 2], [hx - 14, hy - 4]], '#6e665a');
    } else if (!t3) { // T2: rusty chain wrapped through the ribs, iron collar with a broken dangling chain, banded horn
      for (let i = 0; i < 9; i++) { const p = lerp([60, 57], [84, 76], i / 8); P.e(p[0], p[1], i % 2 ? 1.4 : 2.2, i % 2 ? 1.1 : 1.6, i % 2 ? RUSTD : RUST); P.px(p[0] - 0.6, p[1] - 0.6, '#c88a54'); }
      const [cx, cy] = neckPt(0.2); P.e(cx, cy, 3.8, 4.6, IRON); P.e(cx, cy, 3.8, 1.3, shade(IRON, 0.25)); P.px(cx - 2, cy, '#c8ccd4'); P.px(cx + 2, cy, '#c8ccd4');
      collarAt = [cx, cy + 3.6]; // the broken chain dangling from the collar is a physics rope (SKD_CHAIN)
      P.l(hx - 11, hy - 10, hx - 9, hy - 13, 2.4, IRON);
    } else { // T3: black plate barding
      for (let i = 0; i <= 5; i++) { const [sx, sy] = spine(i / 5), [qx, qy] = spine(Math.min(1, i / 5 + 0.2));
        P.p([[sx - 3, sy + 1.5], [sx - 1, sy - 2.6], [qx + 1, qy - 2.4], [qx + 1, qy + 1.6]], PLATE);
        P.p([[sx - 1.2, sy - 2.2], [sx - 0.6, sy - 9 - Math.sin(i / 5 * Math.PI) * 3], [sx + 1.6, sy - 2.2]], i % 2 ? PLATE : '#3a3e4a');
        P.l(sx - 1, sy - 2.6, qx + 1, qy - 2.4, 0.9, PLATEL); if (i % 2) glows.push([sx + 0.5, sy, NECRO]); }
      const [cx, cy] = neckPt(0.15); P.e(cx, cy, 4.4, 5, PLATE); P.l(cx - 2.6, cy - 3.6, cx - 2.6, cy + 3.6, 0.9, PLATEL); glows.push([cx, cy, NECRO]); // gorget
      P.p([[hx - 10, hy - 3], [hx - 6, hy - 8], [hx + 6, hy - 7], [hx + 14, hy - 4], [hx + 3, hy - 3]], PLATE); // skull helm
      P.l(hx - 6, hy - 7.6, hx + 10, hy - 5.6, 0.9, PLATEL);
      for (let i = 0; i < 3; i++) P.p([[hx - 6 + i * 4, hy - 7.6], [hx - 7 + i * 4, hy - 12 + i], [hx - 3.6 + i * 4, hy - 7.4]], PLATE);
      glows.push([hx + 1, hy - 5.4, NECRO]);
    }
    // ---- near legs (dangling while it flies, pawing while it walks) ----
    leg([56, 67], [66 + sw * 3, 80], [58 + sw * 3, 92], bone, 3.4, '#2a2018');
    leg([90, 63], [86 - sw * 3, 77], [94 - sw * 3, 89], bone, 3, '#2a2018');
    drawWing(0, 0, false);
    g.restore();
    A.finish(f.c, { seed: 404 + tier * 11 + wing + ph, noise: 0.1, grad: 0.12 });
    // ---- glow pass (after finish so shading never dims it) ----
    const S = (x, y) => [x * k, y * k];
    for (const [x, y, c] of glows) glow(g, x * k, y * k, c, false);
    { const [ex, ey] = S(hx + 5, hy - 1); if (t2) glow(g, ex, ey, NECRO, true); else { dot(g, ex, ey, '#a8ff8a'); dot(g, ex + 1, ey, '#5ad83a'); }
      if (t3) for (let i = 0; i < 7; i++) dot(g, ex - 2 - i * 1.6 - R(), ey - 1 - i * 0.7 + (R() - 0.5) * 2, i % 2 ? NECRO : '#d8ffc8'); } // flame trail
    { const [cx, cy] = S(75, 71.4); glow(g, cx, cy, '#d8ffc8', true); }
    if (open) { const m = rot([140, hy + 6]); const [mx, my] = S(m[0], m[1] - 1); for (let i = 0; i < (wing ? 14 : 8); i++) dot(g, mx + R() * 16 * k, my + (R() - 0.5) * 8 * k, i % 3 ? NECRO : '#e8ffd8'); }
    motes(g, R, t3 ? 14 : t2 ? 7 : 3, 50 * k, 50 * k, 50 * k, 40 * k, NECRO);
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
      range: 13, speed: 19, aspd: 1.3, cost: 2, sprite: 'u_plague', weapon: 'club', infect: true, foot: [3, 'bare'], dmgType: 'poison', onHit: { status: 'poison', dur: 3, power: 1.5, chance: 0.5 },
      resist: { poison: 1 }, passive: 'u_plaguedeath', passiveDesc: 'Plague burst: when it dies it bursts into a poison cloud, poisoning every enemy close by.', biomes: ['caves', 'styx', 'throne'],
      ability: { id: 'u_miasma', mana: 55, name: 'Miasma', desc: 'Swings the censer, poisoning every enemy nearby.',
        up: ['T2: Bigger, longer-lasting cloud.', 'T3: The cloud also heals nearby undead allies.'] } },
    wraith: { name: 'Wraith', race: 'Undead', cls: 'brawler', rarity: 'epic', count: 1, hp: 115, atk: 12, armor: 12,
      range: 11, speed: 42, aspd: 1.0, cost: 4, sprite: 'u_wraith', weapon: 'fists', fly: true, hover: true, poise: 22, lifesteal: 0.3, resist: { poison: 1, frost: 0.5 },
      passive: 'u_ghostly', biomes: ['styx', 'caves', 'grotto'],
      ability: { id: 'u_drain', mana: 50, name: 'Soul Drain', desc: 'Tears at the target\'s soul for 2.5× damage, healing that much.',
        up: ['T2: 3× damage.', 'T3: 3.5× damage, and the victim freezes in terror.'] } },
    skeleton_minotaur: { name: 'Skeleton Minotaur', race: 'Undead', cls: 'brawler', rarity: 'rare', count: 1, hp: 110, atk: 13, armor: 20,
      range: 16, speed: 25, aspd: 1.45, cost: 3, sprite: 'u_skel_minotaur', weapon: 'greataxe', heavy: true, rad: 10, foot: [4, 'paw'], resist: { poison: 1 }, biomes: ['caves', 'throne'],
      ability: { id: 'u_gore', mana: 55, name: 'Bone Charge', desc: 'Charges the target, goring it for 2× damage and scattering foes.',
        up: ['T2: 2.5× damage.', 'T3: 3× damage, and the target is stunned.'] } },
    draugr: { name: 'Draugr', race: 'Undead', cls: 'brawler', rarity: 'rare', count: 1, hp: 72, atk: 11, armor: 30,
      range: 13, speed: 28, aspd: 1.0, cost: 3, sprite: 'u_draugr', weapon: 'axe', shield: [1, 2], foot: [2, 'boot'], dmgType: 'frost', onHit: { status: 'frost', dur: 2, power: 1, chance: 0.35 },
      resist: { poison: 1, frost: 1 }, biomes: ['tundra', 'grotto'],
      ability: { id: 'u_gravecleave', mana: 55, name: 'Grave Cleave', desc: 'A whirling frost-cleave around itself that chills enemies.',
        up: ['T2: More damage and a wider arc.', 'T3: Dual axes: the cleave freezes enemies solid.'] } },
    spectre: { name: 'Spectre', race: 'Undead', cls: 'mage', rarity: 'rare', count: 1, hp: 55, atk: 9, armor: 0,
      range: 95, speed: 32, aspd: 1.3, cost: 3, sprite: 'u_spectre', ranged: true, kite: true, proj: 'bolt', projColor: '#d4c4ff', fly: true, hover: true, poise: 30, lifesteal: 0.2,
      dmgType: 'frost', resist: { poison: 1, frost: 1 }, passive: 'u_ghostly', biomes: ['styx', 'grotto', 'tundra'],
      ability: { id: 'u_wail', mana: 60, name: 'Banshee Wail', desc: 'A soul-rending wail that damages and chills every enemy close by.',
        up: ['T2: Wider wail, more damage.', 'T3: The wail also stuns.'] } },
    necromancer: { name: 'King of the Undead', race: 'Undead', cls: 'summoner', rarity: 'legendary', count: 1, hp: 300, atk: 24, armor: 10,
      range: 120, speed: 26, aspd: 1.4, cost: 6, sprite: 'u_necro', ranged: true, kite: true, proj: 'arcane', projColor: '#8aff6a', weapon: 'staff', foot: [2, 'boot'], resist: { poison: 1 }, passive: 'u_necro', biomes: ['styx', 'throne', 'caves'],
      ability: { id: 'u_raise', mana: 70, name: 'Raise Dead', desc: 'Raises 3 skeleton warriors from the earth.',
        up: ['T2: Raises 2 skeleton minotaurs and 2 skeletons.', 'T3: Raises a skeleton dragon (once), then minotaurs.'] } },
    // (v0.9.14) the plain Necromancer: an uncommon grave-acolyte who raises a skeleton or two ('necromancer' is the King of the Undead)
    necromancer_adept: { name: 'Necromancer', race: 'Undead', cls: 'summoner', rarity: 'uncommon', count: 1, hp: 30, atk: 5.2, armor: 0,
      range: 105, speed: 26, aspd: 1.35, cost: 2, sprite: 'u_necro_adept', ranged: true, kite: true, proj: 'bolt', projColor: NECRO, weapon: 'staff', foot: [2, 'boot'], resist: { poison: 0.5 }, passive: 'u_necro', biomes: ['styx', 'caves', 'throne'],
      ability: { id: 'u_raise_minor', mana: 50, name: 'Raise Skeletons', desc: 'Raises a skeleton warrior from the earth to fight for it (no more than 4 at a time).',
        up: ['T2: Raises 2 skeletons.', 'T3: Raises 3 tougher skeletons.'] } },
    death_knight: { name: 'Death Knight', race: 'Undead', cls: 'tank', rarity: 'epic', count: 1, hp: 210, atk: 15, armor: 35,
      range: 105, speed: 27, aspd: 1.2, cost: 5, sprite: 'u_deathknight', ranged: true, proj: 'bolt', projColor: NECRO, weapon: 'greatsword', heavy: true, rad: 9, poise: 40, foot: [3, 'boot'],
      // hybrid, like the Solar: necrotic bolts while enemies are far, the runic greatsword once one closes in
      hybrid: { range: 15, on: 32, off: 62, shot: 0.75, melee: 1.3 }, passive: 'u_deathknight', resist: { poison: 1, frost: 0.5 }, biomes: ['styx', 'throne', 'tundra'],
      ability: { id: 'u_dk_doom', mana: 60, name: 'Death and Decay', desc: 'At range, hurls a death coil that bursts on its target, poisoning everything around it. Up close, cleaves all around itself with the runeblade and heals for 40% of the damage.',
        up: ['T2: A wider burst, and a harder cleave that chills.', 'T3: Whatever the Death Knight slays rises as a skeleton warrior on its side.'] } },
    lich: { name: 'Lich', race: 'Undead', cls: 'mage', rarity: 'mythic', count: 1, hp: 930, atk: 66, armor: 30,
      range: 150, speed: 28, aspd: 1.3, cost: 9, sprite: 'u_lich', ranged: true, kite: true, proj: 'frost', projColor: '#8ae8ff', fly: true, hover: true, poise: 90, rad: 10, onHit: { status: 'frost', dur: 2, power: 1, chance: 0.5 }, // (frost on every bolt froze everything solid)
      passive: 'u_lich', resist: { poison: 1, frost: 1 }, biomes: ['styx', 'throne', 'tundra'],
      ability: { id: 'u_lich_spell', mana: 50, name: 'Grave Sorcery', desc: 'Casts its great spells in turn: a Death Ray that blasts a single enemy for heavy damage, a Blizzard over the thickest crowd, then Raise Dead (skeletons and a minotaur). Phylactery: the first time it falls, it reforms at 35% health.',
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
  const near = (api, u, list, r) => list.filter((v) => api.dist(u, v) < r + (v.rad || 0));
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

  AB.u_hunger = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const d = dmg(api, u, t, u.atk * (tier >= 3 ? 3 : 2) * (u.ap || 1), { knock: 10 });
    api.heal(u, d * (tier >= 3 ? 1 : 0.6));
    if (tier >= 2) st(api, t, 'poison', 3, u.atk * 0.5, u);
    api.FX.blood(t.x, t.y, t.spr.h * 0.5, 8, Math.sign(t.x - u.x) || 1, t); api.S.play('splat');
  };
  AB.u_reassemble = (api, u, t, tier) => {
    api.heal(u, u.maxhp * (tier >= 3 ? 0.6 : tier >= 2 ? 0.45 : 0.35));
    if (tier >= 2) api.buff(u, 'armor', 20, 4);
    if (tier >= 3) api.buff(u, 'atk', 1.3, 4);
    parts(api, 10, u.x, u.y - u.spr.h * 0.5, BONE); api.S.play('clank');
  };
  AB.u_blackarrow = (api, u, t, tier) => {
    const pool = api.enemies(u).filter((v) => !(v.invis > 0));
    const targets = tier >= 3 ? pool.sort(() => api.R() - 0.5).slice(0, 3) : [t];
    for (const v of targets) if (v && v.alive) api.shoot(u, v, { kind: 'arrow', dmg: u.atk * (tier >= 2 ? 3 : 2.5) * (u.ap || 1), speed: 270, type: 'poison', crit: 1,
      onHit: (a2, tg) => st(a2, tg, 'poison', tier >= 2 ? 5 : 3, u.atk * 0.6, u) });
  };
  AB.u_miasma = (api, u, t, tier) => {
    const r = tier >= 2 ? 54 : 42, dur = tier >= 2 ? 5 : 4;
    for (const v of near(api, u, api.enemies(u), r)) { st(api, v, 'poison', dur, u.atk * (tier >= 2 ? 0.7 : 0.55) * (u.ap || 1), u); dmg(api, u, v, u.atk * 0.6, { type: 'poison', pierce: true }); }
    if (tier >= 3) for (const v of near(api, u, api.allies(u), r)) if (v.def.race === 'Undead') api.heal(v, v.maxhp * 0.15);
    api.FX.ring(u.x, u.y, r, '#7aff5a'); for (let i = 0; i < 6; i++) api.FX.smoke(u.x + (api.R() - 0.5) * r, u.y + (api.R() - 0.5) * r * 0.5);
    parts(api, 18, u.x, u.y, '#7aff5a', 0, 0, r * 1.6); api.S.play('sizzle');
  };
  AB.u_drain = (api, u, t, tier) => {
    if (!t || !t.alive) return;
    const d = dmg(api, u, t, u.atk * (tier >= 3 ? 3.5 : tier >= 2 ? 3 : 2.5) * (u.ap || 1), { pierce: true });
    api.heal(u, d);
    if (tier >= 3 && t.alive && !t.stunImm) { stun(t, 0.9); api.text(t.x, head(t) - 8, 'TERROR', '#5affd8', 0.9); }
    soulStream(api, u, t, { big: true }); // the whole soul, torn out in one long pull
    api.S.play('zap');
  };
  AB.u_gore = (api, u, t, tier) => {
    if (!t || !t.alive || api.flying(t)) return;
    u.vx = (t.x - u.x) * 2.4; u.vy = (t.y - u.y) * 2.4; u.z = Math.max(u.z || 0, 1); u.vz = 70;
    dmg(api, u, t, u.atk * (tier >= 3 ? 3 : tier >= 2 ? 2.5 : 2) * (u.ap || 1), { knock: 80 });
    for (const v of near(api, t, api.enemies(u), 18)) if (v !== t) dmg(api, u, v, u.atk * 0.8, { knock: 60 });
    if (tier >= 3 && t.alive && !t.stunImm) { stun(t, 1); api.text(t.x, head(t) - 8, 'STUNNED', '#ffd23a', 0.9); }
    api.FX.dust(u.x, u.y, 14); if (api.B) api.B.shake = Math.max(api.B.shake || 0, 4); api.S.play('roar');
  };
  AB.u_gravecleave = (api, u, t, tier) => {
    const r = tier >= 2 ? 30 : 24; u.spinFor = 0.28; u.spinRate = 22; u.spinTrail = 1; // one whirling turn of the blade
    for (const v of near(api, u, api.enemies(u), r)) {
      if (api.flying(v)) continue;
      dmg(api, u, v, u.atk * (tier >= 2 ? 2 : 1.6) * (u.ap || 1), { knock: 25, type: 'frost' });
      for (let i = 0; i < (tier >= 3 ? 3 : 1); i++) st(api, v, 'frost', 3, 1, u);
      if (tier >= 3 && !fn(api, 'status')) stun(v, 1.2);
    }
    api.FX.ring(u.x, u.y, r, FROST); parts(api, 16, u.x, u.y - 6, '#d8f4ff', 0, 0, r * 2); api.S.play('swish');
  };
  AB.u_wail = (api, u, t, tier) => {
    const r = tier >= 2 ? 74 : 60;
    for (const v of near(api, u, api.enemies(u), r)) {
      dmg(api, u, v, u.atk * (tier >= 2 ? 1.8 : 1.4) * (u.ap || 1), { type: 'frost', pierce: true });
      st(api, v, 'frost', 3, 1, u);
      if (tier >= 3) stun(v, 1);
    }
    api.FX.ring(u.x, u.y, r, VIOLET); api.FX.ring(u.x, u.y, r * 0.6, '#ffffff'); api.text(u.x, head(u) - 10, 'WAIL', '#d0b8ff', 1.1); api.S.play('roar');
  };
  AB.u_raise = (api, u, t, tier) => {
    u._minions = (u._minions || []).filter((m) => m && m.alive);
    const dragon = tier >= 3 && !(u._dragonUnit && u._dragonUnit.alive) && !u._dragonUsed;
    const plan = dragon ? [['skeleton_dragon', 3]]
      : tier >= 2 ? [['skeleton_minotaur_minion', tier], ['skeleton_minotaur_minion', tier], ['skeleton_minion', tier], ['skeleton_minion', tier]]
      : [['skeleton_minion', 1], ['skeleton_minion', 1], ['skeleton_minion', 1]];
    const room = dragon ? 1 : Math.max(1, 8 - u._minions.length), list = plan.slice(0, room);
    let made = 0;
    list.forEach(([id, tr], i) => {
      const x = dragon ? u.x + u.face * 30 : u.x + u.face * (14 + (i % 2) * 10), y = dragon ? u.y : u.y + (i - (list.length - 1) / 2) * 14;
      const m = fn(api, 'summon') ? api.summon(u, id, tr, x, y, {}) : null;
      api.FX.ring(x, y, dragon ? 34 : 12, NECRO); api.FX.dust(x, y, dragon ? 22 : 6); if (api.T && api.T.crater) api.T.crater(x, y, dragon ? 10 : 4);
      parts(api, dragon ? 26 : 8, x, y, NECRO, 0, 0, 24);
      if (m) { made++; u._minions.push(m); if (dragon) { u._dragonUnit = m; u._dragonUsed = true; } }
    });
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
      const Pp = a2.B && a2.B.parts, z0 = (me.alt || 0) + 63 * k;
      if (Pp) for (let i = 0; i < 3; i++) { const sp = 130 + a2.R() * 60, aa = ang + (a2.R() - 0.5) * wide; Pp.push({ k: 'p', x: mx, y: me.y, z: z0, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp * 0.6, vz: -z0 / (len / sp), life: len / sp, c: a2.R() < 0.5 ? '#8aff6a' : '#3ab82a', s: 3, g: 0, fade: 1, grow: 1 }); }
      tick -= dt; if (tick > 0) return; tick = 0.15;
      const fk = G.breathFocus ? G.breathFocus(me, me.tier || 1) : 1; // the foe it is after takes the heart of the flame (DRAGON-BREATH, balance.js)
      for (const v of a2.enemies(me)) { const a = Math.atan2(v.y - oy, v.x - ox), d = Math.hypot(v.x - ox, v.y - oy);
        if (d < len + bk + v.rad && Math.abs(((a - ang + 9.42) % 6.283) - 3.14) < wide + Math.atan2(v.rad, Math.max(4, d))) { const nk = [0.64, 1, 1.5][Math.min(3, Math.max(1, me.tier || 1)) - 1]; dmg(a2, me, v, me.atk * 0.22 * (me.ap || 1) * nk * (v === tg ? fk : 1), { type: 'poison', pierce: true }); st(a2, v, 'poison', 3, me.atk * 0.15 * nk, me); } } // (nk: provisional per-tier factor for the strafing breath, DRAGON-FLIGHT; see BALANCE_NOTES.md)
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
      api.FX.ring(x, y, 11, NECRO); api.FX.dust(x, y, 5); parts(api, 7, x, y, NECRO, 0, 0, 18);
      if (m) { made++; u._minions.push(m); }
    }
    if (made) { api.text(u.x, head(u) - 10, 'RISE!', '#8aff6a', 1); api.S.play('thud'); }
    else if (t && t.alive) api.shoot(u, t, { kind: 'bolt', color: NECRO, size: 4, dmg: u.atk * 2.4 * (u.ap || 1), speed: 210, type: 'poison' });
  };
  // the Death Knight: a death coil at range, a healing runic cleave up close
  AB.u_dk_doom = (api, u, t, tier) => {
    const tg = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tg) return;
    const close = u.meleeMode || api.dist(u, tg) < 32 + (tg.rad || 0) + (u.rad || 0);
    if (close) {
      const r = tier >= 2 ? 31 : 26; u.spinFor = 0.3; u.spinRate = 20; u.spinTrail = 1; u.swingKind = 'melee'; u.swing = 0.25; let tot = 0;
      for (const v of near(api, u, api.enemies(u), r)) { if (api.flying(v) && (v.alt || 0) > 12) continue;
        tot += dmg(api, u, v, u.atk * (tier >= 2 ? 2.4 : 2) * (u.ap || 1), { knock: 40 }); if (tier >= 2) st(api, v, 'frost', 2, 1, u); }
      if (tot > 0) api.heal(u, tot * 0.4);
      api.FX.ring(u.x, u.y, r, '#7ae8ff'); parts(api, 14, u.x, u.y - 6, '#bff4ff', 0, 0, r * 2); api.text(u.x, head(u) - 10, 'RUNIC CLEAVE', '#9af0ff', 1); api.S.play('swish');
    } else {
      api.shoot(u, tg, { kind: 'bolt', color: NECRO, size: 5, dmg: u.atk * 2.2 * (u.ap || 1), speed: 190, aoe: tier >= 2 ? 30 : 24, type: 'poison', knock: 30 });
      u.swingKind = 'shot'; u.swing = 0.25; api.text(u.x, head(u) - 10, 'DEATH COIL', '#8aff6a', 1); api.S.play('zap');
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
    dmg(api, u, vic, u.atk * (tier >= 3 ? 3.8 : tier >= 2 ? 3.2 : 2.6) * (u.ap || 1), { pierce: true, type: 'frost', knock: 30 }); st(api, vic, 'frost', tier >= 3 ? 3.5 : 2, 1, u);
    const ex = vic.x, ey = vic.y - (vic.alt || 0) - (vic.z || 0) - (vic.spr ? vic.spr.h * 0.45 : 8);
    const t0 = B.time; (B.airFx || (B.airFx = [])).push({ draw(c, bt) { const e = bt - t0; if (e < 0) return true; if (e > 0.55) return false; const a = 1 - e / 0.55; c.save();
      { const x1 = ex, y1 = ey; // from the Lich's hands to the victim's chest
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
    const X = best.x, Y = best.y, r = tier >= 3 ? 54 : tier >= 2 ? 48 : 42, dur = tier >= 2 ? 3.6 : 3; let tick = 0;
    api.channel(u, dur, (a2, me, dt) => { me.swing = Math.max(me.swing || 0, 0.15); me.swingKind = 'shot'; tick -= dt; if (tick > 0) return; tick = 0.3;
      for (const v of a2.enemies(me)) if (Math.hypot(v.x - X, v.y - Y) < r + (v.rad || 0)) { dmg(a2, me, v, me.atk * 0.32 * (me.ap || 1), { type: 'frost', pierce: true, noStatus: true }); st(a2, v, 'frost', 1.6, 1, me); } });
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
      api.FX.ring(x, y, id === 'skeleton_minion' ? 12 : 18, '#c47aff'); api.FX.dust(x, y, 7); parts(api, 9, x, y, '#c47aff', 0, 0, 22); if (api.T && api.T.crater) api.T.crater(x, y, 4);
      if (m) { made++; u._minions.push(m); } });
    if (made) { api.text(u.x, head(u) - 12, 'RISE!', '#d8a0ff', 1.2); api.S.play('thud'); }
    else lichRay(api, u, tg, tier); // the field is full of its dead already: another ray instead
  };
  AB.u_lich_spell = (api, u, t, tier) => {
    const tg = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!tg) return;
    const k = (u._lichN = ((u._lichN == null ? -1 : u._lichN) + 1) % 3);
    if (k === 0) lichRay(api, u, tg, tier); else if (k === 1) lichBlizzard(api, u, tg, tier); else lichRaise(api, u, tg, tier);
  };

  // ---------- passives ----------
  // the Death Knight (T3): whatever it slays rises as a skeleton warrior on its side (no more than 4 at a time)
  PAS.u_deathknight = { onKill(api, u, v) {
    if ((u.tier || 1) < 3 || !v || v.summoned && v.def && v.def.id === 'skeleton_minion' || !fn(api, 'summon')) return;
    u._risen = (u._risen || []).filter((m) => m && m.alive); if (u._risen.length >= 4) return;
    const m = api.summon(u, 'skeleton_minion', 2, v.x, v.y, {}); if (!m) return;
    u._risen.push(m); api.FX.ring(v.x, v.y, 12, NECRO); parts(api, 8, v.x, v.y, NECRO, 0, 0, 16); api.text(v.x, v.y - 18, 'RISEN', '#8aff6a', 0.9);
  } };
  // the Lich: it floats, starts a little charged, and its phylactery brings it back once
  PAS.u_lich = { onStart(api, u) { u.hover = true; u.alt = Math.max(u.alt || 0, 12); u.mana = Math.max(u.mana || 0, (u.manaMax || 0) * 0.3); },
    onDeath(api, u) {
      if (u._phyl) return false; u._phyl = true;
      u.hp = u.maxhp * 0.35; u.stun = Math.max(u.stun || 0, 0.7); u.burn = 0; if (u.status) { u.status.poison = null; u.status.acid = null; }
      api.FX.ring(u.x, u.y, 34, '#c47aff'); api.FX.ring(u.x, u.y, 20, '#ffffff'); parts(api, 22, u.x, u.y - 10, '#e0a8ff', 0, 0, 40);
      api.text(u.x, head(u) - 14, 'PHYLACTERY', '#e0a8ff', 1.3); api.S.play('roar'); return true;
    } };
  PAS.u_ghostly = { onStart(api, u) { u.hover = true; u.alt = Math.max(u.alt || 0, 10); u.dodge = Math.max(u.dodge || 0, 0.2); if (u.def.ranged) u.drainDip = true; }, // (a ranged ghost must swoop into reach to feed: battle.js dipWant)
    onHit(api, u, t) { if (t && t.alive !== undefined) soulStream(api, u, t, u.def.id === 'spectre' ? { col: VIOLET, core: '#f4eeff' } : {}); } }; // every hit feeds: the victim's soul streams into its maw
  PAS.u_necro = { onStart(api, u) { u.mana = Math.max(u.mana || 0, u.manaMax * 0.45); } };
  PAS.u_bonedragon = { onStart(api, u) { u.hover = true; u.alt = Math.max(u.alt || 0, 14); } };
  PAS.u_plaguedeath = { onDeath(api, u) { // bursts into a poison cloud when destroyed
    for (const v of api.enemies(u)) if (api.dist(u, v) < 36 + (v.rad || 0)) st(api, v, 'poison', 3, u.atk * 0.6, u);
    api.FX.ring(u.x, u.y, 36, '#7aff5a'); api.FX.smoke(u.x, u.y - 4); return false; } };
})();
