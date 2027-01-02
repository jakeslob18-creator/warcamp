// ===== WARCAMP — engine core: screen scaling, input, text, sound, cards =====
G.W = 640; G.H = 360;
G.FONT = '"Camp Pixel", "Alegreya Sans", "Trebuchet MS", sans-serif';   // body / numbers: readable with a calligraphic feel
G.FONT_H = '"Camp Pixel Bold", "Cinzel", Georgia, serif';                       // headings: fantasy capitals

// ---------- canvas + crisp scaling (integer device-pixel scale, pixel art stays sharp, text stays crisp) ----------
G.initScreen = (cv) => {
  const touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  G.cv = cv; G.ctx = cv.getContext('2d'); // (never { alpha: false }: in light graphics the packs lie on a canvas beneath and are seen through a hole in this one, js/cards.js G.fine. Opaque, as on phones in v0.9.200 and 201, they were black)
  let last = '', applied = null;
  const fit = (force) => {
    let dpr = window.devicePixelRatio || 1; const vw = window.innerWidth, vh = window.innerHeight, key = vw + 'x' + vh + '@' + dpr + (G.LOW ? 'L' + G.LOW : '');
    if (!force && key === last) return; last = key;
    // Adaptive logical size: the screen is always 360 logical px tall on wide screens (the width grows, up to 720 = 2:1)
    // (up to 720) and 640 wide on squarer screens (the height grows, up to 480). Scenes lay out against G.W / G.H, so phones,
    // tablets and monitors all use their whole screen. Past those limits a small blurred margin fills the rest.
    const asp = vw / Math.max(1, vh);
    if (asp >= 16 / 9) { G.W = Math.min(720, Math.round(360 * asp)); G.H = 360; } // up to 2:1; longer phones get slim side margins so the field keeps a comfortable length
    else { G.W = 640; G.H = Math.min(480, Math.round(640 / asp)); }
    G.FIELD_H = G.H - 88;
    // cards keep the phone's proportions everywhere; on bigger screens (a PC monitor, a tablet) they are drawn a little larger
    G.CARD_K = Math.min(vw, vh) >= 600 ? 1.1 : 1;
    let S = Math.min(vw / G.W, vh / G.H) * dpr; G.TXTQ = 1; if (G.LOW) { const cap = G.LOW > 1 ? 1.5 : 2; if (S > cap) { G.TXTQ = S / cap; /* (letters take the room they take in full graphics: js/pixfont.js) */ dpr *= cap / S; S = cap; } } // (light graphics: fewer screen pixels to fill, G.setLow)
    const cw = Math.round(vw * dpr), ch = Math.round(vh * dpr);
    // a re-measure that finds the very same screen changes nothing: the scene isn't rebuilt (the title skirmish would be
    // generated afresh, a big hitch) and the canvas isn't reallocated. (pageshow / focus re-measure 3 times each at launch)
    const same = applied && applied.W === G.W && applied.H === G.H && applied.S === S && cv.width === cw && cv.height === ch && applied.vw === vw && applied.vh === vh;
    if (same) return;
    const sameLay = applied && applied.W === G.W && applied.H === G.H && applied.vw === vw && applied.vh === vh; applied = { W: G.W, H: G.H, S, vw, vh }; cv.style.imageRendering = G.LOW ? 'auto' : '';
    cv.width = cw; cv.height = ch;
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    G.S = S; G.dpr = dpr; G.OX = Math.max(0, Math.round((cv.width - G.W * S) / 2)); G.OY = Math.max(0, Math.round((cv.height - G.H * S) / 2));
    G.portrait = vh > vw * 1.05;
    if (G.scene && G.scene.resize && !sameLay) G.scene.resize();
  };
  if (G.loadColorblind) G.loadColorblind(); // (colorblind modes: js/colorsafe.js)
  // ---- graphics: Auto (full, and lighter only where the device is measured to struggle: G.tune, called by the main loop), Full, Light ----
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* not kept */ } }, robot = typeof navigator !== 'undefined' && navigator.webdriver && !window.WARCAMP_TUNE;
  G.GFX = get('warcamp_gfx') || 'auto'; let auto = robot ? 0 : Math.max(0, Math.min(2, +get('warcamp_gfx_auto') || 0));
  const want = () => (G.GFX === 'full' ? 0 : G.GFX === 'light' ? Math.max(1, auto) : auto);
  G.setLow = (n) => { if (n === G.LOW) return; if (G.note) G.note(n > (G.LOW || 0) ? 'Graphics made lighter (' + n + ')' : 'Graphics back up (' + n + ')'); G.LOW = n; G.Mem.purge(); fit(true); };
  G.setGfx = (v) => { G.GFX = v; set('warcamp_gfx', v); G.setLow(want()); };
  G.LOW = want();
  // ---- battery saver (user, 28 Dec: "Battery saver would be cool as a mobile option"): phones and tablets only, off until it is switched on. js/ui.js resting() draws half as many pictures then, in fights too ----
  G.TOUCH = touch; G.SAVER = touch && get('warcamp_saver') === '1'; G.setSaver = (on) => { G.SAVER = touch && !!on; set('warcamp_saver', on ? '1' : '0'); };
  // the pace, in windows of 90 frames: slow is under 28 frames a second, or under 45 with the game's own work filling the frame. (A phone that saves
  // power at 30 a second is neither.) Three slow windows in a row lighten the picture a step; a long easy stretch gives a step back, once
  let gaps = [], busy = [], bad = 0, good = 0, scene = null, wait = 0; const med = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1];
  G.tune = (gap, ms, time) => { if (robot || G.GFX !== 'auto') return; if (G.scene !== scene) { scene = G.scene; wait = time + 1.5; gaps = []; busy = []; } if (time < 8 || time < wait || document.hidden || gap > 250) { if (gap > 250) { gaps = []; busy = []; } return; }
    gaps.push(gap); busy.push(ms); if (gaps.length < 90) return; const g = med(gaps), b = med(busy); gaps = []; busy = []; if (g > 36 || (g > 22 && b > 13)) { bad++; good = 0; } else { bad = 0; good = g < 18.5 && b < 5 ? good + 1 : 0; }
    if (bad >= 3 && auto < 2) { bad = 0; auto++; set('warcamp_gfx_auto', auto); G.setLow(want()); } else if (good >= 14 && auto > 0 && !(G.scene && G.scene.loading) /* (not in the middle of a fight: all is painted anew) */ && !get('warcamp_gfx_up')) { good = 0; set('warcamp_gfx_up', '1'); auto--; set('warcamp_gfx_auto', auto); G.setLow(want()); } };
  G.refit = fit;
  // A phone may take the graphics chip away for a moment (an app put aside and opened again, a chip short of room) and give it back empty: every kept picture is blank then, and
  // nothing says so: buttons, borders and backdrops are missing until each is painted anew. In a fight all kept ones are let go and it goes on where it was; anywhere else the page
  // starts over into the very same place (js/resume.js keeps it in the save), or, if that has just been done, does as in a fight
  // THE SCREEN'S OWN CANVAS CAN DIE, or stop being shown, and nothing says so: a phone short of room for pictures takes it away and never gives it back. The game went on unseen behind a black screen until the phone was turned to
  // the side and back, for only a canvas of another size is made anew (a friend of the user's, 31 Dec: "Having a problem on mobile when I buy cards. Have to flip my phone orientation then flip it back to get rid of a black screen").
  // So the game does by itself what turning the phone did: on phones and tablets in the dark between two screens and as the new one comes, after something was bought and at a touch, if the last time is long enough ago; and
  // anywhere once the browser says it is lost and has not brought it back within a second. It is done as a picture begins, which is then drawn whole: nothing of it is seen. G.renew(why, gap: not within so many ms of the last time)
  let madeAt = -1e9, wish = '', lostAt = 0; const lostNow = () => !!(G.ctx.isContextLost && G.ctx.isContextLost());
  const anew = () => { const w = cv.width, h = cv.height; cv.width = cv.height = 1; cv.width = w; cv.height = h; /* (through another size: set to the one it has, it is only wiped) */ madeAt = performance.now(); G.renewed = (G.renewed || 0) + 1; if (G.fineGone) G.fineGone(); };
  G.renew = (why, gap = 0) => { if (touch && performance.now() - madeAt >= gap) wish = why; };
  G.fresh = () => { if (lostNow()) { const n = performance.now(); if (!lostAt) lostAt = n; else if (n - lostAt > 900 && n - madeAt > 1500) wish = 'lost'; } else lostAt = 0; if (wish) { wish = ''; anew(); } }; // (js/ui.js: as every picture begins)
  cv.addEventListener('pointerdown', () => { const sc = G.scene; G.renew('touch', sc && sc.loading ? 10000 : 5000); });
  const canary = document.createElement('canvas'); canary.width = canary.height = 300; canary.getContext('2d').fillRect(0, 0, 9, 9); let backAt = -1e9, hope = 0;
  const comeBack = () => { clearTimeout(hope); hope = 0; const n = performance.now(); if (n - backAt < 400) return; backAt = n; const sc = G.scene, RN = G.Run; if (lostNow()) anew(); G.Mem.gone(); for (const ms of [700, 1800, 4000]) setTimeout(() => G.Mem.gone(), ms); /* (where the page stays: the canvases it paints on come back one after the other, and what was painted on one that was still gone is blank) */
    if (!sc || (sc.dbg && !sc.isTitle) || sc.sandbox || /claude\.ai|claudeusercontent|anthropic/.test(location.hostname) || (sc.noQuit === true)) return;
    try { const L = JSON.parse(sessionStorage.getItem('warcamp_lost') || '[]').filter((t) => Date.now() - t < 120000); if (L.length > 1) return; L.push(Date.now()); sessionStorage.setItem('warcamp_lost', JSON.stringify(L));
      const run = !sc.isTitle && RN && RN.s && RN.s.started; if (run) RN.save(); sessionStorage.setItem('warcamp_back', (run ? 'run' : 'title') + (G.overlay && G.overlay.covers ? ' codex' : '')); location.reload(); } catch (e) { /* no place to note it: the kept pictures are let go, that must do */ } };
  for (const q of [cv, canary]) { q.addEventListener('contextrestored', () => { if (G.note && q === cv) G.note('Graphics chip given back'); comeBack(); }); q.addEventListener('contextlost', () => { if (q === cv) { if (G.note) G.note('Graphics chip taken away by the device' + (document.hidden || performance.now() - seenAt < 5000 ? ' while the game was away' : '')); if (touch && !document.hidden && performance.now() - seenAt > 5000 && G.Mem.less) G.Mem.less(); } if (!hope) hope = setTimeout(comeBack, 4000); }); } // (never given back: 4 s later all the same)
  // Put aside for a long while (a night in the phone's pocket), the kept pictures may be gone without any word of it: on coming back the game does the same by itself, before anything can flicker
  let aside = 0, seenAt = -1e9; document.addEventListener('visibilitychange', () => { seenAt = performance.now(); if (document.hidden) { aside = Date.now(); return; } const m = aside ? Math.round((Date.now() - aside) / 6e4) : 0; aside = 0; if (m >= 30) { if (G.note) G.note('Back after ' + (m < 120 ? m + ' minutes' : Math.round(m / 60) + ' hours') + ': pictures made anew'); comeBack(); } });
  G.cameBack = () => { let w = null; try { w = sessionStorage.getItem('warcamp_back'); sessionStorage.removeItem('warcamp_back'); } catch (e) { /* no matter */ } if (!w) return; if (/run/.test(w) && G.Run.load()) G.resume(); if (/codex/.test(w)) G.Menu.codex(); }; // (called once the title stands: js/ui.js G.boot)
  window.addEventListener('resize', () => fit()); window.addEventListener('orientationchange', () => setTimeout(() => fit(true), 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => fit());
  // phones report the new size late after waking, returning to the app or leaving/entering fullscreen: measure again a few times
  const settle = () => [60, 300, 900].forEach((ms) => setTimeout(() => fit(true), ms));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) settle(); });
  window.addEventListener('pageshow', settle); window.addEventListener('focus', settle);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, settle));
  fit(true);
};

