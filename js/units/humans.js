// ===== WARCAMP — Humans & Elves family: unit data, sprites and abilities (see CONTRACT.md) =====
// Every unit is drawn by layered "gear" specs that change per tier: tier 1 = humble kit,
// tier 2 = proper gear, tier 3 = veteran / elite trappings. Shading: 3 tones per material, light from top-left.
(() => {
  const A = G.Art, K = G.SCALE, shade = A.shade, rng = A.rng;
  const GOLD = '#f0c038', GOLD_D = '#a8781c', STEEL = '#aab3bf', STEEL_D = '#6c7480', STEEL_L = '#e4e9f0';
  const IRON = '#7c838e', LEATHER = '#8a5a34', LEATHER_D = '#5a3a20', WOOD = '#8a6238', WOOD_D = '#5a3e22';

  // ---------- low level painting ----------
  function painter(g) {
    const P = A.pen(g);
    // 3-tone fills: shadow body, base shifted up-left, small highlight
    P.e3 = (x, y, rx, ry, col, hl = 0.2) => {
      P.e(x + 0.4, y + 0.4, rx, ry, shade(col, -0.32));
      P.e(x - 0.35, y - 0.35, Math.max(0.5, rx - 0.7), Math.max(0.5, ry - 0.7), col);
      if (rx > 1.6) P.e(x - rx * 0.38, y - ry * 0.4, Math.max(0.5, rx * 0.3), Math.max(0.5, ry * 0.28), shade(col, hl));
    };
    P.p3 = (pts, col) => {
      P.p(pts, shade(col, -0.3));
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      P.p(pts.map(([x, y]) => [cx + (x - cx) * 0.82 - 0.5, cy + (y - cy) * 0.86 - 0.4]), col);
    };
    // limb with darker underside and a thin lit edge
    P.l3 = (x1, y1, x2, y2, w, col) => {
      P.l(x1 + 0.35, y1 + 0.35, x2 + 0.35, y2 + 0.35, w, shade(col, -0.3));
      P.l(x1 - 0.25, y1 - 0.25, x2 - 0.25, y2 - 0.25, Math.max(0.8, w - 0.8), col);
      if (w > 1.8) P.l(x1 - w * 0.25, y1 - w * 0.2, x2 - w * 0.25, y2 - w * 0.2, Math.max(0.6, w * 0.25), shade(col, 0.2));
    };
    return P;
  }
  const dots = (P, x, y, w, h, col, step = 2, seed = 1) => { const R = rng(seed); for (let yy = 0; yy < h; yy += step) for (let xx = (yy / step) % 2; xx < w; xx += step) if (R() < 0.85) P.px(x + xx, y + yy, col); };

  // ---------- weapons ----------
  // ang = direction the weapon points (0 = right). L = length unit (u).
  function weapon(P, g, W, hx, hy, ang, u, T, pose) {
    if (!W) return;
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const at = (d, s = 0) => [hx + dx * d * u + nx * s * u, hy + dy * d * u + ny * s * u];
    const shaft = (a, b, w, col) => { const [x1, y1] = at(a), [x2, y2] = at(b); P.l3(x1, y1, x2, y2, w, col); };
    const blade = (pts, col) => { P.p(pts.map(([d, s]) => at(d, s)), shade(col, -0.25)); P.p(pts.map(([d, s]) => at(d - 0.15, s * 0.6 - 0.15)), col); };
    const M = W.metal || (T >= 3 ? STEEL_L : T >= 2 ? STEEL : '#9aa0a8');
    switch (W.kind) {
      case 'pitchfork': {
        shaft(-1.5, 10, 1.1, WOOD);
        const [tx, ty] = at(10);
        if (W.bound) P.r(tx - 1, ty - 1, 2, 2, IRON);
        for (const o of [-1.3, 0, 1.3]) { const [ax, ay] = at(10, o), [bx, by] = at(13, o); P.l(ax, ay, bx, by, 1, M); }
        P.l(...at(10, -1.3), ...at(10, 1.3), 1, M); break;
      }
      case 'scythe': { // war scythe: long haft, curved blade on top
        shaft(-2, 11, 1.2, WOOD_D);
        blade([[10.5, 0], [12.5, 0.4], [13, -3.5], [11.2, -5.2], [11.6, -2.2]], M);
        P.l(...at(10.6, 0.6), ...at(10.6, -0.6), 1.2, IRON); break;
      }
      case 'dagger': shaft(-0.6, 0.8, 1.1, LEATHER_D); blade([[0.8, 0.7], [4.2, 0], [0.8, -0.7]], M); P.l(...at(0.8, -1.1), ...at(0.8, 1.1), 1, W.hilt || '#a07a30'); break;
      case 'shortsword': shaft(-0.8, 0.9, 1.1, LEATHER_D); blade([[0.9, 0.8], [5.6, 0.3], [6.4, 0], [5.6, -0.3], [0.9, -0.8]], M); P.l(...at(0.9, -1.4), ...at(0.9, 1.4), 1, W.hilt || '#a07a30'); break;
      case 'glowblade': { // hobbit's elven blade (blue glow at T3)
        shaft(-0.8, 0.9, 1.1, '#3a2a40'); blade([[0.9, 0.8], [5.8, 0.25], [6.6, 0], [5.8, -0.25], [0.9, -0.8]], '#d8f0ff');
        P.l(...at(1.2, 0), ...at(5.4, 0), 0.6, '#7fd4ff'); P.l(...at(0.9, -1.5), ...at(0.9, 1.5), 1, '#c8b070'); break;
      }
      case 'sword': case 'longsword': case 'bastard': {
        const L = W.kind === 'sword' ? 6.6 : W.kind === 'longsword' ? 7.8 : 9;
        shaft(-1.2, 1, W.kind === 'bastard' ? 1.3 : 1.1, LEATHER_D);
        P.e(...at(-1.5), 0.9, 0.9, W.hilt || '#a07a30');
        blade([[1, 0.95], [L - 0.8, 0.55], [L, 0], [L - 0.8, -0.55], [1, -0.95]], M);
        P.l(...at(1.6, 0), ...at(L - 1.2, 0), 0.6, shade(M, 0.35)); // fuller glint
        P.l(...at(1, -1.9), ...at(1, 1.9), 1.2, W.hilt || '#a07a30'); break;
      }
      case 'spear': case 'glaive': {
        shaft(-3, 11, 1.1, W.shaft || WOOD);
        if (W.kind === 'spear') blade([[11, 0.9], [14, 0], [11, -0.9]], M);
        else blade([[10.5, 0.8], [13.2, 0.9], [15, -0.4], [12, -1.6], [10.5, -0.8]], M);
        if (W.gem) P.e(...at(10.4), 0.9, 0.9, W.gem);
        if (W.tassel) { const [x, y] = at(10.2, 0.8); P.l(x, y, x + 0.5, y + 2.5, 1, W.tassel); } break;
      }
      case 'torch': case 'brazier': {
        shaft(-1, W.kind === 'brazier' ? 7 : 6, 1.2, WOOD_D);
        const [tx, ty] = at(W.kind === 'brazier' ? 7.2 : 6.2), f = (pose.walk || 0) % 2, s = W.kind === 'brazier' ? 1.4 : 1;
        if (W.kind === 'brazier') P.e(tx, ty + 0.6, 1.8 * u * 0.5 + 1, 1.1, IRON);
        else P.r(tx - 1, ty - 0.5, 2, 2, '#4a3a2a');
        P.e(tx, ty - 1.5 * s - f * 0.4, 1.6 * s, 2.2 * s + f * 0.4, '#ff6a1a');
        P.e(tx - 0.2, ty - 1.2 * s, 1.0 * s, 1.5 * s, '#ffb02a');
        P.px(tx - 0.2, ty - 1.3 * s, '#fff2a0'); P.px(tx + 0.6, ty - 3.4 * s - f, '#ffa030'); break;
      }
      case 'staff': {
        shaft(-5.5, 7.6, 1.1, W.shaft || WOOD);
        const [tx, ty] = at(8.2);
        const head = W.head || 'ember';
        if (head === 'ember') { P.e(tx, ty, 1.3, 1.3, '#ff7a1a'); P.px(tx - 0.3, ty - 0.4, '#ffe080'); }
        if (head === 'gem') { P.l(...at(7.2, -1.1), ...at(8.8, -1.1), 0.8, GOLD); P.l(...at(7.2, 1.1), ...at(8.8, 1.1), 0.8, GOLD); P.e(tx, ty, 1.5, 1.7, W.gemCol || '#e83a2a'); P.px(tx - 0.4, ty - 0.6, '#fff'); }
        if (head === 'crystal') { P.p([[tx, ty - 3], [tx + 1.6, ty], [tx, ty + 2], [tx - 1.6, ty]], W.gemCol || '#8af0ff'); P.px(tx - 0.4, ty - 1, '#fff'); }
        if (head === 'orbit') { P.p([[tx, ty - 3.4], [tx + 1.8, ty], [tx, ty + 2.2], [tx - 1.8, ty]], W.gemCol || '#8af0ff'); P.px(tx - 0.4, ty - 1.2, '#fff');
          const f = (pose.walk || 0) * 1.57; for (let k = 0; k < 3; k++) { const a = f + k * 2.09; P.e(tx + Math.cos(a) * 3.6, ty + Math.sin(a) * 1.6 - 0.5, 0.8, 0.8, W.gemCol || '#8af0ff'); } }
        if (head === 'skull') { P.e(tx, ty, 1.6, 1.4, '#e8e0cc'); P.px(tx - 0.5, ty - 0.2, '#140c10'); P.px(tx + 0.6, ty - 0.2, '#140c10'); P.l(...at(7.4, -0.8), ...at(9.4, -1.8), 0.8, '#6a8a3a'); }
        if (head === 'crook') { const [cx2, cy2] = at(8.4, -1.2); P.l(tx, ty, cx2, cy2 - 1.4, 1.1, W.shaft || WOOD); P.e(cx2 - 0.3, cy2, 1, 1, '#7ad850'); }
        if (head === 'leaf') { for (let k = 0; k < 4; k++) P.e(tx + Math.cos(k * 1.6) * 1.4, ty + Math.sin(k * 1.6) * 1.1, 1.1, 0.7, k % 2 ? '#5aa83a' : '#7ccc4a'); }
        if (head === 'bloom') { for (let k = 0; k < 5; k++) P.e(tx + Math.cos(k * 1.26) * 1.6, ty + Math.sin(k * 1.26) * 1.3, 1.1, 0.8, '#ff9ac8'); P.e(tx, ty, 1.1, 1.1, '#fff27a'); }
        if (head === 'eye') { P.e(tx, ty, 1.7, 1.5, '#2a1a3a'); P.e(tx, ty, 1.1, 1.1, '#c070ff'); P.px(tx + 0.3, ty, '#140c10'); }
        if (head === 'sapling') { // tree-of-life head: little trunk, leaf crown, glowing seed
          P.l(...at(7.4), ...at(8.6, 0.5), 1, '#8a6a3a'); P.l(...at(8.2, 0.3), ...at(9, -0.8), 0.7, '#8a6a3a');
          const [lx, ly] = at(9.4); P.e(lx, ly, 2.6, 2, '#3f8a2e'); P.e(lx - 0.6, ly - 0.6, 1.8, 1.3, '#6ac04a'); P.px(lx - 1, ly - 1, '#b8ff9a');
          P.e(tx, ty + 0.4, 0.9, 0.9, '#fff6b0'); P.px(tx, ty + 0.4, '#ffffff'); P.px(lx + 1.6, ly - 0.6, '#ff9ac8'); P.px(lx - 2, ly + 0.4, '#ff9ac8'); }
        if (head === 'star') { P.p([[tx, ty - 2.6], [tx + 0.8, ty - 0.8], [tx + 2.6, ty], [tx + 0.8, ty + 0.8], [tx, ty + 2.6], [tx - 0.8, ty + 0.8], [tx - 2.6, ty], [tx - 0.8, ty - 0.8]], '#fff4b0'); P.px(tx, ty, '#ffffff'); }
        break;
      }
      case 'bow': case 'longbow': case 'recurve': case 'greatbow': {
        const len = W.kind === 'bow' ? 4.6 : W.kind === 'longbow' ? 6 : W.kind === 'recurve' ? 5.4 : 6.8;
        const col = W.col || (W.kind === 'recurve' ? '#3a2418' : WOOD), draw = pose.shoot ? 2.6 : 0;
        const top = [hx + u * 0.6, hy - len * u], bot = [hx + u * 0.6, hy + len * u], mid = [hx + u * 1.9, hy];
        g.strokeStyle = shade(col, -0.25); g.lineWidth = 1.6; g.beginPath(); g.moveTo(top[0], top[1]); g.quadraticCurveTo(mid[0] + u * 1.2, mid[1], bot[0], bot[1]); g.stroke();
        g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(top[0] - 0.4, top[1]); g.quadraticCurveTo(mid[0] + u * 0.9, mid[1], bot[0] - 0.4, bot[1]); g.stroke();
        if (W.kind === 'recurve' || W.kind === 'greatbow') { P.l(top[0], top[1], top[0] - u * 0.8, top[1] - u * 0.6, 1, col); P.l(bot[0], bot[1], bot[0] - u * 0.8, bot[1] + u * 0.6, 1, col); }
        if (W.tips) { P.px(top[0], top[1], W.tips); P.px(bot[0], bot[1], W.tips); }
        if (W.vine) { for (let k = -2; k <= 2; k++) P.px(hx + u * 1.6 + Math.abs(k) * -0.3, hy + k * len * u * 0.35, '#5aa83a'); }
        const sx = hx + u * 0.6 - draw * u; P.l(top[0], top[1], sx, hy, 0.6, W.glow || '#e8e0c8'); P.l(sx, hy, bot[0], bot[1], 0.6, W.glow || '#e8e0c8');
        if (pose.shoot) { P.l(sx, hy, hx + u * 3.4, hy, 0.8, '#c8a878'); P.px(hx + u * 3.6, hy, STEEL_L); }
        P.r(hx + u * 0.2, hy - u * 0.6, Math.max(1, u * 0.8), u * 1.2, LEATHER_D); break;
      }
      case 'crossbow': case 'heavycrossbow': case 'arbalest': {
        const L = W.kind === 'crossbow' ? 5 : W.kind === 'heavycrossbow' ? 6 : 7, arm = W.kind === 'arbalest' ? 3.6 : W.kind === 'heavycrossbow' ? 3 : 2.5;
        const [ax, ay] = at(-1.2), [bx, by] = at(L);
        P.l3(ax, ay, bx, by, W.kind === 'arbalest' ? 1.8 : 1.4, WOOD_D);
        const [px1, py1] = at(L - 0.8, -arm), [px2, py2] = at(L - 0.8, arm);
        P.l(px1, py1, ...at(L - 0.2), 1.2, W.kind === 'crossbow' ? WOOD : IRON); P.l(px2, py2, ...at(L - 0.2), 1.2, W.kind === 'crossbow' ? WOOD : IRON);
        P.l(px1, py1, ...at(1.5), 0.5, '#e8e0c8'); P.l(px2, py2, ...at(1.5), 0.5, '#e8e0c8');
        if (!pose.atk || pose.atk === 1) P.l(...at(1.5), ...at(L + 1), 0.7, STEEL_L);
        if (W.kind === 'arbalest') { P.e(...at(0.2, 1.2), 0.9, 0.9, IRON); P.px(...at(L, 0), GOLD); } break;
      }
      case 'twin': case 'curved': {
        const col = W.col || M, L = W.kind === 'curved' ? 5.4 : 4.4;
        shaft(-0.6, 0.8, 1, '#2a2030');
        blade([[0.8, 0.6], [L * 0.7, 0.4], [L, -0.6], [L * 0.7, -0.4], [0.8, -0.5]], col);
        if (W.glow) P.l(...at(1.4, 0), ...at(L - 0.6, -0.2), 0.6, W.glow);
        break;
      }
      case 'wand': { shaft(-0.5, 4.5, 0.9, W.col || '#3a2a20'); const [tx, ty] = at(4.8); P.e(tx, ty, 1, 1, W.glow || '#c070ff'); P.px(tx, ty, '#ffffff'); break; }
      case 'hand': { const [tx, ty] = at(1.2); P.e(tx, ty, 1.7, 1.7, shade(W.glow || '#b04dff', -0.2)); P.e(tx, ty, 1, 1, W.glow || '#b04dff'); P.px(tx, ty, '#fff'); break; }
      case 'mace': { // cudgel (T1) → flanged steel (T2) → glowing holy mace (T3)
        const hd = W.head || 'flanged', L = hd === 'cudgel' ? 5 : 5.6;
        if (hd === 'holy') { const [gx, gy] = at(L + 0.6); P.e(gx, gy, 2.5 * u * 0.62 + 0.6, 2.5 * u * 0.62 + 0.6, W.glow || '#fff4b0'); }
        shaft(-1.2, L, hd === 'cudgel' ? 1.3 : 1.1, hd === 'cudgel' ? WOOD : hd === 'holy' ? '#f0e8d0' : LEATHER_D);
        if (hd !== 'cudgel') { P.e(...at(-1.4), 0.8, 0.8, hd === 'holy' ? GOLD : IRON); P.l(...at(0.2, -0.3), ...at(0.9, 0.3), 1.2, hd === 'holy' ? GOLD : LEATHER); }
        const [tx, ty] = at(L + 0.6), hm = hd === 'holy' ? GOLD : hd === 'cudgel' ? shade(WOOD, -0.08) : M;
        if (hd === 'cudgel') { P.e3(tx, ty, 1.5 * u * 0.75, 1.7 * u * 0.75, hm); P.px(...at(L + 0.2, 0.8), WOOD_D); P.px(...at(L + 1.1, -0.7), WOOD_D); for (const o of [-1, 1]) P.px(...at(L + 0.7, o * 1.5), IRON); }
        else { for (let k = 0; k < 6; k++) { const fa = ang + k * 1.047; P.l(tx, ty, tx + Math.cos(fa) * 1.7 * u * 0.8, ty + Math.sin(fa) * 1.7 * u * 0.8, 1, shade(hm, -0.22)); }
          P.e3(tx, ty, 1.15 * u * 0.75, 1.15 * u * 0.75, hm); P.px(...at(L + 1.9), hm); P.px(tx - 0.4, ty - 0.5, shade(hm, 0.5)); }
        if (hd === 'holy') { P.px(tx, ty, '#ffffff'); for (let k = 0; k < 4; k++) { const fa = k * 1.57 + (pose.walk || 0) * 0.4; P.px(tx + Math.cos(fa) * 3.4 * u * 0.75, ty + Math.sin(fa) * 3.4 * u * 0.75, '#fff8c8'); } }
        break;
      }
      case 'sickle': shaft(-0.6, 1.5, 1, WOOD_D); blade([[1.5, 0.6], [3.5, 1.2], [5, -0.6], [3.4, -1.6], [4, 0], [2.4, 0.2]], W.metal || '#c8d0a0'); break;
    }
  }

  function offhand(P, O, x, y, u, T) {
    if (!O) return;
    if (O.kind === 'round') { const r = 2.3 * u; P.e(x, y, r + 0.8, r + 1, '#3a3a40'); P.e3(x, y, r, r + 0.2, O.col || WOOD); for (let k = -1; k <= 1; k++) P.l(x + k * r * 0.5, y - r * 0.8, x + k * r * 0.5, y + r * 0.8, 0.6, shade(O.col || WOOD, -0.3)); P.e(x, y, r * 0.32 + 0.4, r * 0.32 + 0.4, IRON); P.px(x - 0.4, y - 0.5, STEEL_L); }
    if (O.kind === 'kite' || O.kind === 'heater') {
      const w = 2.1 * u, h = (O.kind === 'kite' ? 4.4 : 3.6) * u, kq = O.kind === 'kite' ? 0.6 : 0.9;
      P.p([[x - w - 1, y - h * 0.5 - 1], [x + w + 1, y - h * 0.5 - 1], [x + w * kq + 1, y + h * 0.2 + 0.5], [x, y + h * 0.65 + 1.2], [x - w * kq - 1, y + h * 0.2 + 0.5]], '#1c1820'); // dark rim
      P.p3([[x - w, y - h * 0.5], [x + w, y - h * 0.5], [x + w * (O.kind === 'kite' ? 0.6 : 0.9), y + h * 0.2], [x, y + h * 0.65], [x - w * (O.kind === 'kite' ? 0.6 : 0.9), y + h * 0.2]], O.col);
      if (O.rim) { P.l(x - w + 0.5, y - h * 0.5 + 0.5, x + w - 0.5, y - h * 0.5 + 0.5, 1, O.rim); }
      if (O.emblem === 'cross') { P.r(x - 0.5, y - h * 0.35, 1, h * 0.75, O.ec); P.r(x - w * 0.6, y - h * 0.1, w * 1.2, 1, O.ec); }
      if (O.emblem === 'lion') { P.e(x, y - h * 0.05, w * 0.45, h * 0.22, O.ec); P.px(x + w * 0.2, y - h * 0.12, '#140c10'); P.p([[x - w * 0.5, y + h * 0.1], [x - w * 0.1, y + h * 0.05], [x - w * 0.4, y + h * 0.35]], O.ec); }
      if (O.emblem === 'band') P.r(x - w + 1, y - 0.5, w * 2 - 2, 1, O.ec);
    }
    if (O.kind === 'leaf') { P.p([[x, y - 3.4 * u * 0.7 - 1], [x + 1.6 * u * 0.7 + 2, y], [x, y + 3.4 * u * 0.7 + 1], [x - 1.6 * u * 0.7 - 2, y]], '#14200e'); P.p3([[x, y - 3.4 * u * 0.7], [x + 1.6 * u * 0.7 + 1, y], [x, y + 3.4 * u * 0.7], [x - 1.6 * u * 0.7 - 1, y]], O.col || '#4a8a3a'); P.l(x, y - 2.2 * u * 0.7, x, y + 2.2 * u * 0.7, 0.6, shade(O.col || '#4a8a3a', -0.4)); }
    if (O.kind === 'book') { P.r(x - 1.4, y - 1, 2.8, 2.2, O.col || '#5a1a2a'); P.r(x - 1.4, y - 1, 2.8, 0.6, '#e8dcc0'); if (O.glyph) P.px(x, y + 0.4, O.glyph); }
    if (O.kind === 'lantern') { P.l(x, y - 2, x, y - 0.6, 0.6, IRON); P.r(x - 1, y - 0.6, 2, 2.2, '#ffd860'); P.r(x - 1, y - 0.6, 2, 0.5, IRON); }
    if (O.kind === 'symbol') { // holy symbol on a short chain: wooden disc → silver sun → radiant gold sun
      const r = 1.1 * u * 0.8 + 0.3, col = O.col || '#d8dce4';
      if (O.rays) for (let k = 0; k < 8; k++) { const a = k * 0.785; P.l(x + Math.cos(a) * r, y + 0.6 + Math.sin(a) * r, x + Math.cos(a) * (r + 1.4), y + 0.6 + Math.sin(a) * (r + 1.4), 0.8, k % 2 ? shade(col, 0.3) : col); }
      P.l(x, y - 2.2, x, y - 0.4, 0.5, O.chain || '#c8c8d0'); P.e3(x, y + 0.6, r, r, col); P.px(x, y + 0.6, O.gem || shade(col, -0.35));
      if (O.gem) P.px(x - 0.5, y + 0.1, '#ffffff'); }
    if (O.kind === 'flask') { P.e(x, y + 0.4, 1, 1.1, O.col || '#ff8a2a'); P.r(x - 0.4, y - 1.2, 0.8, 0.9, '#c8b090'); }
  }

  // ---------- humanoid ----------
  // spec: body + layered gear (see SPECS below). Returns the standard frame.
  function humanoid(s, pose) {
    const T = pose.tier || 1, thr = pose.throw || 0; // thr: a throw, 1 cocked back, 2 let fly (battle.js throwAct)
    const h = Math.round(s.h * K), u = h / 16, b = s.build || 1;
    const Wc = Math.ceil(h * 2.8), Hc = Math.ceil(h * 2.15);
    const [c, g] = A.canvas(Wc, Hc), P = painter(g);
    const cx = Math.round(Wc * 0.44), fy = Hc - 3;
    const ph = pose.walk || 0, sw = thr ? (thr === 2 ? 0.95 : 0.7) : Math.sin(ph * Math.PI / 2), bob = thr ? 0 : Math.abs(Math.cos(ph * Math.PI / 2)) * 0.6 * u;
    const shieldLike = s.offhand && /round|kite|heater|leaf/.test(s.offhand.kind), blk = shieldLike ? pose.block || 0 : 0; // blk 1: raising the shield, 2: shield up
    const lean = blk ? -0.35 * u * blk : thr ? (thr === 1 ? -0.5 * u : 1.1 * u) : pose.atk === 2 ? 0.8 * u : pose.atk === 1 ? -0.3 * u : 0;
    const legL = 5 * u * (s.legs || 1), hipY = fy - legL - bob;
    const tH = 5.4 * u, tW = 5 * u * b, tTop = hipY - tH, shY = tTop + 1.1 * u;
    const hr = 2.35 * u * (s.head || 1), hx = cx + 0.45 * u + lean, hy = tTop - hr * 0.78;
    const skin = s.skin, skinD = shade(skin, -0.28);
    const top = s.top || '#6a5a48', pants = s.pants || shade(top, -0.3), boots = s.boots || LEATHER_D;
    const robe = !!s.robe;

    // --- cape / cloak behind everything
    if (s.cape) { const cw = s.capeW || 1; const tat = s.capeTatter;
      const pts = [[cx - tW * 0.5, tTop + 0.4 * u], [cx + tW * 0.15, tTop + 0.4 * u], [cx - tW * 0.35, fy - 0.6 * u], [cx - tW * (0.9 + 0.3 * cw) - 2 * u + sw * u, fy - (tat ? 2.2 : 1.2) * u]];
      if (tat) pts.splice(3, 0, [cx - tW * 0.6, fy - 1.6 * u], [cx - tW * 0.75, fy - 0.4 * u]);
      P.p3(pts, s.cape);
      if (s.capeTrim) P.l(cx - tW * 0.35, fy - 0.8 * u, cx - tW * (0.9 + 0.3 * cw) - 2 * u + sw * u, fy - 1.4 * u, 1, s.capeTrim);
    }
    // --- back gear
    if (s.back === 'quiver' || s.back === 'quiver+') {
      const qx = cx - tW * 0.55, qy = tTop + 0.4 * u;
      P.l3(qx, qy + 4 * u, qx + 1.8 * u, qy - 0.3 * u, 1.9 * u * 0.7 + 0.6, s.quiverCol || LEATHER);
      for (let k = 0; k < (s.back === 'quiver+' ? 5 : 3); k++) { const ax = qx + 1.6 * u + k * 0.6, ay = qy - 0.6 * u - (k % 2); P.l(ax, ay + 1.2, ax + 0.5, ay - 0.9, 0.6, '#d8c8a0'); P.px(ax + 0.6, ay - 1.2, s.fletch || '#e8384a'); }
    }
    if (s.back === 'pack') { P.e3(cx - tW * 0.55, tTop + 2.4 * u, 1.7 * u, 2.1 * u, s.packCol || '#8a6a3a'); P.l(cx - tW * 0.55 - 1, tTop + 0.8 * u, cx - tW * 0.55 + 1.5, tTop + 0.6 * u, 1, '#e8dcc0'); }
    if (s.back === 'pavise') { P.p3([[cx - tW * 0.95, tTop - 0.6 * u], [cx - tW * 0.2, tTop - 0.6 * u], [cx - tW * 0.2, hipY + 1.6 * u], [cx - tW * 0.95, hipY + 1.6 * u]], s.paviseCol || '#4a6a9a'); P.r(cx - tW * 0.62, tTop + 0.6 * u, 1, tH, GOLD); }
    if (s.back === 'scroll') { P.l3(cx - tW * 0.6, tTop + 4 * u, cx - tW * 0.1, tTop - 0.4 * u, 1.6, '#e8dcc0'); }
    if (s.tail) P.l3(cx - 2 * u, hipY, cx - 6 * u, fy - u, 2 * u, skinD);

    // --- back arm
    // a shield rides the back hand: carried low at the side and a little behind (barely swinging), raised in front of the body to block
    const armL = 5 * u * (s.arms || 1), back = thr && !shieldLike ? (thr === 1 ? 1.95 : -1.0) : shieldLike ? -0.5 - sw * 0.14 + (pose.atk ? -0.22 : 0) + (thr === 1 ? 0.5 : 0) : -sw * 0.6 + (pose.atk ? -0.3 : 0); // (a throw: the free arm points the way, then swings back)
    const sleeve = s.sleeve || (robe ? top : s.armSkin ? skin : top);
    const bax = cx - tW * 0.42;
    let bex = bax + Math.sin(back) * armL, bey = shY + Math.cos(back) * armL;
    if (blk === 1) { bex = cx + tW * 0.5; bey = shY + 2.7 * u; } else if (blk === 2) { bex = cx + tW * 0.9; bey = shY + 1.0 * u; }
    const bHand = s.glove ? shade(s.glove, -0.2) : skinD;
    P.l3(bax, shY, bex, bey, 1.9 * u * b, shade(sleeve, -0.22));
    if (s.bracer) P.l(bax + (bex - bax) * 0.65, shY + (bey - shY) * 0.65, bax + (bex - bax) * 0.9, shY + (bey - shY) * 0.9, 2 * u * b * 0.8, shade(s.bracer, -0.2));
    P.e(bex, bey, 0.95 * u, 0.95 * u, bHand);
    if (shieldLike && !blk) { offhand(P, s.offhand, bex - 0.9 * u, bey - 1.1 * u, u, T); P.e(bex + 0.2 * u, bey - 0.2 * u, 0.85 * u, 0.85 * u, bHand); } // gripped: the fist shows over the shield's edge
    if (s.backItem) offhand(P, s.backItem, bex - 0.5 * u, bey, u, T);

    // --- legs
    const leg = (o, front) => {
      const lx = cx + o, col = front ? pants : shade(pants, -0.18), bc = front ? boots : shade(boots, -0.18);
      P.l3(lx, hipY + 0.4 * u, lx + o * 0.15, fy - 1.3 * u, 2 * u * b * 0.95, col);
      if (s.greaves) { P.r(lx - 0.9 * u, fy - 3.4 * u, 1.9 * u * b, 2.2 * u, front ? s.greaves : shade(s.greaves, -0.2)); P.px(lx - 0.4 * u, fy - 3.2 * u, STEEL_L); }
      if (s.wraps) for (let k = 0; k < 2; k++) P.r(lx - 0.9 * u, fy - (2.6 - k * 0.9) * u, 1.9 * u, 1, shade(s.wraps, front ? 0 : -0.2));
      if (s.feet === 'bare') { P.e(lx + 0.6 * u, fy - 0.6 * u, 1.4 * u, 0.7 * u, front ? skin : skinD); if (s.hairyFeet) P.px(lx, fy - 1.2 * u, s.hair); }
      else { P.r(lx - 0.95 * u, fy - 1.6 * u, 2.1 * u * b, 1.6 * u, bc); P.r(lx - 0.95 * u, fy - 0.5, 2.9 * u * b, 1, shade(bc, -0.35)); if (s.bootCuff) P.r(lx - 1 * u, fy - 1.8 * u, 2.2 * u * b, 0.8, s.bootCuff); }
    };
    leg(-sw * 1.6 * u - 0.6 * u, false); leg(sw * 1.6 * u + 0.6 * u, true);

    // --- torso / robe
    if (robe) {
      const flare = s.robeFlare || 0.85;
      P.p3([[cx - tW * 0.55, tTop], [cx + tW * 0.55, tTop], [cx + tW * flare + 0.6 * u, fy - 0.7 * u], [cx - tW * flare - 0.6 * u, fy - 0.7 * u]], top);
      for (let k = 0; k < 3; k++) { const fx = cx - tW * 0.4 + k * tW * 0.38; P.l(fx, hipY, fx + (k - 1) * 0.6 * u, fy - 1.2 * u, 0.7, shade(top, -0.38)); } // folds
      if (s.robeTrim) { P.r(cx - tW * flare - 0.6 * u, fy - 1.6 * u, (tW * flare + 0.6 * u) * 2, Math.max(1, 0.8 * u), s.robeTrim); P.r(cx - 0.4 * u, tTop + 0.6 * u, Math.max(1, 0.8 * u), fy - tTop - 2 * u, s.robeTrim); }
      if (s.runes) { const R = rng(31); for (let k = 0; k < s.runes; k++) { const rx = cx - tW * 0.6 + R() * tW * 1.3, ry = hipY + R() * (fy - hipY - 2 * u); P.px(rx, ry, s.runeCol || '#7ff0ff'); P.px(rx + 1, ry - 1, s.runeCol || '#7ff0ff'); } }
      if (s.stars) { const R = rng(17); for (let k = 0; k < s.stars; k++) P.px(cx - tW * 0.6 + R() * tW * 1.3, tTop + 1.5 * u + R() * (fy - tTop - 3 * u), k % 3 ? '#fff4b0' : '#ffffff'); }
    } else {
      P.p3([[cx - tW * 0.55, tTop + 0.3 * u], [cx + tW * 0.55, tTop + 0.3 * u], [cx + tW * 0.5, hipY + 0.6 * u], [cx - tW * 0.5, hipY + 0.6 * u]], top);
      if (s.skirt) P.p3([[cx - tW * 0.55, hipY - 0.4 * u], [cx + tW * 0.55, hipY - 0.4 * u], [cx + tW * 0.65, hipY + 2.4 * u], [cx - tW * 0.65, hipY + 2.4 * u]], s.skirt);
    }
    // armor layers on the torso
    const AR = s.armor;
    const chestT = tTop + 0.5 * u, chestB = hipY + 0.2 * u;
    if (AR === 'padded') { for (let k = 0; k < 3; k++) P.r(cx - tW * 0.45, chestT + (k + 0.8) * (chestB - chestT) / 4, tW * 0.9, 1, shade(top, -0.35)); P.r(cx - 0.3, chestT, 1, chestB - chestT, shade(top, -0.35)); }
    if (AR === 'leather' || AR === 'studded') {
      P.p3([[cx - tW * 0.48, chestT], [cx + tW * 0.5, chestT], [cx + tW * 0.42, chestB - 1.4 * u], [cx - tW * 0.42, chestB - 1.4 * u]], s.armorCol || LEATHER);
      P.l(cx - tW * 0.4, chestT + 0.4 * u, cx + tW * 0.35, chestB - 1.6 * u, 1, LEATHER_D);
      if (AR === 'studded') for (let k = 0; k < 6; k++) P.px(cx - tW * 0.32 + (k % 3) * tW * 0.3, chestT + 0.9 * u + ((k / 3) | 0) * 1.6 * u, '#e0d8c8');
    }
    if (AR === 'chain' || AR === 'mithril') {
      const mc = AR === 'mithril' ? '#d8e8f4' : '#9aa2ac';
      P.p3([[cx - tW * 0.52, chestT], [cx + tW * 0.52, chestT], [cx + tW * 0.55, chestB + 0.8 * u], [cx - tW * 0.55, chestB + 0.8 * u]], mc);
      dots(P, cx - tW * 0.45, chestT + 0.6, tW * 0.9, chestB - chestT, shade(mc, -0.35), 2, 7);
      if (AR === 'mithril') { P.px(cx - tW * 0.3, chestT + u, '#ffffff'); P.px(cx + tW * 0.1, chestT + 2 * u, '#ffffff'); }
    }
    if (AR === 'brigandine') {
      P.p3([[cx - tW * 0.5, chestT], [cx + tW * 0.5, chestT], [cx + tW * 0.48, chestB], [cx - tW * 0.48, chestB]], s.armorCol || '#7a2a2a');
      for (let k = 0; k < 8; k++) P.px(cx - tW * 0.36 + (k % 4) * tW * 0.24, chestT + 1 * u + ((k / 4) | 0) * 1.8 * u, '#d8d0c0');
    }
    if (AR === 'plate') {
      const pc = s.plateCol || STEEL;
      P.p3([[cx - tW * 0.55, chestT - 0.2 * u], [cx + tW * 0.55, chestT - 0.2 * u], [cx + tW * 0.5, chestB - 0.4 * u], [cx, chestB + 0.6 * u], [cx - tW * 0.5, chestB - 0.4 * u]], pc);
      P.l(cx - tW * 0.25, chestT + 0.6 * u, cx - tW * 0.3, chestB - 0.8 * u, 0.8, shade(pc, 0.45)); // specular streak
      P.r(cx - tW * 0.5, chestB - 1.2 * u, tW, 1, shade(pc, -0.4)); // fauld line
      if (s.plateTrim) { P.r(cx - tW * 0.55, chestT - 0.2 * u, tW * 1.1, 1, s.plateTrim); P.px(cx, chestT + 1.6 * u, s.plateTrim); }
    }
    if (AR === 'bark' || AR === 'leafmail' || AR === 'livingwood') {
      const bc = AR === 'bark' ? '#6a4a2a' : AR === 'leafmail' ? '#4a7a3a' : '#5a6a2a';
      P.p3([[cx - tW * 0.5, chestT], [cx + tW * 0.5, chestT], [cx + tW * 0.45, chestB], [cx - tW * 0.45, chestB]], bc);
      if (AR === 'bark') for (let k = 0; k < 3; k++) P.l(cx - tW * 0.3 + k * tW * 0.3, chestT + 0.5, cx - tW * 0.35 + k * tW * 0.3, chestB - 0.5, 0.7, '#3a2a18');
      if (AR !== 'bark') for (let k = 0; k < 7; k++) P.e(cx - tW * 0.35 + (k % 3) * tW * 0.33, chestT + 0.8 * u + ((k / 3) | 0) * 1.4 * u, 1, 0.7, k % 2 ? '#6aaa4a' : '#5a9a3a');
      if (AR === 'livingwood') for (let k = 0; k < 3; k++) P.e(cx - tW * 0.3 + k * tW * 0.3, chestT + 0.6 * u, 0.8, 0.8, '#ffb0d8');
    }
    if (s.tabard) { P.p3([[cx - tW * 0.3, chestT + 0.2 * u], [cx + tW * 0.32, chestT + 0.2 * u], [cx + tW * 0.28, hipY + 2.6 * u], [cx - tW * 0.26, hipY + 2.6 * u]], s.tabard); if (s.tabardMark) { P.r(cx - 0.4, chestT + 1.2 * u, 1, 2 * u, s.tabardMark); P.r(cx - tW * 0.15, chestT + 1.8 * u, tW * 0.3, 1, s.tabardMark); } }
    if (s.sash) P.l(cx - tW * 0.45, chestT + 0.2 * u, cx + tW * 0.4, hipY - 0.2 * u, 1.2, s.sash);
    if (s.strap) P.l(cx + tW * 0.42, chestT, cx - tW * 0.45, hipY - 0.6 * u, 1, s.strap);
    // belt
    if (s.belt !== false) { P.r(cx - tW * 0.52, hipY - 0.7 * u, tW * 1.04, Math.max(1, 1.1 * u), s.belt || LEATHER_D); P.r(cx + tW * 0.05, hipY - 0.7 * u, Math.max(1, 0.9 * u), Math.max(1, 1.1 * u), s.buckle || '#c8a860');
      if (s.pouch) P.e(cx - tW * 0.35, hipY + 0.6 * u, 0.9 * u, 0.9 * u, s.pouch);
      if (s.flasks) for (let k = 0; k < s.flasks; k++) P.e(cx - tW * 0.4 + k * 1.6, hipY + 0.6 * u, 0.7, 0.9, k % 2 ? '#ffb030' : '#ff6a1a'); }
    if (s.collar) P.e(cx + 0.2 * u, tTop + 0.5 * u, tW * 0.38, 0.9 * u, s.collar);
    // shoulder pads (back one first)
    const pad = (x, front) => { if (!s.pauldron) return; const pc = front ? s.pauldron : shade(s.pauldron, -0.25); P.e3(x, shY - 0.2 * u, 1.7 * u * b, 1.25 * u, pc); if (s.pauldronSpike && front) P.p([[x - 0.6 * u, shY - 1.2 * u], [x - 0.2 * u, shY - 2.8 * u], [x + 0.5 * u, shY - 1.1 * u]], STEEL_L); if (s.pauldronTrim && front) P.r(x - 1.5 * u, shY + 0.6 * u, 3 * u, 1, s.pauldronTrim); };
    pad(cx - tW * 0.4, false);

    if (s.familiar) { // a bird perched on the back shoulder (drawn before the head: it sits behind it)
      const fx = cx - tW * 0.42, fy2 = shY - 1.8 * u, fc = s.familiar === 'raven' ? '#2a2630' : '#8a6a4a';
      P.e3(fx, fy2, 1.5 * u * 0.8 + 0.6, 1.1 * u, fc); P.e(fx + 1.2 * u * 0.8, fy2 - 0.8 * u, 0.9 * u * 0.8 + 0.4, 0.8 * u, fc);
      P.px(fx + 1.5 * u * 0.8, fy2 - 0.9 * u, s.familiar === 'raven' ? '#ff4a3a' : '#ffd040'); P.px(fx + 2.3 * u * 0.8, fy2 - 0.6 * u, '#e0a030');
      P.p([[fx - 1.2 * u, fy2 + 0.2 * u], [fx - 2.6 * u, fy2 + 1.2 * u], [fx - 0.6 * u, fy2 + 0.8 * u]], shade(fc, -0.2));
    }
    // --- front arm + weapon (drawn after the head, or before it while cocked back for a throw: the arm behind the head)
    let handX = 0, handY = 0, wAng = null;
    const frontArm = () => {
    pad(cx + tW * 0.4, true);
    const Wp = pose.unarmed || thr === 2 ? null : s.weapon; // (let fly: the hand is empty)
    const kind = Wp ? Wp.kind : '';
    const ranged = /bow|crossbow|arbalest/.test(kind), caster = kind === 'staff' || kind === 'wand' || kind === 'hand';
    let a;
    if (/crossbow|arbalest/.test(kind)) a = pose.atk === 1 ? -0.35 : pose.atk === 2 ? -0.05 : 0.15 + sw * 0.05;
    else if (/bow/.test(kind)) a = pose.shoot || pose.atk ? -0.02 : -0.5 + sw * 0.15;
    else if (caster) a = pose.atk === 1 ? -1.9 : pose.atk === 2 ? -0.35 : -1.35 + sw * 0.1;
    else a = blk ? (blk === 2 ? -2.1 : -1.6) : pose.atk === 1 ? -2.4 : pose.atk === 2 ? 0.5 : -0.9 + sw * 0.25;
    const fsx = cx + tW * 0.36, armA = thr ? (thr === 1 ? -2.2 : 0.2) : ranged && /bow/.test(kind) && !/crossbow/.test(kind) ? -0.1 : a + 1.2; // (a throw: the hand up behind the head, then whipped through)
    handX = fsx + Math.cos(armA) * armL * 0.95, handY = shY + Math.sin(armA) * armL * 0.95;
    if (/crossbow|arbalest/.test(kind)) { handX = fsx + armL * 0.55; handY = shY + 1.3 * u; }
    if (caster && kind === 'staff' && !thr) { handX = fsx + Math.cos(a + 1.6) * armL * 0.8; handY = shY + Math.sin(a + 1.6) * armL * 0.8; }
    if (s.offhand && !shieldLike && !/book|flask|symbol/.test(s.offhand.kind)) offhand(P, s.offhand, cx + tW * 0.72, tTop + 3.1 * u, u, T);
    P.l3(fsx, shY, handX, handY, 1.9 * u * b, sleeve);
    if (s.bracer) P.l(fsx + (handX - fsx) * 0.62, shY + (handY - shY) * 0.62, fsx + (handX - fsx) * 0.9, shY + (handY - shY) * 0.9, 2 * u * b * 0.85, s.bracer);
    if (s.glove) P.e(handX, handY, 1 * u, 1 * u, s.glove); else P.e(handX, handY, 0.95 * u, 0.95 * u, skin);
    if (Wp) {
      const wa = thr === 1 ? (/spear|lance|pike|pitchfork|trident|javelin|halberd|glaive|harpoon/.test(kind) ? -0.18 : -2.75) : kind === 'staff' ? -1.45 + (pose.atk === 2 ? 0.9 : pose.atk === 1 ? -0.25 : 0) : /crossbow|arbalest/.test(kind) ? a : a;
      weapon(P, g, Wp, handX, handY, wa, u, T, pose); wAng = wa;
    }
    if (s.offhand && /book|flask|symbol/.test(s.offhand.kind)) offhand(P, s.offhand, bex + 1.6 * u, bey - 1.5 * u, u, T);
    if (s.offWeapon && !pose.unarmed) { // dual wield: second blade in the back hand
      const ow = s.offWeapon, oa = pose.atk === 2 ? -2.2 : pose.atk === 1 ? 0.6 : 1.9 + sw * 0.2;
      weapon(P, g, ow, bex, bey, oa, u, T, pose);
    }

    };
    if (thr === 1) frontArm();
    // --- head
    if (s.hood) P.e3(hx - 0.2 * u, hy + 0.1 * u, hr * 1.28, hr * 1.22, s.hood);
    if (s.hair && s.hairStyle === 'long') P.p3([[hx - hr * 0.9, hy - hr * 0.6], [hx + hr * 0.2, hy - hr * 0.9], [hx - hr * 0.3, hy + hr * 2.1], [hx - hr * 1.2, hy + hr * 1.8]], s.hair);
    if (s.hood) { P.e(hx + hr * 0.25, hy + hr * 0.12, hr * 0.82, hr * 0.85, skinD); P.e(hx + hr * 0.18, hy + hr * 0.05, hr * 0.72, hr * 0.76, skin); P.e(hx - hr * 0.35, hy - hr * 0.25, hr * 0.7, hr * 0.85, s.hood); }
    else { P.e(hx + 0.3, hy + 0.3, hr, hr * 1.02, skinD); P.e(hx - 0.2, hy - 0.2, hr - 0.4, hr * 0.98 - 0.4, skin); }
    P.e(hx + hr * 0.95, hy + hr * 0.15, hr * 0.28, hr * 0.24, skin); // nose
    if (s.ears === 'elf' && !s.hood) { P.p([[hx - hr * 0.6, hy - hr * 0.05], [hx - hr * 1.75, hy - hr * 1.0], [hx - hr * 0.55, hy + hr * 0.4]], skin); P.l(hx - hr * 0.7, hy, hx - hr * 1.4, hy - hr * 0.7, 0.6, skinD); }
    else if (!s.hood) P.e(hx - hr * 0.45, hy + hr * 0.1, hr * 0.26, hr * 0.32, skinD); // ear
    if (s.hair && !s.hood && s.hairStyle !== 'bald') {
      P.e(hx - hr * 0.25, hy - hr * 0.5, hr * 0.98, hr * 0.62, s.hair);
      P.e(hx - hr * 0.55, hy - hr * 0.1, hr * 0.5, hr * 0.62, s.hair);
      P.px(hx - hr * 0.3, hy - hr * 0.85, shade(s.hair, 0.35));
      if (s.hairStyle === 'curly') for (let k = 0; k < 4; k++) P.e(hx - hr * 0.8 + k * hr * 0.45, hy - hr * 0.8, hr * 0.28, hr * 0.28, shade(s.hair, k % 2 ? 0.15 : -0.1));
      if (s.hairStyle === 'braid') P.l(hx - hr * 0.8, hy, hx - hr * 1.2, hy + hr * 1.8, 1.2, s.hair);
      if (s.hairStyle === 'bun') P.e(hx - hr * 0.7, hy - hr * 0.85, hr * 0.45, hr * 0.45, s.hair);
    }
    if (s.beard) { P.p([[hx - hr * 0.35, hy + hr * 0.15], [hx + hr * 1.05, hy + hr * 0.15], [hx + hr * 0.5, hy + hr * (s.beardLen || 1.6)], [hx - hr * 0.1, hy + hr * (s.beardLen || 1.6) * 0.8]], s.beard); P.px(hx + hr * 0.3, hy + hr * 0.6, shade(s.beard, 0.3)); }
    // face: the eye is a pixel pair facing forward — the white behind, the black pupil in front — under a brow
    // (casters whose eyes used to glow keep the glow on the brow instead)
    const ex = hx + hr * 0.33 - (hr >= 6 ? 2 : 1) - 0.6, ey = hy + hr * 0.08; // pupil a third of the way back from the face, the white just behind it
    const eyeAt = [], eye2 = (y = ey, x = ex) => { const X = Math.round(x), Y = Math.round(y), k = hr >= 6 ? 2 : 1; P.r(X, Y, k, k, '#ffffff'); P.r(X + k, Y, k, k, '#140c10'); eyeAt.push([X, Y, k]); };
    if (s.mask) P.r(hx - hr * 0.1, hy + hr * 0.18, hr * 1.25, hr * 0.55, s.mask);
    P.r(ex - 1.3, ey - 1.2, 3, 1, s.glowEyes || shade(s.hair || skin, -0.35)); // brow
    if (!s.mask && !s.beard) P.px(hx + hr * 0.55, hy + hr * 0.55, shade(skin, -0.45));
    if (s.scar) P.l(hx + hr * 0.1, hy - hr * 0.5, hx + hr * 0.6, hy + hr * 0.3, 0.6, '#a04a4a');
    if (s.warpaint) { P.r(hx + hr * 0.1, hy + hr * 0.05, hr * 0.8, 1, s.warpaint); }
    eye2(); // after scars and paint, so face markings sit under the eye
    // headgear
    let crestY = hy - hr;
    const HG = s.headgear;
    if (HG === 'straw') { P.e3(hx, hy - hr * 0.62, hr * 1.95, hr * 0.42, '#e8c860'); P.e3(hx - hr * 0.05, hy - hr * 1.0, hr * 0.95, hr * 0.62, '#d8b850'); P.r(hx - hr * 0.95, hy - hr * 0.8, hr * 1.9, 1, s.hatBand || '#a0302a'); crestY = hy - hr * 1.5; }
    if (HG === 'cap') { P.e3(hx - hr * 0.05, hy - hr * 0.5, hr * 1.05, hr * 0.68, s.capCol || LEATHER); P.r(hx - hr * 1.05, hy - hr * 0.35, hr * 2.1, 1, shade(s.capCol || LEATHER, -0.35)); crestY = hy - hr * 1.1; }
    if (HG === 'kettle') { P.e3(hx, hy - hr * 0.55, hr * 1.1, hr * 0.7, s.helmCol || IRON); P.e(hx, hy - hr * 0.32, hr * 1.7, hr * 0.32, shade(s.helmCol || IRON, -0.15)); P.px(hx - hr * 0.4, hy - hr * 0.95, STEEL_L); crestY = hy - hr * 1.2; }
    if (HG === 'nasal') { P.e3(hx, hy - hr * 0.5, hr * 1.08, hr * 0.78, s.helmCol || STEEL); P.r(hx + hr * 0.55, hy - hr * 0.4, 1, hr * 0.8, STEEL_D); P.px(hx - hr * 0.3, hy - hr * 1.0, STEEL_L); crestY = hy - hr * 1.25; }
    if (HG === 'great') { P.e3(hx, hy - hr * 0.1, hr * 1.18, hr * 1.12, s.helmCol || STEEL); P.r(hx + hr * 0.1, hy - hr * 0.12, hr * 1.1, 1, '#1a1418'); P.r(hx + hr * 0.55, hy + hr * 0.2, 1, hr * 0.5, STEEL_D); if (s.helmTrim) P.r(hx - hr * 1.1, hy - hr * 0.55, hr * 2.2, 1, s.helmTrim); crestY = hy - hr * 1.2; }
    if (HG === 'coif') { P.e3(hx - hr * 0.1, hy - hr * 0.15, hr * 1.15, hr * 1.12, '#9aa2ac'); P.e(hx + 0.2 * u, hy + 0.05 * u, hr * 0.72, hr * 0.62, skin); dots(P, hx - hr, hy - hr, hr * 0.8, hr * 1.4, '#6a727c', 2, 3); eye2(); crestY = hy - hr * 1.2; }
    if (HG === 'wizard' || HG === 'witch') {
      const hc = s.hatCol || top, br = HG === 'witch' ? 2.0 : 1.75;
      P.e3(hx, hy - hr * 0.62, hr * br, hr * 0.38, hc);
      const tipX = hx - hr * (HG === 'witch' ? 1.4 : 0.6), tipY = hy - hr * (HG === 'witch' ? 3.2 : 3.6);
      P.p3([[hx - hr * 0.95, hy - hr * 0.7], [hx + hr * 0.95, hy - hr * 0.7], [tipX + (HG === 'witch' ? hr * 0.4 : 0), tipY + (HG === 'witch' ? hr * 0.6 : 0)], [tipX, tipY]], hc);
      if (s.hatBand) P.r(hx - hr * 0.95, hy - hr * 0.9, hr * 1.9, Math.max(1, 0.6 * u), s.hatBand);
      if (s.hatStars) { P.px(hx - hr * 0.2, hy - hr * 1.6, '#fff4b0'); P.px(hx - hr * 0.5, hy - hr * 2.4, '#fff4b0'); P.px(hx + hr * 0.3, hy - hr * 1.2, '#ffffff'); }
      if (s.hatGem) P.e(hx, hy - hr * 0.85, 0.8, 0.8, s.hatGem);
      crestY = tipY;
    }
    if (HG === 'antlers' || HG === 'antlerhelm') {
      const ac = s.antlerCol || '#d8c8a0';
      if (HG === 'antlerhelm') P.e3(hx, hy - hr * 0.5, hr * 1.05, hr * 0.7, '#6a4a2a');
      for (const sgn of [-1, 1]) { const bx = hx + sgn * hr * 0.45, by = hy - hr * 0.8; P.l(bx, by, bx + sgn * hr * 0.6 - hr * 0.4, by - hr * 1.6, 1, ac); P.l(bx + sgn * hr * 0.3 - hr * 0.2, by - hr * 0.9, bx + sgn * hr * 1.1 - hr * 0.3, by - hr * 1.2, 0.9, ac); P.l(bx + sgn * hr * 0.4 - hr * 0.3, by - hr * 1.3, bx + sgn * hr * 0.1 - hr * 0.6, by - hr * 2.0, 0.9, ac); }
      crestY = hy - hr * 2.4;
    }
    if (HG === 'hornhood') { P.l(hx - hr * 0.5, hy - hr * 0.8, hx - hr * 1.3, hy - hr * 1.9, 1.3, '#3a3040'); P.l(hx + hr * 0.4, hy - hr * 0.8, hx + hr * 0.9, hy - hr * 2.0, 1.3, '#3a3040'); crestY = hy - hr * 2; }
    if (s.circlet) { P.r(hx - hr * 0.95, hy - hr * 0.55, hr * 1.9, 1, s.circlet); if (s.circletGem) P.px(hx + hr * 0.15, hy - hr * 0.55, s.circletGem); }
    if (s.crown) { P.r(hx - hr * 0.9, hy - hr * 1.0, hr * 1.8, 1, s.crown); for (let k = 0; k < 4; k++) P.px(hx - hr * 0.8 + k * hr * 0.55, hy - hr * 1.2 - (k % 2), s.crownGem && k === 1 ? s.crownGem : s.crown); }
    if (s.plume) { P.p([[hx - hr * 0.1, crestY + 0.5], [hx - hr * 1.7, crestY - hr * 0.6], [hx - hr * 1.2, crestY - hr * 0.1], [hx - hr * 0.3, crestY + hr * 0.1]], s.plume); P.px(hx - hr * 1.3, crestY - hr * 0.4, shade(s.plume, 0.35)); }
    if (HG && HG !== 'great') eye2(); // eyes always readable under brims and helms (masks only cover the lower face)
    if (HG === 'great') eye2(hy - hr * 0.12, Math.max(ex, hx + hr * 0.1 + 0.5)); // a great helm shows the eye through its visor slit (kept inside the slit)
    if (s.halo) { const hy2 = Math.min(crestY, hy - hr) - hr * 1.0, hc = s.halo; // floating ring with a clear gap above the head
      g.save(); g.strokeStyle = hc; g.lineWidth = 1.1; g.beginPath(); g.ellipse(hx - hr * 0.1, hy2, hr * 1.25, hr * 0.55, -0.1, 0, Math.PI * 2); g.stroke(); g.restore();
      P.px(hx - hr * 0.9, hy2 - hr * 0.3, '#ffffff'); P.px(hx + hr * 0.8, hy2 + hr * 0.3, shade(hc, -0.25)); }
    if (s.feather) P.l(hx - hr * 0.6, hy - hr * 0.8, hx - hr * 1.6, hy - hr * 1.9, 1, s.feather);
    // floating orbs / embers around the caster
    if (s.orbs) { const f = ph * 1.57; for (let k = 0; k < s.orbs; k++) { const a = f + k * (6.283 / s.orbs); P.e(cx + Math.cos(a) * tW * 1.1, tTop - 0.5 * u + Math.sin(a) * 1.4 * u, 0.9, 0.9, s.orbCol || '#8af0ff'); P.px(cx + Math.cos(a) * tW * 1.1 - 0.3, tTop - 0.8 * u + Math.sin(a) * 1.4 * u, '#ffffff'); } }
    if (s.embers) { const R = rng(ph * 11 + 3); for (let k = 0; k < s.embers; k++) P.px(cx - tW + R() * tW * 2.2, tTop - 2 * u + R() * (fy - tTop), R() < 0.5 ? '#ff8a2a' : '#ffd040'); }

    if (shieldLike && blk) { offhand(P, s.offhand, bex, bey, u, T); P.e(bex - 1.9 * u, bey + 0.6 * u, 0.8 * u, 0.8 * u, bHand); } // shield up, the back hand's fingers round its rim
    // --- front arm + weapon
    if (thr !== 1) frontArm();
    finish(c, h, ph, T, s);
    { // the shading pass dims the eye a touch: put back a pure white and black wherever the eye still shows (not where an arm or weapon covers it)
      const g2 = c.getContext('2d');
      for (const [X, Y, k] of eyeAt) { const d = g2.getImageData(X, Y, 2 * k, 1).data, j = 4 * k;
        if (d[3] && d[j + 3] && d[0] > 190 && d[1] > 190 && d[2] > 190 && d[j] + d[j + 1] + d[j + 2] < 70) { g2.fillStyle = '#ffffff'; g2.fillRect(X, Y, k, k); g2.fillStyle = '#140c10'; g2.fillRect(X + k, Y, k, k); } }
    }
    // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor
    const rl = (x, y) => [x - cx, y - fy], legAt = (o) => { const lx = cx + o, ex2 = lx + o * 0.15; return [rl(lx, hipY + 0.3 * u), rl((lx + ex2) / 2, (hipY + fy - 1.3 * u) / 2 + 0.2 * u), rl(ex2, fy - 1.3 * u)]; };
    const [hB2, kB2, fB2] = legAt(-sw * 1.6 * u - 0.6 * u), [hF2, kF2, fF2] = legAt(sw * 1.6 * u + 0.6 * u), fArm = handX || handY;
    const joints = { neck: rl((cx + hx) / 2, tTop + 0.2 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr, tw: tW * 0.52, aw: 0.95 * u * b, lw: 0.95 * u * b, robe: robe || undefined,
      shB: rl(bax, shY), elB: rl((bax + bex) / 2, (shY + bey) / 2), haB: rl(bex, bey),
      shF: fArm ? rl(cx + tW * 0.36, shY) : null, elF: fArm ? rl((cx + tW * 0.36 + handX) / 2, (shY + handY) / 2) : null, haF: fArm ? rl(handX, handY) : null,
      hipF: hF2, knF: kF2, ftF: fF2, hipB: hB2, knB: kB2, ftB: fB2 };
    if (wAng != null && !/bow|hand/.test(s.weapon.kind)) joints.wpn = { at: rl(handX, handY), dir: [Math.cos(wAng), Math.sin(wAng)], w: 0.75 * u }; // what the hand holds, pointing that way
    return { c, ax: cx, ay: fy, h: fy - (hy - hr * 1.1), face: { x: hx + hr * 0.2, y: hy, r: hr * 1.15 }, hand: [handX - cx, handY - fy], joints };
  }
  function finish(c, h, ph, T, s) { A.finish(c, { seed: h * 13 + ph * 3 + T * 101 + (s.seed || 0), noise: s.noise || 0.06, grad: 0.1 }); }

  // expose helpers to the other parts of this file
  G._H = { painter, humanoid, weapon, offhand, dots, GOLD, GOLD_D, STEEL, STEEL_D, STEEL_L, IRON, LEATHER, LEATHER_D, WOOD, WOOD_D };
})();

// ---------- per-tier gear specs for humanoid units ----------
(() => {
  const H = G._H, { GOLD, GOLD_D, STEEL, STEEL_L, IRON, LEATHER, LEATHER_D, WOOD } = H;
  const T3 = (T, a, b, c) => (T >= 3 ? c : T >= 2 ? b : a);
  const SP = {
    farmer: (T) => Object.assign({ h: 15, skin: '#e3a57c', hair: '#7a4a20', pants: '#6b4a2e', seed: 1 },
      T === 1 ? { top: '#5a7bb0', headgear: 'straw', weapon: { kind: 'pitchfork' }, belt: '#c8a878', buckle: '#a08050' }
      : T === 2 ? { top: '#9a8a62', armor: 'padded', headgear: 'kettle', weapon: { kind: 'pitchfork', bound: true }, wraps: '#c8b890', pouch: '#7a5a34' }
      : { top: '#6a6e78', armor: 'chain', tabard: '#3a5aa0', tabardMark: '#e8dcc0', headgear: 'kettle', helmCol: STEEL, weapon: { kind: 'scythe' }, pauldron: LEATHER, bracer: LEATHER, scar: true, beard: '#6a3a18', beardLen: 1.2 }),
    hobbit: (T) => Object.assign({ h: 11, head: 1.18, skin: '#eab48c', hair: '#7a4a20', hairStyle: 'curly', pants: '#7a5a34', feet: 'bare', hairyFeet: true, seed: 2 },
      T === 1 ? { top: '#3f7a3a', collar: '#e8dcc0', weapon: { kind: 'dagger' }, belt: '#5a3a20' }
      : T === 2 ? { top: '#4a6a3a', armor: 'leather', back: 'pack', cape: '#6a7a4a', weapon: { kind: 'shortsword' }, pouch: '#a07a40' }
      : { top: '#3a5a3a', armor: 'mithril', cape: '#3a5a4a', capeTrim: '#c8d8c8', weapon: { kind: 'glowblade' }, collar: '#c8b070' }),
    archer: (T) => Object.assign({ h: 15, skin: '#e0a07a', hair: '#5a3a20', pants: '#4a3a2a', seed: 3 },
      T === 1 ? { top: '#7a5a3a', hood: '#4f6f3a', weapon: { kind: 'bow' }, back: 'quiver' }
      : T === 2 ? { top: '#6a5a3a', hood: '#3f5f2f', armor: 'leather', weapon: { kind: 'longbow' }, back: 'quiver+', bracer: LEATHER, bootCuff: '#7a5a34' }
      : { top: '#5a4a3a', headgear: 'coif', armor: 'brigandine', armorCol: '#7a2a2a', weapon: { kind: 'recurve', tips: STEEL_L }, back: 'quiver+', fletch: GOLD, pauldron: LEATHER, bracer: LEATHER_D, cape: '#2a4a2a' }),
    footman: (T) => Object.assign({ h: 16, build: 1.1, skin: '#e0a07a', hair: '#4a3020', seed: 4 },
      T === 1 ? { top: '#9a8a6a', armor: 'padded', pants: '#5a5040', headgear: 'kettle', offhand: { kind: 'round', col: WOOD }, weapon: { kind: 'shortsword' } }
      : T === 2 ? { top: '#5a6470', armor: 'chain', tabard: '#3a5aa0', pants: '#4a5060', headgear: 'nasal', offhand: { kind: 'kite', col: '#3a5aa0', emblem: 'cross', ec: '#e8e8f0', rim: STEEL }, weapon: { kind: 'longsword' }, greaves: IRON, glove: '#5a4030' }
      : { top: '#4a5060', armor: 'plate', plateTrim: GOLD, pauldron: STEEL, pauldronTrim: GOLD, pants: '#3a4050', headgear: 'great', helmTrim: GOLD, plume: '#c8202a', offhand: { kind: 'heater', col: '#2a3a8a', emblem: 'lion', ec: GOLD, rim: GOLD }, weapon: { kind: 'bastard', hilt: GOLD }, greaves: STEEL, glove: STEEL, cape: '#8a1a2a' }),
    pyro: (T) => Object.assign({ h: 16, skin: '#e0a07a', robe: true, top: '#b0302a', hood: '#7a1a14', seed: 5 },
      T === 1 ? { weapon: { kind: 'staff', head: 'ember' } }
      : T === 2 ? { robeTrim: '#e8a030', runes: 4, runeCol: '#ffb040', weapon: { kind: 'staff', head: 'gem', gemCol: '#ff3a1a' }, embers: 3, bracer: '#5a1a10' }
      : { robeTrim: GOLD, runes: 8, runeCol: '#ffd040', headgear: 'hornhood', cape: '#4a0a08', capeTatter: true, weapon: { kind: 'staff', head: 'orbit', gemCol: '#ff7a1a', shaft: '#3a1a10' }, embers: 9, glowEyes: '#ffc040' }),
    archmage: (T) => Object.assign({ h: 17, skin: '#e0a07a', robe: true, top: '#3a3ab0', headgear: 'wizard', beard: '#e8e8e8', seed: 6 },
      T === 1 ? { weapon: { kind: 'staff', head: 'crystal' } }
      : T === 2 ? { stars: 6, hatStars: true, hatBand: '#d0d0dc', robeTrim: '#d0d0dc', weapon: { kind: 'staff', head: 'crystal', gemCol: '#aaffff' }, offhand: { kind: 'book', col: '#2a2a7a', glyph: '#8af0ff' }, beardLen: 2 }
      : { stars: 12, hatStars: true, hatBand: GOLD, hatGem: '#8af0ff', robeTrim: GOLD, weapon: { kind: 'staff', head: 'orbit', shaft: '#e8dcc0' }, orbs: 3, glowEyes: '#9af8ff', cape: '#1e1e6a', beardLen: 2.7 }),
    elf: (T) => Object.assign({ h: 16, build: 0.85, skin: '#f0caa0', hair: '#f0e08a', ears: 'elf', pants: '#2f5a3a', seed: 7 },
      T === 1 ? { top: '#3f8a5a', weapon: { kind: 'bow', col: '#c8a060' }, back: 'quiver', fletch: '#f0f0f0' }
      : T === 2 ? { top: '#2f6a4a', armor: 'leafmail', cape: '#2f6a4a', weapon: { kind: 'longbow', col: '#a07a40' }, back: 'quiver', bracer: '#5a7a3a', circlet: '#d0d8e0', fletch: '#f0f0f0' }
      : { top: '#2a5a4a', armor: 'mithril', hairStyle: 'long', cape: '#1e5a4a', capeTrim: '#d0e8d8', weapon: { kind: 'recurve', col: '#f0ecd8', glow: '#a0ffe0', vine: true, tips: GOLD }, back: 'quiver+', fletch: '#a0ffe0', circlet: GOLD, circletGem: '#5affb0', bracer: '#c8d8c8' }),
    elf_ranger: (T) => Object.assign({ h: 16, build: 0.85, skin: '#e8c098', hair: '#c8a060', ears: 'elf', hood: '#2a4a38', pants: '#24402f', seed: 8 },
      T === 1 ? { top: '#2f5f4a', armor: 'leather', armorCol: '#4a5a3a', weapon: { kind: 'bow' }, back: 'quiver' }
      : T === 2 ? { top: '#2a5040', armor: 'leather', armorCol: '#3a4a2a', cape: '#2a4a2a', weapon: { kind: 'longbow', col: '#6a4a2a' }, back: 'quiver+', bracer: LEATHER, pauldron: '#5a4a2a' }
      : { top: '#24402f', armor: 'leafmail', cape: '#3a5a2a', capeTatter: true, weapon: { kind: 'greatbow', col: '#4a3a20', vine: true, tips: '#e8e8e8' }, back: 'quiver+', fletch: '#3aa86a', familiar: 'hawk', warpaint: '#2a5a3a', pauldron: '#6a4a2a', bracer: LEATHER_D }),
    shadowblade: (T) => Object.assign({ h: 16, build: 0.85, skin: '#d8b890', hair: '#2a2236', ears: 'elf', hood: '#1a1628', top: '#2a2440', pants: '#1e1a30', boots: '#141018', seed: 9 },
      T === 1 ? { weapon: { kind: 'twin', col: '#c8c8d8' }, offWeapon: { kind: 'twin', col: '#c8c8d8' } }
      : T === 2 ? { mask: '#14101e', armor: 'leather', armorCol: '#2a2236', cape: '#1a1628', capeTatter: true, weapon: { kind: 'curved', col: '#d8c8ff' }, offWeapon: { kind: 'curved', col: '#d8c8ff' }, bracer: '#3a3048' }
      : { mask: '#14101e', armor: 'leather', armorCol: '#221a30', cape: '#120e1c', capeTatter: true, capeW: 1.5, weapon: { kind: 'curved', col: '#3a2a5a', glow: '#c070ff' }, offWeapon: { kind: 'curved', col: '#3a2a5a', glow: '#c070ff' }, glowEyes: '#c070ff', orbs: 2, orbCol: '#6a3a9a', bracer: '#3a3048' }),
    // ----- new humanoids -----
    crossbow: (T) => Object.assign({ h: 15, skin: '#e2a67a', hair: '#3a2a18', pants: '#4a4030', seed: 10 },
      T === 1 ? { top: '#5a6e8a', armor: 'padded', headgear: 'cap', capCol: '#4a6a3a', feather: '#e8e0c8', pouch: '#7a5a34', weapon: { kind: 'crossbow' } }
      : T === 2 ? { top: '#8a3a2a', armor: 'leather', headgear: 'kettle', back: 'pavise', weapon: { kind: 'heavycrossbow' }, bracer: LEATHER, pouch: '#7a5a34' }
      : { top: '#4a4a52', armor: 'plate', pauldron: STEEL, headgear: 'kettle', helmCol: STEEL, plume: '#2a5ac8', back: 'pavise', paviseCol: '#2a3a6a', weapon: { kind: 'arbalest' }, greaves: STEEL, glove: STEEL }),
    sentinel: (T) => Object.assign({ h: 16, build: 0.95, skin: '#f0d0a8', hair: '#d8e0a0', ears: 'elf', pants: '#3a5a2a', boots: '#4a3a20', seed: 11 },
      T === 1 ? { top: '#4a7a3a', weapon: { kind: 'spear', shaft: '#c8a878' }, offhand: { kind: 'leaf', col: '#4a8a3a' } }
      : T === 2 ? { top: '#3a5a2a', armor: 'bark', headgear: 'cap', capCol: '#6a4a2a', weapon: { kind: 'glaive', shaft: '#8a6a3a' }, offhand: { kind: 'leaf', col: '#3a7a3a' }, greaves: '#6a4a2a', pauldron: '#6a4a2a' }
      : { top: '#3a5a2a', armor: 'livingwood', headgear: 'antlerhelm', weapon: { kind: 'glaive', shaft: '#6a5a3a', metal: '#9affd8', gem: '#5affb0', tassel: '#ff9ac8' }, offhand: { kind: 'leaf', col: '#5a9a3a' }, greaves: '#5a6a2a', pauldron: '#5a6a2a', cape: '#3a6a2a', capeTatter: true }),
    torch: (T) => Object.assign({ h: 15, skin: '#d8a078', hair: '#2a1a10', pants: '#5a4a38', seed: 12 },
      T === 1 ? { top: '#8a7a5a', weapon: { kind: 'torch' }, belt: '#5a4a30', feet: 'bare' }
      : T === 2 ? { top: '#7a6a4a', armor: 'leather', armorCol: '#6a4a2a', headgear: 'cap', capCol: '#8a2a1a', flasks: 2, weapon: { kind: 'torch' } }
      : { top: '#5a4a3a', armor: 'studded', mask: '#3a3030', headgear: 'cap', capCol: '#3a3030', flasks: 3, pauldron: LEATHER, weapon: { kind: 'brazier' }, embers: 4, bracer: LEATHER_D }),
    witch: (T) => Object.assign({ h: 15, skin: '#d8b8a0', hair: '#3a2a20', hairStyle: 'long', robe: true, top: '#5a4a6a', seed: 13 },
      T === 1 ? { collar: '#7a6a4a', weapon: { kind: 'staff', head: 'crook', shaft: '#6a4a2a' }, pouch: '#6a5a3a' }
      : T === 2 ? { headgear: 'witch', hatCol: '#3a2a4a', hatBand: '#7ad850', robeTrim: '#6a8a3a', weapon: { kind: 'staff', head: 'skull', shaft: '#5a3a2a' }, offhand: { kind: 'flask', col: '#7ad850' } }
      : { headgear: 'witch', hatCol: '#2a1a3a', hatBand: '#7ad850', robeTrim: '#7ad850', runes: 6, runeCol: '#7ad850', familiar: 'raven', cape: '#2a1a3a', capeTatter: true, weapon: { kind: 'staff', head: 'skull', shaft: '#3a2a1a' }, glowEyes: '#9aff6a', offhand: { kind: 'flask', col: '#9aff6a' } }),
    hdruid: (T) => Object.assign({ h: 15, skin: '#d8a880', hair: '#5a3a20', hairStyle: 'braid', robe: true, top: '#6a5a3a', seed: 14 },
      T === 1 ? { collar: '#c8b090', weapon: { kind: 'staff', head: 'leaf' } }
      : T === 2 ? { collar: '#c8b090', headgear: 'antlers', robeTrim: '#5a8a3a', sash: '#7a9a4a', weapon: { kind: 'staff', head: 'leaf', shaft: '#6a5a2a' } }
      : { headgear: 'antlers', antlerCol: '#e8dcc0', cape: '#4a7a3a', capeTatter: true, robeTrim: '#7ab050', weapon: { kind: 'staff', head: 'bloom', shaft: '#5a4a2a' }, orbs: 2, orbCol: '#bfff7a', circlet: '#ff9ac8' }),
    warlock: (T) => Object.assign({ h: 16, skin: '#c8b8b0', hair: '#1a1420', robe: true, top: '#2a2230', hood: '#1a1420', seed: 15 },
      T === 1 ? { weapon: { kind: 'hand', glow: '#b04dff' } }
      : T === 2 ? { headgear: 'hornhood', robeTrim: '#5a2a6a', weapon: { kind: 'wand', glow: '#c070ff' }, offhand: { kind: 'book', col: '#4a1a3a', glyph: '#c070ff' } }
      : { headgear: 'hornhood', robeTrim: '#8a3aa0', runes: 8, runeCol: '#c070ff', cape: '#1a0a2a', capeTatter: true, capeTrim: '#8a3aa0', weapon: { kind: 'staff', head: 'eye', shaft: '#2a1a2a' }, glowEyes: '#d080ff', orbs: 3, orbCol: '#8a2ab0' }),
    weaver: (T) => Object.assign({ h: 16, build: 0.85, skin: '#f4dcc0', hair: '#e8f0ff', hairStyle: 'long', ears: 'elf', robe: true, top: '#d8e8f0', robeTrim: '#5ab0c0', seed: 16 },
      T === 1 ? { weapon: { kind: 'wand', glow: '#9affff', col: '#e8e0c8' } }
      : T === 2 ? { weapon: { kind: 'staff', head: 'crystal', gemCol: '#9affff', shaft: '#e8e0c8' }, runes: 5, runeCol: '#5ad8e8', circlet: '#d8e0e8' }
      : { weapon: { kind: 'staff', head: 'star', shaft: '#f0e8c8' }, runes: 6, runeCol: '#7ff0ff', stars: 8, circlet: GOLD, circletGem: '#ffffff', orbs: 3, orbCol: '#bff8ff', cape: '#a0d0e8', capeTrim: GOLD, glowEyes: '#bff8ff' }),
    edruid: (T) => Object.assign({ h: 16, build: 0.85, skin: '#e8c8a0', hair: '#c8a060', hairStyle: 'braid', ears: 'elf', robe: true, top: '#4a6a3a', seed: 17 },
      T === 1 ? { cape: '#3a6a2a', capeTatter: true, weapon: { kind: 'staff', head: 'leaf' } }
      : T === 2 ? { cape: '#3a6a2a', capeTatter: true, headgear: 'antlers', antlerCol: '#c8b890', sash: '#8aaa5a', weapon: { kind: 'staff', head: 'crook', shaft: '#4a6a2a' } }
      : { cape: '#2a5a2a', capeTatter: true, capeW: 1.3, headgear: 'antlers', antlerCol: '#e8dcc0', circlet: '#ff9ac8', weapon: { kind: 'staff', head: 'bloom', shaft: '#4a6a2a' }, orbs: 2, orbCol: '#ffd8f0', runes: 4, runeCol: '#bfff7a', glowEyes: '#bfff7a' }),
  };
  G._H.SP = SP;
  const bows = { archer: 1, elf: 1, elf_ranger: 1 };
  for (const key in SP) G.Art.register(key, (pose, tier) => H.humanoid(SP[key](tier), pose), { shoot: !!bows[key], throwPose: !bows[key], block: key === 'footman' });
})();

// ---------- big custom units: War Elephant, Colossus, Treant (id ent), druid beast forms ----------
(() => {
  const A = G.Art, K = G.SCALE, shade = A.shade, H = G._H, { GOLD, GOLD_D, STEEL, STEEL_D, STEEL_L, IRON, LEATHER, LEATHER_D, WOOD, WOOD_D } = H;
  const mk = (w, h) => { const [c, g] = A.canvas(Math.ceil(w), Math.ceil(h)); return [c, g, H.painter(g)]; };
  const wrinkles = (P, x, y, w, h, col, n, seed) => { const R = A.rng(seed); for (let k = 0; k < n; k++) { const xx = x + R() * w, yy = y + R() * h; P.l(xx, yy, xx + 1 + R() * 2, yy + (R() - 0.5) * 1.5, 0.6, col); } };
  // a small crewman: torso, head, cap/helm, optional bow or goad (faces right)
  const rider = (P, x, y, s, col, bow, helm) => {
    P.e3(x, y + 2.1 * s, 1.6 * s, 2.1 * s, col); P.l(x - 1.2 * s, y + 1.2 * s, x + 1.2 * s, y + 1.8 * s, 0.6 * s, shade(col, -0.3));
    P.e(x + 0.3 * s, y - 0.3 * s, 1.35 * s, 1.35 * s, '#d89a70'); P.e(x + 0.6 * s, y - 0.1 * s, 0.9 * s, 0.95 * s, '#e8b088');
    if (helm) { P.e3(x, y - 1.1 * s, 1.5 * s, 0.95 * s, helm); P.r(x - 1.5 * s, y - 0.55 * s, 3 * s, Math.max(1, 0.35 * s), shade(helm, -0.3)); P.px(x - 0.5 * s, y - 1.6 * s, shade(helm, 0.45)); }
    else P.e(x - 0.3 * s, y - 1.1 * s, 1.3 * s, 0.8 * s, '#4a3020');
    P.px(x + 0.9 * s, y - 0.2 * s, '#1a1418');
    if (bow === 'goad') P.l(x + 1 * s, y + 1.4 * s, x + 3.4 * s, y - 1.4 * s, 0.6 * s, WOOD_D);
    else if (bow) { P.l(x + 2 * s, y - 1.8 * s, x + 2.4 * s, y + 0.6 * s, 0.5 * s, WOOD); P.l(x + 2.4 * s, y + 0.6 * s, x + 2 * s, y + 3 * s, 0.5 * s, WOOD); P.l(x + 1.9 * s, y - 1.7 * s, x + 1.9 * s, y + 2.9 * s, 0.3 * s, '#e8e0c8'); P.e(x + 1.5 * s, y + 0.6 * s, 0.6 * s, 0.6 * s, '#d89a70'); } };

  // ===== WAR ELEPHANT =====
  // T1: red caparison, wicker basket, one archer + mahout · T2: studded leather barding and chanfron, canopied howdah, two archers, iron tusk caps
  // T3: steel lamellar barding, spiked steel chanfron, gold-sheathed tusk blades, shin plates, a battlemented tower with three helmed archers and a banner
  function elephant(pose, T) {
    const crew = pose.unarmed ? () => {} : rider; // (unarmed: the riderless beast, for its corpse once the crew has jumped clear)
    const k = (T === 3 ? 0.74 : 0.77) * G.artScale('war_elephant', T), TOP = 22, W = 118 * k, Hh = (104 + TOP) * k;
    const [c, g, P] = mk(W, Hh); g.scale(k, k); g.translate(0, TOP);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 1.2;
    const rear = pose.atk === 1 ? 1 : 0, gore = pose.atk === 2 ? 1 : 0;
    const skin = '#8c8a94', skD = shade(skin, -0.28), skL = shade(skin, 0.14), by = 58 - bob - rear * 4 + gore * 2;
    const leg = (x, o, near) => { const col = near ? skin : skD, top = by + 6, ft = 96;
      P.l3(x, top, x + o * 3, ft - 3, 10, col); P.e(x + o * 3 + 0.5, ft - 2, 6, 3, shade(col, -0.1)); for (let i = 0; i < 3; i++) P.e(x + o * 3 - 3 + i * 3, ft - 1.4, 1.1, 0.9, '#e8e4d8');
      wrinkles(P, x - 4, top + 8, 8, ft - top - 14, shade(col, -0.3), 4, x | 0);
      if (T === 3) { P.p3([[x + o * 2 - 5.5, ft - 22], [x + o * 2 + 5.5, ft - 22], [x + o * 3 + 5.8, ft - 9], [x + o * 3 - 5.8, ft - 9]], near ? STEEL : STEEL_D); P.r(x + o * 2 - 5.5, ft - 22, 11, 1.4, near ? GOLD : GOLD_D); }
      else if (T === 2) P.r(x + o * 2.6 - 5, ft - 12, 10, 2.4, near ? LEATHER : LEATHER_D); };
    leg(34, -sw * 0.8, false); leg(70 - rear * 3, sw * 0.8, false);
    P.l(20, by - 6, 15, by + 10 + sw, 1.6, skD); P.e(14.5, by + 12 + sw, 1.8, 2.6, '#3a3840');
    P.e3(50, by - 4, 32, 21, skin, 0.12); P.e(44, by - 16, 18, 6, skL);
    wrinkles(P, 24, by - 6, 50, 18, skD, 14, 5);
    const hx = 82 + gore * 2, hy = by - 14 - rear * 8 + gore * 6;
    P.e3(hx, hy, 14, 14, skin, 0.14); P.e(hx - 2, hy - 8, 8, 4, skL);
    // the ear, seen from outside: grey back of the ear with its folded top rim and veins (the pink inner face is hidden
    // against the head). Drawn after the barding so it lies over the cloth, as a real ear flops over a saddle blanket
    const ear = () => { const ex = hx - 10, ey = hy + 3, pt = (q) => q.map(([x, y]) => [ex + x, ey + y]);
      // a tall flap hanging from the side of the head: broad at the top, a ragged back edge, tapering to a lobe
      const flap = pt([[8, -11], [2, -13.5], [-5, -13], [-10, -9], [-11.5, -2], [-10.5, 5], [-7.5, 10.5], [-3, 15], [1, 13.5], [4, 8], [7, 1]]);
      const path = (q) => { g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); };
      path(flap); g.fillStyle = shade(skin, -0.05); g.fill(); g.lineJoin = 'round'; g.strokeStyle = '#34323a'; g.lineWidth = 1.4; g.stroke();
      path(pt([[7, -10.5], [2, -12.5], [-5, -12], [-9.5, -8.5], [-10, -4], [-4, -6], [3, -6.5], [7, -5]])); g.fillStyle = shade(skin, 0.07); g.fill(); // light along the top
      path(pt([[-10.5, 3], [-7.5, 10], [-3, 14], [0.5, 12.5], [-2, 8], [-6, 4]])); g.fillStyle = shade(skin, -0.22); g.fill(); // shadow in the lower back
      g.lineCap = 'round'; g.strokeStyle = skL; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ex - 9.5, ey - 8); g.quadraticCurveTo(ex - 4, ey - 13.5, ex + 7, ey - 10.5); g.stroke(); // the top edge folds forward
      g.strokeStyle = shade(skin, -0.32); g.lineWidth = 0.9; g.beginPath(); g.moveTo(ex - 9, ey - 6.2); g.quadraticCurveTo(ex - 3.5, ey - 11.4, ex + 6.5, ey - 8.6); g.stroke(); // the crease under that fold
      P.l(ex + 7.6, ey - 9, ex + 6.4, ey + 2, 1.2, skD); // where it hangs from the head
      for (const [x0, y0, x1, y1] of [[ex + 3, ey - 5, ex - 0.5, ey + 9], [ex - 1.5, ey - 5, ex - 6, ey + 6], [ex - 6, ey - 4, ex - 9.5, ey + 1]]) P.l(x0, y0, x1, y1, 0.55, shade(skin, -0.2)); }; // veins
    const trunk = [], tSw = sw * 2;
    for (let i = 0; i <= 10; i++) { const t = i / 10; trunk.push([hx + 9 + t * 8 + (rear ? t * t * 10 : gore ? t * 12 : tSw * t), hy + 6 + (rear ? -t * 26 + t * t * 6 : t * 28 - (gore ? t * 12 : 0)), 5.2 - t * 3]); }
    trunk.forEach(([x, y, r]) => P.e(x + 0.4, y + 0.4, r, r, skD));
    trunk.forEach(([x, y, r], i) => { P.e(x - 0.3, y - 0.3, r - 0.6, r - 0.6, skin); if (i % 2) P.l(x - r * 0.6, y, x + r * 0.6, y, 0.6, skD); });
    const tusk = T === 3 ? GOLD : '#efe8d4';
    g.lineCap = 'round'; g.strokeStyle = shade(tusk, -0.25); g.lineWidth = 3.4; g.beginPath(); g.moveTo(hx + 8, hy + 9); g.quadraticCurveTo(hx + 18, hy + 18 - gore * 4, hx + 24, hy + 10 - gore * 6); g.stroke();
    g.strokeStyle = tusk; g.lineWidth = 2.2; g.beginPath(); g.moveTo(hx + 8, hy + 8.5); g.quadraticCurveTo(hx + 18, hy + 17 - gore * 4, hx + 23.5, hy + 9.5 - gore * 6); g.stroke();
    if (T === 2) P.e(hx + 23, hy + 9.5 - gore * 6, 2, 2, IRON);
    if (T === 3) P.p([[hx + 22, hy + 7.5 - gore * 6], [hx + 31, hy + 5 - gore * 7], [hx + 23, hy + 12.5 - gore * 6]], STEEL_L);
    leg(40, sw * 0.8, true); leg(76 - rear * 4, -sw * 0.8, true);
    // head armour (chanfron) — the eye is painted after it, so it always shows
    if (T === 2) { P.p3([[hx - 6, hy - 13], [hx + 5, hy - 14.5], [hx + 11, hy - 8], [hx + 13, hy + 3], [hx + 9, hy + 6], [hx + 6, hy - 3], [hx - 2, hy - 6]], '#7a5030');
      for (const [x, y] of [[hx - 2, hy - 10], [hx + 3, hy - 11], [hx + 8, hy - 7], [hx + 10, hy - 1], [hx + 10, hy + 3]]) P.px(x, y, '#e0d0b0'); P.l(hx - 6, hy - 13, hx + 5, hy - 14.5, 1, '#5a3a20'); }
    if (T === 3) { P.p3([[hx - 7, hy - 13.5], [hx + 5, hy - 15.5], [hx + 12, hy - 8], [hx + 14, hy + 4], [hx + 9, hy + 7], [hx + 6, hy - 3], [hx - 3, hy - 6]], STEEL);
      P.l(hx - 7, hy - 13.5, hx + 5, hy - 15.5, 1.3, GOLD); P.l(hx + 12, hy - 8, hx + 14, hy + 4, 1, GOLD); P.l(hx + 1, hy - 12, hx + 9, hy - 6, 0.8, STEEL_L);
      P.p3([[hx + 1, hy - 14.5], [hx + 4, hy - 25], [hx + 7, hy - 14]], STEEL_L); P.e(hx + 9, hy - 1, 1.2, 1.2, '#c8202a'); }
    P.e(hx + 5, hy - 3, 2.6, 2.2, T >= 2 ? '#2a2228' : skD); P.e(hx + 5, hy - 3, 1.8, 1.6, '#1a1418'); P.px(hx + 4.5, hy - 3.6, '#ffffff'); if (T < 2) P.l(hx + 2, hy - 6, hx + 7, hy - 6.5, 0.8, skD);
    // barding + howdah. Crew are drawn before the front walls so they sit inside.
    if (T === 1) {
      P.p3([[32, by - 22], [66, by - 22], [70, by + 4], [28, by + 4]], '#a83030'); P.r(30, by - 1, 40, 2, '#f0c038'); P.e(49, by - 10, 5, 5, '#f0c038'); P.e(49, by - 10, 3, 3, '#a83030');
      for (let x = 30; x < 70; x += 3) P.l(x, by + 4, x + 0.5, by + 7, 1, '#f0c038');
      for (const x of [33, 49, 65]) { P.l(x, by + 4, x, by + 9, 0.6, '#8a7a50'); P.e(x, by + 10, 1.4, 1.6, GOLD); }
      crew(P, 50, by - 39, 2.3, '#6a5a3a', true);
      P.p3([[37, by - 33], [61, by - 33], [63, by - 22], [35, by - 22]], '#b08850');
      for (let x = 38; x < 62; x += 3) P.l(x, by - 32, x, by - 23, 0.7, '#7a5a30'); P.l(36, by - 28, 62, by - 28, 0.7, '#7a5a30'); P.r(36, by - 34, 26, 1.6, '#8a6a3a');
      ear();
      crew(P, hx - 9, hy - 18, 2.1, '#d8c8a0', 'goad');
    } else if (T === 2) {
      P.p3([[26, by - 24], [72, by - 24], [76, by + 8], [24, by + 8]], '#7a5030'); P.r(24, by + 5, 52, 2.4, '#5a3a20');
      for (let x = 30; x < 74; x += 6) for (let y = by - 18; y < by + 6; y += 8) P.px(x, y, '#e0d0b0');
      P.l(34, by - 38, 34, by - 54, 1.2, WOOD_D); P.l(64, by - 38, 64, by - 54, 1.2, WOOD_D);
      crew(P, 43, by - 45, 2.3, '#5a4a6a', true, IRON); crew(P, 56, by - 45, 2.3, '#6a5a3a', true, IRON);
      P.p3([[34, by - 38], [64, by - 38], [66, by - 22], [32, by - 22]], '#8a6238');
      for (let x = 35; x < 66; x += 5) P.l(x, by - 37, x, by - 23, 0.7, WOOD_D); P.r(32, by - 39, 34, 1.6, WOOD_D);
      P.e3(40, by - 30, 3.4, 3.4, '#b83a2a'); P.e(40, by - 30, 1.2, 1.2, IRON); P.e3(58, by - 30, 3.4, 3.4, '#3a5aa0'); P.e(58, by - 30, 1.2, 1.2, IRON);
      P.p3([[30, by - 54], [68, by - 54], [63, by - 60], [35, by - 60]], '#b83a2a'); for (let x = 32; x < 68; x += 4) P.p([[x, by - 54], [x + 2, by - 51], [x + 4, by - 54]], '#f0c038');
      ear();
      crew(P, hx - 9, hy - 19, 2.1, '#7a5030', 'goad', LEATHER);
    } else {
      P.p3([[24, by - 26], [74, by - 26], [78, by + 10], [22, by + 10]], STEEL);
      for (let x = 24; x < 78; x += 5) for (let y = by - 22; y < by + 8; y += 5) P.l(x + (y % 2), y, x + 3.5 + (y % 2), y, 0.7, STEEL_D); // lamellar rows
      P.r(22, by + 7, 56, 2, GOLD); P.r(24, by - 26, 50, 1.5, GOLD);
      for (let x = 26; x < 76; x += 7) P.p([[x, by + 10], [x + 2.4, by + 16], [x + 4.8, by + 10]], STEEL_L);
      P.l(64, by - 44, 64, by - 74, 1.4, WOOD_D); const fw = sw * 2; P.p3([[64, by - 74], [80 + fw, by - 71], [77 + fw, by - 67], [64, by - 65]], '#2a4ab8'); P.px(70, by - 70, GOLD); P.px(71, by - 69, GOLD);
      crew(P, 39, by - 52, 2.3, '#3a4a8a', true, STEEL); crew(P, 49, by - 53, 2.3, '#5a4a6a', true, STEEL); crew(P, 59, by - 52, 2.3, '#3a4a8a', true, STEEL);
      P.p3([[32, by - 44], [66, by - 44], [68, by - 24], [30, by - 24]], '#6a5a4a'); for (let y = by - 40; y < by - 25; y += 4) P.l(32, y, 67, y, 0.6, '#4a3e34');
      for (let x = 32; x < 68; x += 7) P.r(x, by - 48, 4.5, 4.5, '#6a5a4a'); P.r(30, by - 26, 38, 1.5, GOLD);
      for (const [x, col] of [[38, '#2a4ab8'], [49, '#c8202a'], [60, '#2a4ab8']]) { P.e3(x, by - 36, 3.6, 3.6, col); P.e(x, by - 36, 1.3, 1.3, GOLD); }
      ear();
      crew(P, hx - 9, hy - 20, 2.1, '#3a4a8a', 'goad', STEEL);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: 71 + ph * 5 + T * 13, noise: 0.08, grad: 0.12 });
    return { c, ax: 54 * k, ay: (97 + TOP) * k, h: (97 - (by - (T === 3 ? 74 : T === 2 ? 60 : 48))) * k, face: { x: (hx + 3) * k, y: (hy - 1 + TOP) * k, r: 9 * k } };
  }

  // ===== COLOSSUS (moving statue) =====
  function colossus(pose, T) {
    const k = (T === 3 ? 0.87 : T === 2 ? 0.83 : 0.79) * G.artScale('colossus', T), W = 110 * k, Hh = 118 * k;
    const [c, g, P] = mk(W, Hh); g.scale(k, k);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 1.4;
    const st = T === 3 ? '#b8b0a2' : '#9c968c', stD = shade(st, -0.3), stL = shade(st, 0.18), band = T >= 2 ? (T === 3 ? GOLD : '#b8783a') : null;
    const rune = T === 3 ? '#7ff8ff' : '#4ab8c8';
    const cx = 50, fy = 112, hip = 74 - bob, sh = 38 - bob;
    const blockLeg = (o, near) => { const col = near ? st : stD; P.l3(cx + o, hip, cx + o * 1.1, fy - 6, 12, col); P.p3([[cx + o - 7, fy - 7], [cx + o + 9, fy - 7], [cx + o + 10, fy], [cx + o - 7, fy]], shade(col, -0.05)); P.l(cx + o - 3, hip + 12, cx + o - 1, hip + 20, 0.8, shade(col, -0.35)); if (band) P.r(cx + o - 6, fy - 16, 12, 2.5, near ? band : shade(band, -0.25)); };
    const arm = (sx, sy, a1, a2, near) => { const col = near ? st : stD; const ex = sx + Math.cos(a1) * 18, ey = sy + Math.sin(a1) * 18, fx = ex + Math.cos(a2) * 16, fy2 = ey + Math.sin(a2) * 16;
      P.l3(sx, sy, ex, ey, 11, col); P.l3(ex, ey, fx, fy2, 10, col); P.e3(fx, fy2, 7, 6.5, col); P.l(fx - 3, fy2 - 1, fx + 3, fy2 - 1, 0.8, shade(col, -0.35));
      if (band) { P.l(ex + (fx - ex) * 0.5, ey + (fy2 - ey) * 0.5, ex + (fx - ex) * 0.62, ey + (fy2 - ey) * 0.62, 10.5, near ? band : shade(band, -0.25)); P.px(ex + (fx - ex) * 0.56 - 2, ey + (fy2 - ey) * 0.56 - 1, shade(band, 0.4)); }
      if (near && T >= 2) { P.px(ex - 2, ey + 3, rune); P.px(ex - 1, ey + 5, rune); }
      return [fx, fy2]; };
    blockLeg(-8 - sw * 5, false);
    const [a1, a2] = pose.atk === 1 ? [-2.1, -2.6] : pose.atk === 2 ? [0.6, 1.2] : [1.4 + sw * 0.15, 1.5 + sw * 0.1];
    arm(cx - 16, sh + 6, a1 + 0.2, a2 + 0.2, false);
    blockLeg(8 + sw * 5, true);
    P.p3([[cx - 22, sh], [cx + 22, sh], [cx + 15, hip], [cx - 15, hip]], st);
    P.e(cx - 9, sh + 10, 8, 6, stL); P.e(cx + 9, sh + 10, 8, 6, st); P.l(cx, sh + 4, cx, hip - 4, 0.8, stD);
    for (let i = 0; i < 3; i++) P.l(cx - 7, sh + 20 + i * 5, cx + 7, sh + 20 + i * 5, 0.8, stD);
    P.p3([[cx - 17, hip - 3], [cx + 17, hip - 3], [cx + 20, hip + 12], [cx - 20, hip + 12]], shade(st, -0.08));
    for (let x = cx - 16; x < cx + 18; x += 6) P.l(x, hip - 2, x + 1, hip + 11, 0.8, stD);
    if (band) { P.r(cx - 17, hip - 4, 34, 3, band); P.p([[cx - 6, sh + 1], [cx + 6, sh + 1], [cx, sh + 9]], band); }
    if (T < 3) { P.l(cx + 4, sh + 3, cx + 9, sh + 13, 0.7, '#3a3632'); P.l(cx + 9, sh + 13, cx + 6, sh + 20, 0.7, '#3a3632'); P.l(cx - 12, hip + 2, cx - 9, hip + 10, 0.7, '#3a3632'); }
    if (T === 1) { for (const [x, y] of [[cx - 20, sh + 2], [cx - 14, hip + 9], [cx + 12, sh + 1], [cx - 4, fy - 4]]) { P.e(x, y, 3, 1.6, '#4a7a3a'); P.px(x - 1, y - 1, '#6aa04a'); } }
    if (T >= 2) for (const [x, y] of [[cx - 8, sh + 14], [cx + 6, sh + 16], [cx - 1, sh + 26], [cx - 13, hip + 6], [cx + 12, hip + 6]]) { P.px(x, y, rune); P.px(x + 1, y + 1, rune); P.px(x, y + 2, rune); }
    const hx = cx + 4, hy = sh - 10;
    P.e3(hx, hy, 10, 11, st); // Corinthian helm
    P.p3([[hx + 2, hy + 2], [hx + 11, hy + 1], [hx + 10, hy + 11], [hx + 3, hy + 10]], st); // cheek guard
    P.r(hx + 1, hy - 1, 10, 2.4, '#1a1418'); P.r(hx + 6, hy + 1, 2, 8, '#1a1418'); // T-visor
    P.e(hx + 8, hy, 1.4, 1, T >= 2 ? rune : '#4a4440'); P.px(hx + 3, hy, T >= 2 ? rune : '#4a4440');
    const crest = T === 3 ? '#c8202a' : stD; // crest ridge from brow to nape
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.05 + i * 0.1); P.e(hx + Math.cos(a) * 9 - 1, hy - 2 + Math.sin(a) * 10 - 3, 3.2 - i * 0.12, 3.2, i % 2 ? crest : shade(crest, 0.12)); }
    if (T === 3) for (let i = 0; i < 6; i++) P.e(hx - 8 + i * 3.2, hy - 6 - Math.sin(i * 0.6) * 2, 1.5, 1.1, GOLD); // laurel
    const [fx, fy2] = arm(cx + 17, sh + 6, a1, a2, true);
    if (T === 3) { const hdx = Math.cos(a2), hdy = Math.sin(a2), L = pose.atk ? 22 : 13; P.l3(fx - hdx * 6, fy2 - hdy * 6, fx + hdx * L, fy2 + hdy * L, 3, '#6a5a4a'); const hx2 = fx + hdx * (L + 2), hy2 = fy2 + hdy * (L + 2);
      P.p3([[hx2 - hdy * 9 - hdx * 5, hy2 + hdx * 9 - hdy * 5], [hx2 + hdy * 9 - hdx * 5, hy2 - hdx * 9 - hdy * 5], [hx2 + hdy * 9 + hdx * 6, hy2 - hdx * 9 + hdy * 6], [hx2 - hdy * 9 + hdx * 6, hy2 + hdx * 9 + hdy * 6]], st);
      P.l(hx2 - hdy * 8, hy2 + hdx * 8, hx2 + hdy * 8, hy2 - hdx * 8, 1.2, GOLD); P.px(hx2, hy2, rune); }
    P.e3(cx + 18, sh + 2, 9, 6, st); P.e3(cx - 18, sh + 2, 8, 5.5, stD);
    if (band) P.l(cx + 10, sh + 5, cx + 26, sh + 5, 1.6, band);
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: 91 + ph * 7 + T * 3, noise: 0.14, grad: 0.1 });
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas px from the feet
    const rj = (x, y) => [(x - cx) * k, (y - fy) * k], armJ = (sx, sy, b1, b2) => { const ex = sx + Math.cos(b1) * 18, ey = sy + Math.sin(b1) * 18; return [rj(sx, sy), rj(ex, ey), rj(ex + Math.cos(b2) * 16, ey + Math.sin(b2) * 16)]; };
    const lgJ = (o) => [rj(cx + o, hip), rj(cx + o * 1.05, (hip + fy - 6) / 2), rj(cx + o * 1.1, fy - 4)];
    const [shF, elF, haF] = armJ(cx + 17, sh + 6, a1, a2), [shB, elB, haB] = armJ(cx - 16, sh + 6, a1 + 0.2, a2 + 0.2), [hipF, knF, ftF] = lgJ(8 + sw * 5), [hipB, knB, ftB] = lgJ(-8 - sw * 5);
    const joints = { neck: rj(cx + 2, sh - 1), pelvis: rj(cx, hip), head: rj(hx, hy - 1), hr: 11 * k, tw: 16 * k, aw: 5 * k, lw: 6 * k, shF, elF, haF, shB, elB, haB, hipF, knF, ftF, hipB, knB, ftB };
    if (T === 3) { const hdx = Math.cos(a2), hdy = Math.sin(a2), L = pose.atk ? 22 : 13; joints.wpn = [...rj(fx + hdx * 3, fy2 + hdy * 3), ...rj(fx + hdx * (L + 4), fy2 + hdy * (L + 4)), 3 * k]; }
    return { c, ax: cx * k, ay: fy * k, h: (fy - (hy - 14)) * k, face: { x: (hx + 3) * k, y: hy * k, r: 9 * k }, joints };
  }

  // ===== ENT =====
  function ent(pose, T) {
    const k = (T === 3 ? 0.76 : T === 2 ? 0.72 : 0.67) * G.artScale('ent', T), W = 120 * k, Hh = 128 * k;
    const [c, g, P] = mk(W, Hh); g.scale(k, k);
    const R = A.rng(400 + T);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 1.2;
    const bark = T === 1 ? '#7a5a3a' : T === 2 ? '#6a4a30' : '#5a4232', bkD = shade(bark, -0.35), bkL = shade(bark, 0.18);
    const leaf = T === 1 ? ['#5aa83a', '#76c04a', '#3f8a2e'] : T === 2 ? ['#3f8a2e', '#5aa03a', '#2f6a24'] : ['#4a8a34', '#6aaa44', '#2f6a24'];
    const cx = 56, fy = 122, hip = 82 - bob, sh = 46 - bob;
    const rootLeg = (o, near) => { const col = near ? bark : bkD; P.l3(cx + o, hip, cx + o * 1.2, fy - 6, 9, col);
      for (let i = -1; i <= 1; i++) P.l(cx + o * 1.2, fy - 6, cx + o * 1.2 + i * 7 + 2, fy, 3, col); P.l(cx + o - 2, hip + 6, cx + o - 1, fy - 12, 0.8, shade(col, -0.35)); };
    const branchArm = (sx, sy, a1, a2, near) => { const col = near ? bark : bkD; const ex = sx + Math.cos(a1) * 20, ey = sy + Math.sin(a1) * 20, fx = ex + Math.cos(a2) * 17, fy2 = ey + Math.sin(a2) * 17;
      P.l3(sx, sy, ex, ey, 8, col); P.l3(ex, ey, fx, fy2, 6, col);
      for (let i = 0; i < 4; i++) { const a = a2 + (i - 1.5) * 0.45; P.l(fx, fy2, fx + Math.cos(a) * 7, fy2 + Math.sin(a) * 7, 1.6, col); }
      if (near) for (let i = 0; i < 3; i++) P.e(ex + (fx - ex) * (0.3 + i * 0.25), ey + (fy2 - ey) * (0.3 + i * 0.25) - 3, 2.4, 1.6, leaf[i % 3]);
      return [fx, fy2]; };
    rootLeg(-7 - sw * 5, false);
    const [a1, a2] = pose.atk === 1 ? [-2.0, -2.5] : pose.atk === 2 ? [0.4, 1.0] : [1.2 + sw * 0.2, 1.6 + sw * 0.15];
    branchArm(cx - 11, sh + 8, a1 + 0.3, a2 + 0.3, false);
    rootLeg(7 + sw * 5, true);
    P.p3([[cx - 10, sh - 8], [cx - 4, sh - 11], [cx + 6, sh - 11], [cx + 13, sh - 7], [cx + 15, sh + 6], [cx + 12, sh + 22], [cx + 14, hip + 2], [cx + 10, hip + 7], [cx - 10, hip + 7], [cx - 13, hip + 1], [cx - 10, sh + 22], [cx - 12, sh + 6]], bark); // a lean trunk, narrowest at the waist
    for (let i = 0; i < 6; i++) { const x = cx - 9 + i * 4 + R() * 1.5; P.l(x, sh, x + (R() - 0.5) * 4, hip + 2, 1, bkD); P.l(x + 1.5, sh + 4, x + 1, hip - 4, 0.6, bkL); }
    P.e(cx + 7, sh + 22, 3, 4, bkD); P.e(cx + 7, sh + 22, 1.6, 2.4, '#2a1a10');
    if (T >= 2) { for (let i = 0; i < 6; i++) P.e(cx - 9 + R() * 20, sh + 6 + R() * 34, 3, 1.6, i % 2 ? '#5a8a3a' : '#4a7a2a'); P.e(cx - 11, hip - 6, 3, 1.4, '#c8b090'); P.r(cx - 11.5, hip - 6, 1, 3, '#e8dcc0'); P.e(cx - 13.5, hip - 2, 2.2, 1.1, '#d8a060'); }
    if (T === 3) for (let i = 0; i < 4; i++) { const x = cx - 9 + i * 6.4; P.l(x, sh - 2, x + 1, sh + 18 + (i % 2) * 8, 0.8, '#3a7a2a'); P.e(x + 1, sh + 18 + (i % 2) * 8, 1.2, 1.2, '#ff9ac8'); }
    const fxc = cx + 6, fyc = sh + 4, eye = T === 3 ? '#ffe070' : T === 2 ? '#c8f070' : '#a8d860';
    P.p3([[fxc - 8, fyc - 4], [fxc + 9, fyc - 5], [fxc + 8, fyc - 1], [fxc - 7, fyc]], bkD); P.l(fxc - 7, fyc - 4.5, fxc + 8, fyc - 5.5, 0.9, bkL); // heavy brow
    P.e(fxc + 1.5, fyc + 3.5, 2.2, 3, bkL); // knotted nose
    for (const ox of [-3.5, 5]) { P.e(fxc + ox, fyc + 1.4, 2.9, 2.3, '#1a1008'); P.e(fxc + ox, fyc + 1.4, 1.8, 1.4, eye); P.px(fxc + ox - 0.6, fyc + 0.8, '#ffffff'); }
    P.e(fxc + 1, fyc + 9, 4, 2.2 + (pose.atk ? 1.6 : 0), '#1a1008'); P.l(fxc - 3, fyc + 9, fxc + 5, fyc + 9, 0.7, shade(eye, -0.5));
    P.p([[fxc - 5, fyc + 10], [fxc + 7, fyc + 10], [fxc + 3, fyc + (T === 3 ? 24 : 18)], [fxc - 2, fyc + (T === 3 ? 22 : 16)]], T === 1 ? '#6a9a3a' : '#4a7a2a');
    if (T >= 2) { P.l3(cx - 10, sh - 8, cx - 26, sh - 24, 3.4, bark); P.l3(cx + 10, sh - 9, cx + 27, sh - 26, 3.4, bark); P.l3(cx, sh - 10, cx + 2, sh - 30, 3, bark); }
    // canopy: one leafy mass, dark underside, lit clumps up-left
    const crx = 19 + T * 3.4, cry = 13 + T * 2.5, ccy = sh - 16 - T * 2; // the crown a little narrower, to suit the leaner trunk
    P.e(cx + 1, ccy + 3, crx, cry, shade(leaf[2], -0.2));
    for (let i = 0; i < 16 + T * 6; i++) { const a = R() * 6.283, rr = Math.sqrt(R()); const lx = cx + Math.cos(a) * crx * 0.85 * rr, ly = ccy + Math.sin(a) * cry * 0.8 * rr;
      const lit = (lx - cx) / crx + (ly - ccy) / cry < -0.2; P.e3(lx, ly, 4 + R() * 3, 3 + R() * 2, lit ? leaf[1] : R() < 0.5 ? leaf[0] : leaf[2], 0.22); }
    for (let i = 0; i < 6 + T * 4; i++) P.px(cx - crx * 0.8 + R() * crx * 1.2, ccy - cry * 0.7 + R() * cry, shade(leaf[1], 0.45));
    for (let i = 0; i < 5; i++) { const lx = cx - crx * 0.7 + i * crx * 0.35; P.e(lx, ccy + cry * 0.75 + (i % 2), 2.6, 2, leaf[2]); } // drooping fringe
    if (T === 3) for (let i = 0; i < 12; i++) { const bx = cx - crx * 0.8 + R() * crx * 1.6, byy = ccy - cry * 0.7 + R() * cry * 1.3; P.e(bx, byy, 1.4, 1.2, i % 3 ? '#ff9ac8' : '#ffffff'); P.px(bx, byy, '#fff27a'); }
    branchArm(cx + 13, sh + 8, a1, a2, true);
    g.setTransform(1, 0, 0, 1, 0, 0);
    A.finish(c, { seed: 131 + ph * 3 + T * 17, noise: 0.13, grad: 0.1 });
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas px from the feet. The canopy is its head, the face stays on the trunk
    const rj = (x, y) => [(x - cx) * k, (y - fy) * k], armJ = (sx, sy, b1, b2) => { const ex = sx + Math.cos(b1) * 20, ey = sy + Math.sin(b1) * 20; return [rj(sx, sy), rj(ex, ey), rj(ex + Math.cos(b2) * 17, ey + Math.sin(b2) * 17)]; };
    const lgJ = (o) => [rj(cx + o, hip), rj(cx + o * 1.1, (hip + fy - 6) / 2), rj(cx + o * 1.2, fy - 3)];
    const [shF, elF, haF] = armJ(cx + 13, sh + 8, a1, a2), [shB, elB, haB] = armJ(cx - 11, sh + 8, a1 + 0.3, a2 + 0.3), [hipF, knF, ftF] = lgJ(7 + sw * 5), [hipB, knB, ftB] = lgJ(-7 - sw * 5);
    const headX = [[...rj(cx + 1 - crx * 0.55, ccy + 2), ...rj(cx + 1 + crx * 0.55, ccy + 2), cry * 0.85 * k]];
    if (T >= 2) headX.push([...rj(cx - 12, sh - 10), ...rj(cx - 26, sh - 24), 2 * k], [...rj(cx + 12, sh - 11), ...rj(cx + 27, sh - 26), 2 * k], [...rj(cx + 0.5, sh - 14), ...rj(cx + 2, sh - 30), 2 * k]);
    const joints = { neck: rj(cx + 1, sh - 9), pelvis: rj(cx, hip), head: rj(cx + 1, ccy + 2), hr: cry * 0.9 * k, tw: 12 * k, aw: 3.6 * k, lw: 4.4 * k, shF, elF, haF, shB, elB, haB, hipF, knF, ftF, hipB, knB, ftB, headX };
    return { c, ax: cx * k, ay: fy * k, h: (fy - (sh - 16 - T * 2 - 13 - T * 2.5)) * k, face: { x: fxc * k, y: (fyc + 3) * k, r: 10 * k }, joints };
  }

  // ===== druid beast forms =====
  function bear(pose, T) {
    const k = K * (T === 3 ? 1.12 : T === 2 ? 1.05 : 1), [c, g, P] = mk(52 * k, 38 * k); g.scale(k, k);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), up = pose.atk === 1 ? 1 : 0, sl = pose.atk === 2 ? 1 : 0;
    const fur = T === 3 ? '#5a3a24' : '#6a4a2e', fD = shade(fur, -0.3), mark = T === 3 ? '#9aff6a' : '#6aa04a';
    // jointed legs shared with the brown bear (beasts.js): shoulder and haunch masses, elbow tucked back, knee forward, hock low
    const L = G.Art.bearLegs(P, g, 34.8, shade, { size: 1.3, len: 1, claw: '#e8e0d0' }), p0 = ph * Math.PI / 2, byH = 21 - up * 1.5, byF = 21 - up * 5;
    L.hind(12, byH, p0 + Math.PI, fD, false); L.fore(32 - up * 2, byF, p0, fD, false);
    P.e3(22, 20 - up * 3, 15, 9.5, fur, 0.16); P.e(28, 15 - up * 5, 9, 7, fur);
    L.hind(16, byH, p0, fur, true); if (!up && !sl) L.fore(36, byF, p0 + Math.PI, fur, true);
    const hx = 38 + sl * 3, hy = 16 - up * 9 + sl * 3;
    P.e3(hx, hy, 6.5, 6, fur); P.e(hx + 5, hy + 1.6, 3.6, 2.6, shade(fur, 0.12)); P.e(hx + 7.5, hy + 1, 1.2, 1, '#1a1010');
    P.e(hx - 3, hy - 5, 2, 2, fur); P.e(hx - 3, hy - 5, 1, 1, fD); P.px(hx + 2.5, hy - 1.2, T === 3 ? '#bfff7a' : '#1a1010');
    if (pose.atk) { P.p([[hx + 3, hy + 3], [hx + 9, hy + 4], [hx + 4, hy + 6]], '#7a1a1a'); P.px(hx + 5, hy + 3.4, '#f0ead0'); }
    if (up || sl) L.fore(36 - up * 2 + sl * 3, byF - up * 4, 0, fur, true, { reach: [44 + sl * 3, 18 - up * 12 + sl * 10], bare: true }); // the swiping paw, in front of the head
    const ty = -up * 4;
    if (T >= 2) { // Thornhide: bark plates over shoulders and haunch, thorns down the spine
      P.p3([[23, 10 + ty], [33, 8 + ty], [35, 14 + ty], [25, 16 + ty]], '#7a6450'); P.l(24, 13 + ty, 33, 11 + ty, 0.7, '#4a3a2a');
      P.p3([[9, 14 + ty * 0.5], [18, 11 + ty * 0.5], [20, 16 + ty * 0.5], [10, 18 + ty * 0.5]], '#6e5a48');
      for (let i = 0; i < 6; i++) { const x = 9 + i * 4, y = 11.5 - Math.sin(i * 0.55) * 2 + ty * (i / 6); P.p([[x - 1, y + 1], [x, y - 2.6], [x + 1, y + 1]], '#e0d4b0'); }
      P.l(16, 17, 19, 21, 1, mark); P.l(19, 21, 16, 25, 1, mark); P.l(27, 16 + ty, 30, 20 + ty, 1, mark); }
    if (T === 3) { // Elder Grove Bear: branches sprout from the shoulders, moss mantle, glowing runes and eyes
      P.e(20, 12 + ty * 0.7, 11, 3, '#3f7a2a'); for (let i = 0; i < 6; i++) P.e(11 + i * 3.6, 13 + ty * 0.7 + (i % 2), 1.6, 1.4, i % 2 ? '#5aa83a' : '#4a8a30');
      for (const [bx, lean] of [[27, -1], [31, 1]]) { const by0 = 8 + ty; P.l(bx, by0, bx + lean * 2, by0 - 7, 1.1, '#6a4a2e'); P.l(bx + lean, by0 - 4, bx + lean * 4, by0 - 6, 0.8, '#6a4a2e');
        P.e(bx + lean * 2, by0 - 8, 2, 1.4, '#5aa83a'); P.e(bx + lean * 4.4, by0 - 6.6, 1.5, 1.1, '#76c04a'); }
      P.e(29, 1 + ty, 1, 1, '#ff9ac8'); P.px(18, 20, '#eaffc0'); P.px(28, 19 + ty, '#eaffc0'); P.e(hx - 1, hy - 7, 1.4, 1.2, '#ff9ac8'); }
    g.setTransform(1, 0, 0, 1, 0, 0); A.finish(c, { seed: 211 + ph + T * 5, noise: 0.14 });
    return { c, ax: 24 * k, ay: 35 * k, h: 26 * k, face: { x: (hx + 2) * k, y: hy * k, r: 6 * k } };
  }
  function stag(pose, T) {
    const k = T === 3 ? 1.16 : T === 2 ? 1.1 : 1.05, [c, g, P] = mk(50 * k, 46 * k); g.scale(k, k);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), ch = pose.atk === 2 ? 1 : 0, rr = pose.atk === 1 ? 1 : 0;
    const fur = T === 3 ? '#ece6da' : T === 2 ? '#b2aca4' : '#a8703a', fD = shade(fur, T === 3 ? -0.2 : -0.3), belly = T === 3 ? '#ffffff' : T === 2 ? '#e4e0d8' : '#e8d0a8', ant = T === 3 ? '#f4d880' : T === 2 ? '#e8e2d0' : '#d8c8a0';
    const lg = (x, o, near) => { const col = near ? fur : fD; P.l3(x, 30 - rr * 2, x + o * 3, 43, 2.4, col); P.r(x + o * 3 - 1, 42, 2.4, 1.6, '#2a1a10'); };
    lg(14, -sw, false); lg(32 - rr, sw, false);
    P.e3(23, 28 - rr * 2, 13, 6.5, fur, 0.16); P.e(23, 31.5 - rr * 2, 9, 2.4, belly);
    for (let i = 0; i < 4; i++) P.px(16 + i * 4, 26 - rr * 2, belly);
    const nx = 34 + ch * 2, ny = 24 - rr * 6 + ch * 5;
    P.l3(31, 25 - rr * 2, nx + 2, ny - 6, 4.4, fur);
    const hx = nx + 5, hy = ny - 7 + ch * 2;
    P.e3(hx, hy, 4, 3.2, fur); P.e(hx + 3.4, hy + 1.2, 2, 1.6, '#c89a68'); P.px(hx + 5, hy + 1, '#1a1010'); P.px(hx + 0.6, hy - 0.8, T === 3 ? '#bfff7a' : '#1a1010');
    P.e(hx - 2.6, hy - 2.6, 1.8, 1, fur);
    const antler = (o) => { const bx = hx - 1 + o, byy = hy - 3, lean = ch ? 4 : 0;
      P.l(bx, byy, bx - 4 + lean, byy - 9, 1.1, ant); P.l(bx - 2 + lean * 0.5, byy - 5, bx + 2 + lean, byy - 8, 0.9, ant); P.l(bx - 4 + lean, byy - 9, bx - 1 + lean, byy - 13, 0.9, ant); P.l(bx - 4 + lean, byy - 9, bx - 8 + lean, byy - 11, 0.9, ant);
      if (T >= 2) { P.px(bx - 3 + lean, byy - 7, '#5aa83a'); P.px(bx - 1 + lean, byy - 11, '#5aa83a'); }
      if (T === 3) { P.e(bx - 1 + lean, byy - 13, 1, 1, '#ff9ac8'); P.e(bx - 8 + lean, byy - 11, 1, 1, '#ffffff'); } };
    antler(-1); antler(1.6);
    P.l(11, 26, 8, 24, 1.4, belly);
    lg(17, sw, true); lg(35 - rr, -sw, true);
    if (T >= 2) { P.l(15, 25, 21, 24, 0.8, '#5aa83a'); P.e(21, 24, 1, 0.8, '#7ccc4a'); }
    if (T === 2) { P.e(hx + 0.4, hy + 2.6, 1.8, 1, '#8a8478'); P.px(hx - 1, hy + 3.6, '#e4e0d8'); } // grey muzzle
    if (T === 3) { for (let i = 0; i < 5; i++) { const a = ph * 1.2 + i * 1.26; P.px(23 + Math.cos(a) * 15, 22 + Math.sin(a) * 9, i % 2 ? '#fff8c8' : '#bfff7a'); } for (const [x, y] of [[hx - 5, hy - 16], [hx - 10, hy - 14], [hx + 1, hy - 16]]) P.px(x + (ch ? 4 : 0), y, '#ffffff'); }
    g.setTransform(1, 0, 0, 1, 0, 0); A.finish(c, { seed: 233 + ph + T * 7, noise: 0.1 });
    return { c, ax: 24 * k, ay: 43 * k, h: 40 * k, face: { x: (hx + 1) * k, y: hy * k, r: 5 * k } };
  }

  G.Art.register('war_elephant', (pose, t) => elephant(pose, t));
  G.Art.register('colossus', (pose, t) => colossus(pose, t));
  G.Art.register('ent', (pose, t) => ent(pose, t));
  G.Art.register('druid_bear', (pose, t) => bear(pose, t));
  G.Art.register('druid_stag', (pose, t) => stag(pose, t));
})();

