// ===== WARCAMP — engine core: screen scaling, input, text, sound, cards =====
G.W = 640; G.H = 360;
G.FONT = '"Alegreya Sans", "Trebuchet MS", sans-serif';   // body / numbers: readable with a calligraphic feel
G.FONT_H = '"Cinzel", Georgia, serif';                       // headings: fantasy capitals

// ---------- canvas + crisp scaling (integer device-pixel scale, pixel art stays sharp, text stays crisp) ----------
G.initScreen = (cv) => {
  G.cv = cv; G.ctx = cv.getContext('2d');
  const fit = () => {
    const dpr = window.devicePixelRatio || 1, vw = window.innerWidth, vh = window.innerHeight;
    const css = Math.min(vw / G.W, vh / G.H), S = Math.max(1, Math.floor(css * dpr * 4) / 4);
    cv.width = Math.round(G.W * S); cv.height = Math.round(G.H * S);
    cv.style.width = (cv.width / dpr) + 'px'; cv.style.height = (cv.height / dpr) + 'px';
    G.S = S; G.portrait = vh > vw * 1.05;
  };
  window.addEventListener('resize', fit); fit();
};

// ---------- fullscreen (needs a tap/click; some embedded viewers and iPhone Safari don't allow it) ----------
G.isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
G.toggleFullscreen = () => {
  const d = document, el = d.documentElement;
  try {
    if (G.isFullscreen()) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req || d.fullscreenEnabled === false) { G.fsBlocked(); return; }
    const p = req.call(el, { navigationUI: 'hide' });
    const lock = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) {} };
    if (p && p.then) p.then(lock, G.fsBlocked); else lock();
  } catch (e) { G.fsBlocked(); }
};
G.fsBlocked = () => G.toast && G.toast('Fullscreen is blocked here. Open the game in its own browser tab, or Add to Home Screen.', '#ffb070');
['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => window.dispatchEvent(new Event('resize'))));

// ---------- input: one code path for mouse and touch ----------
G.input = { x: -99, y: -99, down: false, hits: [], drag: null };
G.initInput = (cv) => {
  const I = G.input;
  const pos = (e) => { const r = cv.getBoundingClientRect(); I.x = ((e.clientX - r.left) / r.width) * G.W; I.y = ((e.clientY - r.top) / r.height) * G.H; };
  const find = G.findHit = () => { for (let i = I.hits.length - 1; i >= 0; i--) { const h = I.hits[i]; if (I.x >= h.x && I.x <= h.x + h.w && I.y >= h.y && I.y <= h.y + h.h) return h; } return null; };
  // two-finger pinch: tracked separately; it cancels any press/drag in progress
  const ptrs = new Map(), lp = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * G.W, ((e.clientY - r.top) / r.height) * G.H]; };
  const pinchState = () => { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    ptrs.set(e.pointerId, lp(e));
    G.Sfx.unlock(); if (G.Music) G.Music.unlock();
    if (ptrs.size === 2) { // start pinch
      if (I.drag && I.drag.cancel) I.drag.cancel(); I.drag = null; I.pressHit = null; I.down = false; I.pinch = pinchState(); return;
    }
    if (ptrs.size > 2) return;
    pos(e); I.down = true; I.sx = I.x; I.sy = I.y; I.moved = false; I.ptype = e.pointerType || 'mouse'; I.downAt = performance.now(); I.holdShown = false;
    const h = find(); I.pressHit = h; if (h && h.down) h.down(I.x, I.y);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!I.down && e.pointerType) I.ptype = e.pointerType;
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, lp(e));
    if (I.pinch && ptrs.size === 2) { const p = pinchState(); if (G.scene && G.scene.pinch) G.scene.pinch(p.d / I.pinch.d, p.mx, p.my, p.mx - I.pinch.mx, p.my - I.pinch.my); I.pinch = p; return; }
    pos(e); if (I.down && Math.hypot(I.x - I.sx, I.y - I.sy) > 4) I.moved = true; if (I.drag && I.drag.move) I.drag.move(I.x, I.y);
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); pos(e); if (G.scene && G.scene.wheel) G.scene.wheel(e.deltaY, I.x, I.y); }, { passive: false });
  const up = (e) => {
    ptrs.delete(e.pointerId);
    if (I.pinch) { if (ptrs.size < 2) I.pinch = null; return; }
    pos(e); if (!I.down) return; I.down = false;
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
  window.addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') { G.toggleFullscreen(); return; } if (G.scene && G.scene.key) G.scene.key(e.key); });
};
G.hit = (x, y, w, h, o) => G.input.hits.push(Object.assign({ x, y, w, h }, o));
G.over = (x, y, w, h) => { const I = G.input; return I.x >= x && I.x <= x + w && I.y >= y && I.y <= y + h; };