// ---------- drawn once, shown often: what keeps the screen's side of the work small (above all on phones) ----------
// G.Kept.begin(c)                               each time the field is set on the screen, before the others
//   .oval(c, x, y, rx, ry, col, alpha, line)    a soft-edged ellipse (line: only its outline, so thick): traced once for its size, then a small picture put
//   .shape(c, key, x, y, box, col, trace)       the same for any still outline: trace(g) round the origin, box [left, top, right, bottom] of it
//   .pic(c, key, x, y, box, paint)             the same for anything still: paint(g) as it is to look round the origin
//   .layer(c, cv)                               a picture as large as the field: only the parts of it that hold something
//   .still(c, name, key, x, y, w, h, paint)     many strokes that stay as they are: painted once
// (a curve costs the graphics chip many times what a picture costs, and an empty layer as much as a full one. While the view zooms, all is traced as ever)
G.Kept = (() => {
  const M = new G.TwoGen(500, (s) => s.cv), LY = new WeakMap(); let A = 0, E = 0, F = 0, was = 0, still = 0, made = 0, tick = 0;
  const begin = (c) => { const m = c.getTransform(), n = performance.now(); if (n - tick > 6) { tick = n; made = 0; } if (Math.abs(m.a - was) > 1e-6) { was = m.a; still = 0; } else still++; A = still > 5 && !m.b && !m.c && m.a === m.d && m.a > 0 ? m.a : 0; E = m.e; F = m.f; };
  // it stands on half pixels of the screen: a quarter of one off at most
  // (-> its picture, or null: traced)
  const shape = (c, key, x, y, b, col, trace, line = 0) => pic(c, key, x, y, b, (g) => { g.beginPath(); trace(g); if (line) { g.strokeStyle = col; g.lineWidth = line; g.stroke(); } else { g.fillStyle = col; g.fill(); } });
  const straight = (c, x, y, paint) => { c.save(); c.translate(x, y); paint(c); c.restore(); };
  function pic(c, key, x, y, b, paint) {
    if (!A) { straight(c, x, y, paint); return null; }
    const X = Math.round((x * A + E) * 2) / 2, Y = Math.round((y * A + F) * 2) / 2, ix = Math.floor(X), iy = Math.floor(Y), k = key + (X > ix ? 'x' : '') + (Y > iy ? 'y' : '') + A; let s = M.get(k);
    if (!s) { if (made++ > 24) { straight(c, x, y, paint); return null; } /* (a few to a frame: the rest are traced once more) */ const ox = Math.ceil(-b[0] * A) + 2, oy = Math.ceil(-b[1] * A) + 2, cv = document.createElement('canvas'); cv.width = ox + Math.ceil(b[2] * A) + 3; cv.height = oy + Math.ceil(b[3] * A) + 3; const g = cv.getContext('2d'); g.setTransform(A, 0, 0, A, ox + X - ix, oy + Y - iy); paint(g); M.set(k, s = { cv, ox, oy, w: cv.width / A, h: cv.height / A }); }
    c.drawImage(s.cv, (ix - s.ox - E) / A, (iy - s.oy - F) / A, s.w, s.h); return s;
  }
  const Q = (v) => Math.round(v * 10) / 10;
  // (some hundred of them a picture: a full one is found by numbers, without a name being put together for it each time. Every thirty pictures it is asked for by its name again, so that it stays with those in use)
  let OV = new Map(), OA = 0;
  function oval(c, x, y, rx, ry, col, alpha = 1, line = 0) { rx = Q(rx); ry = Q(ry); let O = null, k = 0; if (A && !line && rx < 400 && ry < 400) { if (OA !== A) { OA = A; OV.clear(); } O = OV.get(col); if (!O) { if (OV.size > 200) OV.clear(); OV.set(col, (O = new Map())); } const X = Math.round((x * A + E) * 2) / 2, Y = Math.round((y * A + F) * 2) / 2, ix = Math.floor(X), iy = Math.floor(Y); k = (Math.round(rx * 10) * 4096 + Math.round(ry * 10)) * 4 + (X > ix ? 2 : 0) + (Y > iy ? 1 : 0); const e = O.get(k);
      if (e && G.frameNo - e.at < 30 && e.s.cv.width > 1) { const s = e.s, a0 = alpha !== 1 ? c.globalAlpha : 1; if (alpha !== 1) c.globalAlpha = a0 * alpha; c.drawImage(s.cv, (ix - s.ox - E) / A, (iy - s.oy - F) / A, s.w, s.h); if (alpha !== 1) c.globalAlpha = a0; return; } }
    const s = oval1(c, x, y, rx, ry, col, alpha, line); if (O && s) { if (O.size > 400) O.clear(); O.set(k, { s, at: G.frameNo }); } }
  function oval1(c, x, y, rx, ry, col, alpha, line) { const a0 = c.globalAlpha; if (alpha !== 1) c.globalAlpha = a0 * alpha; const l = line / 2, s = shape(c, rx + 'o' + ry + col + line, x, y, [-rx - l, -ry - l, rx + l, ry + l], col, (g) => g.ellipse(0, 0, rx, ry, 0, 0, 7), line); if (alpha !== 1) c.globalAlpha = a0; return s; }
  // the parts of a layer: whatever hangs together (in squares of 16), each in a box of its own whose rim is empty, so that no seam can show
  function parts(cv) { let R = LY.get(cv); if (R) return R; const W = cv.width, H = cv.height, T = 16, w = Math.ceil(W / T), h = Math.ceil(H / T), on = new Uint8Array(w * h); let D; try { D = new Uint32Array(cv.getContext('2d').getImageData(0, 0, W, H).data.buffer); } catch (e) { R = null; }
    if (D) { for (let y = 0; y < H; y++) { const o = ((y / T) | 0) * w, r = y * W; for (let x = 0; x < W; x++) if (D[r + x] >>> 24) { on[o + ((x / T) | 0)] = 1; x |= T - 1; } } R = [];
      for (let i = 0; i < on.length; i++) { if (on[i] !== 1) continue; const st = [i]; on[i] = 2; let x0 = w, y0 = h, x1 = 0, y1 = 0; while (st.length) { const q = st.pop(), qx = q % w, qy = (q / w) | 0; x0 = Math.min(x0, qx); x1 = Math.max(x1, qx); y0 = Math.min(y0, qy); y1 = Math.max(y1, qy); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const nx = qx + u, ny = qy + v; if (nx < 0 || ny < 0 || nx >= w || ny >= h || on[ny * w + nx] !== 1) continue; on[ny * w + nx] = 2; st.push(ny * w + nx); } } R.push([x0, y0, x1 + 1, y1 + 1]); }
      for (let go = true; go;) { go = false; for (let i = 0; i < R.length && !go; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]) { R[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; R.splice(j, 1); go = true; break; } } }
      let sum = 0; R = R.map((b) => { const x = Math.max(0, b[0] * T - 1), y = Math.max(0, b[1] * T - 1), q = [x, y, Math.min(W, b[2] * T + 1) - x, Math.min(H, b[3] * T + 1) - y]; sum += q[2] * q[3]; return q; }); if (sum > W * H * 0.92 || R.length > 24) R = null; }
    LY.set(cv, R = R || [[0, 0, W, H]]); return R; }
  const layer = (c, cv) => { for (const [x, y, w, h] of parts(cv)) c.drawImage(cv, x, y, w, h, x, y, w, h); };
  // what stands still on the screen and is made of many strokes (the table in Snik's shop, a stretch of the map's trail): painted once at the screen's own size and laid down dot on dot, so it looks the same to the last pixel.
  // box: the room it takes; key: all that its looks depend on. (While it changes from picture to picture it is painted straight away)
  const ST = new G.TwoGen(60, (s) => s.cv); let KA = 0, kF = -1;
  function once(c, name, key, x, y, w, h, paint) {
    const m = c.getTransform(), a = m.a; if (a !== KA) { if (G.frameNo - kF < 3) return paint(c); KA = a; kF = G.frameNo; } if (c !== G.ctx || m.b || m.c || m.d !== a || !(a > 0) || c.globalAlpha !== 1) return paint(c);
    const X = Math.floor(x * a + m.e) - 1, Y = Math.floor(y * a + m.f) - 1, k = key + '|' + X + ',' + Y + ',' + a + ',' + m.e + ',' + m.f; let s = ST.get(name);
    if (!s || s.k !== k) { const at = G.frameNo | 0; if (s && at - s.at < 3) { s.at = at; return paint(c); } if (!s) s = { cv: document.createElement('canvas') }; s.k = k; s.at = at; s.cv.width = Math.ceil((x + w) * a + m.e) + 1 - X; s.cv.height = Math.ceil((y + h) * a + m.f) + 1 - Y; const g = s.cv.getContext('2d'); g.setTransform(a, 0, 0, a, m.e - X, m.f - Y); g.imageSmoothingEnabled = c.imageSmoothingEnabled; paint(g); ST.set(name, s); }
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(s.cv, X, Y); c.setTransform(m); c.imageSmoothingEnabled = sm;
  }
  if (G.Mem) G.Mem.add(() => { M.clear(); ST.clear(); OV.clear(); });
  return { begin, oval, shape, pic, layer, parts, still: once, get size() { return M.size; } };
})();