// ---------- healers: Human Cleric, Elven Lifebinder (sprites) ----------
(() => {
  const H = G._H, { GOLD, STEEL, LEATHER, LEATHER_D, WOOD } = H;
  const SP2 = {
    // Acolyte (rough wool robe, rope belt, wooden cudgel) → Cleric (mail, white tabard, flanged mace, silver sun) → High Cleric (white plate, cape, glowing mace, halo)
    cleric: (T) => Object.assign({ h: 15, skin: '#e2aa84', hair: '#6a4a2a', seed: 18 },
      T === 1 ? { robe: true, top: '#cdbf9e', robeTrim: '#9a8a64', belt: '#a08a5a', buckle: '#a08a5a', collar: '#b8a882', weapon: { kind: 'mace', head: 'cudgel' }, offhand: { kind: 'symbol', col: '#a07a48', chain: '#8a6a3a' } }
      : T === 2 ? { top: '#8a8e98', armor: 'chain', tabard: '#ece6d6', tabardMark: '#d8a830', pants: '#5a5a66', headgear: 'coif', bracer: LEATHER, belt: LEATHER_D,
        weapon: { kind: 'mace', head: 'flanged' }, offhand: { kind: 'symbol', col: '#dfe4ec', gem: '#ffd860' }, beard: '#6a4a2a', beardLen: 1.1 }
      : { top: '#c8ccd6', armor: 'plate', plateCol: '#e4e8ee', plateTrim: GOLD, tabard: '#f6f2e6', tabardMark: GOLD, pants: '#8a8e9a', pauldron: '#e4e8ee', pauldronTrim: GOLD,
        cape: '#f2eee2', capeTrim: GOLD, greaves: '#dfe3ea', glove: '#dfe3ea', hair: '#8a6a44', halo: '#ffe27a',
        weapon: { kind: 'mace', head: 'holy', glow: '#fff3b0' }, offhand: { kind: 'symbol', col: GOLD, gem: '#fff8d8', rays: true } }),
    // Lifebinder (cream robe, sprig wand) → Grove Lifebinder (flower circlet, blooming staff, leaf cape) → Bloomwarden (leaf crown, tree-of-life staff, wisps)
    lifebinder: (T) => Object.assign({ h: 16, build: 0.85, skin: '#f2d4ae', hair: '#f4e4a8', hairStyle: 'long', ears: 'elf', robe: true, top: '#ece8d2', seed: 19 },
      T === 1 ? { robeTrim: '#7ab050', sash: '#7ab050', weapon: { kind: 'wand', col: '#c8a878', glow: '#9aff8a' }, pouch: '#7a9a4a' }
      : T === 2 ? { robeTrim: '#5aa040', sash: '#5aa040', cape: '#5a8a3a', capeTrim: '#c8e89a', circlet: '#ff9ac8', circletGem: '#ffffff', runes: 4, runeCol: '#9aff9a',
        weapon: { kind: 'staff', head: 'bloom', shaft: '#a07a40' } }
      : { top: '#f6f4e6', robeTrim: GOLD, sash: '#7acc5a', cape: '#3f7a3a', capeW: 1.3, capeTrim: '#ffd0ec', crown: '#6ac04a', crownGem: '#ff9ac8', runes: 6, runeCol: '#c8ff9a',
        orbs: 4, orbCol: '#c8ffa8', weapon: { kind: 'staff', head: 'sapling', shaft: '#8a6a3a' } }),
  };
  Object.assign(H.SP, SP2);
  for (const key in SP2) G.Art.register(key, (pose, tier) => H.humanoid(SP2[key](tier), pose));
})();

