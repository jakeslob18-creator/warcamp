// ===== WARCAMP — engine core: screen scaling, input, text, sound, cards =====
G.W = 640; G.H = 360;
G.FONT = '"Pixelify Sans", "Courier New", monospace';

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
  const find = () => { for (let i = I.hits.length - 1; i >= 0; i--) { const h = I.hits[i]; if (I.x >= h.x && I.x <= h.x + h.w && I.y >= h.y && I.y <= h.y + h.h) return h; } return null; };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) {} pos(e); I.down = true; I.sx = I.x; I.sy = I.y; I.moved = false;
    G.Sfx.unlock(); const h = find(); I.pressHit = h; if (h && h.down) h.down(I.x, I.y);
  });
  cv.addEventListener('pointermove', (e) => { pos(e); if (I.down && Math.hypot(I.x - I.sx, I.y - I.sy) > 4) I.moved = true; if (I.drag && I.drag.move) I.drag.move(I.x, I.y); });
  const up = (e) => {
    pos(e); if (!I.down) return; I.down = false;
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
G.txt = (c, s, x, y, col = '#fff', size = 8, align = 'left', outline = true) => {
  c.font = `${size}px ${G.FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  if (outline) { c.lineJoin = 'round'; c.strokeStyle = '#140c10'; c.lineWidth = Math.max(2, size / 3.5); c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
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

// ---------- cards ----------
G.uid = () => Math.random().toString(36).slice(2, 9);
G.cardDef = (card) => (card.kind === 'spell' ? G.SPELLS[card.id] : G.UNITS[card.id]);
G.cardPrice = (card) => G.RAR[G.cardDef(card).rarity].price;
G.sellPrice = (card) => Math.max(1, Math.floor(G.cardPrice(card) / 2) * (card.tier || 1));

G.drawCard = (c, card, x, y, w, h, o = {}) => {
  const def = G.cardDef(card), rar = G.RAR[def.rarity], spell = card.kind === 'spell';
  const t = o.time || 0;
  c.save(); c.translate(Math.round(x), Math.round(y));
  // frame
  c.fillStyle = '#140c10'; c.fillRect(-1, -1, w + 2, h + 2);
  c.fillStyle = rar.color; c.fillRect(0, 0, w, h);
  if (def.rarity === 'mythic' || def.rarity === 'legendary') { c.fillStyle = `rgba(255,255,255,${0.15 + Math.sin(t * 4) * 0.12})`; c.fillRect(0, 0, w, h); }
  const ah = Math.round(h * 0.7);
  // art window
  const bg = spell ? '#2a1e3a' : G.RACES[def.race] || '#444';
  const gr = c.createLinearGradient(0, 2, 0, ah); gr.addColorStop(0, G.Art.shade(bg, -0.25)); gr.addColorStop(1, G.Art.shade(bg, -0.7));
  c.fillStyle = gr; c.fillRect(2, 2, w - 4, ah);
  c.save(); c.beginPath(); c.rect(2, 2, w - 4, ah); c.clip();
  if (spell) {
    const ic = G.icons[G.SPELL_ICON[card.id]], s = Math.max(1, Math.floor((w - 8) / 16));
    c.fillStyle = 'rgba(255,255,255,0.06)'; c.beginPath(); c.arc(w / 2, ah / 2 + 2, w * 0.38, 0, 7); c.fill();
    c.drawImage(ic, Math.round(w / 2 - 8 * s), Math.round(ah / 2 + 2 - 8 * s + Math.sin(t * 2) * 1.5), 16 * s, 16 * s);
  } else {
    const spr = G.Art.sprite(def.sprite).walk[0], cw = spr.c.width, chh = spr.ay;
    const avail = ah - 4, sc = avail / (chh * 0.95);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(w / 2, ah - 2, w * 0.3, 3, 0, 0, 7); c.fill();
    if (sc >= 1) { const s = Math.min(Math.floor(sc), Math.floor((w - 6) / (cw * 0.62)) || 1) || 1; c.drawImage(spr.c, Math.round(w / 2 - spr.ax * s), Math.round(ah + 1 - spr.ay * s), cw * s, spr.c.height * s); }
    else { // big beast: crop to the head and shoulders, art-forward
      const s = Math.max(0.5, Math.min(1, (w * 1.7) / cw)), fx = cw * 0.92 - (w - 4) / s, fy = chh * 0.0;
      c.imageSmoothingEnabled = false; c.drawImage(spr.c, fx, fy, (w - 4) / s, ah / s, 2, 2, w - 4, ah);
    }
  }
  c.restore();
  // name strip
  c.fillStyle = 'rgba(20,12,16,0.82)'; c.fillRect(2, ah - 9, w - 4, 10);
  const nm = def.name.length * 3.6 > w - 6 && w < 60 ? def.name.split(' ').slice(-1)[0] : def.name;
  G.txt(c, nm, w / 2, ah - 4, '#fff', w < 60 ? 6 : 7, 'center', false);
  // stats row: attack (left), armor (middle), health (right)
  c.fillStyle = '#1e1622'; c.fillRect(2, ah + 2, w - 4, h - ah - 4);
  if (spell) {
    G.txt(c, def.kind === 'heal' ? `HEAL ${def.power}` : def.kind === 'buff' ? '+40% ATK' : `DMG ${def.power}`, w / 2, ah + (h - ah) / 2, '#e8d8ff', w < 60 ? 6 : 7, 'center', false);
  } else {
    const st = G.tierStats(def, card.tier || 1), cy = ah + (h - ah) / 2 + 0.5, fs = w < 60 ? 6 : 7, is = w < 60 ? 6 : 8;
    const cols = [[G.icons.sword, Math.round(st.atk), '#ffb0a0'], [G.icons.shield, st.armor, '#b8d0ff'], [G.icons.heart, st.hp, '#ff8a9a']];
    cols.forEach(([ic, v, col], i) => { const cx = 2 + ((w - 4) / 3) * (i + 0.5); c.drawImage(ic, Math.round(cx - is - 1), Math.round(cy - is / 2), is, is); G.txt(c, String(v), cx + 1, cy, col, fs, 'left', false); });
    // tier pips + swarm count + team cost
    for (let i = 0; i < (def.rarity === 'mythic' ? 0 : card.tier || 1); i++) { c.fillStyle = '#140c10'; c.fillRect(3 + i * 5, 3, 5, 5); c.fillStyle = '#ffd23a'; c.fillRect(4 + i * 5, 4, 3, 3); }
    if (st.count > 1) G.txt(c, '×' + st.count, 4, ah - 15, '#fff', 7, 'left');
    c.fillStyle = '#140c10'; c.fillRect(w - 12, 2, 10, 10); c.fillStyle = '#3d6bff'; c.fillRect(w - 11, 3, 8, 8); G.txt(c, String(def.cost), w - 7, 7.5, '#fff', 7, 'center', false);
  }
  if (o.sel) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(-2, -2, w + 4, h + 4); }
  if (o.dim) { c.fillStyle = 'rgba(10,6,12,0.55)'; c.fillRect(-1, -1, w + 2, h + 2); }
  c.restore();
};
G.drawCardBack = (c, x, y, w, h, col = '#b04dff', label = '') => {
  c.save(); c.translate(Math.round(x), Math.round(y));
  c.fillStyle = '#140c10'; c.fillRect(-1, -1, w + 2, h + 2); c.fillStyle = col; c.fillRect(0, 0, w, h);
  c.fillStyle = G.Art.shade(col, -0.35); for (let i = 0; i < w; i += 6) c.fillRect(i, 0, 3, h);
  c.fillStyle = G.Art.shade(col, 0.3); c.fillRect(4, 4, w - 8, h - 8); c.fillStyle = G.Art.shade(col, -0.2); c.fillRect(6, 6, w - 12, h - 12);
  if (label) G.txt(c, label, w / 2, h / 2, '#fff', 8, 'center');
  c.restore();
};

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
