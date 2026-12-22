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
        const col = W.col || (W.kind === 'recurve' ? '#3a2418' : WOOD), draw = pose.shoot ? 2.6 : pose.atk === 1 ? 1.6 : 0;
        const top = [hx + u * 0.6, hy - len * u], bot = [hx + u * 0.6, hy + len * u], mid = [hx + u * 1.9, hy];
        g.strokeStyle = shade(col, -0.25); g.lineWidth = 1.6; g.beginPath(); g.moveTo(top[0], top[1]); g.quadraticCurveTo(mid[0] + u * 1.2, mid[1], bot[0], bot[1]); g.stroke();
        g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(top[0] - 0.4, top[1]); g.quadraticCurveTo(mid[0] + u * 0.9, mid[1], bot[0] - 0.4, bot[1]); g.stroke();
        if (W.kind === 'recurve' || W.kind === 'greatbow') { P.l(top[0], top[1], top[0] - u * 0.8, top[1] - u * 0.6, 1, col); P.l(bot[0], bot[1], bot[0] - u * 0.8, bot[1] + u * 0.6, 1, col); }
        if (W.tips) { P.px(top[0], top[1], W.tips); P.px(bot[0], bot[1], W.tips); }
        if (W.vine) { for (let k = -2; k <= 2; k++) P.px(hx + u * 1.6 + Math.abs(k) * -0.3, hy + k * len * u * 0.35, '#5aa83a'); }
        const sx = hx + u * 0.6 - draw * u; P.l(top[0], top[1], sx, hy, 0.6, W.glow || '#e8e0c8'); P.l(sx, hy, bot[0], bot[1], 0.6, W.glow || '#e8e0c8');
        if (draw) { P.l(sx, hy, hx + u * 3.4, hy, 0.8, '#c8a878'); P.px(hx + u * 3.6, hy, STEEL_L); }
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
  // The body is built like the bears and the giants: rounded, overlapping masses, each with a dark contour, a shadow side,
  // a base and a lit edge (light from the top left), limbs bent at real elbows and knees, and cloth that hangs in folds.
  // Extra spec fields for a unit's own silhouette: hunch (0..1, bent forward), crouch (u), belly (0..1), rolled (bare forearms),
  // wide (bell sleeves), mantle (a fur or cloth yoke), bib (overalls), vest, scarf (trailing), wind (robe and cape blown back), grip2 (both hands on the haft)
  // ----- for the turned views (js/turn.js): what the side view never shows -----
  // unseen(g, draw): draw(Q) puts down pixels that only a turned view uses. They join the frame's layers, never its picture, and
  // nothing at all happens when no layers are being noted. Call it before the things that should lie over them, and mark the
  // next layer with A.part(g, …) after it.
  //   Q.dot(o, x, y, w, h, col)    a block of pixels (in g's own coordinates) · o: { zp: px to either side, t: half depth, mirror }
  //   Q.strip(front, o, col, out)  the front (or back) edge of the shape whose path is on g, `out` pixels outside it: a chest, a
  //                                back or a hanging cape with clean colours. col(y): the row's colour, or null
  const matrix = (g) => CanvasRenderingContext2D.prototype.getTransform.call(g);
  const noting = () => { let on = false; A.partsFrom({ get canvas() { on = true; return { width: 1, height: 1 }; } }, null); return on; };
  const sheet = (g, layers) => { if (!layers.length) return; const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = g.canvas.height; const q = c.getContext('2d', { willReadFrequently: true });
    let n = g.canvas._un || 0; for (const b of layers) { A.part(q, b.name || 'unseen' + ++n, b.o); for (const [x, y, col] of b.px) { q.fillStyle = col; q.fillRect(x, y, 1, 1); } } g.canvas._un = n; A.partsFrom(g, c); }; // (a name each: js/turn.js takes parts of one name for one mass)
  const unseen = (g, draw) => { if (!noting()) return; const m = matrix(g), B = new Map(), { width: w, height: h } = g.canvas;
    const put = (o, x, y, col) => { const zp = Math.round((o.zp || 0) * 5) / 5, t = Math.max(0.3, Math.round((o.t || 0.3) * 5) / 5), k = zp + '|' + t + '|' + !!o.mirror + (o.name || ''); let b = B.get(k); if (!b) B.set(k, (b = { name: o.name, o: { zs: 30, zp, t, mirror: !!o.mirror }, px: [] })); b.px.push([x, y, col]); };
    draw({ dot: (o, x, y, w2, h2, col) => { const X = Math.floor(m.a * x + m.e), Y = Math.round(m.d * y + m.f); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) put(o, X + i, Y + j, col); },
      strip: (front, o, col, out = 2) => { for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) { const x = front ? w - 1 - k : k; if (!g.isPointInPath(x + 0.5, y + 0.5)) continue; const c = col((y - m.f) / m.d); if (c) put(o, x + (front ? out : -out), y, c); break; } } });
    const L = [...B.values()]; (g.canvas._unseen = g.canvas._unseen || []).push(...L); sheet(g, L); };
  // before the finish: an unseen pixel that ends up under the sprite's dark contour, in a pocket between two parts, would turn
  // black; a second one laid exactly on its far edge takes the black instead and is never seen
  const seal = (c) => { const L = c._unseen; if (!L) return; const g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 110, ink = (x, y) => on(x, y) || on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1);
    const P = new Set(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (!on(x, y) && ink(x, y) && ink(x - 1, y) && ink(x + 1, y) && ink(x, y - 1) && ink(x, y + 1)) P.add(y * w + x); if (!P.size) return;
    sheet(g, L.map((b) => ({ o: { zs: 30, zp: b.o.zp - b.o.t, t: 0, mirror: b.o.mirror }, px: b.px.filter(([x, y]) => P.has(y * w + x)) })).filter((b) => b.px.length)); };
  function humanoid(s, pose) {
    const T = pose.tier || 1, thr = pose.throw || 0; // thr: a throw, 1 cocked back, 2 let fly (battle.js throwAct)
    const h = Math.round(s.h * K * 1.12), u = h / 16, b = s.build || 1;
    const Wc = Math.ceil(h * 3.3), Hc = Math.ceil(h * 2.35);
    const [c, g] = A.canvas(Wc, Hc), P = painter(g);
    const cx = Math.round(Wc * 0.44), fy = Hc - 4;
    const ph = pose.walk || 0, sw = thr ? (thr === 2 ? 0.8 : 0.4) : pose.atk === 2 ? 0.55 : Math.sin(ph * Math.PI / 2), lift = !thr && !pose.atk && ph === 2 ? 0.8 * u : 0;
    const GA = G.Gait && G.Gait.two(pose, { A: (s.robe ? 2.9 : 3.9) * u * (s.legs || 1), up: 1.9 * u, leg: 6 * u * (s.legs || 1), bob: 0.75 * u, n: -0.1 * u, f: 0.35 * u, L: 3.3 * u, fc: 0.35 * u, kind: s.feet === 'bare' ? 'bare' : 'boot' }); // (walking, js/gait.js: feet planted, the knees solved)
    const bob = GA ? 0.3 * u - GA.bob : thr || pose.atk ? 0 : (ph % 2 ? 0.35 * u : 0);
    const shieldLike = s.offhand && /round|kite|heater|leaf/.test(s.offhand.kind), blk = shieldLike ? pose.block || 0 : 0; // blk 1: raising the shield, 2: shield up
    const lean = blk ? -0.35 * u * blk : thr ? (thr === 1 ? -0.7 * u : 1.1 * u) : pose.atk === 2 ? 0.95 * u : pose.atk === 1 ? -0.5 * u : 0;
    const hun = s.hunch || 0, crouch = (s.crouch || 0) * u + (pose.atk === 2 ? 0.4 * u : 0);
    const skin = s.skin, skinD = shade(skin, -0.28), robe = !!s.robe;
    const top = s.top || '#6a5a48', pants = s.pants || shade(top, -0.3), boots = s.boots || LEATHER_D;
    const OL = (col) => shade(col, -0.66);
    const hipY = fy - 6.7 * u * (s.legs || 1) + crouch + bob, tH = 4.9 * u, tW = 4.35 * u * b;
    const chx = cx + hun * 1.1 * u + lean * 0.7, shY = hipY - tH + 1.15 * u + hun * 0.6 * u, tTop = shY - 1.05 * u; // chest and shoulders over the pelvis
    const hr = 2.4 * u * (s.head || 1), hx = chx + 0.55 * u + hun * 1.1 * u + lean * 0.35, hy = tTop - hr * 0.8 + hun * 0.8 * u;
    const kk = (f) => shY + (hipY - shY) * f, mx = (f) => chx + (cx - chx) * f; // along the spine: 0 the shoulders, 1 the hips

    // ----- masses -----
    // a closed, smoothed shape: contour, shadow, base shifted to the light, lit upper left
    const path = (pts, dx = 0, dy = 0) => { const n = pts.length; g.beginPath(); for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n], ax = (x0 + x1) / 2 + dx, ay = (y0 + y1) / 2 + dy; if (!i) g.moveTo((pts[n - 1][0] + x0) / 2 + dx, (pts[n - 1][1] + y0) / 2 + dy); g.quadraticCurveTo(x0 + dx, y0 + dy, ax, ay); } g.closePath(); };
    const mass = (pts, col, inside, q = 1.1) => { path(pts); if (q) { g.lineJoin = 'round'; g.strokeStyle = OL(col); g.lineWidth = q * 1.2; g.stroke(); }
      g.fillStyle = shade(col, -0.34); g.fill(); g.save(); path(pts); g.clip();
      path(pts, -0.75 * u, -0.45 * u); g.fillStyle = col; g.fill(); path(pts, -2.6 * u * b, -1.2 * u); g.fillStyle = shade(col, 0.15); g.fill();
      if (inside) inside(); g.restore(); };
    const fold = (x0, y0, x1, y1, col, bow = 0) => { g.lineCap = 'round'; g.lineWidth = 0.95; for (const [o, c2] of [[0, shade(col, -0.42)], [-1, shade(col, 0.2)]]) { g.strokeStyle = c2; g.beginPath(); g.moveTo(x0 + o, y0); g.quadraticCurveTo((x0 + x1) / 2 + o + bow, (y0 + y1) / 2, x1 + o, y1); g.stroke(); } };
    const seg = (x0, y0, x1, y1, w0, w1, col, q = 0.8) => { const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
      const cap = (o, k, c2, d = 0) => { P.e(x0 + d, y0 + d, w0 * k + o, w0 * k + o, c2); P.e(x1 + d, y1 + d, w1 * k + o, w1 * k + o, c2);
        const r0 = w0 * k + o, r1 = w1 * k + o; P.p([[x0 + nx * r0 + d, y0 + ny * r0 + d], [x1 + nx * r1 + d, y1 + ny * r1 + d], [x1 - nx * r1 + d, y1 - ny * r1 + d], [x0 - nx * r0 + d, y0 - ny * r0 + d]], c2); };
      if (q) cap(q * 0.8, 1, OL(col)); cap(0, 1, shade(col, -0.32)); cap(0, 0.72, col, -0.3); if (w0 > 1.2) cap(0, 0.22, shade(col, 0.24), -w0 * 0.42); };
    const ik = (x0, y0, x1, y1, L1, L2, dir) => { const dx = x1 - x0, dy = y1 - y0, d = Math.max(0.01, Math.min(L1 + L2 - 0.01, Math.hypot(dx, dy))), a = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))); return [x0 + Math.cos(a - dir * k) * L1, y0 + Math.sin(a - dir * k) * L1]; };
    const sleeve = s.sleeve || (s.armSkin ? skin : top), aw = 0.92 * u * Math.min(1.12, b), UL = 3.05 * u * (s.arms || 1);
    const arm = (x0, y0, x1, y1, near) => { // shoulder, elbow (bent back and down), forearm, cuff, fist
      const f = near ? 0 : -0.24, col = f ? shade(sleeve, f) : sleeve, sk = near ? skin : skinD, [ex, ey] = ik(x0, y0, x1, y1, UL, UL, near && x1 < x0 && y1 < y0 - 2 * u ? 1 : -1), fc = s.rolled ? sk : col;
      seg(x0, y0, ex, ey, aw * 1.14, aw * 0.92, col); seg(ex, ey, x1, y1, aw * 0.92, aw * 0.74, fc, 0.6);
      if (s.rolled) P.l(ex - 0.3 * u, ey - 0.5 * u, ex + 0.3 * u, ey + 0.6 * u, 1.1, shade(col, 0.22));
      if (s.wide) { const a = Math.atan2(y1 - ey, x1 - ex), wx = Math.cos(a), wy = Math.sin(a), dr = 2.3 * u * s.wide; // a bell sleeve, its mouth hanging from the wrist
        mass([[ex - wx * 0.3 * u, ey - 0.9 * u], [x1 - wx * 0.5 * u, y1 - 1.0 * u], [x1 + 0.1 * u, y1 + 0.5 * u], [x1 - wx * 0.9 * u - 0.3 * u, y1 + dr], [ex + (x1 - ex) * 0.25 - 0.3 * u, ey + (y1 - ey) * 0.25 + dr * 0.75], [ex - 0.7 * u, ey + 0.8 * u]], col, null, 1.1);
        P.l(x1 - 0.1 * u, y1 + 0.5 * u, x1 - wx * 0.9 * u - 0.2 * u, y1 + dr * 0.85, 1, s.robeTrim ? (near ? s.robeTrim : shade(s.robeTrim, -0.25)) : shade(col, -0.45)); }
      if (s.bracer) { const q = (t) => [ex + (x1 - ex) * t, ey + (y1 - ey) * t], [ax, ay] = q(0.3), [bx, by] = q(0.75); seg(ax, ay, bx, by, aw * 0.98, aw * 0.86, near ? s.bracer : shade(s.bracer, -0.2), 0.7); }
      return [ex, ey]; };
    const fist = (x, y, near) => { const col = s.glove ? (near ? s.glove : shade(s.glove, -0.2)) : near ? skin : skinD; P.e(x, y, 0.85 * u + 0.5, 0.85 * u + 0.5, OL(col)); P.e(x, y, 0.85 * u, 0.85 * u, shade(col, -0.12)); P.e(x - 0.3, y - 0.3, 0.62 * u, 0.62 * u, shade(col, 0.08)); };

    // ----- where the hands go -----
    const Wp = pose.unarmed || thr === 2 ? null : s.weapon, kind = s.weapon ? s.weapon.kind : ''; // (let fly: the hand is empty)
    const cross = /crossbow|arbalest/.test(kind), bow = /bow/.test(kind) && !cross, caster = kind === 'staff' || kind === 'wand' || kind === 'hand', pole = /pitchfork|scythe/.test(kind);
    const fsx = chx - tW * 0.2, fsy = shY + 0.1 * u, bax = chx + tW * 0.3, atk = pose.atk || 0; // (seen a little from the front: the near shoulder sits back on the trunk, the far one at its front edge, behind it)
    let ft; // the near hand, from its shoulder (u)
    if (thr) ft = thr === 1 ? [-2.4, -3.7] : [5.8, -0.3];
    else if (cross) ft = atk === 1 ? [3.6, 0.7] : atk === 2 ? [3.2, 1.0] : [3.6, 1.7];
    else if (bow) ft = pose.shoot ? [3.9, 0.1] : atk === 1 ? [4.6, 0.1] : atk === 2 ? [1.9, 0.6] : [2.9, 3.1 - sw * 0.3]; // (at the string; the far hand holds the bow out)
    else if (kind === 'staff') ft = atk === 1 ? [4.8, -1.0] : atk === 2 ? [5.8, 0.4] : [5.0, 1.6 + sw * 0.2];
    else if (caster) ft = atk === 1 ? [5.2, -2.2] : atk === 2 ? [5.9, -0.3] : [4.9, 0.4 + sw * 0.3];
    else if (blk) ft = blk === 2 ? [-1.1, -4.8] : [4.8, -0.9];
    else if (pole) ft = atk === 1 ? [1.2, 0.9] : atk === 2 ? [4.4, 1.7] : [3.1, 2.9 + sw * 0.2];
    else ft = atk === 1 ? [-1.0, -4.9] : atk === 2 ? [5.7, 1.4] : [4.4, 2.4 + sw * 0.4];
    const handX = fsx + ft[0] * u * (s.arms || 1), handY = fsy + ft[1] * u * (s.arms || 1);
    let wa = cross ? (atk === 1 ? -0.3 : atk === 2 ? -0.05 : 0.12 + sw * 0.04) : bow ? 0 : caster ? (atk === 1 ? -1.9 : atk === 2 ? -0.35 : -1.35 + sw * 0.08) : blk ? (blk === 2 ? -2.1 : -1.6) : atk === 1 ? -2.4 : atk === 2 ? 0.5 : -0.9 + sw * 0.15;
    if (pole && !thr) wa = atk === 1 ? (kind === 'scythe' ? -1.9 : -0.35) : atk === 2 ? (kind === 'scythe' ? 0.35 : 0.02) : -0.95 + sw * 0.05;
    if (thr === 1) wa = /spear|lance|pike|pitchfork|trident|javelin|halberd|glaive|harpoon/.test(kind) ? -0.18 : -2.75;
    else if (kind === 'staff') wa = -1.45 + (atk === 2 ? 0.9 : atk === 1 ? -0.05 : 0);
    // the far hand: on the haft or stock, holding the bow out, on the shield's grip (carried ahead), or swinging free
    const grip = !thr && Wp && (pole || cross || (s.grip2 && !atk)) ? (cross ? 2.7 : 3.2) : 0, sN = shieldLike && !blk, held2 = s.offhand && /book|flask|symbol/.test(s.offhand.kind);
    let bex, bey;
    if (blk === 1) { bex = chx + tW * 0.95; bey = shY + 2.5 * u; } else if (blk === 2) { bex = chx + tW * 1.15; bey = shY + 0.9 * u; } // (held out ahead of the chest)
    else if (grip) { bex = handX + Math.cos(wa) * grip * u; bey = handY + Math.sin(wa) * grip * u; }
    else if (bow && Wp) { bex = chx + (pose.shoot ? 5.1 : atk ? 5.5 : 4.4) * u * (s.arms || 1); bey = shY + (pose.shoot || atk ? 0 : 1.6 + sw * 0.2) * u; }
    else if (thr && !shieldLike) { bex = bax + (thr === 1 ? 4.2 : 0.2) * u; bey = shY + (thr === 1 ? 0.5 : 4.2) * u; }
    else if (sN) { bex = chx + tW * 0.86 - sw * 0.5 * u; bey = shY + 3 * u; }
    else if (held2) { bex = chx + tW * 0.8 + 0.3 * u; bey = shY + (2.1 - (atk ? 0.6 : 0)) * u; } // (held out ahead of the chest)
    else if (s.offWeapon) { bex = bax + (atk === 1 ? 3.4 : atk === 2 ? 1.0 : 2.2 - sw * 0.7) * u; bey = shY + (atk === 1 ? 2.6 : atk === 2 ? 4.2 : 4) * u; }
    else { bex = bax + (atk === 1 ? 2.8 : atk === 2 ? 0.4 : 1.1 + sw * 1.7) * u; bey = shY + (atk === 1 ? 3 : 4.4 - Math.abs(sw) * 0.5) * u; }

    const bel = (s.belly || 0) * u, shp = [[chx - tW * 0.34, tTop + 0.1 * u], [chx - tW * 0.64, shY + 0.4 * u], [mx(0.4) - tW * 0.52, kk(0.5)], [mx(0.75) - tW * 0.4, kk(0.82)], [cx - tW * 0.5, hipY + 0.9 * u], [cx + tW * 0.5, hipY + 0.9 * u], [mx(0.75) + tW * 0.44 + bel, kk(0.85)], [mx(0.4) + tW * 0.6 + bel, kk(0.5)], [chx + tW * 0.58, shY + 0.6 * u], [chx + tW * 0.3, tTop + 0.1 * u]];
    const AR = s.armor, cT = tTop + 0.3 * u, cB = hipY + 0.6 * u, x0 = mx(0.5) - tW * 0.62, wT = tW * 1.3 + bel;
    const cloth = AR === 'plate' ? s.plateCol || STEEL : AR === 'chain' ? '#9aa2ac' : AR === 'mithril' ? '#d8e8f4' : AR === 'brigandine' ? s.armorCol || '#7a2a2a' : AR === 'leather' || AR === 'studded' ? s.armorCol || LEATHER : AR === 'bark' ? '#6a4a2a' : AR === 'leafmail' ? '#4a7a3a' : AR === 'livingwood' ? '#5a6a2a' : top;
    let RB = null; if (robe) { const fl = (s.robeFlare || 0.85) * tW, wd = (s.wind || 0) * 2 * u, hY = fy - 1.05 * u, L = cx - fl - 0.8 * u - wd - Math.max(0, -sw) * 0.7 * u, Rr = cx + fl + 0.7 * u - wd * 0.3 + Math.max(0, sw) * 1.0 * u;
      const sk = [[cx - tW * 0.42, hipY - 1.1 * u], [cx - tW * 0.62 - wd * 0.3, hipY + 1.4 * u], [L, hY - 1.0 * u], [L + 0.1 * u, hY + 0.1 * u], [L + (Rr - L) * 0.28, hY - 0.25 * u], [L + (Rr - L) * 0.52, hY + 0.75 * u], [L + (Rr - L) * 0.78, hY - 0.2 * u], [Rr, hY + 0.3 * u], [Rr - 0.1 * u, hY - 1.1 * u], [cx + tW * 0.6, hipY + 1.2 * u], [cx + tW * 0.45, hipY - 1.1 * u]]; RB = { sk, L, Rr, hY }; }
    let CB = null; if (s.cape) { const cw = s.capeW || 1, wd = (s.wind || 0) * 2.6 * u, tx = cx - tW * (0.75 + 0.35 * cw) - 1.7 * u - wd + sw * 0.7 * u, hem = fy - 1.0 * u - wd * 0.55;
      const pts = [[chx - tW * 0.1, tTop - 0.3 * u], [chx - tW * 0.62, tTop + 0.5 * u], [mx(0.6) - tW * 0.95 - wd * 0.35, kk(0.7)], [tx - 0.5 * u, hem - 1.4 * u], [tx, hem]];
      if (s.capeTatter) pts.push([tx + 0.9 * u, hem - 1.5 * u], [tx + 1.7 * u, hem + 0.6 * u], [tx + 2.6 * u, hem - 1.2 * u], [tx + 3.5 * u, hem + 0.7 * u]); else pts.push([tx + 1.8 * u, hem + 0.6 * u], [cx - 0.6 * u, hem + 0.3 * u]);
      pts.push([cx + 0.2 * u, hipY], [chx + tW * 0.3, tTop + 0.5 * u]); CB = { pts, tx, hem }; }
    // --- what the side view never shows: a clean chest, back and face, and a pair of eyes, for the turned views (js/turn.js)
    unseen(g, (Q) => {
      const bc = s.belt === false ? null : s.belt || LEATHER_D, b0 = hipY - 1.2 * u, b1 = hipY + 0.05 * u, furry = AR === 'chain' || AR === 'mithril' ? 2 : /bark|leaf|living/.test(AR || '') ? 3 : 0;
      const row = (c0, y, lit) => (bc && y >= b0 && y <= b1 ? bc : s.mantle && y < shY + 0.7 * u ? shade(s.mantle, y % 2 ? -0.12 : 0.05) : s.collar && y < tTop + 0.9 * u ? s.collar : furry ? shade(c0, lit + (y % furry ? 0 : -0.18)) : shade(c0, lit));
      const chest = s.vest || cloth, wide = { t: tW * 0.52 }, thin = { t: 0.4 }, slim = { t: tW * 0.16 }, pair = { zp: tW * 0.27, mirror: true, t: 0.4 }, fr = (o, col, out) => { path(shp); Q.strip(1, o, col, out); }, tr = s.robeTrim, big = hr >= 6 ? 2 : 1;
      if (robe) { path(RB.sk); const hem = RB.hY - 0.7 * u; Q.strip(1, wide, (y) => (y > hem ? tr || shade(top, -0.12) : shade(top, 0.1))); Q.strip(1, pair, (y) => (y > hem ? null : shade(top, -0.12)), 3); if (tr && !s.sash) Q.strip(1, thin, () => tr, 3);
        if (!CB) { Q.strip(0, wide, (y) => (y > hem ? tr || shade(top, -0.3) : shade(top, -0.06))); Q.strip(0, pair, (y) => (y > hem ? null : shade(top, -0.22)), 3); } }
      const span = (col, y0, y1) => (y) => (y < y0 || y > y1 ? null : typeof col === 'function' ? col(y) : col);
      fr(wide, (y) => row(chest, y, 0.1)); if (!CB) { path(shp); Q.strip(0, wide, (y) => row(chest, y, -0.08)); }
      if (s.vest) { fr(slim, span(shade(top, 0.12), tTop + 0.9 * u, b0), 3); if (s.buttons) fr(thin, span((y) => (y % 2 ? GOLD : null), shY, b0), 4); }
      if (s.bib) fr({ t: tW * 0.34 }, span(shade(s.bib, 0.08), shY + 0.8 * u, hipY + u), 3);
      if (AR === 'plate') fr(thin, span(shade(cloth, -0.35), shY, b0), 3);
      if (s.sash) fr(slim, span(s.sash, tTop + u, b0), 3); else if (robe && tr) fr(thin, span(tr, tTop + 0.8 * u, b0), 3);
      if (s.tabard) { const tb = [[chx - tW * 0.3, cT], [chx + tW * 0.46, cT], [cx + tW * 0.5, hipY], [cx + tW * 0.5, hipY + 2.7 * u], [cx - tW * 0.3, hipY + 2.7 * u]];
        for (const f of CB ? [1] : [1, 0]) { g.beginPath(); tb.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); Q.strip(f, { t: tW * 0.34 }, (y) => (bc && y >= b0 && y <= b1 ? bc : shade(s.tabard, f ? 0.08 : -0.08)), 3); }
        if (s.tabardMark) { const mc = s.tabardMark === 'coin' ? GOLD : s.tabardMark; fr(thin, span(mc, shY + 0.6 * u, shY + 2.8 * u), 5); fr(slim, span(mc, shY + 1.2 * u, shY + 1.9 * u), 5); } }
      if (CB) { path(CB.pts); const { hem } = CB; Q.strip(0, { t: tW * 0.62 }, (y) => (s.capeTrim && y > hem - 0.8 * u ? s.capeTrim : shade(s.cape, 0.1))); Q.strip(0, pair, (y) => (y < tTop + 1.6 * u || y > hem - u ? null : shade(s.cape, -0.14)), 3); }
      // the head: a hat's front and back, the nape under it, and the face. Under a hood or a coif the skin is painted on the front
      // of that; the eyes sit either side of the nose, under a broad brim a little lower
      const HD = s.headgear, full = { t: hr * 0.66 }, wrap = s.hood ? hx - 0.2 * u + hr * 1.2 + 0.6 : HD === 'coif' ? hx + hr * 1.05 + 1 : HD === 'great' ? hx + hr * 1.18 + 1.5 : 0, great = HD === 'great', y0 = Math.round(great ? hy - hr * 0.12 : hy + hr * (/straw|kettle|wizard|witch/.test(HD || '') ? 0.4 : 0.08));
      const H0 = { cap: [1.05, 0.68, -0.5, s.capCol || LEATHER], kettle: [1.1, 0.7, -0.55, s.helmCol || IRON], nasal: [1.08, 0.78, -0.5, s.helmCol || STEEL], great: [1.18, 1.12, -0.1, s.helmCol || STEEL], coif: [1.15, 1.12, -0.15, '#9aa2ac'], antlerhelm: [1.05, 0.7, -0.5, '#6a4a2a'] }[HD];
      if (H0) for (const f of [1, 0]) { g.beginPath(); g.ellipse(hx, hy + hr * H0[2], hr * H0[0], hr * H0[1], 0, 0, 7); const lo = hy + (H0[1] > 1 ? 1 : -0.12) * hr; Q.strip(f, full, (y) => (y > lo || (f && HD === 'coif' && y > hy - hr * 0.36 && y < hy + hr * 0.74) ? null : great && f && y === y0 ? '#1a1418' : great && s.helmTrim && y === Math.round(hy - hr * 0.55) ? s.helmTrim : shade(H0[3], f ? 0.06 : -0.12))); }
      const bald = !s.hair || s.hairStyle === 'bald', brow = s.glowEyes || (great ? null : shade(s.hair || skin, -0.35)), b2 = brow ? 1 : 0;
      if (HD && !wrap && !bald) { g.beginPath(); g.ellipse(hx, hy, hr, hr, 0, 0, 7); Q.strip(0, full, (y) => (y < hy - hr * 0.3 || y > hy + hr * 0.7 ? null : shade(s.hair, 0.05)), 1); }
      const edge = (y) => (wrap ? wrap : hx + Math.sqrt(Math.max(0, 1 - ((y + 0.5 - hy) / hr) ** 2)) * hr + 0.5), ex = great ? wrap + 1 : edge(y0), ez = hr * (wrap ? 0.36 : 0.44), eye = (z, t) => ({ zp: ez + z * big, mirror: true, t: t * big });
      if (!great) for (let y = Math.round(hy - hr * (wrap ? 0.34 : bald ? 0.95 : 0.42)); y <= hy + hr * (wrap ? 0.72 : 0.95); y++) // (in the eyes' own rows only the bridge of the nose)
        Q.dot(y >= y0 - b2 && y < y0 + big ? { t: hr * 0.28 } : full, edge(y), y, 1, 1, s.beard && y > hy + hr * 0.3 ? s.beard : s.mask && y > hy + hr * 0.18 ? s.mask : wrap && y < hy - hr * 0.15 ? skinD : shade(skin, y > hy + hr * 0.6 ? -0.08 : 0.08));
      Q.dot(eye(0, 0.3), ex, y0, 1, big, great ? '#f4f4f4' : '#140c10'); if (brow) Q.dot(eye(0, 0.3), ex, y0 - 1, 1, 1, brow);
      if (!great) { Q.dot(eye(0.9, 0.35), ex, y0, 1, big, '#ffffff'); Q.dot(eye(0.9, 0.35), ex, y0 - 1, 1, 1, brow); Q.dot(eye(1.95, 0.3), ex, y0 - 1, 1, big + 1, shade(skin, 0.02)); } // (the cheek outside each eye hides it from behind)
      const gem = (s.crown && s.crownGem) || (s.circlet && s.circletGem); if (gem) Q.dot(thin, hx + hr * 0.92 + 1, s.crown ? hy - hr * 1.0 - 1 : hy - hr * 0.55, 1, 1, gem);
    });
    // --- back to front: the far arm with whatever it holds, the far shoulder, the far leg, the cape and what is on the back, the
    // near leg, the trunk, the head, and the near arm over everything
    // --- back arm (a shield rides the back hand)
    const farZ = { z: grip || (s.offhand && !shieldLike) ? -0.7 : -0.95 }; A.part(g, 'armF', farZ);
    const [bmx, bmy] = arm(bax, shY, bex, bey, false);
    if (sN || blk) A.part(g, 'shieldF', blk ? { z: -0.5, zs: 0.6, t: 2 * u } : { zs: 0.55, t: 1.5 * u });
    if (blk) offhand(P, s.offhand, bex, bey, u, T);
    if (held2) { A.part(g, 'item', { z: -0.6, zs: 0.9 }); offhand(P, s.offhand, bex + 0.7 * u, bey - 1.2 * u, u, T); }
    if (sN) offhand(P, s.offhand, bex + 0.6 * u, bey - 0.7 * u, u, T);
    if (bow && Wp) { A.part(g, 'weaponF', { z: -0.45, t: 0.9 }); weapon(P, g, Wp, bex, bey, wa, u, T, pose); }
    if (sN || blk || held2 || grip || (bow && Wp)) A.part(g, 'armF', grip ? { z: 0.1 } : farZ);
    fist(bex, bey, false); if (s.backItem || (s.offWeapon && !pose.unarmed)) A.part(g, 'weaponF');
    if (s.backItem) offhand(P, s.backItem, bex - 0.5 * u, bey, u, T);
    if (s.offWeapon && !pose.unarmed) weapon(P, g, s.offWeapon, bex, bey, atk === 2 ? 0.9 : atk === 1 ? 0.35 : 0.25 - sw * 0.15, u, T, pose); // dual wield

    const pad = (x, front) => { if (!s.pauldron) return; const pc = front ? s.pauldron : shade(s.pauldron, -0.25), y = shY + 0.35 * u, r = 1.35 * u * Math.min(1.1, b); P.e(x, y, r + 0.8, r * 0.86 + 0.8, OL(pc)); P.e3(x, y, r, r * 0.86, pc, 0.35); P.l(x - r * 0.7, y + r * 0.35, x + r * 0.8, y + r * 0.4, 0.8, shade(pc, -0.45)); if (s.pauldronTrim && front) P.l(x - r * 0.75, y + r * 0.6, x + r * 0.75, y + r * 0.6, 1.1, s.pauldronTrim); };
    if (s.pauldron) A.part(g, 'armF', { zs: 1 });
    pad(chx + tW * 0.46, false);
    if (s.familiar) { A.part(g, 'familiar', { z: -1 }); // a bird perched on the back shoulder (drawn before the head: it sits behind it)
      const fx = chx - tW * 0.62, fy2 = shY - 1.9 * u, fc = s.familiar === 'raven' ? '#2a2630' : '#8a6a4a';
      P.p([[fx - 0.6 * u, fy2], [fx - 3 * u, fy2 + 1.7 * u], [fx - 0.2 * u, fy2 + 1.1 * u]], shade(fc, -0.3)); P.e3(fx, fy2, 1.4 * u, 1.2 * u, fc); P.e3(fx + 0.9 * u, fy2 - 1.2 * u, 0.95 * u, 0.9 * u, fc); P.l(fx - 1 * u, fy2 - 0.1 * u, fx + 0.2 * u, fy2 + 0.6 * u, 0.9, shade(fc, 0.25));
      P.px(fx + 1.1 * u, fy2 - 1.4 * u, s.familiar === 'raven' ? '#ff4a3a' : '#ffd040'); P.px(fx + 2 * u, fy2 - 1.0 * u, '#e0a030'); }

    // --- legs: hips over planted feet, the knees bent forward
    const LG = {}, wideS = s.stance || 1, LL = 3.0 * u * (s.legs || 1);
    const leg = (near) => {
      const k = near ? 1 : -1, F = GA && (near ? GA.n : GA.f), fx = F ? cx + (near ? -0.1 : 0.35) * u + F.x : cx + (near ? 1.75 : -2.35) * u * wideS + k * sw * 2.5 * u, fY = F ? fy + F.y : fy - (near ? lift : 0), x0 = cx + k * (F ? 0.5 : 0.75) * u * b, y0 = hipY + 0.2 * u, [aX, ay] = F ? G.Gait.ankle(F, fx - 0.2 * u, fY - 1.0 * u, fx + 1.5 * u, fx - 0.95 * u, fY) : [fx - 0.2 * u, fY - 1.0 * u];
      const [nx, ny] = ik(x0, y0, aX, ay, LL * 0.98, LL * 0.98, 1); LG[near ? 'F' : 'B'] = [[x0, y0], [nx, ny], [aX, ay]];
      const col = near ? pants : shade(pants, -0.24), bc = near ? boots : shade(boots, -0.24), sk = near ? skin : skinD, bare = s.feet === 'bare';
      if (!robe) { seg(x0, y0, nx, ny, 1.12 * u * b, 0.88 * u * b, col, near ? 0.8 : 0); seg(nx, ny, aX, ay, 0.86 * u * b, 0.62 * u * b, bare ? sk : col, near ? 0.8 : 0);
        if (bare) P.l(nx - 0.9 * u, ny + 0.6 * u, nx + 0.9 * u, ny + 0.5 * u, 1.3, shade(col, -0.2));
        else { const qx = nx + (aX + 0.2 * u - nx) * 0.45, qy = ny + (ay - ny) * 0.45; seg(qx, qy, aX, ay, 0.88 * u, 0.74 * u, bc, near ? 0.7 : 0); P.l(qx - 0.95 * u, qy, qx + 0.95 * u, qy, 1, s.bootCuff ? (near ? s.bootCuff : shade(s.bootCuff, -0.2)) : shade(bc, 0.22)); }
        if (s.wraps) for (let q = 0; q < 3; q++) P.l(aX - 0.9 * u, ay - (0.1 + q * 0.75) * u, aX + 0.8 * u, ay - (0.4 + q * 0.75) * u, 0.9, near ? s.wraps : shade(s.wraps, -0.25));
        if (s.greaves) { const gc = near ? s.greaves : shade(s.greaves, -0.25); seg(nx + 0.1 * u, ny + 0.6 * u, aX + 0.1 * u, ay, 1.0 * u, 0.85 * u, gc, 0.8); P.e(nx + 0.3 * u, ny, 0.95 * u, 0.85 * u, OL(gc)); P.e(nx + 0.2 * u, ny - 0.1 * u, 0.75 * u, 0.65 * u, shade(gc, 0.2)); } }
      const fc = bare ? sk : s.greaves ? shade(near ? s.greaves : shade(s.greaves, -0.25), -0.12) : bc; // heel and toe
      G.Gait.foot(g, F, fx + 1.5 * u, fx - 0.95 * u, fY, () => { mass([[fx - 1.05 * u, fY - 1.5 * u], [fx + 0.4 * u, fY - 1.5 * u], [fx + 1.6 * u, fY - 0.8 * u], [fx + 1.8 * u, fY + 0.1 * u], [fx - 1.05 * u, fY + 0.1 * u]], fc, null, near ? 0.8 : 0);
      if (bare) { P.px(fx + 1.3 * u, fY - 0.4 * u, shade(fc, 0.3)); if (s.hairyFeet) { P.px(fx, fY - 1.2 * u, s.hair); P.px(fx + 0.7 * u, fY - 1.1 * u, s.hair); } } else P.r(fx - 1.0 * u, fY - 0.4, 2.8 * u, 1, shade(fc, -0.45)); }); };
    A.part(g, 'legF'); leg(false);
    // --- cape / cloak on its back, over the far arm and leg: hung from the shoulders, its hem trailing
    if (s.cape) { const { pts, tx, hem } = CB; A.part(g, 'cape', { zs: 3, t: tW * 0.62 });
      mass(pts, s.cape, () => { fold(chx - tW * 0.5, tTop + 1.5 * u, tx + 1.3 * u, hem, s.cape, -0.8 * u); fold(chx - tW * 0.2, tTop + 2 * u, tx + 3 * u, hem, s.cape, -0.8 * u); });
      if (s.capeTrim) { P.l(tx, hem - 0.3 * u, s.capeTatter ? tx + 1.2 * u : tx + 1.8 * u, hem + 0.15 * u, 1.1, s.capeTrim); if (!s.capeTatter) P.l(tx + 1.8 * u, hem + 0.15 * u, cx - 1.2 * u, hem, 1.1, s.capeTrim); } }
    if (s.scarf) { A.part(g, 'flat', { t: 1.2 * u }); const wy = tTop + 0.4 * u, k = sw * 0.8 * u; mass([[chx, wy - 0.7 * u], [chx - 3 * u, wy - 0.9 * u - k], [chx - 5.6 * u, wy + 0.3 * u + k], [chx - 6.4 * u, wy + 1.8 * u + k], [chx - 4.6 * u, wy + 1.4 * u], [chx - 2.4 * u, wy + 0.9 * u - k], [chx, wy + 0.8 * u]], s.scarf, null, 1.1); }
    // --- back gear
    if (s.back) A.part(g, 'pack', s.back === 'pavise' ? { zs: 3, t: tW * 0.56 } : s.back === 'chest' ? { zs: 3, t: 2.4 * u } : { zs: 1.1 });
    if (s.back === 'quiver' || s.back === 'quiver+') { const qx = chx - tW * 0.62, qy = tTop + 0.2 * u, n = s.back === 'quiver+' ? 4 : 3;
      for (let k = 0; k < n; k++) { const ax = qx - 0.9 * u + (k - 0.3) * 0.95 * u, ay = qy - 1.5 * u - (k % 2) * 0.8 * u; P.l(ax + 0.8 * u, ay + 2 * u, ax, ay, 0.9, '#d8c8a0'); P.l(ax, ay, ax - 0.3, ay - 1, 1.1, s.fletch || '#e8384a'); }
      seg(qx + 1.2 * u, qy + 4.4 * u, qx - 0.2 * u, qy + 0.6 * u, 0.85 * u, 1.05 * u, s.quiverCol || LEATHER); P.l(qx - 1.2 * u, qy + 0.9 * u, qx + 0.8 * u, qy + 0.2 * u, 1.1, shade(s.quiverCol || LEATHER, 0.3)); }
    if (s.back === 'pack') { const px0 = chx - tW * 0.66, py0 = tTop + 2.9 * u, pc = s.packCol || '#8a6a3a'; mass([[px0 - 2 * u, py0 - 2 * u], [px0 + 1.6 * u, py0 - 2.2 * u], [px0 + 1.8 * u, py0 + 2 * u], [px0 - 1.9 * u, py0 + 2.1 * u]], pc, () => { P.r(px0 - 2 * u, py0 - 0.4 * u, 4 * u, 1, shade(pc, -0.4)); }); seg(px0 - 1.7 * u, py0 - 2.4 * u, px0 + 1.2 * u, py0 - 2.6 * u, 0.7 * u, 0.7 * u, '#b8a888'); }
    if (s.back === 'chest') { const x0 = chx - tW * 0.5 - 3.8 * u, y0 = tTop + 0.2 * u, w = 4.2 * u, hh = 5 * u, pc = s.packCol || '#5a5e66'; // an iron-bound strongbox, strapped on
      P.r(x0 - 1, y0 - 1, w + 2, hh + 2, OL(pc)); P.r(x0, y0, w, hh, shade(pc, -0.3)); P.r(x0, y0, w - 1, hh - 1, pc); P.r(x0, y0, w - 1, 1, shade(pc, 0.35)); P.r(x0, y0 + 1.7 * u, w, 1, OL(pc)); for (const k of [0.16, 0.72]) P.r(x0 + w * k, y0, Math.max(1, 0.7 * u), hh, shade(pc, -0.42));
      P.r(x0 + w * 0.42, y0 + 1.5 * u, 2, 3, GOLD); P.px(x0 + w * 0.42 + 1, y0 + 1.5 * u + 1, '#3a2a10'); }
    if (s.back === 'pavise') { const x0 = chx - tW * 0.72, pc = s.paviseCol || '#4a6a9a'; mass([[x0 - 1.9 * u, tTop - 1.4 * u], [x0 + 1.7 * u, tTop - 1.4 * u], [x0 + 1.8 * u, hipY + 2 * u], [x0 - 2 * u, hipY + 2 * u]], pc, () => { P.r(x0 - 0.2 * u, tTop - 1 * u, Math.max(1, 0.8 * u), tH + 3 * u, GOLD); }); }

    A.part(g, 'legN'); leg(true);

    // --- torso
    A.part(g, robe ? 'skirt' : 'torso', { zs: robe ? 0.95 : 1.2 });
    if (robe) { // a gown: fitted above, a swinging skirt over the feet, folds fanning out from the belt
      const { sk, L, Rr, hY } = RB;
      const inTrim = () => {
        fold(cx - tW * 0.25, hipY, L + (Rr - L) * 0.24, hY, top, -0.5 * u); fold(cx + tW * 0.02, hipY + 0.6 * u, L + (Rr - L) * 0.47, hY, top, -0.2 * u); fold(cx + tW * 0.3, hipY, L + (Rr - L) * 0.76, hY, top, 0.6 * u);
        if (s.runes) { const R = rng(31); for (let k = 0; k < s.runes; k++) { const f = 0.25 + R() * 0.6, x = L + (Rr - L) * (0.15 + R() * 0.7), rx = cx + (x - cx) * f, ry = hipY + (hY - hipY) * f - 0.5; P.px(rx, ry, s.runeCol || '#7ff0ff'); P.px(rx + 1, ry - 1, s.runeCol || '#7ff0ff'); } }
        if (s.robeTrim) { g.strokeStyle = s.robeTrim; g.lineWidth = Math.max(1.6, 1.35 * u); path(sk, 0, 0.1 * u); g.save(); g.beginPath(); g.rect(0, hY - 1.1 * u, Wc, 3 * u); g.clip(); path(sk); g.stroke(); g.restore(); } };
      mass(sk, top, inTrim); A.part(g, 'torso', { zs: 1.2 });
    }
    if (s.skirt || (!robe && !s.bib && s.tunic !== false)) { const sc = s.skirt || top, hY = hipY + (s.skirt ? 2.7 : 1.35) * u; // the tunic's tail over the thighs
      mass([[cx - tW * 0.46, hipY - 0.9 * u], [cx - tW * 0.62, hY - 0.5 * u], [cx - tW * 0.5, hY + 0.2 * u], [cx, hY - 0.2 * u], [cx + tW * 0.52, hY + 0.3 * u], [cx + tW * 0.66, hY - 0.5 * u], [cx + tW * 0.48, hipY - 0.9 * u]], sc, () => { fold(cx - tW * 0.1, hipY, cx - tW * 0.18, hY, sc); fold(cx + tW * 0.25, hipY, cx + tW * 0.32, hY, sc); }, 1.2); }
    mass(shp, cloth, () => { // everything below is cut to the torso
      const D = shade(cloth, -0.42), Lt = shade(cloth, 0.35);
      if (!AR) { fold(chx + tW * 0.1, shY + 1.2 * u, mx(1) - tW * 0.15, hipY - 0.6 * u, cloth, 0.8 * u); if (robe) fold(chx - tW * 0.3, shY + 1.2 * u, mx(1) - tW * 0.3, hipY - 0.8 * u, cloth); }
      if (AR === 'padded') { for (let k = 0; k < 4; k++) { const x = chx - tW * 0.4 + k * tW * 0.27; fold(x, cT, x + (cx - chx), cB, cloth, 0.5 * u); } P.l(x0, kk(0.45), x0 + wT, kk(0.5), 0.8, D); }
      if (AR === 'leather' || AR === 'studded') { P.l(chx + tW * 0.22, cT, mx(1) + tW * 0.22, cB, 1, D); P.l(x0, kk(0.62), x0 + wT, kk(0.66), 0.9, D); if (AR === 'leather') for (let k = 0; k < 3; k++) P.px(chx + tW * 0.22 + (k % 2 ? 1 : -1), shY + (0.4 + k * 0.95) * u, '#d8c8a0'); else for (let k = 0; k < 9; k++) P.px(chx - tW * 0.38 + (k % 3) * tW * 0.28, shY + 0.2 * u + ((k / 3) | 0) * 1.3 * u, '#e8e0d0'); }
      if (AR === 'chain' || AR === 'mithril') { for (let y = Math.round(cT), r = 0; y < cB; y += 2, r++) for (let x = Math.round(x0) + (r % 2); x < x0 + wT; x += 2) P.px(x, y, x > chx + tW * 0.15 ? shade(cloth, -0.5) : shade(cloth, -0.28)); if (AR === 'mithril') for (const [a, q] of [[-0.35, 0.3], [-0.1, 1.6], [0.2, 0.7]]) P.px(chx + tW * a, shY + q * u, '#ffffff'); }
      if (AR === 'brigandine') { P.l(chx + tW * 0.14, cT, mx(1) + tW * 0.14, cB, 1, D); for (let k = 0; k < 12; k++) P.px(chx - tW * 0.42 + (k % 4) * tW * 0.25, shY - 0.1 * u + ((k / 4) | 0) * 1.35 * u, GOLD); }
      if (AR === 'plate') { P.e(chx + tW * 0.16, shY + 0.9 * u, tW * 0.36, 1.7 * u, shade(cloth, 0.12)); P.l(chx + tW * 0.3, cT, chx + tW * 0.34, kk(0.62), 0.9, D); P.l(chx - tW * 0.3, shY, mx(0.6) - tW * 0.24, kk(0.55), 1.2, '#ffffff'); for (const f of [0.62, 0.84]) { P.l(x0, kk(f), x0 + wT, kk(f + 0.03), 0.9, D); P.l(x0, kk(f) + 1, x0 + wT * 0.6, kk(f + 0.02) + 1, 0.7, Lt); } if (s.plateTrim) { P.l(chx - tW * 0.4, cT + 0.3 * u, chx + tW * 0.4, cT + 0.3 * u, 1.2, s.plateTrim); P.e(chx + tW * 0.2, shY + 0.9 * u, 0.8, 0.8, s.plateTrim); } }
      if (AR === 'bark') for (let k = 0; k < 4; k++) P.l(chx - tW * 0.42 + k * tW * 0.26, cT, mx(1) - tW * 0.45 + k * tW * 0.28 + (k % 2), cB, 1, k % 2 ? Lt : D);
      if (AR === 'leafmail' || AR === 'livingwood') for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = chx - tW * 0.5 + (k + (r % 2) * 0.5) * tW * 0.3, y = cT + (0.4 + r * 1.25) * u; P.e(x, y + 0.7, 1.35, 1.1, D); P.e(x, y, 1.15, 0.9, (r + k) % 2 ? '#6aaa4a' : '#568f3a'); if (AR === 'livingwood' && r === 1 && k % 2) P.e(x, y, 0.9, 0.9, '#ffb0d8'); }
      if (s.vest) { P.p([[chx - tW * 0.7, cT], [chx + tW * 0.02, cT], [mx(1) - tW * 0.02, cB], [cx - tW * 0.8, cB]], s.vest); P.p([[chx + tW * 0.46, cT], [chx + tW * 0.8, cT], [cx + tW * 0.9 + bel, cB], [cx + tW * 0.4 + bel * 0.6, cB]], shade(s.vest, -0.25)); P.l(chx + tW * 0.02, cT, mx(1) - tW * 0.02, cB, 0.9, OL(s.vest)); P.l(chx - tW * 0.42, shY, cx - tW * 0.36, cB, 0.9, shade(s.vest, 0.25)); if (s.buttons) for (let k = 0; k < 3; k++) P.px(chx + tW * 0.14, shY + (0.6 + k) * u, s.buttons); }
      if (s.robeTrim && robe) P.l(chx + tW * 0.14, cT, cx + tW * 0.1, cB, Math.max(1.2, 0.9 * u), s.robeTrim);
      if (s.stars) { const R = rng(17); for (let k = 0; k < s.stars; k++) P.px(chx - tW * 0.4 + R() * tW * 0.85, shY + R() * (hipY - shY), k % 3 ? '#fff4b0' : '#ffffff'); }
      if (s.sash) P.l(chx - tW * 0.5, cT + 0.2 * u, cx + tW * 0.45, hipY, Math.max(1.6, 1.15 * u), s.sash);
      if (s.strap || /quiver|pack|chest/.test(s.back || '')) { P.l(chx + tW * 0.42, cT, cx - tW * 0.5, hipY - 0.3 * u, 1.3, s.strap || LEATHER_D); }
    });
    if (s.stars && robe) { const R = rng(23); for (let k = 0; k < s.stars; k++) { const f = R(); P.px(cx + (R() - 0.5) * tW * (0.9 + f), hipY + f * (fy - hipY - 2.4 * u), k % 3 ? '#fff4b0' : '#ffffff'); } }
    if (s.bib) { P.p([[chx - tW * 0.14, shY + 0.9 * u], [chx + tW * 0.5, shY + 0.9 * u], [cx + tW * 0.55, hipY + 0.9 * u], [cx - tW * 0.5, hipY + 0.9 * u], [cx - tW * 0.3, kk(0.7)]], s.bib); P.l(chx - tW * 0.3, tTop + 0.4 * u, chx, shY + 1 * u, 1.3, shade(s.bib, -0.15)); P.l(chx + tW * 0.4, tTop + 0.4 * u, chx + tW * 0.4, shY + 1 * u, 1.1, shade(s.bib, -0.25)); P.px(chx, shY + 1 * u, '#e8d090'); P.px(chx + tW * 0.4, shY + 1 * u, '#e8d090'); P.r(chx + tW * 0.1, kk(0.62), Math.max(2, 1.3 * u), 1, shade(s.bib, -0.4)); }
    if (s.tabard) { const tb = [[chx - tW * 0.3, cT], [chx + tW * 0.42, cT], [cx + tW * 0.46, hipY], [cx + tW * 0.46, hipY + 2.9 * u], [cx + tW * 0.05, hipY + 2.3 * u], [cx - tW * 0.34, hipY + 2.9 * u], [cx - tW * 0.32, hipY]];
      P.p(tb, shade(s.tabard, -0.3)); P.p(tb.map(([x, y]) => [x - 0.7, y - 0.3]), s.tabard); P.l(cx + tW * 0.16, hipY + 0.6 * u, cx + tW * 0.12, hipY + 2.4 * u, 0.9, shade(s.tabard, -0.4)); P.l(tb[0][0] - 0.4, cT, tb[6][0] - 0.4, hipY, 0.9, shade(s.tabard, 0.25));
      if (s.tabardMark) { const mc = s.tabardMark === 'coin' ? GOLD : s.tabardMark; if (s.tabardMark === 'coin') P.e(chx + tW * 0.08, shY + 1.4 * u, 1.05 * u, 1.05 * u, mc); else { P.r(chx + tW * 0.04, shY, Math.max(1, 0.7 * u), 3 * u, mc); P.r(chx - tW * 0.12, shY + 0.8 * u, tW * 0.4, Math.max(1, 0.6 * u), mc); } } }
    if (s.belt !== false) { const bc = s.belt || LEATHER_D, y = hipY - 0.55 * u, w = Math.max(1.6, 1.15 * u), xl = cx - tW * 0.47, xr = cx + tW * 0.5 + bel * 0.5; P.l(xl + 0.5, y + 0.4, xr - 0.5, y + 0.6, w + 0.9, OL(bc)); P.l(xl + 0.5, y, xr - 0.5, y + 0.2, w, bc); P.l(xl + 1, y - 0.4, cx, y - 0.4, 0.8, shade(bc, 0.3)); P.r(cx + tW * 0.14, y - w * 0.6, 2, Math.max(2, w), s.buckle || '#d8b868');
      if (s.pouch) { const px0 = cx - tW * 0.3, py0 = hipY + 0.95 * u; P.e(px0, py0, 1.1 * u + 0.6, 1.1 * u + 0.6, OL(s.pouch)); P.e3(px0, py0, 1.1 * u, 1.05 * u, s.pouch); P.l(px0 - 0.9 * u, py0 - 0.4 * u, px0 + 0.9 * u, py0 - 0.4 * u, 0.8, shade(s.pouch, -0.4)); }
      if (s.flasks) for (let k = 0; k < s.flasks; k++) { const fx = cx - tW * 0.42 + k * 2.3; P.r(fx - 0.5, hipY + 0.1 * u, 1, 1, '#c8b090'); P.e(fx, hipY + 1.2 * u, 1.3, 1.5, OL('#a04a1a')); P.e(fx, hipY + 1.2 * u, 0.9, 1.1, k % 2 ? '#ffb030' : '#ff6a1a'); } }
    if (s.mantle) { const mc = s.mantle, n = 6; for (let k = 0; k < n; k++) { const f = k / (n - 1), x = chx - tW * 0.66 + f * tW * 1.3, y = shY + (0.55 - Math.abs(f - 0.5) * 0.7) * u + (k % 2) * 0.5 * u; P.e(x, y, 1.15 * u + 0.6, 1.3 * u + 0.6, OL(mc)); } for (let k = 0; k < n; k++) { const f = k / (n - 1), x = chx - tW * 0.66 + f * tW * 1.3, y = shY + (0.55 - Math.abs(f - 0.5) * 0.7) * u + (k % 2) * 0.5 * u; P.e3(x, y - 0.2 * u, 1.15 * u, 1.2 * u, f > 0.6 ? shade(mc, -0.14) : mc); }
      if (s.mantleSpots) for (let k = 0; k < 5; k++) P.px(chx - tW * 0.55 + k * tW * 0.26, shY + (k % 2 ? 1.1 : 0.3) * u, s.mantleSpots); }
    if (s.collar) { P.l(chx - tW * 0.26, tTop + 0.5 * u, chx + tW * 0.34, tTop + 0.75 * u, Math.max(1.8, 1.5 * u), shade(s.collar, -0.3)); P.l(chx - tW * 0.28, tTop + 0.3 * u, chx + tW * 0.3, tTop + 0.5 * u, Math.max(1.2, 1 * u), s.collar); }
    // --- near arm + weapon (drawn after the head)
    let fmx = 0, fmy = 0, wAng = null;
    const frontArm = () => {
      if (s.offhand && !shieldLike && !held2) A.part(g, 'item', { z: -0.5, zs: 0.9 });
      if (s.offhand && !shieldLike && !held2) offhand(P, s.offhand, chx + tW * 0.72, tTop + 3.1 * u, u, T);
      const held = () => { if (Wp && !bow) { A.part(g, 'weaponN', Object.assign({ z: pole || cross || grip ? 0.45 : 0.95 }, /staff|wand|mace|hammer|torch|hand|maul|club/.test(Wp.kind) ? { zs: 0.9, t: 1.5 * u } : { t: 0.9 })); weapon(P, g, Wp, handX, handY, wa, u, T, pose); wAng = wa; } };
      if (pole || cross) held(); // (a haft runs between the two hands)
      A.part(g, 'armN', { z: pole || cross || grip ? 0.8 : 0.95 });
      [fmx, fmy] = arm(fsx, fsy, handX, handY, true); pad(fsx - 0.1 * u, true);
      if (!(pole || cross)) held();
      A.part(g, 'armN', { z: pole || cross || grip ? 0.6 : 0.95 }); fist(handX, handY, true); };
    // --- head (the neck goes with the torso)
    P.l(chx + 0.25 * u, tTop + 0.7 * u, hx - 0.2 * u, hy + hr * 0.6, 1.9 * u, shade(skin, -0.42)); // the neck, in the chin's shadow
    A.part(g, 'ink', { t: 0.2 }); // (the head's contour: a line in the side view, not skin)
    P.e(hx + 0.1, hy + 0.2, hr * (s.hood ? 1.2 : 1) + 0.6, hr * (s.hood ? 1.18 : 1.02) + 0.6, OL(s.hood || skin));
    A.part(g, 'head', { zs: 1 });
    if (s.hood) { P.p([[hx - hr * 0.2, hy - hr * 1.15], [hx - hr * 1.75, hy - hr * 0.95], [hx - hr * 1.0, hy + hr * 0.3]], shade(s.hood, -0.2)); P.e3(hx - 0.2 * u, hy, hr * 1.2, hr * 1.17, s.hood); };
    if (s.hair && s.hairStyle === 'long') P.p3([[hx - hr * 0.9, hy - hr * 0.6], [hx + hr * 0.2, hy - hr * 0.9], [hx - hr * 0.3, hy + hr * 2.1], [hx - hr * 1.2, hy + hr * 1.8]], s.hair);
    if (s.hood) { P.e(hx + hr * 0.25, hy + hr * 0.12, hr * 0.82, hr * 0.85, skinD); P.e(hx + hr * 0.18, hy + hr * 0.05, hr * 0.72, hr * 0.76, skin); P.e(hx - hr * 0.35, hy - hr * 0.25, hr * 0.7, hr * 0.85, s.hood); }
    else { P.e(hx + 0.3, hy + 0.3, hr, hr * 1.02, skinD); P.e(hx - 0.2, hy - 0.2, hr - 0.4, hr * 0.98 - 0.4, skin); }
    A.part(g, 'hair', { zs: 1.5, t: hr * (s.headgear && s.headgear !== 'antlers' ? 0.42 : 1.05) }); // (tucked in under a hat; the nose is as thin as it is short)
    P.e(hx + hr * 0.95, hy + hr * 0.15, hr * 0.28, hr * 0.24, skin); // nose
    if (s.ears !== 'elf' && !s.hood) P.e(hx - hr * 0.45, hy + hr * 0.1, hr * 0.26, hr * 0.32, skinD); // ear
    else if (!s.hood) P.e(hx - hr * 0.45, hy + hr * 0.1, hr * 0.26, hr * 0.32, skinD); // ear
    if (s.hair && !s.hood && s.hairStyle !== 'bald') {
      P.e(hx - hr * 0.25, hy - hr * 0.5, hr * 0.98, hr * 0.62, s.hair);
      P.e(hx - hr * 0.55, hy - hr * 0.1, hr * 0.5, hr * 0.62, s.hair);
      P.px(hx - hr * 0.3, hy - hr * 0.85, shade(s.hair, 0.35));
      if (s.hairStyle === 'curly') for (let k = 0; k < 4; k++) P.e(hx - hr * 0.8 + k * hr * 0.45, hy - hr * 0.8, hr * 0.28, hr * 0.28, shade(s.hair, k % 2 ? 0.15 : -0.1));
      if (s.hairStyle === 'braid') P.l(hx - hr * 0.8, hy, hx - hr * 1.2, hy + hr * 1.8, 1.2, s.hair);
      if (s.hairStyle === 'bun') P.e(hx - hr * 0.7, hy - hr * 0.85, hr * 0.45, hr * 0.45, s.hair);
    }
    if (s.ears === 'elf') { A.part(g, 'ear', { z: 0, zp: hr * 0.85, t: 0.6, out: 0.7, root: [hx - hr * 0.2, hy + hr * 0.1] }); const q = s.hood ? 0.25 : 0; P.p([[hx - hr * (0.15 + q), hy - hr * 0.25], [hx - hr * (1.75 + q), hy - hr * 1.05], [hx - hr * (0.25 + q), hy + hr * 0.6]], shade(skin, -0.5)); P.p([[hx - hr * (0.2 + q), hy - hr * 0.12], [hx - hr * (1.5 + q), hy - hr * 0.88], [hx - hr * (0.3 + q), hy + hr * 0.38]], skin); } // a long pointed ear, out through the hair
    if (s.beard || s.mask) A.part(g, 'face', { zs: s.beard ? 1.5 : 2.6, t: hr * 0.92 });
    if (s.beard) { P.p([[hx - hr * 0.35, hy + hr * 0.15], [hx + hr * 1.05, hy + hr * 0.15], [hx + hr * 0.5, hy + hr * (s.beardLen || 1.6)], [hx - hr * 0.1, hy + hr * (s.beardLen || 1.6) * 0.8]], s.beard); P.px(hx + hr * 0.3, hy + hr * 0.6, shade(s.beard, 0.3)); }
    // face: the eye is a pixel pair facing forward — the white behind, the black pupil in front — under a brow
    // (casters whose eyes used to glow keep the glow on the brow instead)
    const ex = hx + hr * 0.33 - (hr >= 6 ? 2 : 1) - 0.6, ey = hy + hr * 0.08; // pupil a third of the way back from the face, the white just behind it
    const eyeAt = [], eye2 = (y = ey, x = ex) => { const X = Math.round(x), Y = Math.round(y), k = hr >= 6 ? 2 : 1; P.r(X, Y, k, k, '#ffffff'); P.r(X + k, Y, k, k, '#140c10'); eyeAt.push([X, Y, k]); };
    if (s.mask) P.r(hx - hr * 0.1, hy + hr * 0.18, hr * 1.25, hr * 0.55, s.mask);
    A.part(g, 'eye0', { t: 0.4 }); // (the side view's own eye: the turned views have a pair of their own)
    P.r(ex - 1.3, ey - 1.2, 3, 1, s.glowEyes || shade(s.hair || skin, -0.35)); // brow
    if (!s.mask && !s.beard) P.px(hx + hr * 0.55, hy + hr * 0.55, shade(skin, -0.45));
    if (s.scar) P.l(hx + hr * 0.1, hy - hr * 0.5, hx + hr * 0.6, hy + hr * 0.3, 0.6, '#a04a4a');
    if (s.warpaint) { P.r(hx + hr * 0.1, hy + hr * 0.05, hr * 0.8, 1, s.warpaint); }
    eye2(); // after scars and paint, so face markings sit under the eye
    // headgear
    let crestY = hy - hr;
    const HG = s.headgear;
    const brim = (k) => A.part(g, 'brim', { zs: k }), dome = (k) => A.part(g, 'hat', { zs: k, t: hr * 1.28 });
    if (HG) dome(HG === 'coif' || HG === 'great' ? 1.6 : 1.2);
    if (HG === 'straw') { brim(4.4); P.e3(hx, hy - hr * 0.62, hr * 1.95, hr * 0.42, '#e8c860'); dome(1.5); P.e3(hx - hr * 0.05, hy - hr * 1.0, hr * 0.95, hr * 0.62, '#d8b850'); P.r(hx - hr * 0.95, hy - hr * 0.8, hr * 1.9, 1, s.hatBand || '#a0302a'); crestY = hy - hr * 1.5; }
    if (HG === 'cap') { dome(1.6); P.e3(hx - hr * 0.05, hy - hr * 0.5, hr * 1.05, hr * 0.68, s.capCol || LEATHER); P.r(hx - hr * 1.05, hy - hr * 0.35, hr * 2.1, 1, shade(s.capCol || LEATHER, -0.35)); crestY = hy - hr * 1.1; }
    if (HG === 'kettle') { dome(1.6); P.e3(hx, hy - hr * 0.55, hr * 1.1, hr * 0.7, s.helmCol || IRON); brim(5); P.e(hx, hy - hr * 0.32, hr * 1.7, hr * 0.32, shade(s.helmCol || IRON, -0.15)); dome(1); P.px(hx - hr * 0.4, hy - hr * 0.95, STEEL_L); crestY = hy - hr * 1.2; }
    if (HG === 'nasal') { dome(1.5); P.e3(hx, hy - hr * 0.5, hr * 1.08, hr * 0.78, s.helmCol || STEEL); A.part(g, 'eye0', { t: 0.6 }); P.r(hx + hr * 0.55, hy - hr * 0.4, 1, hr * 0.8, STEEL_D); P.px(hx - hr * 0.3, hy - hr * 1.0, STEEL_L); crestY = hy - hr * 1.25; }
    if (HG === 'great') { P.e3(hx, hy - hr * 0.1, hr * 1.18, hr * 1.12, s.helmCol || STEEL); P.r(hx + hr * 0.1, hy - hr * 0.12, hr * 1.1, 1, '#1a1418'); P.r(hx + hr * 0.55, hy + hr * 0.2, 1, hr * 0.5, STEEL_D); if (s.helmTrim) P.r(hx - hr * 1.1, hy - hr * 0.55, hr * 2.2, 1, s.helmTrim); crestY = hy - hr * 1.2; }
    if (HG === 'coif') { P.e3(hx - hr * 0.1, hy - hr * 0.15, hr * 1.15, hr * 1.12, '#9aa2ac'); P.e(hx + 0.2 * u, hy + 0.05 * u, hr * 0.72, hr * 0.62, skin); dots(P, hx - hr, hy - hr, hr * 0.8, hr * 1.4, '#6a727c', 2, 3); A.part(g, 'eye0', { t: 0.4 }); eye2(); crestY = hy - hr * 1.2; }
    if (HG === 'wizard' || HG === 'witch') {
      const hc = s.hatCol || top, br = HG === 'witch' ? 2.0 : 1.75;
      brim(HG === 'witch' ? 5 : 4.5); P.e3(hx, hy - hr * 0.62, hr * br, hr * 0.38, hc); dome(1.2);
      const tipX = hx - hr * (HG === 'witch' ? 1.4 : 0.6), tipY = hy - hr * (HG === 'witch' ? 3.2 : 3.6);
      P.p3([[hx - hr * 0.95, hy - hr * 0.7], [hx + hr * 0.95, hy - hr * 0.7], [tipX + (HG === 'witch' ? hr * 0.4 : 0), tipY + (HG === 'witch' ? hr * 0.6 : 0)], [tipX, tipY]], hc);
      if (s.hatBand) P.r(hx - hr * 0.95, hy - hr * 0.9, hr * 1.9, Math.max(1, 0.6 * u), s.hatBand);
      if (s.hatStars) { P.px(hx - hr * 0.2, hy - hr * 1.6, '#fff4b0'); P.px(hx - hr * 0.5, hy - hr * 2.4, '#fff4b0'); P.px(hx + hr * 0.3, hy - hr * 1.2, '#ffffff'); }
      if (s.hatGem) P.e(hx, hy - hr * 0.85, 0.8, 0.8, s.hatGem);
      crestY = tipY;
    }
    if (HG === 'antlers' || HG === 'antlerhelm') {
      const ac = s.antlerCol || '#d8c8a0';
      if (HG === 'antlerhelm') dome(1.6), P.e3(hx, hy - hr * 0.5, hr * 1.05, hr * 0.7, '#6a4a2a');
      for (const sgn of [-1, 1]) { const bx = hx + sgn * hr * 0.45, by = hy - hr * 0.8; A.part(g, 'antler', { z: sgn * 0.01, zp: hr * 0.45, out: 0.75, t: 0.6, root: [bx, by] }); P.l(bx, by, bx + sgn * hr * 0.6 - hr * 0.4, by - hr * 1.6, 1, ac); P.l(bx + sgn * hr * 0.3 - hr * 0.2, by - hr * 0.9, bx + sgn * hr * 1.1 - hr * 0.3, by - hr * 1.2, 0.9, ac); P.l(bx + sgn * hr * 0.4 - hr * 0.3, by - hr * 1.3, bx + sgn * hr * 0.1 - hr * 0.6, by - hr * 2.0, 0.9, ac); }
      crestY = hy - hr * 2.4;
    }
    if (HG === 'hornhood') { A.part(g, 'antler', { z: -0.01, zp: hr * 0.5, out: 0.5, t: 0.8, root: [hx - hr * 0.5, hy - hr * 0.8] }); P.l(hx - hr * 0.5, hy - hr * 0.8, hx - hr * 1.3, hy - hr * 1.9, 1.3, '#3a3040'); A.part(g, 'antler', { z: 0.01, zp: hr * 0.5, out: 0.5, t: 0.8, root: [hx + hr * 0.4, hy - hr * 0.8] }); P.l(hx + hr * 0.4, hy - hr * 0.8, hx + hr * 0.9, hy - hr * 2.0, 1.3, '#3a3040'); crestY = hy - hr * 2; }
    if (s.circlet || s.crown) A.part(g, 'hat', { zs: 30, t: hr * 0.72 });
    if (s.circlet) { P.r(hx - hr * 0.95, hy - hr * 0.55, hr * 1.9, 1, s.circlet); if (s.circletGem) P.px(hx + hr * 0.15, hy - hr * 0.55, s.circletGem); }
    if (s.crown) { P.r(hx - hr * 0.9, hy - hr * 1.0, hr * 1.8, 1, s.crown); for (let k = 0; k < 4; k++) P.px(hx - hr * 0.8 + k * hr * 0.55, hy - hr * 1.2 - (k % 2), s.crownGem && k === 1 ? s.crownGem : s.crown); }
    if (s.plume) { A.part(g, 'plume', { zs: 1.2, t: hr * 0.4 }); P.p([[hx - hr * 0.1, crestY + 0.5], [hx - hr * 1.7, crestY - hr * 0.6], [hx - hr * 1.2, crestY - hr * 0.1], [hx - hr * 0.3, crestY + hr * 0.1]], s.plume); P.px(hx - hr * 1.3, crestY - hr * 0.4, shade(s.plume, 0.35)); }
    if (HG) A.part(g, 'eye0', { t: 0.4 });
    if (HG && HG !== 'great') eye2(); // eyes always readable under brims and helms (masks only cover the lower face)
    if (HG === 'great') eye2(hy - hr * 0.12, Math.max(ex, hx + hr * 0.1 + 0.5)); // a great helm shows the eye through its visor slit (kept inside the slit)
    if (s.halo) { const hy2 = Math.min(crestY, hy - hr) - hr * 1.0, hc = s.halo; // floating ring with a clear gap above the head
      unseen(g, (Q) => { for (let k = 0; k < 40; k++) { const a = k * 0.1571, sn = Math.sin(a); Q.dot({ name: 'halo', zp: Math.round(sn * 3) * hr * 0.4, t: 0.6 }, hx - hr * 0.1 + Math.cos(a) * hr * 1.25, Math.floor(hy2 + sn * hr * 0.55 - Math.cos(a) * hr * 0.12), 1, 1, hc); } }); // (a tilted ring, its lower side near you)
      g.save(); g.strokeStyle = hc; g.lineWidth = 1.1; g.beginPath(); g.ellipse(hx - hr * 0.1, hy2, hr * 1.25, hr * 0.55, -0.1, 0, Math.PI * 2); g.stroke(); g.restore();
      P.px(hx - hr * 0.9, hy2 - hr * 0.3, '#ffffff'); P.px(hx + hr * 0.8, hy2 + hr * 0.3, shade(hc, -0.25)); }
    if (s.feather) A.part(g, 'plume', { t: 0.7 }), P.l(hx - hr * 0.6, hy - hr * 0.8, hx - hr * 1.6, hy - hr * 1.9, 1, s.feather);
    // floating orbs / embers around the caster
    if (s.orbs || s.embers) A.part(g, 'glow', { t: 1 });
    if (s.orbs) { const f = ph * 1.57; for (let k = 0; k < s.orbs; k++) { const a = f + k * (6.283 / s.orbs); A.part(g, 'glow', { zp: Math.sin(a) * tW * 1.1, t: 1 }); P.e(cx + Math.cos(a) * tW * 1.1, tTop - 0.5 * u + Math.sin(a) * 1.4 * u, 0.9, 0.9, s.orbCol || '#8af0ff'); P.px(cx + Math.cos(a) * tW * 1.1 - 0.3, tTop - 0.8 * u + Math.sin(a) * 1.4 * u, '#ffffff'); } }
    if (s.embers) { const R = rng(ph * 11 + 3); for (let k = 0; k < s.embers; k++) A.part(g, 'glow', { zp: ((k * 2) % 5 - 2) * tW * 0.28, t: 0.6 }), P.px(cx - tW + R() * tW * 2.2, tTop - 2 * u + R() * (fy - tTop), R() < 0.5 ? '#ff8a2a' : '#ffd040'); }

    frontArm();
    finish(c, h, ph, T, s);
    { // the shading pass dims the eye a touch: put back a pure white and black wherever the eye still shows (not where an arm or weapon covers it)
      const g2 = c.getContext('2d');
      for (const [X, Y, k] of eyeAt) { const d = g2.getImageData(X, Y, 2 * k, 1).data, j = 4 * k;
        if (d[3] && d[j + 3] && d[0] > 190 && d[1] > 190 && d[2] > 190 && d[j] + d[j + 1] + d[j + 2] < 70) { g2.fillStyle = '#ffffff'; g2.fillRect(X, Y, k, k); g2.fillStyle = '#140c10'; g2.fillRect(X + k, Y, k, k); } }
    }
    // where the body bends, for the ragdoll (js/ragdoll.js): relative to the feet anchor
    const rl = (x, y) => [x - cx, y - fy], [hF2, kF2, fF2] = LG.F.map((q) => rl(...q)), [hB2, kB2, fB2] = LG.B.map((q) => rl(...q));
    const joints = { neck: rl((chx + hx) / 2, tTop + 0.2 * u), pelvis: rl(cx, hipY), head: rl(hx, hy), hr, tw: tW * 0.55, aw: aw, lw: 1.1 * u * b, robe: robe || undefined,
      shB: rl(bax, shY), elB: rl(bmx, bmy), haB: rl(bex, bey), shF: rl(fsx, fsy), elF: rl(fmx, fmy), haF: rl(handX, handY),
      hipF: hF2, knF: kF2, ftF: fF2, hipB: hB2, knB: kB2, ftB: fB2 };
    if (wAng != null && !/bow|hand/.test(s.weapon.kind)) joints.wpn = { at: rl(handX, handY), dir: [Math.cos(wAng), Math.sin(wAng)], w: 0.75 * u }; // what the hand holds, pointing that way
    const held1 = bow && Wp ? [bex, bey] : [handX, handY];
    return { c, ax: cx, ay: fy, h: fy - (hy - hr * 1.1), face: { x: hx + hr * 0.2, y: hy, r: hr * 1.15 }, hand: [held1[0] - cx, held1[1] - fy], joints };
  }
  function finish(c, h, ph, T, s) { seal(c); A.finish(c, { seed: h * 13 + ph * 3 + T * 101 + (s.seed || 0), noise: s.noise || 0.06, grad: 0.1 }); }

  // expose helpers to the other parts of this file
  // the front and the back of a limb for unseen(): pts [[x, y, r], …] down it, o: { zp, t }
  const limbs = (Q, pts, o, fr, bk) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0, r0] = pts[i], [x1, y1, r1] = pts[i + 1], n = Math.max(2, Math.ceil(Math.abs(y1 - y0))); for (let j = 0; j <= n; j++) { const f = j / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, r = r0 + (r1 - r0) * f; if (fr) Q.dot(o, x + r + 2.4, y, 1, 1, fr); if (bk) Q.dot(o, x - r - 2.4, y, 1, 1, bk); } } };
  G._H = { unseen, seal, noting, limbs, painter, humanoid, weapon, offhand, dots, GOLD, GOLD_D, STEEL, STEEL_D, STEEL_L, IRON, LEATHER, LEATHER_D, WOOD, WOOD_D };
})();

