// ===== WARCAMP — illustrated world map (parchment + ink terrain per biome) =====
// G.drawWorldMap(c, x, y, w, h, biomeIdx, t): draws a cached parchment map with a little animation.
// The node band in the middle is washed out a bit so path nodes stay readable.
(() => {
  const cache = new Map();
  const INK = '#4a2e14';

  function build(bi, w, h) {
    const A = G.Art, R = A.rng(7919 + bi * 131), anim = [];
    const [cv, g] = A.canvas(w, h);
    const world = bi < 3 ? 0 : bi < 6 ? 1 : 2;
    const paper = A.hex(['#dcc89a', '#cfc2a2', '#d6b28e'][world]);

    // ---------- parchment ----------
    const gw = Math.ceil(w / 18) + 2, gh = Math.ceil(h / 18) + 2, grid = new Float32Array(gw * gh); for (let i = 0; i < grid.length; i++) grid[i] = R();
    const vn = (x, y) => { const fx = x / 18, fy = y / 18, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, k = iy * gw + ix;
      const a = grid[k] + (grid[k + 1] - grid[k]) * tx, b = grid[k + gw] + (grid[k + gw + 1] - grid[k + gw]) * tx; return a + (b - a) * ty; };
    const im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = vn(x, y), s = R(), o = (y * w + x) * 4, m = 0.9 + n * 0.16 + (s < 0.04 ? -0.08 : 0);
      d[o] = paper[0] * m; d[o + 1] = paper[1] * m; d[o + 2] = paper[2] * m; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // faint stains
    for (let k = 0; k < 4; k++) { const sx = R() * w, sy = R() * h, r = 8 + R() * 18; g.fillStyle = 'rgba(120,80,30,0.05)'; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); }

    // ---------- helpers ----------
    // Node band: full contrast near the edges, softened (not hidden) where path nodes sit. Smooth falloff, no hard box.
    const bandMask = (x, y) => { const e = Math.max((h * 0.14 - y) / 16, (y - h * 0.88) / 16, (34 - x) / 16, (x - (w - 34)) / 16); return 0.42 + 0.58 * Math.max(0, Math.min(1, e)); };
    const layer = (fn, alpha = 1, outline = INK) => {
      const [lc, lg] = A.canvas(w, h); fn(A.pen(lg), lg);
      A.finish(lc, { outline, noise: 0.06, grad: 0, seed: 3 });
      const id = lg.getImageData(0, 0, w, h), dd = id.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4 + 3; if (dd[o]) dd[o] = 255 * bandMask(x, y); }
      lg.putImageData(id, 0, 0);
      g.globalAlpha = alpha; g.drawImage(lc, 0, 0); g.globalAlpha = 1;
    };
    const wash = (col, n, rmin, rmax, a) => { g.fillStyle = col; for (let k = 0; k < n; k++) { g.globalAlpha = a; g.beginPath(); g.ellipse(R() * w, R() * h, rmin + R() * (rmax - rmin), (rmin + R() * (rmax - rmin)) * 0.55, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
    const ink = (x, y, col = INK) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); };
    const gauss = () => (R() + R() + R() - 1.5) / 1.5;
    const cluster = (n, cx, cy, rx, ry, fn) => { const pts = []; for (let i = 0; i < n; i++) pts.push([cx + gauss() * rx, cy + gauss() * ry]); pts.sort((p, q) => p[1] - q[1]).forEach(([x, y], i) => fn(x, y, i)); };
    const anywhere = () => [10 + R() * (w - 20), 8 + R() * (h - 16)];
    const edgeSpot = () => { const r = R(); return r < 0.4 ? [10 + R() * (w - 20), 4 + R() * h * 0.16] : r < 0.8 ? [10 + R() * (w - 20), h * 0.86 + R() * h * 0.12] : [R() < 0.5 ? 8 + R() * 22 : w - 30 + R() * 22, 10 + R() * (h - 20)]; };

    const tree = (P, x, y, s, col) => { P.r(x - 0.5, y - s * 0.2, 1.5, s * 0.9, '#5a3a1e'); P.e(x, y - s * 0.55, s * 0.8, s * 0.72, col); P.e(x - s * 0.25, y - s * 0.8, s * 0.32, s * 0.25, A.shade(col, 0.22)); };
    const pine = (P, x, y, s, col, snow) => { P.p([[x, y - s * 1.8], [x + s * 0.75, y], [x - s * 0.75, y]], col); P.p([[x, y - s * 1.8], [x + s * 0.75, y], [x + s * 0.1, y]], A.shade(col, -0.2)); if (snow) P.p([[x, y - s * 1.8], [x + s * 0.3, y - s * 1.1], [x - s * 0.3, y - s * 1.1]], '#f6f8fa'); };
    const deadTree = (P, x, y, s, col) => { P.l(x, y, x, y - s * 1.6, 1, col); P.l(x, y - s, x - s * 0.6, y - s * 1.5, 1, col); P.l(x, y - s * 1.2, x + s * 0.6, y - s * 1.8, 1, col); };
    const mountain = (P, x, y, mw, mh, col, cap) => {
      P.p([[x - mw / 2, y], [x - mw * 0.1, y - mh * 0.92], [x, y - mh], [x + mw / 2, y]], col);
      P.p([[x, y - mh], [x + mw / 2, y], [x + mw * 0.06, y]], A.shade(col, -0.22));
      if (cap) P.p([[x, y - mh], [x + mw * 0.17, y - mh * 0.66], [x + mw * 0.05, y - mh * 0.72], [x - mw * 0.06, y - mh * 0.62], [x - mw * 0.19, y - mh * 0.68], [x - mw * 0.1, y - mh * 0.92]], cap);
    };
    const range = (P, cx, cy, n, spread, size, col, cap) => cluster(n, cx, cy, spread, size * 0.25, (x, y) => mountain(P, x, y, size * (0.8 + R() * 0.6), size * (0.55 + R() * 0.45), col, cap));
    const hill = (P, x, y, s, col) => { P.e(x, y, s, s * 0.55, col); P.e(x + s * 0.3, y + s * 0.1, s * 0.6, s * 0.4, A.shade(col, -0.12)); for (let i = 0; i < 3; i++) P.l(x + s * (0.2 + i * 0.22), y - s * 0.2, x + s * (0.1 + i * 0.22), y + s * 0.3, 0.8, A.shade(col, -0.3)); };
    const house = (P, x, y, roof) => { P.r(x - 3, y - 4, 6, 4, '#ece2c6'); P.p([[x - 4, y - 4], [x, y - 8], [x + 4, y - 4]], roof); P.r(x - 0.5, y - 2, 1.5, 2, '#5a3a1a'); };
    const church = (P, x, y) => { P.r(x - 4, y - 5, 8, 5, '#ece2c6'); P.r(x + 1, y - 11, 3, 6, '#ece2c6'); P.p([[x + 0.5, y - 11], [x + 2.5, y - 15], [x + 4.5, y - 11]], '#6a4a6a'); P.p([[x - 5, y - 5], [x - 1, y - 8], [x + 1, y - 5]], '#8a3a22'); };
    const river = (P, pts, wd, col) => { for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; P.l(x1, y1, x2, y2, wd, col); } };
    const wiggle = (x0, y0, x1, y1, n, amp) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + (R() - 0.5) * amp, y0 + (y1 - y0) * t + Math.sin(t * 9 + R()) * amp]); } return pts; };
    const crystal = (P, x, y, s, col) => { P.p([[x, y - s * 1.5], [x + s * 0.45, y - s * 0.4], [x, y], [x - s * 0.45, y - s * 0.4]], col); P.p([[x + s * 0.5, y - s * 0.9], [x + s * 0.8, y - s * 0.25], [x + s * 0.5, y]], A.shade(col, -0.15)); P.p([[x - s * 0.5, y - s * 0.7], [x - s * 0.75, y - s * 0.2], [x - s * 0.45, y]], A.shade(col, 0.15)); };
    const spike = (P, x, y, s, col, down) => P.p(down ? [[x - s * 0.35, y], [x, y + s * 1.8], [x + s * 0.35, y]] : [[x - s * 0.4, y], [x, y - s * 1.9], [x + s * 0.4, y]], col);
    const rockMass = (P, x, y, s, col) => { for (let k = 0; k < 4; k++) P.e(x + (R() - 0.5) * s, y + (R() - 0.5) * s * 0.4, s * (0.4 + R() * 0.4), s * (0.25 + R() * 0.2), k % 2 ? col : A.shade(col, -0.12)); };
    const skull = (P, x, y) => { P.e(x, y, 2.4, 2.1, '#efe4c8'); P.r(x - 1.2, y + 1, 2.6, 1.6, '#efe4c8'); };
    const shroom = (P, x, y, s, col) => { P.r(x - 0.5, y - s, 1.5, s, '#d8d0c0'); P.e(x, y - s, s * 0.9, s * 0.5, col); };
    const animLine = (pts, kind, n) => { for (let k = 0; k < n; k++) { const i = (R() * (pts.length - 1)) | 0, t = R(), [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; anim.push(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, kind === 'lava' ? 1 : 0); } };
    const stipple = (n, kind, col) => { g.fillStyle = col; for (let k = 0; k < n; k++) { const x = (8 + R() * (w - 16)) | 0, y = (8 + R() * (h - 16)) | 0;
      if (kind === 'grass') { g.fillRect(x, y, 1, 1); g.fillRect(x + 1, y - 1, 1, 1); g.fillRect(x + 2, y, 1, 1); }
      else if (kind === 'drift') { g.fillRect(x, y, 3, 1); g.fillRect(x + 3, y - 1, 2, 1); }
      else if (kind === 'crack') { g.fillRect(x, y, 1, 1); g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x + 1, y + 2, 1, 1); g.fillRect(x + 2, y + 1, 1, 1); }
      else g.fillRect(x, y, 1, 1); } };
    const hatchMarks = (n, col) => { for (let k = 0; k < n; k++) { const [x, y] = edgeSpot(); for (let i = 0; i < 3; i++) ink(x + i, y + i, col); } };

    // ---------- per-biome terrain ----------
    const BI = ['forest', 'tundra', 'volcano', 'caves', 'grotto', 'magma', 'hell', 'styx', 'throne'][bi];
    if (BI === 'forest') {
      wash('#8aa84a', 7, 16, 38, 0.11); wash('#c8b060', 3, 14, 28, 0.09);
      const rv = wiggle(w * (0.22 + R() * 0.15), -4, w * (0.3 + R() * 0.2), h + 4, 14, 6), trib = wiggle(rv[7][0], rv[7][1], w * 0.62, -4, 8, 5);
      layer((P) => { river(P, rv, 4, '#86b4c4'); river(P, trib, 2.5, '#86b4c4'); P.e(w * 0.68, h * 0.84, 20, 7, '#86b4c4');
        for (let k = 0; k < 16; k++) { const [x, y] = edgeSpot(); hill(P, x, y, 8 + R() * 8, '#cbbd7c'); } }, 0.95);
      animLine(rv, 'water', 40); animLine(trib, 'water', 14);
      layer((P) => {
        for (let k = 0; k < 42; k++) { const [cx, cy] = k < 22 ? edgeSpot() : anywhere(); const big = k < 22;
          cluster(big ? 12 + (R() * 12 | 0) : 4 + (R() * 4 | 0), cx, cy, big ? 16 : 9, big ? 6 : 3, (x, y) => tree(P, x, y, big ? 4.5 + R() * 2 : 3.5 + R() * 1.5, ['#5f8e34', '#6f9e3c', '#4f7e2e'][(R() * 3) | 0])); }
        for (const [vx, vy] of [[w * 0.1 + R() * 30, h * 0.92], [w * 0.55 + R() * 60, h * 0.1]]) { for (let k = 0; k < 6; k++) house(P, vx + k * 7 + (R() - 0.5) * 3, vy + (k % 2) * 4, k % 2 ? '#a0482a' : '#8a3a22'); church(P, vx + 46, vy + 2); }
        for (let k = 0; k < 4; k++) { const [x, y] = edgeSpot(); for (let j = 0; j < 4; j++) P.r(x + j * 5, y, 4, 3, j % 2 ? '#d8c070' : '#b8b060'); }
      });
      layer((P) => { const bx = w - 44, by = h * 0.62; P.e(bx, by, 22, 14, '#a09460'); P.e(bx - 2, by + 4, 7, 6, '#2a1e12'); cluster(8, bx, by - 8, 18, 4, (x, y) => tree(P, x, y, 4, '#3f6a28')); }, 0.75);
      stipple(420, 'grass', 'rgba(74,70,20,0.22)');
      hatchMarks(60, 'rgba(74,46,20,0.35)');
    } else if (BI === 'tundra') {
      wash('#c8dce8', 7, 16, 33, 0.10); wash('#ffffff', 4, 12, 23, 0.11);
      layer((P) => { P.e(w * 0.7, h * 0.86, 30, 9, '#b8d8ea'); P.e(w * 0.2, h * 0.1, 24, 7, '#b8d8ea'); P.e(w * 0.45, h * 0.5, 16, 6, '#c8e2f0'); }, 0.95);
      for (let k = 0; k < 30; k++) { const x = w * 0.7 + (R() - 0.5) * 44, y = h * 0.86 + (R() - 0.5) * 10; ink(x, y, '#6a9ab8'); ink(x + 1, y + 1, '#6a9ab8'); }
      layer((P) => {
        for (let k = 0; k < 13; k++) { const [cx, cy] = edgeSpot(); range(P, cx, cy + 6, 4 + (R() * 4 | 0), 20, 24 + R() * 10, '#a4b0ba', '#f6f8fa'); }
        for (let k = 0; k < 22; k++) { const [cx, cy] = k < 16 ? edgeSpot() : anywhere(); cluster(k < 16 ? 10 : 4, cx, cy, k < 8 ? 16 : 8, 5, (x, y) => pine(P, x, y, 2.6 + R() * 1.6, '#4a6a58', true)); }
      });
      layer((P) => { const bx = w - 46, by = h * 0.64; for (let k = 0; k < 3; k++) P.r(bx - 16 + k * 12, by - 14 - (k === 1 ? 7 : 0), 8, 18 + (k === 1 ? 7 : 0), '#d4e8f4'); for (let k = 0; k < 3; k++) P.p([[bx - 16 + k * 12, by - 14 - (k === 1 ? 7 : 0)], [bx - 12 + k * 12, by - 22 - (k === 1 ? 7 : 0)], [bx - 8 + k * 12, by - 14 - (k === 1 ? 7 : 0)]], '#8ab0c8'); }, 0.75);
      layer((P) => { for (let k = 0; k < 8; k++) { const [x, y] = anywhere(); range(P, x, y, 2, 8, 14 + R() * 6, '#b4c0c8', '#f6f8fa'); } });
      stipple(300, 'drift', 'rgba(110,140,170,0.25)');
      hatchMarks(40, 'rgba(90,120,150,0.35)');
    } else if (BI === 'volcano' || BI === 'magma') {
      const rock = BI === 'volcano' ? '#8a6a58' : '#5a4038';
      wash(BI === 'volcano' ? '#8a7a70' : '#5a3a30', 7, 16, 36, 0.1); wash('#c8501a', 3, 11, 21, 0.06);
      const flows = [];
      layer((P) => { for (let k = 0; k < (BI === 'magma' ? 5 : 3); k++) { const x0 = 30 + R() * (w - 60), pts = wiggle(x0, R() < 0.5 ? -2 : h + 2, x0 + (R() - 0.5) * 120, h * (0.25 + R() * 0.5), 10, 5); flows.push(pts); river(P, pts, BI === 'magma' ? 4 : 3, '#e0601a'); }
        if (BI === 'magma') P.e(w * 0.5, h * 0.9, 26, 7, '#e0601a'); }, 0.95, '#5a1a0a');
      flows.forEach((pts) => animLine(pts, 'lava', 18));
      layer((P) => {
        for (let k = 0; k < 9; k++) { const [cx, cy] = edgeSpot(); range(P, cx, cy + 8, 3 + (R() * 4 | 0), 22, 26 + R() * 14, rock, null); }
        for (let k = 0; k < 30; k++) { const [x, y] = k < 10 ? edgeSpot() : anywhere(); rockMass(P, x, y, 6 + R() * 6, A.shade(rock, -0.15)); }
        for (let k = 0; k < 7; k++) { const [x, y] = anywhere(); range(P, x, y, 2, 8, 14 + R() * 8, rock, null); }
        for (let k = 0; k < 10; k++) { const [x, y] = anywhere(); deadTree(P, x, y, 3, '#3a2a22'); }
      });
      layer((P) => { const bx = w - 48, by = h * 0.68; mountain(P, bx, by, 64, 48, A.shade(rock, -0.1), null); P.p([[bx - 7, by - 46], [bx + 7, by - 46], [bx + 4, by - 30], [bx - 4, by - 30]], '#e0601a'); river(P, [[bx - 2, by - 40], [bx - 8, by - 20], [bx - 14, by]], 2, '#ff7a2a'); }, 0.8);
      for (let k = 0; k < 10; k++) { g.fillStyle = 'rgba(90,80,74,0.22)'; g.beginPath(); g.arc(w - 48 + (R() - 0.3) * 18, h * 0.68 - 52 - k * 4, 4 + k, 0, 7); g.fill(); }
      stipple(380, 'dot', 'rgba(50,30,20,0.3)');
      hatchMarks(50, 'rgba(60,30,20,0.35)');
    } else if (BI === 'caves' || BI === 'grotto') {
      const rock = BI === 'caves' ? '#8a8478' : '#a4c4d4', cry = BI === 'caves' ? '#9a86d8' : '#c4e8f8', water = BI === 'caves' ? '#6a8aa8' : '#cfeaf8';
      wash(BI === 'caves' ? '#6a6458' : '#9ab8c8', 7, 16, 36, 0.1);
      const rv = wiggle(-4, h * (0.3 + R() * 0.3), w + 4, h * (0.4 + R() * 0.3), 16, 6);
      layer((P) => { river(P, rv, 4, water); P.e(w * (0.3 + R() * 0.4), h * 0.88, 22, 7, water); }, 0.95);
      animLine(rv, 'water', 34);
      layer((P) => {
        for (let x = 0; x < w; x += 10 + R() * 12) { rockMass(P, x, 6 + R() * 8, 12 + R() * 8, rock); rockMass(P, x + 5, h - 8 - R() * 8, 12 + R() * 8, rock); }
        for (let x = 4; x < w; x += 6 + R() * 8) { spike(P, x, 14 + R() * 6, 3 + R() * 4, A.shade(rock, -0.1), true); spike(P, x + 3, h - 14 - R() * 6, 3 + R() * 4, A.shade(rock, -0.1), false); }
        for (let k = 0; k < 10; k++) { const [cx, cy] = k < 6 ? edgeSpot() : anywhere(); cluster(k < 6 ? 6 : 3, cx, cy, 8, 3, (x, y) => crystal(P, x, y, 3 + R() * 2.5, cry)); }
        for (let k = 0; k < 16; k++) { const [x, y] = anywhere(); if (k % 2) spike(P, x, y, 4 + R() * 3, rock, false); else rockMass(P, x, y, 6 + R() * 5, A.shade(rock, -0.08)); }
        if (BI === 'caves') for (let k = 0; k < 6; k++) { const [cx, cy] = edgeSpot(); cluster(5, cx, cy, 7, 3, (x, y) => shroom(P, x, y, 2 + R() * 2, '#6a9ad8')); }
      });
      layer((P) => { const bx = w - 44, by = h * 0.6; P.e(bx, by, 24, 20, A.shade(rock, -0.18)); P.e(bx, by + 4, 11, 12, '#1e1a16'); }, 0.75);
      stipple(380, 'dot', 'rgba(40,36,30,0.3)');
      hatchMarks(70, 'rgba(50,40,30,0.4)');
    } else { // hell, styx, throne
      const rock = BI === 'styx' ? '#5a4560' : BI === 'throne' ? '#4e1c16' : '#7a3a28', flow = BI === 'styx' ? '#4aa874' : '#d8401a', edge = BI === 'styx' ? '#1a3a24' : '#4a0e06';
      wash(BI === 'styx' ? '#4a3a5a' : '#7a2a1a', 7, 16, 36, 0.1); wash(flow, 3, 11, 21, 0.06);
      const rv = wiggle(-4, h * (0.2 + R() * 0.6), w + 4, h * (0.2 + R() * 0.6), 18, 8), rv2 = wiggle(w * 0.3, h + 4, w * 0.5, -4, 10, 6);
      layer((P) => { river(P, rv, BI === 'styx' ? 7 : 4, flow); if (BI !== 'styx') river(P, rv2, 3, flow); P.e(w * 0.2, h * 0.9, 18, 6, flow); }, 0.95, edge);
      animLine(rv, BI === 'styx' ? 'water' : 'lava', 44); if (BI !== 'styx') animLine(rv2, 'lava', 16);
      layer((P) => {
        for (let k = 0; k < 10; k++) { const [cx, cy] = edgeSpot(); cluster(5 + (R() * 5 | 0), cx, cy + 6, 14, 3, (x, y) => spike(P, x, y, 3 + R() * 4, R() < 0.5 ? rock : A.shade(rock, -0.2), false)); }
        for (let k = 0; k < 8; k++) { const [cx, cy] = k < 5 ? edgeSpot() : anywhere(); cluster(5, cx, cy, 8, 3, (x, y) => skull(P, x, y)); }
        for (let k = 0; k < 22; k++) { const [x, y] = anywhere(); if (BI === 'styx') deadTree(P, x, y, 3, '#2a1c30'); else rockMass(P, x, y, 5 + R() * 4, rock); }
        for (let k = 0; k < 8; k++) { const [cx, cy] = anywhere(); cluster(4, cx, cy, 8, 3, (x, y) => spike(P, x, y, 2.5 + R() * 3, rock, false)); }
      });
      layer((P) => { const bx = w - 46, by = h * 0.68;
        if (BI === 'throne') { P.r(bx - 20, by - 28, 40, 28, '#2a0c0a'); for (let k = 0; k < 5; k++) P.p([[bx - 20 + k * 8, by - 28], [bx - 16 + k * 8, by - 46 - (k % 2) * 10], [bx - 12 + k * 8, by - 28]], '#2a0c0a'); P.r(bx - 2, by - 12, 4, 12, '#e0401a'); for (let k = 0; k < 3; k++) P.r(bx - 14 + k * 12, by - 22, 2, 3, '#ff8a2a'); }
        else if (BI === 'styx') { P.p([[bx - 16, by], [bx + 16, by], [bx + 10, by + 6], [bx - 10, by + 6]], '#3a2a20'); P.r(bx - 1, by - 14, 2, 14, '#3a2a20'); P.e(bx + 4, by - 6, 2, 4, '#1a1418'); }
        else { P.r(bx - 16, by - 26, 7, 26, rock); P.r(bx + 9, by - 26, 7, 26, rock); P.e(bx, by - 26, 16, 7, rock); P.e(bx, by - 8, 7, 9, '#ff6a1a'); }
      }, BI === 'throne' ? 0.9 : 0.75, '#1a0806');
      stipple(320, 'crack', BI === 'styx' ? 'rgba(30,20,40,0.3)' : 'rgba(60,14,6,0.3)');
      hatchMarks(60, 'rgba(40,10,6,0.4)');
    }

    // compass rose (bottom-left corner)
    { const cx = 22, cy = h - 22, r = 12;
      g.fillStyle = 'rgba(74,46,20,0.14)'; g.beginPath(); g.arc(cx, cy, r + 2, 0, 7); g.fill();
      g.strokeStyle = 'rgba(74,46,20,0.6)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r - 3, 0, 7); g.stroke();
      const [lc, lg] = A.canvas(w, h), P = A.pen(lg);
      P.p([[cx, cy - r], [cx + 3, cy], [cx, cy + r], [cx - 3, cy]], '#a03a20'); P.p([[cx - r, cy], [cx, cy - 3], [cx + r, cy], [cx, cy + 3]], '#ece2c6');
      A.finish(lc, { outline: INK, noise: 0, grad: 0 }); g.drawImage(lc, 0, 0);
      g.fillStyle = INK; g.fillRect(cx - 1, cy - r - 6, 1, 4); g.fillRect(cx + 1, cy - r - 6, 1, 4); g.fillRect(cx, cy - r - 5, 1, 1); g.fillRect(cx, cy - r - 4, 1, 1); } // "N"

    // burnt, ragged edges + vignette
    const e = g.getImageData(0, 0, w, h), ed = e.data, burnt = world === 2 ? 1.4 : 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dd = Math.min(x, y, w - 1 - x, h - 1 - y), o = (y * w + x) * 4;
      if (dd > 40) continue;
      const nz = vn(x * 2.3 % w, y * 2.3 % h), b = dd - nz * 7 * burnt;
      if (b < 0.6) { ed[o + 3] = 0; continue; }
      let m = 1 - Math.max(0, 1 - dd / 40) * 0.2;
      if (b < 2) m *= 0.25; else if (b < 6) m *= 0.55 + (b - 2) * 0.1;
      const k = Math.max(0, 1 - dd / 40); ed[o] *= m; ed[o + 1] *= m * (1 - 0.05 * k); ed[o + 2] *= m * (1 - 0.15 * k);
    }
    g.putImageData(e, 0, 0);
    return { cv, anim };
  }

  G.drawWorldMap = (c, x, y, w, h, biomeIdx, t = 0) => {
    w = Math.round(w); h = Math.round(h);
    const key = biomeIdx + ':' + w + ':' + h;
    let m = cache.get(key); if (!m) { if (cache.size > 6) cache.clear(); m = build(Math.max(0, Math.min(8, biomeIdx | 0)), w, h); cache.set(key, m); }
    c.drawImage(m.cv, Math.round(x), Math.round(y));
    // shimmer along rivers / pulsing lava
    const a = m.anim;
    for (let k = 0; k < a.length; k += 3) {
      const ph = (t * (a[k + 2] ? 0.6 : 0.45) + k * 0.0618) % 1;
      if (ph > 0.25) continue;
      c.globalAlpha = 1 - ph * 4;
      c.fillStyle = a[k + 2] ? '#ffd060' : '#f4fbff';
      c.fillRect(Math.round(x + a[k]), Math.round(y + a[k + 1]), a[k + 2] ? 2 : 2, 1);
    }
    c.globalAlpha = 1;
  };
})();