// ---------- fullscreen (needs a tap/click; some embedded viewers and iPhone Safari don't allow it) ----------
G.isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
G.autoFullscreen = (v) => { try { if (v !== undefined) localStorage.setItem('warcamp_autofs', v ? '1' : '0'); return localStorage.getItem('warcamp_autofs') !== '0'; } catch (e) { return true; } };
// PHONES WITH A BAR OF BUTTONS (back, home, recent apps; user, 25 Dec): the bar stays on the screen while the game fills the rest, unless the player hides it in the settings. In landscape it stands at the side: that is how it is
// told from phones that are swiped (a camera's cutout takes less). Remembered, since in full screen there is nothing to measure
const kept = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } }, FULLGAP = 12, BARGAP = 44;
G.phoneBar = () => { if (!G.isFullscreen() && window.innerWidth > window.innerHeight) { const long = Math.max(screen.width || 0, screen.height || 0), touch = navigator.maxTouchPoints > 0; if (touch && long > 0 && long < 1400) { const gap = long - window.innerWidth; if (gap >= BARGAP && gap < 160) kept('warcamp_phonebar', '1'); else if (gap >= 0 && !G.standalone) kept('warcamp_phonebar', '0'); } } return kept('warcamp_phonebar') === '1'; };
G.keepBar = (v) => { if (v !== undefined) kept('warcamp_keepbar', v ? '1' : '0'); return kept('warcamp_keepbar') !== '0'; };
let fsAsk = -1e9, fsIn = -1e9; G.fsSettling = () => { const n = performance.now(); return n - fsAsk < 450 || n - fsIn < 130; }; // (asked for, or just come: the screen's size is about to change)
G.toggleFullscreen = (quiet) => {
  const blocked = () => { fsAsk = -1e9; if (quiet !== true) G.fsBlocked(); };
  const d = document, el = d.documentElement;
  try {
    if (G.isFullscreen()) { if (quiet !== true) G._fsUserOff = true; (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; } // switched off by hand: don't win it back on the next tap
    if (quiet !== true) G._fsUserOff = false;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || d.fullscreenEnabled === false) { blocked(); return; }
    const p = req.call(el, { navigationUI: G.phoneBar() && G.keepBar() ? 'show' : 'hide' }); fsAsk = performance.now();
    const lock = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) {} };
    if (p && p.then) p.then(lock, blocked); else lock();
  } catch (e) { blocked(); }
};
G.fsBlocked = () => G.toast && G.toast('Fullscreen is blocked here. Open the game in its own browser tab, or Add to Home Screen.', '#ffb070');
// WHOEVER LEAVES FULL SCREEN STAYS OUT OF IT (user, 25 Dec: it came back at the next touch and took the phone's buttons away again, so that the game was hard to leave). Only what the system drops by itself, with the
// page out of sight just before or after (another app, the screen locked), is asked for again at the next tap. Out of sight for ten minutes counts as a new sitting
let visAt = -1e9, awayAt = 0; document.addEventListener('visibilitychange', () => { const n = performance.now(); visAt = n; if (document.hidden) awayAt = n; else if (awayAt && n - awayAt > 6e5) G._fsUserOff = false; });
const leftFull = (say) => { const at = performance.now(); G._fsHold = at + 900; if (G._fsUserOff || document.hidden || at - visAt < 1500) return; setTimeout(() => { if (document.hidden || visAt > at || G.isFullscreen() || G._fsUserOff) return; G._fsUserOff = true; if (say && G.toast && G.input.ptype === 'touch') G.toast('Full screen is off. The menu\'s settings turn it back on.', '#cfe4ff'); }, 700); };
['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => { fsAsk = -1e9; fsIn = performance.now(); if (!G.isFullscreen()) leftFull(true); window.dispatchEvent(new Event('resize')); }));
{ // (an installed app fills the screen without being asked: there it is the bars coming back that tell it)
  let full = false; const look = () => { const short = Math.min(screen.width || 0, screen.height || 0), now = short > 0 && window.innerHeight >= short - FULLGAP; if (full && !now && G.standalone && !G.isFullscreen()) leftFull(false); full = now && !G.isFullscreen(); G.phoneBar(); }; window.addEventListener('resize', look); window.addEventListener('pointerdown', look, true); setTimeout(look, 400); }

// ---------- input: one code path for mouse and touch ----------
G.input = { x: -99, y: -99, down: false, hits: [], drag: null };
G.initInput = (cv) => {
  const I = G.input;
  const toL = (e) => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return [((e.clientX - r.left) * k - G.OX) / G.S, ((e.clientY - r.top) * k - G.OY) / G.S]; };
  const pos = (e) => { [I.x, I.y] = toL(e); };
  const find = G.findHit = () => { for (let i = I.hits.length - 1; i >= 0; i--) { const h = I.hits[i]; if (I.x >= h.x && I.x <= h.x + h.w && I.y >= h.y && I.y <= h.y + h.h) return h; } return null; };
  // two-finger pinch: tracked separately; it cancels any press/drag in progress
  const ptrs = new Map(), lp = toL;
  const pinchState = () => { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; };
  // forget every finger and what it was doing. A lift can go unreported (a screenshot swipe, a switch to another app): the finger
  // then counted as still down, and each tap after it as the second one of a pinch, so nothing could be tapped any more
  const letGo = () => { ptrs.clear(); I.pinch = null; I.consumed = false; I.holdShown = false; I.kept = null; I.pressHit = null; I.down = false; if (I.drag) { const d = I.drag; I.drag = null; if (d.cancel) d.cancel(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    if (e.pointerType) I.ptype = e.pointerType; // (whatever the press goes on to do: a finger after a mouse counts as one at once)
    if (e.isPrimary) letGo(); // (the first finger down: no other can still be there, whatever was last heard of it)
    ptrs.set(e.pointerId, lp(e));
    if (ptrs.size > 1 && I.down && I.drag && I.drag.keep && I.moved) return; // (a card is being carried: another finger, or the palm of the hand, changes nothing)
    if (ptrs.size === 2) { // start pinch
      if (I.drag && I.drag.cancel) I.drag.cancel(); I.drag = null; I.pressHit = null; I.down = false; I.pinch = pinchState(); return;
    }
    if (ptrs.size > 2) return;
    // a right click on something that offers one (e.g. removing a sandbox unit): that alone, no press, drag or tap
    if (e.button === 2 && (e.pointerType || 'mouse') === 'mouse' && !G.overlay) { pos(e); const h = find(); if (h && h.rclick) { I.down = true; I.consumed = true; I.pressHit = null; h.rclick(I.x, I.y); return; } }
    // otherwise a right-click pins (or closes) the details of what's under the pointer, and does nothing else (ui.js G.rightTip)
    if ((e.button === 2 || (e.button === 0 && e.ctrlKey)) && (e.pointerType || 'mouse') === 'mouse') { pos(e); I.ptype = 'mouse'; I.down = true; I.consumed = true; I.pressHit = null; if (!G.overlay && !G.popup && !G.fade && G.scene && G.scene.rclick && G.scene.rclick()) return; /* (the scene has something in hand that a right click puts down) */ if (G.rightTip) G.rightTip(); return; }
    // a pinned (press-and-hold) detail card closes on the next tap, and that tap does nothing else
    if (G.tip && G.tip.sticky && G.Guide) { pos(e); if (G.Guide.press(I.x, I.y)) { I.down = true; I.consumed = true; I.pressHit = null; return; } }
    if (G.tip && G.tip.sticky) { pos(e); const chipHit = (G.tip.lastHits || []).find((r) => r.info && r.info.trait && I.x >= r.x && I.x <= r.x + r.w && I.y >= r.y && I.y <= r.y + r.h);
      I.down = true; I.consumed = true; I.pressHit = null;
      if (G.tipFlip && (G.tip.lastHits || []).some((r) => r.flip && I.x >= r.x && I.x <= r.x + r.w && I.y >= r.y && I.y <= r.y + r.h)) { G.tipFlip(); return; } // (a shapeshifter's plus: its other shape)
      // a tap on one of its trait chips shows (or hides) that trait's bonuses beside it and keeps the card's details up
      if (chipHit) { const same = G.tip.sub && G.tip.sub.trait && (G.tip.sub.trait.id || G.tip.sub.trait.name) === (chipHit.info.trait.id || chipHit.info.trait.name);
        if ((e.pointerType || 'mouse') === 'mouse') { if (same && G.tip.subPin) G.tip.subPin = false; else { G.tip.sub = chipHit.info; G.tip.subPin = true; } } // (mouse: hovering shows it; a click keeps it up)
        else G.tip.sub = same ? null : chipHit.info;
        G.Sfx && G.Sfx.play('cardSelect'); return; }
      G.tip.sticky = null; G.tip.info = null; G.tip.sub = null; G.tip.subPin = false; return; } // any other tap closes the pinned tip, and does nothing else
    // the plus on the details that a mouse is merely hovering over: the other shape, and the details stay up (js/ui.js updateTip); what lies under them isn't touched
    if (G.tip && G.tip.info && G.tipFlip && (e.pointerType || 'mouse') === 'mouse') { pos(e); if (!(G.Guide && G.Guide.covers(I.x, I.y)) && (G.tip.lastHits || []).some((r) => r.flip && I.x >= r.x && I.x <= r.x + r.w && I.y >= r.y && I.y <= r.y + r.h)) { I.ptype = 'mouse'; I.down = true; I.consumed = true; I.pressHit = null; G.tipFlip(); return; } }
    pos(e); I.down = true; I.pid = e.pointerId; I.kept = null; I.sx = I.x; I.sy = I.y; I.moved = false; I.ptype = e.pointerType || 'mouse'; I.held = 0; I.holdShown = false;
    const h = find(); I.pressHit = h; if (h && h.down) h.down(I.x, I.y);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!I.down && e.pointerType) I.ptype = e.pointerType;
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, lp(e));
    if (I.pinch && ptrs.size === 2) { const p = pinchState(); if (!G.overlay && G.scene && G.scene.pinch) G.scene.pinch(p.d / I.pinch.d, p.mx, p.my, p.mx - I.pinch.mx, p.my - I.pinch.my); I.pinch = p; return; }
    if (I.down && I.pid !== e.pointerId && !I.consumed) return; // (not the finger that holds the thing)
    if (I.down && (e.buttons & 2) && I.drag && I.drag.spell && G.scene && G.scene.rclick) { I.drag = null; I.pressHit = null; I.consumed = true; pos(e); G.scene.rclick(); return; } // (the right button pressed while the left one holds a spell: it is put down, not cast)
    pos(e); if (I.down && Math.hypot(I.x - I.sx, I.y - I.sy) > (I.ptype === 'mouse' ? 4 : 10)) I.moved = true;
    // a card held long enough to show its details, and then moved: the details go and it is carried off after all (a slow start is still a drag)
    if (I.holdShown && I.kept && I.moved) { I.drag = I.kept; I.kept = null; I.holdShown = false; if (G.tip) { G.tip.sticky = null; G.tip.info = null; G.tip.sub = null; G.tip.subPin = false; } }
    if (I.drag && I.drag.move) I.drag.move(I.x, I.y);
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); pos(e); const o = G.overlay; if (o) { if (o.wheel) o.wheel(e.deltaY, I.x, I.y); return; } if (G.scene && G.scene.wheel) G.scene.wheel(e.deltaY, I.x, I.y); }, { passive: false });
  // Fullscreen is asked for on a finger lift (that counts as a user gesture on Android), of a tap only: never of a swipe, which may be the one from the edge that
  // brings the phone's own buttons back. What the system dropped (screen lock, app switch) is asked for again on the next tap; what the player left, is not (leftFull, above).
  // An installed app is already fullscreen; it only asks when the system bars are covering the top of the screen.
  const fsWanted = () => {
    if (!G.autoFullscreen() || G._fsUserOff || G.isFullscreen() || performance.now() < (G._fsHold || 0)) return false;
    if (!G.standalone) return true;
    const short = Math.min(screen.width || 0, screen.height || 0); return short > 0 && window.innerHeight < short - FULLGAP;
  };
  let tap0 = null; window.addEventListener('pointerdown', (e) => { tap0 = { x: e.clientX, y: e.clientY, id: e.pointerId, edge: Math.min(e.clientX, window.innerWidth - e.clientX, e.clientY, window.innerHeight - e.clientY) < 14 }; }, true);
  const tapped = (e) => !!tap0 && !tap0.edge && tap0.id === e.pointerId && Math.hypot(e.clientX - tap0.x, e.clientY - tap0.y) < 14;
  const up = (e) => {
    if (e.type === 'pointerup' && e.pointerType === 'touch' && tapped(e) && fsWanted() && performance.now() - (G._fsAt || 0) > 500) { G._fsAt = performance.now(); G.toggleFullscreen(true); }
    ptrs.delete(e.pointerId);
    if (I.pinch) { if (ptrs.size < 2) I.pinch = null; return; }
    if (I.down && !I.consumed && I.pid !== e.pointerId) return; // (some other finger)
    if (e.type === 'pointercancel') { letGo(); return; } // (the system took the finger away, for a swipe of its own: nothing is dropped or tapped)
    pos(e); if (!I.down) return; I.down = false; I.kept = null;
    if (I.consumed) { I.consumed = false; I.pressHit = null; return; }
    if (I.holdShown) { I.holdShown = false; I.pressHit = null; if (I.drag) { const d = I.drag; I.drag = null; if (d.cancel) d.cancel(); } return; } // press-and-hold showed details: no click
    if (I.drag) { const d = I.drag; I.drag = null; if (d.drop) d.drop(I.x, I.y, I.moved); return; }
    // Hit regions are rebuilt every frame, so a tap is "released while still inside what you pressed"
    // (with a little slack for fingers), not "same object as at press time".
    const p = I.pressHit, m = 6;
    if (p) { if (p.click && I.x >= p.x - m && I.x <= p.x + p.w + m && I.y >= p.y - m && I.y <= p.y + p.h + m) p.click(I.x, I.y); }
    else if (!find() && G.scene && G.scene.tapEmpty) G.scene.tapEmpty(I.x, I.y);
    I.pressHit = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('selectstart', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') { G.toggleFullscreen(); return; } if (e.key === 'Escape' && G.Menu) { G.Menu.escape(); return; } if (G.overlay) return; if (G.scene && G.scene.key) G.scene.key(e.key); });
};
G.hit = (x, y, w, h, o) => G.input.hits.push(Object.assign({ x, y, w, h }, o));
G.over = (x, y, w, h) => { const I = G.input; if (G.Guide && G.Guide.covers(I.x, I.y)) return false; /* (behind Nib's words: js/guide.js) */ return I.x >= x && I.x <= x + w && I.y >= y && I.y <= y + h; };

// ---------- drawing helpers ----------
// size is in logical px (canvas is 640x360). Pass head=true for the Cinzel heading face.
G.txt = (c, s, x, y, col = '#fff', size = 8, align = 'left', outline = true, head = false) => {
  c.font = `${head ? 700 : 700} ${size}px ${head ? G.FONT_H : G.FONT}`; if (G.pixNum && size >= 6 && (typeof s === 'number' || G.isNum(s)) && G.pixNum(c, String(s), x, y, col, size, align, outline)) return; // (numbers stand in the game's own pixel figures: js/pixfont.js)
  c.textAlign = align; c.textBaseline = 'middle';
  if (outline) { c.lineJoin = 'round'; c.strokeStyle = '#140c10'; c.lineWidth = Math.max(2, size / 3.5); c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
};
// word-wrapped text; returns the y below the last line
G.wrap = (c, s, x, y, maxW, size = 10, col = '#e8dcc0', lh = 1.25, align = 'left') => {
  c.font = `700 ${size}px ${G.FONT}`; const words = G.words ? G.words(s) : String(s).split(' '); let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { G.txt(c, line, x, y, col, size, align); y += size * lh; line = w; c.font = `700 ${size}px ${G.FONT}`; } else line = t; }
  if (line) { G.txt(c, line, x, y, col, size, align); y += size * lh; }
  return y;
};
// a scroll bar you can take hold of: the thumb (th high) follows the finger or the mouse, and a press beside it brings it there.
// get(): how far down it is (0..1), set(k). Ask for it after the list's own hit area, so it lies on top
G.scrollBar = (x, y, w, h, th, get, set) => { const to = (my, off) => set(Math.max(0, Math.min(1, (my - off - y) / Math.max(1, h - th))));
  G.hit(x, y, w, h, { down: (mx, my) => { const top = y + (h - th) * get(), off = my >= top - 4 && my <= top + th + 4 ? my - top : th / 2; to(my, off); G.input.drag = { move: (a, b) => to(b, off), drop: () => {} }; } }); };
G.panel = (c, x, y, w, h, col = '#2a2030', edge = '#140c10', lite) => {
  c.fillStyle = edge; c.fillRect(x - 1, y - 1, w + 2, h + 2);
  c.fillStyle = col; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x, y, w, 2);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y + h - 2, w, 2);
  if (lite) { c.strokeStyle = lite; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
};
// is a button lit / pushed in? Only when the pointer is really on it: not while something lies over it (the Sell button over
// Next Round), and not for a press that began on something else (selling takes the Sell button away under the finger)
G.btnState = (label, x, y, w, h, dis) => {
  // (in a block that stands further down the screen, as around a chest, what was hit is noted where it really lies: G.blockY. Without that no button in there ever went down. User, 26 Dec: "ensure the 'take it' button's press-down animation works when taking a unit from a chest")
  const I = G.input, mine = (q) => q.label === label && Math.abs(q.x - x) < 8 && Math.abs(q.y - y - (G.blockY || 0)) < 8;
  const hov = !dis && G.over(x, y, w, h) && (!I.topHit || mine(I.topHit));
  return [hov, hov && I.down && !!I.pressHit && mine(I.pressHit) && performance.now() - (G.soldAt || -1e9) > 400];
};
// chunky Balatro-style button with press + hover feedback
G.button = (c, label, x, y, w, h, col, onClick, o = {}) => {
  const dis = o.disabled, [hov, pr] = G.btnState(label, x, y, w, h, dis);
  const yy = y + (pr ? 2 : 0);
  c.fillStyle = '#140c10'; c.fillRect(x - 1, y - 1, w + 2, h + 3);
  c.fillStyle = dis ? '#4a4450' : G.Art.shade(col, -0.35); c.fillRect(x, yy + h - 2, w, pr ? 0 : 3);
  c.fillStyle = dis ? '#5a5460' : hov ? G.Art.shade(col, 0.12) : col; c.fillRect(x, yy, w, h - (pr ? 0 : 1));
  c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x, yy, w, 2);
  G.txt(c, label, x + w / 2, yy + h / 2, dis ? '#a09aa8' : '#fff', o.size || 9, 'center');
  if (!dis && onClick) G.hit(x, y, w, h + 2, { label, click: () => { G.Sfx.play('click'); onClick(); } });
};
G.ease = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