// ---------- each humanoid's own silhouette and cut, laid over its gear spec (fields: see humanoid() above) ----------
(() => {
  const H = G._H, { GOLD, IRON, STEEL, LEATHER, LEATHER_D } = H, P = (T, a, b, c) => Object.assign({}, T === 1 ? a : T === 2 ? b : c);
  const LOOK = {
    farmer: (T) => P(T, { top: '#dccba0', bib: '#4a6cab', pants: '#4a6cab', rolled: true, belt: false }, { top: '#b8a676', pants: '#7a5c3a', rolled: true, stance: 1.1 }, { beard: '#a0683a', pauldron: IRON, pants: '#5c4c40', stance: 1.15, wraps: '#b8a888' }),
    hobbit: (T) => P(T, { top: '#e4d8b4', vest: '#4a8a40', buttons: GOLD, pants: '#8a6238', belly: 0.5, rolled: true }, { top: '#d8ca9c', armorCol: '#8a5a30', pants: '#6e5232', cape: '#6f8a48', belly: 0.4 }, { pants: '#5e4a34', cape: '#3f7058', belly: 0.3 }),
    archer: (T) => P(T, { top: '#a8824c', mantle: '#577a40', pants: '#5e4a34', bracer: '#6a4426', skirt: '#977242' }, { top: '#8e7444', mantle: '#48703a', armorCol: '#84552e', pants: '#54442f', skirt: '#7c653c', stance: 1.1 }, { pants: '#54483a', armorCol: '#98352f', cape: '#33603a', skirt: '#7c2a28', stance: 1.15 }),
    footman: (T) => P(T, { top: '#c0ad80', pants: '#6a5c48', stance: 1.15, wraps: '#a89a78' }, { stance: 1.2, pants: '#56607a' }, { stance: 1.25 }),
    crossbow: (T) => P(T, { top: '#6f8ab0', pants: '#66533c', vest: '#7c5430', stance: 1.1 }, { top: '#a8482f', armorCol: '#7c5230', pants: '#5c4c3a', stance: 1.15 }, { stance: 1.2, pants: '#4c5468' }),
    torch: (T) => P(T, { top: '#c2a878', vest: '#7a4c2a', pants: '#75604a', rolled: true, hunch: 0.35, stance: 1.2 }, { top: '#a8875a', rolled: true, scarf: '#b03a22', hunch: 0.35, stance: 1.2, pants: '#67523c' }, { top: '#7a5c42', armorCol: '#7a4e2e', scarf: '#c8481e', hunch: 0.4, stance: 1.3, pants: '#574840' }),
    pyro: (T) => P(T, { top: '#c23a2e', hood: '#8a2018', wide: 0.9, hunch: 0.25, mantle: '#8a2018' }, { top: '#bc3428', hood: '#841c16', wide: 1, hunch: 0.25, mantle: '#6e1812', mantleSpots: '#ffb040' }, { top: '#b02a20', wide: 1.15, hunch: 0.3, mantle: '#40140e', mantleSpots: '#ffd040' }),
    archmage: (T) => P(T, { wide: 0.95, hunch: 0.4, beardLen: 1.9 }, { wide: 1.05, hunch: 0.4, beardLen: 2.3 }, { wide: 1.2, hunch: 0.4, mantle: '#2a2a86', mantleSpots: GOLD }),
    witch: (T) => P(T, { top: '#6b5880', mantle: '#8a7850', hunch: 0.8, wide: 0.7 }, { top: '#66527c', mantle: '#4a7038', hunch: 0.75, wide: 0.8 }, { top: '#56407a', mantle: '#33244a', mantleSpots: '#7ad850', hunch: 0.75, wide: 1 }),
    hdruid: (T) => P(T, { top: '#867148', build: 1.12, hair: '#4e2f1a', mantle: '#a08258', wide: 0.5 }, { top: '#7c6a42', build: 1.14, hair: '#4e2f1a', beard: '#c49a68', beardLen: 1.7, mantle: '#8c6c46', wide: 0.6 }, { top: '#76663e', build: 1.16, hair: '#8a7258', beard: '#ddd0b8', beardLen: 2.1, mantle: '#6a9a48', mantleSpots: '#ffb0d8', wide: 0.7 }),
    warlock: (T) => P(T, { top: '#443752', hood: '#2c2238', wide: 0.9, hunch: 0.45, sash: '#7a3aa0', mantle: '#2c2238' }, { top: '#40324f', hood: '#2a2036', wide: 1, hunch: 0.45, mantle: '#4c2a5e' }, { top: '#382a4a', hood: '#241a32', wide: 1.2, hunch: 0.45, mantle: '#5a2a78', mantleSpots: '#d080ff' }),
    elf: (T) => P(T, { legs: 1.06, hairStyle: 'braid', skirt: '#3a7f52', pants: '#c8b48a', boots: '#6a4a2c', top: '#4a9c68' }, { legs: 1.06, hairStyle: 'long', skirt: '#33785a', pants: '#bca880', boots: '#5e4228' }, { legs: 1.06, skirt: '#2f7560', pants: '#d8d0b4', boots: '#7a5a38' }),
    elf_ranger: (T) => P(T, { legs: 1.06, hood: '#33604a', mantle: '#33604a', armorCol: '#6e5a3a', pants: '#4d5a3c', boots: '#54402a', skirt: '#386a50', stance: 1.1 }, { legs: 1.06, hood: '#33604a', mantle: '#33604a', armorCol: '#5e4c30', pants: '#4a5638', boots: '#4c3924', skirt: '#32624a', stance: 1.15 }, { legs: 1.06, hood: '#2f5a44', mantle: '#46703a', mantleSpots: '#a8d870', pants: '#455236', boots: '#473420', skirt: '#2f5a40', stance: 1.2 }),
    shadowblade: (T) => P(T, { top: '#443a66', hood: '#2c2546', pants: '#332c4c', boots: '#221c30', hunch: 0.75, crouch: 0.9, stance: 1.35, scarf: '#6e3a94', bracer: '#5a4a70' }, { top: '#443a66', hood: '#2a2342', pants: '#312a4a', boots: '#201a2e', armorCol: '#4a3c60', hunch: 0.8, crouch: 1, stance: 1.4, scarf: '#7a3aa6' }, { top: '#3c3260', hood: '#251e3c', pants: '#2c2544', boots: '#1e182c', armorCol: '#43325e', hunch: 0.8, crouch: 1.1, stance: 1.45, scarf: '#9a48d0' }),
    sentinel: (T) => P(T, { legs: 1.04, hairStyle: 'long', top: '#5c944a', skirt: '#4a7c3c', pants: '#a89668', stance: 1.15 }, { legs: 1.04, hairStyle: 'long', skirt: '#4a7038', pants: '#8c7c54', stance: 1.2 }, { legs: 1.04, hairStyle: 'long', skirt: '#567e34', pants: '#80744c', stance: 1.25 }),
    weaver: (T) => P(T, { wide: 1.1, robeFlare: 0.95, sash: '#5ab0c0' }, { wide: 1.2, robeFlare: 1, sash: '#5ab0c0' }, { wide: 1.3, robeFlare: 1.05, mantle: '#a8d8ec' }),
    edruid: (T) => P(T, { top: '#658c4c', wide: 0.6, mantle: '#8a6a40' }, { top: '#618a4a', wide: 0.7, mantle: '#4f8a3a' }, { top: '#5c8848', wide: 0.8, mantle: '#7ab04e', mantleSpots: '#ff9ac8' }),
    cleric: (T) => P(T, { top: '#d8c9a4', wide: 0.8, hairStyle: 'bald', mantle: '#b09a6c' }, { stance: 1.1, skirt: '#a8acb6' }, { stance: 1.2 }),
    lifebinder: (T) => P(T, { wide: 0.9 }, { wide: 1, mantle: '#7ab04e' }, { wide: 1.15, mantle: '#8acc60', mantleSpots: '#ff9ac8' }),
    tempest_mage: (T) => P(T, { top: '#6588ae', wind: 0.55, wide: 0.9, scarf: '#dcecf6' }, { top: '#5a80a8', wind: 0.75, wide: 1, mantle: '#3c5c80', scarf: '#e6f4ff' }, { top: '#4f76a0', wind: 1, wide: 1.15, mantle: '#2c4464', mantleSpots: '#e6f8ff', scarf: '#f2faff' }),
    elf_archmage: (T) => P(T, { top: '#443694', wide: 1.1 }, { top: '#403290', wide: 1.2, mantle: '#5c36a4', mantleSpots: '#d8b850' }, { top: '#382c84', wide: 1.35, mantle: '#5a34a8', mantleSpots: GOLD }),
    hu_paymaster: (T) => P(T, { top: '#a08c5c', back: 'chest', belly: 0.6, pants: '#5c5244', sash: undefined, stance: 1.1 }, { top: '#5c6880', back: 'chest', belly: 0.6, pants: '#4c4a4c', sash: undefined, stance: 1.1 }, { back: 'chest', belly: 0.6, armorCol: '#34508c', pants: '#46464e', stance: 1.15 }),
    hu_baron: (T) => P(T, { beard: '#b08050', top: '#9a2a4c', belly: 1.1, mantle: '#8a6444', pants: '#574062', boots: '#4a2c1c' }, { beard: '#b08050', top: '#8c2448', belly: 1.2, mantle: '#d8c4a0', pants: '#523c5e', boots: '#4a2c1c' }, { beard: '#b08a60', top: '#80203f', belly: 1.3, mantle: '#f4f0e6', mantleSpots: '#2a1a26', pants: '#4c385a', boots: '#40261a' }),
    hu_sellsword: (T) => P(T, { top: '#a85c36', pants: '#5e4a3c', stance: 1.15 }, { stance: 1.15 }, { stance: 1.2 }),
  };
  H.look = (key, T, spec) => Object.assign(spec, LOOK[key] ? LOOK[key](T) : null);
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
  G.Turn.set(Object.keys(SP), { max: 80 });
  for (const key in SP) G.Art.register(key, (pose, tier) => H.humanoid(H.look(key, tier, SP[key](tier)), pose), { shoot: !!bows[key], throwPose: !bows[key], block: key === 'footman' });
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
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), GA = G.Gait && G.Gait.four(pose, { k, ax: 54, A: 9, up: 5, leg: 34, cad: 1.05, dMin: 0.56, gait: 'walk', bob: 1.6, hn: 39, hf: 35, fn: 75, ff: 71, L: 14.6, fc: 0.8, z: 4, kind: 'pad' }), bob = GA ? GA.bob - 0.2 : Math.abs(Math.cos(ph * Math.PI / 2)) * 1.2;
    const rear = pose.atk === 1 ? 1 : 0, gore = pose.atk === 2 ? 1 : 0;
    const skin = '#8c8a94', skD = shade(skin, -0.28), skL = shade(skin, 0.14), by = 58 - bob - rear * 4 + gore * 2;
    const leg = (x, o, near) => { const Fg = GA && (x < 55 ? (near ? GA.hn : GA.hf) : near ? GA.fn : GA.ff), col = near ? skin : skD, top = by + 6, ft = 96 + (Fg ? Fg.y : 0); if (Fg) o = (Fg.X - x) / 5;
      const hind = x < 55, fx = x + o * 5, kx = (x + fx) / 2 + (hind ? 2.6 : 1.4) + (Fg ? -Fg.y * 0.9 : Math.abs(o) * 1.2), ky = top + (ft - top) * 0.52; // a heavy thigh, a bent knee, a shin that flares into a round pad
      bseg(P, x, top + (hind ? -2 : 0), kx, ky, hind ? 9.4 : 8, 6, col, near ? 1.5 : 0.8); bseg(P, kx, ky, fx, ft - 5, 5.8, 5.6, col, near ? 1.4 : 0.8); bmus(P, g, kx + 0.8, ky, 5, 4.4, 0, shade(col, 0.05));
      for (let i = 0; i < 2; i++) P.l(kx - 4, ky + 3 + i * 2.4, kx + 4.4, ky + 3.6 + i * 2.4, 0.8, shade(col, -0.36));
      bmus(P, g, fx + 0.6, ft - 2.6, 7.2, 3.8, 0, shade(col, -0.08), near ? 1.2 : 0.8); for (let i = 0; i < 3; i++) { P.e(fx + 1 + i * 2.6, ft - 1.5, 1.4, 1.2, '#8a8474'); P.e(fx + 0.8 + i * 2.6, ft - 1.8, 1, 0.8, '#efe9da'); }
      wrinkles(P, x - 4, top + 8, 8, ft - top - 14, shade(col, -0.3), 4, x | 0);
      if (T === 3) { const gx = x + o * 4 + 1; bseg(P, gx, ft - 19, gx + o * 0.6 - 0.4, ft - 9.5, 6.4, 6.2, near ? STEEL : STEEL_D, 1); P.l(gx - 6, ft - 21, gx + 6, ft - 21, 1.8, near ? GOLD : GOLD_D); P.l(gx - 3, ft - 18, gx - 3, ft - 10, 1, STEEL_L); }
      else if (T === 2) for (const [y, w, c2] of [[ft - 12, 5.6, OLb(LEATHER)], [ft - 12, 3.8, near ? LEATHER : LEATHER_D], [ft - 13, 1, near ? '#c8955c' : LEATHER]]) P.l(x + o * 4.5 - 5.2, y, x + o * 4.5 + 6, y, w, c2); };
    A.part(g, 'legF', { z: -0.5, zs: 0.85 }); leg(34, -sw * 0.8, false); leg(70 - rear * 3, sw * 0.8, false); A.part(g, 'tail', { t: 1.6 * k });
    P.l(20, by - 6, 15, by + 10 + sw, 1.6, skD); P.e(14.5, by + 12 + sw, 1.8, 2.6, '#3a3840');
    A.part(g, 'body', { zs: 0.8 });
    bmass(g, [[20, by - 8], [24, by - 20], [38, by - 27], [56, by - 24], [72, by - 26], [84, by - 16], [84, by + 2], [74, by + 12], [54, by + 18], [32, by + 14], [19, by + 4]], skin, () => { // high shoulders, a dipped back, a rounded rump and a deep belly
      bmus(P, g, 30, by - 4, 13, 15, 0.1, shade(skin, 0.02), 0, 0.16); bmus(P, g, 74, by - 6, 12, 16, -0.1, shade(skin, 0.02), 0, 0.14); bmus(P, g, 52, by + 6, 15, 10, 0, shade(skin, -0.05), 0, 0.1);
      for (let i = 0; i < 5; i++) { g.strokeStyle = shade(skin, -0.3); g.lineWidth = 0.9; g.beginPath(); g.moveTo(40 + i * 6, by - 8 + (i % 2) * 3); g.quadraticCurveTo(43 + i * 6, by + 2, 41 + i * 6, by + 10); g.stroke(); } }, 1.6, 2.4, 1.8);
    wrinkles(P, 24, by - 6, 50, 18, skD, 14, 5);
    const hx = 82 + gore * 2, hy = by - 14 - rear * 8 + gore * 6;
    const trunk = [], tSw = sw * 2;
    for (let i = 0; i <= 10; i++) { const t = i / 10; trunk.push([hx + 9 + t * 8 + (rear ? t * t * 10 : gore ? t * 12 : tSw * t), hy + 6 + (rear ? -t * 26 + t * t * 6 : t * 28 - (gore ? t * 12 : 0)), 5.2 - t * 3]); }
    const skull = [[hx - 13, hy - 4], [hx - 8, hy - 14], [hx + 1, hy - 16], [hx + 9, hy - 12], [hx + 13, hy - 2], [hx + 13, hy + 10], [hx + 4, hy + 13], [hx - 8, hy + 11]];
    H.unseen(g, (Q) => { // the brow, the ringed trunk and the rump, seen from in front or behind (js/turn.js)
      bpath(g, skull); Q.strip(1, { t: 6.5 * k }, (y) => (y > hy + 6 ? null : shade(T === 3 && y < hy + 2 ? STEEL : T === 2 && y < hy ? '#7a5030' : skin, 0.06)));
      for (let i = 0; i < 60; i++) { const n = i / 60 * 9.99, a = trunk[n | 0], b = trunk[(n | 0) + 1], f = n % 1, x = a[0] + (b[0] - a[0]) * f, yy = a[1] + (b[1] - a[1]) * f, r = a[2] + (b[2] - a[2]) * f; if (!rear) Q.dot({ t: r * 0.75 * k }, x + r + 2.6, yy, 1, 1, shade(skin, i % 6 < 1 ? -0.3 : 0.04)); }
      bpath(g, [[20, by - 8], [24, by - 20], [38, by - 27], [56, by - 24], [72, by - 26], [84, by - 16], [84, by + 2], [74, by + 12], [54, by + 18], [32, by + 14], [19, by + 4]]); Q.strip(0, { t: 9 * k }, (y) => shade(skin, y > by + 4 ? -0.26 : y > by - 12 ? -0.12 : -0.02)); });
    A.part(g, 'head', { zs: 0.85 });
    bmass(g, skull, skin, () => { bmus(P, g, hx + 1, hy - 9, 8, 5, 0.1, shade(skin, 0.06), 0, 0.18); bmus(P, g, hx + 5, hy + 5, 6, 5, 0, shade(skin, 0.02), 0, 0.14); P.l(hx + 1, hy - 1.4, hx + 9, hy + 1.6, 0.9, shade(skin, -0.35)); }, 1.5, 1.8, 1.4); // a domed skull, a hollow temple, a full cheek
    // the ear, seen from outside: grey back of the ear with its folded top rim and veins (the pink inner face is hidden
    // against the head). Drawn after the barding so it lies over the cloth, as a real ear flops over a saddle blanket
    const ear = () => { const ex = hx - 10, ey = hy + 3; A.part(g, 'ear', { z: 0, zp: 9.5 * k, t: 0.8 * k, out: 0.75, root: [ex + 7, ey - 4] }); const pt = (q) => q.map(([x, y]) => [ex + x, ey + y]);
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
    A.part(g, 'trunk', { zs: 1 });
    trunk.forEach(([x, y, r]) => P.e(x, y, r + 1.3, r + 1.3, OLb(skin))); trunk.forEach(([x, y, r]) => P.e(x + 0.4, y + 0.4, r, r, skD));
    trunk.forEach(([x, y, r], i) => { P.e(x - 0.3, y - 0.3, r - 0.6, r - 0.6, skin); if (i % 2) P.l(x - r * 0.6, y, x + r * 0.6, y, 0.6, skD); });
    const tusk = T === 3 ? GOLD : '#efe8d4'; A.part(g, 'tusk', { zp: 6.5 * k, t: 1.4 * k, mirror: true });
    g.lineCap = 'round'; g.strokeStyle = shade(tusk, -0.25); g.lineWidth = 3.4; g.beginPath(); g.moveTo(hx + 8, hy + 9); g.quadraticCurveTo(hx + 18, hy + 18 - gore * 4, hx + 24, hy + 10 - gore * 6); g.stroke();
    g.strokeStyle = tusk; g.lineWidth = 2.2; g.beginPath(); g.moveTo(hx + 8, hy + 8.5); g.quadraticCurveTo(hx + 18, hy + 17 - gore * 4, hx + 23.5, hy + 9.5 - gore * 6); g.stroke();
    if (T === 2) P.e(hx + 23, hy + 9.5 - gore * 6, 2, 2, IRON);
    if (T === 3) P.p([[hx + 22, hy + 7.5 - gore * 6], [hx + 31, hy + 5 - gore * 7], [hx + 23, hy + 12.5 - gore * 6]], STEEL_L);
    A.part(g, 'legN', { z: 0.5, zs: 0.85 }); leg(40, sw * 0.8, true); leg(76 - rear * 4, -sw * 0.8, true);
    A.part(g, 'chanfron', { zs: 2, t: 9 * k });
    // head armour (chanfron) — the eye is painted after it, so it always shows
    if (T === 2) { P.p3([[hx - 6, hy - 13], [hx + 5, hy - 14.5], [hx + 11, hy - 8], [hx + 13, hy + 3], [hx + 9, hy + 6], [hx + 6, hy - 3], [hx - 2, hy - 6]], '#7a5030');
      for (const [x, y] of [[hx - 2, hy - 10], [hx + 3, hy - 11], [hx + 8, hy - 7], [hx + 10, hy - 1], [hx + 10, hy + 3]]) P.px(x, y, '#e0d0b0'); P.l(hx - 6, hy - 13, hx + 5, hy - 14.5, 1, '#5a3a20'); }
    if (T === 3) { P.p3([[hx - 7, hy - 13.5], [hx + 5, hy - 15.5], [hx + 12, hy - 8], [hx + 14, hy + 4], [hx + 9, hy + 7], [hx + 6, hy - 3], [hx - 3, hy - 6]], STEEL);
      P.l(hx - 7, hy - 13.5, hx + 5, hy - 15.5, 1.3, GOLD); P.l(hx + 12, hy - 8, hx + 14, hy + 4, 1, GOLD); P.l(hx + 1, hy - 12, hx + 9, hy - 6, 0.8, STEEL_L);
      P.p3([[hx + 1, hy - 14.5], [hx + 4, hy - 25], [hx + 7, hy - 14]], STEEL_L); P.e(hx + 9, hy - 1, 1.2, 1.2, '#c8202a'); }
    A.part(g, 'eye', { zp: 9.6 * k, t: 0.6 * k, mirror: true });
    P.e(hx + 5, hy - 3, 2.6, 2.2, T >= 2 ? '#2a2228' : skD); P.e(hx + 5, hy - 3, 1.8, 1.6, '#1a1418'); P.px(hx + 4.5, hy - 3.6, '#ffffff'); if (T < 2) P.l(hx + 2, hy - 6, hx + 7, hy - 6.5, 0.8, skD);
    // barding + howdah. Crew are drawn before the front walls so they sit inside.
    const man = (z) => A.part(g, 'rider', { zp: z * k, zs: 1 }), box = (t) => A.part(g, 'howdah', { zs: 30, t: t * k }), cloth = () => A.part(g, 'saddle', { zs: 2.4, t: 19.6 * k });
    cloth();
    if (T === 1) {
      P.p3([[32, by - 22], [66, by - 22], [70, by + 4], [28, by + 4]], '#a83030'); P.r(30, by - 1, 40, 2, '#f0c038'); P.e(49, by - 10, 5, 5, '#f0c038'); P.e(49, by - 10, 3, 3, '#a83030');
      for (let x = 30; x < 70; x += 3) P.l(x, by + 4, x + 0.5, by + 7, 1, '#f0c038');
      for (const x of [33, 49, 65]) { P.l(x, by + 4, x, by + 9, 0.6, '#8a7a50'); P.e(x, by + 10, 1.4, 1.6, GOLD); }
      man(0); crew(P, 50, by - 39, 2.3, '#6a5a3a', true); box(10);
      P.p3([[37, by - 33], [61, by - 33], [63, by - 22], [35, by - 22]], '#b08850');
      for (let x = 38; x < 62; x += 3) P.l(x, by - 32, x, by - 23, 0.7, '#7a5a30'); P.l(36, by - 28, 62, by - 28, 0.7, '#7a5a30'); P.r(36, by - 34, 26, 1.6, '#8a6a3a');
      ear(); man(0);
      crew(P, hx - 9, hy - 18, 2.1, '#d8c8a0', 'goad');
    } else if (T === 2) {
      P.p3([[26, by - 24], [72, by - 24], [76, by + 8], [24, by + 8]], '#7a5030'); P.r(24, by + 5, 52, 2.4, '#5a3a20');
      for (let x = 30; x < 74; x += 6) for (let y = by - 18; y < by + 6; y += 8) P.px(x, y, '#e0d0b0');
      A.part(g, 'pole', { zp: 10 * k, t: 0.7 * k, mirror: true }); P.l(34, by - 38, 34, by - 54, 1.2, WOOD_D); P.l(64, by - 38, 64, by - 54, 1.2, WOOD_D);
      man(-4); crew(P, 43, by - 45, 2.3, '#5a4a6a', true, IRON); man(4); crew(P, 56, by - 45, 2.3, '#6a5a3a', true, IRON); box(11);
      P.p3([[34, by - 38], [64, by - 38], [66, by - 22], [32, by - 22]], '#8a6238');
      for (let x = 35; x < 66; x += 5) P.l(x, by - 37, x, by - 23, 0.7, WOOD_D); P.r(32, by - 39, 34, 1.6, WOOD_D);
      A.part(g, 'shield', { zp: 11.6 * k, t: 0.8 * k, mirror: true }); P.e3(40, by - 30, 3.4, 3.4, '#b83a2a'); P.e(40, by - 30, 1.2, 1.2, IRON); P.e3(58, by - 30, 3.4, 3.4, '#3a5aa0'); P.e(58, by - 30, 1.2, 1.2, IRON);
      box(12.5); P.p3([[30, by - 54], [68, by - 54], [63, by - 60], [35, by - 60]], '#b83a2a'); for (let x = 32; x < 68; x += 4) P.p([[x, by - 54], [x + 2, by - 51], [x + 4, by - 54]], '#f0c038');
      ear(); man(0);
      crew(P, hx - 9, hy - 19, 2.1, '#7a5030', 'goad', LEATHER);
    } else {
      P.p3([[24, by - 26], [74, by - 26], [78, by + 10], [22, by + 10]], STEEL);
      for (let x = 24; x < 78; x += 5) for (let y = by - 22; y < by + 8; y += 5) P.l(x + (y % 2), y, x + 3.5 + (y % 2), y, 0.7, STEEL_D); // lamellar rows
      P.r(22, by + 7, 56, 2, GOLD); P.r(24, by - 26, 50, 1.5, GOLD);
      for (let x = 26; x < 76; x += 7) P.p([[x, by + 10], [x + 2.4, by + 16], [x + 4.8, by + 10]], STEEL_L);
      A.part(g, 'flat', { t: 0.8 * k }); P.l(64, by - 44, 64, by - 74, 1.4, WOOD_D); const fw = sw * 2; P.p3([[64, by - 74], [80 + fw, by - 71], [77 + fw, by - 67], [64, by - 65]], '#2a4ab8'); P.px(70, by - 70, GOLD); P.px(71, by - 69, GOLD);
      man(-5); crew(P, 39, by - 52, 2.3, '#3a4a8a', true, STEEL); man(0); crew(P, 49, by - 53, 2.3, '#5a4a6a', true, STEEL); man(5); crew(P, 59, by - 52, 2.3, '#3a4a8a', true, STEEL); box(12);
      P.p3([[32, by - 44], [66, by - 44], [68, by - 24], [30, by - 24]], '#6a5a4a'); for (let y = by - 40; y < by - 25; y += 4) P.l(32, y, 67, y, 0.6, '#4a3e34');
      for (let x = 32; x < 68; x += 7) P.r(x, by - 48, 4.5, 4.5, '#6a5a4a'); P.r(30, by - 26, 38, 1.5, GOLD);
      A.part(g, 'shield', { zp: 12.6 * k, t: 0.8 * k, mirror: true });
      for (const [x, col] of [[38, '#2a4ab8'], [49, '#c8202a'], [60, '#2a4ab8']]) { P.e3(x, by - 36, 3.6, 3.6, col); P.e(x, by - 36, 1.3, 1.3, GOLD); }
      ear(); man(0);
      crew(P, hx - 9, hy - 20, 2.1, '#3a4a8a', 'goad', STEEL);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    H.seal(c); A.finish(c, { seed: 71 + ph * 5 + T * 13, noise: 0.08, grad: 0.12 });
    return { c, ax: 54 * k, ay: (97 + TOP) * k, h: (97 - (by - (T === 3 ? 74 : T === 2 ? 60 : 48))) * k, face: { x: (hx + 3) * k, y: (hy - 1 + TOP) * k, r: 9 * k } };
  }

  // ----- rounded masses for the big ones (the giants' way: contour, shadow side, base, lit edge; light from the top left) -----
  const OLb = (c) => shade(c, -0.64);
  const bseg = (P, x0, y0, x1, y1, r0, r1, col, q = 1.4) => { // a tapered limb
    const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a), cap = (k, o, c2, d) => { const p = r0 * k + o, s = r1 * k + o; P.e(x0 + d * r0, y0 + d * r0 * 1.3, p, p, c2); P.e(x1 + d * r1, y1 + d * r1 * 1.3, s, s, c2);
      P.p([[x0 + d * r0 + nx * p, y0 + d * r0 * 1.3 + ny * p], [x1 + d * r1 + nx * s, y1 + d * r1 * 1.3 + ny * s], [x1 + d * r1 - nx * s, y1 + d * r1 * 1.3 - ny * s], [x0 + d * r0 - nx * p, y0 + d * r0 * 1.3 - ny * p]], c2); };
    if (q) cap(1, q, OLb(col), 0); cap(1, 0, shade(col, -0.34), 0); cap(0.74, 0, col, -0.17); cap(0.26, 0, shade(col, 0.2), -0.36); };
  const bmus = (P, g, x, y, rx, ry, rot, col, q = 0, hi = 0.2) => { const E = (dx, dy, a, b, c2) => { g.fillStyle = c2; g.beginPath(); g.ellipse(x + dx, y + dy, a, b, rot, 0, 7); g.fill(); };
    if (q) E(0, 0, rx + q, ry + q, OLb(col)); E(0, 0, rx, ry, shade(col, -0.32)); E(-rx * 0.1, -ry * 0.16, rx * 0.84, ry * 0.8, col); E(-rx * 0.26, -ry * 0.4, rx * 0.42, ry * 0.32, shade(col, hi)); };
  const bik = (a, t, L1, L2, dir) => { const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.max(0.01, Math.min(L1 + L2 - 0.01, Math.hypot(dx, dy))), b = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))); return [a[0] + Math.cos(b - dir * k) * L1, a[1] + Math.sin(b - dir * k) * L1]; };
  const bpath = (g, pts, dx = 0, dy = 0) => { const n = pts.length; g.beginPath(); for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n], p = pts[(i + n - 1) % n]; if (!i) g.moveTo((p[0] + x0) / 2 + dx, (p[1] + y0) / 2 + dy); g.quadraticCurveTo(x0 + dx, y0 + dy, (x0 + x1) / 2 + dx, (y0 + y1) / 2 + dy); } g.closePath(); };
  const bmass = (g, pts, col, inside, q = 1.4, sx = 2.6, sy = 1.6) => { bpath(g, pts); if (q) { g.lineJoin = 'round'; g.strokeStyle = OLb(col); g.lineWidth = q * 2; g.stroke(); } g.fillStyle = shade(col, -0.34); g.fill(); g.save(); bpath(g, pts); g.clip(); bpath(g, pts, -sx, -sy); g.fillStyle = col; g.fill(); bpath(g, pts, -sx * 4.4, -sy * 2.6); g.fillStyle = shade(col, 0.13); g.fill(); if (inside) inside(); g.restore(); };

  // ===== COLOSSUS (moving statue) =====
  // a hero's statue come to life: helm and crest, a moulded cuirass, a skirt of stone straps, greaves, great fists
  function colossus(pose, T) {
    const k = (T === 3 ? 0.87 : T === 2 ? 0.83 : 0.79) * G.artScale('colossus', T), W = 118 * k, Hh = 118 * k;
    const [c, g, P] = mk(W, Hh); g.scale(k, k);
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = atk ? (atk === 2 ? 0.9 : 0.3) : Math.sin(ph * Math.PI / 2), GA = G.Gait && G.Gait.two(pose, { k, A: 14, up: 7, leg: 36, cad: 0.8, bob: 2.8, n: 2, f: 0, L: 18.6, fc: 2.2, z: 5, kind: 'slab' }), bob = GA ? GA.bob - 2.2 : Math.abs(Math.cos(ph * Math.PI / 2)) * 1.4;
    const st = T === 3 ? '#beb6a6' : T === 2 ? '#a8a194' : '#9c968c', stD = shade(st, -0.24), band = T >= 2 ? (T === 3 ? GOLD : '#b8783a') : null, rune = T === 3 ? '#7ff8ff' : '#4ab8c8', dk = shade(st, -0.5);
    const cx = 50, fy = 112, hip = 71 - bob + (atk === 2 ? 2 : 0), sh = 37 - bob + (atk === 2 ? 2.5 : 0), ln = atk === 2 ? 5 : atk === 1 ? -3 : 0, chX = cx + 1 + ln;
    const LG = {};
    const legPts = (near) => { if (GA) { const Fg = near ? GA.n : GA.f, H0 = [cx + (near ? 4 : -4), hip], F = [cx + Fg.X, fy + Fg.y], T = { tilt: Fg.tilt * 0.6 }, A = G.Gait.ankle(T, F[0] - 1, F[1] - 6, F[0] + 10, F[0] - 6, F[1]); F.T = T; return [H0, bik(H0, A, 18.5, 18.5, 1), A, F]; }
      const s = near ? 1 : -1, H0 = [cx + s * 6.5 + ln * 0.3, hip], F = [cx + (near ? 9 : -10) + s * sw * 9, fy - (near && ph === 2 && !atk ? 2.5 : 0)], A = [F[0] - 1, F[1] - 6]; return [H0, bik(H0, A, 18.5, 18.5, 1), A, F]; };
    const leg = (near) => { const col = near ? st : stD, [H0, K1, A, F] = legPts(near); LG[near ? 'F' : 'B'] = [H0, K1, A];
      bseg(P, H0[0], H0[1], K1[0], K1[1], 8.4, 6.2, col); bmus(P, g, (H0[0] * 0.55 + K1[0] * 0.45) + 1.5, H0[1] * 0.55 + K1[1] * 0.45, 6, 7.4, 0, shade(col, 0.04));
      bseg(P, K1[0], K1[1], A[0], A[1], 6, 4.8, col); bmus(P, g, K1[0] * 0.65 + A[0] * 0.35 - 1.6, K1[1] * 0.65 + A[1] * 0.35, 4.6, 6.2, 0, col);
      const gc = band ? (near ? band : shade(band, -0.28)) : shade(col, -0.1); bseg(P, K1[0] * 0.45 + A[0] * 0.55, K1[1] * 0.45 + A[1] * 0.55, A[0], A[1] - 1, 5.6, 5.2, T >= 2 ? shade(col, 0.08) : col, 1.1); P.l(A[0] - 5, A[1] - 0.5, A[0] + 5, A[1] - 0.5, 1.8, gc); // greave
      bmus(P, g, K1[0] + 1.4, K1[1], 4.6, 4.4, 0, shade(col, 0.08), 1); if (band) P.e(K1[0] + 1.4, K1[1], 1.5, 1.5, gc);
      G.Gait.foot(g, F.T, F[0] + 10, F[0] - 6, F[1], () => bmass(g, [[F[0] - 7, F[1] - 6], [F[0] + 2, F[1] - 7.5], [F[0] + 10, F[1] - 4.5], [F[0] + 11.5, F[1] + 0.6], [F[0] - 7, F[1] + 0.6]], col, () => { for (let i = 0; i < 3; i++) P.l(F[0] + 4 + i * 2.4, F[1] - 2.4, F[0] + 5 + i * 2.4, F[1], 0.9, dk); }, 1.2)); };
    const arm = (sx, sy, a1, a2, near) => { const col = near ? st : stD, ex = sx + Math.cos(a1) * 17, ey = sy + Math.sin(a1) * 17, fx = ex + Math.cos(a2) * 16, fy2 = ey + Math.sin(a2) * 16;
      bseg(P, sx, sy, ex, ey, 6.6, 5.2, col); bmus(P, g, (sx + ex) / 2 + Math.sin(a1), (sy + ey) / 2 - Math.cos(a1), 7, 5.6, a1, shade(col, 0.05));
      bseg(P, ex, ey, fx, fy2, 6.2, 4.6, col); bmus(P, g, ex * 0.68 + fx * 0.32, ey * 0.68 + fy2 * 0.32, 6, 5.4, a2, shade(col, 0.03));
      if (band) { const q = (t) => [ex + (fx - ex) * t, ey + (fy2 - ey) * t], [ax, ay] = q(0.5), [bx, by] = q(0.8); bseg(P, ax, ay, bx, by, 5.9, 5.4, near ? band : shade(band, -0.28), 1); }
      const kx = Math.cos(a2), ky = Math.sin(a2), hx2 = fx + kx * 2, hy2 = fy2 + ky * 2; bmus(P, g, hx2, hy2, 6.8, 6.2, a2, col, 1.3); for (let i = -1; i <= 1; i++) { P.l(hx2 + kx * 2.5 - ky * i * 2.6, hy2 + ky * 2.5 + kx * i * 2.6, hx2 + kx * 6 - ky * i * 2.6, hy2 + ky * 6 + kx * i * 2.6, 0.9, dk); } bmus(P, g, hx2 + ky * 3.4, hy2 - kx * 3.4, 3.4, 2.3, a2, shade(col, 0.08), 0.8);
      if (near && T >= 2) { P.px(ex - 2, ey + 1, rune); P.px(ex - 1, ey + 3, rune); }
      return [fx, fy2, ex, ey]; };
    const [a1, a2] = atk === 1 ? [-2.0, -1.35] : atk === 2 ? [0.38, 0.6] : [1.75 + sw * 0.28, (T === 3 ? 0.7 : 1.2) + sw * 0.2], b1 = atk === 1 ? 0.95 : atk === 2 ? 1.75 : 1.35 - sw * 0.3, b2 = atk === 1 ? 0.35 : atk === 2 ? 1.3 : 0.95 - sw * 0.24;
    const sN = [chX - 9.5, sh + 6], sB = [chX + 14.5, sh + 6]; // (seen a little from the front: the near shoulder back on the trunk, clear of the face, the far one at its front edge, behind it)
    const skirt = [[cx - 15 + ln * 0.4, hip - 7], [cx + 16 + ln * 0.4, hip - 7], [cx + 19, hip + 11], [cx - 19, hip + 11]], trunk = [[chX - 11, sh - 2], [chX - 21, sh + 3], [chX - 17, sh + 17], [cx - 13 + ln * 0.5, hip - 10], [cx - 15 + ln * 0.4, hip - 1], [cx + 16 + ln * 0.4, hip - 1], [cx + 14 + ln * 0.5, hip - 10], [chX + 20, sh + 15], [chX + 20, sh + 2], [chX + 10, sh - 2]];
    H.unseen(g, (Q) => { // chest, back, straps, legs, arms and the two eyes in the visor, seen from in front or behind (js/turn.js)
      const belt = (y, l) => (band && y > hip - 7 && y < hip - 2 ? band : shade(st, l)), out = (n, [a, b]) => { const [x, y] = n, e = [x + Math.cos(a) * 17, y + Math.sin(a) * 17]; return [[x, y, 6.6], [...e, 5.6], [e[0] + Math.cos(b) * 16, e[1] + Math.sin(b) * 16, 5]]; };
      bpath(g, trunk); Q.strip(1, { t: 10 * k }, (y) => belt(y, 0.05)); Q.strip(1, { t: 0.4 }, (y) => (y > sh + 4 && y < hip - 8 ? dk : null), 3); Q.strip(1, { zp: 4 * k, mirror: true, t: 2.6 * k }, (y) => (y > sh + 17 && y < hip - 8 && Math.round(y) % 5 ? shade(st, 0.14) : null), 3); Q.strip(0, { t: 11 * k }, (y) => belt(y, -0.1)); Q.strip(0, { t: 0.4 }, (y) => (y > sh + 4 && y < hip - 8 ? shade(st, -0.35) : null), 3);
      bpath(g, skirt); for (const f of [1, 0]) { Q.strip(f, { t: 9 * k }, () => shade(st, f ? -0.04 : -0.2)); Q.strip(f, { zp: 3.4 * k, mirror: true, t: 0.4 }, () => shade(st, -0.4), 3); }
      for (const n of [1, 0]) { const [a, b, q] = legPts(!!n), c2 = n ? st : stD; H.limbs(Q, [[a[0], a[1] + 9, 8], [...b, 6.2], [q[0], q[1], 5]], { zp: (n ? 12.6 : -12.6) * k, t: 3.6 * k }, shade(c2, 0.03), shade(c2, -0.18)); if (T < 3 || !n) H.limbs(Q, out(n ? sN : sB, n ? [a1, a2] : [b1, b2]), { zp: (n ? 19.4 : -19.4) * k, t: 3.4 * k }, shade(c2, 0.03), shade(c2, -0.18)); }
      for (const [z, t, col] of [[3.4, 1.2, T >= 2 ? rune : '#e8e0c8'], [6.6, 1.6, shade(st, -0.1)]]) Q.dot({ zp: z * k, mirror: true, t: t * k }, chX + 5 + 11.3, sh - 9 - 2.4, 1, 2, col); });
    A.part(g, 'armF', { z: -0.01, zp: 19.4 * k }); const AB = arm(sB[0], sB[1], b1, b2, false); bmus(P, g, sB[0] + 0.5, sB[1] - 2, 8, 6.4, 0.2, stD, 1.2);
    A.part(g, 'legF', { z: -0.01, zp: 12.6 * k }); leg(false); A.part(g, 'legN', { z: 0.01, zp: 12.6 * k }); leg(true); A.part(g, 'skirt', { zs: 1.1 });
    // skirt of straps, over the thighs
    bmass(g, skirt, shade(st, -0.1), null, 1.2);
    for (let i = 0; i < 6; i++) { const x = cx - 17 + i * 6.2, sc = shade(st, i > 3 ? -0.2 : i < 2 ? 0.04 : -0.06), y1 = hip + 11 + (i % 2) * 2; P.p([[x, hip - 4], [x + 5, hip - 4], [x + 5.6, y1], [x + 2.7, y1 + 2.4], [x - 0.4, y1]], OLb(st)); P.p([[x + 0.8, hip - 4], [x + 4.4, hip - 4], [x + 4.8, y1 - 0.6], [x + 2.6, y1 + 1.2], [x + 0.6, y1 - 0.6]], sc); if (band) P.e(x + 2.6, y1 - 2.4, 1.2, 1.2, band); }
    // cuirass: pecs, ribs, a six-pack, all moulded
    A.part(g, 'torso', { zs: 1 });
    bmass(g, trunk, st, () => {
      bmus(P, g, chX - 5, sh + 10, 9.6, 7, -0.1, shade(st, 0.03), 0, 0.22); bmus(P, g, chX + 11, sh + 10, 8, 6.8, 0.12, shade(st, -0.03), 0, 0.2);
      g.lineCap = 'round'; g.strokeStyle = dk; g.lineWidth = 1.2; g.beginPath(); g.ellipse(chX - 5, sh + 10, 9.4, 6.9, -0.1, 0.3, 2.7); g.stroke(); g.beginPath(); g.ellipse(chX + 11, sh + 10, 7.8, 6.6, 0.12, 0.4, 2.8); g.stroke(); P.l(chX + 3, sh + 3, chX + 3.4, sh + 15, 1, dk);
      for (let r = 0; r < 3; r++) for (const d of [-3.6, 3.2]) bmus(P, g, chX + 3.6 + d - ln * 0.1 * r, sh + 20 + r * 5, 3.5, 2.5, 0, shade(st, -0.02 - r * 0.04), 0.6);
      if (band) { P.l(cx - 18, hip - 4, cx + 18, hip - 4, 3.6, shade(band, -0.35)); P.l(cx - 18, hip - 4.6, cx + 18, hip - 4.6, 2.2, band); }
      if (T < 3) { g.strokeStyle = '#3a3632'; g.lineWidth = 0.9; for (const cr of [[[chX + 14, sh], [chX + 10, sh + 6], [chX + 13, sh + 12], [chX + 9, sh + 17]], [[chX - 17, sh + 9], [chX - 12, sh + 15], [chX - 13, sh + 21]]]) { g.beginPath(); cr.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } }
      if (T >= 2) for (const [x, y] of [[chX - 12, sh + 15], [chX + 14, sh + 18], [chX - 9, sh + 25], [chX - 4, sh + 5]]) { P.px(x, y, rune); P.px(x + 1.2, y + 1.2, rune); P.px(x, y + 2.4, rune); } }, 1.5);
    if (T === 3) { bmus(P, g, chX + 3, sh + 5, 3.4, 3.2, 0, GOLD, 0.8, 0.5); P.e(chX + 3, sh + 5, 1.5, 1.5, rune); }
    if (T === 1) for (const [x, y, w] of [[chX - 16, sh + 1, 4.5], [chX + 13, sh, 3], [cx - 13, hip + 5, 3.4], [LG.F[2][0] - 3, fy - 5, 3]]) { if (y > fy - 9) A.part(g, 'legN', { z: 0.01, zp: 12.6 * k }); P.e(x, y, w, 1.9, '#3f6a30'); P.e(x - 0.8, y - 0.7, w * 0.7, 1.1, '#6aa04a'); }
    // near arm, over everything; tier 3 carries a stone maul
    const fxp = sN[0] + Math.cos(a1) * 17 + Math.cos(a2) * 16, fyp = sN[1] + Math.sin(a1) * 17 + Math.sin(a2) * 16, wa = atk === 1 ? -2.2 : atk === 2 ? 0.75 : 0.95, hdx = Math.cos(wa), hdy = Math.sin(wa), L = 20;
    let AF; const nearArm = () => {
      if (T === 3) { A.part(g, 'weaponN', { zs: 0.9, t: 7 * k }); bseg(P, fxp - hdx * 9, fyp - hdy * 9, fxp + hdx * L, fyp + hdy * L, 1.9, 1.9, '#6a5238', 1); const mx = fxp + hdx * (L + 2), my = fyp + hdy * (L + 2), Q = (u, v) => [mx + hdx * u - hdy * v, my + hdy * u + hdx * v];
        P.p([Q(-7, -11), Q(8, -11), Q(8, 11), Q(-7, 11)], OLb(st)); P.p([Q(-5.6, -9.6), Q(6.6, -9.6), Q(6.6, 9.6), Q(-5.6, 9.6)], shade(st, -0.26)); P.p([Q(-5.6, -9.6), Q(3.4, -9.6), Q(3.4, 8), Q(-5.6, 8)], st); P.l(...Q(-3.6, -8), ...Q(-3.6, 6), 1.6, shade(st, 0.3)); for (const v of [-7.2, 7.2]) P.l(...Q(-6, v), ...Q(7, v), 2, GOLD); P.e(...Q(0.5, 0), 2.4, 2.4, '#1a3a44'); P.e(...Q(0.5, 0), 1.6, 1.6, rune); }
      A.part(g, 'armN', { z: 0.01, zp: 19.4 * k }); AF = arm(sN[0], sN[1], a1, a2, true);
      bmus(P, g, sN[0] + 0.5, sN[1] - 2.6, 9.4, 7.4, 0.12, shade(st, 0.05), 1.4, 0.26); P.l(sN[0] - 7, sN[1] + 1.4, sN[0] + 8.4, sN[1] + 1.8, 1.5, band || dk);
    };
    A.part(g, 'neck');
    // neck and head: a great helm with cheek guards, the crest sweeping back
    const hx = chX + 5, hy = sh - 9; bseg(P, chX + 2, sh + 1, hx - 1, hy + 5, 6.4, 5.8, shade(st, -0.18));
    const crest = T === 3 ? '#c8202a' : shade(st, -0.16), cp = []; for (let i = 0; i <= 10; i++) { const a = -1.05 - i * 0.235; cp.push([hx - 0.5 + Math.cos(a) * 11.5, hy - 1 + Math.sin(a) * 12.5, 4.4 - Math.abs(i - 4) * 0.22]); }
    A.part(g, 'crest', { t: 3 * k }); for (const [x, y, r] of cp) P.e(x, y, r + 1.3, r + 1.3, OLb(crest)); cp.forEach(([x, y, r], i) => { P.e(x, y, r, r, shade(crest, i % 2 ? -0.18 : 0.04)); P.e(x - 0.7, y - 0.9, r * 0.45, r * 0.45, shade(crest, 0.24)); });
    A.part(g, 'head', { zs: 0.95 }); bmus(P, g, hx, hy, 9.6, 10.6, 0, st, 1.3, 0.24);
    bmass(g, [[hx + 1, hy + 0.5], [hx + 6, hy + 2], [hx + 6.4, hy + 11.5], [hx + 2, hy + 12], [hx - 5, hy + 6], [hx - 5, hy]], shade(st, 0.04), null, 0.8, 1, 0.8);
    P.p([[hx + 0.5, hy - 3], [hx + 10, hy - 3.5], [hx + 10, hy + 0.8], [hx + 8.6, hy + 9], [hx + 6.6, hy + 9], [hx + 6.6, hy + 1], [hx + 0.5, hy + 0.6]], '#1a1418'); P.p([[hx + 8, hy - 4], [hx + 11, hy + 4], [hx + 8.8, hy + 4.4]], shade(st, 0.1)); // visor and nose guard
    P.l(hx - 1, hy - 4.4, hx + 9.6, hy - 5, 1.6, band ? band : shade(st, 0.25)); A.part(g, 'eye0', { t: 0.4 }); P.r(hx + 3.4, hy - 1.8, 2.6, 1.9, T >= 2 ? rune : '#d8d0b8'); if (T >= 2) P.px(hx + 4, hy - 1.6, '#ffffff');
    if (T === 3) A.part(g, 'laurel', { zs: 2.4, t: 9.4 * k });
    if (T === 3) for (let i = 0; i < 5; i++) { P.e(hx - 7 + i * 3.4, hy - 5.4 - Math.sin(i * 0.7) * 2, 2, 1.4, shade(GOLD, -0.3)); P.e(hx - 7.4 + i * 3.4, hy - 5.9 - Math.sin(i * 0.7) * 2, 1.4, 0.9, '#ffe07a'); } // laurel
    nearArm();
    g.setTransform(1, 0, 0, 1, 0, 0);
    H.seal(c); A.finish(c, { seed: 91 + ph * 7 + T * 3, noise: 0.11, grad: 0.1 });
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas px from the feet
    const rj = (x, y) => [(x - cx) * k, (y - fy) * k], lg = (q) => q.map(([x, y]) => rj(x, y)), [hipF, knF, ftF] = lg(LG.F), [hipB, knB, ftB] = lg(LG.B);
    const joints = { neck: rj(chX + 3, sh - 1), pelvis: rj(cx, hip), head: rj(hx, hy - 1), hr: 11.5 * k, tw: 16 * k, aw: 5.4 * k, lw: 6.4 * k, shF: rj(...sN), elF: rj(AF[2], AF[3]), haF: rj(AF[0], AF[1]), shB: rj(...sB), elB: rj(AB[2], AB[3]), haB: rj(AB[0], AB[1]), hipF, knF, ftF, hipB, knB, ftB };
    if (T === 3) joints.wpn = [...rj(fxp + hdx * 3, fyp + hdy * 3), ...rj(fxp + hdx * (L + 6), fyp + hdy * (L + 6)), 3 * k];
    return { c, ax: cx * k, ay: fy * k, h: (fy - (hy - 14)) * k, face: { x: (hx + 3) * k, y: hy * k, r: 9 * k }, joints };
  }

  // ===== ENT =====
  // an old tree on the move: knuckled root legs, a barrel of ridged bark with a face grown into it, long gnarled arms
  function ent(pose, T) {
    const k = (T === 3 ? 0.76 : T === 2 ? 0.72 : 0.67) * G.artScale('ent', T), W = 124 * k, Hh = 128 * k;
    const [c, g, P] = mk(W, Hh); g.scale(k, k);
    const R = A.rng(400 + T);
    const ph = pose.walk || 0, atk = pose.atk || 0, sw = atk ? (atk === 2 ? 0.8 : 0.3) : Math.sin(ph * Math.PI / 2), GA = G.Gait && G.Gait.two(pose, { k, A: 12, up: 6, leg: 33, cad: 0.8, bob: 2.4, n: 2, f: 0, L: 21, fc: 1, z: 5, kind: 'root' }), bob = GA ? GA.bob - 2 : Math.abs(Math.cos(ph * Math.PI / 2)) * 1.2;
    const bark = T === 1 ? '#87633f' : T === 2 ? '#785538' : '#6a4e3a', bkD = shade(bark, -0.24), dk = shade(bark, -0.52), lt = shade(bark, 0.24);
    const leaf = T === 1 ? ['#5aa83a', '#76c04a', '#3f8a2e'] : T === 2 ? ['#3f8a2e', '#5aa03a', '#2f6a24'] : ['#4a8a34', '#6aaa44', '#2f6a24'];
    const cx = 56, fy = 122, hip = 84 - bob, sh = 46 - bob, ln = atk === 2 ? 4 : atk === 1 ? -3 : 0, LG = {};
    const grain = (a, b, r, col) => { const an = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(an), ny = Math.cos(an); for (const o of [-0.35, 0.3]) P.l(a[0] + nx * r * o, a[1] + ny * r * o, b[0] + nx * r * o * 0.8, b[1] + ny * r * o * 0.8, 0.9, shade(col, -0.42)); };
    const legPts = (near) => { if (GA) { const Fg = near ? GA.n : GA.f, H0 = [cx + (near ? 4 : -4), hip], F = [cx + Fg.X, fy + Fg.y], A2 = G.Gait.ankle({ tilt: Fg.tilt * 0.6 }, F[0], F[1] - 7, F[0] + 9, F[0] - 7, F[1]); return [H0, bik(H0, A2, 17, 17, 1), A2, F]; }
      const s = near ? 1 : -1, H0 = [cx + s * 7, hip], F = [cx + (near ? 9 : -10) + s * sw * 8, fy - (near && ph === 2 && !atk ? 2 : 0)], A2 = [F[0], F[1] - 7]; return [H0, bik(H0, A2, 17, 17, 1), A2, F]; };
    const rootLeg = (near) => { const col = near ? bark : bkD, [H0, K1, A2, F] = legPts(near); LG[near ? 'F' : 'B'] = [H0, K1, A2];
      for (const [dx, w] of [[-9, 2], [-3.5, 2.4], [4, 2.6], [11, 2.4]]) { P.l(A2[0], A2[1] + 1, F[0] + dx * 0.6, F[1] - 3.4, w + 3, OLb(col)); P.l(F[0] + dx * 0.6, F[1] - 3.4, F[0] + dx, F[1] - 0.6, w + 1.6, OLb(col)); } // splayed root toes
      bseg(P, H0[0], H0[1], K1[0], K1[1], 7.6, 5, col); bseg(P, K1[0], K1[1], A2[0], A2[1], 5.2, 4.6, col); grain(H0, K1, 6, col); grain(K1, A2, 4.6, col);
      bmus(P, g, K1[0] + 1, K1[1], 4.8, 4.2, 0, shade(col, 0.05), 1); P.e(K1[0] + 1.2, K1[1] + 0.2, 1.7, 1.4, dk); // a knot for a knee
      for (const [dx, w] of [[-9, 2], [-3.5, 2.4], [4, 2.6], [11, 2.4]]) { P.l(A2[0], A2[1] + 1, F[0] + dx * 0.6, F[1] - 3.4, w + 1, shade(col, -0.2)); P.l(F[0] + dx * 0.6, F[1] - 3.4, F[0] + dx, F[1] - 0.8, w, shade(col, -0.1)); P.l(A2[0] - 0.8, A2[1], F[0] + dx * 0.6 - 0.8, F[1] - 4.2, 0.9, shade(col, 0.22)); } };
    const branchArm = (sx, sy, b1, b2, near) => { const col = near ? bark : bkD, ex = sx + Math.cos(b1) * 20, ey = sy + Math.sin(b1) * 20, fx = ex + Math.cos(b2) * 18, fy2 = ey + Math.sin(b2) * 18;
      for (let i = 0; i < 4; i++) { const a = b2 + (i - 1.5) * 0.42, m = [fx + Math.cos(a) * 5, fy2 + Math.sin(a) * 5], e = [m[0] + Math.cos(a + 0.35) * 5, m[1] + Math.sin(a + 0.35) * 5]; for (const [w, c2] of [[4.2, OLb(col)], [2.2, col]]) { P.l(fx, fy2, m[0], m[1], w, c2); P.l(m[0], m[1], e[0], e[1], w * 0.75, c2); } } // twig fingers
      bseg(P, sx, sy, ex, ey, 6, 4, col); bseg(P, ex, ey, fx, fy2, 4.8, 3.4, col); grain([sx, sy], [ex, ey], 5, col); grain([ex, ey], [fx, fy2], 4, col); bmus(P, g, ex, ey, 4.4, 4, 0, shade(col, 0.03), 0.9);
      { const x0 = ex - Math.cos(b1) * 6, y0 = ey - Math.sin(b1) * 6, sx2 = Math.cos(b1 + 2.3) * 9, sy2 = Math.sin(b1 + 2.3) * 9; P.l(x0, y0, x0 + sx2, y0 + sy2, 3.4, OLb(col)); P.l(x0, y0, x0 + sx2, y0 + sy2, 1.8, col); for (const [q, d] of [[2, 3.4], [0, 2.6]]) { P.e3(x0 + sx2 + q, y0 + sy2 - q * 0.4, d, d * 0.72, leaf[q ? 0 : 1]); } } // a leafy shoot
      return [fx, fy2, ex, ey]; };
    const [a1, a2] = atk === 1 ? [-2.72, -1.85] : atk === 2 ? [0.45, 0.8] : [1.75 + sw * 0.25, 1.15 + sw * 0.18], b1 = atk === 1 ? 1.4 : atk === 2 ? 2.3 : 1.95 - sw * 0.28, b2 = atk === 1 ? 0.6 : atk === 2 ? 1.7 : 1.35 - sw * 0.2;
    const sN = [cx - 7 + ln, sh + 9], sB = [cx + 11 + ln, sh + 9]; // side on: the near arm hangs beside the trunk, clear of the face; the far one shows in front
    const tr = [[cx - 7 + ln, sh - 14], [cx - 15 + ln, sh - 5], [cx - 17 + ln, sh + 9], [cx - 12 + ln * 0.5, sh + 24], [cx - 15, hip - 2], [cx - 14, hip + 8], [cx, hip + 5], [cx + 15, hip + 8], [cx + 16, hip - 3], [cx + 13 + ln * 0.5, sh + 23], [cx + 18 + ln, sh + 9], [cx + 17 + ln, sh - 6], [cx + 7 + ln, sh - 14]];
    H.unseen(g, (Q) => { // the bark of its front and back, and the face looking straight out (js/turn.js)
      const ridge = (l) => (y) => shade(bark, l + (Math.round(y * 0.7) % 5 ? 0 : -0.12)), Y = sh + 3, bc = T === 1 ? '#6a9a3a' : '#5a8a32', bl = T === 3 ? 19 : T === 2 ? 15 : 12, two = (a, t) => ({ zp: a * k, mirror: true, t: t * k });
      bpath(g, tr); Q.strip(1, { t: 10 * k }, (y) => (y > Y - 5 && y < Y - 1 ? shade(bark, 0.1) : y > Y + 8 && y < Y + 11 ? '#1a1008' : y >= Y + 11 && y < Y + 11 + bl * 0.75 ? shade(bc, Math.round(y) % 3 ? 0 : -0.12) : ridge(0)(y))); Q.strip(1, { t: 2.4 * k }, (y) => (y > Y - 1 && y < Y + 7 ? shade(bark, 0.16) : null), 3.6); Q.strip(1, two(4.6, 0.6), (y) => (y < Y + 12 + bl * 0.75 ? null : dk), 3); Q.strip(0, { t: 11 * k }, ridge(-0.14)); Q.strip(0, two(5, 0.6), () => dk, 3); Q.strip(0, { t: 0.5 }, () => dk, 3);
      for (const n of [1, 0]) { const [a, b, q] = legPts(!!n), c2 = n ? bark : bkD, [x, y] = n ? sN : sB, [q1, q2] = n ? [a1, a2] : [b1, b2], e = [x + Math.cos(q1) * 20, y + Math.sin(q1) * 20]; H.limbs(Q, [[a[0], a[1] + 9, 6.6], [...b, 5.2], [...q, 4.8]], { zp: (n ? 11 : -11) * k, t: 3 * k }, c2, shade(c2, -0.16)); H.limbs(Q, [[x, y, 6], [...e, 4.6], [e[0] + Math.cos(q2) * 18, e[1] + Math.sin(q2) * 18, 3.6]], { zp: (n ? 16.4 : -16.4) * k, t: 2.6 * k }, c2, shade(c2, -0.16)); }
    });
    A.part(g, 'armF', { z: -0.01, zp: 16.4 * k }); const AB = branchArm(sB[0], sB[1], b1, b2, false);
    A.part(g, 'legF', { z: -0.01, zp: 11 * k }); rootLeg(false); A.part(g, 'legN', { z: 0.01, zp: 11 * k }); rootLeg(true); A.part(g, 'branch', { t: 2.4 * k });
    if (T >= 2) for (const [x0, y0, x1, y1] of [[cx - 9, sh - 6, cx - 26, sh - 24], [cx + 9, sh - 7, cx + 27, sh - 26], [cx, sh - 8, cx + 2, sh - 30]]) bseg(P, x0 + ln, y0, x1 + ln, y1, 3.4, 1.8, bark, 1.1);
    A.part(g, 'torso', { zs: 1 });
    bmass(g, tr, bark, () => { // ridged bark: dark furrows, each with a lit lip, bending round the waist
      for (let i = 0; i < 8; i++) { const x = cx - 14 + i * 4.2 + R() * 1.4, m = cx + (x - cx) * 0.72 + R() * 1.6; for (const [o, w, c2] of [[0, 1.5, dk], [1.5, 0.9, i < 4 ? lt : shade(bark, 0.1)]]) { g.strokeStyle = c2; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + o + ln, sh - 8 + R() * 4); g.quadraticCurveTo(m + o + ln * 0.5, sh + 22, x + o + R() * 2, hip + 6 - R() * 6); g.stroke(); } }
      P.e(cx - 5, sh + 27, 3.6, 4.4, dk); P.e(cx - 5, sh + 27, 2.5, 3.2, shade(bark, -0.1)); P.e(cx - 5, sh + 27, 1.3, 1.9, '#2a1a10'); // a ringed knot
    }, 1.5);
    if (T >= 2) { for (let i = 0; i < 6; i++) { const x = cx - 11 + R() * 21, y = sh + 21 + R() * 20; P.e(x, y, 3.2, 1.7, '#3f6a28'); P.e(x - 0.8, y - 0.7, 2.2, 1, '#6a9a40'); } for (const [x, y, w] of [[cx - 14, hip - 7, 4], [cx - 15, hip - 2, 3]]) { P.e(x, y, w + 0.8, 2.4, OLb('#c8b090')); P.e(x, y, w, 1.6, '#c8a878'); P.e(x - 0.8, y - 0.6, w * 0.6, 0.8, '#ecdcb8'); } } // moss and shelf fungus
    if (T === 3) for (let i = 0; i < 3; i++) { const x = cx - 13 + i * 12, y1 = sh + 26 + (i % 2) * 9; P.l(x, sh + 4, x + 2, y1, 1.3, '#2f5a22'); for (let j = 0; j < 4; j++) P.e(x + (j % 2 ? 2 : -1), sh + 8 + j * 6, 1.5, 1.1, '#6aa848'); P.e(x + 2, y1, 1.9, 1.7, '#ff9ac8'); P.px(x + 2, y1, '#fff27a'); }
    // the face: a heavy brow, deep lit eyes, a gnarled nose, a cracked mouth and a beard of moss
    const fxc = cx + 8.5 + ln, fyc = sh + 3, eye = T === 3 ? '#ffe070' : T === 2 ? '#d8ff80' : '#c8f070';
    const bc = T === 1 ? '#6a9a3a' : '#5a8a32', bl = T === 3 ? 19 : T === 2 ? 15 : 12;
    P.e(fxc + 1, fyc + 9.4, 5.6, 2.4 + (atk ? 2 : 0), '#1a1008'); P.l(fxc - 4, fyc + 7.4, fxc + 6, fyc + 7.2, 1, lt);
    bmass(g, [[fxc - 6, fyc + 11], [fxc + 1, fyc + 12.5], [fxc + 9, fyc + 10], [fxc + 8, fyc + 11 + bl * 0.6], [fxc + 3, fyc + 12 + bl], [fxc - 1, fyc + 10 + bl * 0.6], [fxc - 4, fyc + 11 + bl * 0.7]], bc, () => { for (let i = 0; i < 4; i++) P.l(fxc - 4 + i * 3.4, fyc + 12, fxc - 3 + i * 2.6, fyc + 11 + bl, 1, shade(bc, i % 2 ? 0.2 : -0.35)); }, 1.1, 1, 0.8);
    for (const ox of [-4.4, 5]) { P.e(fxc + ox, fyc + 1.2, 3.7, 3.1, '#1a1008'); P.e(fxc + ox + 0.4, fyc + 1.5, 2.2, 1.9, eye); P.e(fxc + ox + 1, fyc + 1.6, 0.9, 1.2, '#2a2008'); P.px(fxc + ox - 0.8, fyc + 0.6, '#ffffff'); }
    bmass(g, [[fxc - 0.6, fyc - 1], [fxc + 2.6, fyc], [fxc + 4.8, fyc + 5.4], [fxc + 1.4, fyc + 7.4], [fxc - 1.4, fyc + 5]], shade(bark, 0.12), null, 0.9, 0.8, 0.6);
    bmass(g, [[fxc - 9.5, fyc - 4.4], [fxc - 2, fyc - 5.6], [fxc + 1, fyc - 3], [fxc + 5, fyc - 6], [fxc + 11, fyc - 5.4], [fxc + 10, fyc - 1.4], [fxc + 1, fyc - 0.4], [fxc - 9, fyc - 1]], shade(bark, 0.05), null, 0.9, 0.8, 1);
    // canopy: one leafy mass, dark underside, lit clumps up-left
    let AF; const nearArm = () => { A.part(g, 'armN', { z: 0.01, zp: 16.4 * k }); AF = branchArm(sN[0], sN[1], a1, a2, true); bmus(P, g, sN[0], sN[1] - 1, 6.8, 6.2, 0, shade(bark, 0.06), 1.1); P.e(sN[0] - 1.4, sN[1] - 4, 4.6, 2, '#4a7a30'); P.e(sN[0] - 2.2, sN[1] - 4.7, 3, 1.1, '#7ab04a'); }; // (a mossy shoulder)
    A.part(g, 'canopy', { zs: 1.2 });
    const crx = 19 + T * 3.4, cry = 13 + T * 2.5, ccy = sh - 16 - T * 2, ccx = cx + ln;
    for (let i = 0; i < 11; i++) { const a = i * 0.571; P.e(ccx + 1 + Math.cos(a) * crx * 0.8, ccy + 1 + Math.sin(a) * cry * 0.72, 6.4, 5.4, shade(leaf[2], -0.36)); }
    P.e(ccx + 1, ccy + 2, crx * 0.95, cry * 0.92, shade(leaf[2], -0.3));
    const cl = []; for (let i = 0; i < 20 + T * 7; i++) { const a = R() * 6.283, rr = Math.sqrt(R()); cl.push([ccx + Math.cos(a) * crx * 0.86 * rr, ccy + Math.sin(a) * cry * 0.8 * rr, 4.2 + R() * 2.6]); }
    cl.sort((p, q) => q[1] - p[1]).forEach(([lx, ly, r]) => { const v = (lx - ccx) / crx * 0.7 + (ly - ccy) / cry; bmus(P, g, lx, ly, r, r * 0.76, 0, v < -0.35 ? leaf[1] : v < 0.25 ? leaf[0] : leaf[2], v < 0.2 ? 0.7 : 0, 0.26); });
    for (let i = 0; i < 6 + T * 4; i++) P.px(ccx - crx * 0.8 + R() * crx * 1.1, ccy - cry * 0.75 + R() * cry * 0.9, shade(leaf[1], 0.5));
    if (T === 3) for (let i = 0; i < 12; i++) { const bx = ccx - crx * 0.8 + R() * crx * 1.6, byy = ccy - cry * 0.7 + R() * cry * 1.3; P.e(bx, byy, 2, 1.7, shade('#ff9ac8', -0.3)); P.e(bx - 0.3, byy - 0.3, 1.5, 1.2, i % 3 ? '#ff9ac8' : '#ffffff'); P.px(bx, byy, '#fff27a'); }
    nearArm();
    g.setTransform(1, 0, 0, 1, 0, 0);
    H.seal(c); A.finish(c, { seed: 131 + ph * 3 + T * 17, noise: 0.11, grad: 0.1 });
    // where the body bends, for the ragdoll (js/ragdoll.js): canvas px from the feet. The canopy is its head, the face stays on the trunk
    const rj = (x, y) => [(x - cx) * k, (y - fy) * k], lg = (q) => q.map(([x, y]) => rj(x, y)), [hipF, knF, ftF] = lg(LG.F), [hipB, knB, ftB] = lg(LG.B);
    const headX = [[...rj(ccx + 1 - crx * 0.55, ccy + 2), ...rj(ccx + 1 + crx * 0.55, ccy + 2), cry * 0.85 * k]];
    if (T >= 2) headX.push([...rj(cx - 12 + ln, sh - 10), ...rj(cx - 26 + ln, sh - 24), 2 * k], [...rj(cx + 12 + ln, sh - 11), ...rj(cx + 27 + ln, sh - 26), 2 * k], [...rj(cx + 0.5 + ln, sh - 14), ...rj(cx + 2 + ln, sh - 30), 2 * k]);
    const joints = { neck: rj(ccx + 1, sh - 9), pelvis: rj(cx, hip), head: rj(ccx + 1, ccy + 2), hr: cry * 0.9 * k, tw: 13 * k, aw: 4 * k, lw: 5 * k, shF: rj(...sN), elF: rj(AF[2], AF[3]), haF: rj(AF[0], AF[1]), shB: rj(...sB), elB: rj(AB[2], AB[3]), haB: rj(AB[0], AB[1]), hipF, knF, ftF, hipB, knB, ftB, headX };
    return { c, ax: cx * k, ay: fy * k, h: (fy - (sh - 16 - T * 2 - 13 - T * 2.5)) * k, face: { x: fxc * k, y: (fyc + 3) * k, r: 10 * k }, joints };
  }

  // ===== druid beast forms =====
  function bear(pose, T) {
    const k = K * (T === 3 ? 1.12 : T === 2 ? 1.05 : 1), [c, g, P] = mk(52 * k, 38 * k); g.scale(k, k);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), up = pose.atk === 1 ? 1 : 0, sl = pose.atk === 2 ? 1 : 0;
    const fur = T === 3 ? '#5a3a24' : '#6a4a2e', fD = shade(fur, -0.3), mark = T === 3 ? '#9aff6a' : '#6aa04a';
    // jointed legs shared with the brown bear (beasts.js): shoulder and haunch masses, elbow tucked back, knee forward, hock low
    const L = G.Art.bearLegs(P, g, 34.8, shade, { size: 1.3, len: 1, claw: '#e8e0d0' }), p0 = ph * Math.PI / 2, GA = G.Gait && G.Gait.four(pose, { k, ax: 24, A: 5.8, up: 3.2, leg: 14, bob: 1.2, hn: 15, hf: 12, fn: 37, ff: 33.4, L: 8, Lf: 6.8, kind: 'paw' }), Q = GA || {}, byH = 21 - up * 1.5, byF = 21 - up * 5; if (GA) { g.translate(0, 0.3 - GA.bob); for (const F of GA.feet) F.y -= 0.3 - GA.bob; G.Gait.rock(g, GA, 25, 20, 0.05); }
    A.part(g, 'legF'); L.hind(12, byH, p0 + Math.PI, fD, false, { F: Q.hf }); L.fore(32 - up * 2, byF, p0, fD, false, { F: Q.ff }); A.part(g, 'body');
    P.e3(22, 20 - up * 3, 15, 9.5, fur, 0.16); P.e(28, 15 - up * 5, 9, 7, fur);
    A.part(g, 'legN'); L.hind(16, byH, p0, fur, true, { F: Q.hn }); if (!up && !sl) L.fore(36, byF, p0 + Math.PI, fur, true, { F: Q.fn });
    const hx = 38 + sl * 3, hy = 16 - up * 9 + sl * 3;
    const swipe = () => { A.part(g, 'legN'); L.fore(36 - up * 2 + sl * 3, byF - up * 4, 0, fur, true, { reach: [44 + sl * 3, 18 - up * 12 + sl * 10], bare: true }); }; if (up) swipe(); // raised, it is behind the head
    A.part(g, 'head', { zs: 0.95 }); P.e3(hx, hy, 6.5, 6, fur); P.e(hx + 5, hy + 1.6, 3.6, 2.6, shade(fur, 0.12)); P.e(hx + 7.5, hy + 1, 1.2, 1, '#1a1010');
    A.part(g, 'ear', { z: 0, zp: 4.4 * k, t: 1 }); P.e(hx - 3, hy - 5, 2, 2, fur); P.e(hx - 3, hy - 5, 1, 1, fD); A.part(g, 'eye', { zp: 4.6 * k, t: 0.5, mirror: true }); P.px(hx + 2.5, hy - 1.2, T === 3 ? '#bfff7a' : '#1a1010');
    if (pose.atk) { A.part(g, 'mouth', { zs: 1.5 }); P.p([[hx + 3, hy + 3], [hx + 9, hy + 4], [hx + 4, hy + 6]], '#7a1a1a'); P.px(hx + 5, hy + 3.4, '#f0ead0'); }
    if (sl) swipe(); // brought down, the paw is in front of the head
    const ty = -up * 4;
    if (T >= 2) { // Thornhide: bark plates over shoulders and haunch, thorns down the spine
      A.part(g, 'saddle', { zs: 2.2, t: 7.4 * k }); P.p3([[23, 10 + ty], [33, 8 + ty], [35, 14 + ty], [25, 16 + ty]], '#7a6450'); P.l(24, 13 + ty, 33, 11 + ty, 0.7, '#4a3a2a');
      P.p3([[9, 14 + ty * 0.5], [18, 11 + ty * 0.5], [20, 16 + ty * 0.5], [10, 18 + ty * 0.5]], '#6e5a48');
      A.part(g, 'spine', { t: 1 }); for (let i = 0; i < 6; i++) { const x = 9 + i * 4, y = 11.5 - Math.sin(i * 0.55) * 2 + ty * (i / 6); P.p([[x - 1, y + 1], [x, y - 2.6], [x + 1, y + 1]], '#e0d4b0'); }
      A.part(g, 'runes', { zp: 8.4 * k, t: 0.5, mirror: true }); P.l(16, 17, 19, 21, 1, mark); P.l(19, 21, 16, 25, 1, mark); P.l(27, 16 + ty, 30, 20 + ty, 1, mark); }
    if (T === 3) { // Elder Grove Bear: branches sprout from the shoulders, moss mantle, glowing runes and eyes
      A.part(g, 'saddle', { zs: 2.6, t: 6.8 * k }); P.e(20, 12 + ty * 0.7, 11, 3, '#3f7a2a'); for (let i = 0; i < 6; i++) P.e(11 + i * 3.6, 13 + ty * 0.7 + (i % 2), 1.6, 1.4, i % 2 ? '#5aa83a' : '#4a8a30');
      for (const [bx, lean] of [[27, -1], [31, 1]]) { const by0 = 8 + ty; A.part(g, 'branch', { z: lean * 0.01, zp: 3 * k, out: 0.6, t: 0.8, root: [bx, by0] }); P.l(bx, by0, bx + lean * 2, by0 - 7, 1.1, '#6a4a2e'); P.l(bx + lean, by0 - 4, bx + lean * 4, by0 - 6, 0.8, '#6a4a2e');
        P.e(bx + lean * 2, by0 - 8, 2, 1.4, '#5aa83a'); P.e(bx + lean * 4.4, by0 - 6.6, 1.5, 1.1, '#76c04a'); }
      A.part(g, 'glow', { t: 0.8 }); P.e(29, 1 + ty, 1, 1, '#ff9ac8'); P.px(18, 20, '#eaffc0'); P.px(28, 19 + ty, '#eaffc0'); P.e(hx - 1, hy - 7, 1.4, 1.2, '#ff9ac8'); }
    g.setTransform(1, 0, 0, 1, 0, 0); H.seal(c); A.finish(c, { seed: 211 + ph + T * 5, noise: 0.14 });
    return { c, ax: 24 * k, ay: 35 * k, h: 26 * k, face: { x: (hx + 2) * k, y: hy * k, r: 6 * k } };
  }
  function stag(pose, T) {
    const k = T === 3 ? 1.16 : T === 2 ? 1.1 : 1.05, [c, g, P] = mk(50 * k, 46 * k); g.scale(k, k);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), ch = pose.atk === 2 ? 1 : 0, rr = pose.atk === 1 ? 1 : 0;
    const fur = T === 3 ? '#ece6da' : T === 2 ? '#b2aca4' : '#a8703a', fD = shade(fur, T === 3 ? -0.2 : -0.3), belly = T === 3 ? '#ffffff' : T === 2 ? '#e4e0d8' : '#e8d0a8', ant = T === 3 ? '#f4d880' : T === 2 ? '#e8e2d0' : '#d8c8a0';
    const GA = G.Gait && G.Gait.four(pose, { k, ax: 24, A: 7.6, up: 4, leg: 13, bob: 1.8, hn: 16.4, hf: 14.6, fn: 34.6, ff: 32.6, L: 2.8, kind: 'cloven' }); if (GA) { const d = 0.8 - GA.bob; g.translate(0, d); for (const F of GA.feet) F.y -= d; G.Gait.rock(g, GA, 24, 28, 0.09); }
    const lg = (x, o, near, F) => { const col = near ? fur : fD; if (F) { const hind = x < 25, T = { tilt: Math.max(-0.15, F.tilt * 1.2), x: 0, y: F.y, R: F.R }, y = 43 + F.y, a = G.Gait.ankle(T, F.X + (hind ? -1.2 : -0.5), y - (hind ? 5.4 : 4.6), F.X + 1.2, F.X - 1, y), W = F.R && F.R.loc ? F.R.loc(a[0], a[1]) : a, B0 = F.R && F.R.loc ? F.R.loc(F.X, y - 1) : [F.X, y - 1], K1 = G.Gait.knee(x, 30 - rr * 2, W[0], W[1], 5, 4.4, hind ? 1 : -1);
      P.l3(x, 30 - rr * 2, K1[0], K1[1], 2.9, col); P.l3(K1[0], K1[1], W[0], W[1], 2, col); P.l3(W[0], W[1], B0[0], B0[1], 1.7, col); const hoof = () => G.Gait.foot(g, T, F.X + 1.2, F.X - 1, y, () => P.r(F.X - 1.1, y - 1.2, 2.6, 1.7, '#2a1a10')); if (F.R && F.R.flat) F.R.flat(hoof); else hoof(); return; }
      P.l3(x, 30 - rr * 2, x + o * 3, 43, 2.4, col); P.r(x + o * 3 - 1, 42, 2.4, 1.6, '#2a1a10'); };
    A.part(g, 'legF'); lg(14, -sw, false, GA && GA.hf); lg(32 - rr, sw, false, GA && GA.ff); A.part(g, 'body');
    P.e3(23, 28 - rr * 2, 13, 6.5, fur, 0.16); P.e(23, 31.5 - rr * 2, 9, 2.4, belly);
    for (let i = 0; i < 4; i++) P.px(16 + i * 4, 26 - rr * 2, belly);
    const nx = 34 + ch * 2, ny = 24 - rr * 6 + ch * 5;
    A.part(g, 'tail', { t: 1 }); P.l(11, 26, 8, 24, 1.4, belly);
    A.part(g, 'legN'); lg(17, sw, true, GA && GA.hn); lg(35 - rr, -sw, true, GA && GA.fn);
    A.part(g, 'neck', { zs: 1 }); P.l3(31, 25 - rr * 2, nx + 2, ny - 6, 4.4, fur);
    const hx = nx + 5, hy = ny - 7 + ch * 2;
    const antler = (o) => { const bx = hx - 1 + o, byy = hy - 3, lean = ch ? 4 : 0; A.part(g, 'antler', { z: Math.sign(o) * 0.01, zp: 1.3 * k, out: 0.6, t: 0.7, root: [bx, byy] });
      P.l(bx, byy, bx - 4 + lean, byy - 9, 1.1, ant); P.l(bx - 2 + lean * 0.5, byy - 5, bx + 2 + lean, byy - 8, 0.9, ant); P.l(bx - 4 + lean, byy - 9, bx - 1 + lean, byy - 13, 0.9, ant); P.l(bx - 4 + lean, byy - 9, bx - 8 + lean, byy - 11, 0.9, ant);
      if (T >= 2) { P.px(bx - 3 + lean, byy - 7, '#5aa83a'); P.px(bx - 1 + lean, byy - 11, '#5aa83a'); }
      if (T === 3) { P.e(bx - 1 + lean, byy - 13, 1, 1, '#ff9ac8'); P.e(bx - 8 + lean, byy - 11, 1, 1, '#ffffff'); } };
    antler(-1); // the far one behind the head
    A.part(g, 'head', { zs: 0.95 }); P.e3(hx, hy, 4, 3.2, fur); P.e(hx + 3.4, hy + 1.2, 2, 1.6, '#c89a68'); P.px(hx + 5, hy + 1, '#1a1010'); A.part(g, 'eye', { zp: 2.9 * k, t: 0.5, mirror: true }); P.px(hx + 0.6, hy - 0.8, T === 3 ? '#bfff7a' : '#1a1010');
    A.part(g, 'ear', { z: 0, zp: 2 * k, t: 0.8, out: 0.9, root: [hx - 1.2, hy - 2] }); P.e(hx - 2.6, hy - 2.6, 1.8, 1, fur);
    antler(1.6);
    if (T >= 2) { A.part(g, 'runes', { zp: 5.4 * k, t: 0.6, mirror: true }); P.l(15, 25, 21, 24, 0.8, '#5aa83a'); P.e(21, 24, 1, 0.8, '#7ccc4a'); }
    if (T === 2) { A.part(g, 'head', { zs: 1.4 }); P.e(hx + 0.4, hy + 2.6, 1.8, 1, '#8a8478'); P.px(hx - 1, hy + 3.6, '#e4e0d8'); } // grey muzzle
    if (T === 3) { for (let i = 0; i < 5; i++) { const a = ph * 1.2 + i * 1.26; A.part(g, 'glow', { zp: ((i * 2) % 5 - 2) * 3 * k, t: 0.5 }); P.px(23 + Math.cos(a) * 15, 22 + Math.sin(a) * 9, i % 2 ? '#fff8c8' : '#bfff7a'); } for (const [x, y] of [[hx - 5, hy - 16], [hx - 10, hy - 14], [hx + 1, hy - 16]]) P.px(x + (ch ? 4 : 0), y, '#ffffff'); }
    g.setTransform(1, 0, 0, 1, 0, 0); H.seal(c); A.finish(c, { seed: 233 + ph + T * 7, noise: 0.1 });
    return { c, ax: 24 * k, ay: 43 * k, h: 40 * k, face: { x: (hx + 1) * k, y: hy * k, r: 5 * k } };
  }

  G.Turn.set(['war_elephant', 'colossus', 'ent', 'druid_bear', 'druid_stag'], { max: 80 });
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
  G.Turn.set(Object.keys(SP2), { max: 80 });
  for (const key in SP2) G.Art.register(key, (pose, tier) => H.humanoid(H.look(key, tier, SP2[key](tier)), pose));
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
