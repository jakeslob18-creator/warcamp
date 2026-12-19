// ===== WARCAMP — destructible terrain =====
// Grid of 4x4 px cells. Grass can be trampled into dirt, burned to ash, cratered, stained with blood.
G.Terrain = function (biomeIdx, seed) {
  const B = G.BIOMES[biomeIdx], A = G.Art, R = A.rng(seed);
  const W = 640, H = 272, CS = 4, CW = W / CS, CH = H / CS, N = CW * CH;
  const GRASS = 0, DIRT = 1, BURNT = 2, WATER = 3, CRATER = 4;
  const type = new Uint8Array(N), fuel = new Float32Array(N), fire = new Float32Array(N), blood = new Float32Array(N);
  const [cv, g] = A.canvas(W, H);
  const burning = new Set();
  const T = { W, H, CS, cv, trees: [], decor: [], biome: B, onSpawn: null };
  const rgb = (c) => A.hex(c);
  const gcols = B.grass.map(rgb), dcol = rgb(B.dirt), bcol = rgb(B.burnt), wcol = rgb(B.water);
  const noise = new Float32Array(W * H); for (let i = 0; i < W * H; i++) noise[i] = R();

  // --- generate ---
  for (let i = 0; i < N; i++) fuel[i] = 0.7 + R() * 0.3;
  const blob = (cx, cy, rx, ry, t) => {
    for (let y = Math.max(0, cy - ry - 2); y < Math.min(CH, cy + ry + 2); y++) for (let x = Math.max(0, cx - rx - 2); x < Math.min(CW, cx + rx + 2); x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (R() - 0.5) * 0.35;
      if (d < 1) { const i = y * CW + x; type[i] = t; if (t !== GRASS) fuel[i] = 0; }
    }
  };
  for (let k = 0; k < 4; k++) blob((10 + R() * 140) | 0, (8 + R() * 52) | 0, (4 + R() * 7) | 0, (3 + R() * 4) | 0, DIRT);
  if (R() < 0.8) { const side = R() < 0.5 ? 0.12 : 0.88; blob((CW * side + (R() - 0.5) * 10) | 0, (R() < 0.5 ? 8 : CH - 9), 8, 5, WATER); }
  // trees along top / bottom edges, decor everywhere
  const place = (x, y) => T.trees.push({ x, y, seed: (R() * 1e6) | 0, hp: 60, burning: 0, burnt: false, fallen: false, img: null });
  for (let x = -10; x < W + 10; x += 34 + R() * 30) { place(x + R() * 10, 8 + R() * 16); if (R() < 0.85) place(x + R() * 14, H - 2 - R() * 10); }
  for (let k = 0; k < 18; k++) T.decor.push({ x: R() * W, y: 20 + R() * (H - 30), seed: k * 31 + 7, kind: R() < 0.6 ? B.decor : 'rock' });

  // --- painting ---
  const img = g.createImageData(W, H), D = img.data; let dirty = true;
  function paintCell(i) {
    const cx = (i % CW) * CS, cy = ((i / CW) | 0) * CS; dirty = true;
    const t = type[i];
    for (let p = 0; p < CS * CS; p++) {
      const px = cx + (p % CS), py = cy + ((p / CS) | 0), n = noise[py * W + px];
      let c;
      if (t === GRASS) { const f = fuel[i]; c = n < 0.12 * f ? gcols[2] : n > 0.85 ? gcols[1] : gcols[0]; if (f < 0.45 && n < 0.5) c = dcol; }
      else if (t === DIRT) c = n < 0.15 ? [dcol[0] * 0.85, dcol[1] * 0.85, dcol[2] * 0.85] : n > 0.92 ? gcols[1] : dcol;
      else if (t === BURNT) c = n < 0.06 ? [220, 90, 30] : n < 0.3 ? [bcol[0] * 0.7, bcol[1] * 0.7, bcol[2] * 0.7] : bcol;
      else if (t === WATER) c = n < 0.08 ? [wcol[0] + 40, wcol[1] + 40, wcol[2] + 40] : wcol;
      else c = n < 0.5 ? [dcol[0] * 0.55, dcol[1] * 0.5, dcol[2] * 0.5] : [dcol[0] * 0.7, dcol[1] * 0.65, dcol[2] * 0.6];
      let [r, gg, b] = c;
      const bl = blood[i];
      if (bl > 0 && n < bl) { r = 120 + n * 40; gg = 12; b = 14; }
      const o = (py * W + px) * 4; D[o] = r; D[o + 1] = gg; D[o + 2] = b; D[o + 3] = 255;
    }
  }
  for (let i = 0; i < N; i++) paintCell(i);

  const idx = (x, y) => { const cx = (x / CS) | 0, cy = (y / CS) | 0; return cx < 0 || cy < 0 || cx >= CW || cy >= CH ? -1 : cy * CW + cx; };
  const each = (x, y, r, fn) => { const r2 = r * r; for (let yy = y - r; yy <= y + r; yy += CS) for (let xx = x - r; xx <= x + r; xx += CS) { const dx = xx - x, dy = yy - y; if (dx * dx + dy * dy <= r2) { const i = idx(xx, yy); if (i >= 0) fn(i, Math.sqrt(dx * dx + dy * dy) / Math.max(1, r)); } } };

  // --- interactions ---
  T.trample = (x, y, r, amt) => each(x, y, r, (i) => { if (type[i] === GRASS) { fuel[i] -= amt; if (fuel[i] <= 0.05) { type[i] = DIRT; fuel[i] = 0; } paintCell(i); } });
  T.bleed = (x, y, amt) => { const i = idx(x, y); if (i < 0) return; blood[i] = Math.min(0.9, blood[i] + amt); paintCell(i); };
  T.ignite = (x, y, r, chance = 1) => each(x, y, r, (i) => { if (type[i] === GRASS && fuel[i] > 0.1 && R() < chance * Math.max(0.15, B.flam)) { if (!fire[i]) burning.add(i); fire[i] = 2.5 + R() * 2.5; } });
  T.crater = (x, y, r) => {
    each(x, y, r, (i, d) => { type[i] = d < 0.75 ? CRATER : BURNT; fuel[i] = 0; if (fire[i]) { fire[i] = 0; burning.delete(i); } paintCell(i); });
    T.decor = T.decor.filter((o) => Math.hypot(o.x - x, o.y - y) > r);
    for (const t of T.trees) if (!t.fallen && Math.hypot(t.x - x, t.y - y) < r + 6) knockTree(t);
  };
  T.scorch = (x, y, r) => each(x, y, r, (i, d) => { if (d < 0.8 && type[i] !== WATER) { type[i] = BURNT; fuel[i] = 0; paintCell(i); } });
  T.fireAt = (x, y) => { const i = idx(x, y); return i >= 0 && fire[i] > 0; };
  T.isWater = (x, y) => { const i = idx(x, y); return i >= 0 && type[i] === WATER; };
  function knockTree(t) { t.fallen = true; t.burning = 0; if (T.onSpawn) T.onSpawn('splinters', t.x, t.y - 10); }
  T.knockTreesNear = (x, y, r) => { for (const t of T.trees) if (!t.fallen && Math.hypot(t.x - x, t.y - y) < r) knockTree(t); };
  T.burningCount = () => burning.size;

  let acc = 0;
  T.update = (dt) => {
    acc += dt;
    while (acc > 0.1) {
      acc -= 0.1;
      for (const i of [...burning]) {
        fire[i] -= 0.1;
        const x = i % CW, y = (i / CW) | 0;
        if (R() < 0.09 * B.flam * 2) {
          const n = [[1, 0], [-1, 0], [0, 1], [0, -1]][(R() * 4) | 0], j = (y + n[1]) * CW + x + n[0];
          if (x + n[0] >= 0 && x + n[0] < CW && y + n[1] >= 0 && y + n[1] < CH && type[j] === GRASS && !fire[j] && fuel[j] > 0.2) { fire[j] = 2 + R() * 3; burning.add(j); }
        }
        if (fire[i] <= 0) { fire[i] = 0; burning.delete(i); type[i] = BURNT; fuel[i] = 0; paintCell(i); if (T.onSpawn && R() < 0.3) T.onSpawn('smoke', x * CS + 2, y * CS); }
      }
      for (const t of T.trees) {
        if (t.fallen || t.burnt) continue;
        if (!t.burning) { for (let k = 0; k < 3; k++) if (T.fireAt(t.x - 6 + k * 6, t.y - 2)) t.burning = 0.01; }
        if (t.burning) { t.burning += 0.1; if (R() < 0.3) T.ignite(t.x, t.y, 10, 0.5); if (t.burning > 6) { t.burnt = true; t.burning = 0; t.img = null; } }
      }
    }
  };

  const treeImg = (t) => t.img || (t.img = A.tree(B.tree, t.seed, t.burnt));
  // draw ground + flames. Flames are animated each frame.
  T.drawGround = (ctx, time) => {
    if (dirty) { g.putImageData(img, 0, 0); dirty = false; }
    ctx.drawImage(cv, 0, 0);
    for (const o of T.decor) { o.img = o.img || A.decor(o.kind, o.seed); ctx.drawImage(o.img, (o.x - o.img.width / 2) | 0, (o.y - o.img.height) | 0); }
    for (const i of burning) {
      const x = (i % CW) * CS, y = ((i / CW) | 0) * CS, f = Math.min(1, fire[i]), k = (time * 12 + i * 7.3) % 3 | 0;
      ctx.fillStyle = '#ff5a14'; ctx.fillRect(x, y + 1 - k, CS, 3 + k * f);
      ctx.fillStyle = '#ffb02a'; ctx.fillRect(x + 1, y + 1 - k, 2, 2 + k);
      if ((i + k) % 3 === 0) { ctx.fillStyle = '#fff0a0'; ctx.fillRect(x + 1, y - k, 1, 1); }
    }
  };
  // trees are y-sorted with units, so return drawables
  T.drawables = (time) => T.trees.map((t) => ({
    y: t.y, draw: (ctx) => {
      if (t.fallen) { ctx.fillStyle = '#4a3020'; ctx.fillRect(t.x - 14, t.y - 4, 26, 5); ctx.fillStyle = '#2a1a10'; ctx.fillRect(t.x - 3, t.y - 6, 6, 6); return; }
      const im = treeImg(t); ctx.drawImage(im, (t.x - im.width / 2) | 0, (t.y - im.height) | 0);
      if (t.burning) for (let k = 0; k < 6; k++) { const fx = t.x - 12 + ((k * 37 + time * 40) % 24), fy = t.y - 20 - ((k * 13 + time * 30) % 26);
        ctx.fillStyle = k % 2 ? '#ff6a1a' : '#ffc040'; ctx.fillRect(fx | 0, fy | 0, 3, 4); }
    },
  }));
  return T;
};