// ---------- icons ----------
// G.lazy(obj, key, make): obj[key] is made the first time anything reads it, and is a plain value from then on (or as soon
// as something sets it). Icons are made this way, so launching only pays for the few the title screen shows. Every icon
// is drawn from its own fixed seed, so when it's made doesn't change a pixel of it.
const LAZY = []; let lazyTold = false;
G.lazy = (obj, key, make) => {
  if (!lazyTold && G.Mem) { lazyTold = true; G.Mem.addGone(() => { for (const [o, k, m, q] of LAZY.splice(0)) { const d = Object.getOwnPropertyDescriptor(o, k); if (d && !d.get && d.value === q.v) G.lazy(o, k, m); else LAZY.push([o, k, m, q]); } }); } // (its picture turned blank: made once more when it is next asked for)
  const q = { v: undefined }; LAZY.push([obj, key, make, q]); if (LAZY.length > 4000) LAZY.splice(0, 1000);
  const fix = (v) => { q.v = v; Object.defineProperty(obj, key, { value: v, writable: true, configurable: true, enumerable: true }); return v; };
  Object.defineProperty(obj, key, { configurable: true, enumerable: true, get: () => fix(make()), set: fix });
};
G.makeIcons = () => {
  G.icons = {};
  for (const k of ['coin', 'scroll', 'chest', 'clover', 'banner', 'stone', 'belt', 'skull', 'pack', 'sword', 'shield', 'heart', 'flame', 'bolt', 'drum', 'meteor', 'map', 'tent', 'castle', 'paw', 'leaf', 'question', 'crown', 'shop', 'club']) G.lazy(G.icons, k, () => G.Art.icon(k));
  for (const r of Object.values(G.RELICS)) if (!(r.icon in G.icons)) G.lazy(G.icons, r.icon, () => G.Art.icon(r.icon)); // relic icons, incl. new ones
  G.gemIcon = {}; for (const r of G.RARITIES) G.lazy(G.gemIcon, r.id, () => G.Art.icon('gem', r.color));
  setTimeout(() => G.prewarmIcons(), 2500); // (by then the title is up and every wrapper above has added its own)
};
// Work done ahead in idle moments (card frames, icons) is never done while a battle stands or is fought: one piece of it can take longer than a frame lasts, and "idle" only says that this very moment is free.
// G.quietly(fn): fn in the next idle moment outside a battle; it is asked for again every second or so till then
G.busy = () => !!(G.scene && G.scene.loading) || !!G.fade;
G.quietly = (fn, timeout) => { const go = () => { if (G.busy()) { setTimeout(go, 1200); return; } if (window.requestIdleCallback) requestIdleCallback((dl) => (G.busy() ? go() : fn(dl)), { timeout }); else setTimeout(() => (G.busy() ? go() : fn({ timeRemaining: () => 8 })), 80); }; go(); };
// after launch, the icons nothing has asked for yet are made a few at a time in idle moments, so the first map or shop
// doesn't stop to make them
G.prewarmIcons = () => {
  const todo = []; for (const o of [G.icons, G.gemIcon]) for (const k of Object.keys(o || {})) { const d = Object.getOwnPropertyDescriptor(o, k); if (d && d.get) todo.push([o, k]); }
  const idle = (fn) => G.quietly(fn, 500);
  const step = (dl) => { const t0 = performance.now(); while (todo.length && (dl.timeRemaining() > 3 || (dl.didTimeout && performance.now() - t0 < 4))) { const [o, k] = todo.shift(), d = Object.getOwnPropertyDescriptor(o, k); if (d && d.get) void o[k]; } if (todo.length) idle(step); }; // (a busy screen that never idles still gets 4 ms per wait)
  if (todo.length) idle(step);
};
G.SPELL_ICON = { heal: 'heart', lightning: 'bolt', drums: 'drum', fireball: 'flame', meteor: 'meteor' };

