// ===== WARCAMP — procedural pixel art =====
// Every sprite is drawn with simple shapes at native pixel size, then post-processed:
// hard alpha, top-left rim light, bottom-right shade, texture noise and a dark outline.
G.SCALE = 1.35;
// v0.9.16: the biggest creatures are drawn a notch smaller so a field of them isn't a wall of sprites. Each family's
// generator multiplies its own drawing scale by this (art re-rendered at the new size, not shrunk bitmaps), and a unit's
// footprint (rad, footprints) follows the same factor. Graduated by how big the tier was: ~10% for a hill-giant-plus
// sized body up to ~23% for an adult dragon, a Balor or a final boss; units below about a hill giant are untouched.
G.ART_SHRINK = {
  miasmar: [0.77, 0.77, 0.77], miasmar2: [0.77, 0.77, 0.77],
  dragon_red: [1, 0.87, 0.77],
  dragon_blue: [1, 0.88, 0.77],
  dragon_black: [1, 0.88, 0.78],
  dm_balor: [0.78, 0.78, 0.78],
  dragon_green: [1, 0.89, 0.78],
  dragon_white: [1, 0.89, 0.78],
  u_skel_dragon: [0.84, 0.82, 0.81],
  goblin_mech: [0.85, 0.84, 0.82],
  dragon_turtle: [0.88, 0.85, 0.82],
  beast_spiderqueen: [0.88, 0.86, 0.84],
  elf_roc: [0.9, 0.87, 0.85],
  wyvern_rider: [0.92, 0.88, 0.85],
  hydra: [1, 0.96, 0.94],
  wyvern: [0.93, 0.89, 0.87],
  gi_storm_giant: [0.9, 0.89, 0.88],
  cel_solar: [0.89, 0.89, 0.89],
  goblin_blimp: [0.9, 0.89, 0.89],
  beast_chimera: [0.94, 0.91, 0.89],
  dm_cerberus: [0.89, 0.89, 0.89],
  dm_pitfiend: [0.89, 0.89, 0.89],
  cel_phoenix: [1, 0.95, 0.9],
  gi_frost_giant: [0.97, 0.93, 0.9],
  war_elephant: [0.94, 0.91, 0.9],
  cel_broodwyrm: [0.97, 0.93, 0.9],
  beast_scorpion: [0.96, 0.93, 0.9],
  beast_wurm: [0.91, 0.91, 0.91],
  gi_fire_giant: [0.96, 0.94, 0.91],
  beast_ape: [0.98, 0.95, 0.92],
  colossus: [0.96, 0.94, 0.93],
  ent: [0.98, 0.95, 0.93],
  beast_yeti: [1, 0.99, 0.94],
  u_lich: [0.9, 0.9, 0.9] // v0.9.17: the Lich a little smaller
  // (drake_rider left at full size: 3–6% bought nothing, and at 0.94 its ragdoll split at the neck)
};
G.artScale = (key, tier) => { const f = G.ART_SHRINK[key]; return f ? f[Math.max(1, Math.min(3, tier | 0 || 1)) - 1] : 1; };
// Room around a sprite, in canvas pixels [left, top, right, bottom], so no pose runs off its frame (a wing on the
// downstroke, a tail tip, a lunging snout, an axe at the top of its swing). One pad per key (or one per tier), the same
// for every frame of a set. The generator is untouched: G.Art.sprite() hands it a bigger canvas already shifted by the
// pad (its transforms, setTransform(1,0,0,1,0,0) included, still mean the old canvas), then moves the frame's anchor,
// face, neck cut, rope points and giant hand points by the same amount, so the unit stands exactly where it did.
// Measured by /home/claude/work/spritebounds/check.js; filled in below the G.Art block.
G.SPRITE_PAD = {};
// ---------- picture memory ----------
// Pictures are painted once and kept. A page may only hold so much canvas memory in all (on iPhones and iPads a few hundred MB, less on
// old ones); once it is full the browser hands out no more, and drawing fails. So every cache has a limit here:
//   G.Mem.k            the share of its full size a cache may use: 1 on a strong device, less on phones and tablets with little memory
//   G.Mem.cache(mb, n) a cache of at most mb megabytes of pictures (n of them), dropping what was asked for longest ago: get, set, clear
//   G.Mem.add(f)       f empties a cache; G.Mem.purge() empties them all (js/ui.js calls it when drawing fails: things are painted again as needed)
// G.LOW: 0 everything · 1, 2 the lighter picture for devices that can't keep up (js/ui.js, 'Graphics' in the settings)
G.LOW = 0;
G.Mem = (() => { const n = typeof navigator === 'undefined' ? {} : navigator, ios = /iP(ad|hone|od)/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1), gb = n.deviceMemory || 8, base = Math.min(ios ? 0.55 : 1, gb <= 2 ? 0.35 : gb <= 4 ? 0.6 : 1), all = [], gone = [];
  let less = 1; try { const [q, d] = JSON.parse(localStorage.getItem('warcamp_mem') || '[1,0]'); if (q > 0.2 && q < 1 && Date.now() - d < 14 * 864e5) less = q; } catch (e) { /* as ever */ } // (a phone that ran out of room for pictures keeps fewer of them for the next two weeks: less(), js/core.js)
  const px = (v) => { if (!v) return 0; if (v.getContext) return v.width * v.height; let a = 0; if (typeof v === 'object') for (const k in v) { const q = v[k]; if (q && q.getContext) a += q.width * q.height; } return a; };
  const M = { ios, base, get k() { return (G.LOW ? Math.min(base, 0.35) : base) * less; }, less() { less = Math.max(0.5, less * 0.8); try { localStorage.setItem('warcamp_mem', JSON.stringify([less, Date.now()])); } catch (e) { /* for this visit */ } }, px, add: (f) => { all.push(f); }, addGone: (f) => { gone.push(f); }, gone() { M.purge(); for (const f of gone) { try { f(); } catch (e) { /* the next one */ } } }, /* (gone: every kept picture has turned blank, js/core.js: also those that are never let go for want of room) */ purge() { for (const f of all) { try { f(); } catch (e) { /* the next one */ } } },
    cache(mb, max = 1e9) { const m = new Map(); let sum = 0; const lim = () => (mb * 1048576 / 4) * M.k, o = {
        get(k) { const e = m.get(k); if (!e) return undefined; if (sum > lim() * 0.5 || m.size > max * 0.5) { m.delete(k); m.set(k, e); } return e[0]; },
        set(k, v) { const old = m.get(k); if (old) { sum -= old[1]; m.delete(k); } const a = px(v); m.set(k, [v, a]); sum += a; for (const [q, e] of m) { if ((sum <= lim() && m.size <= max) || q === k) break; m.delete(q); sum -= e[1]; } return v; },
        clear() { m.clear(); sum = 0; }, get size() { return m.size; }, get mb() { return sum * 4 / 1048576; } }; all.push(o.clear); return o; } };
  // an old tablet that has run out of room for pictures hands out no drawing surface at all: let go of the kept ones, and ask again
  const P = typeof HTMLCanvasElement !== 'undefined' && HTMLCanvasElement.prototype; if (P && P.getContext) { const get = P.getContext; let at = -1e9; P.getContext = function (...a) { let g = get.apply(this, a); if (!g && a[0] === '2d') { const n = performance.now(); if (n - at > 1500) { at = n; M.short = (M.short || 0) + 1; M.purge(true); g = get.apply(this, a); } } return g; }; }
  // Older browsers (no roundRect yet: before Safari 16, Chrome 99) can lose the whole picture for good over one shape drawn at a place that is no
  // number: Safari then never repaints the canvas, while the game and its sound run on. There such a call is left out
  const C2 = typeof CanvasRenderingContext2D !== 'undefined' && CanvasRenderingContext2D.prototype; if (C2 && (ios || !C2.roundRect)) for (const k of ['fillRect', 'strokeRect', 'clearRect', 'drawImage', 'fillText', 'strokeText', 'translate', 'scale', 'rotate', 'transform', 'setTransform', 'moveTo', 'lineTo', 'rect', 'arc', 'ellipse', 'quadraticCurveTo', 'bezierCurveTo']) { const f = C2[k]; if (!f) continue;
    const from = k === 'drawImage' || k.endsWith('Text') ? 1 : 0; C2[k] = function (...a) { for (let i = from; i < a.length; i++) { const v = a[i]; if (typeof v === 'boolean' || (typeof v === 'object' && v)) continue; if (!isFinite(v)) return; } return f.apply(this, a); }; }
  return M; })();

