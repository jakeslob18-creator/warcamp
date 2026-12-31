// ===== WARCAMP — UI skin: wood/brass panels, buttons, shop + crossroads backdrops (owned by the UI skin helper) =====
// Everything is pixel art built at logical resolution (1 texture px = 1 logical px) and cached, then drawn
// through the main canvas transform with smoothing off, so it matches the game's chunky look and stays fast.
G.Skin = G.Skin || {};
(() => {
  const A = G.Art, shade = A.shade, hex = A.hex;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const cache = G.Mem.cache(120, 260);
  const memo = (key, fn) => { let v = cache.get(key); if (!v) { v = fn(); cache.set(key, v); } return v; };
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mix = (a, b, t) => { const A1 = hex(a), B1 = hex(b); return '#' + A1.map((v, i) => Math.round(v + (B1[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const rgba = (col, a) => { const [r, g, b] = hex(col); return `rgba(${r},${g},${b},${a})`; };

  // ---------- textures ----------
  // wood: grain runs along the plank; `plank` = plank width across the grain (0 = one board)
  function woodTex(w, h, base, seed, vertical, plank = 0) {
    const [c, g] = mk(w, h), im = g.createImageData(c.width, c.height), d = im.data, [br, bg, bb] = hex(base);
    // (what changes only along the grain, or only across it, is worked out once a line: sin(a + b) = sin a cos b + cos a sin b)
    const CW = c.width, CH = c.height, nu = vertical ? CW : CH, nv = vertical ? CH : CW, KN = plank ? Math.floor((nu - 1) / plank) + 1 : 1, SA = new Float64Array(nu), CA = new Float64Array(nu), SB = new Float64Array(nv * KN), CB = new Float64Array(nv * KN), LV = new Float64Array(nv * KN), FL = new Uint8Array(nv * KN);
    for (let u = 0; u < nu; u++) { const a = (u + (plank ? Math.floor(u / plank) : 0) * 13.7) * 1.7; SA[u] = Math.sin(a); CA[u] = Math.cos(a); }
    for (let k = 0; k < KN; k++) for (let v = 0; v < nv; v++) { const q = k * nv + v, b = Math.sin(v * 0.05 + k * 3.1 + seed) * 2.4; SB[q] = Math.sin(b); CB[q] = Math.cos(b); LV[q] = Math.sin(v * 0.013 + k * 1.9 + seed) * 0.05; FL[q] = hash(k, Math.floor(v / 3), seed + 7) < 0.012 ? 1 : 0; }
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const u = vertical ? x : y, v = vertical ? y : x, k = plank ? (u / plank) | 0 : 0, pu = plank ? u % plank : 1, q = k * nv + v;
      let f = 1 + (SA[u] * CB[q] + CA[u] * SB[q]) * 0.07 + LV[q] + (hash(x, y, seed) - 0.5) * 0.07;
      if (FL[q]) f -= 0.16; // dark grain fleck
      if (plank) { if (pu === 0) f = 0.5; else if (pu === 1) f += 0.1; else if (pu === plank - 1) f -= 0.08; }
      const o = (y * CW + x) * 4; d[o] = br * f; d[o + 1] = bg * f; d[o + 2] = bb * f; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // a few knots
    const R = A.rng(seed + 3), n = Math.floor((w * h) / 2600);
    for (let i = 0; i < n; i++) { const kx = R() * w, ky = R() * h; g.fillStyle = shade(base, -0.45); g.beginPath(); g.ellipse(kx, ky, vertical ? 1.5 : 3, vertical ? 3 : 1.5, 0, 0, 7); g.fill(); g.fillStyle = shade(base, -0.2); g.fillRect(kx | 0, ky | 0, 1, 1); }
    return c;
  }
  function noiseFill(g, x, y, w, h, col, amt, seed) {
    const im = g.getImageData(x, y, w, h), d = im.data, [r, gg, b] = hex(col);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const f = 1 + (hash(xx, yy, seed) - 0.5) * amt - (yy / h) * 0.12; const o = (yy * w + xx) * 4; d[o] = r * f; d[o + 1] = gg * f; d[o + 2] = b * f; d[o + 3] = 255; }
    g.putImageData(im, x, y);
  }
  function brassCap(g, x, y, s) { // small brass corner plate with a nail
    g.fillStyle = '#3a2408'; g.fillRect(x - 1, y - 1, s + 2, s + 2);
    g.fillStyle = '#c8962e'; g.fillRect(x, y, s, s);
    g.fillStyle = '#f2d27a'; g.fillRect(x, y, s, 1); g.fillRect(x, y, 1, s);
    g.fillStyle = '#7a5214'; g.fillRect(x, y + s - 1, s, 1); g.fillRect(x + s - 1, y, 1, s);
    const m = (s / 2) | 0; g.fillStyle = '#2a1a06'; g.fillRect(x + m - 1, y + m - 1, 2, 2); g.fillStyle = '#fff0b0'; g.fillRect(x + m - 1, y + m - 1, 1, 1);
  }
  function nail(g, x, y) { g.fillStyle = '#2a1a06'; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = '#d8b050'; g.fillRect(x - 1, y - 1, 2, 2); g.fillStyle = '#fff0b0'; g.fillRect(x - 1, y - 1, 1, 1); }

  // ---------- G.panel: carved wood frame, bevel, brass corners and nails, recessed inner area ----------
  const WOOD = '#6e4626';
  function panelTex(w, h, col, lite) {
    const W = Math.round(w) + 2, H = Math.round(h) + 2, [c, g] = mk(W, H);
    const small = h < 26 || w < 44, f = small ? 2 : Math.min(w, h) < 70 ? 4 : 6, seed = (W * 7 + H * 13) % 997;
    if (lite) { // (a coloured rim: the plain panel, the rim on it, and the brass over its corners again)
      g.drawImage(panelOf(w, h, col), 0, 0); const ix = 1 + f, iy = 1 + f, iw = W - 2 - 2 * f, ih = H - 2 - 2 * f, s = f + 2; if (iw > 0 && ih > 0) { g.fillStyle = rgba(lite, 0.85); g.fillRect(ix, iy, iw, 1); g.fillRect(ix, iy + ih - 1, iw, 1); g.fillRect(ix, iy, 1, ih); g.fillRect(ix + iw - 1, iy, 1, ih); }
      if (!small) { brassCap(g, 1, 1, s); brassCap(g, W - 1 - s, 1, s); brassCap(g, 1, H - 1 - s, s); brassCap(g, W - 1 - s, H - 1 - s, s); } return c; }
    g.fillStyle = '#120a06'; g.fillRect(0, 0, W, H);
    // frame boards: horizontal grain on top/bottom, vertical on the sides (mitred corners)
    const hz = woodTex(W - 2, f, WOOD, seed, false), vt = woodTex(f, H - 2, WOOD, seed + 5, true);
    g.drawImage(hz, 1, 1); g.drawImage(hz, 1, H - 1 - f);
    g.save(); g.beginPath(); g.moveTo(1, 1); g.lineTo(1 + f, 1 + f); g.lineTo(1 + f, H - 1 - f); g.lineTo(1, H - 1); g.closePath(); g.clip(); g.drawImage(vt, 1, 1); g.restore();
    g.save(); g.beginPath(); g.moveTo(W - 1, 1); g.lineTo(W - 1 - f, 1 + f); g.lineTo(W - 1 - f, H - 1 - f); g.lineTo(W - 1, H - 1); g.closePath(); g.clip(); g.drawImage(vt, W - 1 - f, 1); g.restore();
    // bevel: raised outer edge, sunken inner edge
    g.fillStyle = '#b07e4c'; g.fillRect(1, 1, W - 2, 1); g.fillRect(1, 1, 1, H - 2);
    g.fillStyle = '#2c180a'; g.fillRect(1, H - 2, W - 2, 1); g.fillRect(W - 2, 1, 1, H - 2);
    // inner recessed area
    const ix = 1 + f, iy = 1 + f, iw = W - 2 - 2 * f, ih = H - 2 - 2 * f;
    if (iw > 0 && ih > 0) {
      // stained-wood backing tinted by the panel colour: faint grain, and soft board seams on big panels
      const base = mix(col || '#2a2030', '#2a1a10', 0.3);
      g.drawImage(woodTex(iw, ih, base, seed + 11, false), ix, iy);
      if (ih >= 70 && iw >= 70) for (let sy = iy + 34; sy < iy + ih - 12; sy += 34) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(ix, sy, iw, 1); g.fillStyle = 'rgba(255,220,170,0.035)'; g.fillRect(ix, sy + 1, iw, 1); }
      const ig = g.createLinearGradient(0, iy, 0, iy + ih); ig.addColorStop(0, 'rgba(0,0,0,0.10)'); ig.addColorStop(0.5, 'rgba(0,0,0,0)'); ig.addColorStop(1, 'rgba(0,0,0,0.16)'); g.fillStyle = ig; g.fillRect(ix, iy, iw, ih);
      g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(ix, iy, iw, Math.min(3, ih)); g.fillRect(ix, iy, Math.min(2, iw), ih);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(ix, iy + 3, iw, 1);
      g.fillStyle = 'rgba(255,220,170,0.07)'; g.fillRect(ix, iy + ih - 1, iw, 1);
      g.fillStyle = '#1a0e06'; g.fillRect(ix - 1, iy - 1, iw + 2, 1); g.fillRect(ix - 1, iy - 1, 1, ih + 2);
      g.fillStyle = '#9a6a3c'; g.fillRect(ix - 1, iy + ih, iw + 2, 1); g.fillRect(ix + iw, iy - 1, 1, ih + 2);
    }
    // brass corner caps + nails along the long edges
    if (!small) {
      const s = f + 2; brassCap(g, 1, 1, s); brassCap(g, W - 1 - s, 1, s); brassCap(g, 1, H - 1 - s, s); brassCap(g, W - 1 - s, H - 1 - s, s);
      const ny = 1 + (f >> 1), nyb = H - 2 - (f >> 1);
      for (let x = 1 + s + 34; x < W - s - 20; x += 46) { nail(g, x, ny); nail(g, x, nyb); }
      for (let y = 1 + s + 34; y < H - s - 20; y += 46) { nail(g, 1 + (f >> 1), y); nail(g, W - 2 - (f >> 1), y); }
    } else { g.fillStyle = '#c8962e'; g.fillRect(1, 1, 2, 2); g.fillRect(W - 3, 1, 2, 2); g.fillRect(1, H - 3, 2, 2); g.fillRect(W - 3, H - 3, 2, 2); }
    return c;
  }
  const panelOf = (w, h, col, lite) => memo(`p|${Math.round(w)}|${Math.round(h)}|${col}|${lite || ''}`, () => { const t0 = performance.now(), r = panelTex(w, h, col, lite); if (G.Slow) G.Slow.made('panel', t0); return r; });
  // a large one that comes up in one go (the end of a battle): made a piece to a frame before it is shown -> true: it is there
  G.panelReady = (w, h, col, lite) => { const has = (l) => cache.get(`p|${Math.round(w)}|${Math.round(h)}|${col}|${l || ''}`); if (has(lite)) return true; panelOf(w, h, col, has('') ? lite : ''); return !lite && !!has(''); };
  G.panel = (c, x, y, w, h, col = '#2a2030', edge = '#140c10', lite) => {
    if (w < 4 || h < 4) return;
    const tex = panelOf(w, h, col, lite);
    c.drawImage(tex, Math.round(x) - 1, Math.round(y) - 1);
  };

  // ---------- G.button: brass-rimmed enamel button with press-down depth ----------
  function buttonTex(w, h, col, state) { // state: n | h (hover) | p (pressed) | d (disabled)
    const W = Math.round(w) + 2, H = Math.round(h) + 4, [c, g] = mk(W, H), pr = state === 'p', dis = state === 'd';
    const face = dis ? '#5a5460' : state === 'h' ? shade(col, 0.14) : col, lip = dis ? '#3e3844' : shade(col, -0.5);
    const rimHi = dis ? '#8a8494' : state === 'h' ? '#ffe08a' : '#e0b04a', rimLo = dis ? '#4a4450' : '#7a5418';
    const oy = pr ? 2 : 0, fh = h - 1; // face top at 1+oy
    const round = (x0, y0, ww, hh, fill) => { g.fillStyle = fill; g.fillRect(x0 + 2, y0, ww - 4, hh); g.fillRect(x0 + 1, y0 + 1, ww - 2, hh - 2); g.fillRect(x0, y0 + 2, ww, hh - 4); };
    round(0, oy, W, fh + 2 + (pr ? 1 : 3), '#120a06');              // outline incl. lip
    if (!pr) round(1, 1 + oy + fh - 2, W - 2, 4, lip);                // depth lip
    round(1, 1 + oy, W - 2, fh, rimLo);                               // rim (dark)
    g.fillStyle = rimHi; g.fillRect(3, 1 + oy, W - 6, 1); g.fillRect(1, 3 + oy, 1, Math.max(1, fh - 6)); // rim highlight
    round(2, 2 + oy, W - 4, fh - 2, face);                            // enamel face
    // gradient + gloss
    const gr = g.createLinearGradient(0, 2 + oy, 0, oy + fh); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.04)'); gr.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = gr; g.fillRect(3, 2 + oy, W - 6, fh - 2);
    g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(4, 3 + oy, W - 8, 1);
    if (!dis) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(4, 3 + oy, 2, 1); g.fillRect(4, 4 + oy, 1, 1); }
    // tiny brass rivets at the ends
    if (W > 40 && h >= 18) { const ry = 1 + oy + (fh >> 1); for (const rx of [5, W - 6]) { g.fillStyle = '#3a2408'; g.fillRect(rx - 1, ry - 1, 3, 3); g.fillStyle = dis ? '#9a94a4' : '#e8c060'; g.fillRect(rx - 1, ry - 1, 2, 2); } }
    return c;
  }
  G.button = (c, label, x, y, w, h, col, onClick, o = {}) => {
    const dis = o.disabled, [hov, pr] = G.btnState(label, x, y, w, h, dis);
    const state = dis ? 'd' : pr ? 'p' : hov ? 'h' : 'n';
    const tex = memo(`b|${Math.round(w)}|${Math.round(h)}|${col}|${state}`, () => buttonTex(w, h, col, state));
    c.drawImage(tex, Math.round(x) - 1, Math.round(y) - 1);
    const yy = y + (pr ? 2 : 0);
    G.btnTxt(c, label, x + w / 2, yy + h / 2, dis ? '#a09aa8' : '#fff', o.size || 9, o.as && G.asWide ? Math.min(w, G.asWide(label, o.as[0], o.as[1])) : w); // (o.as: [another button's words, its width]: written no larger than those)
    if (!dis && onClick) G.hit(x, y, w, h + 2, { label, click: () => { G.Sfx.play('click'); onClick(); } });
  };

  // ---------- woodBar (bottom bars) and divider ----------
  G.Skin.woodBar = (c, x, y, w, h) => {
    const tex = memo(`wb|${Math.round(w)}|${Math.round(h)}`, () => {
      const W = Math.round(w), H = Math.round(h), [cv, g] = mk(W, H);
      g.drawImage(woodTex(W, H, '#5a3820', 77, false, H > 40 ? Math.ceil(H / 3) : H), 0, 0);
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,200,140,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#120a06'; g.fillRect(0, 0, W, 1);
      g.fillStyle = '#7a5214'; g.fillRect(0, 1, W, 3); g.fillStyle = '#e0b04a'; g.fillRect(0, 1, W, 1); g.fillStyle = '#3a2408'; g.fillRect(0, 4, W, 1);
      for (let px = 18; px < W; px += 64) { nail(g, px, 2); }
      return cv;
    });
    c.drawImage(tex, Math.round(x), Math.round(y));
  };
  G.Skin.divider = (c, x, y, w) => {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    c.fillStyle = '#120a06'; c.fillRect(x, y - 1, w, 5);
    c.fillStyle = '#9a6a24'; c.fillRect(x + 2, y, w - 4, 3); c.fillStyle = '#f0cc70'; c.fillRect(x + 2, y, w - 4, 1); c.fillStyle = '#5a3a10'; c.fillRect(x + 2, y + 2, w - 4, 1);
    for (const ex of [x, x + w - 5]) { c.fillStyle = '#120a06'; c.fillRect(ex, y - 2, 5, 7); c.fillStyle = '#c8962e'; c.fillRect(ex + 1, y - 1, 3, 5); c.fillStyle = '#fff0b0'; c.fillRect(ex + 1, y - 1, 1, 1); }
  };

  // ---------- map board frame (hung on ropes, carved wood, brass corners) ----------
  G.Skin.mapFrame = (c, x, y, w, h) => {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const f = 9, key = `mf|${w}|${h}`;
    // ropes up to the top of the screen
    for (const rx of [x + 34, x + w - 34]) { c.fillStyle = '#2a1a0c'; c.fillRect(rx - 1, 0, 3, y - f + 1); c.fillStyle = '#b8945a'; for (let ry = 0; ry < y - f; ry += 3) c.fillRect(rx - (ry % 6 ? 0 : 1), ry, 2, 2); }
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x - f + 5, y - f + 6, w + 2 * f, h + 2 * f);
    const tex = memo(key, () => {
      const W = w + 2 * f, H = h + 2 * f, [cv, g] = mk(W, H);
      g.fillStyle = '#120a06'; g.fillRect(0, 0, W, H);
      const hz = woodTex(W - 2, f - 1, '#7a4e2a', 31, false), vt = woodTex(f - 1, H - 2, '#7a4e2a', 37, true);
      g.drawImage(hz, 1, 1); g.drawImage(hz, 1, H - f);
      g.save(); g.beginPath(); g.moveTo(1, 1); g.lineTo(f, f); g.lineTo(f, H - f); g.lineTo(1, H - 1); g.closePath(); g.clip(); g.drawImage(vt, 1, 1); g.restore();
      g.save(); g.beginPath(); g.moveTo(W - 1, 1); g.lineTo(W - f, f); g.lineTo(W - f, H - f); g.lineTo(W - 1, H - 1); g.closePath(); g.clip(); g.drawImage(vt, W - f, 1); g.restore();
      g.fillStyle = '#c09060'; g.fillRect(1, 1, W - 2, 1); g.fillRect(1, 1, 1, H - 2);
      g.fillStyle = '#2c180a'; g.fillRect(1, H - 2, W - 2, 1); g.fillRect(W - 2, 1, 1, H - 2);
      // carved inner groove
      g.fillStyle = '#3a2210'; g.fillRect(4, 4, W - 8, 1); g.fillRect(4, 4, 1, H - 8); g.fillStyle = '#a87a48'; g.fillRect(4, H - 5, W - 8, 1); g.fillRect(W - 5, 4, 1, H - 8);
      g.fillStyle = '#1a0e06'; g.fillRect(f - 1, f - 1, W - 2 * f + 2, 1); g.fillRect(f - 1, f - 1, 1, H - 2 * f + 2);
      g.fillStyle = '#b08050'; g.fillRect(f - 1, H - f, W - 2 * f + 2, 1); g.fillRect(W - f, f - 1, 1, H - 2 * f + 2);
      // dark plank backing board behind the (torn-edged) map parchment
      const iw = W - 2 * f, ih = H - 2 * f;
      g.drawImage(woodTex(iw, ih, '#3e2614', 41, true, 24), f, f);
      const sg = g.createRadialGradient(W / 2, H / 2, Math.min(iw, ih) * 0.3, W / 2, H / 2, Math.max(iw, ih) * 0.62); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = sg; g.fillRect(f, f, iw, ih);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(f, f, iw, 3); g.fillRect(f, f, 3, ih);
      for (const [cx, cy] of [[0, 0], [W - 13, 0], [0, H - 13], [W - 13, H - 13]]) brassCap(g, cx + 1, cy + 1, 11);
      for (let nx = 40; nx < W - 30; nx += 52) { nail(g, nx, 4); nail(g, nx, H - 5); }
      return cv;
    });
    c.drawImage(tex, x - f, y - f);
    // rope knots / iron rings
    for (const rx of [x + 34, x + w - 34]) { c.fillStyle = '#120a06'; c.fillRect(rx - 3, y - f - 2, 7, 5); c.fillStyle = '#8a8a92'; c.fillRect(rx - 2, y - f - 1, 5, 3); c.fillStyle = '#d0d0d8'; c.fillRect(rx - 2, y - f - 1, 2, 1); }
  };

  // ---------- shop backdrop ----------
  function lanternAt(g, x, y, gold) {
    g.fillStyle = '#1a1008'; g.fillRect(x, 0, 1, y - 6);
    g.fillStyle = '#120a06'; g.fillRect(x - 5, y - 7, 11, 16);
    g.fillStyle = gold ? '#c8962e' : '#3a3a40'; g.fillRect(x - 4, y - 6, 9, 2); g.fillRect(x - 4, y + 6, 9, 2);
    g.fillStyle = '#ffd27a'; g.fillRect(x - 3, y - 4, 7, 10); g.fillStyle = '#fff4c0'; g.fillRect(x - 1, y - 2, 3, 6);
    g.fillStyle = gold ? '#c8962e' : '#3a3a40'; g.fillRect(x - 4, y - 4, 1, 10); g.fillRect(x + 4, y - 4, 1, 10); g.fillRect(x, y - 4, 1, 10);
  }
  function bottle(g, x, y, col, R) {
    const h = 7 + ((R() * 6) | 0), w = 4 + ((R() * 3) | 0);
    g.fillStyle = '#120a06'; g.fillRect(x - 1, y - h - 4, w + 2, h + 5);
    g.fillStyle = col; g.fillRect(x, y - h, w, h); g.fillStyle = shade(col, 0.45); g.fillRect(x, y - h, 1, h - 1); g.fillStyle = shade(col, -0.35); g.fillRect(x + w - 1, y - h + 1, 1, h - 1);
    g.fillStyle = '#d8e8f0'; g.fillRect(x + 1, y - h - 3, w - 2, 3); g.fillStyle = '#8a5a2a'; g.fillRect(x + 1, y - h - 4, w - 2, 1);
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 1, y - h + 1, 1, 2);
    return w + 2;
  }
  function shelf(g, x, y, w, wood) {
    g.fillStyle = '#120a06'; g.fillRect(x - 1, y - 1, w + 2, 6);
    g.drawImage(woodTex(w, 4, wood, x + y, false), x, y);
    g.fillStyle = shade(wood, 0.35); g.fillRect(x, y, w, 1); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + 5, w, 3);
    for (const bx of [x + 4, x + w - 8]) { g.fillStyle = '#120a06'; g.fillRect(bx, y + 4, 4, 7); g.fillStyle = '#5a5a62'; g.fillRect(bx + 1, y + 4, 2, 6); }
  }
  function weapon(g, kind, x, y) {
    const o = '#120a06';
    if (kind === 'sword') { g.fillStyle = o; g.fillRect(x - 2, y - 30, 5, 34); g.fillStyle = '#c8ccd4'; g.fillRect(x - 1, y - 29, 3, 24); g.fillStyle = '#f4f6fa'; g.fillRect(x - 1, y - 29, 1, 23); g.fillStyle = '#c8962e'; g.fillRect(x - 5, y - 6, 11, 2); g.fillStyle = '#6a4426'; g.fillRect(x, y - 4, 1, 6); }
    if (kind === 'axe') { g.fillStyle = o; g.fillRect(x - 1, y - 30, 4, 34); g.fillStyle = '#7a5030'; g.fillRect(x, y - 29, 2, 32); g.fillStyle = o; g.fillRect(x + 2, y - 30, 10, 12); g.fillStyle = '#a8acb4'; g.fillRect(x + 3, y - 29, 8, 10); g.fillStyle = '#e8ecf0'; g.fillRect(x + 10, y - 29, 1, 10); }
    if (kind === 'shield') { g.fillStyle = o; g.beginPath(); g.moveTo(x - 10, y - 26); g.lineTo(x + 10, y - 26); g.lineTo(x + 10, y - 12); g.lineTo(x, y - 2); g.lineTo(x - 10, y - 12); g.fill(); g.fillStyle = '#3d5aa8'; g.beginPath(); g.moveTo(x - 8, y - 24); g.lineTo(x + 8, y - 24); g.lineTo(x + 8, y - 13); g.lineTo(x, y - 5); g.lineTo(x - 8, y - 13); g.fill(); g.fillStyle = '#e0b04a'; g.fillRect(x - 1, y - 24, 2, 18); g.fillRect(x - 8, y - 17, 16, 2); }
    if (kind === 'bow') { g.strokeStyle = o; g.lineWidth = 3; g.beginPath(); g.arc(x - 6, y - 15, 13, -1.2, 1.2); g.stroke(); g.strokeStyle = '#9a6a3a'; g.lineWidth = 1.5; g.beginPath(); g.arc(x - 6, y - 15, 13, -1.2, 1.2); g.stroke(); g.fillStyle = '#e8e0c8'; g.fillRect(x - 2, y - 27, 1, 24); }
  }
  function crate(g, x, y, w, h, wood) {
    g.fillStyle = '#120a06'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.drawImage(woodTex(w, h, wood, x * 3 + y, false, 5), x, y);
    g.fillStyle = shade(wood, -0.35); g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2); g.fillRect(x, y, 2, h); g.fillRect(x + w - 2, y, 2, h);
    g.strokeStyle = shade(wood, -0.3); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + w - 2, y + h - 2); g.stroke();
    g.fillStyle = shade(wood, 0.3); g.fillRect(x, y, w, 1);
  }
  function barrel(g, x, y, w, h) {
    g.fillStyle = '#120a06'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2 + 1, h / 2 + 1, 0, 0, 7); g.fill();
    const wt = woodTex(w, h, '#7a4a26', x + y, true, 4), tg = wt.getContext('2d'); // mask the staves on their own canvas
    tg.globalCompositeOperation = 'destination-in'; tg.beginPath(); tg.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); tg.fill();
    g.drawImage(wt, x, y);
    for (const by of [y + 3, y + h - 5]) { g.fillStyle = '#3a3a40'; g.fillRect(x + 1, by, w - 2, 2); g.fillStyle = '#8a8a94'; g.fillRect(x + 1, by, w - 2, 1); }
  }
  // the merchant's counter across the bottom (the hand strip lies on it): thick top board, panelled front, kick rail
  // The shop is drawn for any screen size: the wall fills W x H, the counter sits along the bottom, and the
  // furniture keeps its groups (shelves left, rack centre, crates right) anchored to the edges and the middle.
  function counter(g, elite, W, H) {
    const top = elite ? '#6a2c1c' : '#8a5a30', front = elite ? '#5a2218' : '#6c4426', trim = elite ? '#e0b04a' : '#b8864e', oy = H - 360;
    g.fillStyle = '#120a06'; g.fillRect(0, 275 + oy, W, 85);
    g.drawImage(woodTex(W, 84, front, elite ? 61 : 23, true, 14), 0, 287 + oy);                      // vertical front boards
    // recessed front panels, spread evenly across the width
    const n = Math.max(1, Math.round((W - 12) / 106)), step = (W - 12) / n;
    for (let k = 0; k < n; k++) {
      const pw = Math.round(step - 12), px = Math.round(6 + k * step), py = 296 + oy, ph = 50;
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(px, py, pw, ph);
      g.drawImage(woodTex(pw - 6, ph - 6, shade(front, -0.08), px + 3, false), px + 3, py + 3);
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(px, py, pw, 1); g.fillRect(px, py, 1, ph);
      g.fillStyle = rgba(shade(front, 0.5), 0.6); g.fillRect(px, py + ph - 1, pw, 1); g.fillRect(px + pw - 1, py, 1, ph);
      if (elite) { // gold inlay: border line + centre diamond
        g.fillStyle = 'rgba(224,176,74,0.55)'; g.fillRect(px + 6, py + 6, pw - 12, 1); g.fillRect(px + 6, py + ph - 7, pw - 12, 1); g.fillRect(px + 6, py + 6, 1, ph - 12); g.fillRect(px + pw - 7, py + 6, 1, ph - 12);
        const cx = px + pw / 2, cy = py + ph / 2; g.fillStyle = '#120a06'; g.beginPath(); g.moveTo(cx, cy - 10); g.lineTo(cx + 9, cy); g.lineTo(cx, cy + 10); g.lineTo(cx - 9, cy); g.fill();
        g.fillStyle = '#c8962e'; g.beginPath(); g.moveTo(cx, cy - 8); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 8); g.lineTo(cx - 7, cy); g.fill(); g.fillStyle = '#b04dff'; g.fillRect(cx - 2, cy - 2, 4, 4); g.fillStyle = '#f0c8ff'; g.fillRect(cx - 2, cy - 2, 1, 1);
      } else { for (const [nx, ny] of [[px + 4, py + 4], [px + pw - 5, py + 4], [px + 4, py + ph - 5], [px + pw - 5, py + ph - 5]]) nail(g, nx, ny); }
    }
    // kick rail
    g.fillStyle = '#120a06'; g.fillRect(0, 351 + oy, W, 1); g.fillStyle = elite ? '#9a6a24' : '#4a2c16'; g.fillRect(0, 352 + oy, W, 8); g.fillStyle = elite ? '#f0cc70' : '#7a5030'; g.fillRect(0, 352 + oy, W, 1);
    // thick top board with a rounded lip and a shadow under it
    g.drawImage(woodTex(W, 10, top, elite ? 67 : 29, false), 0, 276 + oy);
    g.fillStyle = rgba(shade(top, 0.55), 0.9); g.fillRect(0, 276 + oy, W, 1); g.fillStyle = rgba(shade(top, 0.25), 0.8); g.fillRect(0, 283 + oy, W, 1);
    g.fillStyle = '#120a06'; g.fillRect(0, 286 + oy, W, 1); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 287 + oy, W, 4); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 291 + oy, W, 3);
    if (elite) { // velvet runner with a gold fringe draped over the top
      g.fillStyle = '#7a1430'; g.fillRect(0, 278 + oy, W, 5); g.fillStyle = '#a82848'; g.fillRect(0, 278 + oy, W, 1);
      g.fillStyle = trim; g.fillRect(0, 283 + oy, W, 2); g.fillStyle = '#fff0a0'; g.fillRect(0, 283 + oy, W, 1);
      for (let x = 2; x < W; x += 6) { g.fillStyle = '#120a06'; g.fillRect(x, 285 + oy, 3, 7); g.fillStyle = (x / 6) % 2 ? '#c8962e' : '#e0b04a'; g.fillRect(x + 1, 285 + oy, 1, 6); }
    } else { for (let x = 30; x < W; x += 80) nail(g, x, 280 + oy); }
  }
  const shopLanterns = (elite, W) => { const m = (W - 640) / 2, r = W - 640; return elite ? [158, 300 + m, 470 + m, 626 + r] : [158, 236 + m, 452 + m, 620 + r]; };
  function shopTex(elite, W, H) {
    const [c, g] = mk(W, H), R = A.rng(elite ? 91 : 17), MID = Math.round((W - 640) / 2), RIGHT = W - 640;
    const group = (dx, fn) => { g.save(); g.translate(dx, 0); fn(); g.restore(); }; // furniture groups keep their own layout
    if (!elite) {
      g.drawImage(woodTex(W, H, '#5a3820', 5, true, 20), 0, 0); // back wall planks
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      // ceiling beam + striped awning
      g.drawImage(woodTex(W, 8, '#4a2c16', 9, false), 0, 0); g.fillStyle = '#120a06'; g.fillRect(0, 8, W, 1);
      for (let x = 0; x < W; x += 16) { g.fillStyle = (x / 16) % 2 ? '#e8dcc0' : '#b8322a'; g.fillRect(x, 9, 16, 8); g.beginPath(); g.arc(x + 8, 17, 8, 0, Math.PI); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,0.3)'; for (let x = 0; x < W; x += 16) { g.fillRect(x + 12, 9, 4, 8); } g.fillStyle = '#120a06'; g.fillRect(0, 9, W, 1);
      // shelves of potions (left wall), weapon rack (middle), crates & barrels (right)
      const potionShelves = (x0) => { for (const sy of [70, 120, 170, 220]) { shelf(g, x0 + 2, sy, 150, '#7a4e2a'); let bx = x0 + 8; const cols = ['#c0402a', '#3d8bff', '#4cc05a', '#b04dff', '#ffc531', '#e8e0d0']; while (bx < x0 + 140) bx += bottle(g, bx, sy, cols[(R() * cols.length) | 0], R) + 2; } };
      potionShelves(0);
      group(MID, () => {
        g.fillStyle = '#3a2410'; g.fillRect(250, 120, 160, 4); g.fillRect(250, 168, 160, 4);
        const kinds = ['sword', 'axe', 'shield', 'sword', 'bow', 'axe', 'shield', 'sword']; kinds.forEach((k, i) => weapon(g, k, 262 + i * 20, 168));
        for (let i = 0; i < 7; i++) { const hx = 170 + i * 22; g.fillStyle = '#2a1a0c'; g.fillRect(hx, 17, 1, 12); g.fillStyle = i % 2 ? '#5a8a3a' : '#8a6a3a'; g.fillRect(hx - 3, 29, 7, 10); g.fillStyle = shade(i % 2 ? '#5a8a3a' : '#8a6a3a', -0.3); g.fillRect(hx - 2, 39, 5, 3); }
        g.fillStyle = '#120a06'; g.fillRect(420, 20, 34, 52); g.fillStyle = '#3d6bff'; g.fillRect(421, 21, 32, 46); g.beginPath(); g.moveTo(421, 67); g.lineTo(437, 76); g.lineTo(453, 67); g.fill();
        g.fillStyle = '#ffc531'; g.fillRect(430, 32, 14, 14); g.fillStyle = '#3d6bff'; g.fillRect(434, 36, 6, 6);
      });
      group(RIGHT, () => {
        for (const sy of [70, 120]) { shelf(g, 470, sy, 168, '#7a4e2a'); }
        crate(g, 480, 44, 26, 26, '#8a5a30'); crate(g, 512, 50, 20, 20, '#7a4e2a'); barrel(g, 560, 40, 22, 30); barrel(g, 590, 44, 20, 26);
        crate(g, 480, 94, 30, 26, '#7a4e2a'); for (let i = 0; i < 6; i++) bottle(g, 520 + i * 18, 120, ['#c0402a', '#3d8bff', '#ffc531'][i % 3], R);
        barrel(g, 470, 186, 30, 40); crate(g, 506, 196, 34, 30, '#8a5a30'); crate(g, 546, 206, 24, 20, '#7a4e2a'); barrel(g, 580, 180, 30, 46);
      });
      // wide screens: more stock in the gaps between the groups
      if (MID >= 45) { const gx = Math.round(201 + MID / 2) - 40; group(gx - 160, () => { for (const sy of [70, 120]) shelf(g, 160, sy, 80, '#7a4e2a'); crate(g, 170, 196, 28, 26, '#8a5a30'); barrel(g, 204, 186, 26, 36); }); }
      if (MID >= 56) { const gx2 = Math.round((454 + MID + 470 + RIGHT) / 2) - 32; group(gx2 - 400, () => { shelf(g, 400, 220, 64, '#7a4e2a'); crate(g, 404, 196, 26, 24, '#7a4e2a'); barrel(g, 436, 180, 24, 40); }); }
      counter(g, false, W, H);
    } else {
      // velvet drapes, gold trim, arcane emporium
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a1036'); gr.addColorStop(1, '#12061c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 12) { const t = Math.sin(x * 0.52) * 0.5 + 0.5; g.fillStyle = mix('#3a1048', '#6a1e5a', t); g.fillRect(x, 0, 12, H); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 9, 0, 3, H); g.fillStyle = 'rgba(255,180,255,0.07)'; g.fillRect(x + 2, 0, 2, H); }
      // sigil glow on the back wall
      group(MID, () => {
        g.strokeStyle = 'rgba(200,140,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(392, 120, 70, 0, 7); g.stroke(); g.beginPath(); g.arc(392, 120, 54, 0, 7); g.stroke();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(392 + Math.cos(a) * 54, 120 + Math.sin(a) * 54); g.lineTo(392 + Math.cos(a + 2.4) * 54, 120 + Math.sin(a + 2.4) * 54); g.stroke(); }
      });
      // gold valance with tassels
      g.fillStyle = '#120a06'; g.fillRect(0, 0, W, 18); g.fillStyle = '#8a1e3a'; g.fillRect(0, 0, W, 14);
      for (let x = 0; x < W; x += 20) { g.fillStyle = '#8a1e3a'; g.beginPath(); g.arc(x + 10, 14, 10, 0, Math.PI); g.fill(); g.fillStyle = '#e0b04a'; g.fillRect(x + 9, 22, 2, 6); g.fillRect(x + 8, 27, 4, 3); }
      g.fillStyle = '#e0b04a'; g.fillRect(0, 12, W, 2); g.fillStyle = '#fff0a0'; g.fillRect(0, 12, W, 1);
      // crystal display shelves
      for (const sy of [80, 140, 200]) { shelf(g, 4, sy, 146, '#4a2a3a'); for (let i = 0; i < 6; i++) { const cx = 14 + i * 22, hh = 8 + ((R() * 10) | 0), col = ['#8a6ad8', '#3dc8ff', '#ff5a9a', '#7dff8a'][i % 4]; g.fillStyle = '#120a06'; g.beginPath(); g.moveTo(cx, sy - hh - 2); g.lineTo(cx + 5, sy); g.lineTo(cx - 5, sy); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(cx, sy - hh); g.lineTo(cx + 3.5, sy - 1); g.lineTo(cx - 3.5, sy - 1); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(cx - 1, sy - hh + 3, 1, 3); } }
      group(RIGHT, () => { for (const sy of [80, 140, 200]) { shelf(g, 488, sy, 150, '#4a2a3a'); for (let i = 0; i < 5; i++) bottle(g, 496 + i * 28, sy, ['#b04dff', '#ffc531', '#ff3d5e'][i % 3], R); } });
      counter(g, true, W, H);
    }
    // vignette
    const vg = g.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 420 * Math.max(1, W / 640)); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    for (const lx of shopLanterns(elite, W)) lanternAt(g, lx, elite ? 40 : 44, !!elite);
    return c;
  }
  const motes = Array.from({ length: 36 }, (_, i) => ({ x: (i * 97) % 900, y: (i * 53) % 400, s: 0.4 + ((i * 37) % 10) / 14 }));
  G.Skin.shopBackdrop = (c, t, elite) => {
    const W = Math.ceil(G.W), H = Math.ceil(G.H);
    c.drawImage(memo((elite ? 'shopE' : 'shopN') + W + 'x' + H, () => shopTex(!!elite, W, H)), 0, 0);
    // flickering lantern light + floating dust motes
    const L = shopLanterns(elite, W), ly = elite ? 40 : 44;
    c.save(); c.globalCompositeOperation = 'lighter';
    L.forEach((lx, i) => { const f = 0.12 + Math.sin(t * 7 + i * 2.1) * 0.025 + Math.sin(t * 13.3 + i) * 0.015, gr = c.createRadialGradient(lx, ly, 2, lx, ly, 70);
      gr.addColorStop(0, elite ? `rgba(255,190,255,${f})` : `rgba(255,200,110,${f})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(lx - 70, ly - 70, 140, 140); });
    c.restore();
    c.fillStyle = elite ? 'rgba(240,200,255,0.5)' : 'rgba(255,230,170,0.45)';
    const MH = H - 80;
    for (const m of motes) { const x = (m.x + t * 6 * m.s) % W, y = (m.y + Math.sin(t * 0.7 + m.x) * 8 + MH) % MH; c.fillRect(x | 0, y | 0, 1, 1); }
  };

  // ---------- crossroads / camp scene for the map screen ----------
  const SCENES = [
    { sky: ['#6aa8d8', '#bfe0e8'], far: '#5a7a8a', mid: '#2e5a36', near: '#3d7a32', ground: ['#5d9b3a', '#3e7a2a'], road: '#9a7448', tree: 'oak', fx: 'leaves', sun: '#fff4c0' },
    { sky: ['#8aa8c8', '#dde8f0'], far: '#a8b8c8', mid: '#4a6a6a', near: '#2f5a46', ground: ['#e8f0f6', '#c4d4e0'], road: '#8a8f98', tree: 'pine', fx: 'snow', sun: '#ffffff' },
    { sky: ['#3a1a14', '#a8442a'], far: '#4a2a24', mid: '#2a1a16', near: '#3a2a22', ground: ['#6b5a4c', '#4a3a2e'], road: '#3a2e26', tree: 'dead', fx: 'embers', sun: '#ff7a2a', lava: '#ff6a1a' },
    { cave: true, sky: ['#0c0e14', '#22283a'], far: '#2a3040', mid: '#1a1e28', near: '#2a2e3a', ground: ['#4a4f5c', '#34384a'], road: '#2a2626', tree: 'shroom', fx: 'drips', glow: '#6ab0ff' },
    { cave: true, sky: ['#0e1a26', '#3a5a78'], far: '#5a7a98', mid: '#2a4258', near: '#4a6a88', ground: ['#a8c8dc', '#7598b0'], road: '#5a6a7a', tree: 'icicle', fx: 'snow', glow: '#9fe8ff' },
    { cave: true, sky: ['#120806', '#3a120a'], far: '#3a1a14', mid: '#24100c', near: '#3a2420', ground: ['#3d2c2a', '#2a1e1c'], road: '#1e1412', tree: 'dead', fx: 'embers', glow: '#ff7a1a', lava: '#ff7a1a' },
    { sky: ['#2a0604', '#a82a14'], far: '#4a1410', mid: '#2a0a08', near: '#4a1a12', ground: ['#7a3a2c', '#54281c'], road: '#3a1810', tree: 'dead', fx: 'embers', sun: '#ff4a1a', lava: '#ff4a10' },
    { sky: ['#14081a', '#4a2a5a'], far: '#3a2a4a', mid: '#20142a', near: '#3a2a42', ground: ['#4a3550', '#33243a'], road: '#241828', tree: 'dead', fx: 'wisps', sun: '#b0ffd0', river: '#3b8f5a' },
    { sky: ['#1a0302', '#6a1408'], far: '#3a0a06', mid: '#200604', near: '#3a100c', ground: ['#5a2420', '#3a1612'], road: '#200a08', tree: 'dead', fx: 'embers', sun: '#ff3a10', lava: '#ff4a10', citadel: true },
  ];
  function ridge(g, y0, amp, col, seed, jag, w = 640, h = 360, sx = 1) { // far mountains / hills silhouette (y0 in screen px)
    const R = A.rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
    let y = y0; for (let x = 0; x <= w; x += 4) { y += (R() - 0.5) * jag; y += (y0 - y) * 0.06; const xd = x / sx, peak = Math.sin(xd * 0.012 + seed) * amp + Math.sin(xd * 0.031 + seed * 2) * amp * 0.4; g.lineTo(x, Math.round(y - Math.abs(peak))); }
    g.lineTo(w, h); g.closePath(); g.fill();
  }
  function treeSil(g, type, x, y, s, col, hi) { // small landscape tree silhouettes
    s = Math.max(0.4, s);
    if (type === 'pine' || type === 'icicle') { const h = 22 * s; g.fillStyle = col; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + 7 * s, y); g.lineTo(x - 7 * s, y); g.fill(); if (hi) { g.fillStyle = hi; g.fillRect(x - 1, y - h + 3, 1, h * 0.5); g.fillRect(x - 4 * s, y - h * 0.4, 3 * s, 1); } return; }
    if (type === 'dead') { g.strokeStyle = col; g.lineWidth = Math.max(1, 2 * s); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 18 * s); g.moveTo(x, y - 10 * s); g.lineTo(x - 6 * s, y - 16 * s); g.moveTo(x, y - 13 * s); g.lineTo(x + 6 * s, y - 20 * s); g.stroke(); return; }
    if (type === 'shroom') { g.fillStyle = col; g.fillRect(x - 1, y - 12 * s, 2 * s, 12 * s); g.beginPath(); g.ellipse(x, y - 12 * s, 7 * s, 4 * s, 0, Math.PI, 0); g.fill(); if (hi) { g.fillStyle = hi; g.fillRect(x - 3 * s, y - 14 * s, 1, 1); g.fillRect(x + 2 * s, y - 13 * s, 1, 1); } return; }
    g.fillStyle = col; g.fillRect(x - 1, y - 8 * s, 2 * s, 8 * s); g.beginPath(); g.arc(x, y - 12 * s, 7 * s, 0, 7); g.arc(x - 5 * s, y - 9 * s, 5 * s, 0, 7); g.arc(x + 5 * s, y - 9 * s, 5 * s, 0, 7); g.fill();
    if (hi) { g.fillStyle = hi; g.beginPath(); g.arc(x - 2 * s, y - 15 * s, 3 * s, 0, 7); g.fill(); }
  }
  function tent(g, x, y, w, h, col) {
    g.fillStyle = '#120a06'; g.beginPath(); g.moveTo(x - 1, y + 1); g.lineTo(x + w / 2, y - h - 2); g.lineTo(x + w + 1, y + 1); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, y - h); g.lineTo(x + w, y); g.fill();
    g.fillStyle = shade(col, -0.3); g.beginPath(); g.moveTo(x + w / 2, y - h); g.lineTo(x + w, y); g.lineTo(x + w * 0.62, y); g.fill();
    g.fillStyle = shade(col, 0.25); g.fillRect(x + w / 2 - 1, y - h + 2, 1, h * 0.6);
    g.fillStyle = '#1a1008'; g.beginPath(); g.moveTo(x + w * 0.42, y); g.lineTo(x + w / 2, y - h * 0.45); g.lineTo(x + w * 0.58, y); g.fill();
    g.fillStyle = '#4a3020'; g.fillRect(x + w / 2, y - h - 4, 1, 4);
  }
  function figure(g, x, y, col, seed) { // tiny idle soldier silhouette
    g.fillStyle = '#120a06'; g.fillRect(x - 2, y - 8, 5, 9);
    g.fillStyle = col; g.fillRect(x - 1, y - 5, 3, 4); g.fillStyle = '#e0a07a'; g.fillRect(x - 1, y - 7, 3, 2); g.fillStyle = '#3a2a1e'; g.fillRect(x - 1, y - 1, 1, 2); g.fillRect(x + 1, y - 1, 1, 2);
    if (seed % 2) { g.fillStyle = '#c8ccd4'; g.fillRect(x + 2, y - 9, 1, 7); }
  }
  // Drawn for any screen size. Big shapes (sky, ridges, ground, roads, rivers) are laid out in a 640x360 design space
  // and mapped onto the screen; small objects keep their pixel size and are only moved (the camp stays bottom-left,
  // the crossroads in the middle, the far scenery along the horizon), so nothing is stretched.
  function mapLayout(W, H) {
    const sx = W / 640, h0 = Math.round(196 + (H - 360) * 0.35);
    const X = (x) => Math.round(x * sx), Y = (y) => Math.round(y <= 196 ? (y * h0) / 196 : h0 + ((y - 196) * (H - h0)) / 164);
    return { sx, h0, X, Y, CAMPY: H - 360 };
  }
  function mapTex(bi, W, H) {
    const S = SCENES[bi] || SCENES[0], [c, g] = mk(W, H), R = A.rng(400 + bi * 31), { sx, X, Y, CAMPY } = mapLayout(W, H);
    const shift = (cx, cy, fn) => { g.save(); g.translate(X(cx) - cx, Y(cy) - cy); fn(); g.restore(); }; // keep a group's own layout, move it to where (cx, cy) maps
    const camp = (fn) => { g.save(); g.translate(0, CAMPY); fn(); g.restore(); }; // camp hugs the bottom-left corner
    const lineM = (pts) => pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    // sky or cave ceiling
    const sg = g.createLinearGradient(0, 0, 0, Y(200)); sg.addColorStop(0, S.sky[0]); sg.addColorStop(1, S.sky[1]); g.fillStyle = sg; g.fillRect(0, 0, W, H);
    if (S.sun && !S.cave) shift(520, 46, () => { const sx0 = 520, sy = 46; const gl = g.createRadialGradient(sx0, sy, 2, sx0, sy, 60); gl.addColorStop(0, rgba(S.sun, 0.7)); gl.addColorStop(1, rgba(S.sun, 0)); g.fillStyle = gl; g.fillRect(sx0 - 60, sy - 60, 120, 120); g.fillStyle = S.sun; g.beginPath(); g.arc(sx0, sy, 10, 0, 7); g.fill(); });
    if (!S.cave) for (let i = 0; i < Math.round(6 * sx); i++) { const cx = R() * W, cy = Y(20 + R() * 70), w = 30 + R() * 50; g.fillStyle = rgba('#ffffff', bi === 0 || bi === 1 ? 0.35 : 0.08); g.beginPath(); g.ellipse(cx, cy, w, 6, 0, 0, 7); g.ellipse(cx + w * 0.3, cy - 4, w * 0.5, 6, 0, 0, 7); g.fill(); }
    // far and mid ranges
    ridge(g, Y(150), S.cave ? 40 : 46, mix(S.far, S.sky[1], 0.35), bi * 7 + 1, 3, W, H, sx);
    if (S.citadel) shift(315, 150, () => { g.fillStyle = '#120404'; for (const [x, w, h] of [[300, 40, 70], [286, 10, 90], [334, 10, 96], [312, 14, 110]]) { g.fillRect(x, 150 - h, w, h); g.beginPath(); g.moveTo(x - 2, 150 - h); g.lineTo(x + w / 2, 140 - h - 14); g.lineTo(x + w + 2, 150 - h); g.fill(); } g.fillStyle = '#ff5a1a'; for (let i = 0; i < 10; i++) g.fillRect(292 + R() * 50, 60 + R() * 80, 2, 2); });
    if (S.lava && !S.cave) shift(160, 160, () => { g.fillStyle = '#2a0a06'; g.beginPath(); g.moveTo(80, 160); g.lineTo(150, 70); g.lineTo(168, 72); g.lineTo(240, 160); g.fill(); g.fillStyle = S.lava; g.fillRect(152, 70, 14, 4); for (let y = 74; y < 150; y += 4) g.fillRect(156 + Math.sin(y * 0.2) * 4, y, 3, 4); });
    ridge(g, Y(172), 28, mix(S.mid, S.far, 0.3), bi * 7 + 2, 4, W, H, sx);
    // cave ceiling with stalactites
    if (S.cave) { g.fillStyle = '#08080c'; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= W; x += 10) g.lineTo(x, 18 + Math.sin((x / sx) * 0.05 + bi) * 8 + R() * 6); g.lineTo(W, 0); g.fill();
      for (let i = 0; i < Math.round(26 * sx); i++) { const x = R() * W, h = 10 + R() * 34; g.fillStyle = mix(S.far, '#000000', 0.5); g.beginPath(); g.moveTo(x - 5, 18); g.lineTo(x, 18 + h); g.lineTo(x + 5, 18); g.fill(); }
      for (let i = 0; i < Math.round(40 * sx); i++) { g.fillStyle = rgba(S.glow, 0.7); g.fillRect(R() * W, Y(30 + R() * 140), 1, 1); } }
    // distant tree line
    for (let row = 0; row < 3; row++) { const y0 = Y(176 + row * 9), s = 0.55 + row * 0.18, col = mix(S.mid, S.sky[1], 0.4 - row * 0.15);
      for (let x = -10; x < W + 10; x += 7 + R() * 9) treeSil(g, S.tree, x, y0 + R() * 4, s, col, row === 2 ? mix(col, '#ffffff', 0.15) : null); }
    // ground plane
    const gy = Y(196), gg = g.createLinearGradient(0, gy, 0, H); gg.addColorStop(0, mix(S.ground[0], S.sky[1], 0.25)); gg.addColorStop(1, S.ground[1]); g.fillStyle = gg; g.fillRect(0, gy, W, H - gy);
    for (let i = 0, n = Math.round(1400 * sx * (H - gy) / 164); i < n; i++) { const x = R() * W, y = Y(198 + Math.pow(R(), 0.8) * 162); g.fillStyle = R() < 0.5 ? shade(S.ground[0], -0.15) : shade(S.ground[0], 0.12); g.fillRect(x | 0, y | 0, 1 + (y > H - 60 ? 1 : 0), 1); }
    if (S.river) { g.fillStyle = S.river; g.beginPath(); g.moveTo(X(0), Y(230)); g.bezierCurveTo(X(200), Y(210), X(300), Y(260), X(640), Y(236)); g.lineTo(X(640), Y(246)); g.bezierCurveTo(X(300), Y(270), X(200), Y(222), X(0), Y(242)); g.fill(); }
    if (S.lava && S.cave) { g.fillStyle = S.lava; g.beginPath(); g.moveTo(X(640), Y(220)); g.bezierCurveTo(X(500), Y(240), X(560), Y(300), X(420), Y(360)); g.lineTo(X(440), Y(360)); g.bezierCurveTo(X(580), Y(300), X(520), Y(244), X(640), Y(230)); g.fill(); }
    // roads: the trail we came down (left edge) reaches camp, then the crossroads splits north / east / south-east
    const road = (pts, w0, w1) => { pts = pts.map(([x, y]) => [X(x), Y(y)]); for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], n = Math.max(24, Math.round(Math.hypot(x2 - x1, y2 - y1) / 4)); for (let k = 0; k <= n; k++) { const t = k / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, w = w0 + (w1 - w0) * ((i + t) / (pts.length - 1)); g.fillStyle = shade(S.road, -0.25); g.beginPath(); g.ellipse(x, y, w + 1, w * 0.45 + 1, 0, 0, 7); g.fill(); g.fillStyle = S.road; g.beginPath(); g.ellipse(x, y, w, w * 0.45, 0, 0, 7); g.fill(); } } };
    road([[22, 200], [30, 250], [40, 300], [90, 336]], 3, 11);
    road([[90, 336], [210, 346], [330, 340]], 12, 13);
    road([[330, 340], [450, 330], [580, 312], [614, 262], [626, 200]], 13, 3);
    road([[330, 340], [330, 300], [326, 240], [322, 196]], 12, 3);
    road([[330, 340], [470, 352], [560, 366]], 12, 15);
    for (let i = 0, n = Math.round(260 * sx * (H - gy) / 164); i < n; i++) { const x = R() * W, y = Y(200 + R() * 160); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x | 0, y | 0, 2, 1); }
    // signpost at the crossroads
    shift(368, 330, () => {
      g.fillStyle = '#120a06'; g.fillRect(366, 304, 5, 46); g.fillStyle = '#6a4426'; g.fillRect(367, 305, 3, 44);
      const arrow = (y, dir, len, col) => { const x0 = 369; g.fillStyle = '#120a06'; g.beginPath(); g.moveTo(x0, y - 4); g.lineTo(x0 + dir * len, y - 4); g.lineTo(x0 + dir * (len + 6), y); g.lineTo(x0 + dir * len, y + 4); g.lineTo(x0, y + 4); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(x0, y - 3); g.lineTo(x0 + dir * len, y - 3); g.lineTo(x0 + dir * (len + 4), y); g.lineTo(x0 + dir * len, y + 3); g.lineTo(x0, y + 3); g.fill(); g.fillStyle = shade(col, 0.3); g.fillRect(Math.min(x0, x0 + dir * len), y - 3, len, 1); };
      arrow(312, 1, 22, '#9a6a3a'); arrow(322, -1, 20, '#8a5a30'); arrow(332, 1, 16, '#a87a48');
    });
    // our camp in the bottom-left corner: palisade, banner, tents, campfire, soldiers, supplies
    const stake = bi === 6 || bi === 7 || bi === 8 ? '#d8ccb0' : '#7a4e2a', snowy = bi === 1 || bi === 4;
    camp(() => {
      for (let x = 0; x < 232; x += 6) { const h = 16 + (x % 12 ? 3 : 0), by = 322 - Math.max(0, (x - 150) * 0.12); g.fillStyle = '#120a06'; g.fillRect(x, by - h - 1, 5, h + 2); g.fillStyle = stake; g.fillRect(x + 1, by - h, 3, h); g.fillStyle = snowy ? '#f0f6fa' : shade(stake, 0.3); g.fillRect(x + 1, by - h, 3, 2); g.fillRect(x + 2, by - h - 2, 1, 2); }
      g.fillStyle = '#120a06'; g.fillRect(34, 226, 3, 100); g.fillStyle = '#4a3020'; g.fillRect(35, 227, 1, 98);
      g.fillStyle = '#120a06'; g.fillRect(36, 228, 22, 16); g.fillStyle = '#3d6bff'; g.fillRect(37, 229, 20, 14); g.fillStyle = '#ffc531'; g.fillRect(43, 232, 8, 8);
      const tc = bi >= 6 ? '#6a1a1a' : bi === 2 || bi === 5 ? '#4a3a32' : '#c8b890';
      tent(g, 6, 356, 46, 32, tc); tent(g, 160, 354, 40, 28, shade(tc, -0.1)); tent(g, 206, 358, 32, 22, shade(tc, 0.05));
      if (snowy) { g.fillStyle = '#f4f8fc'; g.fillRect(22, 326, 14, 3); g.fillRect(174, 328, 12, 2); }
      g.fillStyle = '#3a2a1e'; g.fillRect(90, 344, 22, 4); g.fillStyle = '#2a1a10'; g.fillRect(92, 342, 6, 3); g.fillRect(104, 342, 6, 3); // campfire logs
      const fig = ['#5a7bb0', '#c0402a', '#3f8a5a', '#9aa8b6', '#7a5a3a'];
      [[76, 352], [124, 352], [82, 336], [118, 338], [140, 346], [62, 344]].forEach(([fx, fy], i) => figure(g, fx, fy, fig[i % fig.length], i));
      crate(g, 128, 312, 12, 10, '#8a5a30'); crate(g, 142, 316, 10, 8, '#7a4e2a'); barrel(g, 64, 306, 9, 12);
    });
    // near framing foliage / rocks (depth) along the very bottom and edges
    for (let i = 0; i < Math.round(20 * Math.max(1, sx)); i++) { const left = R() < 0.45, x = left ? R() * 60 : W - 68 + R() * 68, y = left ? Y(196 + R() * 26) : Y(210 + R() * 150); treeSil(g, S.tree, x, y, 0.9 + (y - Y(210)) / 90, mix(S.near, '#000000', 0.1), mix(S.near, '#ffffff', 0.12)); }
    for (let i = 0; i < Math.round(14 * sx); i++) { const x = X(250) + R() * (W - X(250)), y = H - 12 + R() * 14; g.fillStyle = shade(S.near, -0.2); g.beginPath(); g.ellipse(x, y, 10 + R() * 12, 5 + R() * 4, 0, 0, 7); g.fill(); g.fillStyle = shade(S.near, 0.15); g.fillRect(x - 4, y - 4, 4, 1); }
    // soft vignette
    const vg = g.createRadialGradient(W / 2, Y(200), 160 * sx, W / 2, Y(200), 420 * sx); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    return c;
  }
  const parts = Array.from({ length: 90 }, (_, i) => ({ x: (i * 131) % 900, y: (i * 71) % 480, s: 0.5 + ((i * 29) % 10) / 10, p: (i * 0.73) % 6.28 }));
  G.Skin.mapBackdrop = (c, bi, t) => {
    bi = G.landOf(Math.max(0, Math.min(8, bi | 0))); const S = SCENES[bi];
    const W = Math.ceil(G.W), H = Math.ceil(G.H), L = mapLayout(W, H);
    c.drawImage(memo('map' + bi + ':' + W + 'x' + H, () => mapTex(bi, W, H)), 0, 0);
    // campfire flicker, glow and smoke
    const fx = 101, fy = 342 + L.CAMPY, k = (t * 10) | 0;
    c.save(); c.globalCompositeOperation = 'lighter';
    const gl = c.createRadialGradient(fx, fy, 2, fx, fy, 44 + Math.sin(t * 9) * 3); gl.addColorStop(0, 'rgba(255,170,70,0.35)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.fillRect(fx - 50, fy - 50, 100, 100);
    if (S.lava) { const lx = L.X(160), ly = L.Y(120), lg = c.createRadialGradient(lx, ly, 4, lx, ly, 140); lg.addColorStop(0, `rgba(255,90,20,${0.12 + Math.sin(t * 2) * 0.04})`); lg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = lg; c.fillRect(lx - 140, 0, 300, ly + 140); }
    c.restore();
    for (let i = 0; i < 5; i++) { const h = 4 + ((k + i * 3) % 5), x = fx - 6 + i * 3; c.fillStyle = i % 2 ? '#ff6a1a' : '#ffc040'; c.fillRect(x, fy - h, 2, h); }
    c.fillStyle = '#fff0a0'; c.fillRect(fx - 1, fy - 3, 2, 2);
    for (let i = 0; i < 6; i++) { const p = ((t * 0.35 + i / 6) % 1), x = fx + Math.sin(p * 6 + i) * 6 + p * 10, y = fy - 8 - p * 70; c.fillStyle = `rgba(60,56,56,${0.45 * (1 - p)})`; const s = 2 + p * 5; c.fillRect(x - s / 2, y - s / 2, s, s); }
    // banner wave
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(37 + ((t * 8) % 18), 229 + L.CAMPY, 2, 14);
    // biome ambience
    const wy = L.Y(180);
    for (const q of parts) {
      let x, y;
      if (S.fx === 'snow') { x = (q.x + Math.sin(t + q.p) * 10 + t * 8 * q.s) % W; y = (q.y + t * 18 * q.s) % H; c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(x | 0, y | 0, q.s > 1 ? 2 : 1, q.s > 1 ? 2 : 1); }
      else if (S.fx === 'embers') { x = (q.x + Math.sin(t * 1.3 + q.p) * 12) % W; y = H - ((q.y + t * 22 * q.s) % H); c.fillStyle = q.s > 1 ? 'rgba(255,200,80,0.85)' : 'rgba(255,110,30,0.75)'; c.fillRect(x | 0, y | 0, 1, 1); }
      else if (S.fx === 'leaves') { if (q.s > 1.1) { x = (q.x + t * 14 * q.s) % W; y = (q.y + t * 10 + Math.sin(t * 2 + q.p) * 6) % H; c.fillStyle = ['#c8642a', '#e8b040', '#6aa83a'][(q.x | 0) % 3]; c.fillRect(x | 0, y | 0, 2, 1); } else if (q.s < 0.7) { x = q.x % W + Math.sin(t * 0.8 + q.p) * 14; y = L.Y(200) + (q.y % Math.max(20, H - L.Y(200) - 10)) + Math.cos(t + q.p) * 6; c.fillStyle = `rgba(220,255,140,${0.4 + Math.sin(t * 4 + q.p) * 0.4})`; c.fillRect(x | 0, y | 0, 1, 1); } }
      else if (S.fx === 'drips') { if (q.s > 0.9) { x = q.x % W; y = 30 + ((q.y + t * 60 * q.s) % (H - 60)); c.fillStyle = 'rgba(150,200,255,0.6)'; c.fillRect(x | 0, y | 0, 1, 2); } }
      else if (S.fx === 'wisps') { x = (q.x + Math.sin(t * 0.6 + q.p) * 20) % W; y = wy + (q.y % (H - wy)) + Math.sin(t + q.p) * 8; c.fillStyle = `rgba(160,255,200,${0.25 + Math.sin(t * 3 + q.p) * 0.2})`; c.fillRect(x | 0, y | 0, 2, 2); }
    }
  };
})();