// ---------- HUMANS & ELVES: unit data, abilities, passives ----------
(() => {
  const ABI = G.ABILITIES, PAS = G.PASSIVES;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const chest = (u) => u.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.55;
  const pct = (v) => v.hp / v.maxhp;
  const ground = (api, list) => list.filter((v) => !api.flying(v));
  const byNear = (api, u, list) => list.slice().sort((a, b) => api.dist(u, a) - api.dist(u, b));
  const wounded = (api, u, r) => api.allies(u).filter((v) => api.dist(u, v) < r).sort((a, b) => pct(a) - pct(b));
  const cleanse = (v) => { const st = v.status; if (st) { if (st.frozen > 0) v.stun = 0; for (const k in st) delete st[k]; } v.burn = 0; v.burnDps = 0; };
  const holyBeam = (api, v, col) => { if (api.FX.beam) api.FX.beam(v.x, chest(v) - 70, v.x, chest(v) + 4, col, 3); api.FX.ring(v.x, v.y, 14, col); api.FX.sparkle(v.x, chest(v), col, 8); };

  const U = {
    // ===== HUMANS =====
    crossbowmen: { name: 'Crossbowmen', tierNames: ['Crossbowmen', 'Pavise Crossbowmen', 'Arbalesters'], race: 'Humans', cls: 'marksman', rarity: 'common', count: 2, hp: 11, atk: 4, armor: 5,
      range: 120, speed: 25, aspd: 1.8, cost: 1, sprite: 'crossbow', ranged: true, proj: 'arrow', foot: [2, 'boot'],
      ability: { id: 'hum_heavybolt', mana: 50, name: 'Heavy Bolt', desc: 'Cranks a heavy bolt that punches through the whole line for 2.5× damage.', up: ['T2: 3× damage and knocks targets back.', 'T3: 3.5× damage and stuns the first target for 0.8s.'] } },
    torchbearers: { name: 'Torchbearers', tierNames: ['Torchbearers', 'Firebrands', 'Pyre Wardens'], race: 'Humans', cls: 'brawler', rarity: 'common', count: 3, hp: 8, atk: 2, armor: 0,
      range: 12, speed: 30, aspd: 1.0, cost: 1, sprite: 'torch', weapon: 'club', dmgType: 'fire', foot: [2, 'boot'],
      ability: { id: 'hum_firepot', mana: 50, name: 'Oil Pot', desc: 'Hurls a pot of lamp oil that bursts into flames.', up: ['T2: Bigger splash, harder hit.', 'T3: The pot splits into three fireballs.'] } },
    hedge_witch: { name: 'Hedge Witch', tierNames: ['Hedge Witch', 'Bog Witch', 'Coven Mother'], race: 'Humans', cls: 'mage', rarity: 'uncommon', count: 1, hp: 22, atk: 5, armor: 0,
      range: 100, speed: 26, aspd: 1.3, cost: 2, sprite: 'witch', ranged: true, kite: true, proj: 'poison', projColor: '#9aff6a', foot: [2, 'boot'], biomes: ['forest', 'grotto'],
      ability: { id: 'hum_hex', mana: 50, name: 'Hex', desc: 'Curses the target with a withering poison: it takes damage over time and its attacks are 30% weaker for 4s.', up: ['T2: The hex leaps to 2 more enemies.', 'T3: Hexes 4 enemies and the curse also chills them.'] } },
    human_druid: { name: 'Human Druid', tierNames: ['Hedge Druid', 'Circle Druid', 'Archdruid'], race: 'Humans', cls: 'shapeshifter', rarity: 'uncommon', count: 1, hp: 30, atk: 5, armor: 5,
      range: 95, speed: 27, aspd: 1.3, cost: 2, sprite: 'hdruid', ranged: true, kite: true, proj: 'bolt', projColor: '#9adf5a', druid: true, foot: [2, 'bare'], biomes: ['forest'],
      transform: { at: 0.35, into: 'druid_bear', heal: 0.5 },
      ability: { id: 'hum_barkskin', mana: 55, name: 'Barkskin', desc: 'Bark armor (+20) and slow healing for the druid and the 2 most wounded allies. Becomes a bear when badly hurt.', up: ['T2: Covers 3 allies with thicker bark (+25).', 'T3: +30 bark for 4 allies, and roots the target for 1.2s.'] } },
    druid_bear: { name: 'Bear Form', tierNames: ['Bear Form', 'Thornhide Bear', 'Elder Grove Bear'], race: 'Humans', cls: 'shapeshifter', rarity: 'uncommon', count: 1, hp: 62, atk: 7, armor: 20,
      range: 12, speed: 30, aspd: 1.0, cost: 2, sprite: 'druid_bear', weapon: 'bite', hidden: true, druid: true, foot: [3, 'paw'],
      ability: { id: 'hum_maul', mana: 45, name: 'Maul', desc: 'A crushing swipe for 2.2× damage that stuns for 0.8s.', up: ['T2: Roars, weakening nearby enemies\u2019 attacks.', 'T3: Feral fury heals the bear 20%.'] } },
    human_cleric: { name: 'Human Cleric', tierNames: ['Acolyte', 'Cleric', 'High Cleric'], race: 'Humans', cls: 'support', rarity: 'uncommon', count: 1, hp: 28, atk: 4, armor: 15,
      range: 90, speed: 26, aspd: 1.3, cost: 2, sprite: 'cleric', ranged: true, kite: true, proj: 'radiant', projColor: '#fff0a0', foot: [2, 'boot'],
      ability: { id: 'hum_mend', mana: 40, name: 'Divine Mend', desc: 'Heals the most wounded ally for 35% HP and cleanses burn, poison, frost and acid.', up: ['T2: Heals 45% and wraps them in a Radiant Shield (+30 armor, 4s).', 'T3: Heals 55% on two allies, and a holy pulse heals everyone nearby 10%.'] } },
    warlock: { name: 'Human Warlock', tierNames: ['Warlock', 'Pact Warlock', 'Archwarlock'], race: 'Humans', cls: 'mage', rarity: 'rare', count: 1, hp: 34, atk: 9, armor: 5,
      range: 105, speed: 26, aspd: 1.3, cost: 3, sprite: 'warlock', ranged: true, kite: true, proj: 'bolt', projColor: '#b04dff', foot: [2, 'boot'],
      ability: { id: 'hum_souldrain', mana: 60, name: 'Soul Drain', desc: 'Channels a draining beam for 2s, dealing heavy damage and healing for most of it.', up: ['T2: Drains a second enemy at the same time.', 'T3: Victims burst into soulfire, and each soul empowers the warlock (+20% attack).'] } },
    war_elephant: { name: 'War Elephant', tierNames: ['War Elephant', 'Armored War Elephant', 'Siege Elephant'], race: 'Humans', cls: 'tank', rarity: 'epic', count: 1, hp: 250, atk: 18, armor: 30,
      range: 22, speed: 22, aspd: 1.6, cost: 5, sprite: 'war_elephant', weapon: 'fists', big: true, heavy: true, rad: [14, 15, 16], foot: [7, 'bare'], passive: 'hum_howdah',
      transform: { at: 0, into: 'elephant_crew', heal: 1 },
      ability: { id: 'hum_trample', mana: 60, name: 'Trample', desc: 'Charges through the enemy line, trampling and stunning everything in its path. Howdah archers shoot from its back, and when the elephant falls they jump clear and fight on with their bows.', up: ['T2: Harder trample; the crew looses a volley when it stops.', 'T3: Longer charge, 1s stuns and a bigger volley.'] } },
    // the howdah crew on foot (hidden): the elephant's card fights on as its archers, 1 / 2 / 3 of them by tier
    elephant_crew: { name: 'Howdah Archers', tierNames: ['Howdah Archers', 'Howdah Bowmen', 'Tower Marksmen'], race: 'Humans', cls: 'ranger', rarity: 'epic', hidden: true, count: 1,
      hp: 26, atk: 5.5, armor: 5, range: 115, speed: 34, aspd: 1.1, cost: 5, sprite: 'archer', ranged: true, kite: true, proj: 'arrow', foot: [2, 'boot'], passive: 'dismounted',
      fromMount: { sprite: 'war_elephant', unarmed: true, def: 'war_elephant', body: 'quad', rad: 15, off: 4, big: true, crew: [0, 1, 2] } },
    colossus: { name: 'Colossus', tierNames: ['Colossus', 'Bronze-Bound Colossus', 'Gilded Colossus'], race: 'Humans', cls: 'tank', rarity: 'legendary', count: 1, hp: 440, atk: 32, armor: 55,
      range: 22, speed: 16, aspd: 2.0, cost: 6, sprite: 'colossus', weapon: 'fists', big: true, heavy: true, rad: [13, 14, 15], foot: [8, 'bare'], passive: 'hum_colossus',
      resist: { poison: 1, fire: 0.4, lightning: 0.3 },
      ability: { id: 'hum_titanslam', mana: 65, name: 'Titan Slam', desc: 'Smashes the ground, cratering it and stunning everyone nearby. A living statue: it cannot be stunned and shrugs off poison.', up: ['T2: Wider slam and longer stuns.', 'T3: A second shockwave follows, and the statue hardens (+25 armor, 5s).'] } },
    // ===== ELVES =====
    glade_sentinels: { name: 'Glade Sentinels', tierNames: ['Glade Sentinels', 'Barkguard Sentinels', 'Heartwood Wardens'], race: 'Elves', cls: 'tank', rarity: 'common', count: 2, hp: 16, atk: 3, armor: 15,
      range: 16, speed: 30, aspd: 1.1, cost: 1, sprite: 'sentinel', weapon: 'spear', shield: true, foot: [2, 'boot'], biomes: ['forest'],
      ability: { id: 'elf_verdantguard', mana: 50, name: 'Verdant Guard', desc: 'Raises the leaf shield: +25 armor and slow healing for 4s.', up: ['T2: +35 armor.', 'T3: +40 armor, and roots enemies in reach for 1s.'] } },
    elven_spellweaver: { name: 'Elven Spellweaver', tierNames: ['Elven Spellweaver', 'Elven Starweaver', 'Elven Archweaver'], race: 'Elves', cls: 'mage', rarity: 'rare', count: 1, hp: 30, atk: 9, armor: 0,
      range: 125, speed: 30, aspd: 1.2, cost: 3, sprite: 'weaver', ranged: true, kite: true, proj: 'arcane', projColor: '#9affff', foot: [2, 'boot'],
      ability: { id: 'elf_prismatic', mana: 60, name: 'Prismatic Weave', desc: 'Weaves 3 bolts of fire, frost and lightning at different enemies.', up: ['T2: Weaves 5 bolts.', 'T3: Weaves 7 stronger bolts.'] } },
    elf_druid: { name: 'Elf Druid', tierNames: ['Elf Druid', 'Moon Druid', 'Grove Archdruid'], race: 'Elves', cls: 'shapeshifter', rarity: 'rare', count: 1, hp: 40, atk: 8, armor: 5,
      range: 110, speed: 30, aspd: 1.2, cost: 3, sprite: 'edruid', ranged: true, kite: true, proj: 'bolt', projColor: '#cfe8ff', druid: true, foot: [2, 'bare'], biomes: ['forest', 'grotto'],
      transform: { at: 0.35, into: 'druid_stag', heal: 0.5 },
      ability: { id: 'elf_moonfire', mana: 60, name: 'Moonfire', desc: 'Calls down a moonbeam that scorches enemies under it. Becomes a great stag when badly hurt.', up: ['T2: The moonlight also heals allies near the beam 12%.', 'T3: Two moonbeams.'] } },
    druid_stag: { name: 'Stag Form', tierNames: ['Stag Form', 'Silver Stag', 'White Hart'], race: 'Elves', cls: 'shapeshifter', rarity: 'rare', count: 1, hp: 80, atk: 11, armor: 15,
      range: 14, speed: 48, aspd: 0.9, cost: 3, sprite: 'druid_stag', weapon: 'bite', hidden: true, druid: true, foot: [2, 'paw'],
      ability: { id: 'elf_antlercharge', mana: 45, name: 'Antler Charge', desc: 'Charges the target, goring it for 2× damage and knocking it back.', up: ['T2: The gore stuns for 0.8s.', 'T3: Gores everyone along the charge.'] } },
    elven_lifebinder: { name: 'Elven Lifebinder', tierNames: ['Elven Lifebinder', 'Grove Lifebinder', 'Bloomwarden'], race: 'Elves', cls: 'support', rarity: 'rare', count: 1, hp: 32, atk: 6, armor: 5,
      range: 105, speed: 30, aspd: 1.3, cost: 3, sprite: 'lifebinder', ranged: true, kite: true, proj: 'bolt', projColor: '#9aff9a', foot: [2, 'boot'], biomes: ['forest'],
      ability: { id: 'elf_lifebloom', mana: 50, name: 'Lifebloom', desc: 'Blooms on the 3 most wounded allies: heals 8% now, then 5% per second for 5s.', up: ['T2: 4 allies, and the blooms grant +15 armor.', 'T3: 6 allies at 6% per second, cleansing burn and poison.'] } },
    ent: { name: 'Treant', tierNames: ['Young Treant', 'Treant', 'Elder Treant'], race: 'Elves', cls: 'tank', rarity: 'legendary', count: 1, hp: 460, atk: 26, armor: 35,
      range: 24, speed: 15, aspd: 1.8, cost: 6, sprite: 'ent', weapon: 'fists', big: true, heavy: true, rad: [13, 14, 15], foot: [8, 'bare'], regen: 0.008, resist: { poison: 0.5 }, biomes: ['forest'],
      ability: { id: 'elf_roots', mana: 60, name: 'Entangling Roots', desc: 'Roots burst under the 3 nearest enemies, crushing and holding them in place for 1.4s.', up: ['T2: 4 enemies, 1.8s, and the Ent drinks 30% of the damage as health.', 'T3: 6 enemies, 2.2s, thorns poison them and nearby allies heal 8%.'] } },
  };
  for (const k in U) G.UNITS[k] = Object.assign(U[k], { id: k });

  // tier names on the original humans & elves (their gear already changes per tier)
  const TN = { farmhands: ['Pitchfork Farmers', 'Farmer Militia', 'Scythe Reapers'], hobbits: ['Halfling Scrappers', 'Halfling Adventurers', 'Mithral Halflings'],
    militia_archers: ['Militia Archers', 'Longbowmen', 'Royal Archers'], footmen: ['Footmen', 'Men-at-Arms', 'Knights'], pyromancer: ['Pyromancer', 'Flamecaller', 'Inferno Magus'],
    archmage: ['Sky Archmage', 'Storm Archmage', 'Tempest Archmage'], elf_scouts: ['Elf Scouts', 'Elf Wardens', 'Elf Lords'], elf_rangers: ['Elf Rangers', 'Elf Pathfinders', 'Elf Hawkmasters'],
    elf_shadowblade: ['Elf Shadowblade', 'Elf Nightblade', 'Elf Voidblade'] };
  for (const k in TN) if (G.UNITS[k]) G.UNITS[k].tierNames = TN[k];

  // ===== abilities =====
  ABI.hum_heavybolt = (api, u, t, T) => {
    u.shotMul = (T >= 3 ? 3.5 : T >= 2 ? 3 : 2.5) * u.ap; u.shotPierce = true; u.shotKnock = T >= 2 ? 60 : 0; u.shotStun = T >= 3 ? 0.8 : 0;
    api.FX.sparkle(u.x + u.face * 6, chest(u), '#e8e0c8', 4); api.S.play('clank');
  };
  ABI.hum_firepot = (api, u, t, T) => {
    if (!t || !t.alive) return;
    api.shoot(u, t, { kind: 'pot', dmg: u.atk * u.ap * (T >= 2 ? 2.6 : 2), aoe: T >= 2 ? 20 : 15, ignite: 1, arc: 26, speed: 150, type: 'fire', split: T >= 3, aim: { x: t.x, y: t.y } });
  };
  ABI.hum_hex = (api, u, t, T) => {
    const first = t && t.alive ? t : api.nearest(u, api.enemies(u)); if (!first) return;
    const list = [first].concat(byNear(api, first, api.enemies(u).filter((v) => v !== first && api.dist(first, v) < 70)).slice(0, T >= 3 ? 3 : T >= 2 ? 2 : 0));
    list.forEach((v, i) => {
      for (let k = 0; k < 3; k++) api.status(v, 'poison', 4, u.atk * u.ap * 0.5 / 3, u); // a full dose of the unified POISON: damage over time + its blows 30% weaker (no separate weakness debuff)
      if (T >= 3) api.status(v, 'frost', 2, 0, u);
      if (i && api.FX.bolt) api.FX.bolt(list[i - 1].x, chest(list[i - 1]), v.x, chest(v), '#9aff6a');
      api.FX.sparkle(v.x, chest(v), '#9aff6a', 6); api.FX.smoke(v.x, v.y - 4); api.text(v.x, chest(v) - 10, 'HEXED', '#9aff6a', 0.8);
    });
    if (api.FX.beam) api.FX.beam(u.x + u.face * 6, chest(u) - 4, first.x, chest(first), '#7ad850', 2);
  };
  ABI.hum_barkskin = (api, u, t, T) => {
    const n = T >= 3 ? 4 : T >= 2 ? 3 : 2, arm = T >= 3 ? 30 : T >= 2 ? 25 : 20;
    const list = [u].concat(wounded(api, u, 110).filter((v) => v !== u).slice(0, n));
    for (const v of list) { api.buff(v, 'armor', arm, 4); api.buff(v, 'hot', 0.03 * u.ap, 4); api.FX.ring(v.x, v.y, 12, '#8a6a3a'); api.FX.sparkle(v.x, chest(v), '#9adf5a', 5); }
    if (T >= 3 && t && t.alive && !api.flying(t)) { api.stun(t, 1.2); api.FX.splinters(t.x, t.y); api.text(t.x, chest(t) - 10, 'ROOTED', '#9adf5a', 0.8); }
    api.S.play('heal');
  };
  ABI.hum_maul = (api, u, t, T) => {
    const v = t && t.alive && api.dist(u, t) < u.range + 26 ? t : api.nearest(u, ground(api, api.enemies(u)).filter((w) => api.dist(u, w) < u.range + 26)); if (!v) { u.mana = u.manaMax * 0.6; return; }
    u.face = Math.sign(v.x - u.x) || u.face;
    api.damage(u, v, u.atk * u.ap * 2.2, { knock: 50, crit: 1 }); if (v.alive) api.stun(v, 0.8);
    api.FX.blood(v.x, v.y, 8, 6, u.face, v); api.S.play('roar');
    if (T >= 2) for (const w of api.enemies(u)) if (api.dist(u, w) < 55) { api.buff(w, 'atk', 0.75, 3); api.FX.ring(u.x, u.y, 30, '#c09060'); }
    if (T >= 3) api.heal(u, u.maxhp * 0.2);
  };
  ABI.hum_mend = (api, u, t, T) => {
    const list = wounded(api, u, 170), heal = (T >= 3 ? 0.55 : T >= 2 ? 0.45 : 0.35) * u.ap;
    const picks = list.slice(0, T >= 3 ? 2 : 1); if (!picks.length) picks.push(u);
    for (const v of picks) {
      api.heal(v, v.maxhp * heal * (v === u ? 0.5 : 1)); cleanse(v); holyBeam(api, v, '#ffe9a0'); // a cleric mends others first; self-heals are halved
      if (T >= 2) { api.buff(v, 'armor', 30, 4); api.FX.ring(v.x, v.y, 18, '#fff4c0'); }
    }
    if (T >= 3) { for (const v of api.allies(u)) if (api.dist(u, v) < 60) api.heal(v, v.maxhp * 0.1); api.FX.ring(u.x, u.y, 60, '#ffe27a'); }
    api.S.play('heal');
  };
  ABI.hum_souldrain = (api, u, t, T) => {
    const pickNew = (ex) => byNear(api, u, api.enemies(u).filter((v) => !ex.includes(v) && api.dist(u, v) < u.range * 1.25))[0];
    const tg = [t && t.alive && api.dist(u, t) < u.range * 1.25 ? t : pickNew([])]; if (!tg[0]) return;
    if (T >= 2) { const b = pickNew(tg); if (b) tg.push(b); }
    let tick = 0;
    api.S.play('zap');
    api.channel(u, 2, (api, u, dt, el) => {
      tick -= dt;
      for (let i = 0; i < tg.length; i++) {
        let v = tg[i];
        if (!v || !v.alive || api.dist(u, v) > u.range * 1.4) { v = tg[i] = pickNew(tg); if (!v) continue; }
        if (api.FX.beam && Math.random() < 0.6) api.FX.beam(u.x + u.face * 5, chest(u) - 3, v.x, chest(v), i ? '#d080ff' : '#b04dff', 2);
        if (tick <= 0) {
          u.face = Math.sign(v.x - u.x) || u.face;
          const eff = api.damage(u, v, u.atk * u.ap * 0.42, { pierce: true }) || u.atk * 0.3;
          api.heal(u, eff * 0.6);
          if (!v.alive && T >= 3) {
            api.explode(v.x, v.y, 26, u.atk * u.ap * 1.2, u, { knock: 30 }); api.buff(u, 'atk', 1.2, 6);
            api.text(v.x, chest(v) - 8, 'SOUL', '#d080ff', 0.9);
          }
        }
      }
      if (tick <= 0) tick = 0.25;
      if (!tg.some((v) => v && v.alive)) u.channel = null;
    });
  };
  ABI.hum_trample = (api, u, t, T) => {
    const tg = t && t.alive && !api.flying(t) ? t : api.nearest(u, ground(api, api.enemies(u))); if (!tg) return;
    const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy) || 1, len = Math.max(50, Math.min(T >= 3 ? 150 : 120, d + 34));
    const vx = dx / d, vy = dy / d, sp = 190, dur = len / sp, hit = new Set(); let done = false;
    u.face = Math.sign(dx) || u.face; api.S.play('roar'); api.B.shake = Math.max(api.B.shake || 0, 4);
    api.channel(u, dur, (api, u, dt, el) => {
      u.x = clamp(u.x + vx * sp * dt, 12, 628); u.y = clamp(u.y + vy * sp * dt, 90, 262); u.moving = true;
      if (Math.random() < 0.7) api.FX.dust(u.x - u.face * 12, u.y, 2);
      if (api.T && api.T.trample) api.T.trample(u.x, u.y, 12, 0.5);
      for (const v of api.enemies(u)) if (!hit.has(v) && !api.flying(v) && api.dist(u, v) < u.rad + v.rad + 5) {
        hit.add(v); api.damage(u, v, u.atk * u.ap * (T >= 2 ? 1.8 : 1.5), { knock: 80 }); if (v.alive) api.stun(v, T >= 3 ? 1 : 0.6);
      }
      if (!done && el >= dur - dt * 0.5) {
        done = true; api.FX.dust(u.x, u.y, 14); api.FX.ring(u.x, u.y, 30, '#d8c8a0'); api.S.play('thud'); api.B.shake = Math.max(api.B.shake || 0, 6);
        if (T >= 2) { const foes = byNear(api, u, api.enemies(u)).slice(0, 6); for (let i = 0; i < (T >= 3 ? 6 : 4) && foes.length; i++) api.shoot(u, foes[i % foes.length], { kind: 'arrow', dmg: u.atk * 0.35, speed: 240 }); }
      }
    });
  };
  ABI.hum_titanslam = (api, u, t, T) => {
    const x = u.x + u.face * 20, y = u.y, r = T >= 2 ? 48 : 40;
    const slam = (r, mul, stun) => {
      for (const v of api.enemies(u)) if (!api.flying(v) && Math.hypot(v.x - x, v.y - y) < r + v.rad) { api.damage(u, v, u.atk * u.ap * mul, { knock: 90 }); if (v.alive && stun) api.stun(v, stun); }
      api.B.shake = Math.max(api.B.shake || 0, 9); api.FX.dust(x, y, 26); api.FX.ring(x, y, r, '#d8c8a8'); api.S.play('thud');
      if (api.T) { api.T.crater && api.T.crater(x, y, r * 0.35); api.T.knockTreesNear && api.T.knockTreesNear(x, y, r * 0.8); }
    };
    slam(r, T >= 2 ? 2 : 1.7, T >= 2 ? 1.3 : 0.9);
    if (T >= 3) { api.buff(u, 'armor', 25, 5); let done = false; api.channel(u, 0.65, (api, u, dt, el) => { if (!done && el >= 0.55) { done = true; slam(66, 1, 0.6); } }); }
  };
  ABI.elf_verdantguard = (api, u, t, T) => {
    api.buff(u, 'armor', T >= 3 ? 40 : T >= 2 ? 35 : 25, 4); api.buff(u, 'hot', 0.03, 4); api.FX.ring(u.x, u.y, 12, '#5a9a3a'); api.FX.sparkle(u.x, chest(u), '#9adf5a', 5); api.S.play('clank');
    if (T >= 3) for (const v of api.enemies(u)) if (!api.flying(v) && api.dist(u, v) < 28 + v.rad) { api.stun(v, 1); api.FX.splinters(v.x, v.y); }
  };
  ABI.elf_prismatic = (api, u, t, T) => {
    const foes = byNear(api, u, api.enemies(u)).slice(0, 7); if (!foes.length) return;
    if (t && t.alive && foes.indexOf(t) > 0) { foes.splice(foes.indexOf(t), 1); foes.unshift(t); }
    const EL = [['firebolt', 'fire', '#ff7a2a'], ['frost', 'frost', '#9ae4ff'], ['lightning', 'lightning', '#cfe4ff']];
    const n = T >= 3 ? 7 : T >= 2 ? 5 : 3, mul = T >= 3 ? 1.35 : 1.15;
    for (let i = 0; i < n; i++) { const [kind, type, color] = EL[i % 3]; api.shoot(u, foes[i % foes.length], { kind, type, color, dmg: u.atk * u.ap * mul, speed: 200 + i * 12, arc: 8 + (i % 3) * 10 }); }
    api.FX.sparkle(u.x, chest(u) - 4, '#9affff', 10); api.FX.ring(u.x, u.y, 14, '#9affff');
  };
  ABI.elf_moonfire = (api, u, t, T) => {
    const foes = byNear(api, u, api.enemies(u)); if (!foes.length) return;
    const tg = [t && t.alive ? t : foes[0]]; if (T >= 3) { const b = foes.find((v) => v !== tg[0] && api.dist(v, tg[0]) > 30) || foes.find((v) => v !== tg[0]); if (b) tg.push(b); }
    const r = T >= 2 ? 24 : 20;
    for (const v of tg) {
      const x = v.x, y = v.y;
      if (api.FX.beam) { api.FX.beam(x, y - 150, x, y, '#cfe8ff', 6); api.FX.beam(x, y - 150, x, y, '#ffffff', 2); }
      api.FX.ring(x, y, r, '#cfe8ff'); api.FX.sparkle(x, y - 6, '#e8f4ff', 10);
      for (const w of api.enemies(u)) if (Math.hypot(w.x - x, w.y - y) < r + w.rad) api.damage(u, w, u.atk * u.ap * 2.2, { knock: 20 });
      if (T >= 2) for (const a of api.allies(u)) if (Math.hypot(a.x - x, a.y - y) < r * 2.2) api.heal(a, a.maxhp * 0.12);
    }
    api.S.play('zap');
  };
  ABI.elf_antlercharge = (api, u, t, T) => {
    const tg = t && t.alive && !api.flying(t) ? t : api.nearest(u, ground(api, api.enemies(u))); if (!tg) return;
    const dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy) || 1, vx = dx / d, vy = dy / d, sp = 240, dur = Math.min(0.7, Math.max(0.15, (d - u.rad) / sp));
    const hit = new Set(); let gored = false; u.face = Math.sign(dx) || u.face; api.S.play('whoosh');
    api.channel(u, dur, (api, u, dt) => {
      u.x = clamp(u.x + vx * sp * dt, 12, 628); u.y = clamp(u.y + vy * sp * dt, 30, 262); u.moving = true; if (Math.random() < 0.5) api.FX.dust(u.x, u.y, 1);
      for (const v of api.enemies(u)) if (!hit.has(v) && !api.flying(v) && api.dist(u, v) < u.rad + v.rad + 4 && (T >= 3 || v === tg)) {
        hit.add(v); api.damage(u, v, u.atk * u.ap * 2, { knock: 60, crit: 1 }); if (v.alive && T >= 2) api.stun(v, 0.8); api.FX.blood(v.x, v.y, 6, 5, u.face, v);
        if (v === tg) { gored = true; if (T < 3) u.channel = null; }
      }
    });
    if (gored) api.S.play('hit');
  };
  ABI.elf_lifebloom = (api, u, t, T) => {
    const n = T >= 3 ? 6 : T >= 2 ? 4 : 3, rate = (T >= 3 ? 0.06 : 0.05) * u.ap;
    const list = wounded(api, u, 180).slice(0, n);
    for (const v of list) {
      api.heal(v, v.maxhp * 0.08 * u.ap); api.buff(v, 'hot', rate, 5); if (T >= 2) api.buff(v, 'armor', 15, 5);
      if (T >= 3 && v.status) { delete v.status.poison; v.burn = 0; v.burnDps = 0; }
      if (api.FX.beam && v !== u) api.FX.beam(u.x + u.face * 5, chest(u) - 4, v.x, chest(v), '#9aff9a', 1);
      api.FX.sparkle(v.x, chest(v), '#ff9ac8', 4); api.FX.sparkle(v.x, chest(v), '#9aff9a', 4); api.FX.ring(v.x, v.y, 10, '#9aff9a');
    }
    api.S.play('heal');
  };
  ABI.elf_roots = (api, u, t, T) => {
    const n = T >= 3 ? 6 : T >= 2 ? 4 : 3, dur = T >= 3 ? 2.2 : T >= 2 ? 1.8 : 1.4;
    const list = byNear(api, u, ground(api, api.enemies(u)).filter((v) => api.dist(u, v) < 140)).slice(0, n); if (!list.length) { u.mana = u.manaMax * 0.5; return; }
    let drained = 0;
    for (const v of list) {
      const eff = api.damage(u, v, u.atk * u.ap * 0.9, { knock: 0 }) || 0; drained += eff;
      if (v.alive) { api.stun(v, dur); if (T >= 3) api.status(v, 'poison', 3, u.atk * 0.15, u); }
      api.FX.splinters(v.x, v.y); api.FX.dust(v.x, v.y, 6); api.text(v.x, chest(v) - 10, 'ROOTED', '#9adf5a', 0.8);
      if (api.T && api.T.trample) api.T.trample(v.x, v.y, 6, 0.4);
    }
    if (T >= 2) api.heal(u, drained * 0.3);
    if (T >= 3) { for (const a of api.allies(u)) if (a !== u && api.dist(u, a) < 70) api.heal(a, a.maxhp * 0.08); api.FX.ring(u.x, u.y, 70, '#9adf5a'); }
    api.B.shake = Math.max(api.B.shake || 0, 4); api.S.play('thud');
  };

  // ===== passives =====
  PAS.hum_howdah = { // crew in the howdah: 1 / 2 / 3 archers shoot the nearest enemy (they can hit flyers)
    onTick(api, u, dt) {
      u.howT = (u.howT == null ? 1.2 : u.howT) - dt; if (u.howT > 0) return; u.howT = 1.8;
      const foes = byNear(api, u, api.enemies(u).filter((v) => api.dist(u, v) < 150)); if (!foes.length) return;
      for (let i = 0; i < Math.min(3, u.tier || 1); i++) api.shoot(u, foes[i % foes.length], { kind: 'arrow', dmg: u.atk * 0.2, speed: 230 });
    },
  };
  PAS.hum_colossus = { onStart(api, u) { u.stunImm = true; } };
})();
