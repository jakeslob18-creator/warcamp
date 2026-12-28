// WARCAMP other eyes: how the colorblind modes (js/colorsafe.js) reach every picture of the game without costing a frame anything.
// (User, 28 Dec: "Work on colorblind modes to be better. They do not currently help"; 23 Dec: "not lag the game. It's too oversaturated right now".)
// Colours are changed as they are PAINTED, not as they are shown: while a mode is on, whatever colour a painter asks for (a fill, a line, a gradient, a
// picture made of plain numbers) is laid down as another, a little further round the colour circle or a little lighter, and a picture read back gives the colours that
// were asked for. The painters know nothing of it. When the mode is changed, every canvas there is gets its colours changed where it lies: all of it at once, whatever is kept
// where. Off, nothing of this is in place but a list of the canvases there are (weak: it holds none of them back).
//   G.Eyes.set(shift | null)   shift(q): changes q = [L, a, b] (CIELAB) of a colour; null: as painted
//   G.Eyes.to(col), .raw(col)  '#rrggbb' as it will look / what to ask for so that it looks like this
window.G = window.G || {};
G.Eyes = (() => {
  const E = { on: false, set() {}, to: (c) => c, raw: (c) => c, live: () => 0, peek: (g, w, h) => g.getImageData(0, 0, w, h), lay: (g, im, w = im.width, h = im.height) => g.putImageData(im, 0, 0, 0, 0, w, h), ink: (v) => v };
  if (typeof document === 'undefined' || typeof importScripts === 'function' || typeof CanvasRenderingContext2D === 'undefined') return E; // (the second painter, js/easel.js, always paints the plain colours: they are changed as they come in)
  const C2 = CanvasRenderingContext2D.prototype, GR = window.CanvasGradient && CanvasGradient.prototype, own = (k) => Object.getOwnPropertyDescriptor(C2, k), FS = own('fillStyle'), SS = own('strokeStyle'), SH = own('shadowColor'), stop0 = GR && GR.addColorStop, put0 = C2.putImageData, get0 = C2.getImageData;
  if (!FS || !FS.set || !GR) return E;
  // ---------- the canvases there are ----------
  const weak = typeof WeakRef === 'function'; let all = [], due = 4000; const make0 = document.createElement;
  if (weak) document.createElement = function (n, ...r) { const e = make0.call(this, n, ...r); if (n === 'canvas') { all.push(new WeakRef(e)); if (all.length > due) { all = all.filter((w) => w.deref()); due = Math.max(4000, all.length * 2); } } return e; };
  E.live = () => all.reduce((n, w) => n + (w.deref() ? 1 : 0), 0);
  // ---------- colours ----------
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055), f1 = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), f0 = (t) => (t > 0.206897 ? t * t * t : (t - 16 / 116) / 7.787);
  const lab = (r, g, b) => { r = lin(r / 255); g = lin(g / 255); b = lin(b / 255); const x = f1((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047), y = f1(0.2126729 * r + 0.7151522 * g + 0.072175 * b), z = f1((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const rgb = (q) => { const y = (q[0] + 16) / 116, X = 0.95047 * f0(y + q[1] / 500), Y = f0(y), Z = 1.08883 * f0(y - q[2] / 200); return [3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z, -0.969266 * X + 1.8760108 * Y + 0.041556 * Z, 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z]; };
  // one colour changed; what the screen can't show is made paler until it can, its lightness kept (never cut off: that would flatten a painting)
  const turn = (shift, r, g, b) => { const q = lab(r, g, b); shift(q); let v = rgb(q); if (Math.min(...v) < -0.0005 || Math.max(...v) > 1.0005) { let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const k = (lo + hi) / 2, w = rgb([q[0], q[1] * k, q[2] * k]); if (Math.min(...w) < -0.0005 || Math.max(...w) > 1.0005) hi = k; else { lo = k; v = w; } } if (!lo) v = rgb([q[0], 0, 0]); } return v.map((x) => 255 * gam(Math.max(0, Math.min(1, x)))); };
  // ---------- the tables: 64 x 64 x 64 boxes of colours, each with what is added to a colour in it (r + g * 256 + b * 65536 in one number; it never carries over). TO: as asked for -> as laid down; BACK: the other way ----------
  const N = 17, BOX = 262144, clampTo = (d, i) => Math.max(-4 * i, Math.min(252 - 4 * i, Math.round(d))), pack = (x, y, z) => (x + y * 256 + z * 65536) | 0;
  function tables(shift) { const P = new Float32Array(N * N * N * 3); let p = 0; for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++, p += 3) { const c = [Math.min(255, i * 16), Math.min(255, j * 16), Math.min(255, k * 16)], v = i === j && j === k ? c : turn(shift, ...c); P[p] = v[0] - c[0]; P[p + 1] = v[1] - c[1]; P[p + 2] = v[2] - c[2]; }
    const F = new Float32Array(3), at = (r, g, b) => { const x = Math.min(15.999, r / 16), y = Math.min(15.999, g / 16), z = Math.min(15.999, b / 16), i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k; for (let c = 0; c < 3; c++) { let s = 0; for (let q = 0; q < 8; q++) { const a = q & 1, e = (q >> 1) & 1, h = q >> 2; s += P[((k + h) * N * N + (j + e) * N + i + a) * 3 + c] * (a ? u : 1 - u) * (e ? v : 1 - v) * (h ? w : 1 - w); } F[c] = s; } return F; };
    const TO = new Int32Array(BOX), BACK = new Int32Array(BOX); let n = 0; for (let k = 0; k < 64; k++) for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++, n++) { if (i === j && j === k) continue; const r = i * 4 + 1.5, g = j * 4 + 1.5, b = k * 4 + 1.5; let d = at(r, g, b); TO[n] = pack(clampTo(d[0], i), clampTo(d[1], j), clampTo(d[2], k));
      let x = r, y = g, z = b; for (let t = 0; t < 7; t++) { d = at(Math.max(0, Math.min(255, x)), Math.max(0, Math.min(255, y)), Math.max(0, Math.min(255, z))); x += (r - d[0] - x) * 0.8; y += (g - d[1] - y) * 0.8; z += (b - d[2] - z) * 0.8; } BACK[n] = pack(clampTo(x - r, i), clampTo(y - g, j), clampTo(z - b, k)); }
    return { TO, BACK, shift }; }
  // (what was laid down for which colour, so that a picture read back gives the very number that was put in: most pictures are made of a few hundred colours)
  const KN = 262144, KEY = new Int32Array(KN), VAL = new Int32Array(KN); let T = null; const box = (v) => (v >>> 2 & 63) | (v >>> 4 & 4032) | (v >>> 6 & 258048), slot = (v) => Math.imul(v & 0xffffff, 0x9E3779B1) >>> 14;
  const fwd = (S, D, i0, o0, w, h, sw, dw) => { const L = T.TO; let pv = 0, pw = 0; for (let y = 0; y < h; y++) { let i = i0 + y * sw, o = o0 + y * dw; for (const e = i + w; i < e; i++, o++) { const v = S[i]; if (v === pv) { D[o] = pw; continue; } pv = v; if (v >>> 24 === 0) { D[o] = pw = v; continue; } const q = (v + L[box(v)]) >>> 0; D[o] = pw = q; const s = slot(q); KEY[s] = (q & 0xffffff) + 1; VAL[s] = v & 0xffffff; } } };
  const inv = (D, n, t = T) => { const L = t.BACK; let pv = 0, pw = 0; for (let i = 0; i < n; i++) { const v = D[i]; if (v === pv) { D[i] = pw; continue; } pv = v; if (v >>> 24 === 0) { pw = v; continue; } const s = slot(v); D[i] = pw = KEY[s] === (v & 0xffffff) + 1 ? ((v & 0xff000000) | VAL[s]) >>> 0 : (v + L[box(v)]) >>> 0; } };
  // ---------- words for colours ('#ff8040', 'rgba(255,128,64,0.5)', 'gold'): each is worked out once ----------
  let WORDS = new Map(), SAID = new Map(), pr = null; const probe = () => pr || (pr = make0.call(document, 'canvas').getContext('2d')), hex2 = (n) => n.toString(16).padStart(2, '0');
  const plain = (s) => { const g = probe(); FS.set.call(g, '#000000'); FS.set.call(g, s); const a = FS.get.call(g); FS.set.call(g, '#ffffff'); FS.set.call(g, s); return a === FS.get.call(g) ? a : null; }; // (as the canvas itself says it; null: no colour at all)
  const learn = (s) => { if (WORDS.size > 6000) { WORDS = new Map(); SAID = new Map(); } let out = s; const a = plain(s); if (a) { let r, g, b, al = null; if (a[0] === '#') { const n = parseInt(a.slice(1), 16); r = n >> 16; g = n >> 8 & 255; b = n & 255; } else { const m = a.match(/[\d.]+/g); r = +m[0]; g = +m[1]; b = +m[2]; al = m[3]; }
      const v = (r | g << 8 | b << 16) >>> 0, w = (v + T.TO[box(v)]) & 0xffffff, sl = slot(w); KEY[sl] = w + 1; VAL[sl] = v; out = al == null ? '#' + hex2(w & 255) + hex2(w >> 8 & 255) + hex2(w >> 16) : `rgba(${w & 255},${w >> 8 & 255},${w >> 16},${al})`; const said = plain(out); if (said) SAID.set(said, a); } WORDS.set(s, out); return out; };
  const word = (s) => { if (typeof s !== 'string') return s; const v = WORDS.get(s); return v === undefined ? learn(s) : v; }, wasWord = (v) => (typeof v === 'string' ? SAID.get(v) || v : v);
  const hook = (d) => ({ configurable: true, enumerable: d.enumerable, get() { return wasWord(d.get.call(this)); }, set(v) { d.set.call(this, typeof v === 'string' ? word(v) : v); } });
  // ---------- pictures made of numbers ----------
  let SC = null, SD = null; const KEPT = new WeakMap(), BIG = 60000; // (BIG: a picture this large is put down again and again, a battlefield's ground: only what has changed in it is worked out again)
  function putNow(im, x, y, a, b, w, h) { const W = im.width, H = im.height; let x0 = 0, y0 = 0, x1 = W, y1 = H; if (arguments.length > 3) { if (w < 0) { a += w; w = -w; } if (h < 0) { b += h; h = -h; } x0 = Math.max(0, Math.floor(a)); y0 = Math.max(0, Math.floor(b)); x1 = Math.min(W, Math.ceil(a + w)); y1 = Math.min(H, Math.ceil(b + h)); } const rw = x1 - x0, rh = y1 - y0; if (rw <= 0 || rh <= 0) return;
    const S = new Uint32Array(im.data.buffer, im.data.byteOffset, W * H);
    if (rw * rh === W * H && W * H >= BIG) { let K = KEPT.get(im); if (!K || K.T !== T) { K = { T, was: new Uint32Array(W * H), out: new ImageData(W, H) }; K.D = new Uint32Array(K.out.data.buffer); KEPT.set(im, K); } const O = K.was, D = K.D, L = T.TO; for (let i = 0, n = W * H; i < n; i++) { const v = S[i]; if (v !== O[i]) { O[i] = v; if (v >>> 24 === 0) { D[i] = v; continue; } const q = D[i] = (v + L[box(v)]) >>> 0, s = slot(q); KEY[s] = (q & 0xffffff) + 1; VAL[s] = v & 0xffffff; } } put0.call(this, K.out, x, y); return; }
    if (!SC || SC.width < rw || SC.height < rh) { SC = new ImageData(Math.max(rw, SC ? SC.width : 256), Math.max(rh, SC ? SC.height : 256)); SD = new Uint32Array(SC.data.buffer); }
    fwd(S, SD, y0 * W + x0, 0, rw, rh, W, SC.width); put0.call(this, SC, x + x0, y + y0, 0, 0, rw, rh); }
  function getNow(...a) { const im = get0.apply(this, a); if (im.data.BYTES_PER_ELEMENT === 1) inv(new Uint32Array(im.data.buffer, im.data.byteOffset, im.width * im.height), im.width * im.height); return im; }
  // ---------- on, off, another ----------
  const live = () => { const L = []; for (const w of all) { const c = w.deref(); if (c && c.width && c.height && !c.isConnected && !(c.width === 300 && c.height === 150)) L.push(c); } return L; }; // (those on the page itself are drawn anew every frame)
  E.set = (shift) => { const T0 = T; if (!shift && !T0) return; const L = live(), T1 = shift ? tables(shift) : null, back = (D, n) => { if (T0) inv(D, n, T0); };
    // (every picture back to the colours asked for, all of them, before the first is laid down in the new ones: the list of what was put in for what is one for all)
    const work = (f) => { for (const c of L) { let g = null; try { g = c.getContext('2d'); if (!g) continue; const w = c.width, h = c.height, im = get0.call(g, 0, 0, w, h), D = new Uint32Array(im.data.buffer); if (f(D, w * h, w, h) === false) continue; put0.call(g, im, 0, 0); } catch (e) { /* one that can't be read is left as it is */ } } };
    if (T0) { work((D, n) => back(D, n)); } T = T1; KEY.fill(0); WORDS = new Map(); SAID = new Map();
    if (T1) { work((D, n, w, h) => { let i = 0; while (i < n && D[i] === 0) i++; if (i === n) return false; fwd(D, D, 0, 0, w, h, w, w); }); }
    if (T1 && !T0) { Object.defineProperty(C2, 'fillStyle', hook(FS)); Object.defineProperty(C2, 'strokeStyle', hook(SS)); if (SH) Object.defineProperty(C2, 'shadowColor', hook(SH)); GR.addColorStop = function (o, c) { return stop0.call(this, o, word(c)); }; C2.putImageData = putNow; C2.getImageData = getNow; }
    if (!T1) { Object.defineProperty(C2, 'fillStyle', FS); Object.defineProperty(C2, 'strokeStyle', SS); if (SH) Object.defineProperty(C2, 'shadowColor', SH); GR.addColorStop = stop0; C2.putImageData = put0; C2.getImageData = get0; }
    E.on = !!T1; };
  const num = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, say = (v) => '#' + v.map((x) => hex2(Math.max(0, Math.min(255, Math.round(x))))).join('');
  E.peek = (g, w, h) => get0.call(g, 0, 0, w, h); E.lay = (g, im, w = im.width, h = im.height) => put0.call(g, im, 0, 0, 0, 0, w, h); /* (a picture as it is, and one laid down just so) */ E.ink = (v) => (T ? (v + T.TO[box(v)]) & 0xffffff : v); // ('#rrggbb' as one number, r lowest)
  E.to = (c, t = T) => { if (!t) return c; const v = turn(t.shift, ...num(c)); return say(v); };
  E.raw = (c) => { if (!T) return c; const w = num(c); let x = w.slice(); for (let i = 0; i < 14; i++) { const v = turn(T.shift, ...x.map((q) => Math.max(0, Math.min(255, q)))); x = x.map((q, k) => Math.max(0, Math.min(255, q + (w[k] - v[k]) * 0.8))); } return say(x); };
  return E;
})();
