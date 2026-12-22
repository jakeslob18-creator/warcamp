// ===== WARCAMP — illustrated world map (parchment + ink terrain per biome) =====
// G.drawWorldMap(c, x, y, w, h, biomeIdx, t): draws a cached parchment map with a little animation.
// The node band in the middle is washed out a bit so path nodes stay readable.
(() => {
  const cache = new Map();
  const INK = '#4a2e14';

  function build(bi, w, h, geo) {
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
    const EX = new Float32Array(w), EY = new Float32Array(h); for (let x = 0; x < w; x++) EX[x] = Math.max((34 - x) / 16, (x - (w - 34)) / 16); for (let y = 0; y < h; y++) EY[y] = Math.max((h * 0.14 - y) / 16, (y - h * 0.88) / 16);
    const bandMask = (x, y, f = 0.42) => { const e = EX[x] > EY[y] ? EX[x] : EY[y]; return f + (1 - f) * (e < 0 ? 0 : e > 1 ? 1 : e); };
    // multiply a layer's alpha by the band mask (rows outside the band need no per-pixel work)
    const maskAlpha = (dd, f) => { for (let y = 0; y < h; y++) { const ey = EY[y], row = y * w * 4 + 3; if (ey >= 1) continue;
        for (let x = 0; x < w; x++) { const o = row + x * 4; if (!dd[o]) continue; const e = EX[x] > ey ? EX[x] : ey; if (e >= 1) continue; dd[o] *= f + (1 - f) * (e < 0 ? 0 : e); } } };
    const layer = (fn, alpha = 1, outline = INK, floor = 0.42) => {
      const [lc, lg] = A.canvas(w, h); fn(A.pen(lg), lg);
      A.finish(lc, { outline, noise: 0.06, grad: 0, seed: 3 });
      const id = lg.getImageData(0, 0, w, h), dd = id.data;
      maskAlpha(dd, floor);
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

    // ---------- extra detail ----------
    // (its own random stream R2, so everything drawn with R above and below keeps exactly its old place; geo, when the
    // map scene passes it, holds the nodes and paths in map pixels, and new landmarks keep clear of them)
    const R2 = A.rng(104729 + bi * 977 + (geo ? geo.seed : 0)), fx = { lights: [], smoke: [], parts: null, clouds: 0, fliers: null };
    const waters = [], occ = [[w - 46, h * 0.64, 36], [22, h - 22, 20]]; // (rivers and lakes; circles already taken: the landmark by the boss, the compass)
    const segD = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / L)); return Math.hypot(px - x1 - u * dx, py - y1 - u * dy); };
    const free = (x, y, r) => {
      if (x < r + 10 || x > w - r - 10 || y < r + 8 || y > h - r - 8) return false;
      for (const [ox, oy, orr] of occ) if (Math.hypot(x - ox, (y - oy) * 1.4) < r + orr) return false;
      for (const W0 of waters) { if (W0.e) { if (Math.hypot((x - W0.e[0]) / (W0.e[2] + r + 3), (y - W0.e[1]) / (W0.e[3] + r * 0.6 + 3)) < 1) return false; continue; }
        for (let i = 0; i < W0.pts.length - 1; i++) if (segD(x, y, W0.pts[i][0], W0.pts[i][1], W0.pts[i + 1][0], W0.pts[i + 1][1]) < r + W0.wd / 2 + 3) return false; }
      if (geo) { for (const [nx, ny, nr] of geo.nodes) if (Math.hypot(x - nx, y - ny) < r + nr + 9) return false;
        for (const [x1, y1, x2, y2] of geo.edges) if (segD(x, y, x1, y1, x2, y2) < r + 5) return false; }
      return true; };
    // a free spot for something about r across: near the edges ('edge') or anywhere; null when there's no room
    const spot = (r, where) => { for (let k = 0; k < 80; k++) { let x, y;
        if (where === 'edge') { const q = R2(); if (q < 0.36) { x = 12 + R2() * (w - 24); y = 10 + R2() * h * 0.2; } else if (q < 0.72) { x = 12 + R2() * (w - 24); y = h * 0.8 + R2() * h * 0.16; } else { x = R2() < 0.5 ? 14 + R2() * 46 : w - 60 + R2() * 46; y = 12 + R2() * (h - 24); } }
        else { x = 12 + R2() * (w - 24); y = 10 + R2() * (h - 20); }
        if (free(x, y, r)) { occ.push([x, y, r]); return [x, y]; } }
      return null; };
    const bankSpot = (r) => { const rivers = waters.filter((W0) => W0.pts); if (!rivers.length) return null;
      for (let k = 0; k < 60; k++) { const W0 = rivers[(R2() * rivers.length) | 0], i = (R2() * (W0.pts.length - 1)) | 0, u = R2(), [x1, y1] = W0.pts[i], [x2, y2] = W0.pts[i + 1], L = Math.hypot(x2 - x1, y2 - y1) || 1, sd = R2() < 0.5 ? -1 : 1, off = W0.wd / 2 + r + 1.5;
        const x = x1 + (x2 - x1) * u + (-(y2 - y1) / L) * off * sd, y = y1 + (y2 - y1) * u + ((x2 - x1) / L) * off * sd;
        const saved = waters.splice(0), ok = free(x, y, r); waters.push(...saved); if (ok) { occ.push([x, y, r]); return [x, y]; } } // (the bank is the point: only the water test is skipped)
      return null; };
    const putBank = (items, n, r, f) => { for (let i = 0; i < n; i++) { const sp = bankSpot(r); if (sp) items.push([sp[1], (P) => f(P, sp[0], sp[1])]); } };
    // soft paint with no ink outline (washes, banks, cracks), still eased off in the node band
    let qSoft = null; // (while set, soft paint is queued and laid down in one pass)
    const soft = (fn, alpha = 1) => { if (qSoft) { qSoft.push(fn); return; } const [lc, lg] = A.canvas(w, h); fn(lg); const id = lg.getImageData(0, 0, w, h), dd = id.data;
      maskAlpha(dd, 0.42);
      lg.putImageData(id, 0, 0); g.globalAlpha = alpha; g.drawImage(lc, 0, 0); g.globalAlpha = 1; };
    const blob = (gg, x, y, rx, ry, rgb, a) => { const gr = gg.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); gg.fillStyle = gr; gg.save(); gg.translate(x, y); gg.scale(1, ry / rx); gg.translate(-x, -y); gg.beginPath(); gg.arc(x, y, rx, 0, 7); gg.fill(); gg.restore(); };
    // landmarks and props (ground point x, y)
    const pillar = (P, x, y, hg, col, broken) => { P.r(x - 2, y - hg, 4, hg, col); P.r(x - 1, y - hg, 1, hg, A.shade(col, 0.22)); P.r(x - 3, y - 2, 6, 2, A.shade(col, -0.15));
      if (!broken) P.r(x - 3, y - hg - 1, 6, 2, A.shade(col, -0.05)); else P.p([[x - 2, y - hg], [x - 1, y - hg - 2], [x + 0.5, y - hg + 0.5], [x + 1.5, y - hg - 1.5], [x + 2, y - hg + 1.5], [x - 2, y - hg + 1.5]], col); };
    const ruin = (P, x, y, col) => { pillar(P, x - 7, y - 1, 8, col, true); pillar(P, x - 1, y - 2, 13, col, false); pillar(P, x + 6, y - 1, 5, col, true);
      P.r(x - 4, y - 16, 8, 2, A.shade(col, -0.08)); P.p([[x - 13, y + 2], [x + 1, y], [x + 2, y + 2.4], [x - 12, y + 4.4]], A.shade(col, -0.1)); for (let i = 0; i < 5; i++) P.r(x - 11 + R2() * 22, y + 1 + R2() * 3, 2, 1.4, A.shade(col, -0.2)); };
    const cart = (P, x, y) => { P.p([[x - 6, y - 5], [x + 5, y - 7], [x + 6, y - 2], [x - 5, y]], '#8a5a30'); P.l(x - 5, y - 3, x + 5, y - 5, 0.8, '#5a3a1a'); P.e(x - 3, y, 2.8, 2.8, '#5a3a1a'); P.e(x - 3, y, 1.4, 1.4, '#c8a070');
      P.l(x + 6, y - 3, x + 12, y, 1, '#6a4424'); P.e(x + 9, y + 2, 2.6, 1.2, '#5a3a1a'); P.r(x - 9, y + 1, 3, 1.6, '#c8b070'); };
    const campfire = (P, x, y, glow = '255,150,50') => { for (let i = 0; i < 7; i++) { const a = i * 0.9; P.r(x + Math.cos(a) * 3.8 - 0.8, y + Math.sin(a) * 1.7 - 0.6, 2, 1.5, '#7a7468'); }
      P.l(x - 2.5, y + 0.4, x + 2.5, y - 0.6, 1.2, '#3a2414'); P.l(x - 2, y - 0.6, x + 2, y + 0.8, 1.2, '#4a2e18'); P.r(x - 1, y - 1.4, 2, 1.4, '#e0601a'); fx.lights.push([x, y - 1, 11, glow, 1]); fx.smoke.push([x, y - 3]); };
    const signpost = (P, x, y) => { P.r(x - 0.5, y - 10, 1.5, 10, '#6a4424'); P.p([[x, y - 10], [x + 6, y - 10], [x + 8, y - 9], [x + 6, y - 8], [x, y - 8]], '#9a6a3a'); P.p([[x + 1, y - 7], [x - 5, y - 7], [x - 7, y - 6], [x - 5, y - 5], [x + 1, y - 5]], '#8a5a30'); };
    const shrine = (P, x, y, col, glow) => { P.r(x - 4, y - 1.5, 8, 1.5, A.shade(col, -0.15)); P.r(x - 3, y - 7, 6, 5.5, col); P.p([[x - 4.5, y - 7], [x, y - 10.5], [x + 4.5, y - 7]], A.shade(col, -0.3)); P.r(x - 1, y - 5, 2, 3, '#2a1a10'); if (glow) fx.lights.push([x, y - 4, 8, glow, 2]); };
    const stones = (P, x, y, col) => { const s0 = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; s0.push([x + Math.cos(a) * 8, y + Math.sin(a) * 3.2, 3 + R2() * 2.5]); }
      s0.sort((a, b) => a[1] - b[1]).forEach(([sx, sy, hh], i) => P.r(sx - 1, sy - hh, 2.5, hh, i % 2 ? col : A.shade(col, -0.14))); };
    const banner = (P, x, y, col) => { P.r(x, y - 13, 1, 13, '#4a3020'); P.p([[x + 1, y - 13], [x + 8, y - 12], [x + 6, y - 10], [x + 8, y - 8], [x + 1, y - 8]], col); };
    const catapult = (P, x, y) => { P.r(x - 6, y - 3, 12, 2, '#6a4424'); P.l(x - 4, y - 3, x - 1, y - 8, 1.2, '#5a3a1a'); P.l(x + 4, y - 3, x + 1, y - 8, 1.2, '#5a3a1a'); P.l(x, y - 7, x - 7, y - 12, 1.3, '#7a5030'); P.e(x - 7.5, y - 12.5, 1.8, 1.2, '#5a3a1a');
      P.e(x - 4, y, 2, 2, '#4a2e18'); P.e(x + 6, y + 1, 2.4, 1.1, '#4a2e18'); P.r(x + 2, y + 1, 4, 1, '#7a5030'); };
    const well = (P, x, y) => { P.e(x, y, 4.5, 2.2, '#8a8478'); P.e(x, y - 0.4, 2.8, 1.2, '#2a3a48'); P.r(x - 4, y - 8, 1, 7, '#5a3a1a'); P.r(x + 3, y - 8, 1, 7, '#5a3a1a'); P.p([[x - 5, y - 8], [x, y - 11], [x + 5, y - 8]], '#8a3a22'); };
    const windmill = (P, x, y) => { P.p([[x - 3.5, y], [x - 2, y - 11], [x + 2, y - 11], [x + 3.5, y]], '#ece2c6'); P.p([[x - 3, y - 11], [x, y - 14], [x + 3, y - 11]], '#8a3a22'); P.r(x - 0.5, y - 3, 1.5, 3, '#5a3a1a');
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.45, cx = x, cy = y - 11; P.l(cx, cy, cx + Math.cos(a) * 8.5, cy + Math.sin(a) * 8.5, 0.9, '#6a4424'); P.l(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, cx + Math.cos(a) * 8 + Math.cos(a + 1.57) * 1.8, cy + Math.sin(a) * 8 + Math.sin(a + 1.57) * 1.8, 1.6, '#e8dcc0'); } };
    const fields = (P, x, y) => { const cols = ['#c8c070', '#a8b060', '#d8c880', '#9aac58', '#b8a860', '#c4b468'];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const px = x - 12 + i * 8, py = y - 5 + j * 5, c = cols[(i + j * 3) % 6]; P.p([[px, py], [px + 7.5, py - 0.6], [px + 8, py + 4.4], [px + 0.4, py + 4.6]], c);
        for (let k = 1; k < 4; k++) P.l(px + 1, py + k * 1.1, px + 7, py + k * 1.1 - 0.4, 0.45, A.shade(c, -0.2)); } };
    const graves = (P, x, y, col = '#9a948a') => { for (let i = 0; i < 5; i++) { const gx = x - 8 + i * 4 + (R2() - 0.5) * 1.6, gy = y + (i % 2) * 2.4;
      if (i % 2) { P.r(gx - 0.5, gy - 5.5, 1.5, 5.5, col); P.r(gx - 2, gy - 4.2, 4.5, 1.2, col); } else { P.r(gx - 1.5, gy - 4, 3, 4, col); P.e(gx, gy - 4, 1.5, 1.1, col); } } };
    const watchtower = (P, x, y) => { P.l(x - 3.5, y, x - 2, y - 12, 1, '#5a3a1a'); P.l(x + 3.5, y, x + 2, y - 12, 1, '#5a3a1a'); P.l(x - 3, y - 3, x + 2.5, y - 8, 0.7, '#6a4424'); P.l(x + 3, y - 3, x - 2.5, y - 8, 0.7, '#6a4424');
      P.r(x - 4, y - 15, 8, 3.5, '#7a5030'); P.p([[x - 5, y - 15], [x, y - 19], [x + 5, y - 15]], '#6a3a22'); };
    const ribs = (P, x, y, col = '#efe4c8') => { P.l(x - 6, y, x + 4, y - 0.5, 0.9, col); for (let i = 0; i < 4; i++) { const bx = x - 4.5 + i * 2.6; P.l(bx, y, bx - 1.4, y - 3.6 + Math.abs(i - 1.5) * 0.5, 0.8, col); P.l(bx, y, bx + 1.1, y - 3.4, 0.8, col); } skull(P, x + 7, y - 1); };
    const tusks = (P, x, y) => { P.e(x, y - 1, 4.5, 2.6, '#e4d8bc'); P.r(x - 1.5, y - 2, 1.2, 1, '#5a4a3a'); P.r(x + 1, y - 2, 1.2, 1, '#5a4a3a');
      for (const sg of [-1, 1]) { P.l(x + sg * 4, y, x + sg * 9, y - 5, 1.7, '#efe4c8'); P.l(x + sg * 9, y - 5, x + sg * 7, y - 10, 1.4, '#efe4c8'); } };
    const furTent = (P, x, y, col) => { P.p([[x - 5.5, y], [x, y - 8.5], [x + 5.5, y]], col); P.p([[x, y - 8.5], [x + 5.5, y], [x + 1, y]], A.shade(col, -0.22)); P.p([[x - 1.4, y], [x, y - 4], [x + 1.4, y]], '#2a1a10');
      P.l(x - 1, y - 8, x - 2.5, y - 11, 0.8, '#5a3a1a'); P.l(x + 1, y - 8, x + 2.5, y - 11, 0.8, '#5a3a1a'); };
    const sled = (P, x, y) => { P.p([[x - 6, y - 3.5], [x + 4, y - 4.5], [x + 5, y - 1.5], [x - 5, y - 0.5]], '#8a6a48'); P.l(x - 7, y + 0.8, x + 6, y, 0.8, '#5a4a3a'); P.l(x + 6, y, x + 8, y - 2.4, 0.8, '#5a4a3a'); P.r(x - 3, y - 6, 4, 2, '#b8a888'); };
    const runeStone = (P, x, y, col, glow, mark = '#3a6a8a') => { P.p([[x - 2.6, y], [x - 2.2, y - 8.5], [x, y - 10], [x + 2.2, y - 8.5], [x + 2.6, y]], col); P.l(x - 1, y - 7, x + 1, y - 5, 0.6, mark); P.l(x, y - 8, x, y - 2.5, 0.6, mark); if (glow) fx.lights.push([x, y - 5, 8, glow, 2]); };
    const spire = (P, x, y, s, col = '#2a2030', hi = '#6a5a80') => { P.p([[x - s * 0.5, y], [x - s * 0.15, y - s * 2.6], [x + s * 0.1, y - s * 3.1], [x + s * 0.5, y]], col); P.p([[x - s * 0.15, y - s * 2.6], [x + s * 0.1, y - s * 3.1], [x - s * 0.05, y - s * 0.4]], hi); };
    const basalt = (P, x, y, col) => { for (let i = 0; i < 5; i++) { const bx = x - 6 + i * 3, hh = 3 + ((i * 7) % 4) + R2() * 2.5; P.r(bx - 1.4, y - hh, 3, hh, i % 2 ? col : A.shade(col, -0.16)); P.r(bx - 1.4, y - hh, 3, 1, A.shade(col, 0.28)); } };
    const pool = (P, x, y, r, col = '#e0601a', hot = '#ffa040', glow = '255,110,30') => { P.e(x, y, r, r * 0.42, col); P.e(x - r * 0.2, y - r * 0.08, r * 0.55, r * 0.2, hot); fx.lights.push([x, y, r * 1.5, glow, 3]); }; // (a tight glow: it must never read as a node's 'you can go here' halo)
    const vent = (P, x, y) => { P.l(x - 4, y, x + 3, y - 1, 1.3, '#2a1a14'); P.l(x - 1.4, y - 0.2, x + 1.4, y - 0.7, 0.8, '#ff7a2a'); fx.smoke.push([x, y - 1]); fx.lights.push([x, y - 0.5, 5, '255,120,40', 3]); };
    const glowShrooms = (P, x, y, col, rgb) => { for (let i = 0; i < 4; i++) shroom(P, x - 4.5 + i * 3 + (R2() - 0.5), y + (i % 2), 2 + R2() * 2.2, col); fx.lights.push([x, y - 2.5, 10, rgb, 2]); };
    const glowCrystals = (P, x, y, col, rgb) => { crystal(P, x - 3.5, y, 3, col); crystal(P, x + 2, y + 1, 4.2, col); crystal(P, x + 5.5, y, 2.4, col); fx.lights.push([x + 1, y - 3, 11, rgb, 2]); };
    const mine = (P, x, y) => { P.e(x, y - 4, 7.5, 6.5, '#5a544a'); P.e(x, y - 3, 4.5, 4.5, '#141210'); P.r(x - 5, y - 8.5, 1.5, 8.5, '#7a5030'); P.r(x + 3.5, y - 8.5, 1.5, 8.5, '#7a5030'); P.r(x - 5.5, y - 9.5, 11, 1.6, '#7a5030'); fx.lights.push([x, y - 3, 6, '255,190,90', 1]); };
    const rails = (P, x1, y1, x2, y2) => { const d0 = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.floor(d0 / 3)); for (let i = 0; i <= n; i++) { const u = i / n, px = x1 + (x2 - x1) * u, py = y1 + (y2 - y1) * u; P.l(px, py - 1.6, px, py + 1.6, 0.8, '#6a4424'); }
      P.l(x1, y1 - 1.2, x2, y2 - 1.2, 0.6, '#8a8478'); P.l(x1, y1 + 1.2, x2, y2 + 1.2, 0.6, '#8a8478'); };
    const minecart = (P, x, y, ore) => { P.p([[x - 4.5, y - 5], [x + 4.5, y - 5], [x + 3.4, y], [x - 3.4, y]], '#6a6458'); P.e(x, y - 5.4, 3.6, 1.4, ore); P.e(x - 2, y + 0.6, 1.3, 1.3, '#2a2620'); P.e(x + 2, y + 0.6, 1.3, 1.3, '#2a2620'); };
    const icefall = (P, x, y) => { for (let i = 0; i < 4; i++) P.r(x - 4 + i * 2.2, y - 12 + (i % 2) * 2, 1.8, 12 - (i % 2) * 2, i % 2 ? '#cfeaf8' : '#a8d8f0'); P.e(x, y, 6.5, 2, '#cfeaf8'); fx.lights.push([x, y - 6, 9, '200,240,255', 2]); };
    const statue = (P, x, y, col) => { P.r(x - 3.5, y - 2.5, 7, 2.5, A.shade(col, -0.15)); P.r(x - 1.5, y - 10, 3, 7.5, col); P.e(x, y - 11.5, 1.7, 1.7, col); P.l(x + 1.5, y - 9, x + 4, y - 12.5, 1, col); P.l(x - 1.5, y - 8.5, x - 3.5, y - 6, 1, col); };
    const chains = (P, x1, y1, x2, y2, post = '#3a2a2a', link = '#8a8490') => { P.r(x1 - 1, y1 - 10, 2.5, 10, post); P.r(x2 - 1, y2 - 10, 2.5, 10, post); const n = 8;
      for (let i = 0; i <= n; i++) { const u = i / n, px = x1 + (x2 - x1) * u, py = y1 - 8 + (y2 - y1) * u + Math.sin(u * Math.PI) * 3.5; P.e(px, py, 0.9, 0.7, link); } };
    const stakes = (P, x, y) => { for (let i = 0; i < 3; i++) { const sx = x - 4.5 + i * 4.5; P.l(sx, y, sx + (i - 1) * 0.7, y - 10, 1, '#4a3020'); if (i !== 1) skull(P, sx + (i - 1) * 0.7, y - 10); } };
    const brazier = (P, x, y, glow = '255,140,40') => { P.l(x - 2.2, y, x, y - 4.5, 0.8, '#2a2020'); P.l(x + 2.2, y, x, y - 4.5, 0.8, '#2a2020'); P.e(x, y - 5.2, 2.7, 1.2, '#3a2a2a'); P.r(x - 1, y - 7.4, 2, 2, '#ff8a2a'); fx.lights.push([x, y - 6.5, 10, glow, 1]); };
    const reeds = (P, x, y, col = '#4a6a3a') => { for (let i = 0; i < 6; i++) { const rx = x - 4 + i * 1.6; P.l(rx, y, rx + (i - 2.5) * 0.4, y - 4 - (i % 2) * 2, 0.6, col); if (i % 3 === 1) P.r(rx + (i - 2.5) * 0.4 - 0.5, y - 6 - (i % 2) * 2, 1.2, 2, '#6a4a2a'); } };
    const mossTree = (P, x, y, col) => { deadTree(P, x, y, 3.4, col); for (let i = 0; i < 4; i++) P.l(x - 2 + i * 1.4, y - 4.5 - (i % 2) * 1.2, x - 2 + i * 1.4, y - 2 - (i % 2), 0.5, '#6a7a5a'); };
    const wreck = (P, x, y, col) => { P.p([[x - 7, y - 2], [x + 6, y - 4], [x + 8, y], [x - 6, y + 1]], col); P.l(x - 1, y - 3, x + 2, y - 11, 0.9, '#3a2a20'); P.p([[x + 2, y - 11], [x + 6, y - 8], [x + 2.4, y - 6.5]], '#8a8070'); };
    const sortedLayer = (items, alpha = 1, outline = INK) => { if (items.length) layer((P) => items.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f(P)), alpha, outline, geo ? 0.88 : 0.5); }; // (clear of nodes and paths, so crisp)
    // place n things of size r, each drawn by f(P, x, y) at its spot (sorted later by y so nearer ones overlap farther ones)
    const put = (items, n, r, where, f) => { for (let i = 0; i < n; i++) { const sp = spot(r, where); if (sp) items.push([sp[1], (P) => f(P, sp[0], sp[1])]); } };

    // ---------- per-biome terrain ----------
    const BI = ['forest', 'tundra', 'volcano', 'caves', 'grotto', 'magma', 'hell', 'styx', 'throne'][bi];

    // ---------- relief + the far horizon (before the land itself) ----------
    { const LIT = world === 2 ? '255,214,170' : '255,250,228', SH = world === 2 ? '50,10,4' : '70,44,18';
      soft((gg) => { for (let k = 0; k < 9; k++) { const x = 20 + R2() * (w - 40), y = 14 + R2() * (h - 28), r = 22 + R2() * 30; blob(gg, x - r * 0.25, y - r * 0.2, r, r * 0.55, LIT, 0.22); blob(gg, x + r * 0.3, y + r * 0.22, r * 0.9, r * 0.5, SH, 0.14); } }, 1);
      // a faded line of distant country along the top edge (atmospheric: pale, low contrast, behind everything)
      const far = { forest: ['#9cb07c', 'tree'], tundra: ['#b8c4cc', 'peak'], volcano: ['#9a8478', 'cone'], magma: ['#7a5a50', 'cone'], hell: ['#9a5a48', 'spire'], styx: ['#8a7a94', 'hill'], throne: ['#7a4a40', 'citadel'] }[BI];
      if (far) layer((P) => { const [col, kind] = far, y0 = 7 + h * 0.03;
        if (kind === 'tree') { for (let x = 6; x < w - 6; x += 5 + R2() * 6) tree(P, x, y0 + 4 + R2() * 4, 2.6 + R2() * 1.4, A.shade(col, (R2() - 0.5) * 0.12)); for (let x = 10; x < w; x += 40 + R2() * 50) hill(P, x, y0 + 2, 10 + R2() * 8, A.shade(col, 0.1)); }
        else if (kind === 'peak') { for (let x = 4; x < w; x += 12 + R2() * 14) mountain(P, x, y0 + 8, 18 + R2() * 14, 10 + R2() * 9, col, '#f4f6f8'); }
        else if (kind === 'cone') { for (let x = 4; x < w; x += 12 + R2() * 16) mountain(P, x, y0 + 8, 16 + R2() * 14, 8 + R2() * 9, col, null);
          const cx = w * (0.25 + R2() * 0.3); mountain(P, cx, y0 + 9, 38, 20, A.shade(col, -0.08), null); P.p([[cx - 4, y0 - 10], [cx + 4, y0 - 10], [cx + 2, y0 - 6], [cx - 2, y0 - 6]], '#e07030'); fx.smoke.push([cx, y0 + 6, 1]); }
        else if (kind === 'spire') { for (let x = 6; x < w; x += 6 + R2() * 9) spike(P, x, y0 + 8, 2.4 + R2() * 3, col, false); }
        else if (kind === 'hill') { const base = Math.round(y0 + 8); P.r(4, base, w - 8, 3, col); // a low far marsh: one ground line with uneven humps on it (not a string of ovals)
          for (let x = 6; x < w - 8; x += 7 + R2() * 12) P.e(x, base + 1, 5 + R2() * 7, 1.6 + R2() * 2.4, col);
          for (let x = 10; x < w - 8; x += 18 + R2() * 26) deadTree(P, x, base, 2.2 + R2() * 0.8, A.shade(col, -0.25));
          for (let x = 8; x < w - 8; x += 9 + R2() * 14) for (let k = 0; k < 3; k++) P.l(x + k, base + 1, x + k + (k - 1) * 0.8, base - 2 - R2() * 3, 0.6, A.shade(col, -0.18)); } // reeds
        else if (kind === 'citadel') { for (let x = 4; x < w; x += 10 + R2() * 14) mountain(P, x, y0 + 8, 16 + R2() * 12, 7 + R2() * 7, col, null);
          const cx = w * 0.32 + R2() * w * 0.1, cy = y0 + 8; P.r(cx - 22, cy - 12, 44, 12, A.shade(col, -0.3));
          for (let k = 0; k < 7; k++) { const tx = cx - 21 + k * 7, th = 16 + (k % 3) * 6 + (k === 3 ? 10 : 0); P.r(tx, cy - th, 4, th, A.shade(col, -0.3)); P.p([[tx - 1, cy - th], [tx + 2, cy - th - 5], [tx + 5, cy - th]], A.shade(col, -0.4)); if (k % 2) fx.lights.push([tx + 2, cy - th + 4, 5, '255,120,40', 1]); } }
      }, 0.4, A.shade(far[0], -0.35));
    }
    if (BI === 'forest') {
      wash('#8aa84a', 7, 16, 38, 0.11); wash('#c8b060', 3, 14, 28, 0.09);
      const rv = wiggle(w * (0.22 + R() * 0.15), -4, w * (0.3 + R() * 0.2), h + 4, 14, 6), trib = wiggle(rv[7][0], rv[7][1], w * 0.62, -4, 8, 5);
      layer((P) => { river(P, rv, 4, '#86b4c4'); river(P, trib, 2.5, '#86b4c4'); P.e(w * 0.68, h * 0.84, 20, 7, '#86b4c4');
        for (let k = 0; k < 16; k++) { const [x, y] = edgeSpot(); hill(P, x, y, 8 + R() * 8, '#cbbd7c'); } }, 0.95);
      animLine(rv, 'water', 40); animLine(trib, 'water', 14); waters.push({ pts: rv, wd: 4 }, { pts: trib, wd: 2.5 }, { e: [w * 0.68, h * 0.84, 20, 7] });
      layer((P) => {
        for (let k = 0; k < 42; k++) { const [cx, cy] = k < 22 ? edgeSpot() : anywhere(); const big = k < 22;
          cluster(big ? 12 + (R() * 12 | 0) : 4 + (R() * 4 | 0), cx, cy, big ? 16 : 9, big ? 6 : 3, (x, y) => tree(P, x, y, big ? 4.5 + R() * 2 : 3.5 + R() * 1.5, ['#5f8e34', '#6f9e3c', '#4f7e2e'][(R() * 3) | 0])); }
        for (const [vx, vy] of [[w * 0.1 + R() * 30, h * 0.92], [w * 0.55 + R() * 60, h * 0.1]]) { occ.push([vx + 24, vy - 3, 30]); for (let k = 0; k < 6; k++) house(P, vx + k * 7 + (R() - 0.5) * 3, vy + (k % 2) * 4, k % 2 ? '#a0482a' : '#8a3a22'); church(P, vx + 46, vy + 2); }
        for (let k = 0; k < 4; k++) { const [x, y] = edgeSpot(); for (let j = 0; j < 4; j++) P.r(x + j * 5, y, 4, 3, j % 2 ? '#d8c070' : '#b8b060'); }
      });
      layer((P) => { const bx = w - 44, by = h * 0.62; P.e(bx, by, 22, 14, '#a09460'); P.e(bx - 2, by + 4, 7, 6, '#2a1e12'); cluster(8, bx, by - 8, 18, 4, (x, y) => tree(P, x, y, 4, '#3f6a28')); }, 0.75);
      stipple(420, 'grass', 'rgba(74,70,20,0.22)');
      hatchMarks(60, 'rgba(74,46,20,0.35)');
    } else if (BI === 'tundra') {
      wash('#c8dce8', 7, 16, 33, 0.10); wash('#ffffff', 4, 12, 23, 0.11);
      layer((P) => { P.e(w * 0.7, h * 0.86, 30, 9, '#b8d8ea'); P.e(w * 0.2, h * 0.1, 24, 7, '#b8d8ea'); P.e(w * 0.45, h * 0.5, 16, 6, '#c8e2f0'); }, 0.95);
      waters.push({ e: [w * 0.7, h * 0.86, 30, 9] }, { e: [w * 0.2, h * 0.1, 24, 7] }, { e: [w * 0.45, h * 0.5, 16, 6] });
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
      flows.forEach((pts) => waters.push({ pts, wd: BI === 'magma' ? 4 : 3 })); if (BI === 'magma') waters.push({ e: [w * 0.5, h * 0.9, 26, 7] });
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
      layer((P) => { river(P, rv, 4, water); const px = w * (0.3 + R() * 0.4); P.e(px, h * 0.88, 22, 7, water); waters.push({ pts: rv, wd: 4 }, { e: [px, h * 0.88, 22, 7] }); }, 0.95);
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
      waters.push({ pts: rv, wd: BI === 'styx' ? 7 : 4 }, { e: [w * 0.2, h * 0.9, 18, 6] }); if (BI !== 'styx') waters.push({ pts: rv2, wd: 3 });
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


    // ---------- riverbanks, ground texture, landmarks and props ----------
    qSoft = [];
    soft((gg) => { // banks: a lit lip on the far side of each river and a shadowed one on the near side
      for (const W0 of waters) { if (!W0.pts) continue; const o = W0.wd / 2 + 1.2;
        for (const [dy, col] of [[-o, 'rgba(255,250,232,0.55)'], [o, 'rgba(60,36,14,0.34)']]) { gg.strokeStyle = col; gg.lineWidth = 1; gg.beginPath(); W0.pts.forEach(([x, y], i) => (i ? gg.lineTo(x, y + dy) : gg.moveTo(x, y + dy))); gg.stroke(); } } }, 1);
    const items = [], LAND = BI;
    const bush = (P, x, y, col) => { P.e(x, y - 1.6, 2.6, 1.9, col); P.e(x - 2, y - 0.8, 1.8, 1.4, A.shade(col, -0.12)); P.e(x + 2, y - 0.9, 1.7, 1.3, A.shade(col, 0.1)); };
    const rocks = (P, x, y, col) => { P.e(x, y - 1, 2.6, 1.7, col); P.e(x + 2.4, y - 0.4, 1.6, 1.1, A.shade(col, -0.14)); P.r(x - 1, y - 2.2, 1, 1, A.shade(col, 0.3)); };
    if (LAND === 'forest') {
      soft((gg) => { for (let k = 0; k < 240; k++) { const x = 10 + R2() * (w - 20), y = 8 + R2() * (h - 16); gg.fillStyle = ['#c84a3a', '#e8d060', '#f4f0e0', '#9a6ad0'][k % 4]; gg.fillRect(x | 0, y | 0, 1, 1); } // wild flowers
        for (let k = 0; k < 7; k++) blob(gg, 20 + R2() * (w - 40), 14 + R2() * (h - 28), 18 + R2() * 20, 9 + R2() * 6, k % 2 ? '120,150,60' : '150,120,60', 0.14); }, 1); // meadow and dirt patches
      put(items, 2, 14, 'edge', fields); put(items, 2, 9, 'edge', windmill); put(items, 2, 7, 'any', well); put(items, 2, 12, 'any', (P, x, y) => ruin(P, x, y, '#b8b0a0'));
      put(items, 1, 9, 'any', (P, x, y) => stones(P, x, y, '#a8a090')); put(items, 2, 9, 'any', cart); put(items, 3, 6, 'any', campfire); put(items, 3, 6, 'any', signpost);
      put(items, 2, 7, 'any', (P, x, y) => shrine(P, x, y, '#c8c0b0', '255,230,150')); put(items, 2, 9, 'any', graves); put(items, 2, 6, 'edge', watchtower); put(items, 3, 6, 'any', (P, x, y) => banner(P, x, y, ['#3d6bff', '#c0402a', '#e8b040'][(R2() * 3) | 0]));
      put(items, 1, 9, 'any', catapult); putBank(items, 6, 4, (P, x, y) => reeds(P, x, y, '#5a7a3a')); put(items, 14, 4, 'any', (P, x, y) => bush(P, x, y, ['#5f8e34', '#6f9e3c', '#4f7e2e'][(R2() * 3) | 0]));
      put(items, 8, 4, 'any', (P, x, y) => rocks(P, x, y, '#a8a090'));
      fx.parts = 'leaves'; fx.clouds = 1; fx.fliers = 'birds';
    } else if (LAND === 'tundra') {
      soft((gg) => { gg.strokeStyle = 'rgba(70,110,140,0.55)'; gg.lineWidth = 0.7; for (const W0 of waters) { if (!W0.e) continue; const [ex, ey, rx, ry] = W0.e; // cracks across the frozen lakes
          for (let k = 0; k < 7; k++) { let x = ex + (R2() - 0.5) * rx * 0.8, y = ey + (R2() - 0.5) * ry * 0.6; gg.beginPath(); gg.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (R2() - 0.5) * rx * 0.35; y += (R2() - 0.5) * ry * 0.4; gg.lineTo(x, y); } gg.stroke(); } }
        for (let k = 0; k < 140; k++) { const x = 10 + R2() * (w - 20), y = 8 + R2() * (h - 16); gg.fillStyle = 'rgba(255,255,255,0.85)'; gg.fillRect(x | 0, y | 0, 3, 1); gg.fillStyle = 'rgba(120,150,180,0.4)'; gg.fillRect((x | 0) + 1, (y | 0) + 1, 3, 1); } // drifts
        for (let k = 0; k < 6; k++) blob(gg, 20 + R2() * (w - 40), 14 + R2() * (h - 28), 22 + R2() * 20, 9 + R2() * 6, '255,255,255', 0.3); }, 1);
      put(items, 3, 8, 'any', (P, x, y) => furTent(P, x, y, ['#a88a68', '#8a6a4a', '#b89a78'][(R2() * 3) | 0])); put(items, 2, 9, 'any', tusks); put(items, 2, 6, 'edge', watchtower); put(items, 1, 9, 'any', (P, x, y) => stones(P, x, y, '#9aa4ac'));
      put(items, 3, 5, 'any', (P, x, y) => runeStone(P, x, y, '#8a949c', '150,220,255')); put(items, 2, 8, 'any', sled); put(items, 3, 6, 'any', campfire); put(items, 2, 6, 'any', signpost); put(items, 2, 6, 'any', (P, x, y) => banner(P, x, y, '#5a7aa8'));
      put(items, 1, 12, 'any', (P, x, y) => ruin(P, x, y, '#a8b0b8')); put(items, 10, 4, 'any', (P, x, y) => pine(P, x, y, 2.6 + R2(), '#4a6a58', true)); put(items, 8, 4, 'any', (P, x, y) => rocks(P, x, y, '#a4b0ba'));
      fx.parts = 'snow'; fx.clouds = 1; fx.fliers = 'ravens';
    } else if (LAND === 'volcano' || LAND === 'magma') {
      const rk = LAND === 'volcano' ? '#6a5048' : '#4a3430';
      soft((gg) => { for (let k = 0; k < 300; k++) { const x = 10 + R2() * (w - 20), y = 8 + R2() * (h - 16); gg.fillStyle = k % 3 ? 'rgba(60,40,30,0.5)' : 'rgba(200,90,40,0.45)'; gg.fillRect(x | 0, y | 0, 1, 1); }
        for (let k = 0; k < 7; k++) blob(gg, 20 + R2() * (w - 40), 14 + R2() * (h - 28), 20 + R2() * 20, 9 + R2() * 6, '40,24,18', 0.16); // scorched ground
        for (const W0 of waters) if (W0.pts) for (let i = 0; i < W0.pts.length - 1; i++) { const [x1, y1] = W0.pts[i]; blob(gg, x1, y1, 10, 6, '255,110,40', 0.2); } }, 1); // a glow round the lava
      put(items, 6, 6, 'any', (P, x, y) => spire(P, x, y, 2.6 + R2() * 1.6)); put(items, 3, 8, 'any', (P, x, y) => basalt(P, x, y, rk)); put(items, LAND === 'magma' ? 4 : 3, 8, 'any', (P, x, y) => pool(P, x, y, 5 + R2() * 3));
      put(items, 4, 5, 'any', vent); put(items, 2, 12, 'any', (P, x, y) => ruin(P, x, y, '#6a5a54')); put(items, 2, 9, 'any', catapult); put(items, 3, 9, 'any', (P, x, y) => ribs(P, x, y, '#d8ccb0'));
      put(items, 2, 6, 'any', (P, x, y) => banner(P, x, y, '#8a1a10')); put(items, 2, 6, 'any', brazier); put(items, 10, 4, 'any', (P, x, y) => rocks(P, x, y, rk)); put(items, 6, 4, 'any', (P, x, y) => deadTree(P, x, y, 2.6, '#3a2a22'));
      fx.parts = LAND === 'volcano' ? 'ash' : 'embers'; fx.clouds = LAND === 'volcano' ? 2 : 0; fx.fliers = LAND === 'volcano' ? 'ravens' : 'bats';
    } else if (LAND === 'caves' || LAND === 'grotto') {
      const cave = LAND === 'caves', rk = cave ? '#8a8478' : '#a4c4d4';
      soft((gg) => { for (let k = 0; k < 220; k++) { const x = 10 + R2() * (w - 20), y = 8 + R2() * (h - 16); gg.fillStyle = cave ? 'rgba(60,54,46,0.45)' : 'rgba(255,255,255,0.75)'; gg.fillRect(x | 0, y | 0, cave ? 2 : 1, 1); }
        for (let k = 0; k < 7; k++) blob(gg, 20 + R2() * (w - 40), 14 + R2() * (h - 28), 20 + R2() * 20, 9 + R2() * 6, cave ? '40,36,30' : '200,235,250', cave ? 0.14 : 0.3);
        if (!cave) { gg.strokeStyle = 'rgba(80,130,160,0.5)'; gg.lineWidth = 0.6; for (let k = 0; k < 20; k++) { let x = 20 + R2() * (w - 40), y = 16 + R2() * (h - 32); gg.beginPath(); gg.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (R2() - 0.5) * 12; y += (R2() - 0.5) * 6; gg.lineTo(x, y); } gg.stroke(); } } }, 1);
      if (cave) { put(items, 5, 8, 'any', (P, x, y) => glowShrooms(P, x, y, '#5ab8d8', '110,200,255')); put(items, 4, 8, 'any', (P, x, y) => glowCrystals(P, x, y, '#a890e8', '170,140,255'));
        for (let mi = 0; mi < 2; mi++) { const m0 = spot(9, 'edge'); if (!m0) continue; const [mx, my] = m0, dir = mx < w / 2 ? 1 : -1, ex = mx + dir * 40, ey = my + (R2() - 0.5) * 10;
          let ok = true; for (let u = 0.25; u <= 1; u += 0.25) if (!free(mx + (ex - mx) * u, my + 4 + (ey - my) * u, 2)) ok = false;
          items.push([my, (P) => mine(P, mx, my)]); if (ok) { items.push([my + 3, (P) => rails(P, mx + dir * 6, my + 3, ex, ey + 3)]); items.push([ey + 3, (P) => minecart(P, mx + (ex - mx) * 0.6, my + 3 + (ey - my) * 0.6, '#9a86d8')]); } }
        put(items, 3, 6, 'any', campfire); put(items, 3, 9, 'any', (P, x, y) => ribs(P, x, y)); put(items, 2, 6, 'any', signpost); put(items, 1, 12, 'any', (P, x, y) => ruin(P, x, y, '#9a9488'));
        put(items, 8, 4, 'any', (P, x, y) => spike(P, x, y, 2.5 + R2() * 2.5, rk, false)); put(items, 8, 4, 'any', (P, x, y) => rocks(P, x, y, rk)); putBank(items, 4, 4, (P, x, y) => glowShrooms(P, x, y, '#6ad8b8', '110,255,200'));
        fx.parts = 'spores'; fx.fliers = 'bats'; }
      else { put(items, 5, 8, 'any', (P, x, y) => glowCrystals(P, x, y, '#c4ecff', '190,240,255')); put(items, 2, 8, 'edge', icefall); put(items, 2, 7, 'any', (P, x, y) => statue(P, x, y, '#b8d0dc'));
        put(items, 3, 5, 'any', (P, x, y) => runeStone(P, x, y, '#a8c0cc', '150,220,255')); put(items, 2, 8, 'any', sled); put(items, 2, 6, 'any', (P, x, y) => campfire(P, x, y, '255,170,80')); put(items, 2, 8, 'any', (P, x, y) => furTent(P, x, y, '#8a9aa8'));
        put(items, 8, 4, 'any', (P, x, y) => spike(P, x, y, 2.5 + R2() * 2.5, '#c8e6f4', false)); put(items, 6, 4, 'any', (P, x, y) => rocks(P, x, y, rk));
        fx.parts = 'snow'; fx.fliers = 'bats'; }
    } else { // hell, styx, throne
      const styx = LAND === 'styx', thr = LAND === 'throne', rk = styx ? '#5a4560' : thr ? '#4e1c16' : '#7a3a28';
      soft((gg) => { if (styx) { for (let k = 0; k < 11; k++) blob(gg, 20 + R2() * (w - 40), 14 + R2() * (h - 28), 22 + R2() * 26, 8 + R2() * 6, '240,236,250', 0.2); } // swamp mist (faint: it read as smudges)
        else { for (const W0 of waters) if (W0.pts) for (let i = 0; i < W0.pts.length - 1; i++) { const [x1, y1] = W0.pts[i]; blob(gg, x1, y1, 11, 6, '255,90,30', 0.22); }
          for (let k = 0; k < 7; k++) blob(gg, 20 + R2() * (w - 40), 14 + R2() * (h - 28), 20 + R2() * 20, 9 + R2() * 6, '50,10,4', 0.14); }
        for (let k = 0; k < 200; k++) { const x = 10 + R2() * (w - 20), y = 8 + R2() * (h - 16); gg.fillStyle = styx ? 'rgba(40,60,40,0.45)' : 'rgba(40,10,4,0.5)'; gg.fillRect(x | 0, y | 0, 1, 1); } }, 1);
      if (styx) { put(items, 7, 7, 'any', (P, x, y) => mossTree(P, x, y, '#2a1c30')); put(items, 3, 9, 'any', (P, x, y) => graves(P, x, y, '#8a8494')); putBank(items, 8, 4, (P, x, y) => reeds(P, x, y, '#3a5a3a'));
        put(items, 2, 12, 'any', (P, x, y) => ruin(P, x, y, '#7a7088')); put(items, 2, 9, 'any', (P, x, y) => wreck(P, x, y, '#3a2a28')); put(items, 3, 6, 'any', (P, x, y) => campfire(P, x, y, '120,255,170'));
        put(items, 2, 6, 'any', (P, x, y) => runeStone(P, x, y, '#6a6078', '140,255,190', '#3a8a5a')); put(items, 2, 7, 'any', (P, x, y) => statue(P, x, y, '#8a8094')); put(items, 8, 4, 'any', (P, x, y) => rocks(P, x, y, rk));
        fx.parts = 'mist'; fx.fliers = 'bats'; }
      else { put(items, 4, 9, 'any', (P, x, y) => ribs(P, x, y, '#e8dcc0')); put(items, 3, 8, 'any', stakes); put(items, 3, 12, 'any', (P, x, y) => { const d0 = 9 + R2() * 5; chains(P, x - d0, y, x + d0, y + (R2() - 0.5) * 3); });
        put(items, 3, 7, 'any', (P, x, y) => pool(P, x, y, 4.5 + R2() * 2.5, thr ? '#d8401a' : '#e8a020', thr ? '#ff9a40' : '#fff060', thr ? '255,90,30' : '255,200,60'));
        put(items, 5, 6, 'any', (P, x, y) => spire(P, x, y, 2.4 + R2() * 1.6, '#1e1418', '#6a3a40')); put(items, thr ? 5 : 3, 6, 'any', (P, x, y) => brazier(P, x, y)); put(items, 3, 6, 'any', (P, x, y) => banner(P, x, y, thr ? '#2a0a0a' : '#8a1a10'));
        put(items, 2, 12, 'any', (P, x, y) => ruin(P, x, y, thr ? '#5a2a24' : '#8a5a48')); put(items, 8, 4, 'any', (P, x, y) => rocks(P, x, y, rk)); put(items, 4, 4, 'any', (P, x, y) => skull(P, x, y - 1));
        fx.parts = thr ? 'ash' : 'embers'; fx.clouds = thr ? 0 : 2; fx.fliers = 'bats'; }
    }
    { const q = qSoft; qSoft = null; soft((gg) => q.forEach((f) => f(gg))); }
    sortedLayer(items, 1);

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
    // fixed seeds for the drifting weather (positions 0..1, speeds)
    fx.p = Array.from({ length: 44 }, () => [R2(), R2(), 0.6 + R2() * 0.8, R2() * 6.28]); fx.fy = 0.18 + R2() * 0.5;
    return { cv, anim, fx };
  }

  // soft glow sprites (one per colour) and a soft cloud-shadow sprite, made once
  // (made at the size they are drawn, so each frame blits them 1:1, with no scaling)
  const glows = new Map(), glowOf = (rgb, R = 16) => { R = Math.max(2, Math.round(R)); const k = rgb + ':' + R; let s = glows.get(k); if (!s) { const [cv, g] = G.Art.canvas(R * 2, R * 2), gr = g.createRadialGradient(R, R, 0, R, R, R);
    gr.addColorStop(0, `rgba(${rgb},0.9)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2); s = cv; glows.set(k, s); } return s; };
  const clouds = new Map(), cloud = (sc, a) => { const k = sc + ':' + a; let s = clouds.get(k); if (!s) { const W = Math.round(150 * sc), H = Math.round(64 * sc), [cv, g] = G.Art.canvas(W, H); g.scale(sc, sc);
      for (const [x, y, r] of [[50, 34, 30], [80, 28, 34], [108, 36, 26], [70, 42, 28]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(40,24,10,${0.5 * a})`); gr.addColorStop(1, 'rgba(40,24,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 150, 64); }
      s = cv; clouds.set(k, s); } return s; };

  // geo (optional, from the map scene): { key, seed, nodes: [[x, y, r]], edges: [[x1, y1, x2, y2]] } in map pixels, so the
  // landmarks keep off the nodes and paths of this stage's map (it is part of the cache key)
  G.drawWorldMap = (c, x, y, w, h, biomeIdx, t = 0, geo) => {
    w = Math.round(w); h = Math.round(h);
    const key = biomeIdx + ':' + w + ':' + h + (geo ? ':' + geo.key : '');
    let m = cache.get(key); if (!m) { if (cache.size > 6) cache.clear(); m = build(Math.max(0, Math.min(8, biomeIdx | 0)), w, h, geo); cache.set(key, m); }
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
    // the living map: drifting cloud shadows, flickering fires and glows, smoke, the land's weather and a flock now and then
    const F = m.fx; if (!F) return;
    const X0 = Math.round(x), Y0 = Math.round(y);
    if (F.clouds) { const L = 7, T = 7, Rr = w - 7, B = h - 7; // (only the part over the sheet is drawn: no clip, no scaling)
      for (let i = 0; i < 3; i++) { const cs = cloud(1 + i * 0.18, F.clouds === 2 ? 0.16 : 0.11), cw = cs.width, ch = cs.height, cx = Math.round(((t * (5 + i * 1.7) + i * (w + cw) / 3) % (w + cw)) - cw), cy = Math.round(h * (0.12 + i * 0.3) + Math.sin(t * 0.05 + i) * 6 - ch / 2);
        const x0 = Math.max(L, cx), y0 = Math.max(T, cy), x1 = Math.min(Rr, cx + cw), y1 = Math.min(B, cy + ch); if (x1 - x0 < 1 || y1 - y0 < 1) continue;
        c.drawImage(cs, x0 - cx, y0 - cy, x1 - x0, y1 - y0, X0 + x0, Y0 + y0, x1 - x0, y1 - y0); } }
    for (const [lx, ly, r, rgb, kind] of F.lights) {
      const k = kind === 1 ? 0.6 + 0.22 * Math.sin(t * 11 + lx) + 0.18 * Math.sin(t * 17.3 + ly) : kind === 3 ? 0.6 + 0.3 * Math.sin(t * 1.6 + lx * 0.1) : 0.55 + 0.3 * Math.sin(t * 2.2 + lx * 0.3);
      const gs = glowOf(rgb, r); c.globalAlpha = Math.max(0, Math.min(1, k)) * 0.8; c.drawImage(gs, Math.round(X0 + lx - gs.width / 2), Math.round(Y0 + ly - gs.height / 2)); }
    c.globalAlpha = 1;
    if (F.smoke.length) { c.fillStyle = 'rgb(80,72,66)';
      for (const [sx, sy, big] of F.smoke) for (let i = 0; i < 4; i++) { const p = (t * 0.22 + i / 4 + sx * 0.013) % 1, s = (big ? 2.5 : 1.2) + p * (big ? 6 : 3);
        const qx = sx + Math.sin(p * 5 + sx) * 2 + p * 4 - s / 2, qy = sy - p * (big ? 18 : 12) - s / 2; if (qx < 8 || qy < 8 || qx + s > w - 8) continue; // (puffs stay on the sheet)
        c.globalAlpha = 0.42 * (1 - p); c.fillRect(Math.round(X0 + qx), Math.round(Y0 + qy), Math.round(s), Math.round(s)); }
      c.globalAlpha = 1; }
    // the land's weather: one fill colour per pass (colour changes are what cost), positions only inside the sheet
    const P0 = F.p, kind = F.parts, n = P0 ? P0.length : 0, inX = (q) => q > 7 && q < w - 8, inY = (q) => q > 7 && q < h - 8;
    if (kind === 'snow') { c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < n; i++) { const [px, py, sp, ph] = P0[i], qx = (px * w + Math.sin(t * 0.8 + ph) * 6 + t * 4 * sp) % w, qy = (py * h + t * 9 * sp) % h; if (inX(qx) && inY(qy)) c.fillRect(Math.round(X0 + qx), Math.round(Y0 + qy), sp > 1.1 ? 2 : 1, sp > 1.1 ? 2 : 1); } }
    else if (kind === 'ash') for (const [col, odd] of [['rgba(90,80,76,0.6)', 1], ['rgba(255,140,60,0.7)', 0]]) { c.fillStyle = col; for (let i = 0; i < n; i++) { if (!!(i % 3) !== !!odd) continue; const [px, py, sp, ph] = P0[i], qx = (px * w + Math.sin(t * 0.6 + ph) * 8 + t * 3 * sp) % w, qy = (py * h + t * 6 * sp) % h; if (inX(qx) && inY(qy)) c.fillRect(Math.round(X0 + qx), Math.round(Y0 + qy), 1, 1); } }
    else if (kind === 'embers') { for (const [col, par] of [['rgb(255,170,70)', 1], ['rgba(255,90,30,0.8)', 0]]) { c.fillStyle = col; for (let i = par; i < n; i += 2) { const [px, py, sp, ph] = P0[i], qx = (px * w + Math.sin(t * 1.3 + ph) * 7) % w, qy = h - ((py * h + t * 10 * sp) % h); if (!(inX(qx) && inY(qy))) continue; if (par) c.globalAlpha = 0.6 + 0.35 * Math.sin(t * 6 + ph); c.fillRect(Math.round(X0 + qx), Math.round(Y0 + qy), 1, 1); } c.globalAlpha = 1; } }
    else if (kind === 'leaves') for (let k = 0; k < 3; k++) { c.fillStyle = ['#c8642a', '#e8b040', '#6aa83a'][k]; for (let i = k * 2; i < n; i += 6) { const [px, py, sp, ph] = P0[i], qx = (px * w + t * 10 * sp) % w, qy = (py * h + t * 5 * sp + Math.sin(t * 2 + ph) * 4 + h) % h; if (inX(qx) && inY(qy)) c.fillRect(Math.round(X0 + qx), Math.round(Y0 + qy), 2, 1); } }
    else if (kind === 'spores') { c.fillStyle = 'rgb(150,225,255)'; for (let i = 0; i < n; i++) { const [px, py, sp, ph] = P0[i], qx = (px * w + Math.sin(t * 0.7 + ph) * 8 + w) % w, qy = h - ((py * h + t * 3 * sp) % h); if (!(inX(qx) && inY(qy))) continue; c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + ph); c.fillRect(Math.round(X0 + qx), Math.round(Y0 + qy), 1, 1); } c.globalAlpha = 1; }
    else if (kind === 'mist') { const ms = glowOf('236,232,246', 13); c.globalAlpha = 0.24; for (let i = 0; i < Math.min(10, n); i++) { const [px, py, sp] = P0[i], qx = ((px * (w + 80) + t * 4 * sp) % (w + 80)) - 40, qy = py * h; if (qx > 20 && qx < w - 20 && qy > 16 && qy < h - 16) { c.drawImage(ms, Math.round(X0 + qx - 13), Math.round(Y0 + qy - 13)); c.drawImage(ms, Math.round(X0 + qx - 3), Math.round(Y0 + qy - 15)); } } c.globalAlpha = 1; }
    if (F.fliers) { const per = 18, tt = t + F.fy * 40, ph0 = tt % per;
      if (ph0 < 7) { const u = ph0 / 7, dir = Math.floor(tt / per) % 2 ? -1 : 1, bx = dir > 0 ? -20 + (w + 40) * u : w + 20 - (w + 40) * u, by = h * F.fy + Math.sin(u * 5) * 6, bats = F.fliers === 'bats';
        c.fillStyle = F.fliers === 'birds' ? 'rgba(50,34,20,0.75)' : F.fliers === 'ravens' ? 'rgba(24,18,20,0.8)' : 'rgba(20,10,16,0.85)';
        for (let i = 0; i < 5; i++) { const fx0 = Math.round(X0 + bx - dir * (i * 7 + (i % 2) * 2)), fy0 = Math.round(Y0 + by + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2.5), up = ((t * (bats ? 14 : 7) + i * 1.7) | 0) % 2;
          if (bats) { c.fillRect(fx0 - 1, fy0, 3, 1); c.fillRect(fx0 - 2, fy0 - up, 1, 1); c.fillRect(fx0 + 2, fy0 - up, 1, 1); }
          else { c.fillRect(fx0, fy0, 1, 1); c.fillRect(fx0 - 2, fy0 - 1 + up * 2, 2, 1); c.fillRect(fx0 + 1, fy0 - 1 + up * 2, 2, 1); } } } }
  };
})();