// ---------- sound: tiny WebAudio synth for punchy, satisfying effects ----------
// play(name, { pitch (semitones), vol (0..1), i (index, e.g. cash-out line), wait (s: it starts that much later) })
G.Sfx = (() => {
  let ac = null, master = null, muted = false; const last = {}, ends = [];
  let vol = 0.5; try { muted = localStorage.getItem('warcamp_mute') === '1'; const v = parseFloat(localStorage.getItem('warcamp_sfx_vol')); if (v >= 0 && v <= 1) vol = v; } catch (e) {}
  // master chain: gain -> gentle compressor (glues layered hits, prevents clipping)
  const chain = (ctx) => {
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.15;
    const m = ctx.createGain(); m.gain.value = 0.9 * vol; m.connect(comp); comp.connect(ctx.destination); return m;
  };
  const silent = () => muted || vol <= 0; let restT = 0; const rest = () => { clearTimeout(restT); if (silent()) restT = setTimeout(() => { if (ac && silent() && ac.state === 'running') try { ac.suspend(); } catch (e) { /* then it runs on for nothing */ } }, 1500); else G.Sound.wake(true); }; // (switched off, their context goes to sleep: it costs battery even while nothing sounds)
  let born = 0; G.Sound.add({ name: 'effects', off: silent, ctx: () => ac, make: (c) => { ac = c; master = chain(c); ends.length = 0; born = performance.now(); } }); const unlock = () => G.Sound.wake(true); // (when it starts and what wakes it again: js/sound.js)
  const NB = new WeakMap();
  const nbuf = (c) => { let b = NB.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NB.set(c, b); } return b; };

  // ---- building blocks (V = voice: ctx, out, start time, pitch ratio, volume, index) ----
  const env = (V, g, vol, t, a, d) => { const pk = Math.max(0.0003, vol * V.v); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function tone(V, type, f0, f1, dur, vol, delay = 0, o = {}) {
    const c = V.ctx, t = V.t + delay, osc = c.createOscillator(), g = c.createGain(), a = o.a || 0.002;
    osc.type = type; osc.frequency.setValueAtTime(f0 * V.p, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * V.p), t + (o.glide || dur));
    if (o.detune) osc.detune.value = o.detune;
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t + a + dur); f.Q.value = o.q || 0.8; osc.connect(f); node = f; }
    env(V, g, vol, t, a, dur); node.connect(g); g.connect(V.out); osc.start(t); osc.stop(t + a + dur + 0.03);
  }
  function noise(V, dur, vol, fq, q = 1, delay = 0, type = 'lowpass', fq1 = 0, a = 0.001) {
    const c = V.ctx, t = V.t + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = nbuf(c); f.type = type; f.frequency.setValueAtTime(fq * V.p, t);
    if (fq1) f.frequency.exponentialRampToValueAtTime(fq1 * V.p, t + a + dur);
    f.Q.value = q; env(V, g, vol, t, a, dur); s.connect(f); f.connect(g); g.connect(V.out);
    s.start(t, Math.random() * 0.8); s.stop(t + a + dur + 0.05);
  }
  // a throat: cords at f (from, to, down to; Hz), det: how far each is out of tune with the first (cents), shaken `rough` times a second (deep: by how much), overdriven, through a mouth: vow [from Hz, to Hz, how narrow, how loud], air [Hz, how much]
  let TEAR = null; function growl(V, o) { const c = V.ctx, t = V.t + (o.wait || 0), D = 1.28, E = t + D, P = (p, a, b, d) => { p.setValueAtTime(a, t); p.linearRampToValueAtTime(b, t + 0.3); p.setValueAtTime(b, t + 0.72); p.linearRampToValueAtTime(d, E); }, G1 = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
    if (!TEAR) { TEAR = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; TEAR[i] = Math.tanh(x * 3.2) * 0.9 + 0.1 * Math.sin(x * 9); } } const sh = c.createWaveShaper(); sh.curve = TEAR; const cords = G1(0.5), shaken = G1(1 - o.deep), out = G1(0.0001), all = [];
    for (const d of o.det) { const q = c.createOscillator(); q.type = 'sawtooth'; P(q.frequency, o.f[0] * V.p, o.f[1] * V.p, o.f[2] * V.p); q.detune.value = d; q.connect(cords); all.push(q); } { const q = c.createOscillator(), a = G1(o.deep); q.type = 'triangle'; q.frequency.setValueAtTime(o.rough, t); q.frequency.linearRampToValueAtTime(o.rough * 1.25, t + 0.5); q.frequency.linearRampToValueAtTime(o.rough * 0.6, E); q.connect(a); a.connect(shaken.gain); all.push(q); const w = c.createOscillator(), b = G1(38); w.frequency.value = 5.3; w.connect(b); for (const x of all.slice(0, -1)) b.connect(x.detune); all.push(w); }
    const s = c.createBufferSource(), sf = c.createBiquadFilter(), sg = G1(o.air[1]); s.buffer = nbuf(c); s.loop = true; sf.type = 'bandpass'; sf.frequency.value = o.air[0]; sf.Q.value = 0.9; s.connect(sf); sf.connect(sg); sg.connect(cords); all.push(s); cords.connect(sh); sh.connect(shaken);
    for (const [a, b, q, v] of o.vow) { const f = c.createBiquadFilter(), g = G1(v * 2.5); f.type = 'bandpass'; f.Q.value = q * 0.45; P(f.frequency, a, b, a * 0.8); shaken.connect(f); f.connect(g); g.connect(out); } { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 190; const g = G1(0.5); shaken.connect(f); f.connect(g); g.connect(out); }
    const v = Math.max(0.0003, o.vol * V.v); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(v, t + 0.11); out.gain.linearRampToValueAtTime(v * 0.86, t + 0.82); out.gain.exponentialRampToValueAtTime(0.0001, E + 0.18); out.connect(V.out); for (const q of all) { q.start(t, ...(q === s ? [Math.random()] : [])); q.stop(E + 0.2); } }
  // struck-metal bell: fundamental + inharmonic partial + soft fifth (coins, chimes, gems)
  function bell(V, f, dur, vol, delay = 0) {
    tone(V, 'sine', f, f, dur, vol, delay, { a: 0.001 });
    tone(V, 'sine', f * 2.756, f * 2.756, dur * 0.4, vol * 0.3, delay, { a: 0.001 });
    tone(V, 'triangle', f * 1.5, f * 1.5, dur * 0.25, vol * 0.1, delay, { a: 0.001 });
  }
  const st = (n) => Math.pow(2, n / 12);
  const R = (a, b) => a + Math.random() * (b - a);

  const SND = {
    // ---------- combat ----------
    hit: (V) => { tone(V, 'sine', 170, 55, 0.1, 0.55); noise(V, 0.055, 0.5, 1800); tone(V, 'triangle', 340, 140, 0.04, 0.18); noise(V, 0.02, 0.25, 3500, 1, 0, 'highpass'); },
    clank: (V) => { noise(V, 0.02, 0.4, 5000, 1.5, 0, 'bandpass'); [1120, 1650, 2470].forEach((f, k) => tone(V, 'square', f, f * 0.99, 0.16 - k * 0.03, 0.07, 0, { lp: 5000 })); tone(V, 'sine', 260, 180, 0.06, 0.25); },
    slash: (V) => { noise(V, 0.11, 0.45, 1800, 1.2, 0, 'bandpass', 6500); noise(V, 0.03, 0.25, 4500, 1, 0.06, 'highpass'); },
    swish: (V) => noise(V, 0.2, 0.7, 500, 2.2, 0, 'bandpass', 2400, 0.03),
    drawOut: (V) => { noise(V, 0.09, 0.4, 700, 1.4, 0, 'lowpass', 260); noise(V, 0.16, 0.34, 2100, 4, 0.03, 'bandpass', 7400, 0.03); tone(V, 'triangle', 1500, 2700, 0.13, 0.05, 0.05, { lp: 6000 }); bell(V, 2650, 0.16, 0.045, 0.13); }, // a blade wrenched out of a body: a wet tug, the scrape along it, and it rings free
    whipcrack: (V) => { noise(V, 0.1, 0.16, 900, 1.6, 0, 'bandpass', 5200, 0.05); noise(V, 0.014, 0.9, 4200, 0.8, 0.02, 'highpass'); noise(V, 0.06, 0.4, 2300, 1.2, 0.024, 'bandpass', 700); }, // the air rushing past, then the crack
    snap: (V) => { noise(V, 0.012, 0.6, 3800, 1, 0, 'highpass'); tone(V, 'sine', 300, 80, 0.09, 0.6); noise(V, 0.07, 0.5, 1300, 2.4, 0.004, 'bandpass', 500); tone(V, 'triangle', 900, 260, 0.04, 0.16, 0.006); }, // a trap's two halves clapping shut
    rustle: (V) => { for (let k = 0; k < 5; k++) noise(V, 0.05, 0.16, R(2600, 5200), 1.3, k * R(0.03, 0.05), 'bandpass', R(1800, 3200), 0.012); }, // leaves dragged over the ground
    creak: (V) => { for (let k = 0; k < 6; k++) tone(V, 'sawtooth', R(120, 190), R(90, 130), 0.035, 0.12, k * R(0.035, 0.055), { lp: 1100 }); noise(V, 0.25, 0.14, 700, 3, 0, 'bandpass', 420, 0.04); }, // a vine drawn tight
    shriek: (V) => { tone(V, 'sawtooth', 780, 1500, 0.95, 0.13, 0, { lp: 5200, a: 0.06, glide: 0.16 }); tone(V, 'sawtooth', 835, 1420, 0.9, 0.11, 0.01, { lp: 4600, a: 0.07, glide: 0.2, detune: 30 }); tone(V, 'square', 1560, 2900, 0.7, 0.035, 0.04, { lp: 6500, a: 0.05, glide: 0.2 }); noise(V, 0.8, 0.22, 2600, 3, 0.02, 'bandpass', 3400, 0.08); }, // a scream out of the ground
    squeak: (V) => { tone(V, 'square', 1700, 2500, 0.05, 0.035, 0, { lp: 5000 }); tone(V, 'sine', 2600, 1500, 0.07, 0.03, 0.04); }, // a critter's last word
    whistle: (V) => { tone(V, 'sine', 1650, 2450, 0.1, 0.1, 0, { a: 0.012, glide: 0.08 }); tone(V, 'sine', 2450, 1900, 0.17, 0.11, 0.12, { a: 0.012, glide: 0.15 }); noise(V, 0.26, 0.03, 3200, 2.4, 0.01, 'bandpass', 2600, 0.03); }, // two fingers in the mouth: the ranger calls the hawk
    hawkcry: (V) => { tone(V, 'sawtooth', 2700, 1750, 0.34, 0.034, 0, { lp: 5200, a: 0.02, glide: 0.32 }); tone(V, 'sawtooth', 2760, 1700, 0.32, 0.026, 0.01, { lp: 4600, a: 0.025, glide: 0.3, detune: 22 }); noise(V, 0.3, 0.06, 3400, 3, 0.01, 'bandpass', 2200, 0.03); }, // kree-ar
    whoosh: (V) => { noise(V, 0.5, 0.6, 280, 1.6, 0, 'bandpass', 1500, 0.08); noise(V, 0.4, 0.25, 900, 0.8, 0.1, 'lowpass', 300); tone(V, 'sine', 90, 60, 0.4, 0.2, 0, { a: 0.06 }); },
    bow: (V) => { noise(V, 0.018, 0.3, 4500, 1, 0, 'highpass'); tone(V, 'triangle', 330, 165, 0.16, 0.28, 0, { glide: 0.05 }); tone(V, 'sine', 660, 330, 0.08, 0.08); },
    arrowHit: (V) => { noise(V, 0.04, 0.45, 1300); tone(V, 'sine', 250, 110, 0.07, 0.4); tone(V, 'triangle', 620, 420, 0.03, 0.14); },
    throw: (V) => { noise(V, 0.17, 0.65, 380, 3, 0, 'bandpass', 1300, 0.02); },
    leaves: (V) => { for (let k = 0; k < 5; k++) noise(V, 0.07, 0.22, R(2200, 5200), 1.1, k * R(0.03, 0.055), 'bandpass', R(1600, 3000), 0.012); noise(V, 0.1, 0.18, 700, 1.4, 0.02, 'bandpass'); }, // plants: something growing fast through dry leaves
    puff: (V) => { noise(V, 0.3, 0.42, 520, 0.9, 0, 'lowpass', 240, 0.03); noise(V, 0.24, 0.14, 1900, 0.8, 0.02, 'bandpass', 900, 0.04); tone(V, 'sine', 210, 90, 0.12, 0.2); }, // a breath of spores
    thwip: (V) => { for (let k = 0; k < 4; k++) { noise(V, 0.035, 0.26, 3600 + k * 500, 2, k * 0.022, 'bandpass', 6800); tone(V, 'triangle', 900 + k * 90, 480, 0.03, 0.06, k * 0.022); } }, // a sheaf of needles let go
    zap: (V) => { tone(V, 'sawtooth', 1700, 140, 0.22, 0.12, 0, { lp: 6000, lp1: 900 }); tone(V, 'sawtooth', 1750, 150, 0.2, 0.1, 0, { detune: 25, lp: 5000 }); noise(V, 0.14, 0.3, 5500, 1, 0, 'highpass'); tone(V, 'square', 90, 60, 0.08, 0.15); },
    boom: (V) => { noise(V, 0.035, 0.6, 4000, 1, 0, 'highpass'); noise(V, 0.75, 0.95, 1100, 0.7, 0, 'lowpass', 110); tone(V, 'sine', 115, 32, 0.65, 0.75); tone(V, 'triangle', 60, 30, 0.5, 0.3, 0.02); },
    splat: (V) => {
      noise(V, 0.22, 0.75, 900, 1, 0, 'lowpass', 300); tone(V, 'sine', 160, 45, 0.2, 0.55); noise(V, 0.09, 0.4, 1900, 3, 0.035, 'bandpass', 900);
      for (let k = 0; k < 4; k++) tone(V, 'sine', R(700, 1500), R(300, 600), 0.025, 0.06, 0.05 + k * R(0.03, 0.06));
    },
    die: (V) => { tone(V, 'sawtooth', 230, 85, 0.24, 0.2, 0, { lp: 900, lp1: 400 }); noise(V, 0.12, 0.3, 700); tone(V, 'sine', 120, 50, 0.18, 0.25, 0.03); },
    crit: (V) => { SND.hit(V); tone(V, 'square', 1400, 2600, 0.05, 0.12, 0, { lp: 7000 }); bell(V, 2600, 0.2, 0.12, 0.015); noise(V, 0.06, 0.4, 2600, 1, 0, 'bandpass'); },
    sizzle: (V) => { noise(V, 0.16, 0.35, 6500, 0.7, 0, 'highpass'); noise(V, 0.08, 0.1, 3000, 4, 0.03, 'bandpass'); },
    dust: (V) => { noise(V, 0.42, 0.2, 4200, 0.7, 0, 'highpass', 7600, 0.05); noise(V, 0.3, 0.12, 2100, 1.2, 0.12, 'bandpass', 900, 0.08); for (let k = 0; k < 6; k++) noise(V, 0.035, 0.09, R(3000, 6200), 1.6, 0.2 + k * R(0.05, 0.09), 'bandpass'); }, // a body running down into dry grit
    thud: (V) => { tone(V, 'sine', 115, 36, 0.32, 0.7); noise(V, 0.2, 0.45, 380); noise(V, 0.02, 0.2, 2500, 1, 0, 'highpass'); },
    roar: (V) => { tone(V, 'sawtooth', 125, 78, 0.75, 0.22, 0, { lp: 800, lp1: 400, a: 0.05 }); tone(V, 'sawtooth', 128, 74, 0.7, 0.18, 0, { lp: 700, detune: -30, a: 0.06 }); noise(V, 0.6, 0.3, 450, 2.5, 0, 'bandpass', 250, 0.05); },
    // the last bosses, risen (js/finalboss.js cry): four throats of their own. A real roar is a deep voice that tears: buzzing cords, beating against each other, overdriven, shaken twenty-odd times a second, and shaped by a mouth that opens and closes
    roarPlague: (V) => { growl(V, { f: [58, 84, 46], det: [0, 31, -1190], rough: 33, deep: 0.55, vow: [[360, 620, 4, 0.9], [980, 1350, 5, 0.5], [2300, 1900, 6, 0.22]], air: [1500, 0.34], vol: 0.44 }); noise(V, 1.1, 0.16, 300, 1.6, 0.05, 'bandpass', 160, 0.2); for (let k = 0; k < 9; k++) tone(V, 'sine', R(190, 330), R(90, 140), 0.05, 0.13, 0.12 + k * R(0.1, 0.13)); for (let k = 0; k < 3; k++) tone(V, 'sawtooth', R(150, 200), R(180, 250), 1, 0.035, 0.1 + k * 0.1, { lp: 1900, a: 0.25, detune: k * 16 }); }, // (wet, and flies in it)
    roarForge: (V) => { growl(V, { f: [42, 58, 34], det: [0, 24, 1214], rough: 21, deep: 0.5, vow: [[230, 380, 3, 1], [620, 820, 4, 0.55], [1700, 1400, 5, 0.16]], air: [420, 0.5], vol: 0.44 }); noise(V, 1.25, 0.55, 150, 0.8, 0.02, 'lowpass', 90, 0.16); noise(V, 1.1, 0.12, 2600, 0.7, 0.08, 'bandpass', 900, 0.25); tone(V, 'sine', 48, 30, 1.2, 0.5, 0.02, { a: 0.12 }); }, // (a furnace door)
    roarChains: (V) => { growl(V, { f: [96, 128, 74], det: [0, 28, 1180], rough: 27, deep: 0.5, vow: [[520, 900, 4, 0.9], [1250, 1750, 5, 0.6], [2700, 3200, 6, 0.3]], air: [3000, 0.32], vol: 0.36 }); growl(V, { f: [330, 470, 250], det: [0, 22], rough: 41, deep: 0.35, vow: [[950, 1300, 3, 0.8], [2600, 3100, 5, 0.5]], air: [3600, 0.2], vol: 0.15 }); tone(V, 'sine', 62, 38, 1, 0.34, 0.02, { a: 0.1 }); for (let k = 0; k < 12; k++) bell(V, R(1700, 3400), 0.07, 0.035, 0.05 + k * R(0.06, 0.1)); }, // (a scream over a growl, and the chains ringing with it)
    roarMother: (V) => { [[44, 60, 36, 18, 0.28], [66, 88, 52, 23, 0.22], [99, 134, 80, 29, 0.17]].forEach(([a, b, c, r, v], k) => growl(V, { f: [a, b, c], det: [0, 19 + k * 8], rough: r, deep: 0.5, wait: k * 0.07, vow: [[280 + k * 90, 460 + k * 150, 3, 1], [800 + k * 160, 1100 + k * 200, 4, 0.5], [2000, 1700, 6, 0.16]], air: [900 + k * 500, 0.22], vol: v })); tone(V, 'sine', 55, 31, 1.35, 0.45, 0.02, { a: 0.14 }); noise(V, 0.9, 0.1, 700, 0.9, 0.75, 'bandpass', 260, 0.2); }, // (three voices in one throat)
    hiss: (V) => { noise(V, 0.85, 0.3, 5200, 0.8, 0, 'highpass', 3400, 0.12); noise(V, 0.75, 0.2, 2600, 2.2, 0.04, 'bandpass', 1700, 0.14); for (let k = 0; k < 11; k++) noise(V, 0.022, 0.12, R(3600, 5200), 3, 0.05 + k * 0.05, 'bandpass'); }, // a great snake, and the rattle on its tail
    petrify: (V) => { noise(V, 0.5, 0.3, 420, 1.6, 0, 'bandpass', 1500, 0.05); for (let k = 0; k < 9; k++) noise(V, 0.03, 0.34, R(900, 2600), 2.6, k * R(0.025, 0.045), 'bandpass', R(400, 900)); tone(V, 'sine', 150, 62, 0.4, 0.4, 0.12); }, // flesh going hard: a crackle that runs up into a dull knock
    shatter: (V) => { noise(V, 0.03, 0.55, 3400, 1, 0, 'highpass'); noise(V, 0.4, 0.75, 1300, 0.9, 0, 'lowpass', 220); tone(V, 'sine', 130, 40, 0.3, 0.55); for (let k = 0; k < 9; k++) noise(V, 0.035, 0.28, R(1200, 3600), 2.4, 0.05 + k * R(0.03, 0.055), 'bandpass', R(500, 1200)); }, // a statue going to pieces
    heal: (V) => { [523, 659, 784, 1047].forEach((f, k) => bell(V, f, 0.35, 0.12, k * 0.06)); noise(V, 0.4, 0.06, 7000, 1, 0.05, 'highpass'); },
    toll: (V) => { [98, 147, 233, 294].forEach((f, k) => bell(V, f, 3.2 - k * 0.6, [0.5, 0.2, 0.14, 0.08][k])); tone(V, 'sine', 49, 48, 2.4, 0.4, 0, { a: 0.01 }); noise(V, 0.03, 0.3, 1800, 1, 0, 'bandpass'); }, // a cracked church bell, far too large
    flies: (V) => { for (let k = 0; k < 3; k++) tone(V, 'sawtooth', R(150, 210), R(170, 240), R(0.7, 1.1), 0.05, k * 0.08, { lp: 1500, a: 0.15, detune: k * 14 }); noise(V, 0.8, 0.05, 2600, 2, 0, 'bandpass', 2000, 0.2); }, // a cloud of flies going by
    horn: (V) => { tone(V, 'sawtooth', 220, 224, 0.55, 0.16, 0, { lp: 500, lp1: 1800, a: 0.06 }); tone(V, 'sawtooth', 330, 333, 0.55, 0.11, 0.1, { lp: 500, lp1: 1600, a: 0.06 }); tone(V, 'sawtooth', 440, 444, 0.45, 0.07, 0.2, { lp: 700, lp1: 2000, a: 0.05 }); },
    win: (V) => { [392, 494, 587, 784].forEach((f, k) => { tone(V, 'triangle', f, f, 0.22, 0.15, k * 0.1); tone(V, 'square', f, f, 0.16, 0.04, k * 0.1, { lp: 2500 }); }); [784, 988, 1175].forEach((f) => tone(V, 'triangle', f, f, 0.6, 0.08, 0.42)); },
    lose: (V) => [392, 330, 262, 196].forEach((f, k) => tone(V, 'triangle', f, f * 0.97, 0.34, 0.2, k * 0.17, { lp: 1800 })),

    // ---------- money & shop ----------
    coin: (V) => { bell(V, 1976, 0.08, 0.16); bell(V, 2637, 0.25, 0.16, 0.06); },
    cashTick: (V) => { const p = st(Math.min(V.i, 10) * 2); bell(V, 1318 * p, 0.22, 0.24); bell(V, 1976 * p, 0.14, 0.11, 0.035); noise(V, 0.025, 0.12, 6000, 1, 0, 'highpass'); },
    cashTotal: (V) => {
      noise(V, 0.03, 0.35, 3000, 1, 0, 'highpass'); tone(V, 'sine', 140, 60, 0.12, 0.35);           // drawer thunk
      [1047, 1319, 1568, 2093].forEach((f, k) => bell(V, f, 0.55, 0.13, 0.04 + k * 0.035));       // cha-ching chord
      for (let k = 0; k < 6; k++) bell(V, R(2600, 4200), 0.12, 0.05, 0.18 + k * R(0.04, 0.07)); // sparkle
    },
    buy: (V) => { bell(V, 1319, 0.12, 0.13); bell(V, 1760, 0.18, 0.13, 0.06); noise(V, 0.06, 0.12, 5000, 1, 0.02, 'highpass'); tone(V, 'sine', 180, 90, 0.08, 0.2); },
    sell: (V) => { noise(V, 0.22, 0.18, 3500, 2, 0, 'bandpass', 1500, 0.02); [2349, 1976, 1760, 1480].forEach((f, k) => bell(V, f, 0.12, 0.09, 0.03 + k * 0.05)); },
    reroll: (V) => {
      for (let k = 0; k < 6; k++) { noise(V, 0.03, 0.3, R(2500, 4500), 1.4, k * 0.034, 'bandpass'); tone(V, 'triangle', R(380, 520), 260, 0.03, 0.05, k * 0.034); }
      tone(V, 'square', 900, 600, 0.03, 0.06, 0.22, { lp: 3000 });
    },
    relic: (V) => { [523, 784, 1047, 1568, 2093].forEach((f, k) => tone(V, 'sine', f, f, 0.5, 0.09, k * 0.07, { a: 0.02 })); for (let k = 0; k < 5; k++) bell(V, R(3000, 5000), 0.18, 0.04, 0.2 + k * 0.07); tone(V, 'sine', 131, 131, 0.7, 0.12, 0, { a: 0.1 }); },
    gem: (V) => { bell(V, 2093, 0.6, 0.15); bell(V, 3136, 0.45, 0.08, 0.04); tone(V, 'sine', 4186, 4186, 0.3, 0.03, 0.08); },
    tierup: (V) => { [523, 659, 784, 1047, 1319].forEach((f, k) => { bell(V, f, 0.2, 0.1, k * 0.065); tone(V, 'square', f, f, 0.08, 0.03, k * 0.065, { lp: 3000 }); }); for (let k = 0; k < 5; k++) bell(V, R(2600, 4400), 0.15, 0.04, 0.35 + k * 0.05); },

    // ---------- cards & UI ----------
    card: (V) => { noise(V, 0.035, 0.55, 3200, 1.3, 0, 'bandpass'); tone(V, 'triangle', 650, 380, 0.04, 0.15); },
    cardHover: (V) => { noise(V, 0.018, 0.14, 4200, 1, 0, 'highpass'); tone(V, 'sine', 1100, 900, 0.015, 0.025); },
    cardSelect: (V) => { tone(V, 'square', 1900, 1500, 0.008, 0.09, 0, { lp: 6000 }); noise(V, 0.04, 0.7, 3300, 1.6, 0.002, 'bandpass'); tone(V, 'triangle', 540, 300, 0.05, 0.24, 0.003); noise(V, 0.05, 0.2, 900, 1, 0.01); },
    cardPlace: (V) => { noise(V, 0.06, 0.45, 950); tone(V, 'sine', 190, 85, 0.07, 0.24); noise(V, 0.015, 0.12, 3500, 1, 0, 'highpass'); },
    pack: (V) => { noise(V, 0.16, 0.12, 900, 0.9, 0, 'bandpass', 2600, 0.05); [784, 1047, 1319, 1568].forEach((f, k) => bell(V, f, 0.3, 0.06, 0.16 + k * 0.05)); }, // the cards come up out of the pack (it was cut open a moment ago: packSlice)
    packPop: (V) => { tone(V, 'sine', 260, 980, 0.07, 0.16, 0); noise(V, 0.035, 0.12, 2600, 1.4, 0, 'bandpass'); bell(V, 1568, 0.12, 0.05, 0.06); }, // the cut strip popping off the pack, like a cork
    // *shink*: the blade's edge hisses up the foil, bites with a crisp tick, and the steel sings: high inharmonic partials in
    // close pairs (they shimmer against each other), the first blink of them rising in pitch, with a small thump of foil under it
    packSlice: (V0) => { const V = Object.assign({}, V0, { v: V0.v * 0.62 }); noise(V, 0.03, 0.34, 2600, 1.6, 0, 'bandpass', 9500, 0.055); noise(V, 0.02, 0.2, 7000, 0.8, 0.02, 'highpass', 0, 0.04);
      const t1 = 0.066; noise(V, 0.012, 0.4, 5200, 0.7, t1, 'highpass'); tone(V, 'sine', 330, 120, 0.045, 0.2, t1); noise(V, 0.09, 0.16, 8200, 2.2, t1, 'bandpass', 11000);
      [[3136, 0.85, 0.1], [4710, 0.7, 0.085], [6480, 0.48, 0.055], [8350, 0.3, 0.034], [10900, 0.16, 0.018]].forEach(([f, d, v]) => { tone(V, 'sine', f * 0.93, f, d, v, t1, { a: 0.002, glide: 0.028 }); tone(V, 'sine', f * 0.937, f * 1.0065, d * 0.8, v * 0.7, t1, { a: 0.004, glide: 0.03 }); }); },
    packTear: (V) => { for (let k = 0; k < 9; k++) noise(V, 0.028, 0.32, 1800 + k * 380, 1.2, k * 0.026, 'bandpass'); noise(V, 0.3, 0.12, 5000, 0.8, 0.02, 'highpass'); },
    pickup: (V) => { tone(V, 'square', 700, 1100, 0.06, 0.07, 0, { lp: 4000 }); bell(V, 1500, 0.08, 0.06, 0.03); },
    click: (V) => { tone(V, 'square', 620, 420, 0.025, 0.1, 0, { lp: 3500 }); noise(V, 0.012, 0.22, 4000, 1, 0, 'highpass'); },
    deny: (V) => { tone(V, 'square', 175, 150, 0.14, 0.09, 0, { lp: 1200 }); tone(V, 'square', 168, 145, 0.14, 0.08, 0, { lp: 1200, detune: 20 }); },
    place: (V) => { tone(V, 'sine', 210, 85, 0.11, 0.32); noise(V, 0.07, 0.3, 650); noise(V, 0.015, 0.1, 3000, 1, 0, 'highpass'); },
  };
  // UI sounds vary only a little; combat sounds vary more so repeats don't sound robotic
  const UI = new Set(['coin', 'cashTick', 'cashTotal', 'buy', 'sell', 'relic', 'gem', 'tierup', 'card', 'cardHover', 'cardSelect', 'cardPlace', 'pack', 'packTear', 'packSlice', 'packPop', 'pickup', 'click', 'deny', 'win', 'lose', 'heal', 'horn']);
  const FAST = { cashTick: 15, cardHover: 25, coin: 20, hit: 30 };
  const voice = (ctx, out, n, o) => ({ ctx, out, t: ctx.currentTime + 0.004 + (o.wait || 0), i: o.i || 0, v: o.vol == null ? 1 : Math.max(0, Math.min(1, o.vol)),
    p: st(o.pitch || 0) * (1 + (Math.random() - 0.5) * (UI.has(n) ? 0.015 : 0.09)) });
  return {
    unlock, get muted() { return muted; }, get ctx() { return ac; }, get lag() { const l = ac && !muted ? ac.outputLatency || ac.baseLatency || 0 : 0; return Math.max(0, Math.min(0.25, l)); }, /* (lag: seconds from a sound's start until it is heard: long on phones, longer over the air) */ get out() { return master; }, // (ctx / out: the bus js/voice.js speaks into)
    toggle() { muted = !muted; try { localStorage.setItem('warcamp_mute', muted ? '1' : '0'); } catch (e) {} rest(); },
    get volume() { return vol; },
    set volume(v) { const was = silent(); vol = Math.max(0, Math.min(1, v)); if (was !== silent()) rest(); if (master) master.gain.value = 0.9 * vol; try { localStorage.setItem('warcamp_sfx_vol', String(vol)); } catch (e) {} },
    play(n, o = {}) {
      if (muted || vol <= 0 || G.Sfx.quiet || !ac || !SND[n]) return;
      const now = performance.now(); if (now - (last[n] || 0) < (FAST[n] || 40)) return; last[n] = now; if (ac.state !== 'running' && now - born > 1500) return; // (asleep: its clock stands still, and everything asked for meanwhile would come at once when it wakes)
      // voice cap for phones: drop combat sounds when lots are already ringing
      const t = ac.currentTime; while (ends.length && ends[0] < t) ends.shift();
      if (ends.length > 24 && !UI.has(n)) return;
      try { SND[n](voice(ac, master, n, o)); ends.push(t + 0.6); } catch (e) {}
    },
    names: Object.keys(SND),
    add(o) { for (const n in o) SND[n] = (V) => o[n](V, { tone, noise, bell, R }); }, // (sounds of their own for those with files of their own: js/units/starbow.js)
    // testing: render one sound offline -> Promise<AudioBuffer>
    _render(n, o = {}, secs = 1.6) {
      const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; const ctx = new C(1, Math.ceil(44100 * secs), 44100);
      SND[n](voice(ctx, chain(ctx), n, o)); return ctx.startRendering();
    },
  };
})();