G.Art = (() => {
  const rng = (seed) => { if (G.Gait && G.Gait.NOW.key) seed = G.Gait.steady(seed); return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }; // (steady: a stride's steps share the standing picture's details, js/gait.js)
  let noCol = 0; const lack = (c) => { if (!noCol++ && G.fault) G.fault(new Error('no colour: ' + String(c)), 'a picture'); return '#6a6470'; }; // (a colour that isn't one: grey, and who asked goes into the list of slow frames and errors; it used to end the whole picture. Seen once in some hundred replays)
  const hex = (c) => { if (typeof c !== 'string') c = lack(c); const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  // While a unit is being painted (UNIT) every lighter or darker tone of a colour is the hydra's: shadows sink toward violet, lights warm toward cream
  let UNIT = 0; const unitDo = (fn) => { UNIT++; try { return fn(); } finally { UNIT--; } }, TONED = new Map();
  const shade = (c, f) => { if (!UNIT) return shade0(c, f); let m = TONED.get(c); if (!m) { if (TONED.size > 6000) TONED.clear(); TONED.set(c, (m = new Map())); } let v = m.get(f); if (v === undefined) { v = shade0(c, f); const [r, g, b] = hex(v), t = f < 0 ? Math.min(0.3, -f * 0.5) : Math.min(0.3, f * 0.58), q = f < 0 ? [31, 16, 56] : [255, 240, 192]; v = '#' + [r, g, b].map((x, i) => Math.round(x + (q[i] - x) * t).toString(16).padStart(2, '0')).join(''); m.set(f, v); } return v; };
  const shade0 = (c, f) => { const [r, g, b] = hex(c); const k = (v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
    return '#' + [k(r), k(g), k(b)].map((v) => v.toString(16).padStart(2, '0')).join(''); };

  // PADNOW: the pad of the generator now running (sprite() sets it). The first canvas it asks for, and every later one of
  // the same size (its layers), comes back bigger; c._pad = [left, top, w, h] (h, w: the size asked for).
  let PADNOW = null;
  const CP = typeof CanvasRenderingContext2D !== 'undefined' ? CanvasRenderingContext2D.prototype : null;
  function padCtx(g, l, t) {
    g.translate(l, t);
    g.setTransform = function (a, b, c, d, e, f) { if (a && typeof a === 'object') return CP.setTransform.call(this, a.a, a.b, a.c, a.d, a.e + l, a.f + t); return CP.setTransform.call(this, a, b, c, d, e + l, f + t); };
    g.resetTransform = function () { return CP.setTransform.call(this, 1, 0, 0, 1, l, t); };
    g.getTransform = function () { const m = CP.getTransform.call(this); m.e -= l; m.f -= t; return m; };
    g.drawImage = function (img, ...a) { // a padded layer lands where its unpadded self would have, padding and all
      const p = img && img._pad; if (!p) return CP.drawImage.call(this, img, ...a);
      if (a.length === 2) return CP.drawImage.call(this, img, a[0] - p[0], a[1] - p[1]);
      if (a.length === 4) { const sx = a[2] / p[2], sy = a[3] / p[3]; return CP.drawImage.call(this, img, a[0] - p[0] * sx, a[1] - p[1] * sy, img.width * sx, img.height * sy); }
      return CP.drawImage.call(this, img, a[0] + p[0], a[1] + p[1], a[2], a[3], a[4], a[5], a[6], a[7]); };
  }
  function canvas(w, h) {
    const P0 = PADNOW, pad = P0 && CP && (P0.w < 0 || (P0.w === w && P0.h === h)) ? P0.p : null;
    if (pad && P0.w < 0) { P0.w = w; P0.h = h; }
    const c = document.createElement('canvas'); c.width = w + (pad ? pad[0] + pad[2] : 0); c.height = h + (pad ? pad[1] + pad[3] : 0);
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false;
    if (pad) { padCtx(g, pad[0], pad[1]); c._pad = [pad[0], pad[1], w, h]; }
    return [c, g]; }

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

  // ---------- layers for the turning system ----------
  // A generator says what it is about to draw: part(g, 'legF'), part(g, 'body'), part(g, 'wingN', { root: [x, y] }) … Everything
  // painted on that canvas until the next part() is that layer. It costs nothing in normal drawing (REC is null): a frame is
  // drawn a second time, recording, only when it is first seen from another heading. A layer built on a canvas of its own
  // and stamped on is fine (call part() on the main canvas first); partsFrom(g, src, dx, dy) brings the marks of a whole
  // sub-figure along (a rider or a mount with its own parts), dx / dy: where src was stamped, in canvas pixels.
  let REC = null;
  const snapPx = (c) => new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer.slice(0));
  const recOf = (c) => { let r = REC.get(c); if (!r) REC.set(c, (r = { last: new Uint32Array(c.width * c.height), lay: [], cur: { name: 'body', o: {} } })); return r; };
  function closePart(r, c) { const now = snapPx(c); if (r.cur) { const px = new Uint32Array(now.length); let any = 0; for (let i = 0; i < now.length; i++) if (now[i] !== r.last[i] && (now[i] >>> 24) > 60) { px[i] = now[i]; any = 1; } if (any) r.lay.push({ name: r.cur.name, o: r.cur.o, px }); } r.last = now; r.cur = null; }
  function part(g, name, o) { if (!REC) return; const c = g.canvas, r = recOf(c); closePart(r, c); const q = Object.assign({}, o);
    if (q.root && CP) { const m = CP.getTransform.call(g); q.root = [m.a * q.root[0] + m.c * q.root[1] + m.e, m.b * q.root[0] + m.d * q.root[1] + m.f]; }
    r.cur = name ? { name, o: q } : null; r.marked = true; }
  function partsFrom(g, src, dx = 0, dy = 0) { if (!REC) return; const s = REC.get(src), c = g.canvas, r = recOf(c); if (!s) return; if (s.cur) closePart(s, src); closePart(r, c);
    r.marked = r.marked || s.marked; dx = Math.round(dx); dy = Math.round(dy); for (const l of s.lay) { const px = new Uint32Array(c.width * c.height); for (let y = 0; y < src.height; y++) { const Y = y + dy; if (Y < 0 || Y >= c.height) continue; for (let x = 0; x < src.width; x++) { const v = l.px[y * src.width + x], X = x + dx; if (v && X >= 0 && X < c.width) px[Y * c.width + X] = v; } }
      r.lay.push({ name: l.name, o: l.o.root ? Object.assign({}, l.o, { root: [l.o.root[0] + dx, l.o.root[1] + dy] }) : l.o, px }); } }
  // the marked layers of a finished frame (drawn again, recording), or null if its generator marks none
  function record(f) { if (!f || REC) return null; if (f._lay) return f._lay.map((l) => { const px = new Uint32Array(f.c.width * f.c.height); for (let i = 0; i < l.i.length; i++) px[l.i[i]] = l.v[i]; return { name: l.name, o: l.o, px }; });
    if (!f._src) return null; const { key, tier, pose } = f._src; REC = new Map(); REC.force = true; let r = null;
    try { const f2 = makeGen(key, tier)(Object.assign({}, pose)); const e = f2 && f2.c.width === f.c.width && f2.c.height === f.c.height && REC.get(f2.c); if (e) { if (e.cur) closePart(e, f2.c); r = e.marked ? e.lay : null; } } finally { REC = null; }
    return r; }

  // the sets a battle uses note their layers while they are first drawn (kept small: just the pixels each layer painted), so
  // nothing has to be drawn twice; frames made without (a card's portrait) are drawn again, recording, if they ever turn
  function withLayers(make) { if (REC) return make(); REC = new Map(); let f, m; try { f = make(); } finally { m = REC; REC = null; } if (!f || !f.c || f._lay) return f; const e = m.get(f.c); if (!e || !e.marked) return f;
    if (e.cur) { REC = m; try { closePart(e, f.c); } finally { REC = null; } }
    const lay = e.lay.map((l) => { let n = 0; for (let i = 0; i < l.px.length; i++) if (l.px[i]) n++; const I = new Uint32Array(n), V = new Uint32Array(n); n = 0; for (let i = 0; i < l.px.length; i++) if (l.px[i]) { I[n] = i; V[n++] = l.px[i]; } return { name: l.name, o: l.o, i: I, v: V }; });
    Object.defineProperty(f, '_lay', { value: lay, enumerable: false, writable: true }); return f; }

  // Post-process: hard alpha + rim light + shade + noise + outline
  function finish(c, opts = {}) {
    const rc = REC && REC.get(c); if (rc) closePart(rc, c);
    finish0(c, opts); if (rc) rc.last = snapPx(c); return c;
  }
  // a unit's picture: no soft edges (a colour that is only the mixture of its neighbours becomes one of them), no grain; then the
  // hydra's edges: a warm rim along the top, a darker foot, one dark line all round
  function finishU(c, opts) {
    const g = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer), n = w * h, src = new Uint32Array(n), cnt = new Map(); let any = 0;
    for (let i = 0; i < n; i++) { const v = d[i]; if ((v >>> 24) > 110) { const q = src[i] = (v | 0xff000000) >>> 0; cnt.set(q, (cnt.get(q) || 0) + 1); any = 1; } }
    if (any) { const need = Math.min(5, 2 + n / 1400), S2 = src.slice(), nb = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1], cols = [];
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const v = src[i]; if (!v || cnt.get(v) >= need) continue; cols.length = 0; for (let k = 0; k < 8; k++) { const j = i + nb[k]; if (j < 0 || j >= n || (x === 0 && (k === 0 || k === 3 || k === 5)) || (x === w - 1 && (k === 2 || k === 4 || k === 7))) continue; const q = src[j]; if (q && cnt.get(q) >= need && !cols.includes(q)) cols.push(q); }
        if (!cols.length) continue; const r = v & 255, gg = (v >>> 8) & 255, b = (v >>> 16) & 255; let best = 0, bd = 1e9; for (const q of cols) { const a = r - (q & 255), e = gg - ((q >>> 8) & 255), f = b - ((q >>> 16) & 255), dd = a * a + e * e + f * f; if (dd < bd) { bd = dd; best = q; } }
        let snap = bd < 500; if (!snap) for (let p = 0; p < cols.length && !snap; p++) for (let q = p + 1; q < cols.length; q++) { const A1 = cols[p], B1 = cols[q], ar = A1 & 255, ag = (A1 >>> 8) & 255, ab = (A1 >>> 16) & 255, br = (B1 & 255) - ar, bg = ((B1 >>> 8) & 255) - ag, bb = ((B1 >>> 16) & 255) - ab, l = br * br + bg * bg + bb * bb || 1, t = ((r - ar) * br + (gg - ag) * bg + (b - ab) * bb) / l; if (t <= 0.02 || t >= 0.98) continue; const er = r - ar - br * t, eg = gg - ag - bg * t, eb = b - ab - bb * t; if (er * er + eg * eg + eb * eb < 260) { best = t < 0.5 ? A1 : B1; snap = true; break; } }
        if (snap) S2[i] = best; }
      const ol = opts.outline === false ? 0 : (() => { const [r, gg, b] = hex(opts.outline && opts.outline !== '#140c10' ? opts.outline : '#130f16'); return ((255 << 24) | (b << 16) | (gg << 8) | r) >>> 0; })(), lift = (v, k, a, b, e) => ((255 << 24) | ((((v >>> 16) & 255) * (1 - k) + e * k) << 16) | ((((v >>> 8) & 255) * (1 - k) + b * k) << 8) | ((v & 255) * (1 - k) + a * k)) >>> 0;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const u = y > 0 ? S2[i - w] : 0, dn = y < h - 1 ? S2[i + w] : 0, l = x > 0 ? S2[i - 1] : 0, r = x < w - 1 ? S2[i + 1] : 0, v = S2[i]; if (v) d[i] = !u || (!l && !(y > 0 && x > 0 && S2[i - w - 1])) ? lift(v, 0.2, 255, 240, 200) : !dn ? lift(v, 0.22, 16, 8, 22) : v; else d[i] = ol && (u || dn || l || r) ? ol : 0; }
    } else d.fill(0);
    g.putImageData(im, 0, 0); return c;
  }
  function finish0(c, opts) {
    if (UNIT) return finishU(c, opts);
    const g = c.getContext('2d'), w = c.width, h = c.height;
    const im = g.getImageData(0, 0, w, h), d = im.data, R0 = rng(opts.seed || 7);
    // a padded sprite shades exactly as it did on its old canvas: the gradient runs over the old height, and the old area
    // keeps its own noise sequence (the pixels that used to be cut off draw from a second one)
    const pd = c._pad, L0 = pd ? pd[0] : 0, T0 = pd ? pd[1] : 0, W0 = pd ? pd[2] : w, H0 = pd ? pd[3] : h, R1 = pd ? rng((opts.seed || 7) + 101) : R0;
    // (every sprite, icon and layer passes through here, much of it at launch, while the code is still cold: so the
    // neighbour tests are written out on the mask instead of going through a helper; the result is the same to the bit)
    const n = w * h, A = new Uint8Array(n);
    for (let p = 0, j = 3; p < n; p++, j += 4) { const a = d[j] > 110 ? 1 : 0; A[p] = a; d[j] = a ? 255 : 0; }
    const out = new Uint8ClampedArray(d);
    const ol = hex(opts.outline || '#140c10'), olOn = opts.outline !== false, nz = opts.noise !== 0, amp = opts.noise || 0.1, grad = opts.grad || 0.12;
    const X1 = L0 + W0, Y1 = T0 + H0, xe = w - 1, ye = h - 1, at0 = opts.at, still = at0 ? 1 : G.Gait && G.Gait.NOW.key, hx = at0 ? 300 - Math.round(at0[0]) : 71, hy = at0 ? 300 - Math.round(at0[1]) : 13; // (opts.at: where its feet are on the canvas: its grain is counted from there and is the same standing, walking and striking) (still: a step of a walk, js/gait.js: its grain hangs on the place, so it doesn't crawl from step to step)
    for (let y = 0; y < h; y++) {
      const row = y * w, up = row - w, dn = row + w, gy = ((y - T0) / H0) * grad, yIn = y >= T0 && y < Y1;
      for (let x = 0; x < w; x++) {
        const p = row + x;
        if (A[p]) {
          let f = 0;
          if (y === 0 || x === 0 || !A[up + x - 1] || !A[up + x]) f += 0.22;
          if (y === ye || x === xe || !A[dn + x + 1] || !A[dn + x]) f -= 0.25;
          if (still) f += (((Math.imul(Math.imul(x + hx, 374761393) ^ Math.imul(y + hy, 668265263), 1274126177) >>> 8) & 1023) / 1023 - 0.5) * amp * (nz ? 1 : 0); else if (nz) f += ((pd ? (yIn && x >= L0 && x < X1 ? R0() : R1()) : R0()) - 0.5) * amp;
          f -= gy;
          const i = p * 4; let v;
          if (f > 0) { v = d[i]; out[i] = v + (255 - v) * f; v = d[i + 1]; out[i + 1] = v + (255 - v) * f; v = d[i + 2]; out[i + 2] = v + (255 - v) * f; }
          else { const k = 1 + f; out[i] = d[i] * k; out[i + 1] = d[i + 1] * k; out[i + 2] = d[i + 2] * k; }
        } else if (olOn && ((x > 0 && A[p - 1]) || (x < xe && A[p + 1]) || (y > 0 && A[p - w]) || (y < ye && A[p + w]))) {
          const i = p * 4; out[i] = ol[0]; out[i + 1] = ol[1]; out[i + 2] = ol[2]; out[i + 3] = 255;
        }
      }
    }
    im.data.set(out); g.putImageData(im, 0, 0);
    return c;
  }

  // Glowing veins (dragon reference) over existing opaque pixels
  function veins(c, color, seed, n, region) {
    const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, R = rng(seed);
    const [r1, g1, b1] = hex(color), [r2, g2, b2] = hex(shade(color, 0.55)), pd = c._pad || [0, 0];
    for (let k = 0; k < n; k++) {
      let x = pd[0] + region[0] + R() * region[2], y = pd[1] + region[1] + R() * region[3];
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
    goblin_sneak: { h: 12, skin: '#5f9a36', cloth: '#8a7440', ears: 'gob', eyes: '#ffe24a', head: 1.2, build: 0.85, weapon: 'shank', hood: '#a08850' },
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

  // Blade colour by tier: dull → polished → gleaming
  const METAL = ['#b8bcc4', '#dfe4ec', '#ffffff'];
  const GOLD = '#f0c038', STEEL = '#a4adb8', RUST = '#8a7a66';

  function weapon(P, kind, hx, hy, ang, u, s) {
    const dx = Math.cos(ang), dy = Math.sin(ang), M = s.metal || METAL[0], hilt = s.tier >= 3 ? GOLD : '#a07a30';
    const W = (len, wid, col) => P.l(hx - dx * u, hy - dy * u, hx + dx * len * u, hy + dy * len * u, wid, col);
    const tip = (len) => [hx + dx * len * u, hy + dy * len * u];
    const big = s.tier >= 2 ? 1.15 : 1;
    switch (kind) {
      case 'shank': case 'dagger': W(3.5 * big, 1, M); if (s.tier >= 2) P.l(hx - dy * u, hy + dx * u, hx + dy * u, hy - dx * u, 1, hilt); break;
      case 'sword': W(7 * big, 1.4, M); P.l(hx - dy * 1.5 * u, hy + dx * 1.5 * u, hx + dy * 1.5 * u, hy - dx * 1.5 * u, 1, hilt); break;
      case 'pitchfork': { W(10, 1, '#8a6238'); const [tx, ty] = tip(10); for (const o of [-1.2, 0, 1.2]) P.l(tx - dy * o * u, ty + dx * o * u, tx + dx * 2.5 * big * u - dy * o * u, ty + dy * 2.5 * big * u + dx * o * u, 1, M); break; }
      case 'spear': { W(11, 1, s.tier >= 3 ? GOLD : '#7a5a34'); const [tx, ty] = tip(11); P.p([[tx - dy * u * big, ty + dx * u * big], [tx + dx * 3 * big * u, ty + dy * 3 * big * u], [tx + dy * u * big, ty - dx * u * big]], M); break; }
      case 'axe': { W(6, 1.3, '#6b4a2e'); const [tx, ty] = tip(5); P.e(tx - dy * 1.2 * u, ty + dx * 1.2 * u, 2 * big * u, 2.2 * big * u, M); break; }
      case 'greataxe': { W(10, 1.6, s.tier >= 3 ? '#3a2418' : '#5a3a22'); const [tx, ty] = tip(8.5); P.e(tx - dy * 2 * u, ty + dx * 2 * u, 3 * big * u, 3.4 * big * u, M); P.e(tx + dy * 1.5 * u, ty - dx * 1.5 * u, 2 * big * u, 2.4 * big * u, s.tier >= 3 ? GOLD : '#a8acb4'); break; }
      case 'club': { W(9, 2.6 * u, '#6b4a2e'); const [tx, ty] = tip(9); P.e(tx, ty, 2.4 * big * u, 2.4 * big * u, '#7a5636');
        if (s.tier >= 2) for (let k = 0; k < 3; k++) P.px(tx - u + k * u, ty - 2.2 * u, '#d8dce4'); break; }
      case 'bow': { const g = s.g, col = s.tier >= 3 ? GOLD : s.tier >= 2 ? '#5a3a1e' : '#8a6238';
        g.strokeStyle = col; g.lineWidth = 1.2 + (s.tier >= 2 ? 0.4 : 0); g.beginPath(); g.ellipse(hx + u, hy, 2.4 * u, 5 * u * big, 0, -1.4, 1.4); g.stroke(); P.l(hx + u, hy - 5 * u * big, hx + u, hy + 5 * u * big, 0.6, '#e8e0c8'); break; }
      case 'sling': P.l(hx, hy, hx + dx * 3 * u, hy + dy * 3 * u + 2 * u, 0.8, '#a08050'); P.e(hx + dx * 3 * u, hy + dy * 3 * u + 2 * u, 0.8 * u * big, 0.8 * u * big, '#888'); break;
      case 'staff': { P.l(hx, hy + 6 * u, hx + dx * u, hy - 8 * u, 1.2, s.tier >= 3 ? GOLD : '#6b4a2e');
        if (s.tier >= 2) P.e(hx + dx * u, hy - 9 * u, 2.4 * u, 2.4 * u, shade(s.orb, -0.35));
        P.e(hx + dx * u, hy - 9 * u, 1.6 * u * big, 1.6 * u * big, s.orb); if (s.tier >= 3) P.e(hx + dx * u, hy - 9 * u, 0.8 * u, 0.8 * u, '#ffffff'); break; }
      case 'twin': W(4.5 * big, 1, s.tier >= 3 ? '#f0e0ff' : '#d8c8ff'); P.l(hx - 2 * u, hy, hx - 2 * u + 3 * u * big, hy - 3 * u * big, 1, s.tier >= 3 ? '#f0e0ff' : '#d8c8ff'); break;
      case 'fists': break;
    }
  }

  function humanoid(s, pose) {
    if (s.cyc) return brute(s, pose);
    const T = pose.tier || 1, t2 = T >= 2, t3 = T >= 3;
    const h = Math.round(s.h * G.SCALE), u = h / 16, b = (s.build || 1) * (t3 ? 1.06 : 1);
    const W = Math.ceil(h * 2.4), H = Math.ceil(h * 1.9);
    const [c, g] = canvas(W, H), P = pen(g);
    const cx = W / 2, fy = Math.round(h * 1.75);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.6 * u;
    const legL = (s.hunch ? 5.5 : 5) * u, hipY = fy - legL - bob;
    const tH = 5.5 * u, tW = 5 * u * b, tTop = hipY - tH + (s.hunch ? u : 0);
    const hr = 2.4 * u * (s.head || 1);
    const hx = cx + (s.hunch ? 2.2 * u : 0.4 * u), hy = tTop - hr * 0.8;
    const skinD = shade(s.skin, -0.3), clothD = shade(s.cloth, -0.3);
    const caster = !!s.robe, giant = !!s.hunch, gob = s.ears === 'gob';
    const plate = gob ? RUST : STEEL, trim = t3 ? GOLD : plate;
    const leg = (o, col) => { P.r(cx + o - 0.9 * u * b, hipY, 1.9 * u * b, legL, col); P.r(cx + o - 0.9 * u * b, fy - 1.2 * u, 2.6 * u * b, 1.2 * u, t2 && !giant && !caster ? '#2a2018' : '#3a2a1e');
      if (t2 && !giant && !caster) P.r(cx + o - 0.9 * u * b, fy - 2.6 * u, 1.9 * u * b, 1.2 * u, t3 ? GOLD : plate); };
    // T3 cape (behind everything)
    if (t3 && !giant) P.p([[cx - tW * 0.45, tTop + 0.6 * u], [cx + tW * 0.2, tTop + 0.6 * u], [cx - tW * 0.4 - 1.2 * u, fy - 0.6 * u], [cx - tW * 0.95 - 2.2 * u + sw * u, fy - 1.6 * u]],
      s.cape || (caster ? shade(s.cloth, -0.45) : gob ? '#6a2a1a' : '#9a1a2a'));
    if (s.tail) P.l(cx - 2 * u, hipY, cx - 6 * u, fy - u, 2 * u, skinD);
    // back arm
    const shY = tTop + 1.2 * u, armL = (s.longarms ? 7.5 : 5) * u, back = -sw * 0.6;
    P.l(cx - tW * 0.45, shY, cx - tW * 0.45 + Math.sin(back) * armL, shY + Math.cos(back) * armL, 2 * u * b, skinD);
    if (t2 && giant) P.l(cx - tW * 0.45 + Math.sin(back) * armL * 0.6, shY + Math.cos(back) * armL * 0.6, cx - tW * 0.45 + Math.sin(back) * armL * 0.8, shY + Math.cos(back) * armL * 0.8, 2.3 * u * b, t3 ? GOLD : '#6a6e78');
    // legs
    const legCol = s.pants || (s.robe ? clothD : skinD);
    leg(-sw * 1.6 * u - u * 0.6, shade(legCol, -0.15)); leg(sw * 1.6 * u + u * 0.6, legCol);
    // torso
    if (s.robe) P.p([[cx - tW * 0.55, tTop], [cx + tW * 0.55, tTop], [cx + tW * 0.8, fy - u], [cx - tW * 0.8, fy - u]], s.cloth);
    else P.e(cx, tTop + tH * 0.5, tW * 0.6, tH * 0.55, s.muscles ? s.skin : s.cloth);
    if (s.muscles) {
      P.e(cx - tW * 0.2, tTop + tH * 0.3, tW * 0.25, tH * 0.16, shade(s.skin, 0.1));
      P.e(cx + tW * 0.22, tTop + tH * 0.3, tW * 0.25, tH * 0.16, shade(s.skin, 0.1));
      for (let k = 0; k < 3; k++) P.r(cx - u * 0.6, tTop + tH * (0.5 + k * 0.14), u * 1.2 + 1, 1, skinD);
    }
    // body gear by tier
    if (t2 && !caster && !giant && !s.muscles) {
      P.e(cx + tW * 0.05, tTop + tH * 0.42, tW * 0.5, tH * 0.34, plate);
      if (gob) { P.r(cx - tW * 0.3, tTop + tH * 0.3, tW * 0.35, tH * 0.25, '#6a5a48'); P.px(cx + tW * 0.25, tTop + tH * 0.3, '#d8d0c0'); P.px(cx - tW * 0.1, tTop + tH * 0.55, '#d8d0c0'); }
      else P.r(cx - tW * 0.05, tTop + tH * 0.15, Math.max(1, u * 0.6), tH * 0.55, t3 ? GOLD : shade(plate, 0.25));
    }
    if (caster && t2) { P.r(cx - tW * 0.8, fy - 2 * u, tW * 1.6, Math.max(1, 0.9 * u), t3 ? GOLD : '#d0d0dc'); P.r(cx - tW * 0.45, tTop, tW * 0.9, Math.max(1, 0.9 * u), t3 ? GOLD : '#d0d0dc');
      if (t3) for (let k = 0; k < 3; k++) P.px(cx - tW * 0.3 + k * tW * 0.3, tTop + tH * 0.5, '#fff6c0'); }
    if (giant && t2) for (let k = 0; k < 5; k++) P.e(cx - tW * 0.35 + k * tW * 0.18, tTop + tH * 0.18 + Math.abs(k - 2) * -0.3 * u, 0.7 * u, 0.7 * u, '#ece4cc');
    if (giant && t3) { P.l(cx - tW * 0.3, tTop + tH * 0.35, cx - tW * 0.05, tTop + tH * 0.75, 1, '#a01818'); P.l(cx + tW * 0.1, tTop + tH * 0.35, cx + tW * 0.35, tTop + tH * 0.75, 1, '#a01818'); }
    if (s.loin) { P.p([[cx - tW * 0.6, hipY - u], [cx + tW * 0.6, hipY - u], [cx + tW * 0.5, hipY + 3 * u], [cx, hipY + 2 * u], [cx - tW * 0.5, hipY + 3.4 * u]], s.loin); }
    if (!s.robe) P.r(cx - tW * 0.55, hipY - u, tW * 1.1, 1.3 * u, t3 ? GOLD : t2 ? '#4a2e1a' : '#3a2618');
    // head
    if (s.hood) P.e(hx, hy, hr * 1.25, hr * 1.2, s.hood);
    if (s.hood && t3) P.r(hx - hr * 1.1, hy + hr * 0.75, hr * 2.2, Math.max(1, u * 0.7), GOLD);
    P.e(hx, hy, hr, hr, s.skin);
    if (s.ears === 'gob') { P.p([[hx - hr * 0.6, hy - hr * 0.3], [hx - hr * 2.1, hy - hr * 0.9], [hx - hr * 0.6, hy + hr * 0.3]], s.skin); if (t3) P.px(hx - hr * 1.3, hy - hr * 0.35, GOLD); }
    if (s.ears === 'elf') { P.p([[hx - hr * 0.7, hy - hr * 0.1], [hx - hr * 1.7, hy - hr * 0.9], [hx - hr * 0.7, hy + hr * 0.3]], s.skin); }
    if (s.snout) P.e(hx + hr * 0.9, hy + hr * 0.25, hr * 0.7, hr * 0.45, s.skin);
    if (s.hair) P.e(hx - hr * 0.2, hy - hr * 0.55, hr * 0.95, hr * 0.55, s.hair);
    if (s.mohawk) P.r(hx - hr * 0.5, hy - hr * (t2 ? 2 : 1.6), hr * 0.9, hr * (t2 ? 1.3 : 0.9), s.mohawk);
    let helm = false;
    if (s.helmet) { helm = true; P.e(hx, hy - hr * 0.35, hr * 1.1, hr * 0.8, t2 ? shade(s.helmet, 0.2) : s.helmet); P.r(hx + hr * 0.2, hy - hr * 0.1, hr * 0.8, 1, '#3a4450'); if (t3) P.r(hx - hr * 1.0, hy - hr * 0.2, hr * 2.0, 1, GOLD); }
    else if (t2 && !caster && !giant && !s.hood && !s.hat && !s.horns && !s.mohawk && !s.hair) {
      helm = true; // gear-up helmet: goblins get a dented pot, others an iron cap with nose guard
      if (gob) { P.e(hx - hr * 0.05, hy - hr * 0.5, hr * 1.05, hr * 0.65, RUST); P.r(hx - hr * 1.05, hy - hr * 0.35, hr * 2.1, 1, '#5a4a3a'); }
      else { P.e(hx, hy - hr * 0.45, hr * 1.05, hr * 0.7, STEEL); P.r(hx + hr * 0.45, hy - hr * 0.3, 1, hr * 0.7, '#5a6470'); if (t3) P.r(hx - hr * 1.0, hy - hr * 0.3, hr * 2.0, 1, GOLD); }
    }
    if (t2 && s.hair && s.ears === 'elf') P.r(hx - hr * 0.9, hy - hr * 0.6, hr * 1.8, 1, t3 ? GOLD : '#d0d8e0'); // circlet
    if (t2 && s.hair && !s.ears) P.r(hx - hr * 0.95, hy - hr * 0.55, hr * 1.9, 1, t3 ? GOLD : '#8a6238'); // hobbit headband
    if (t3 && helm) P.p([[hx - hr * 0.1, hy - hr * 0.95], [hx - hr * 1.6, hy - hr * 1.9], [hx - hr * 0.3, hy - hr * 1.6], [hx + hr * 0.5, hy - hr * 1.0]], '#c8202a'); // plume
    if (s.horns) { const hc = t3 ? GOLD : s.horns; P.l(hx - hr * 0.5, hy - hr * 0.6, hx - hr * (t2 ? 1.9 : 1.6), hy - hr * (t2 ? 2.0 : 1.7), 1.4 * u, hc); P.l(hx + hr * 0.5, hy - hr * 0.6, hx + hr * (t2 ? 1.5 : 1.3), hy - hr * (t2 ? 2.1 : 1.8), 1.4 * u, hc); }
    if (s.hat === 'straw') { P.e(hx, hy - hr * 0.6, hr * 1.9, hr * 0.45, '#e8c860'); P.e(hx, hy - hr * 0.95, hr * 0.95, hr * 0.6, '#d8b850'); if (t2) P.r(hx - hr * 0.95, hy - hr * 0.75, hr * 1.9, 1, t3 ? GOLD : '#a0302a'); }
    if (s.hat === 'wizard') { P.e(hx, hy - hr * 0.6, hr * 1.7, hr * 0.4, s.cloth); P.p([[hx - hr, hy - hr * 0.7], [hx + hr, hy - hr * 0.7], [hx - hr * 0.6, hy - hr * 3.4]], s.cloth);
      if (t2) P.r(hx - hr, hy - hr * 0.85, hr * 2, Math.max(1, u * 0.6), t3 ? GOLD : '#d0d0dc'); if (t3) P.e(hx - hr * 0.6, hy - hr * 3.3, 0.9 * u, 0.9 * u, '#fff6a0'); }
    if (s.beard) P.p([[hx - hr * 0.4, hy + hr * 0.1], [hx + hr * 1.1, hy + hr * 0.1], [hx + hr * 0.3, hy + hr * (t3 ? 2.8 : 2.4)]], s.beard);
    if (s.mask) P.r(hx - hr * 0.2, hy + hr * 0.15, hr * 1.2, hr * 0.5, '#14101e');
    // eyes (T3: glowing)
    const eye = s.eyes || '#1a1414';
    if (t3 && s.eyes) { const ge = shade(s.eyes, 0.45); P.r(hx + hr * 0.3, hy - hr * 0.15, 2, 1, ge); if (hr > 3) P.r(hx - hr * 0.1, hy - hr * 0.15, 2, 1, ge); }
    else { P.px(hx + hr * 0.45, hy - hr * 0.05, eye); if (hr > 3) P.px(hx + hr * 0.05, hy - hr * 0.05, eye); }
    if (s.tusks) { P.px(hx + hr * 0.4, hy + hr * 0.55, '#f0ead0'); P.px(hx + hr * 0.8, hy + hr * 0.5, '#f0ead0'); if (hr > 4) P.r(hx + hr * 0.1, hy + hr * 0.45, hr * 0.8, 1, '#f0ead0'); }
    // back shoulder pad
    if (t2 && !caster && !giant) P.e(cx - tW * 0.4, shY - 0.2 * u, 1.5 * u * b, 1.1 * u, shade(t3 ? GOLD : plate, -0.25));
    // front arm + weapon
    const a = s.weapon === 'fists' ? (pose.atk === 1 ? -2.6 : pose.atk === 2 ? -1.05 : 0.15 + sw * 0.2)
      : pose.atk === 1 ? -2.4 : pose.atk === 2 ? 0.5 : (s.weapon === 'bow' && pose.shoot ? -0.05 : -0.9 + sw * 0.25);
    const fsx = cx + tW * 0.35, ex = fsx + Math.cos(a + 1.2) * armL * 0.95, ey = shY + Math.sin(a + 1.2) * armL * 0.95;
    const handX = s.weapon === 'bow' ? fsx + armL * 0.9 : ex, handY = s.weapon === 'bow' ? shY + u : ey;
    if (s.shield) { if (t3) P.e(cx + tW * 0.55, tTop + tH * 0.55, 1.6 * u + 1, 3 * u + 1, GOLD); P.e(cx + tW * 0.55, tTop + tH * 0.55, 1.6 * u, 3 * u, t2 ? shade(s.shield, 0.15) : s.shield);
      if (t2) P.r(cx + tW * 0.55 - 0.5, tTop + tH * 0.55 - 2 * u, 1, 4 * u, t3 ? GOLD : '#d0d8e0'); }
    P.l(fsx, shY, handX, handY, 2 * u * b, s.robe ? s.cloth : s.skin);
    if (t2 && giant) P.l(fsx + (handX - fsx) * 0.6, shY + (handY - shY) * 0.6, fsx + (handX - fsx) * 0.8, shY + (handY - shY) * 0.8, 2.3 * u * b, t3 ? GOLD : '#6a6e78');
    if (t2 && !caster && !giant) { P.e(fsx, shY - 0.1 * u, 1.6 * u * b, 1.2 * u, t3 ? GOLD : plate); if (!gob) P.px(fsx, shY - 0.6 * u, shade(t3 ? GOLD : plate, 0.4)); }
    if (s.weapon === 'fists') P.e(handX, handY, 1.7 * u, 1.7 * u, s.skin);
    if (!pose.unarmed) { // a lowered weapon or a chop never sinks into the ground: tilt it up until it clears the foot line
      let wd = a;
      const sinks = (aa) => { const [c2, g2] = canvas(W, H); weapon(pen(g2), s.weapon, handX, handY, aa, u, { orb: s.orb, g: g2, tier: T, metal: METAL[T - 1] }); const y0 = Math.max(0, fy - 1), d = g2.getImageData(0, y0, W, H - y0).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; return false; };
      if (s.weapon !== 'fists' && s.weapon !== 'bow' && Math.sin(wd) > 0.05) for (let n = 0; n < 14 && sinks(wd); n++) wd += Math.cos(wd) >= 0 ? -0.08 : 0.08;
      weapon(P, s.weapon, handX, handY, wd, u, { orb: s.orb, g, tier: T, metal: METAL[T - 1] });
    }
    return { c: finish(c, { seed: h * 13 + (pose.walk || 0) }), ax: cx, ay: fy, h, face: { x: hx + hr * 0.15, y: hy + (s.hat === 'wizard' ? -hr * 0.2 : 0), r: hr } };
  }

  // The Cyclops: a hunched, massively muscled one-eyed brute (like the reference art)
  function brute(s, pose) {
    const T = pose.tier || 1, t2 = T >= 2, t3 = T >= 3;
    const h = Math.round(s.h * G.SCALE), u = h / 16;
    const W = Math.ceil(h * 2.1), H = Math.ceil(h * 1.6);
    const [c, g] = canvas(W, H), P = pen(g);
    const cx = Math.round(W * 0.44), fy = Math.round(h * 1.52);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), bob = Math.abs(Math.cos(ph * Math.PI / 2)) * 0.5 * u;
    const skin = s.skin, sk2 = shade(skin, -0.3), sk3 = shade(skin, 0.16), dark = shade(skin, -0.5);
    const legL = 4.4 * u, hipY = fy - legL - bob, waist = 2.9 * u, shW = 5.6 * u, tTop = hipY - 6.6 * u;
    const leg = (o, col) => {
      P.e(cx + o, hipY + 1.1 * u, 2.1 * u, 2.3 * u, col);
      P.r(cx + o - 1.45 * u, hipY + 1.6 * u, 2.9 * u, legL - 2.2 * u, col);
      P.e(cx + o + 0.7 * u, fy - 0.75 * u, 2.3 * u, 1 * u, shade(col, -0.25));
    };
    const arm = (sx, sy, a1, a2, col, front) => {
      const ex = sx + Math.cos(a1) * 3.5 * u, ey = sy + Math.sin(a1) * 3.5 * u, fx = ex + Math.cos(a2) * 3.3 * u, fy2 = ey + Math.sin(a2) * 3.3 * u;
      P.l(sx, sy, ex, ey, 3 * u, col); P.l(ex, ey, fx, fy2, 2.6 * u, col);
      if (front) P.e(sx + (ex - sx) * 0.55, sy + (ey - sy) * 0.55 - 0.5 * u, 1.1 * u, 0.8 * u, sk3); // bicep highlight
      if (t2) P.l(ex + (fx - ex) * 0.55, ey + (fy2 - ey) * 0.55, ex + (fx - ex) * 0.8, ey + (fy2 - ey) * 0.8, 2.9 * u, t3 ? GOLD : '#5e626c'); // bracer
      if (t3) P.l(sx + (ex - sx) * 0.35, sy + (ey - sy) * 0.35, sx + (ex - sx) * 0.5, sy + (ey - sy) * 0.5, 3.2 * u, GOLD); // armband
      P.e(fx, fy2, 1.8 * u, 1.7 * u, col); P.r(fx - 0.6 * u, fy2 - 0.4 * u, 1.2 * u, Math.max(1, 0.25 * u), front ? sk2 : dark);
    };
    // back leg + back arm (darker)
    leg(-1.9 * u - sw * 1.3 * u, sk2);
    arm(cx - shW * 0.85, tTop + 1.7 * u, 1.75 - sw * 0.25, 1.6 - sw * 0.2, sk2, false);
    leg(1.9 * u + sw * 1.3 * u, skin);
    // torso: broad V-shaped chest, thick waist
    P.p([[cx - shW, tTop + 1.2 * u], [cx + shW, tTop + 1.2 * u], [cx + waist, hipY], [cx - waist, hipY]], skin);
    P.e(cx, tTop + 2.6 * u, shW * 0.95, 2.8 * u, skin);
    P.e(cx, hipY - 1.4 * u, waist * 1.1, 1.9 * u, skin);
    P.e(cx - shW * 0.4, tTop + 2.4 * u, shW * 0.44, 1.5 * u, sk3); P.e(cx + shW * 0.4, tTop + 2.4 * u, shW * 0.44, 1.5 * u, sk3);
    P.r(cx - shW * 0.75, tTop + 3.8 * u, shW * 0.65, Math.max(1, 0.35 * u), sk2); P.r(cx + shW * 0.1, tTop + 3.8 * u, shW * 0.65, Math.max(1, 0.35 * u), sk2);
    P.r(cx - 0.2 * u, tTop + 4 * u, Math.max(1, 0.4 * u), hipY - tTop - 4.6 * u, sk2);
    for (let k = 0; k < 3; k++) { P.r(cx - 1.6 * u, tTop + (4.9 + k * 1.15) * u, 3.2 * u, Math.max(1, 0.3 * u), sk2); }
    if (t2) for (let k = 0; k < 6; k++) P.e(cx - shW * 0.55 + k * shW * 0.22, tTop + 1.6 * u + Math.abs(k - 2.5) * -0.25 * u, 0.55 * u, 0.7 * u, '#ece4cc'); // bone necklace
    if (t3) { P.l(cx - shW * 0.6, tTop + 2 * u, cx - shW * 0.25, tTop + 3.4 * u, Math.max(1, 0.5 * u), '#a01818'); P.l(cx + shW * 0.25, tTop + 2 * u, cx + shW * 0.6, tTop + 3.4 * u, Math.max(1, 0.5 * u), '#a01818'); }
    // loincloth with a ragged hem
    const lc = s.loin || '#d08a30';
    P.p([[cx - waist * 1.15, hipY - 0.7 * u], [cx + waist * 1.15, hipY - 0.7 * u], [cx + waist * 1.0, hipY + 2.2 * u], [cx + waist * 0.5, hipY + 1.5 * u], [cx + waist * 0.1, hipY + 2.6 * u], [cx - waist * 0.35, hipY + 1.6 * u], [cx - waist * 0.8, hipY + 2.4 * u], [cx - waist * 1.05, hipY + 1.4 * u]], lc);
    P.r(cx - waist * 1.15, hipY - 0.9 * u, waist * 2.3, Math.max(1, 0.6 * u), t3 ? GOLD : '#6a3a18');
    if (t3) { P.e(cx, hipY - 0.6 * u, 0.9 * u, 0.9 * u, '#ece4cc'); P.px(cx - 0.3 * u, hipY - 0.7 * u, '#140c10'); P.px(cx + 0.3 * u, hipY - 0.7 * u, '#140c10'); }
    // head sunk between the shoulders
    const hr = 2.15 * u, hx = cx + 1.0 * u, hy = tTop + 0.1 * u;
    P.e(hx - hr * 0.95, hy + 0.1 * u, hr * 0.32, hr * 0.42, sk2); // ear
    P.e(hx, hy, hr, hr * 1.05, skin);
    P.r(hx - hr * 0.85, hy - hr * 0.62, hr * 1.75, hr * 0.34, sk2); // heavy brow
    const iris = t3 ? '#fff6a0' : '#ffd23a';
    if (t3) P.e(hx + hr * 0.28, hy - hr * 0.08, hr * 0.62, hr * 0.52, '#ffb020');
    P.e(hx + hr * 0.28, hy - hr * 0.08, hr * 0.5, hr * 0.42, '#f4f0dc');
    P.e(hx + hr * 0.36, hy - hr * 0.08, hr * 0.28, hr * 0.28, iris);
    P.r(hx + hr * 0.36, hy - hr * 0.16, Math.max(1, 0.4 * u), Math.max(1, 0.5 * u), '#140c08');
    P.r(hx - hr * 0.1, hy + hr * 0.5, hr * 0.95, Math.max(1, 0.35 * u), dark); // mouth
    P.r(hx + hr * 0.05, hy + hr * 0.3, Math.max(1, 0.35 * u), hr * 0.25, '#f0ead0'); P.r(hx + hr * 0.6, hy + hr * 0.3, Math.max(1, 0.35 * u), hr * 0.25, '#f0ead0'); // tusks
    // deltoids
    P.e(cx - shW * 0.9, tTop + 1.7 * u, 1.9 * u, 1.8 * u, sk2);
    P.e(cx + shW * 0.92, tTop + 1.7 * u, 2 * u, 1.9 * u, skin);
    if (t2) { P.e(cx + shW * 0.95, tTop + 1.3 * u, 1.9 * u, 1.1 * u, t3 ? GOLD : '#6a6e78'); P.p([[cx + shW * 0.7, tTop + 0.6 * u], [cx + shW * 0.8, tTop - 1.4 * u], [cx + shW * 1.0, tTop + 0.5 * u]], '#d8dce4'); P.p([[cx + shW * 1.05, tTop + 0.7 * u], [cx + shW * 1.25, tTop - 1.0 * u], [cx + shW * 1.3, tTop + 0.9 * u]], '#d8dce4'); }
    // front arm: hanging / wind-up overhead / punch
    const [a1, a2] = pose.atk === 1 ? [-1.95, -2.5] : pose.atk === 2 ? [0.25, 0.15] : [1.25 + sw * 0.2, 1.1 + sw * 0.2];
    arm(cx + shW * 0.92, tTop + 1.8 * u, a1, a2, skin, true);
    return { c: finish(c, { seed: h * 13 + (pose.walk || 0) + T * 7, noise: 0.12 }), ax: cx, ay: fy, h, face: { x: hx + hr * 0.2, y: hy, r: hr } };
  }

  // ---------- QUADRUPEDS ----------
  function wolf(pose) {
    const T = pose.tier || 1, K = G.SCALE, [c, g] = canvas(Math.ceil(30 * K), Math.ceil(20 * K)), P = pen(g); g.scale(K, K); const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2);
    const fur = T >= 3 ? '#8a8078' : '#7a7068', d = '#56504a';
    P.l(6, 9, 1, 5 + sw, 2.4, fur); // tail
    for (const [x, o, col] of [[9, -sw, d], [19, sw, d], [10, sw, fur], [20, -sw, fur]]) P.l(x, 11, x + o * 2, 17, 2, col);
    P.e(14, 10, 8, 4, fur); P.e(14, 12, 6, 2, '#a09890');
    if (T >= 3) { P.e(12, 7.5, 6, 2.2, '#a4adb8'); P.r(7, 7, 10, 1, GOLD); }
    const jaw = pose.atk ? 2 : 0;
    P.e(23, 7, 4, 3.4, fur); P.p([[25, 6], [30, 7 - jaw * 0.3], [25, 9]], fur); P.p([[25, 9], [29, 10 + jaw], [25, 10]], d);
    P.p([[21, 5], [22, 1], [24, 5]], d);
    if (T >= 2) { P.l(20.5, 4.5, 20.5, 10.5, 1.6, '#4a2e1a'); P.px(20, 4, '#d8dce4'); P.px(21, 7, '#d8dce4'); P.px(20, 10, '#d8dce4'); }
    if (T >= 3) { P.r(24, 5, 2, 1, '#fff080'); } else P.px(25, 6, '#ffd040');
    g.setTransform(1, 0, 0, 1, 0, 0);
    return { c: finish(c, { seed: 3 }), ax: 15 * K, ay: 18 * K, h: 12 * K, face: { x: 25 * K, y: 7 * K, r: 4 * K } };
  }

  // Dragon family (drake / elder / wyrm). k = scale, pal = colours
  function dragon(pose, k, pal) {
    const T = pose.tier || 1;
    const W = Math.ceil(132 * k), H = Math.ceil(96 * k);
    const [c, g] = canvas(W, H), P = pen(g); g.scale(k, k);
    const ph = pose.walk || 0, sw = Math.sin(ph * Math.PI / 2), wing = pose.wing || 0, open = pose.atk ? 1 : 0;
    const body = pal.body, dk = shade(body, -0.35), belly = pal.belly, bone = pal.bone, mem = pal.mem;
    const horn = T >= 3 ? GOLD : bone, spike = T >= 3 ? '#e0b040' : bone;
    const wingPts = (o) => wing === 1 ? [[64 + o, 42], [38 + o, 2], [58 + o, 6], [80 + o, 0], [92 + o, 14], [74 + o, 44]]
      : wing === 2 ? [[64 + o, 42], [30 + o, 58], [50 + o, 66], [70 + o, 72], [84 + o, 60], [76 + o, 44]]
      : [[58 + o, 44], [44 + o, 16], [60 + o, 20], [76 + o, 14], [80 + o, 44]];
    P.p(wingPts(-6), shade(mem, -0.3));
    for (let i = 0; i < 14; i++) { const t = i / 13; P.e(40 - t * 36, 62 + Math.sin(t * 3 + 1) * 10 + t * 6, 9 - t * 7.5, 8 - t * 6.5, i % 2 ? body : dk); }
    if (T >= 2) for (let i = 0; i < 5; i++) { const t = (i + 1) / 7, tx = 40 - t * 36, ty = 62 + Math.sin(t * 3 + 1) * 10 + t * 6 - (8 - t * 6.5); P.p([[tx - 2, ty + 1], [tx, ty - 4], [tx + 2, ty + 1]], spike); }
    P.l(46, 62, 44 - sw * 4, 84, 7, dk); P.l(82, 62, 84 + sw * 4, 84, 6, dk);
    P.e(64, 56, 28, 17, body); P.e(66, 64, 22, 8, belly);
    for (let i = 0; i < 6; i++) P.r(52 + i * 5, 62, 1, 7, shade(belly, -0.25));
    for (let i = 0; i < 7; i++) { const t = i / 6; P.e(86 + t * 14, 48 - t * 22, 9 - t * 2.5, 8 - t * 2, body); }
    const hx = 110, hy = 24;
    P.e(hx, hy, 11, 7, body); P.p([[hx + 4, hy - 4], [hx + 20, hy - 1], [hx + 19, hy + 3], [hx + 4, hy + 4]], body);
    P.p([[hx + 2, hy + 3], [hx + 18, hy + 4 + open * 8], [hx + 2, hy + 8 + open * 3]], dk);
    if (open) { P.p([[hx + 4, hy + 4], [hx + 17, hy + 4], [hx + 15, hy + 9]], '#7a1a1a'); for (let i = 0; i < 4; i++) P.r(hx + 6 + i * 3, hy + 4, 1, 2, '#f0ead0'); }
    else for (let i = 0; i < 4; i++) P.r(hx + 6 + i * 3, hy + 4, 1, 2, '#f0ead0');
    P.l(hx - 4, hy - 4, hx - 18, hy - 14, 3, horn); P.l(hx, hy - 5, hx - 10, hy - 16, 2.4, horn);
    if (T >= 2) { P.l(hx - 6, hy + 2, hx - 17, hy - 2, 2.2, horn); P.l(hx + 8, hy - 4, hx + 6, hy - 9, 1.8, horn); } // extra horns + nose horn
    if (T >= 3) P.e(hx + 5, hy - 2, 2.4, 1.8, shade(pal.eye, 0.3));
    P.e(hx + 5, hy - 2, 1.4, 1.1, T >= 3 ? '#fff4a0' : pal.eye);
    P.l(50, 62, 48 + sw * 4, 86, 8, body); P.l(80, 62, 82 - sw * 4, 86, 7, body);
    for (const x of [48 + sw * 4, 82 - sw * 4]) for (let i = 0; i < 3; i++) P.l(x, 86, x + 2 + i * 2, 89, 1.2, T >= 3 ? GOLD : bone);
    const wp = wingPts(4); P.p(wp, mem);
    for (let i = 1; i < wp.length - 1; i++) P.l(wp[0][0], wp[0][1], wp[i][0], wp[i][1], 1.6, bone);
    const sh = T >= 2 ? 3 : 0;
    for (let i = 0; i < 6; i++) P.p([[46 + i * 8, 41 - (i > 3 ? (i - 3) * 2 : 0)], [49 + i * 8, 35 - i - sh], [52 + i * 8, 41]], spike);
    g.setTransform(1, 0, 0, 1, 0, 0);
    finish(c, { seed: 99, noise: 0.14, grad: 0.15 });
    const vein = pal.vein || (T >= 3 ? '#ff9a20' : null);
    if (vein) veins(c, T >= 3 ? shade(vein, 0.3) : vein, 11 + (pose.walk || 0), Math.round(30 * k * (T >= 3 ? 1.9 : T >= 2 ? 1.3 : 1) * (pal.vein ? 1 : 0.6)), [20 * k, 18 * k, 100 * k, 70 * k]);
    return { c, ax: 64 * k, ay: 88 * k, h: 80 * k, face: { x: (hx + 6) * k, y: (hy + 1) * k, r: 12 * k } };
  }
  const DRAGONS = {
    drake:  [0.42, { body: '#4a7a3a', belly: '#c8b870', bone: '#d8c890', mem: '#6a4a3a', eye: '#ffcc30' }],
    dragon: [1.0,  { body: '#3e3d4c', belly: '#5a5868', bone: '#b8a868', mem: '#4a4658', eye: '#ff3030', vein: '#4a62ff' }],
    wyrm:   [1.22, { body: '#4a4440', belly: '#6a5e54', bone: '#e8dcc0', mem: '#5a2a1a', eye: '#ffa020', vein: '#ff7a1a' }],
  };

  // ---------- SPRITE SETS ----------
  // sprite(key, tier = 1): every frame carries { c, ax, ay, h, face: {x, y, r} }
  const cache = {}, REG = {}; G.Mem.addGone(() => { for (const C of [cache, pcache]) for (const k in C) delete C[k]; });
  // Unit family files register their own generators: G.Art.register(key, (pose, tier) => frame, { fly, shoot })
  function register(key, fn, opts = {}) { REG[key] = { fn, opts }; for (const k in cache) if (k.startsWith(key + '|')) delete cache[k]; }
  // G.SPRITE_PAD[key]: [l, t, r, b] or one per tier [[...], [...], [...]] (null / 0 for none)
  function padOf(key, tier) { const e = G.SPRITE_PAD[key]; if (!e) return null; const p = Array.isArray(e[0]) || e[0] == null ? e[tier - 1] : e;
    return p && (p[0] | p[1] | p[2] | p[3]) ? p.map((v) => Math.max(0, Math.round(v))) : null; }
  // a frame drawn on a padded canvas: its canvas-space points move with the drawing (points relative to the anchor —
  // hand, tip, claw, mouth, stacks, joints — need nothing). Shifted once even if a generator hands back a cached frame.
  function padShift(f) {
    const p = f && f.c && f.c._pad; if (!p || f._padded) return f; const [l, t] = p, mv = (q) => (q ? [q[0] + l, q[1] + t] : q);
    f._padded = true; f.ax += l; f.ay += t;
    if (f.face) f.face = Object.assign({}, f.face, { x: f.face.x + l, y: f.face.y + t });
    if (f.mount) f.mount = Object.assign({}, f.mount, { x: f.mount.x + l, y: f.mount.y + t }); // (a rider's mount's head)
    if (f.ragNeck != null) f.ragNeck += l;
    if (f.ropes) f.ropes = f.ropes.map((r) => (r ? Object.assign({}, r, { x: r.x + l, y: r.y + t }) : r));
    if (f.handF) { f.hand = mv(f.hand); f.elbow = mv(f.elbow); f.handF = mv(f.handF); } // the giants' hand points are canvas space (js/props.js)
    return f;
  }
  // one frame of a unit's rig in a pose (padded like the rest of its set)
  // OWN: units whose side view js/eight.js paints as well (alive like the hydra): key -> (pose, tier, key) => frame. old: the rig registered here all the same (it still says how the unit strides: measure())
  const OWN = {};
  function makeGen(key, tier, old) {
    const reg = REG[key];
    const keep = (f, pose) => { if (f && !f._src) Object.defineProperty(f, '_src', { value: { key, tier, pose: Object.assign({}, pose) }, enumerable: false, writable: true }); return f; }; // (so it can be drawn again, layer by layer: record())
    const own = !old && OWN[key]; if (own) return (pose) => keep(own(Object.assign({}, pose, { tier }), tier, key), pose);
    const gen0 = (pose) => { pose.tier = tier; if (reg) return reg.fn(pose, tier); return key === 'wolf' ? wolf(pose) : DRAGONS[key] ? dragon(pose, DRAGONS[key][0] * G.SCALE, DRAGONS[key][1]) : humanoid(SPEC[key], pose); };
    const pad = padOf(key, tier);
    return !pad ? (pose) => keep(unitDo(() => gen0(pose)), pose) : (pose) => { const prev = PADNOW; PADNOW = { p: pad, w: -1, h: -1 }; let f; try { f = unitDo(() => gen0(pose)); } finally { PADNOW = prev; } return keep(padShift(f), pose); };
  }
  // A picture that is painted the first time anything of it is looked at; what it is a picture of (_src) is known at once. Units js/eight.js paints from the side as well
  // hardly ever show the pictures of their set or of their side rig's stride: painting them all as the unit came onto the field froze the game for a moment.
  // (_id: which of js/eight.js's pictures it would be; base: the standing picture: what hangs from it, ropes and chimneys, hangs from all of them or from none)
  function later(key, tier, pose, make, id, base) { const t = {}; let done = false; Object.defineProperty(t, '_full', { get: () => done, enumerable: false, configurable: true }); Object.defineProperty(t, '_src', { value: { key, tier, pose: Object.assign({}, pose) }, enumerable: false, writable: true, configurable: true }); if (id) Object.defineProperty(t, '_id', { value: id, enumerable: false, configurable: true });
    const fill = () => { done = true; const f = make(); if (!f) return; if (f.c) f.c._held = 1; /* (it stays with the set: js/eight.js settle) */ for (const k of Reflect.ownKeys(f)) if (k !== '_src' && !Object.prototype.hasOwnProperty.call(t, k)) Object.defineProperty(t, k, Object.assign(Object.getOwnPropertyDescriptor(f, k), { configurable: true })); };
    return new Proxy(t, { get(q, k) { if (!done && !(k in q) && typeof k === 'string') { if ((k === 'ropes' || k === 'stacks') && base && !base()[k]) return undefined; fill(); } return q[k]; }, has(q, k) { if (!done && !(k in q)) fill(); return k in q; }, ownKeys(q) { if (!done) fill(); return Reflect.ownKeys(q); }, getOwnPropertyDescriptor(q, k) { if (!done && !Object.prototype.hasOwnProperty.call(q, k)) fill(); return Object.getOwnPropertyDescriptor(q, k); } }); }
  const pcache = {};
  const meas = {}; function measure(key, tier) { const ck = key + '|' + tier; if (meas[ck]) return meas[ck]; const g = makeGen(key, tier, true), s = meas[ck] = { tier }; Object.defineProperty(s, '_gen', { value: g, enumerable: false }); s.walk = [OWN[key] ? later(key, tier, { walk: 0 }, () => g({ walk: 0 })) : g({ walk: 0 })]; return s; }
  const ownSide = (key, fn) => { OWN[key] = fn; for (const C of [cache, pcache]) for (const k in C) if (k.startsWith(key + '|')) delete C[k]; };
  function sprite(key, tier = 1) {
    tier = Math.max(1, Math.min(3, tier | 0 || 1));
    const ck = key + '|' + tier;
    if (cache[ck]) return cache[ck];
    const set = { tier }, mk0 = performance.now();
    const reg = REG[key]; if (reg && (reg.opts.live || reg.opts.limp)) { set.live = reg.opts.live; set.limp = reg.opts.limp; } // live(u, time, set): a unit that picks its own frame moment by moment (the hydra; G.unitFrame); limp(set): the frame its body falls from (js/ragdoll.js pick)
    const gen0 = makeGen(key, tier), now = (pose) => withLayers(() => gen0(pose)), idOf = OWN[key] && OWN[key].id, gen = idOf ? (pose) => later(key, tier, pose, () => now(pose), idOf(pose, tier, key), () => set.walk[0]) : set.live && !OWN[key] ? (pose) => later(key, tier, pose, () => now(pose)) : now; // (live: one that picks its own pictures hardly ever shows these: with a head more or less it had to have a whole new set, painted in one go in the middle of a fight)
    set.walk = [0, 1, 2, 3].map((w) => (w ? gen : now)({ walk: w }));
    set.atk = [gen({ atk: 1 }), gen({ atk: 2 })];
    // extra attack animations (e.g. a dragon's claw swipe and tail lash): opts.atkVars names them, the generator reads pose.atkVar
    if (reg && reg.opts.atkVars) { set.atkV = {}; for (const v of reg.opts.atkVars) set.atkV[v] = [gen({ atk: 1, atkVar: v }), gen({ atk: 2, atkVar: v })]; }
    // (drawn when first asked for: the empty hands and the raised shield below; a walk has its own steps, js/gait.js)
    const lazy = (mk) => { const L = []; for (let w = 0; w < 4; w++) Object.defineProperty(L, w, { enumerable: true, configurable: true, get: () => { const f = mk(w); Object.defineProperty(L, w, { value: f, enumerable: true, writable: true, configurable: true }); return f; } }); return L; };
    set.unarmed = lazy((w) => gen({ walk: w, unarmed: true })); set.one = lazy((w) => gen({ walk: w, one: true })); // (one: a dual wielder with one of its weapons left)
    Object.defineProperty(set, '_gen', { value: gen, enumerable: false }); // (kept for frames made on demand: unarmedAtk)
    if (reg ? reg.opts.throwPose : SPEC[key] && SPEC[key].weapon !== 'bow') set.throw = [gen({ throw: 1 }), gen({ throw: 2 })]; // a throw: [cocked back, let fly] (rigs that draw pose.throw; battle.js throwAct)
    if (reg ? reg.opts.fly : DRAGONS[key]) set.fly = [gen({ wing: 1, walk: 0 }), gen({ wing: 2, walk: 0 }), gen({ wing: 1, atk: 1 }), gen({ wing: 2, atk: 1 })]; // [3]: striking / breathing with the wings down, so wings keep beating
    if (set.fly && reg && reg.opts.atkVars) { set.flyAtkV = {}; for (const v of reg.opts.atkVars) set.flyAtkV[v] = gen({ wing: 1, atk: 1, atkVar: v }); } // the same variants struck on the wing
    if (reg ? reg.opts.shoot : SPEC[key] && SPEC[key].weapon === 'bow') set.shoot = gen({ shoot: true });
    if (set.shoot && set.fly && reg && reg.opts.shoot) set.flyShoot = [gen({ wing: 1, walk: 0, shoot: true }), gen({ wing: 2, walk: 0, shoot: true })]; // casting while flying (wings keep beating)
    // shield bearers that block: [raising, shield up] × the four walk frames (the legs keep stepping behind the shield)
    if (reg && reg.opts.block && (typeof reg.opts.block !== 'function' || reg.opts.block(tier))) set.block = [1, 2].map((lv) => lazy((w) => gen({ walk: w, block: lv })));
    set.h = set.walk[0].h;
    set.face = set.walk[0].face; if (G.Slow) G.Slow.made('set ' + ck, mk0);
    return (cache[ck] = set);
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
    if (type === 'mushroom') { const [c, g] = canvas(11, 10), P = pen(g); P.r(4.5, 5, 2, 4, '#efe6d2'); P.e(5.5, 5, 4, 2.6, '#d8342a'); P.r(2, 6, 7, 1, '#9a1e18'); P.px(4, 4, '#fff'); P.px(7, 5, '#fff'); return finish(c, { seed, noise: 0 }); }
    if (type === 'crystal' || type === 'icerock') { const [c, g] = canvas(10, 12), P = pen(g); const col = type === 'crystal' ? '#8a6ad8' : '#cfe8f4'; P.p([[5, 0], [8, 11], [2, 11]], col); P.p([[2, 5], [3, 11], [0, 11]], shade(col, -0.2)); return finish(c, { seed }); }
    if (type === 'ember') { const [c, g] = canvas(10, 7), P = pen(g); P.e(5, 4, 4.5, 2.8, '#3a2e28'); P.px(4, 3, '#ff7a2a'); P.px(6, 4, '#ffb040'); return finish(c, { seed }); }
    if (type === 'bones') { const [c, g] = canvas(10, 7), P = pen(g); P.l(1, 5, 9, 2, 1.4, '#e8dcc0'); P.e(3, 3, 2, 1.8, '#e8dcc0'); return finish(c, { seed }); }
    const [c, g] = canvas(12, 8), P = pen(g); P.e(6, 5, 5.5, 3, '#7a7a80'); P.e(5, 4, 3, 1.5, '#9a9aa0'); return finish(c, { seed });
  }

  // ---------- relic icons ----------
  // each relic's own 16x16 pixel art, lit from the top-left (finish() adds the outline). A relic whose old icon is shared
  // with a trait, the map or the money counter (coin, clover, chest, banner, stone, belt, skull) draws under its own r_
  // key, so those stay exactly as they are.
  const RF = { seed: 5, noise: 0.03, grad: 0.05 };
  const rBall = (P, cx, cy, rx, ry, ramp, skip) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy; if (d > 1 || (skip && skip(x, y))) continue;
      const nz = Math.sqrt(1 - d), lum = -0.5 * dx - 0.55 * dy + 0.66 * nz;
      P.px(x, y, lum > 0.86 ? ramp[3] : lum > 0.55 ? ramp[2] : lum > 0.18 ? ramp[1] : ramp[0]);
    }
  };
  // a tube along a quadratic curve, radius r0..r1, shaded across its width (lit side toward the top-left)
  const rTube = (P, x0, y0, cx, cy, x1, y1, r0, r1, ramp, band) => {
    const S = []; for (let i = 0; i <= 80; i++) { const t = i / 80, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
      const x = a * x0 + b * cx + c * x1, y = a * y0 + b * cy + c * y1, tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), ty = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy), L = Math.hypot(tx, ty) || 1;
      S.push([x, y, -ty / L, tx / L, t]); }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let best = null, bd = 1e9; for (const s of S) { const d = (x + 0.5 - s[0]) ** 2 + (y + 0.5 - s[1]) ** 2; if (d < bd) { bd = d; best = s; } }
      const r = r0 + (r1 - r0) * best[4]; if (Math.sqrt(bd) > r) continue;
      let nx = best[2], ny = best[3]; if (nx + ny > 0) { nx = -nx; ny = -ny; } // the normal that faces up-left
      const off = ((x + 0.5 - best[0]) * nx + (y + 0.5 - best[1]) * ny) / r; // +1 lit edge .. -1 shadow edge
      const R = band && band(best[4]) || ramp;
      P.px(x, y, off > 0.45 ? R[3] : off > 0.0 ? R[2] : off > -0.5 ? R[1] : R[0]);
    }
  };

  const RELIC_ART = {
    // Haggler's Coin: a thick gold coin, stamped with a crown, with a bite taken out of its edge (tested, of course)
    r_coin: (P) => {
      const C = ['#7a4808', '#b07814', '#e0a820', '#f8d048', '#fff6c0'];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const dx = x + 0.5 - 7.5, dy = y + 0.5 - 8.5, d = Math.hypot(dx, dy); if (d > 6.5) continue;
        if (Math.hypot(x + 0.5 - 13.4, y + 0.5 - 3.6) < 2.5) continue; // the bite
        const l = (-dx - dy) / (d || 1);
        let col; if (d > 5.2) col = l > 0.5 ? C[3] : l > -0.35 ? C[2] : C[1]; else if (d > 4.2) col = l > 0.35 ? C[1] : l < -0.4 ? C[3] : C[2]; else col = dx + dy < -2.5 ? C[3] : C[2];
        P.px(x, y, col);
      }
      for (const [x, y] of [[5, 6], [7, 6], [9, 6], [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8]]) P.px(x, y, C[1]); // the stamped crown
      for (let x = 5; x <= 9; x++) P.px(x, 9, C[3]); P.px(6, 8, C[0]); P.px(8, 8, C[0]); // its raised lip; jewels
      for (const [x, y] of [[11, 5], [12, 6], [10, 4]]) P.px(x, y, C[1]); // tooth marks round the bite
      P.px(3, 5, C[4]); P.px(4, 4, C[4]); P.px(3, 4, '#ffffff'); // glint
    },
    // Four-Leaf Clover: four heart-shaped leaves with pale veins, a curled stem, a bead of dew
    r_clover: (P) => {
      const G = ['#1a6026', '#2e9640', '#4ec05a', '#9ae894'], cx = 8, cy = 6.9;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const px = x + 0.5, py = y + 0.5, sx = px < cx ? -1 : 1, sy = py < cy ? -1 : 1, ux = (px - cx) * sx, uy = (py - cy) * sy;
        const hub = Math.hypot(px - cx, py - cy) < 1.3; if (!hub && (ux < 0.7 || uy < 0.7)) continue; // the leaves part along the axes
        const a = 4.2, b = 2.4, r = 2.05, lob = Math.hypot(ux - a, uy - b) <= r || Math.hypot(ux - b, uy - a) <= r;
        const wedge = ux + uy <= a + b && Math.abs(ux - uy) <= (ux + uy) * 0.62;
        if (!hub && !lob && !wedge) continue;
        const lx = px - (cx + sx * 3.3), ly = py - (cy + sy * 3.3), lum = -(lx + ly); // lit toward each leaf's top-left
        let col = lum > 1.8 ? G[3] : lum > 0.2 ? G[2] : lum > -1.6 ? G[1] : G[0];
        if (Math.abs(ux - uy) < 0.6 && ux + uy > 1.5 && ux + uy < 6.1) col = G[0]; // the vein down each leaf's middle
        P.px(x, y, col);
      }
      P.px(7, 6, '#123f1a'); P.px(8, 6, '#174f20');
      P.l(8.6, 9.6, 10.4, 14.4, 1, '#2a7a34'); P.px(11, 14, '#1d6a2a'); P.px(9, 11, '#46a650'); // the stem, curling away
      P.px(3, 3, '#f0fff4'); // a bead of dew
    },
    // War Chest: banded oak, a brass lock, gold glinting at the seam of the lid
    r_chest: (P) => {
      const W = ['#4a2a12', '#7a4824', '#a86c38', '#d0965a'], I = ['#2e2e38', '#6a6c7a', '#b8bcc8'], Gd = ['#b07a14', '#f0c030', '#fff2a8'];
      P.r(4, 3, 8, 1, W[2]); P.r(3, 4, 10, 1, W[2]); P.r(2, 5, 12, 1, W[1]); P.r(5, 3, 5, 1, W[3]); P.r(4, 4, 3, 1, W[3]); // domed lid
      P.r(2, 6, 12, 1, W[0]); P.r(5, 6, 2, 1, Gd[1]); P.r(9, 6, 2, 1, Gd[1]); P.px(6, 6, Gd[2]); P.px(10, 6, Gd[2]); P.px(8, 6, Gd[0]); // gold at the seam
      P.r(2, 7, 12, 7, W[2]); P.r(2, 7, 12, 1, W[3]); P.r(2, 9, 12, 1, W[1]); P.r(2, 12, 12, 1, W[1]); P.r(2, 13, 12, 1, W[0]); // planks
      P.px(3, 8, W[3]); P.px(9, 10, W[3]); P.px(6, 11, W[1]); P.px(12, 8, W[1]); // grain
      for (const x of [4, 11]) { P.r(x, 3, 1, 11, I[1]); P.px(x, 4, I[2]); P.px(x, 7, I[2]); P.px(x, 10, I[2]); P.px(x, 13, I[0]); } // iron bands, rivets
      P.r(7, 7, 2, 3, Gd[0]); P.px(7, 7, Gd[1]); P.px(8, 7, Gd[1]); P.px(7, 8, '#2a1606'); P.px(7, 9, '#2a1606'); // brass lock, keyhole
      P.px(13, 13, Gd[1]); P.px(14, 13, Gd[0]); P.px(13, 12, Gd[2]); // a coin dropped beside it
    },
    // War Banner: a blue swallowtail on a pole with a gilt spearhead, folds in the cloth, a golden sun
    r_banner: (P) => {
      const B = ['#1a3290', '#2a52cc', '#4a7cff', '#8ab2ff'], Gd = ['#a87010', '#f0c030', '#fff0a0'];
      P.r(3, 3, 1, 12, '#5a3a1e'); P.px(3, 4, '#8a6238'); P.px(3, 7, '#8a6238'); P.px(3, 14, '#3a2412'); // pole
      P.px(3, 1, Gd[2]); P.px(3, 2, Gd[1]); P.px(2, 2, Gd[0]); P.px(4, 2, Gd[0]); // spearhead
      P.p([[4, 3], [14, 3], [12, 7], [14, 11], [4, 11]], B[1]); // cloth
      P.r(4, 3, 10, 1, Gd[1]); P.px(5, 3, Gd[2]); P.px(13, 3, Gd[0]); // gilt top edge
      for (let y = 4; y < 11; y++) { P.px(6, y, B[2]); P.px(7, y, B[3]); P.px(9, y, B[0]); P.px(10, y, B[1]); P.px(12, y, B[0]); } // folds
      P.r(4, 4, 1, 7, B[0]);
      for (const [x, y, c] of [[8, 6, Gd[1]], [9, 6, Gd[1]], [8, 7, Gd[1]], [9, 7, Gd[0]], [8, 5, Gd[2]], [10, 7, Gd[0]], [7, 7, Gd[1]], [9, 8, Gd[0]], [8, 8, Gd[1]]]) P.px(x, y, c); // the sun
      P.px(5, 12, Gd[1]); P.px(5, 13, Gd[0]); // a tassel
    },
    // Whetstone: a grey bar of stone in perspective, gritty, a bright streak where the blade ran, sparks
    r_stone: (P) => {
      const S = ['#44444e', '#686874', '#9494a0', '#c4c8d2', '#eef0f6'], W = ['#4a2a12', '#7a4824', '#a86c38'];
      P.r(1, 11, 14, 3, W[1]); P.r(1, 11, 14, 1, W[2]); P.r(1, 13, 14, 1, W[0]); P.px(2, 12, W[2]); P.px(12, 12, W[0]); // a wooden holder
      P.r(4, 6, 10, 1, S[3]); P.r(3, 7, 10, 1, S[3]); P.px(3, 7, S[2]); // top face
      P.r(2, 8, 11, 3, S[2]); P.r(2, 10, 11, 1, S[1]); // front face
      P.r(13, 7, 1, 4, S[1]); P.px(13, 7, S[2]); P.px(14, 6, S[2]); P.r(14, 7, 1, 3, S[0]); // the end
      P.r(6, 6, 4, 1, S[4]); P.r(5, 7, 3, 1, S[4]); // the honed streak
      for (const [x, y] of [[4, 9], [7, 9], [10, 8], [11, 10], [5, 10], [9, 10]]) P.px(x, y, S[1]); for (const [x, y] of [[3, 8], [8, 8], [12, 9]]) P.px(x, y, S[3]); // grit
      P.px(8, 4, '#fff4c0'); P.px(9, 3, '#ffd060'); P.px(10, 4, '#ffe890'); P.px(7, 3, '#ffb030'); P.px(11, 2, '#ffd060'); // sparks
    },
    // Bandolier: a stitched leather strap with an iron buckle and three potion vials in its loops
    r_belt: (P) => {
      const L = ['#3a2210', '#6a4222', '#8e5c30', '#b47c46'];
      const V = [['#7a1414', '#d83a3a', '#ff8a7a'], ['#183a8a', '#3a6ad8', '#8ab4ff'], ['#16602a', '#36a848', '#86e88a']];
      V.forEach((v, i) => { const x = 4 + i * 3.5 | 0; P.px(x + 1, 2, '#c89a5a'); P.px(x + 1, 3, '#e8e0d0'); // cork, glass neck
        P.r(x, 4, 3, 5, v[1]); P.r(x + 2, 4, 1, 5, v[0]); P.px(x, 5, v[2]); P.px(x, 6, v[2]); P.r(x, 4, 3, 1, '#e8f0f8'); P.px(x + 1, 7, v[2]); });
      P.r(1, 9, 14, 3, L[2]); P.r(1, 9, 14, 1, L[3]); P.r(1, 11, 14, 1, L[1]); P.r(1, 12, 14, 1, L[0]); // strap
      for (let x = 4; x < 15; x += 2) P.px(x, 10, L[1]); // stitches
      V.forEach((v, i) => { const x = 4 + i * 3.5 | 0; P.r(x - 1, 9, 5, 3, L[1]); P.r(x - 1, 9, 5, 1, L[2]); }); // the loops over each vial
      P.r(1, 8, 3, 5, '#6a6c78'); P.r(2, 9, 1, 3, L[0]); P.px(1, 8, '#b8bcc8'); P.px(3, 12, '#3a3a44'); // buckle
    },
    // Trophy Rack: a horned skull mounted on a wooden plank
    r_skull: (P) => {
      const B = ['#7a7062', '#b0a690', '#dcd2b8', '#faf4e0'], W = ['#4a2a12', '#7a4824', '#a86c38'];
      P.r(1, 12, 14, 2, W[1]); P.r(1, 12, 14, 1, W[2]); P.r(1, 14, 14, 1, W[0]); P.px(2, 13, '#b8bcc8'); P.px(13, 13, '#b8bcc8'); // the plank, nails
      P.l(3.5, 6, 1.5, 2.5, 1.2, '#cdbf98'); P.l(12.5, 6, 14.5, 2.5, 1.2, '#cdbf98'); P.px(1, 2, '#efe6cc'); P.px(14, 2, '#efe6cc'); // horns
      rBall(P, 8, 6.6, 4.6, 4.2, B); // the cranium
      P.r(5, 9, 6, 3, B[1]); P.r(5, 9, 6, 1, B[2]); P.r(10, 9, 1, 3, B[0]); // jaw
      for (const x of [5, 7, 9]) P.px(x, 11, '#3a3028'); // gaps between the teeth
      P.r(5, 6, 2, 2, '#1a1414'); P.r(9, 6, 2, 2, '#1a1414'); P.px(5, 6, '#3a2c2c'); P.px(9, 6, '#3a2c2c'); // sockets
      P.px(7, 8, '#2a2020'); P.px(8, 8, '#2a2020'); // nose
      P.px(10, 3, B[0]); P.px(11, 4, B[0]); P.px(11, 5, B[0]); // a crack
    },
    // Overstuffed Packs: a bulging purple booster with crimped ends, a gold star, a card poking out of the top
    pack: (P) => {
      const V = ['#3e1468', '#6a24a8', '#9a44f0', '#c88cff', '#f0e0ff'];
      P.r(6, 0, 4, 3, '#f4ecd8'); P.px(6, 0, '#fffaf0'); P.r(9, 1, 1, 2, '#c8bca0'); P.px(7, 1, '#d84a4a'); // a card poking out
      P.r(3, 2, 10, 13, V[2]); P.r(2, 5, 12, 7, V[2]); // the bulging body
      P.r(3, 3, 2, 11, V[3]); P.r(2, 5, 1, 7, V[3]); P.r(11, 3, 2, 11, V[1]); P.r(13, 5, 1, 7, V[1]); P.px(4, 4, V[4]); // its roundness
      for (let x = 3; x < 13; x++) { P.px(x, 2, x % 2 ? V[3] : V[1]); P.px(x, 14, x % 2 ? V[1] : V[0]); } // crimped ends
      for (const [x, y, c] of [[8, 5, '#fff0a0'], [7, 6, '#f0c030'], [8, 6, '#f0c030'], [9, 6, '#f0c030'], [6, 7, '#f0c030'], [7, 7, '#f0c030'], [8, 7, '#f0c030'], [9, 7, '#f0c030'], [10, 7, '#f0c030'], [7, 8, '#c8901a'], [9, 8, '#c8901a'], [8, 8, '#f0c030']]) P.px(x, y, c); // the star
      P.r(5, 11, 6, 1, V[1]); P.r(6, 12, 4, 1, V[1]); // a seam bulging
    },
    // War Horn: a curved ivory horn with bronze bands, a dark mouth, a gilt mouthpiece and a leather strap
    horn: (P) => {
      const I = ['#8a6a3a', '#c4a464', '#e8d098', '#fff4cc'], Z = ['#6a3e10', '#a86a1e', '#d8963a', '#ffd07a'];
      P.l(5, 10, 11, 9, 1, '#6a4222'); P.l(7, 11, 10, 10.5, 1, '#5a3418'); // the strap, slung under it
      rTube(P, 3, 13.2, 3.4, 5.8, 12.6, 4.4, 0.8, 2.9, I, (t) => (t > 0.38 && t < 0.47) || (t > 0.72 && t < 0.8) ? Z : t < 0.09 ? Z : null);
      P.e(13, 4.4, 1.6, 2.4, '#3a2412'); P.px(13, 3, '#5a3a1e'); // the mouth
    },
    // Ironbark Salve: a clay jar, its wooden lid set aside on top, green salve brimming and dripping, a leaf label
    salve: (P) => {
      const C = ['#4a2e1a', '#7a5434', '#a47a4a', '#c89a64'], S = ['#2e6a1e', '#5aaa3a', '#9ade6a', '#d0f8a0'];
      rBall(P, 8, 10.4, 5.6, 4.4, C); // the jar
      P.r(5, 5, 6, 2, C[2]); P.r(5, 5, 6, 1, C[3]); P.r(10, 5, 1, 2, C[1]); // neck
      P.r(4, 4, 8, 1, S[1]); P.r(5, 3, 6, 1, S[2]); P.px(6, 3, S[3]); P.px(9, 4, S[0]); // salve heaped over the rim
      P.px(4, 5, S[1]); P.px(4, 6, S[1]); P.px(4, 7, S[0]); // a drip
      P.r(6, 9, 5, 3, '#e8d8a8'); P.r(6, 11, 5, 1, '#c8b080'); P.px(8, 10, S[0]); P.px(7, 10, S[1]); P.px(9, 9, S[1]); // label with a leaf
      P.r(12, 4, 2, 5, '#5a3a22'); P.r(12, 4, 1, 5, '#8a6238'); P.px(13, 8, '#3a2414'); // the lid, set aside, leaning on the jar
    },
    // Field Medic: a canvas satchel with a red cross, a grey handle, a strap and buckle, a bandage roll peeking out
    medkit: (P) => {
      const C = ['#8e8878', '#c4bca8', '#e6e0d0', '#faf6ec'], R = ['#8a1a24', '#d8384a', '#ff7080'];
      P.r(5, 2, 6, 1, '#6a6c7a'); P.r(4, 3, 1, 2, '#6a6c7a'); P.r(11, 3, 1, 2, '#6a6c7a'); P.px(5, 2, '#a8acb8'); // handle
      P.r(2, 5, 12, 8, C[2]); P.r(3, 13, 10, 1, C[1]); P.r(2, 5, 12, 1, C[3]); P.r(2, 5, 1, 8, C[3]); P.r(13, 6, 1, 7, C[1]); P.r(3, 12, 10, 1, C[1]); // the bag
      P.r(2, 7, 12, 1, C[1]); // the flap's edge
      P.r(7, 8, 2, 5, R[1]); P.r(5, 9, 6, 2, R[1]); P.px(7, 8, R[2]); P.px(5, 9, R[2]); P.px(6, 9, R[2]); P.px(8, 12, R[0]); P.px(10, 10, R[0]); P.px(9, 10, R[0]); // the cross
      P.r(12, 3, 2, 3, '#f4efe2'); P.px(13, 4, '#c8c0b0'); P.px(12, 3, '#ffffff'); // bandage roll
      P.r(3, 6, 1, 2, '#7a5a3a'); P.px(3, 7, '#b8bcc8'); // strap buckle
    },
    // Quartermaster: a burlap coin sack tied with rope, a coin stitched on, coins spilling at its foot
    sack: (P) => {
      const B = ['#4e3418', '#7e5a32', '#a47c4a', '#c8a066'], Gd = ['#b07a14', '#f0c030', '#fff2a8'];
      rBall(P, 8, 10.6, 5.6, 4.2, B); // the sack
      P.p([[5, 7], [11, 7], [12, 3], [10, 4], [8, 2.6], [6, 4], [4, 3]], B[2]); P.px(5, 4, B[3]); P.px(8, 3, B[3]); P.px(11, 4, B[1]); // the gathered neck
      P.r(5, 6, 7, 1, '#d8c08a'); P.px(5, 6, '#f0dcaa'); P.px(11, 6, '#8a7040'); P.px(4, 7, '#d8c08a'); // rope
      for (const [x, y] of [[4, 10], [6, 12], [10, 9], [11, 12], [7, 9]]) P.px(x, y, B[1]); // weave
      rBall(P, 8, 10.4, 2, 2, [Gd[0], Gd[1], Gd[1], Gd[2]]); P.px(8, 10, Gd[0]); // stitched coin
      P.px(13, 14, Gd[1]); P.px(14, 14, Gd[0]); P.px(13, 13, Gd[2]); P.px(2, 14, Gd[1]); // spilled coins
    },
    // Tamer's Whistle: a silver whistle (window on top, round chamber), its cord hanging from the round end
    whistle: (P) => {
      const S = ['#4e525e', '#868c9a', '#c0c6d2', '#f0f4fa'];
      P.l(13.4, 11.6, 14.6, 14.6, 1, '#a07a4a'); P.px(14, 15, '#7a5a34'); // cord
      P.r(1, 6, 9, 4, S[2]); P.r(1, 6, 9, 1, S[3]); P.r(1, 9, 9, 1, S[1]); P.r(1, 6, 1, 4, S[1]); // the tube, mouthpiece end
      rBall(P, 11, 8.6, 3.4, 3.4, S); // the round chamber
      P.e(11, 8.6, 1.4, 1.4, S[0]); // its hole
      P.r(4, 6, 3, 1, '#2a2a34'); P.px(7, 6, S[0]); // the window
      P.px(12, 5, '#ffffff'); P.px(3, 7, '#ffffff'); // glints
      P.px(13, 11, '#d8d0c0'); // the ring the cord ties to
    },
    // Treasure Map: a parchment rolled at one end, a dotted trail over hills to a red X, a torn corner
    tmap: (P) => {
      const M = ['#9a7a48', '#c8a870', '#e2ca92', '#f6e6b8'];
      P.r(3, 3, 11, 10, M[2]); P.r(4, 3, 10, 1, M[3]); P.r(13, 4, 1, 8, M[1]); P.r(3, 12, 10, 1, M[1]); P.px(13, 3, M[1]); // the sheet, its corner torn away
      P.r(1, 2, 2, 12, M[1]); P.r(1, 2, 1, 12, M[3]); P.px(2, 2, M[0]); P.px(2, 13, M[0]); P.px(1, 13, M[0]); // the roll
      P.px(5, 5, '#8a7a5a'); P.px(4, 6, '#8a7a5a'); P.px(6, 6, '#8a7a5a'); P.px(4, 7, '#a89a78'); // a hill
      for (const [x, y] of [[4, 11], [6, 10], [7, 9], [8, 8]]) P.px(x, y, '#6a4a2a'); // the dashed trail
      for (const [x, y, c] of [[9, 5, '#e0402a'], [12, 5, '#e0402a'], [10, 6, '#e0402a'], [11, 6, '#c0301a'], [10, 7, '#c0301a'], [11, 7, '#e0402a'], [9, 8, '#c0301a'], [12, 8, '#a02014']]) P.px(x, y, c); // a bold red X
    },
    // Guild Charter: a parchment with rolled ends, ruled lines, a red wax seal with ribbon tails
    charter: (P) => {
      const M = ['#a88a58', '#d0b884', '#ece0c0', '#fff6e0'];
      P.r(3, 3, 10, 10, M[2]); P.r(3, 3, 10, 1, M[3]); P.r(12, 3, 1, 10, M[1]); // sheet
      P.r(2, 2, 12, 1, M[1]); P.r(2, 1, 12, 1, M[3]); P.px(2, 2, M[0]); P.px(13, 2, M[0]); // top roll
      P.r(2, 13, 12, 1, M[1]); P.r(2, 14, 12, 1, M[0]); P.px(2, 13, M[3]); // bottom roll
      P.r(5, 5, 6, 1, '#7a5a34'); P.r(5, 7, 5, 1, '#8a6a44'); P.r(5, 9, 3, 1, '#8a6a44'); P.px(6, 4, '#c8901a'); P.px(9, 4, '#c8901a'); // writing, gilt capital
      P.l(9.5, 12, 8.5, 14.5, 1, '#c03020'); P.l(10.5, 12, 11.5, 14.5, 1, '#9a2018'); // ribbon tails
      rBall(P, 10.2, 10.6, 2.4, 2.4, ['#7a1410', '#c0301a', '#e85a3a', '#ff9a7a']); P.px(10, 10, '#8a1a14'); // wax seal
    },
    // Loaded Dice: a white die with black pips in front, an ivory one with red pips behind, both in three-quarter view
    // Merchant's Wagon: an arched canvas cover on ribs, a plank body with a red stripe, spoked wheels, a lantern
    wagon: (P) => {
      const C = ['#a89878', '#d4c4a0', '#ece0c0', '#fff8e4'], W = ['#4a2a12', '#7a4824', '#a86c38'];
      P.p([[3, 7], [3.5, 3.5], [6, 1.8], [10, 1.8], [12.5, 3.5], [13, 7]], C[2]); P.r(4, 2, 2, 5, C[3]); P.r(11, 3, 2, 4, C[1]); // canvas
      for (const x of [6, 9]) P.r(x, 2, 1, 5, C[0]); // ribs
      P.r(2, 7, 12, 4, W[2]); P.r(2, 7, 12, 1, W[1]); P.r(2, 10, 12, 1, W[0]); P.r(2, 8, 12, 1, '#c0402a'); P.px(3, 8, '#e86a4a'); // body
      P.px(14, 6, '#ffd060'); P.px(14, 7, '#c8901a'); P.px(14, 5, '#5a5a66'); // lantern
      for (const cx of [4.5, 11.5]) { const x0 = Math.floor(cx) - 2; // a wheel: an iron-shod rim, four spokes, a hub
        P.r(x0 + 1, 10, 3, 1, '#8a6238'); P.r(x0, 11, 1, 3, '#6a4828'); P.r(x0 + 4, 11, 1, 3, '#3a2412'); P.r(x0 + 1, 14, 3, 1, '#3a2412');
        P.px(x0 + 2, 11, '#a87a48'); P.px(x0 + 1, 12, '#a87a48'); P.px(x0 + 3, 12, '#6a4828'); P.px(x0 + 2, 13, '#6a4828'); P.px(x0 + 2, 12, '#d8b060'); }
    },
  };

  // ---------- ICONS ----------
  function icon(kind, col) {
    const [c, g] = canvas(16, 16), P = pen(g);
    switch (kind) {
      // relics drawn under their own keys (their old icons are shared with traits, the map and the money counter)
      case 'r_coin': RELIC_ART.r_coin(P); return finish(c, RF);
      case 'r_clover': RELIC_ART.r_clover(P); return finish(c, RF);
      case 'r_chest': RELIC_ART.r_chest(P); return finish(c, RF);
      case 'r_banner': RELIC_ART.r_banner(P); return finish(c, RF);
      case 'r_stone': RELIC_ART.r_stone(P); return finish(c, RF);
      case 'r_belt': RELIC_ART.r_belt(P); return finish(c, RF);
      case 'r_skull': RELIC_ART.r_skull(P); return finish(c, RF);
      case 'wagon': RELIC_ART.wagon(P); return finish(c, RF);
      case 'coin': P.e(8, 8, 6, 6, '#f0c030'); P.e(8, 8, 3.5, 3.5, '#d89a18'); P.r(7, 5, 2, 6, '#fff0a0'); break;
      case 'gem': P.p([[8, 2], [14, 7], [8, 14], [2, 7]], col); P.p([[8, 2], [11, 7], [8, 9], [5, 7]], shade(col, 0.4)); break;
      case 'scroll': P.r(3, 4, 10, 8, '#e8d8a8'); P.e(3, 8, 1.6, 4.2, '#c8b080'); P.e(13, 8, 1.6, 4.2, '#c8b080'); P.r(5, 6, 6, 1, '#7a5a34'); P.r(5, 9, 5, 1, '#7a5a34'); break;
      case 'chest': P.r(2, 6, 12, 8, '#8a5a2a'); P.e(8, 6, 6, 3, '#9a6a34'); P.r(2, 8, 12, 1, '#e0b040'); P.r(7, 8, 2, 3, '#e0b040'); break;
      case 'lonechest': { // the map's treasure (user, 27 Dec: "Simplify the chest icon node a tiny bit to match the others more"): the chest of the treasure screens in the plain shapes of the other marks: oak, two iron straps, a brass lock
        P.r(3, 3, 10, 1, '#b87c42'); P.r(2, 4, 12, 3, '#a56a36'); P.r(2, 7, 12, 1, '#3a2010'); P.r(2, 8, 12, 5, '#8c5729'); P.r(2, 10, 12, 1, '#7a4a22'); for (const x of [4, 11]) { P.r(x, 3, 1, 10, '#b4bac6'); P.px(x, 7, '#5a5e6a'); } P.r(7, 6, 2, 4, '#f2c23e'); P.px(8, 9, '#b8861e'); P.r(7, 8, 2, 1, '#3a2408'); break; }
      case 'clover': for (const [x, y] of [[6, 5], [10, 5], [6, 9], [10, 9]]) P.e(x, y, 2.6, 2.6, '#4cc05a'); P.l(8, 9, 10, 15, 1, '#2e8a3a'); break;
      case 'banner': P.r(3, 1, 1, 14, '#6b4a2e'); P.p([[4, 2], [14, 2], [12, 6], [14, 10], [4, 10]], '#3d6bff'); P.e(9, 6, 2, 2, '#ffc531'); break;
      case 'stone': P.e(8, 9, 6, 3.4, '#8a8a92'); P.l(3, 6, 13, 6, 1, '#cfd4dc'); break;
      case 'belt': P.r(1, 7, 14, 3, '#6b4a2e'); for (const x of [3, 7, 11]) P.r(x, 4, 2, 4, ['#ff4a4a', '#4a8aff', '#4cc05a'][x % 3]); break;
      case 'skull': P.e(8, 7, 5, 4.6, '#e8e0cc'); P.r(5, 10, 6, 3, '#e8e0cc'); P.r(5, 6, 2, 2, '#1a1414'); P.r(9, 6, 2, 2, '#1a1414'); P.r(6, 10, 1, 3, '#5e523e'); P.r(9, 10, 1, 3, '#5e523e'); /* (two shaded lines: its teeth. User, 29 Dec) */ break;
      case 'pack': RELIC_ART.pack(P); return finish(c, RF);
      case 'sword': P.l(3, 13, 12, 3, 2, '#dfe4ea'); P.l(4, 9, 7, 12, 1.4, '#a07a30'); break;
      case 'shield': P.p([[3, 3], [13, 3], [13, 8], [8, 14], [3, 8]], '#5a7ab0'); P.r(7, 4, 2, 8, '#c8d0dc'); break;
      case 'heart': P.e(5.5, 6, 3, 3, '#e8384a'); P.e(10.5, 6, 3, 3, '#e8384a'); P.p([[2.6, 7], [13.4, 7], [8, 14]], '#e8384a'); break;
      case 'flame': P.e(8, 10, 4, 4, '#ff6a1a'); P.p([[4, 10], [8, 1], [12, 10]], '#ff8a2a'); P.e(8, 11, 2, 2.4, '#ffe060'); break;
      case 'bolt': P.p([[9, 1], [4, 9], [8, 9], [6, 15], [12, 6], [8, 6]], '#ffe060'); break;
      case 'drum': P.e(8, 5, 6, 2.4, '#e8d8b0'); P.r(2, 5, 12, 7, '#a0402a'); P.e(8, 12, 6, 2.4, '#802a1a'); break;
      case 'meteor': P.l(14, 2, 6, 10, 3, '#ff8a2a'); P.e(5, 11, 4, 4, '#6a5040'); P.e(4, 10, 1.6, 1.6, '#ff6a1a'); break;
      case 'map': P.r(2, 3, 12, 10, '#d8c090'); P.l(4, 11, 7, 6, 1, '#a03020'); P.l(7, 6, 12, 8, 1, '#a03020'); break;
      case 'tent': { // ours: blue cloth hemmed in gold, like our flag (user, 27 Dec: "the tent should be blue"); its outline comes with every icon's
        const T = ['.......pp.......', '.......oo.......', '......LMDD......', '......LMDD......', '.....LLMDDg.....', '.....LMMDDg.....', '....LLMMDDDg....', '....LMMooDDg....', '...LLMMkkDDDg...', '...LLMokkoDDg...', '..LLMMokkoDDDg..', '..LLMokkkkoDDg..', '.oooookkkkooooo.'], C = { k: '#1c1622', L: '#7aa4ff', M: '#3f6ef0', D: '#2648b8', g: '#1a3088', o: '#f0cc70', p: '#b08850' };
        T.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (C[row[x]]) P.r(x, y + 1, 1, 1, C[row[x]]); }); break; }
      case 'castle': // (a fortress. User, 31 Dec: "make the fortress node icon symmetrical instead of the right side being a pixel off, and then make the top flag not cut off at the top": eleven wide, the gate and the flag's pole in its middle, a free row over the flag for its outline)
        P.r(2, 8, 11, 7, '#8a8a92'); for (const x of [2, 6, 10]) P.r(x, 5, 3, 3, '#8a8a92'); P.r(6, 11, 3, 4, '#2a2020'); P.px(7, 10, '#2a2020'); P.r(7, 1, 1, 4, '#d8b46a'); P.r(8, 1, 2, 3, '#e8384a'); P.px(10, 2, '#e8384a'); break;
      case 'paw': { // beast dens: a pixel paw, each toe its own bean with clear air between it, the pad and its neighbours
        const T = '#c09060', S = '#8e6440', H = '#e4bc8a', D = '#5a3a22';
        const toe = (x, y) => { P.px(x, y, H); P.px(x + 1, y, T); P.px(x, y + 1, T); P.px(x + 1, y + 1, T); P.px(x, y + 2, S); P.px(x + 1, y + 2, S); };
        toe(5, 3); toe(9, 3); toe(2, 6); toe(12, 6);
        for (const [y, a, b] of [[9, 6, 9], [10, 5, 10], [11, 4, 11], [12, 4, 11], [13, 5, 10]]) for (let x = a; x <= b; x++) P.px(x, y, T);
        for (let x = 6; x <= 9; x++) P.px(x, 9, H); P.px(5, 10, H);
        for (let x = 5; x <= 10; x++) P.px(x, 13, S); P.px(4, 12, S); P.px(11, 12, S); P.px(7, 13, D); P.px(8, 13, D);
        break; }
      case 'leaf': { // plants: a broad leaf on a thorned stem, its pale midrib running up to the tip, lit from the top left
        const K = { l: '#a6ecbe', L: '#6fd49a', m: '#3fae7a', d: '#2a8260', D: '#1c5c48', v: '#d8f6d0', t: '#8a5a34', T: '#5e3a20', r: '#ff6a86', R: '#c8345a' };
        ['................',
          '...........lLm..',
          '.......lLLmmmvm.',
          '.....lLLLmmmvmd.',
          '....lLLvmmmvmdd.',
          '...lLLmmvmvmddD.',
          '..lLLvmmmvvdddD.',
          '..LLmmvmvmdvddD.',
          '..LmmmmvvdddvD..',
          '..mmmvmvdvddDD..',
          '..mmmmvddddvD...',
          '...mmvtdddDD....',
          '....vt.DDD......',
          '.rRtt...........',
          '..rtT...........',
          '..tT............'].forEach((r, y) => { for (let x = 0; x < 16; x++) if (K[r[x]]) P.r(x, y, 1, 1, K[r[x]]); }); } break;
      case 'question': { // a crisp pixel '?': two-pixel stroke with a proper hook, a separate dot, dark outline, soft shading
        P.e(8, 8, 6.7, 6.7, '#2457c4'); P.e(8, 8.4, 5.7, 5.4, '#3d8bff'); P.e(6.4, 5.4, 2.8, 1.7, '#78b4ff');
        const Q = [[6, 3], [7, 3], [8, 3], [9, 3], [5, 4], [6, 4], [9, 4], [10, 4], [5, 5], [6, 5], [9, 5], [10, 5], [9, 6], [10, 6], [8, 7], [9, 7], [7, 8], [8, 8], [7, 9], [8, 9], [7, 11], [8, 11], [7, 12], [8, 12]];
        for (const [x, y] of Q) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.px(x + dx, y + dy, '#0f1d46');
        for (const [x, y] of Q) P.px(x, y, '#ffffff');
        for (const [x, y] of [[10, 5], [10, 6], [9, 7], [8, 9], [8, 12]]) P.px(x, y, '#cfe0ff');
        break; }
      case 'crown': P.p([[2, 12], [2, 5], [5, 8], [8, 3], [11, 8], [14, 5], [14, 12]], '#ffc531'); P.e(8, 9, 1.4, 1.4, '#ff3d5e'); break;
      case 'club': { // battle nodes: a chunky wooden club with a leather grip; its head swells round toward the end, with a
        // knot bulging out of one side (so it isn't a perfect cylinder) and three iron studs
        const O = '#6e4828', M = '#a06a3a', L = '#d29a5e';
        P.l(3.5, 13, 8, 8.5, 2, '#5a3a20'); P.l(3.8, 12.7, 5.6, 10.9, 2.5, '#3e2614');
        for (const [x, y, r] of [[7.4, 8.6, 1.9], [8.6, 7.4, 2.3], [9.9, 6.1, 2.7], [11.2, 4.8, 3.0], [12.1, 3.9, 2.8]]) P.e(x, y, r, r, O);
        P.e(13.1, 6.1, 1.3, 1.4, O);
        for (const [x, y, r] of [[7.3, 8.4, 1.1], [8.5, 7.2, 1.4], [9.8, 5.9, 1.7], [11, 4.6, 1.9], [11.8, 3.8, 1.6]]) P.e(x, y, r, r, M);
        P.l(7.7, 7.9, 10.6, 5.0, 0.9, L); P.px(11, 2, L);
        for (const [x, y] of [[13, 4], [10, 3], [9, 7]]) { P.px(x, y, '#eef0f4'); P.px(x + 1, y + 1, '#4e4e58'); }
        break; }
      case 'shop': { // merchants: a travelling peddler's wagon, side on. A striped canopy with a gold finial and trim, a painted body with a gilt crest, a lantern on its corner, gilt wheels and a hitch pole
        const K = { r: '#8a1c26', R: '#d23444', C: '#f8ecc8', G: '#d9a02c', Y: '#ffe07a', k: '#3a2012', W: '#2f8a80', w: '#1f625e', P: '#a860e0', L: '#8a5a22', H: '#8a5a2e' };
        ['.......YY.......',
          '....RRRCCRRr....',
          '..RRCCRRRCCRRr..',
          '..RRCCRRRCCRRr..',
          '..RRCCRRRCCRRr..',
          '..YGGYGGYGGYGGG.',
          '..WWWWWWWWWWWWL.',
          '..WPWWWYYWWWPWY.',
          '..wwwwwGGwwwww..',
          '..GGGGGGGGGGGGHH',
          '...GGG....GGG...',
          '..GkkkG..GkkkG..',
          '..GkYkG..GkYkG..',
          '..GkkkG..GkkkG..',
          '...GGG....GGG...'].forEach((r, y) => { for (let x = 0; x < 16; x++) if (K[r[x]]) P.r(x, y, 1, 1, K[r[x]]); }); } break;
      case 'horn': RELIC_ART.horn(P); return finish(c, RF);
      case 'salve': RELIC_ART.salve(P); return finish(c, RF);
      case 'medkit': RELIC_ART.medkit(P); return finish(c, RF);
      case 'sack': RELIC_ART.sack(P); return finish(c, RF);
      case 'whistle': RELIC_ART.whistle(P); return finish(c, RF);
      case 'tmap': RELIC_ART.tmap(P); return finish(c, RF);
      case 'charter': RELIC_ART.charter(P); return finish(c, RF);
      case 'dice': { // Loaded Dice: two ivory cubes of one size, the second behind the first's shoulder, both showing a three. On a finer grid (26 x 26; every screen scales icons to its own size), so the pips are round and none is hidden
        const [c2, g2] = canvas(26, 26), D = pen(g2), O = '#1a1216';
        const die = (x, y, F, L, T, S, S2) => { // (x, y): the front face's top-left; a 10 x 10 face, its top and right side 3 px deep
          D.p([[x - 1, y], [x + 3, y - 4], [x + 13, y - 4], [x + 14, y - 3], [x + 14, y + 7], [x + 10, y + 11], [x, y + 11], [x - 1, y + 10]], O);
          for (let k = 0; k < 3; k++) { D.r(x + 1 + k, y - 1 - k, 10, 1, T); D.r(x + 10 + k, y - k, 1, 10, k < 1 ? S : S2); } // top, side
          D.r(x, y, 10, 10, F); D.r(x, y, 10, 1, L); D.r(x, y, 1, 10, L); D.r(x + 9, y + 1, 1, 9, S); D.r(x + 1, y + 9, 9, 1, S);
          for (const [a, b] of [[0, 0], [9, 9], [0, 9]]) D.px(x + a, y + b, O); // worn corners
          for (const k of [1, 4, 7]) { D.r(x + k, y + k, 2, 2, O); D.px(x + k + 1, y + k + 1, '#4a3c40'); }
          D.r(x + 5, y - 2, 2, 1, O); // a pip on top, seen edge-on
        };
        die(11, 5, '#e4dcc8', '#f2ecdc', '#f4eedd', '#a89c84', '#8c806a'); die(1, 14, '#f2ecdc', '#ffffff', '#ffffff', '#c0b49c', '#a09480');
        return c2; }
      case 'iou': { // Snik's IOU: a curled scrap of parchment, scrawled lines, a green goblin thumbprint and a coin pinned to it
        P.r(3, 2, 10, 12, '#3a2a1a'); P.r(4, 3, 8, 10, '#e8d8b0'); P.r(4, 3, 8, 1, '#f6ecd0'); P.r(11, 3, 1, 10, '#c8b488'); P.r(4, 12, 8, 1, '#c8b488'); // the note, lit top edge, shaded side and foot
        P.r(12, 2, 2, 2, '#3a2a1a'); P.r(12, 3, 1, 1, '#d8c498'); P.r(2, 12, 2, 2, '#3a2a1a'); P.r(3, 12, 1, 1, '#d8c498'); // curled corners
        for (const [y, w] of [[5, 6], [7, 5], [9, 4]]) P.r(5, y, w, 1, '#6a5a44'); // the scrawl
        P.e(9.5, 10.5, 1.6, 1.4, '#5a8a3a'); P.px(9, 10, '#7ab04e'); // a goblin thumbprint for a signature
        P.e(12.5, 12.5, 2.6, 2.6, '#7a5a10'); P.e(12.5, 12.5, 2, 2, '#ffd23a'); P.px(12, 11, '#fff0a0'); P.px(13, 13, '#c8941a'); // the coin pinned on
        break; }
    }
    return finish(c, { seed: 5, noise: 0.05 });
  }

  // a card's portrait: its set's first walking frame (cards.js drawArt). That is the very frame sprite() makes first, so
  // while the set isn't built it is made alone: a page of cards (the encyclopedia, a shop, a pack) no longer builds every
  // walk, attack, flight and throw frame of every unit on it just to show one picture each
  function portrait(key, tier = 1) {
    tier = Math.max(1, Math.min(3, tier | 0 || 1));
    const ck = key + '|' + tier, own = REG[key] && REG[key].opts.portrait; if (own) return pcache[ck] || (pcache[ck] = own(tier)); // (a sprite may sit for its card turned toward you: js/units/plants3.js)
    if (cache[ck]) return cache[ck].walk[0];
    return pcache[ck] || (pcache[ck] = makeGen(key, tier)({ walk: 0 }));
  }
  // (js/easel.js: is that portrait there, and here is one painted elsewhere)
  const hasPortrait = (key, tier) => { const ck = key + '|' + tier; return !!(pcache[ck] || (cache[ck] && !(REG[key] && REG[key].opts.portrait))); }, givePortrait = (key, tier, f) => { pcache[key + '|' + tier] = f; };
  const flush = () => { for (const k in cache) delete cache[k]; for (const k in pcache) delete pcache[k]; }; // drop every built set (tests: after changing G.SPRITE_PAD)
  // the empty-handed swing (a unit whose thrown weapon is stuck in someone fights on with its fists), made the first time
  // it's needed; null if this rig draws its weapon whatever the pose says (then its armed swing is used)
  function unarmedAtk(set) {
    if (!set || set._ua !== undefined) return set && set._ua;
    let r = null; try { if (set._gen) { const a = [set._gen({ atk: 1, unarmed: true }), set._gen({ atk: 2, unarmed: true })]; if (a[0] && a[1] && a[0] !== set.atk[0]) r = a; } } catch (e) { r = null; }
    Object.defineProperty(set, '_ua', { value: r, writable: true, enumerable: false }); return r;
  }
  // Canvases used over again. A new one costs fifteen times what writing on an old one does (its memory has to be found, and sooner or later cleared away), and a large fight wanted some fifteen a frame.
  // take(w, h): one at least that large (in steps of 16), with whatever was on it last; give(c): nobody needs this one any more
  // (one a little larger does as well: sizes differ from kind to kind, and the used ones of the last fight must serve the next. Too many: the size longest unused is let go, G.letGo)
  const SPARE = new Map(); let spareArea = 0; const R16 = (v) => (v > 96 ? Math.ceil(v / 32) * 32 : Math.ceil(v / 16) * 16), FIT = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) FIT.push([a * 16, b * 16]); FIT.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
  const spare = { made: 0, again: 0, take(w, h) { const W = R16(w), H = R16(h), most = W * H * 1.6; for (const [a, b] of FIT) { const W2 = W + a, H2 = H + b; if (W2 * H2 > most) continue; const k = W2 * 8192 + H2, L = SPARE.get(k); if (L && L.length) { spareArea -= W2 * H2; spare.again++; return L.pop(); } } spare.made++; return canvas(W, H); },
    give(c) { const W = c.width, H = c.height, k = W * 8192 + H; if (W % 16 || H % 16) return; const L = SPARE.get(k) || []; SPARE.delete(k); SPARE.set(k, L); L.push([c, c.getContext('2d')]); spareArea += W * H; for (const [q, l] of SPARE) { while (l.length && spareArea > 6e6 * G.Mem.k) { const o = l.shift()[0]; spareArea -= o.width * o.height; G.letGo(o); } if (!l.length) SPARE.delete(q); if (spareArea <= 6e6 * G.Mem.k) break; } } }; G.Mem.add(() => { SPARE.clear(); spareArea = 0; });
  return { spare, sprite, portrait, hasPortrait, givePortrait, register, unitDo, plain: shade0, measure, ownSide, owns: (key) => !!OWN[key], REG, tree, decor, icon, shade, hex, rng, finish, canvas, pen, veins, SPEC, flush, unarmedAtk, part, partsFrom, record, recording: () => !!(REC && REC.force) };
})();
// canvas padding per sprite key, [left, top, right, bottom] in sprite pixels, or one entry per tier (null: none). Each is the
// most any frame of that set (walk, attack, throw, fly, every variant) reaches past its old canvas, plus a pixel for the
// outline; e.g. the Solar's wings on the downstroke. Measured and checked frame by frame (anchors, faces, hands and every
// pixel land where they did) by /home/claude/work/spritebounds; a few get a little extra so their card art keeps its framing.
Object.assign(G.SPRITE_PAD, {
  beast_bear: [0, 0, 3, 0],
  beast_boar: [[0, 0, 4, 0], [0, 0, 5, 0], [0, 0, 5, 0]],
  beast_chimera: [[7, 3, 0, 0], [7, 3, 0, 0], [8, 3, 0, 0]],
  beast_icewolf: [[2, 0, 2, 0], [3, 0, 0, 0], [3, 0, 0, 0]],
  beast_minotaur: [[0, 3, 0, 0], [6, 8, 4, 0], [8, 12, 10, 0]],
  beast_rat: [[2, 0, 2, 0], [3, 0, 2, 0], [3, 0, 3, 0]],
  beast_scorpion: [0, 6, 9, 0],
  beast_spider: [0, 6, 5, 0],
  beast_spiderling: [0, 2, 0, 0],
  beast_spiderqueen: [2, 0, 0, 0],
  beast_wolf: [[2, 0, 2, 0], [2, 0, 2, 0], [3, 0, 2, 0]],
  beast_yeti: [null, [6, 8, 8, 0], [14, 14, 14, 0]],
  berserker: [[0, 0, 0, 3], [0, 0, 1, 5], [0, 0, 5, 8]],
  black_orc: [null, null, [0, 0, 0, 4]],
  cel_beholder: [null, [0, 0, 0, 5], null],
  cel_deva: [null, null, [0, 0, 0, 4]],
  cel_lightwarden: [null, [0, 0, 0, 2], [0, 0, 0, 5]],
  cel_mouther: [null, null, [0, 0, 0, 2]],
  cel_phoenix: [null, [0, 3, 0, 0], [0, 17, 0, 0]],
  cel_planetar: [0, 0, 0, 6],
  cel_solar: [0, 0, 0, 10],
  colossus: [[0, 8, 0, 0], [0, 8, 0, 0], [0, 18, 8, 0]],
  cyclops: [null, [0, 0, 0, 2], [0, 0, 0, 2]],
  dm_horned: [0, 1, 8, 0],
  dm_imp: [[2, 2, 0, 0], [2, 2, 3, 0], [3, 5, 5, 0]],
  dm_lemure: [2, 0, 2, 0],
  dm_rider: [[2, 0, 0, 0], [2, 7, 5, 0], [2, 9, 13, 0]],
  dm_rider_foot: [[0, 0, 7, 0], [6, 3, 16, 0], [9, 8, 24, 0]],
  dm_rider_mount: [2, 0, 0, 0],
  dm_stormhoof: [[0, 2, 0, 0], [0, 2, 0, 0], [0, 3, 0, 0]],
  dragon: [29, 2, 0, 0],
  dragon_black: [[16, 2, 0, 0], [22, 4, 0, 0], [32, 4, 0, 0]],
  dragon_blue: [[15, 2, 0, 0], [20, 2, 0, 0], [27, 1, 0, 0]],
  dragon_green: [[18, 2, 0, 0], [24, 3, 0, 0], [34, 3, 0, 0]],
  dragon_red: [[17, 2, 0, 0], [22, 3, 0, 0], [31, 4, 0, 0]],
  dragon_turtle: [[0, 0, 0, 11], [0, 0, 0, 12], [0, 0, 0, 13]],
  dragon_white: [[16, 2, 0, 0], [21, 2, 0, 0], [29, 1, 0, 0]],
  drake_mount: [[15, 1, 0, 0], [15, 1, 0, 0], [16, 0, 0, 0]],
  drake_rider: [[15, 4, 0, 0], [15, 8, 0, 0], [16, 10, 0, 0]],
  druid_bear: [[0, 2, 4, 0], [0, 2, 4, 0], [0, 10, 7, 0]],
  druid_stag: [[0, 8, 0, 0], [0, 8, 0, 0], [0, 9, 0, 0]],
  elf_archmage: [0, 0, 1, 2],
  farmer: [[0, 0, 1, 2], [0, 0, 1, 2], null],
  gi_fire_giant: [null, [5, 0, 0, 2], [8, 0, 0, 2]],
  gi_frost_giant: [null, [4, 0, 0, 2], [8, 0, 0, 2]],
  gi_hill_giant: [null, null, [6, 0, 0, 2]],
  gi_steel_construct: [0, 0, 0, 3],
  gi_storm_giant: [[6, 0, 0, 0], [6, 0, 0, 0], [11, 0, 0, 2]],
  gob_worgrider: [[0, 0, 0, 2], [0, 0, 0, 3], [0, 0, 1, 4]],
  goblin_king: [null, [12, 0, 0, 0], [16, 0, 0, 0]],
  goblin_minion: [null, [0, 0, 0, 2], null],
  orc: [null, null, [0, 0, 0, 2]],
  sentinel: [null, [0, 0, 1, 2], [0, 0, 1, 2]],
  troll: [null, null, [4, 0, 0, 0]],
  u_skel_dragon: [[13, 0, 0, 0], [15, 0, 0, 0], [21, 0, 0, 0]],
  war_elephant: [null, [0, 0, 3, 0], [0, 2, 3, 0]],
  warchief: [[0, 0, 0, 3], [0, 0, 1, 5], [0, 0, 4, 8]],
  wolf: [[2, 0, 0, 0], [3, 0, 0, 0], [3, 0, 2, 0]],
  wyvern: [[14, 3, 0, 0], [15, 4, 0, 0], [16, 3, 0, 0]],
  wyvern_rider: [[15, 2, 0, 0], [15, 4, 0, 0], [17, 2, 0, 4]],
  wyvern_rider_mount: [[15, 2, 0, 0], [15, 4, 0, 0], [17, 2, 0, 4]],
});
