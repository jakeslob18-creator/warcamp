// ===== WARCAMP — petting the dogs =====
// Between two stages your warband stands about in the next land (js/runend.js G.stageClearPage). Every dog among them can be petted: a tap (or a click)
// and the warlord's hand comes down and strokes its head; rubbing with the finger goes on for as long as you like, until it rolls over or hops for joy.
// It changes nothing in the run (a silent tally in stats.pets, shown at the very end). Where there is no dog nothing of this runs.
//   G.Pet.first(a, b)              sorts dogs to the front (muster: they are never left out)      G.Pet.packs(F, room) -> room left: packs show several
//   G.Pet.stand(c, q, t, k)        draws dog q in its petted pose -> true (false: draw it as always)      G.Pet.look(q, t) -> the picture alone (the title's wolf: js/titleart.js)
//   G.Pet.hits(c, t, men)          clocks and hit areas (behind plates and buttons)      G.Pet.draw(c, t, men, top)  hands, hearts, words (in front)
//   G.Pet.pose(M, p)  G.Pet.headOf(M2, at, i, M, C, sc)      how it holds itself: called by the painters (js/eight/beasts.js) for a pose with
//                              p.pet = { m: 'pat' | 'look' | 'joy' | 'lick' | 'roll' | 'hop', u: 0..1 where in its loop, a: 0..1 how far into it, h: which head, d: heads that had their turn }
(() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, S1 = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[(Math.random() * l.length) | 0];
  // who likes to be petted. pit: its voice (1 a wolf, less: deeper), way: what it does of its own accord
  const DOGS = {
    beast_wolf: { pit: 1.2, roll: 1, you: ['Good dog.', 'Who\'s a good wolf?', 'Aroo to you too.', 'Best of the pack.'] },
    wolf: { pit: 0.85, roll: 1, way: 'lick', you: ['Good dog. Big dog.', 'Yes, yes, I love you too.', 'All teeth, no manners.', 'That\'s my shield hand!'] },
    beast_icewolf: { pit: 1.05, roll: 1, way: 'snow', you: ['Good dog. Cold dog.', 'Worth the frostbite.', 'Who\'s a good snowball?', 'Brr. Again.'] },
    worg: { pit: 0.62, roll: 1, way: 'grumble', you: ['Who\'s a good worg?', 'Not so fierce now, are you?', 'There it is. Right behind the ear.', 'Our secret, big fellow.'] },
    worg_rider: { pit: 0.62, way: 'grumble', you: ['Who\'s a good worg?', 'Not you. The worg.'], rider: ['Hey! What about me?', 'He never does that for me...', 'Left ear. He likes the left ear.', 'Me next?', 'Wheee!'] },
    dm_hound: { pit: 0.75, roll: 1, way: 'hot', you: ['Good dog. Hot dog.', 'Ow. Good. Ow.', 'Who\'s a warm boy?', 'Worth it.'] },
    dm_rider: { pit: 0.75, way: 'hot', you: ['Ow. Good. Ow.', 'Worth it.'], rider: ['Gloves. I told you: gloves.', 'She bites. Usually.', 'You are ruining her reputation.'] },
    dm_cerberus: { pit: 0.5, way: 'three', you: ['All three. Good boys.', 'Nobody was left out.', 'Good dog. Good dog. Good dog.'] },
    beast_werewolf_h: { pit: 0.8, way: 'were', you: [], own: ['...tell no one.', '...a little to the left.', 'This stays between us.', 'I am a grown man. ...Don\'t stop.'] },
  };
  const isDog = (key) => DOGS[key] || null, keyOf = (cd) => (G.UNITS[cd.id] || {}).sprite;
  const first = (a, b) => (isDog(keyOf(b)) ? 1 : 0) - (isDog(keyOf(a)) ? 1 : 0);
  const packs = (F, room) => { for (const q of F) if (isDog(q.key)) { q.m = 1 + Math.min(room, q.n - 1); room -= q.m - 1; } return room; };

  // ---------- how it holds itself ----------
  const dirOf = (yaw, pitch, sc, roll = 0) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll); return ([f, z, y]) => { const z1 = (z * cr + y * sr) * sc, y1 = (y * cr - z * sr) * sc, F = f * sc * cp - y1 * sp; return [F * cy - z1 * sy, F * sy + z1 * cy, f * sc * sp + y1 * cp]; }; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  // sc: how large its head is painted, eye / lid: the line of a shut eye and what lies under it, w: how wide
  const KEYED = { _: { sc: 1, eye: '#1c1412', w: 1 }, beast_icewolf: { sc: 1, eye: '#2c4460', w: 1 }, worg: { sc: 0.88, eye: '#17100d', lid: '#7c6c60', w: 1 }, worg_rider: { sc: 0.88, eye: '#17100d', lid: '#7c6c60', w: 1 }, dm_hound: { sc: 1, eye: '#ffb050', w: 1 }, dm_rider: { sc: 1, eye: '#ffb050', w: 1 }, dm_cerberus: { sc: 1, eye: '#ffb84a', w: 2 } };
  function pose(M, p) {
    const q = p.pet, D = M.D, L = M.L, u = q.u, a = q.a == null ? 1 : q.a, g = D.fore.y / 11.4, w = u * TAU, to = (k, v, e = a) => { M[k] = lerp(M[k] || 0, v, e); }, marks = M.marks = [], three = q.h != null;
    const wag = (k, n) => { M.late = (d) => k * Math.sin(w * n - d * TAU * 0.8); };
    if (L) { L.bl = 0; L.br = 0.3; } M.bl = 0;
    const press = u < 0.6 ? Math.sin(u / 0.6 * Math.PI) ** 0.6 : 0, free = 1 - press; // (the hand lies on it, and lifts for the next stroke)
    if (q.m === 'look') { // it has seen you: head up and a little on one side, ears pricked, the tail starting to go
      to('hyaw', 0.62); to('hy', 1.5 * g); to('hpitch', 0.2); to('hroll', 0.2 * Math.sin(w)); to('ear', -0.25); to('open', 0); to('hf', -0.6 * g); wag(1.3, 1); M.yaw += 0.02 * Math.sin(w);
    } else if (q.m === 'pat') { // eyes shut, ears down, the head goes under with each stroke and comes up after the hand; the whole hind end wags
      to('hyaw', 0.44 + 0.1 * Math.sin(w)); to('hy', (-2.3 * press + 1.6 * free) * g); to('hpitch', 0.06 + 0.22 * free); to('hroll', 0.24 * Math.sin(w - 0.6)); to('hf', (-1.2 * press + 0.4 * free) * g); to('ear', 1); to('open', 0); M.bl = a > 0.5 ? 1 : 0; M.smile = q.g ? 1 : a > 0.5 ? 2 : 0; wag(2.3 * a, 2); M.yaw += 0.07 * a * Math.sin(w * 2); M.down += 0.7 * press * a * g; M.pitch += -0.03 * press * a;
    } else if (q.m === 'gr') { // (a worg, at first: head low, teeth, ears flat)
      to('hyaw', 0.4); to('hy', -2.6 * g); to('hpitch', -0.1); to('hf', -0.8); to('ear', 1); to('open', 0.13 + 0.05 * (Math.sin(w * 3) > 0 ? 1 : 0)); wag(0.3, 1);
    } else if (q.m === 'joy') { // afterwards: mouth open, tongue out, up on its toes for more
      to('hyaw', 0.6); to('hy', (0.9 + 0.5 * Math.sin(w * 2)) * g); to('hpitch', 0.16); to('hroll', 0.12 * Math.sin(w)); to('ear', 0.35); to('open', 0.16); M.smile = 3 + (Math.sin(w * 2) > 0 ? 1 : 0); wag(2 * a, 2); M.yaw += 0.05 * a * Math.sin(w * 2); if (L) L.bl = 0; M.legF = { 1: { push: 0.6 * g, lift: Math.max(0, Math.sin(w * 2)) * 1.5 * a * g } };
    } else if (q.m === 'lick') { // nose up into the hand
      to('hyaw', 0.5); to('hy', (1.8 + 0.8 * Math.sin(w)) * g); to('hpitch', 0.42 + 0.12 * Math.sin(w)); to('hf', 0.8 * g); to('ear', 0.7); to('open', 0.2); M.bl = 1; M.smile = u < 0.5 ? -1 : -2; wag(2.2 * a, 2); M.yaw += 0.05 * Math.sin(w * 2);
    } else if (q.m === 'hop') { // off its feet, all four
      to('hyaw', 0.5); to('hy', 1.6 * g); to('hpitch', 0.2); to('ear', q.u < 0.5 ? 1 : -0.2); to('open', 0.2); M.smile = 2; wag(2.4, 1); M.pitch += 0.12 * Math.cos(w * 0.5); M.legF = { 1: { push: 2.6 * g, lift: 3 * g }, [-1]: { push: 1.8 * g, lift: 2.2 * g } }; M.legH = { 1: { push: -2.4 * g, lift: 1.6 * g }, [-1]: { push: -3 * g, lift: 2 * g } }; M.bl = 1;
    } else if (q.m === 'roll') { // down, over, and all four paws in the air
      const ly = S1(a / 0.4), r = S1((a - 0.25) / 0.75), wig = r * Math.sin(w), ph = -2.05 * r + 0.14 * wig, hc = 12.8, ht = lerp(lerp(hc, 7, ly), 5.6, r); M.roll = ph; M.down = Math.cos(ph) * hc - ht; M.oz = -hc * Math.sin(ph); M.ox = 0; M.pitch = 0; M.yaw += -0.62 * r + 0.08 * wig;
      M.hyaw = 0.5; M.hy = -1 * ly * (1 - r) - 3 * r + 0.6 * wig; M.hz = -2.4 * r; M.hpitch = 0.1; M.hroll = 1.5 * r + 0.25 * wig; M.hf = -0.6 * r; M.ear = 1 - 0.6 * r; M.open = 0.16; M.bl = 1; M.smile = 3; wag(2.2, 2);
      const F = D.fore, H = D.hind, z = 1 - 0.45 * ly, ped = (s, k) => Math.sin(w + (s > 0 ? 0 : 2.4) + k); for (const s of [-1, 1]) { M.legF[s] = { get foot() { return M.B([F.ff + 1 + r * (1.2 + ped(s, 0) * 1.3), s * F.zf * (z + 0.25 * r), 7 * (1 - z) * (1 - r) + r * (-1.4 + 1.6 * ped(s, 1))]); } }; M.legH[s] = { get foot() { return M.B([H.ff - r * (1.4 + ped(s, 1.3) * 1.2), s * H.zf * (z + 0.3 * r), 7 * (1 - z) * (1 - r) + r * (-0.4 + 1.6 * ped(s, 2.4))]); } }; }
      if (r > 0.5) { const bel = D.belly && D.belly[0], coat = D.coat; D.belly = null; D.coat = (S, Hd, M1) => { if (bel) S.tint((x, y, e, v) => v < 0.2 + 0.12 * Math.sin(e * 0.9), bel); if (coat && !M1) coat(S, Hd, M1); }; }
    }
    if (L) L.look = 0.5; // (a rider looks round to see)
    // where the hand lies and where the tongue comes out, px from the feet: out.pets = [{ top, mouth }], one a head
    const K = KEYED[p.pk] || KEYED._; if (!three) { const hd = D.head; D.head = (S, B, M1) => { const r = hd(S, B, M1), v = dirOf(M1.hyaw, M1.hpitch, K.sc, M1.hroll); if (r) marks[0] = { o: r, v: (x) => M1.B.v(v(x)), smile: M1.smile, bl: M1.bl, part: 'head' }; return r; }; }
    // shut eyes, curved with joy, and the tongue: whole pixels set last
    const ov = D.over; D.over = (S, B, M1, H) => { if (ov) ov(S, B, M1, H); for (const m of marks) { if (!m || !(m.smile || m.bl)) continue; S.part(m.part); const at = (x) => { const P = add(m.o, m.v([x[0] - 1, x[1], x[2]])), s = S.p3(P[0], P[1], P[2]); return [Math.floor(s[0]), Math.floor(s[1]), s[2] + 4]; };
      if (m.bl) for (const s of [-1, 1]) { if (S.sees(m.v([0.7, s * 0.72, 0.2])) < 0.2) continue; const [x, y, z] = at([2.7, s * 2.2, 1.2]); S.G(x, y - 1, K.w, 1, K.eye, z); S.G(x - 1, y, 1, 1, K.eye, z); S.G(x + K.w, y, 1, 1, K.eye, z); if (K.lid) S.G(x, y, K.w, 1, K.lid, z); }
      if (m.smile < 0) { const [x, y, z] = at([8.4, 0, -0.6]); if (m.smile === -1) { S.G(x, y, 4, 2, '#e8707c', z); S.G(x + 3, y + 1, 2, 1, '#c04858', z); } else { S.G(x, y - 1, 2, 2, '#c04858', z); S.G(x + 1, y - 4, 2, 4, '#e8707c', z); } } if (m.smile > 1) { const [x, y, z] = at([7.1, 0.5, -1.4]), l = m.smile; S.G(x, y, 2, l, '#e8707c', z); S.G(x, y + l - 1, 2, 1, '#c04858', z); } } };
    const out = D.out; D.out = (o, S, M1) => { if (out) out(o, S, M1); const at = (m, x) => { const P = add(m.o, m.v(x)), s = S.p3(P[0], P[1], P[2]), n = S.on(s[0], s[1]); return [n[0] - o.ax, n[1] - o.ay]; }; o.pets = marks.map((m) => m && ({ top: at(m, [-1.6, 0, 3.6]), mouth: at(m, [6, 0, -1.2]), mid: at(m, [-1, 0, 0]) })); if (q.m === 'roll') { const b = S.p3(...M1.B([0, 0, 13 - 5.6])), n = S.on(b[0], b[1]); o.belly = [n[0] - o.ax, n[1] - o.ay]; } };
  }
  // the three heads of Cerberus: the one under the hand, those that had their turn, those that crowd in for theirs
  function headOf(M2, at, i, M, C, sc) { const q = M.p.pet, w = q.u * TAU, u = q.u, press = u < 0.6 ? Math.sin(u / 0.6 * Math.PI) ** 0.6 : 0, had = q.d >> i & 1; M2.hroll = 0;
    if (q.m === 'pat' && q.h === i) { at[1] += -3.4 * press + 2.4 * (1 - press); at[0] -= 1.4 * press; M2.hyaw += 0.34; M2.hpitch = 0.06 + 0.2 * (1 - press); M2.hroll = 0.2 * Math.sin(w - 0.6); M2.ear = 1; M2.open = 0; M2.bl = 1; M2.smile = 2; }
    else if (q.m === 'hop' || had) { const s = Math.sin(w * 2 + i); at[1] += 1 + s * 0.8; M2.hyaw += 0.2; M2.hpitch = 0.14; M2.ear = 0.5; M2.open = 0.2; M2.smile = s > 0 ? 4 : 3; M2.bl = q.m === 'hop' ? 1 : 0; }
    else if (q.m === 'pat') { const dy = i < q.h ? -1 : 1, s = Math.sin(w * 2 + i * 2); at[1] += dy * 4 + s * 1.2; at[0] += 2.6; M2.hyaw += -dy * 0.12 + 0.12; M2.hpitch = dy * 0.3; M2.ear = -0.2; M2.open = s > 0.2 ? 0.2 : 0; M2.smile = 0; M2.bl = 0; }
    else { at[1] += 1.6 + Math.sin(w + i * 2) * 0.8; M2.hyaw += 0.3; M2.hpitch = 0.16; M2.hroll = 0.16 * Math.sin(w + i * 2.1); M2.ear = -0.2; M2.open = q.m === 'joy' ? 0.2 : 0; M2.smile = q.m === 'joy' ? (Math.sin(w * 2 + i) > 0 ? 4 : 3) : 0; M2.bl = 0; }
    const v = dirOf(M2.hyaw, M2.hpitch, sc, M2.hroll), d = v([1, 0, 0]); M.marks[i] = { o: C([at[0] + d[0], d[1], at[1] + d[2]]), v: (x) => M.B.v(v(x)), smile: M2.smile, bl: M2.bl, part: 'headc' + i }; }

  // ---------- its voice, small and soft, on the sound effects' own bus ----------
  let nb = null; const lastS = {};
  function play(n, pit = 1, vol = 1) {
    const X = G.Sfx; if (!X || X.muted || !(X.volume > 0) || X.quiet || !X.ctx || !X.out) return; const now = performance.now(); if (now - (lastS[n] || -1e9) < 90) return; lastS[n] = now;
    const c = X.ctx, T0 = c.currentTime + 0.005, r = 1 + (Math.random() - 0.5) * 0.12;
    const env = (g, v, t, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0003, v * vol), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const tone = (type, fs, d, v, at = 0, o = {}) => { const s = c.createOscillator(), g = c.createGain(), t = T0 + at, a = o.a || 0.012; s.type = type; fs.forEach((f, i) => (i ? s.frequency.exponentialRampToValueAtTime(f * pit * r, t + (a + d) * i / (fs.length - 1)) : s.frequency.setValueAtTime(f * pit * r, t))); let q = s; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.8; q.connect(f); q = f; }
      if (o.am) { const m = c.createGain(), l = c.createOscillator(), k = c.createGain(); m.gain.value = 0.6; k.gain.value = 0.4; l.frequency.value = o.am; l.connect(k); k.connect(m.gain); q.connect(m); q = m; l.start(t); l.stop(t + a + d + 0.05); } if (o.vib) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = 7; k.gain.value = o.vib * pit; l.connect(k); k.connect(s.frequency); l.start(t); l.stop(t + a + d + 0.05); }
      env(g, v, t, a, d); q.connect(g); g.connect(X.out); s.start(t); s.stop(t + a + d + 0.05); };
    const air = (d, v, f0, f1, q = 1, at = 0, type = 'bandpass', a = 0.02) => { if (!nb || nb.sampleRate !== c.sampleRate) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const D = nb.getChannelData(0); for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = T0 + at; s.buffer = nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, v, t, a, d); s.connect(f); f.connect(g); g.connect(X.out); s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05); };
    try { ({
      yip() { tone('triangle', [560, 1150, 760], 0.075, 0.2, 0, { lp: 3200 }); tone('triangle', [640, 1320, 800], 0.09, 0.2, 0.15, { lp: 3200 }); air(0.03, 0.05, 1800, 1200, 1, 0); },
      whine() { tone('sine', [640, 980, 860, 620], 0.42, 0.075, 0, { a: 0.06, vib: 16 }); tone('triangle', [1280, 1960, 1720, 1240], 0.4, 0.014, 0, { a: 0.06 }); },
      pant() { for (let i = 0; i < 4; i++) { air(0.075, 0.26, 1500 * Math.sqrt(pit), 1000 * Math.sqrt(pit), 1.3, i * 0.17); air(0.06, 0.13, 800 * Math.sqrt(pit), 1300 * Math.sqrt(pit), 1.2, i * 0.17 + 0.09); } },
      ruff() { tone('sawtooth', [250, 330, 150], 0.09, 0.2, 0, { lp: 1300 }); air(0.05, 0.1, 900, 500, 1, 0); },
      rumble() { tone('sawtooth', [92, 104, 84], 0.9, 0.3, 0, { lp: 340, a: 0.12, am: 23 }); tone('triangle', [140, 156, 126], 0.8, 0.12, 0, { a: 0.14, am: 23 }); },
      grumble() { tone('sawtooth', [150, 118, 100], 0.5, 0.24, 0, { lp: 620, a: 0.05, am: 31 }); air(0.4, 0.06, 420, 300, 2, 0.02); },
      lick() { air(0.08, 0.16, 700, 2300, 2.2, 0); tone('sine', [420, 900], 0.05, 0.05, 0.05); },
      rub() { air(0.17, 0.075, 1000, 620, 0.8, 0, 'lowpass', 0.06); },
      ow() { air(0.4, 0.12, 5200, 7000, 0.8, 0, 'highpass', 0.01); },
      were() { tone('sawtooth', [165, 196, 150], 0.3, 0.1, 0, { lp: 700, a: 0.05 }); tone('sine', [620, 900, 700], 0.28, 0.05, 0.36, { a: 0.05, vib: 14 }); },
    })[n](); } catch (e) { /* no sound */ } }

  // ---------- small pictures ----------
  const MAPS = {}; if (G.Mem) G.Mem.addGone(() => { for (const k in MAPS) delete MAPS[k]; }); const PAL = { k: '#140c10', r: '#e8405a', R: '#b02444', p: '#ff96a4', w: '#fff0f0', o: '#ff7a1a', O: '#d0420e', y: '#ffd84a', Y: '#fff6b0', c: '#fbeecb', C: '#d8b98a' };
  const map = (id, rows, pal) => { let m = MAPS[id]; if (m) return m; m = document.createElement('canvas'); m.width = rows[0].length; m.height = rows.length; const g = m.getContext('2d'); rows.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.') { g.fillStyle = (pal || PAL)[l[x]]; g.fillRect(x, y, 1, 1); } }); return (MAPS[id] = m); };
  const HEART = [['.kk.kk.', 'kwpkrrk', 'kprrrRk', 'krrrrRk', '.krrRk.', '..kRk..', '...k...'], ['..kk.kk..', '.kwpkprk.', 'kwpprrrRk', 'kpprrrrRk', 'kprrrrrRk', '.krrrrRk.', '..krrRk..', '...kRk...', '....k....']];
  const FLAME = [['...y...', '..yo...', '..oYo..', '.kkykk.', 'kYokook', 'kYoooOk', 'kyooOOk', '.koOOk.', '..kOk..', '...k...'], ['....y....', '...yo....', '...oYy...', '..oyYo...', '.kkoYokk.', 'kYyokoook', 'kYyooooOk', 'kyooooOOk', '.koooOOk.', '..koOOk..', '...kOk...', '....k....']]; // (a heart with a flame on it)
  const PAW = ['...kk.kk...', '..kcCkcCk..', 'kkkcCkcCkkk', 'kcCkkkkkcCk', 'kcCkccCkcCk', '.kkccccCkk.', '..kccccCk..', '..kccCcCk..', '...kk.kk...'];
  // ...and on a small screen: larger, a dark line all round it (user, 31 Dec: "so the paw above his head to pet him is more visible")
  const PAW2 = ['....kkk...kkk....', '...kWcck.kWcck...', '...kWcCk.kWcCk...', '.kkkWcCk.kWcCkkk.', 'kWckkcCk.kcCkkWck', 'kWcCkkkkkkkkkWcCk', 'kccCkkWWcckkkccCk', '.kCkkWWccccCkkCk.', '..kkWWcccccCCkk..', '...kWccccccCCk...', '...kccccccCCCk...', '...kccCkkkCCCk...', '....kkk...kkk....'], PAWPAL = { k: '#160a0e', W: '#fffbee', c: '#f6dfb0', C: '#c99a62' }, tiny = () => (G.S || 1) / (G.dpr || 1) < 1.7;
  const calls = (q) => q.eager && q.P.last < 0, shows = (q) => (calls(q) ? 3.8 : 2); // (seconds it is shown: on the title longer, and again soon, until he has been petted once)
  // the warlord's hand, let down from above: a steel cuff with gold rims, bare weathered fingers. st: 'open' (held over it), 'flat' (stroking), 'curl' (fingers scratching); tint: fingers 'hot' or 'cold'
  const ARM = ['..kkkkkkkkk...', '..kYggggGGk...', '..kkkkkkkkk...', '...kWwssdk....', '...kWwssdk....', '...kWwssdk....', '..kYggggGGk...', '..kkkkkkkkk...', '...kLtttmk....'], ARM2 = ARM.map((l) => '..' + l + '..');
  const HMAP = { flat: [...ARM, '..kLtttttmkk..', '.kLttttttttmk.', 'kLttttttttttmk', 'kLtkLtkLtkLtmk', 'kttkttkttkttmk', 'kmmkttkttkttk.', '.kkkmmkmmkmmk.', '....kk.kk.kk..'], curl: [...ARM, '..kLtttttmkk..', '.kLttttttttmk.', 'kLttttttttttmk', 'kttkLtkLtkLtmk', 'kmmkttkttkttk.', '.kkkmmkmmkmmk.', '....kk.kk.kk..'],
    open: [...ARM2, '...kLtttttttmkk...', '..kLttttttttttmk..', '.kLttttttttttttmk.', 'kLttkkLttkkLttkLtk', 'kLtk.kLttk.kLtkkLtk'.slice(0, 18), 'kttk.kttk..kttkkttk'.slice(0, 18), 'kmk..kttk..kttk.kk', '.k...kmmk..kmmk...', '......kk....kk....'] };
  const HP = { k: '#140c10', Y: '#fff0a0', g: '#e6b23a', G: '#9a6420', W: '#f2f7fd', w: '#c6d2e0', s: '#8f9bac', d: '#566074', L: '#f8cda0', t: '#de9f72', m: '#a9663f' }, TINT = { hot: { L: '#ffb48a', t: '#ea6448', m: '#a83428' }, cold: { L: '#dce8f8', t: '#a4b8dc', m: '#6c7ea8' } };
  const HANDS = {}; function hand(st, tint = '') { const id = st + tint; if (HANDS[id]) return HANDS[id]; const rows = HMAP[st], w = rows[1].length, [c, g] = G.Art.canvas(w, rows.length); rows.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.') { g.fillStyle = (y > 10 && tint && TINT[tint][l[x]]) || HP[l[x]]; g.fillRect(x, y, 1, 1); } }); return (HANDS[id] = { c, ax: st === 'open' ? 10 : 8, ay: rows.length - 3 }); }

  // ---------- the petting itself ----------
  const STROKE = 0.6, TAP = 2.9; // seconds a stroke, strokes a tap
  let cur = null, dogs = [], bits = [], words = [], now = 0, nextInv = 0, sceneAt = 0, warm = [], spoken = null, slack = 32, sized = '', beat = 0;
  const geo = (q) => { const P = q.P, e = P.e || q.last || q.f, z = P.z || 1; return { e, z, x: Math.round(q.x), y: Math.round(q.y) - (P.up || 0) }; };
  // a mark of the picture it shows (head h: top | mouth | mid, or its belly) on the screen
  function spot(q, h = 0, what = 'top') { const { e, z, x, y } = geo(q); let p = null; if (what === 'belly') p = e.belly; else if (e.pets && (e.pets[h] || e.pets[0])) p = (e.pets[h] || e.pets[0])[what]; if (!p) { const f = (e.mount || e.face); if (q.key === 'dm_cerberus' && e.mouths) p = [e.mouths[h][0] - e.ax - 9, e.mouths[h][1] - e.ay - 9]; else p = f ? [f.x - e.ax + (what === 'mouth' ? f.r : -1), f.y - e.ay - (what === 'top' ? f.r * 0.8 : 0)] : [q.w * 0.2, -q.h * 0.8]; } return [x + q.sx * z * p[0], y + z * p[1]]; }
  const bit = (k, x, y, o) => { if (bits.length < 90) bits.push(Object.assign({ k, x, y, vx: 0, vy: 0, g: 0, t0: now, life: 1, s: 0 }, o)); };
  const heart = (q, big) => { const P = q.P; if (!big && now - (P.ht || 0) < 0.26 || now - (P.ht || 0) < 0.1 && bits.length > 14) return; P.ht = now; const [x, y] = spot(q, q.P.h, q.P.act && q.P.act.m === 'roll' ? 'belly' : 'top'); bit(q.dog.way === 'hot' ? 'flame' : 'heart', x + (Math.random() < 0.5 ? -1 : 1) * rnd(7, 13), y - rnd(1, 7), { vx: rnd(-5, 5), vy: -rnd(17, 25), life: rnd(1.1, 1.5), s: big || (q.dog.way === 'hot' && Math.random() < 0.6) ? 1 : 0, w: rnd(0, 6) }); };
  const say = (q, l, own) => { if (!l || !l.length || words.length || q.hush) return; let s = pick(l); for (let i = 0; i < 6 && spoken.has(s); i++) s = pick(l); if (spoken.has(s) && Math.random() < 0.6) return; spoken.add(s); words.push({ s, q, own, t0: now, d: 1.5 + s.length * 0.035 }); };

  function sync(men, t) { // (the page places everybody anew when the screen changes its size: whoever is being petted goes on being petted)
    if (men === cur) return; const old = dogs, size = G.W + 'x' + G.H, fresh = !old.length || t - now > 0.6 || t < now || size === sized; sized = size; cur = men; dogs = (men || []).filter((q) => isDog(q.key)); if (fresh) { bits = []; words = []; spoken = new Set(); sceneAt = t; nextInv = t + rnd(1.6, 2.6); }
    const had = {}; dogs.forEach((q) => { const id = q.key + (had[q.key] = (had[q.key] || 0) + 1); q.dog = DOGS[q.key]; q.pid = id; const o = !fresh && old.find((p) => p.pid === id); q.P = o ? o.P : { joy: 0, hand: 0, hv: 0, a: 0, ph: 0, until: 0, h: 1, d: 0, hs: 0, heat: 0, last: -99, seed: Math.random() * 9 }; });
    slack = 36 * (G.dpr || 1) / (G.S || 1); warm = []; const seen = {}; for (const q of dogs) { const id = q.key + q.T; if (seen[id] || q.dog.way === 'were') continue; seen[id] = 1; const three = q.dog.way === 'three'; for (let i = 0; i < 8; i++) warm.push([q, { m: 'pat', u: i / 8, a: 1 }]); if (!three) warm.push([q, { m: 'pat', u: 0, a: 0.5 }]); for (let i = 0; i < 6; i++) warm.push([q, { m: 'joy', u: i / 6, a: 1 }]); for (let i = 0; i < 4; i++) warm.push([q, { m: 'look', u: i / 4, a: 1 }]); if (three) for (const w of warm) if (w[0] === q) Object.assign(w[1], w[1].m === 'pat' ? { h: 1, d: 0 } : { h: -1, d: 0 }); } }

  const petted = (q) => q.P.down || now < q.P.until;
  function press(q, x, y) { const P = q.P, I = G.input, s = G.Run.s, on = petted(q) || P.act; P.down = true; P.mx = x; P.my = y; P.px = x; P.rub = 0; P.look = 0;
    if (!on) { if (s && s.stats) s.stats.pets = (s.stats.pets || 0) + 1; P.n = 0; P.said = false; if (now - P.last > 9) { P.gr = q.dog.way === 'grumble' ? now + 1.05 : 0; P.joy = 0; } if (P.hand < 0.3) P.hand = P.hv * 0.6; if (P.hand <= 0.6) { P.ph = 0; P.a = 0; } P.hot = 0; play('rub', 1, 0.8); if (P.gr) play('grumble', q.dog.pit * 1.3); }
    P.until = Math.max(P.until, now + 0.2 + STROKE * (q.dog.way === 'three' ? 6.4 : TAP));
    if (q.dog.way === 'three' && !on) { P.d = 0; P.hs = 0; let b = 1e9; for (let i = 0; i < 3; i++) { const m = spot(q, i, 'mid'), d = Math.hypot(m[0] - x, m[1] - y); if (d < b) { b = d; P.h = i; } } }
    I.drag = { keep: true, move: (a, b) => { const l = Math.hypot(a - P.mx, b - P.my); P.mx = a; P.my = b; if (near(q, a, b)) { P.rub += l; P.until = Math.max(P.until, now + 0.75); P.joy += l * 0.012; if (P.rub > 34) { P.rub = 0; if (P.hand > 0.8 && !P.hot) heart(q, P.joy > 3); } } }, drop: () => { P.down = false; }, cancel: () => { P.down = false; } }; }
  const box = (q) => { const k = q.eager ? 1.35 : 1 /* (the title's, by himself: room for a thumb) */, w = Math.max(slack * k, q.w * 0.86), h = Math.max(slack * k, q.h * (q.P.z || 1) + 4); return [q.x - w / 2, q.y - h + (q.eager ? 6 : 3), w, h]; };
  const near = (q, x, y, m = 14) => { const [a, b, w, h] = box(q); return x > a - m && x < a + w + m && y > b - m && y < b + h + m; };

  // a stroke has gone over its head
  function stroked(q) { const P = q.P, D = q.dog, w = D.way, roll = P.act && P.act.m === 'roll'; P.n++; play('rub', 1, 0.9); heart(q, P.joy > 3 || P.n % 3 === 0); if (P.joy > 2.5) heart(q);
    if (w === 'snow') { const [x, y] = spot(q, 0, roll ? 'belly' : 'top'); for (let i = 0; i < 14; i++) { const l = i % 2 ? 1 : -1; bit('snow', x + l * rnd(2, 8), y + rnd(-1, 4), { vx: l * rnd(8, 34), vy: -rnd(6, 34), g: 75, life: rnd(0.55, 1), s: i % 3 }); } }
    if (w === 'hot') { const [x, y] = spot(q, 0, 'top'); for (let i = 0; i < 4; i++) bit('spark', x + rnd(-4, 4), y, { vx: rnd(-12, 12), vy: -rnd(14, 34), g: -8, life: rnd(0.4, 0.8) }); }
    if (P.n === 1 || P.n % 4 === 0) { if (w === 'were') play('were', 1); else if (w === 'three') play(P.n === 1 ? 'rumble' : 'whine', P.n === 1 ? 0.8 : 0.7); else if (P.gr) { /* it has growled already */ } else if (D.pit >= 1) play(P.n === 1 ? 'yip' : 'whine', D.pit); else play(w === 'grumble' ? 'rumble' : P.n === 1 ? 'ruff' : 'rumble', D.pit < 0.7 ? 0.85 : 1.1); }
    if (P.n === 2 && !P.said) { P.said = true; if (w === 'were') say(q, D.own, 1); else if (w === 'three') { /* at the end */ } else if (Math.random() < (spoken.size ? 0.4 : 0.85)) { if (D.rider && Math.random() < 0.6) say(q, D.rider, 1); else say(q, D.you); } }
    if (w === 'three' && !P.act && ++P.hs >= 2) { P.d |= 1 << P.h; P.hs = 0; const next = [1, 0, 2].filter((i) => !(P.d >> i & 1)); if (next.length) { P.h = next[0]; P.hop = now; play('whine', 0.75 + 0.1 * next[0]); } else { P.act = { m: 'hop', t0: now, d: 1.1 }; P.until = P.down ? now + 1.3 : 0; P.d = 7; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { P.h = i; P.ht = 0; heart(q, j); } P.h = 1; play('ruff', 0.8); say(q, D.you); } } }

  function tick(q, dt) { const P = q.P, D = q.dog, w = D.way, on = petted(q) && !(P.hot > now);
    if (P.act) { const A = P.act, u = now - A.t0; P.a = 1; if (A.m === 'roll' || A.m === 'hop') { if (P.down && A.m === 'roll' && A.d < 4.6) A.d = Math.max(A.d, Math.min(4.6, u + 0.7)); if (A.m === 'roll' && u > 0.35 && u < A.d - 0.45) { P.ph += dt / 0.42; if (P.ph >= 1) { P.ph -= 1; heart(q, 1); play('rub'); if ((A.n = (A.n || 0) + 1) === 2) play('pant', D.pit); if (w === 'snow') for (let i = 0; i < 6; i++) bit('snow', q.x + rnd(-16, 16), q.y - rnd(0, 5), { vx: rnd(-22, 22), vy: -rnd(10, 26), g: 70, life: 0.7, s: i % 2 }); } } }
      if (A.m === 'lick') { P.lk = (P.lk || 0) + dt / 0.3; if (P.lk >= 1) { P.lk = 0; play('lick', 1); const [x, y] = handAt(q); for (let i = 0; i < 3; i++) bit('drop', x + rnd(-4, 4), y + rnd(-3, 2), { vx: rnd(-14, 14), vy: -rnd(4, 16), g: 90, life: 0.5 }); } }
      if (u >= A.d) { P.act = null; if (A.m === 'roll' || A.m === 'hop') { P.joy = 0; P.ph = 0; if (w === 'three') { P.d = 0; } } P.joyT = now + 1.3; } else if (A.m !== 'hop') { P.hand = Math.min(1, P.hand + dt / 0.2); return; } }
    if (on && !P.act) { P.was = true; P.last = now; P.hand = Math.min(1, P.hand + dt / 0.2); if (P.hand >= 0.75) { P.a = Math.min(1, P.a + dt / 0.16); const p0 = P.ph; P.ph += dt / STROKE; if (p0 < 0.3 && P.ph >= 0.3) stroked(q); if (P.ph >= 1) P.ph -= 1; P.joy += dt * 0.55; if (P.gr && now > P.gr) { P.gr = 0; play('rumble', 1); } }
      if (w === 'hot') { P.heat += dt; if (P.heat > 4.2) { burn(q); return; } } // (nobody keeps a hand on that for long)
      if (P.joy > 4.2 && w !== 'three' && w !== 'were' && !P.gr) { P.act = D.roll ? { m: 'roll', t0: now, d: 2.5 } : { m: 'hop', t0: now, d: 1.1 }; P.ph = 0; play(D.pit >= 0.9 ? 'yip' : 'ruff', D.pit < 0.7 ? 0.9 : 1); } }
    else { if (P.was && !P.act) { P.was = false; P.a = 1; if (w === 'hot') burn(q); else if (w === 'lick' && !P.act) { P.act = { m: 'lick', t0: now, d: 1 }; P.lk = 0.6; } else { P.joyT = now + 1.5; if (w !== 'were' && w !== 'three') play('pant', D.pit); } } if (!(P.hot > now)) P.hand = Math.max(0, P.hand - dt / 0.28); if (w === 'hot' && P.hand <= 0) P.heat = Math.max(0, P.heat - dt * 3); }
  }
  // the hellhound: the hand flies back, smoking
  function burn(q) { const P = q.P; P.hot = now + 1.05; P.heat = 0; P.joyT = now + 1.6; P.was = false; play('ow', 1); play('pant', q.dog.pit); if (Math.random() < 0.5) say(q, q.dog.you); }

  // what it does just now, as a pose for its painter (null: nothing: it stands as always)
  function poseNow(q) { const P = q.P, w = q.dog.way, three = w === 'three', t = now + P.seed, H = (o) => (three ? Object.assign(o, { h: o.m === 'pat' ? P.h : -1, d: P.d }) : o), loop = (n, s) => (Math.floor(t / s * n) % n) / n;
    if (P.act) { const A = P.act, u = now - A.t0; if (A.m === 'roll') { const e = Math.min(u, A.d - u); return { m: 'roll', u: e < 0.36 ? 0 : loop(6, 0.55), a: e < 0.09 ? 0.25 : e < 0.18 ? 0.5 : e < 0.28 ? 0.75 : 1 }; } if (A.m === 'hop') return H({ m: 'hop', u: Math.floor((u / 0.36 % 1) * 3) / 3, a: 1 }); return { m: 'lick', u: Math.floor((P.lk || 0) * 4) % 4 / 4, a: 1 }; }
    if (P.hand > 0.7 && (petted(q) || P.was) && !(P.hot > now)) { if (P.gr) return { m: 'gr', u: loop(6, 0.5), a: 1 }; if (P.a <= 0.5 && !three) return { m: 'pat', u: 0, a: 0.5 }; return H({ m: 'pat', u: Math.floor(P.ph * 8) % 8 / 8, a: 1 }); }
    if (P.joyT > now) return H({ m: 'joy', u: loop(6, 0.66), a: 1 }); if (P.look > now) return H({ m: 'look', u: loop(4, 1.5), a: 1 }); return null; }
  const frameOf = (q, pet, t) => { const L = G.Eight.lives(q.key); return G.Eight.frame(q.key, q.T, q.way, { idle: 1, ii: 0, in: L && L.idle, unarmed: false, pet, pk: q.key, var: 'pet' + pet.m + pet.u.toFixed(2) + pet.a + (pet.h == null ? '' : 'h' + pet.h + 'd' + pet.d) }, t); };

  // for a painter that sets it down itself (the title, in the light of its fire: js/titleart.js): { e: the picture, up: how far off the ground }, null: it stands as always
  function look(q, t) { const P = q.P; if (!P || !P.on) return null; const pet = poseNow(q); if (!pet) { P.e = null; P.up = 0; return null; } P.z = 1; const e = frameOf(q, pet, t || 1) || P.e; if (!e) return null; P.e = e; P.up = 0; if (pet.m === 'hop') { const u = (now - P.act.t0) / 0.36 % 1; P.up = Math.round(Math.sin(u * Math.PI) * Math.min(11, q.h * 0.26)); } return { e, up: P.up }; }
  function stand(c, q, t, k) { const P = q.P; if (!P || !P.on) return false; if (q.in && t - q.in < 0.36) return false; const z = P.z = Math.min(1, 96 * k / Math.max(1, q.h)), were = q.dog.way === 'were'; let e = null, pet = poseNow(q), up = 0, dx = 0, sy = 1;
    if (!pet) { P.e = null; P.up = 0; return false; }
    if (were) { const L = G.Eight.lives(q.key), pat = pet.m === 'pat'; e = G.Eight.frame(q.key, q.T, q.way, { idle: 1, ii: pat ? 1 : 3, in: L && L.idle, unarmed: false }, t || 1) || q.last; if (pat) { sy = P.ph < 0.6 ? 0.95 : 1; dx = Math.round(Math.sin(now * 46) * 0.45); } }
    else e = frameOf(q, pet, t || 1);
    if (!e) e = P.e || q.last || q.f; if (pet.m === 'hop') { const u = (now - P.act.t0) / 0.36 % 1; up = Math.round(Math.sin(u * Math.PI) * Math.min(11, q.h * 0.26)); } P.e = e; P.up = up;
    const x = Math.round(q.x) + dx, y = Math.round(q.y), sw = Math.max(5, Math.min(30, q.w * 0.3 * z)) * (up ? 0.8 : 1) * (pet.m === 'roll' && pet.a > 0.6 ? 1.35 : 1);
    c.globalAlpha = 0.34; c.fillStyle = '#0a0610'; c.beginPath(); c.ellipse(x, y, sw, sw * 0.3, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    c.save(); c.translate(x, y - up); c.scale(q.sx * z, z * sy); const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = z < 1; if (were) tail(c, e, pet.m === 'pat' || pet.m === 'joy'); c.drawImage(e.c, -e.ax, -e.ay); if (were && e.face && pet.m !== 'look') { const fx = Math.round(e.face.x - e.ax), fy = Math.round(e.face.y - e.ay); c.fillStyle = '#e8786c'; c.fillRect(fx + 2, fy + 1, 1, 1); c.fillRect(fx - 1, fy + 1, 2, 1); } c.imageSmoothingEnabled = sm; c.restore(); return true; }
  // what the werewolf would rather nobody saw: a tail, wagging
  const TAILS = []; function tail(c, e, on) { if (!on) return; const i = Math.floor(now * 9) % 4; let f = TAILS[i]; if (!f) { const S = G.Hy.stage3(G.Eight.views.e, 1, { l: 16, r: 6, up: 22, dn: 6 }), b = [-0.9, 0, 0.9, 0][i]; S.part('t'); S.tube([[0, 0, 1.2, 0], [-2.6, -0.6, 1.7, 0], [-5 - Math.abs(b) * -0.6, -2.6 - b * 1.4, 2, 0], [-6.4 + b * 0.8, -5.6 - b * 1.6, 0.8, 0]], '#6b5644', { tex: 'fur', mk: 1 }); f = TAILS[i] = S.done(); } c.drawImage(f.c, -f.ax - 2, -Math.round(e.ay * 0.42) - f.ay); }

  function hits(c, t, men) { sync(men, t); const dt = clamp(t - now, 0, 0.05); now = t; if (!dogs.length) return; const I = G.input, mouse = I.ptype === 'mouse' && !I.down, over = mouse && I.topHit && I.topHit.pet ? nearest(I.x, I.y) : null;
    for (const q of dogs) { const P = q.P; P.hv = clamp(P.hv + (q === over ? dt : -dt) / 0.14, 0, 1); if (q === over && !petted(q) && !P.act) { P.look = Math.max(P.look || 0, t + 0.12); P.px = I.x; } if (P.down && !(I.down && I.drag)) P.down = false; if (P.down) P.until = Math.max(P.until, t + 0.12); tick(q, dt); P.on = !!(P.act || P.hand > 0 || P.hv > 0 || (P.joyT || 0) > t || (P.look || 0) > t);
      const [x, y, w, h] = box(q); G.hit(x, y, w, h, { pet: q, down: (mx, my) => press(nearest(mx, my) || q, mx, my) }); }
    // now and then one of them looks up at you
    if (t > nextInv) { nextInv = t + rnd(5, 9); const l = dogs.filter((q) => !q.P.on); if (l.length && !dogs.some((q) => petted(q))) { const q = pick(l); q.P.look = t + shows(q); q.P.inv = t; if (calls(q)) nextInv = t + shows(q) + rnd(1.4, 2.6); } }
    if (warm.length && t - sceneAt > 1.2 && ++beat % 3 === 0) { // (their petted pictures are painted ahead, one every third frame)
      const [q, p] = warm[0]; if (frameOf(q, p, t || 1) !== undefined) warm.shift(); } }
  const nearest = (x, y) => { let b = null, d = 1e9; for (const q of dogs) if (near(q, x, y, 2)) { const [a, r, w, h] = box(q), e = Math.hypot(x - a - w / 2, y - r - h / 2); if (e < d) { d = e; b = q; } } return b; };

  // where the hand is: over its head, going from the brow to the nape and back through the air
  function handAt(q) { const P = q.P, s = q.sx, e = (v) => S1(v), A = P.act, big = q.dog.way === 'three' ? 1.25 : 1; let [x, y] = spot(q, P.h, 'top'), st = 'flat', tint = '';
    if (A && A.m === 'roll') { const u = now - A.t0; if (P.e && P.e.belly) { [x, y] = spot(q, 0, 'belly'); x += Math.sin(P.ph * TAU) * 5; y += Math.cos(P.ph * TAU) - 1; st = 'curl'; } else y -= 8; return [x, y, st, tint]; }
    if (A && A.m === 'lick') { [x, y] = spot(q, 0, 'mouth'); return [x + s * 12, y - 1 + (P.lk < 0.5 ? 0 : -1), 'open', tint]; }
    if (A && A.m === 'hop') return [x, y - 12, 'open', tint];
    if (P.hot > now) { const u = 1.05 - (P.hot - now), k = e(u / 0.12); x += s * (9 * k); y -= 11 * k; if (u > 0.12) { x += Math.sin(now * 42) * 1.8 * (1 - u); y += Math.cos(now * 38) * 1.2 * (1 - u); } return [x, y, 'open', 'hot']; }
    if (P.hand > 0 && (petted(q) || P.was)) { const u = P.ph, sl = u < 0.6 ? lerp(2, -6, e(u / 0.6)) : lerp(-6, 2, e((u - 0.6) / 0.4)), lift = u < 0.6 ? 0 : Math.sin((u - 0.6) / 0.4 * Math.PI) * 4.5; x += s * sl * big; y -= lift - 1.6; st = u < 0.6 ? (P.n % 3 === 2 ? 'curl' : 'flat') : 'open'; if (P.down && P.mx != null) x += clamp((P.mx - x) * 0.4, -5, 5); if (q.dog.way === 'hot' && P.heat > 1.1) tint = 'hot'; if (q.dog.way === 'snow' && P.n > 1) tint = 'cold'; if (P.hop && now - P.hop < 0.25) y -= Math.sin((now - P.hop) / 0.25 * Math.PI) * 6; }
    else { y -= 7 + Math.sin(now * 4) * 1.2; st = 'open'; if (q.dog.way === 'snow' && P.n > 1 && now - P.last < 2) tint = 'cold'; }
    return [x, y, st, tint]; }

  function draw(c, t, men, top) { if (!dogs.length || men !== cur) return; const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; const put = (im, x, y, a = 1) => { c.globalAlpha = a; c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); };
    for (const q of dogs) { const P = q.P, v = Math.max(P.hand, P.hv);
      if (P.look > t && !P.hv && P.inv && t - P.inv < shows(q) && v <= 0) { const [x, y] = spot(q, q.dog.way === 'three' ? 0 : 0), u = t - P.inv, a = Math.min(1, u / 0.25, (shows(q) - u) / 0.3); const big = tiny(), under = q.roof && y - (big ? 21 : 18) < q.roof, k = Math.sin(u * (big ? 3.4 : 5)); /* (under: no room over his head, the title's buttons are there: over his back, right under them) */ put(big ? map('paw2', PAW2, PAWPAL) : map('paw', PAW), under ? x - q.sx * 18 : x, under ? q.roof + (big ? 8 : 6) + k : y - (big ? 12 : 11) - k * 1.5, big ? a : a * (0.82 + 0.18 * Math.sin(u * 14))); }
      if (v > 0) { let [x, y, st, tint] = handAt(q); if (P.hand <= P.hv && !petted(q) && !P.act && !(P.hot > now)) { st = 'open'; x += clamp((P.px - x) * 0.35, -6, 6); } if (P.shx != null && t - P.sht < 0.1) { P.shx += (x - P.shx) * 0.55; P.shy += (y - P.shy) * 0.7; } else { P.shx = x; P.shy = y; } P.sht = t; const f = hand(st, tint), o = (1 - S1(v)) * -26; c.globalAlpha = Math.min(1, v * 1.6); c.save(); c.translate(Math.round(P.shx), Math.round(P.shy + o)); c.scale(q.sx, 1); c.drawImage(f.c, -f.ax, -f.ay); c.restore(); c.globalAlpha = 1;
        if (P.hot > now && Math.random() < 0.3) bit('smoke', P.shx + rnd(-3, 5), P.shy - 6, { vx: rnd(-4, 4), vy: -rnd(14, 24), life: rnd(0.6, 1), s: Math.random() < 0.4 ? 1 : 0 }); } else P.shx = null; }
    bits = bits.filter((b) => t - b.t0 < b.life && t >= b.t0); const dt = Math.min(0.05, G.PETDT == null ? (draw.at ? t - draw.at : 0) : G.PETDT); draw.at = t;
    for (const b of bits) { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const u = (t - b.t0) / b.life, a = u > 0.7 ? (1 - u) / 0.3 : 1, X = Math.round(b.x), Y = Math.round(b.y);
      if (b.k === 'heart' || b.k === 'flame') { const fl = b.k === 'flame', L = fl ? FLAME : HEART, n = u < 0.08 ? 0 : b.s; put(map(b.k + n, L[n]), b.x + Math.sin(t * 5 + b.w) * 2, b.y - (fl && Math.floor(t * 12 + b.w) % 2 ? 1 : 0), a); continue; }
      c.globalAlpha = a; if (b.k === 'snow') { const n = 1 + b.s; c.fillStyle = '#5f82ac'; c.fillRect(X - 1, Y, n + 2, n); c.fillRect(X, Y - 1, n, n + 2); c.fillStyle = '#b8d6ee'; c.fillRect(X, Y, n, n); c.fillStyle = '#ffffff'; c.fillRect(X, Y, Math.max(1, n - 1), Math.max(1, n - 1)); } else if (b.k === 'smoke') { const r = 1 + b.s + Math.round(u * 2); c.globalAlpha = a * 0.8; c.fillStyle = u < 0.35 ? '#6a6470' : '#9a94a0'; c.fillRect(X - r + 1, Y - r, r * 2 - 1, r * 2 + 1); c.fillRect(X - r, Y - r + 1, r * 2 + 1, r * 2 - 1); } else if (b.k === 'spark') { c.fillStyle = u < 0.4 ? '#ffe070' : '#ff7a1a'; c.fillRect(X, Y, 1, 1); } else { c.fillStyle = '#bfe6ff'; c.fillRect(X, Y, 1, 1 + (b.vy > 10 ? 1 : 0)); } }
    c.globalAlpha = 1; words = words.filter((w) => t - w.t0 < w.d && dogs.includes(w.q)); for (const w of words) word(c, w, t, top); c.imageSmoothingEnabled = sm; c.globalAlpha = 1; }

  // your words float under its feet or over the hand, its own stand in a bubble over the head that says them
  function word(c, w, t, top) { const q = w.q, u = t - w.t0, a = Math.min(1, u / 0.12, (w.d - u) / 0.3), W = G.W, H = G.H, z = G.bodyPx('body', 12); c.font = `700 ${z}px ${G.FONT}`; const tw = c.measureText(w.s).width, e = q.P.e || q.last || q.f, [hx, hy] = w.own && e.mount ? [q.x + q.sx * (e.face.x - e.ax), q.y + e.face.y - e.ay - 4] : spot(q, 0, 'top'), left = q.x < W / 2; let lo = 5, hi = W - 5;
    if (w.own) { const bw = Math.ceil(tw) + 12, bh = Math.round(z * 1.2) + 6, side = q.dog.way === 'were' || hy - bh - 12 < top; let by = side ? hy - bh / 2 : hy - bh - 14, bx = side ? (left ? q.x - q.w / 2 - bw - 8 : q.x + q.w / 2 + 8) : hx - bw / 2; if (side && (bx < lo || bx + bw > hi)) { bx = left ? q.x + q.w / 2 + 22 : q.x - q.w / 2 - bw - 22; } if (side) by -= 2; bx = Math.round(clamp(bx, lo, hi - bw)); by = Math.round(Math.max(4, by)); const R = (x, y, ww, hh, k) => { c.fillStyle = k; c.fillRect(x, y, ww, hh); }, O = '#2a1a10', F = '#f6ecd2'; c.globalAlpha = a;
      R(bx + 1, by - 1, bw - 2, bh + 2, O); R(bx - 1, by + 1, bw + 2, bh - 2, O); R(bx, by, bw, bh, O); R(bx + 1, by, bw - 2, bh, F); R(bx, by + 1, bw, bh - 2, F); R(bx + 1, by + bh - 2, bw - 2, 1, '#e0d0a8');
      if (side) { const r = bx > q.x, X = r ? bx - 1 : bx + bw, Y = by + (bh >> 1) - 2; for (let i = 0; i < 3; i++) { R(r ? X - i - 1 : X + i + 1, Y + i, 1, 5 - i * 2 + 0, F); } R(r ? X : X, Y, 1, 5, F); } else { const X = Math.round(clamp(hx, bx + 6, bx + bw - 6)); for (let i = 0; i < 4; i++) { R(X - 4 + i, by + bh + i + (i ? 0 : 0), 9 - i * 2, 1, O); } R(X - 3, by + bh - 1, 7, 1, F); for (let i = 0; i < 3; i++) R(X - 3 + i, by + bh + i, 7 - i * 2, 1, F); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3a2414'; c.fillText(w.s, bx + bw / 2, by + bh / 2 + 0.5); c.globalAlpha = 1; return; }
    let y = hy - 34; const under = y - z < top + 2; if (under) y = q.y + z * 0.9; const k = Math.max(0.9, Math.min(1.35, W / 720, H / 360)); if (y > H - 64 * k) { if (left) hi = Math.min(hi, W / 2 - 100 * k); else lo = Math.max(lo, W / 2 + 100 * k); } y = Math.min(y, H - z * 0.6); c.globalAlpha = a; G.txt(c, w.s, Math.round(clamp(q.x, lo + tw / 2, hi - tw / 2)), Math.round(y - (under ? 0 : Math.min(1, u / 0.5) * 4)), '#fff2c0', z, 'center'); c.globalAlpha = 1; }

  G.Pet = { DOGS, isDog, first, packs, pose, headOf, stand, look, hits, draw, hand, dbg: () => ({ play, dogs, bits, words, press, spot, warm, now }) };
})();