// ---------- drawing helpers ----------
// size is in logical px (canvas is 640x360). Pass head=true for the Cinzel heading face.
G.txt = (c, s, x, y, col = '#fff', size = 8, align = 'left', outline = true, head = false) => {
  c.font = `${head ? 700 : 700} ${size}px ${head ? G.FONT_H : G.FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  if (outline) { c.lineJoin = 'round'; c.strokeStyle = '#140c10'; c.lineWidth = Math.max(2, size / 3.5); c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
};
// word-wrapped text; returns the y below the last line
G.wrap = (c, s, x, y, maxW, size = 10, col = '#e8dcc0', lh = 1.25, align = 'left') => {
  c.font = `700 ${size}px ${G.FONT}`; const words = String(s).split(' '); let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { G.txt(c, line, x, y, col, size, align); y += size * lh; line = w; c.font = `700 ${size}px ${G.FONT}`; } else line = t; }
  if (line) { G.txt(c, line, x, y, col, size, align); y += size * lh; }
  return y;
};
G.panel = (c, x, y, w, h, col = '#2a2030', edge = '#140c10', lite) => {
  c.fillStyle = edge; c.fillRect(x - 1, y - 1, w + 2, h + 2);
  c.fillStyle = col; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x, y, w, 2);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y + h - 2, w, 2);
  if (lite) { c.strokeStyle = lite; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
};
// chunky Balatro-style button with press + hover feedback
G.button = (c, label, x, y, w, h, col, onClick, o = {}) => {
  const dis = o.disabled, hov = !dis && G.over(x, y, w, h), pr = hov && G.input.down;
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
G.makeIcons = () => {
  G.icons = {};
  for (const k of ['coin', 'scroll', 'chest', 'clover', 'banner', 'stone', 'belt', 'skull', 'pack', 'sword', 'shield', 'heart', 'flame', 'bolt', 'drum', 'meteor', 'map', 'tent', 'castle', 'paw', 'question', 'crown', 'shop']) G.icons[k] = G.Art.icon(k);
  G.gemIcon = {}; for (const r of G.RARITIES) G.gemIcon[r.id] = G.Art.icon('gem', r.color);
};
G.SPELL_ICON = { heal: 'heart', lightning: 'bolt', drums: 'drum', fireball: 'flame', meteor: 'meteor' };

// ---------- sound: tiny WebAudio synth for punchy, satisfying effects ----------
G.Sfx = (() => {
  let ac = null, master = null, muted = false; const last = {};
  try { muted = localStorage.getItem('warcamp_mute') === '1'; } catch (e) {}
  const unlock = () => { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.35; master.connect(ac.destination); } catch (e) {} };
  const noiseBuf = () => { const b = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  let NB = null;
  function tone(type, f0, f1, dur, vol, delay = 0) {
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, fq, q = 1, delay = 0, type = 'lowpass') {
    NB = NB || noiseBuf(); const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = NB; f.type = type; f.frequency.value = fq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.02);
  }
  const SND = {
    hit: () => { noise(0.08, 0.5, 1200); tone('square', 180, 60, 0.07, 0.15); },
    clank: () => { tone('square', 900, 700, 0.06, 0.12); noise(0.05, 0.3, 4000, 2, 0, 'bandpass'); },
    slash: () => noise(0.1, 0.35, 3000, 1, 0, 'highpass'),
    swish: () => noise(0.18, 0.3, 900, 2, 0, 'bandpass'),
    bow: () => tone('triangle', 520, 180, 0.12, 0.2),
    throw: () => noise(0.14, 0.25, 600, 3, 0, 'bandpass'),
    zap: () => { tone('sawtooth', 1400, 120, 0.2, 0.15); noise(0.15, 0.25, 5000, 1, 0, 'highpass'); },
    boom: () => { noise(0.6, 0.9, 300); tone('sine', 90, 30, 0.5, 0.6); },
    splat: () => { noise(0.25, 0.8, 700); tone('sine', 140, 40, 0.2, 0.5); noise(0.12, 0.4, 2500, 1, 0.05, 'bandpass'); },
    die: () => { tone('sawtooth', 300, 80, 0.2, 0.12); noise(0.12, 0.3, 800); },
    crit: () => { tone('square', 1200, 1800, 0.08, 0.15); noise(0.12, 0.5, 2000); },
    sizzle: () => noise(0.12, 0.2, 6000, 1, 0, 'highpass'),
    thud: () => { tone('sine', 120, 40, 0.25, 0.6); noise(0.15, 0.4, 400); },
    roar: () => { tone('sawtooth', 110, 70, 0.6, 0.25); noise(0.5, 0.25, 500, 2, 0, 'bandpass'); },
    heal: () => [523, 659, 784].forEach((f, i) => tone('sine', f, f, 0.18, 0.15, i * 0.06)),
    horn: () => { tone('sawtooth', 220, 230, 0.45, 0.18); tone('sawtooth', 330, 335, 0.5, 0.12, 0.08); },
    win: () => [392, 494, 587, 784].forEach((f, i) => tone('square', f, f, 0.2, 0.12, i * 0.1)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.98, 0.3, 0.2, i * 0.16)),
    coin: () => { tone('square', 988, 988, 0.05, 0.1); tone('square', 1319, 1319, 0.12, 0.1, 0.05); },
    card: () => { noise(0.04, 0.3, 3000, 1, 0, 'highpass'); tone('triangle', 700, 500, 0.04, 0.1); },
    buy: () => { tone('square', 660, 660, 0.06, 0.1); tone('square', 880, 880, 0.1, 0.1, 0.06); tone('square', 1320, 1320, 0.12, 0.08, 0.12); },
    reroll: () => { for (let i = 0; i < 5; i++) noise(0.03, 0.25, 2500, 1, i * 0.04, 'highpass'); },
    pack: () => { noise(0.35, 0.5, 2500, 0.7, 0, 'bandpass'); tone('sine', 200, 600, 0.3, 0.1); },
    tierup: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, 0.12, 0.09, i * 0.07)),
    pickup: () => tone('square', 700, 1000, 0.06, 0.08),
    click: () => tone('square', 440, 380, 0.04, 0.08),
    deny: () => tone('square', 160, 120, 0.12, 0.12),
    place: () => { tone('sine', 220, 120, 0.1, 0.25); noise(0.05, 0.2, 800); },
  };
  return {
    unlock, get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem('warcamp_mute', muted ? '1' : '0'); } catch (e) {} },
    play(n) { if (muted || G.Sfx.quiet || !ac || !SND[n]) return; const now = performance.now(); if (now - (last[n] || 0) < 45) return; last[n] = now; try { SND[n](); } catch (e) {} },
  };
})();
