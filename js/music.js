// ===== WARCAMP — procedural soundtrack (WebAudio, no audio files) =====
// G.Music.unlock()            create/resume the AudioContext (js/sound.js does it whenever the player touches something)
// G.Music.setTrack(name|null) crossfade to: town1 town2 town3 battle1 battle2 battle3 boss final
// G.Music.muted / toggle()    persisted in localStorage 'warcamp_music_mute'
// G.Music.volume              master level, 0..0.35 (0.0875 when the game is first opened: 25% in the settings)
// G.Music.duck(on)            halve the music while something important plays
// G.Music._renderOffline(name, seconds) -> Promise<AudioBuffer>   (testing)
G.Music = (() => {
  const LS = 'warcamp_music_mute', LOOK = 0.3, FADE = 1.5;
  let muted = false; try { muted = localStorage.getItem(LS) === '1'; } catch (e) {}
  let vol = 0.0875, duckF = 1, E = null, cur = null, want = null, timer = null;
  try { const v = parseFloat(localStorage.getItem('warcamp_music_vol')); if (v >= 0 && v <= 0.35) vol = v; } catch (e) {}
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  // ---------- engine (works on a live AudioContext or an OfflineAudioContext) ----------
  function makeEngine(ctx, live) {
    const master = ctx.createGain(); master.gain.value = live ? (muted ? 0 : vol * duckF) : vol;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.008; comp.release.value = 0.25;
    master.connect(comp); comp.connect(ctx.destination);
    // cheap "reverb": two filtered feedback delays
    const send = ctx.createGain(), wet = ctx.createGain(); wet.gain.value = 0.45; wet.connect(master);
    for (const [dt, fbv] of [[0.173, 0.42], [0.297, 0.33]]) {
      const d = ctx.createDelay(1), lp = ctx.createBiquadFilter(), fb = ctx.createGain();
      d.delayTime.value = dt; lp.type = 'lowpass'; lp.frequency.value = 2400; fb.gain.value = fbv;
      send.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet);
    }
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return { ctx, master, send, noise: nb, live, insts: [] };
  }

  // ---------- instruments ----------
  const gain = (c, v) => { const g = c.createGain(); g.gain.value = v; return g; };
  const osc = (c, type, f) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const filt = (c, type, f, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const env = (g, t, a, peak, sus, end, rel) => { const p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(peak * sus, t + a, 0.15); p.setTargetAtTime(0, Math.max(t + a, end), rel / 4); };
  const run = (nodes, t, end) => nodes.forEach((o) => { o.start(t); o.stop(end); });
  function noiseSrc(E) { const s = E.ctx.createBufferSource(); s.buffer = E.noise; s.loop = true; return s; }

  const INST = {
    pluck(E, t, f, dur, v, out) { // lute / harp
      const c = E.ctx, o1 = osc(c, 'triangle', f), o2 = osc(c, 'sawtooth', f * 1.003), g2 = gain(c, 0.3), lp = filt(c, 'lowpass', 1, 0.9), g = gain(c, 0);
      const dec = Math.min(1.4, 0.35 + dur);
      lp.frequency.setValueAtTime(Math.min(9000, f * 10), t); lp.frequency.exponentialRampToValueAtTime(Math.max(220, f * 1.6), t + 0.35);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + dec);
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(out); run([o1, o2], t, t + dec + 0.05);
    },
    flute(E, t, f, dur, v, out) { // recorder
      const c = E.ctx, o = osc(c, 'sine', f), o2 = osc(c, 'triangle', f * 2), g2 = gain(c, 0.07), lfo = osc(c, 'sine', 5.2), lg = gain(c, 0), g = gain(c, 0);
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.35, dur));
      lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      const n = noiseSrc(E), bp = filt(c, 'bandpass', f * 2, 2), ng = gain(c, 0);
      ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(v * 0.25, t + 0.02); ng.gain.exponentialRampToValueAtTime(0.0005, t + 0.12);
      n.connect(bp); bp.connect(ng); ng.connect(out);
      env(g, t, 0.05, v, 0.85, t + dur, 0.12);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); run([o, o2, lfo], t, t + dur + 0.2); n.start(t, Math.random() * 0.5); n.stop(t + 0.15);
    },
    brass(E, t, f, dur, v, out) { // horn
      const c = E.ctx, o1 = osc(c, 'sawtooth', f), o2 = osc(c, 'sawtooth', f * 1.004), lp = filt(c, 'lowpass', f, 1.2), g = gain(c, 0);
      lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(f * 5, t + 0.07); lp.frequency.setTargetAtTime(f * 2.8, t + 0.07, 0.2);
      env(g, t, 0.035, v, 0.7, t + dur, 0.14);
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); run([o1, o2], t, t + dur + 0.25);
    },
    pad(E, t, f, dur, v, out) { // choir "aah"
      const c = E.ctx, g = gain(c, 0), b1 = filt(c, 'bandpass', 720, 3), b2 = filt(c, 'bandpass', 1180, 4), os = [];
      for (const d of [-8, 8]) { const o = osc(c, 'sawtooth', f * Math.pow(2, d / 1200)); o.connect(b1); o.connect(b2); os.push(o); }
      const g1 = gain(c, 1.25); b1.connect(g1); b2.connect(g1); g1.connect(g);
      env(g, t, Math.min(0.5, dur * 0.4), v, 0.9, t + dur, 0.7); g.connect(out); run(os, t, t + dur + 0.8);
    },
    organ(E, t, f, dur, v, out) {
      const c = E.ctx, g = gain(c, 0), os = [];
      [[1, 1], [2, 0.55], [4, 0.3]].forEach(([h, a]) => { const o = osc(c, 'sine', f * h), og = gain(c, a); o.connect(og); og.connect(g); os.push(o); });
      env(g, t, 0.03, v * 0.5, 0.95, t + dur, 0.15); g.connect(out); run(os, t, t + dur + 0.2);
    },
    bass(E, t, f, dur, v, out) {
      const c = E.ctx, o1 = osc(c, 'triangle', f), o2 = osc(c, 'square', f), g2 = gain(c, 0.22), lp = filt(c, 'lowpass', 650, 1), g = gain(c, 0);
      env(g, t, 0.008, v, 0.55, t + dur * 0.9, 0.08);
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(out); run([o1, o2], t, t + dur + 0.1);
    },
    bell(E, t, f, dur, v, out) {
      const c = E.ctx, os = [], k = Math.max(0.6, Math.min(2, 400 / f));
      [[1, 1, 2.6], [2.756, 0.45, 1.6], [5.404, 0.22, 0.8], [0.5, 0.3, 3]].forEach(([h, a, d]) => {
        const o = osc(c, 'sine', f * h), g = gain(c, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + d * k);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + d * k + 0.05);
      });
    },
    drone(E, t, f, dur, v, out, cut = 420) {
      const c = E.ctx, o1 = osc(c, 'sawtooth', f), o2 = osc(c, 'sawtooth', f * 1.006), lp = filt(c, 'lowpass', cut, 0.8), g = gain(c, 0);
      env(g, t, 0.4, v, 1, t + dur, 0.6); o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); run([o1, o2], t, t + dur + 0.7);
    },
  };
  const DRUM = {
    kick(E, t, v, out) { const c = E.ctx, o = osc(c, 'sine', 150), g = gain(c, 0); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(g); g.connect(out); run([o], t, t + 0.4); },
    taiko(E, t, v, out) { const c = E.ctx, o = osc(c, 'sine', 110), g = gain(c, 0); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.3);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.75); o.connect(g); g.connect(out); run([o], t, t + 0.8);
      const n = noiseSrc(E), lp = filt(c, 'lowpass', 500), ng = gain(c, 0); ng.gain.setValueAtTime(v * 0.6, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.18); n.connect(lp); lp.connect(ng); ng.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + 0.2); },
    frame(E, t, v, out) { const c = E.ctx, o = osc(c, 'sine', 200), g = gain(c, 0); o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.1);
      g.gain.setValueAtTime(v * 0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(out); run([o], t, t + 0.32);
      const n = noiseSrc(E), bp = filt(c, 'bandpass', 420, 1.2), ng = gain(c, 0); ng.gain.setValueAtTime(v * 0.35, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.08); n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + 0.1); },
    snare(E, t, v, out) { const c = E.ctx, n = noiseSrc(E), hp = filt(c, 'highpass', 1300), ng = gain(c, 0); ng.gain.setValueAtTime(v * 0.55, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      n.connect(hp); hp.connect(ng); ng.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + 0.2);
      const o = osc(c, 'triangle', 190), g = gain(c, 0); g.gain.setValueAtTime(v * 0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); o.connect(g); g.connect(out); run([o], t, t + 0.08); },
    tamb(E, t, v, out) { const c = E.ctx, n = noiseSrc(E), hp = filt(c, 'highpass', 6500), bp = filt(c, 'bandpass', 9500, 3), ng = gain(c, 0); ng.gain.setValueAtTime(v * 0.3, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      n.connect(hp); hp.connect(bp); hp.connect(ng); bp.connect(ng); ng.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + 0.15); },
    hat(E, t, v, out) { const c = E.ctx, n = noiseSrc(E), hp = filt(c, 'highpass', 8000), ng = gain(c, 0); ng.gain.setValueAtTime(v * 0.18, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      n.connect(hp); hp.connect(ng); ng.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + 0.06); },
    drip(E, t, v, out) { const c = E.ctx, f = 800 + Math.random() * 700, o = osc(c, 'sine', f), g = gain(c, 0); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.06);
      g.gain.setValueAtTime(v * 0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g); g.connect(out); g.connect(E.send); run([o], t, t + 0.14); },
  };

  // ---------- music theory helpers ----------
  const MODES = { major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
  const deg = (sp, d) => { const i = d - 1, o = Math.floor(i / 7), k = ((i % 7) + 7) % 7; return sp.root + o * 12 + MODES[sp.mode][k]; };
  const triad = (sp, c) => (typeof c === 'number' ? [deg(sp, c), deg(sp, c + 2), deg(sp, c + 4)] : c.s.map((s) => sp.root + s));
  // melody strings: 8 eighth-note slots per bar. "5" scale degree, "5," octave down, "5'" octave up, "#4"/"b6" chromatic, "-" hold, "." rest
  const parseBar = (sp, str) => {
    const tok = str.trim().split(/\s+/), ev = [];
    tok.forEach((tk, i) => {
      if (tk === '-' && ev.length && ev[ev.length - 1].end === i) { ev[ev.length - 1].len++; ev[ev.length - 1].end++; return; }
      if (tk === '.' || tk === '-') return;
      let acc = 0; if (tk[0] === '#') { acc = 1; tk = tk.slice(1); } else if (tk[0] === 'b') { acc = -1; tk = tk.slice(1); }
      let n = parseInt(tk, 10); for (const ch of tk) { if (ch === ',') n -= 7; if (ch === "'") n += 7; }
      ev.push({ slot: i, midi: deg(sp, n) + acc, len: 1, end: i + 1 });
    });
    return ev;
  };
  // motif-based melody generator for tracks without a hand-written tune
  function genMel(sp, key, chords) {
    const R = rng(hash(sp.name + key)), lo = sp.root - 3, hi = sp.root + 16;
    const scale = []; for (let m = lo - 12; m <= hi + 12; m++) if (MODES[sp.mode].includes((((m - sp.root) % 12) + 12) % 12)) scale.push(m);
    const motifs = sp.style === 'driving' ? [[0, 2, 3, 4, 6], [0, 1, 2, 4, 6, 7], [0, 3, 4, 6], [0, 2, 4, 5, 6]] : [[0, 4, 6], [0, 2, 4], [0, 3, 4, 6], [0, 6]];
    const m1 = (R() * motifs.length) | 0, m2 = (m1 + 1 + ((R() * (motifs.length - 1)) | 0)) % motifs.length;
    let prev = sp.root + 7;
    return chords.map((c, b) => {
      const ons = b === 3 || b === 7 ? [0, 4] : b % 4 === 2 ? motifs[m2] : motifs[m1];
      const pcs = triad(sp, c).map((m) => ((m % 12) + 12) % 12);
      return ons.map((s, i) => {
        const len = (ons[i + 1] != null ? ons[i + 1] : 8) - s;
        let m;
        if (s === 0 || s === 4 || b === 3 || b === 7) {
          const cand = []; for (let x = lo; x <= hi; x++) if (pcs.includes(((x % 12) + 12) % 12)) cand.push(x);
          cand.sort((a, z) => Math.abs(a - prev) - Math.abs(z - prev)); m = cand[R() < 0.25 ? Math.min(1, cand.length - 1) : 0];
          if (m === prev && cand.length > 1 && R() < 0.5) m = cand[1];
        } else { const k = scale.indexOf(prev); const st = R() < 0.5 ? -1 : 1; m = scale[Math.max(0, Math.min(scale.length - 1, (k < 0 ? scale.indexOf(sp.root) : k) + st))]; }
        prev = m; return { slot: s, midi: m, len };
      });
    });
  }
  const T = { s: [6, 10, 13] }; // tritone major chord (Bb over an E root)
  const vel = (ch) => (ch === 'X' ? 1 : ch === 'x' ? 0.7 : ch === 'o' ? 0.4 : 0);

  // ---------- tracks ----------
  const TR = {
    town1: { bpm: 104, root: 62, mode: 'major', gain: 1, rev: 0.35, order: ['A', 'A', 'B', 'A'],
      sec: {
        A: { ch: [1, 4, 1, 5, 1, 4, 5, 1], mel: ['1 - 3 4 5 - 5 -', '6 - 5 4 6 - 4 -', '5 4 3 2 3 - 1 -', "2 3 2 1 7, - 5, -", "1 - 3 4 5 - 8 -", '7 6 5 4 6 - 4 -', "5 - 4 3 2 - 7, -", '1 - - - . . . .'] },
        B: { ch: [6, 4, 1, 5, 6, 4, 5, 5], mel: ['6 - 8 7 6 - 5 -', '4 - 6 - 8 - 6 -', '5 - 3 - 5 6 5 3', "2 - - 3 2 1 7, -", '6 7 8 - 10 - 8 7', '8 - 6 - 4 - 6 -', '5 - 6 - 7 - 9 -', '9 - 8 - 7 - 5 -'] } },
      drone: { notes: [-24, -17], vel: 0.045, cut: 520 },
      arp: { inst: 'pluck', oct: -12, pat: [0, 2, 1, 2, 3, 2, 1, 2], vel: 0.17 },
      lead: (v, key) => (key === 'A' && v === 2 ? [['pluck', 12, 0.2]] : key === 'A' && v === 1 ? [['flute', 0, 0.15], ['pluck', 12, 0.07]] : [['flute', 0, 0.15]]),
      drums: { frame: 'X.....x.X.....x.', tamb: '....x.......x..x' }, fill: { tamb: 'x.x.x.x.xxx.x.xx', frame: 'X.....x.X.x.x.x.' } },

    town2: { bpm: 74, root: 57, mode: 'aeolian', gain: 1, rev: 0.6, order: ['A', 'B', 'A', 'B'],
      sec: {
        A: { ch: [1, 6, 4, 5, 1, 6, 7, 5], mel: ['5 - - - 4 - 3 -', '3 - - - 1 - . .', '4 - 3 - 2 - 1 -', "7, - - - 2 - . .", '5 - - - 6 - 5 -', '3 - - - 1 - . .', '2 - 3 - 4 - 2 -', "2 - - - 7, - . ."] },
        B: { ch: [4, 1, 6, 7, 4, 1, 5, 5], mel: ['6 - - - 4 - 6 -', '5 - - - 3 - 1 -', '6 - 5 - 3 - 1 -', "2 - - - 7, - . .", '8 - - - 6 - 4 -', '5 - - - 3 - - -', '2 - 3 - 5 - 7 -', "5 - - - #7, - - -"] } },
      drone: { notes: [-24, -17], vel: 0.06, cut: 360 },
      arp: { inst: 'pluck', oct: -12, pat: [0, null, 2, null, 3, null, 2, null], vel: 0.13 },
      lead: (v) => [['flute', v === 1 ? -12 : 0, 0.13]],
      drums: { frame: 'x.......o.......' },
      hook(api) { if (api.barInSec % 2 === 0) api.play('bell', api.t0, api.chord[0] + 12, 2.5, 0.06); const n = (api.rnd() * 3) | 0; for (let i = 0; i < n; i++) api.drum('drip', api.t0 + api.rnd() * api.barDur, 0.5 + api.rnd() * 0.5); } },

    town3: { bpm: 62, root: 52, mode: 'phrygian', gain: 1, rev: 0.55, order: ['A', 'B', 'A', 'B'],
      sec: {
        A: { ch: [1, 2, 1, T, 1, 2, 6, 1], mel: ['1 - - - 2 - 1 -', '2 - - - 3 - 2 -', "1 - - - 7, - 1 -", '#4 - - - - - . .', '5 - - - 6 - 5 -', '4 - - - 3 - 2 -', "3 - 1 - 6, - - -", '1 - - - . . . .'] },
        B: { ch: [4, 2, 1, T, 4, 6, 2, 2], mel: ['4 - - - 3 - 2 -', '2 - - - 1 - 2 -', '3 - - - 1 - - -', '#4 - - - 6 - #4 -', '4 - 5 - 6 - 8 -', '8 - - - 6 - 3 -', '2 - - - 3 - 2 -', "2 - - - 1 - 7, -"] } },
      drone: { notes: [-24, -12], vel: 0.05, cut: 300 },
      pad: { oct: -12, vel: 0.07 },
      lead: (v) => [['pad', 0, 0.075]],
      drums: { taiko: 'X.......x.......' },
      hook(api) { if (api.barInSec % 4 === 0) api.play('bell', api.t0, api.sp.root - 12, 3, 0.09); } },

    battle1: { bpm: 132, root: 62, mode: 'dorian', gain: 0.95, rev: 0.25, order: ['A', 'A', 'B', 'A'],
      sec: {
        A: { ch: [1, 7, 4, 1, 1, 7, 3, 4], mel: ['5 - - 4 5 - 8 -', '7 - 5 - 7 - 9 -', '8 - 6 - 4 - 6 -', '5 - - - . . 1 2', '3 - 5 - 8 - 7 8', '9 - - 8 7 - 5 -', '6 - 5 - 3 - 5 -', '4 - 6 - 7 - 8 -'] },
        B: { ch: [3, 7, 1, 4, 3, 7, 5, 5], mel: ['3 - 5 - 8 - 7 -', '7 - 9 - 7 - 5 -', '8 - - - 5 - 3 -', '4 - - - 6 - 8 -', '10 - 8 - 6 - 5 -', '7 - - - 9 - 7 -', '5 - - - 8 - 7 -', '5 - - - 7 - 9 -'] } },
      bass: { oct: -24, pat: [0, null, 0, 3, 0, null, 0, 3], vel: 0.26 },
      arp: { inst: 'pluck', oct: -12, pat: [0, 2, 3, 2, 0, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2], vel: 0.09, grid: 16 },
      lead: (v, key) => (key === 'B' ? [['flute', 12, 0.13], ['brass', 0, 0.06]] : [['brass', 0, 0.12]]),
      drums: { kick: 'X.......X.......', snare: '....X.......X..x', tamb: 'x.o.x.o.x.o.x.o.' }, fill: { snare: 'x.x.xxx.x.xxxxxx', kick: 'X.......X...X...' } },

    battle2: { bpm: 116, root: 57, mode: 'aeolian', gain: 0.95, rev: 0.4, style: 'driving', order: ['A', 'A', 'B', 'A'],
      sec: { A: { ch: [1, 6, 7, 1, 1, 6, 4, 5] }, B: { ch: [4, 6, 1, 7, 4, 6, 5, 5] } },
      drone: { notes: [-24], vel: 0.05, cut: 300 },
      bass: { oct: -24, pat: [0, 0, 3, 0, 0, 0, 3, 0], vel: 0.24 },
      pad: { oct: -12, vel: 0.04 },
      lead: (v, key) => [[key === 'B' ? 'brass' : 'flute', key === 'B' ? -12 : 0, key === 'B' ? 0.1 : 0.13]],
      drums: { taiko: 'X..x..x.X...x...', snare: '........o.......', hat: 'x.x.x.x.x.x.x.x.' }, fill: { taiko: 'X..x..x.X.x.x.xx' },
      hook(api) { if (api.barInSec === 0) api.play('bell', api.t0, api.chord[0] + 12, 2.5, 0.06); } },

    battle3: { bpm: 108, root: 52, mode: 'phrygian', gain: 0.95, rev: 0.4, style: 'driving', order: ['A', 'A', 'B', 'A'],
      sec: { A: { ch: [1, 2, 1, T, 1, 2, 6, T] }, B: { ch: [4, 2, 6, T, 4, 2, 1, 1] } },
      drone: { notes: [-24, -12], vel: 0.055, cut: 280 },
      bass: { oct: -24, pat: [0, null, 0, 0, null, 0, 0, null], vel: 0.26 },
      pad: { oct: -12, vel: 0.06 },
      lead: () => [['brass', -12, 0.1]],
      drums: { taiko: 'X..X..X.X...X.X.', kick: 'X...X...X...X...' }, fill: { taiko: 'X.X.X.X.XXXXX.X.' },
      hook(api) { if (api.chordObj === T) api.play('brass', api.t0, api.sp.root - 6, api.beat * 1.5, 0.08); } },

    boss: { bpm: 144, root: 60, mode: 'harm', gain: 0.9, rev: 0.3, style: 'driving', order: ['A', 'A', 'B', 'A'],
      sec: { A: { ch: [1, 6, 4, 5, 1, 6, 2, 5] }, B: { ch: [4, 5, 1, 6, 4, 2, 5, 5] } },
      bass: { oct: -24, pat: [0, 0, 3, 0, 0, 3, 0, 3], vel: 0.26 },
      pad: { oct: -12, vel: 0.05 },
      lead: (v, key) => [['brass', 0, 0.11]],
      drums: { kick: 'X...X...X...X...', snare: '....X..x....X...', hat: 'x.x.x.x.x.x.x.x.' }, fill: { snare: '....X..xx.xxxxxx' } },

    final: { bpm: 126, root: 50, mode: 'harm', gain: 0.9, rev: 0.45, style: 'driving', order: ['A', 'A', 'B', 'A'],
      sec: { A: { ch: [1, 6, { s: [10, 14, 17] }, 5, 1, 6, { s: [1, 5, 8] }, 5] }, B: { ch: [4, 1, 6, 5, 4, { s: [1, 5, 8] }, 5, 5] } },
      drone: { notes: [-24], vel: 0.05, cut: 260 },
      organ: { oct: 0, vel: 0.11 }, pad: { oct: -12, vel: 0.06 },
      bass: { oct: -24, pat: [0, null, 0, null, 0, null, 3, null], vel: 0.24 },
      lead: (v, key) => [['brass', 12, 0.09], ['organ', 0, 0.06]],
      drums: { taiko: 'X.x.X.x.X.x.X.x.', kick: 'X.......X.......', snare: '....x.......x...' }, fill: { taiko: 'X.x.X.xxX.xxXxXx' },
      hook(api) { if (api.barInSec === 0) api.play('bell', api.t0, api.sp.root, 3, 0.09); } },
  };
  for (const k in TR) {
    const sp = TR[k]; sp.name = k;
    for (const key in sp.sec) { const s = sp.sec[key]; s.ev = s.mel ? s.mel.map((b) => parseBar(sp, b)) : genMel(sp, key, s.ch); }
  }

  // ---------- scheduling ----------
  function startTrack(E, name, t, fade) {
    const sp = TR[name], c = E.ctx, bus = c.createGain(), sg = c.createGain();
    bus.gain.setValueAtTime(fade ? 0 : sp.gain, t); if (fade) bus.gain.linearRampToValueAtTime(sp.gain, t + fade);
    sg.gain.value = sp.rev; bus.connect(E.master); bus.connect(sg); sg.connect(E.send);
    const inst = { name, sp, bus, sg, bar: 0, nextBar: t, barDur: (60 / sp.bpm) * 4, fading: false, endAt: 0 };
    E.insts.push(inst); return inst;
  }
  function scheduleBar(E, inst) {
    const sp = inst.sp, n = sp.order.length * 8, p = inst.bar % n, si = Math.floor(p / 8), key = sp.order[si], b = p % 8;
    const v = sp.order.slice(0, si).filter((k) => k === key).length, loop = Math.floor(inst.bar / n);
    const sec = sp.sec[key], chordObj = sec.ch[b], chord = triad(sp, chordObj), t0 = inst.nextBar, beat = 60 / sp.bpm;
    const R = rng(hash(inst.name) + inst.bar * 7919 + loop * 104729), out = inst.bus;
    const play = (name, t, midi, dur, vv) => INST[name](E, Math.max(0, t), mtof(midi), dur, vv * (0.9 + R() * 0.2), out);
    const drum = (name, t, vv) => DRUM[name](E, Math.max(0, t), vv, out);
    const tone = (i, oct) => chord[i % 3] + 12 * Math.floor(i / 3) + oct;
    const api = { sp, t0, beat, barDur: inst.barDur, chord, chordObj, barInSec: b, key, v, rnd: R, play, drum };
    if (sp.drone) sp.drone.notes.forEach((o) => INST.drone(E, Math.max(0, t0), mtof(sp.root + o), inst.barDur, sp.drone.vel, out, sp.drone.cut));
    if (sp.pad) chord.forEach((m) => play('pad', t0, m + sp.pad.oct, inst.barDur * 0.98, sp.pad.vel));
    if (sp.organ) chord.forEach((m) => play('organ', t0, m + sp.organ.oct, inst.barDur * 0.95, sp.organ.vel));
    if (sp.arp) { const a = sp.arp, g = a.grid || 8, st = (beat * 4) / g; a.pat.forEach((ix, i) => { if (ix != null) play(a.inst, t0 + i * st + (R() - 0.5) * 0.008, tone(ix, a.oct), st * 1.5, a.vel * (i % (g / 4) === 0 ? 1.15 : 1)); }); }
    if (sp.bass) { const st = beat / 2; sp.bass.pat.forEach((ix, i) => { if (ix != null) play('bass', t0 + i * st, tone(ix, sp.bass.oct), st * 0.95, sp.bass.vel * (i % 2 ? 0.8 : 1)); }); }
    // melody with light randomized ornamentation (grace notes, octave echoes)
    const slot = beat / 2;
    for (const [ins, oct, vv] of sp.lead(v, key)) for (const e of sec.ev[b]) {
      let t = t0 + e.slot * slot + (R() - 0.5) * 0.01; const dur = e.len * slot * 0.95, m = e.midi + oct;
      if (ins !== 'pad' && e.len >= 2 && R() < 0.22 + loop * 0.05) { play(ins, t, m + (R() < 0.5 ? 2 : 1), Math.min(0.07, slot * 0.4), vv * 0.7); t += Math.min(0.07, slot * 0.4); }
      play(ins, t, m, dur, vv);
      if (ins === 'flute' && e.len >= 4 && R() < 0.2) play('pluck', t + slot * 2, m + 12, slot * 2, vv * 0.4);
    }
    const fill = b === 7 && sp.fill;
    for (const k in sp.drums) { const pat = (fill && sp.fill[k]) || sp.drums[k]; for (let i = 0; i < 16; i++) { const x = vel(pat[i]); if (x) drum(k, t0 + i * (beat / 4) + (R() - 0.5) * 0.006, x * (0.85 + R() * 0.15)); } }
    if (fill) for (const k in sp.fill) if (!sp.drums[k]) for (let i = 0; i < 16; i++) { const x = vel(sp.fill[k][i]); if (x) drum(k, t0 + i * (beat / 4), x); }
    if (sp.hook) sp.hook(api);
  }
  function tick() {
    if (!E) return; const now = E.ctx.currentTime;
    for (const inst of E.insts) {
      if (muted) { inst.nextBar = Math.max(inst.nextBar, now + 0.1); continue; }
      while (inst.nextBar < now + LOOK && !(inst.fading && inst.nextBar > inst.endAt)) {
        if (inst.nextBar < now - 0.05) inst.nextBar = now + 0.05;
        try { scheduleBar(E, inst); } catch (e) {}
        inst.nextBar += inst.barDur; inst.bar++;
      }
    }
    E.insts = E.insts.filter((i) => { if (i.fading && now > i.endAt + i.barDur + 2) { try { i.bus.disconnect(); i.sg.disconnect(); } catch (e) {} return false; } return true; });
  }
  function applyMaster() { if (!E) return; const g = E.master.gain, t = E.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(muted ? 0 : vol * duckF, t + 0.4); }
  function go(name) {
    if (!E) return; const t = E.ctx.currentTime;
    if (cur && cur.name === name && !cur.fading) return;
    if (cur) { cur.fading = true; cur.endAt = t + FADE; const g = cur.bus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + FADE); }
    cur = name && TR[name] ? startTrack(E, name, t + 0.05, FADE) : null;
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!E) return; try { document.hidden ? E.ctx.suspend() : E.ctx.resume(); } catch (e) {} });

  // (a new context, js/sound.js: the same track goes on from the bar it was in)
  G.Sound.add({ name: 'music', ctx: () => E && E.ctx, make: (c) => { const old = cur; E = makeEngine(c, true); cur = null; if (!timer) timer = setInterval(tick, 25); if (want) go(want); if (cur && old && old.name === cur.name) cur.bar = old.bar; } });

  return {
    TRACKS: Object.keys(TR),
    unlock() { G.Sound.wake(true); },
    setTrack(name) { want = name || null; try { go(want); } catch (e) {} },
    get track() { return want; },
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem(LS, muted ? '1' : '0'); } catch (e) {} applyMaster(); G.Sound.look(); },
    get volume() { return vol; }, set volume(v) { vol = Math.max(0, Math.min(0.35, v)); applyMaster(); G.Sound.look(); try { localStorage.setItem('warcamp_music_vol', String(vol)); } catch (e) {} }, // capped: above ~0.35 the mix can clip
    duck(on) { duckF = on ? 0.5 : 1; applyMaster(); },
    _renderOffline(name, seconds = 8, volume) {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; const sr = 44100;
      const ctx = new OAC(2, Math.ceil(sr * seconds), sr), Eo = makeEngine(ctx, false);
      if (volume != null) Eo.master.gain.value = volume;
      const inst = startTrack(Eo, name, 0, 0);
      while (inst.nextBar < seconds) { scheduleBar(Eo, inst); inst.nextBar += inst.barDur; inst.bar++; }
      return ctx.startRendering();
    },
  };
})();
