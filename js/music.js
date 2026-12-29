// ===== WARCAMP — procedural soundtrack (WebAudio, no audio files) =====
// G.Music.unlock()            create/resume the AudioContext (js/sound.js does it whenever the player touches something)
// G.Music.setTrack(name|null) crossfade to: town1 town2 town3 battle1 battle2 battle3 boss final
//                             or, for the story (js/story.js), one short piece per picture: omen1 omen2 (the prologue), fall1 .. fall8 (the ending), reign (what comes after it);
//                             at sea (js/sea.js, js/sirens.js): voyage, styx, mist, fishing, awe (something is on the line), and the fights raid (pirates), deep (merfolk and the kraken), turtle, lure (sirens)
// G.Music.muted / toggle()    persisted in localStorage 'warcamp_music_mute'
// G.Music.volume              master level, 0..0.35 (0.0875 when the game is first opened: 25% in the settings)
// G.Music.duck(on)            halve the music while something important plays
// G.Music._renderOffline(name, seconds) -> Promise<AudioBuffer>   (testing)
G.Music = (() => {
  const LS = 'warcamp_music_mute', LOOK = 0.35, FADE = 1.5, CUT = 0.6;
  let muted = false; try { muted = localStorage.getItem(LS) === '1'; } catch (e) {}
  let vol = 0.0875, duckF = 1, E = null, cur = null, want = null, timer = null;
  try { const v = parseFloat(localStorage.getItem('warcamp_music_vol')); if (v >= 0 && v <= 0.35) vol = v; } catch (e) {}
  // how loud it really is for where the slider stands (vol): well under the effects at the same mark, and the more so the lower both are set (user, 29 Dec: "Turn music volume down in proportion to sound effects. If both are set to very low,
  // I can barely hear the effects but the music is loud"; music goes on all the time, a blow is over in a tenth of a second): 4 dB less than before at the top, 8 at a quarter, 11 at a tenth
  const loud = () => 0.21 * Math.pow(vol / 0.35, 1.35);
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

  // ---------- engine (works on a live AudioContext or an OfflineAudioContext) ----------
  function makeEngine(ctx, live) {
    const master = ctx.createGain(); master.gain.value = live ? (muted ? 0 : loud() * duckF) : vol;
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

  const PLAY = {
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
    // the story's own voices. o: b how bright (0 a dull growl .. 1 a trumpet), w what the choir sings (0 'aah' .. 1 'ooh'), a attack, det how far its two voices are apart (cents), sag how far it sinks as it ends (semitones)
    horn(E, t, f, dur, v, out, o = {}) {
      const c = E.ctx, b = o.b == null ? 1 : o.b, a = o.a || 0.04, o1 = osc(c, 'sawtooth', f), o2 = osc(c, 'sawtooth', f), lp = filt(c, 'lowpass', f, 1.1), g = gain(c, 0);
      o2.detune.value = o.det || 6; lp.frequency.automationRate = 'k-rate'; /* (its colour worked out once per block, not for every sample) */ if (o.sag) for (const q of [o1, o2]) { const d0 = q.detune.value; q.detune.setValueAtTime(d0, t + dur * 0.45); q.detune.linearRampToValueAtTime(d0 - 100 * o.sag, t + dur + 0.2); }
      lp.frequency.setValueAtTime(f * 1.1, t); lp.frequency.linearRampToValueAtTime(f * (2 + 4 * b), t + a + 0.05); lp.frequency.setTargetAtTime(f * (1.8 + 1.8 * b), t + a + 0.05, 0.22);
      env(g, t, a, v, 0.74, t + dur, 0.42 - 0.26 * b); o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); run([o1, o2], t, t + dur + 0.6);
    },
    choir(E, t, f, dur, v, out, o = {}) { // (f: one note, or a whole chord through the same two filters)
      const c = E.ctx, w = o.w || 0, g = gain(c, 0), b1 = filt(c, 'bandpass', 720 - 320 * w, 3), b2 = filt(c, 'bandpass', 1180 - 440 * w, 4), g1 = gain(c, 1.25 + w * 0.5), os = [];
      for (const h of [].concat(f)) for (const d of [-1, 1]) { const q = osc(c, 'sawtooth', h), d0 = d * (8 + (o.det || 0)); q.detune.value = d0; if (o.sag) { q.detune.setValueAtTime(d0, t + dur * 0.5); q.detune.linearRampToValueAtTime(d0 - 100 * o.sag, t + dur + 0.4); } q.connect(b1); q.connect(b2); os.push(q); }
      b1.connect(g1); b2.connect(g1); g1.connect(g); env(g, t, Math.min(o.a || 0.5, dur * 0.8), v, 0.9, t + dur, 0.7); g.connect(out); run(os, t, t + dur + 0.8);
    },
    gong(E, t, f, dur, v, out) { const c = E.ctx; [[1, 0.8, 1], [1.483, 1, 0.9], [2.09, 0.7, 0.8], [2.13, 0.5, 0.7], [3.61, 0.35, 0.4]].forEach(([h, a, d]) => { const q = osc(c, 'sine', f * h), g = gain(c, 0), e = t + dur * d; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0005, e); q.connect(g); g.connect(out); run([q], t, e + 0.05); }); },
    // breath: a whisper that comes and goes; rise: a cymbal swelling, up to the very moment it is cut off; crash: one struck
    breath(E, t, f, dur, v, out) { const c = E.ctx, n = noiseSrc(E), bp = filt(c, 'bandpass', 2100, 2.5), g = gain(c, 0); bp.frequency.setValueAtTime(2100, t); bp.frequency.linearRampToValueAtTime(900, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur); n.connect(bp); bp.connect(g); g.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02); },
    rise(E, t, f, dur, v, out) { const c = E.ctx, n = noiseSrc(E), hp = filt(c, 'highpass', 2600), g = gain(c, 0); g.gain.setValueAtTime(0.0005, t); g.gain.exponentialRampToValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.06); n.connect(hp); hp.connect(g); g.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.08); },
    crash(E, t, f, dur, v, out) { const c = E.ctx, n = noiseSrc(E), hp = filt(c, 'highpass', 4200), g = gain(c, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); n.connect(hp); hp.connect(g); g.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02); },
  };
  const BEAT = {
    heart(E, t, v, out) { const c = E.ctx; for (const [d, a, f] of [[0, 1, 98], [0.26, 0.62, 84]]) { const q = t + d, o = osc(c, 'triangle', f), g = gain(c, 0); o.frequency.setValueAtTime(f, q); o.frequency.exponentialRampToValueAtTime(f * 0.46, q + 0.16); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(v * a, q + 0.008); g.gain.exponentialRampToValueAtTime(0.001, q + 0.3); o.connect(g); g.connect(out); run([o], q, q + 0.32); } },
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

  // ---------- notes written down (user, 28 Dec: "See if you could reduce how much battery this game seems to drain without changing performance") ----------
  // Every note used to be built anew each time it sounded: a few oscillators and filters working for every single sample, 3 to 20 % of a processor core for as long as the game was open, on a phone a good deal more. But of all
  // the notes in a tune 90 to 98 of a hundred have been heard before. So a note is built live only the first time; meanwhile it is written down off stage, by the very same instrument, and from then on that recording is
  // played: the same sound, at next to no cost. A little louder or softer (within a third of a step of 2) is the same note through a volume knob; what rustles (drums, cymbals) is written down several times (NOISY), so that hardly two
  // strokes in a row are alike. Notes longer than LONG seconds are always live (few, and they would take the most room). CAP: how much is kept, in bytes; what was not heard for a while goes first
  const LONG = 3.4, CAP = (() => { const m = (typeof navigator !== 'undefined' && navigator.deviceMemory) || 8; return m >= 8 ? 40e6 : m >= 4 ? 22e6 : m > 2 ? 12e6 : 0; })();
  const TAIL = { pluck: (d) => Math.min(1.4, 0.35 + d) + 0.05, flute: (d) => d + 0.2, brass: (d) => d + 0.25, pad: (d) => d + 0.8, organ: (d) => d + 0.2, bass: (d) => d + 0.1, bell: (d, f) => 3 * Math.max(0.6, Math.min(2, 400 / f)) + 0.05, drone: (d) => d + 0.7, horn: (d) => d + 0.6, choir: (d) => d + 0.8, gong: (d) => d + 0.05, breath: (d) => d + 0.02, rise: (d) => d + 0.08, crash: (d) => d + 0.02,
    heart: () => 0.58, kick: () => 0.4, taiko: () => 0.8, frame: () => 0.32, snare: () => 0.2, tamb: () => 0.15, hat: () => 0.06 }, NOISY = { flute: 2, breath: 2, rise: 2, crash: 3, taiko: 4, frame: 6, snare: 7, tamb: 7, hat: 8 };
  const Book = { on: CAP > 0, notes: new Map(), sheets: [], ask: [], bytes: 0, busy: false, last: 0, live: 0, read: 0 };
  // the note (name, f, dur, v, o) at t: from the book, or null: play it live (and it will be there the next time)
  function fromBook(E, name, call, t, f, dur, v, out, o, more) {
    if (!Book.on || !E.live || !(v > 0)) return false; const d = TAIL[name] ? TAIL[name](dur || 0, Array.isArray(f) ? f[0] : f || 1) : 99; if (d > LONG) return false;
    const q = Math.round(Math.log2(v) * 3), k = name + '|' + (Array.isArray(f) ? f.map((x) => x.toFixed(1)).join('+') : f ? f.toFixed(1) : '') + '|' + (dur ? dur.toFixed(2) : '') + '|' + q + '|' + (o ? JSON.stringify(o) : '') + '|' + (more || '') + (NOISY[name] ? '#' + ((Math.random() * NOISY[name]) | 0) : ''); let n = Book.notes.get(k);
    if (n && n.sheet) { const c = E.ctx; n.sheet.used = c.currentTime; const s = c.createBufferSource(), g = c.createGain(); s.buffer = n.sheet.buf; g.gain.value = v / n.v; s.connect(g); g.connect(out); s.start(Math.round(t * c.sampleRate) / c.sampleRate, n.at, d); /* (on a whole sample: between two, the highest tones would lose a little) */ Book.read++; return true; }
    if (!n) { n = { k, d, v: Math.pow(2, q / 3), call, sheet: null, noisy: !!NOISY[name] }; Book.notes.set(k, n); Book.ask.push(n); } Book.live++; return false; }
  function writeDown(E) { // a page of up to 28 notes at a time, one after the other, by an OfflineAudioContext
    const now = E.ctx.currentTime; if (Book.busy || !Book.ask.length || (Book.ask.length < 12 && now - Book.last < 2)) return; Book.last = now; const sr = E.ctx.sampleRate, L = Book.ask.splice(0, 28); let len = 0; for (const n of L) { n.f0 = len; len += Math.ceil(n.d * sr) + 64; } const size = len * 4;
    if (Book.bytes + size > CAP) { for (const h of Book.sheets.slice().sort((a, b) => a.used - b.used)) { if (Book.bytes + size <= CAP || now - h.used < 25) break; Book.sheets.splice(Book.sheets.indexOf(h), 1); Book.bytes -= h.size; for (const n of h.notes) Book.notes.delete(n.k); } }
    if (Book.bytes + size > CAP) { for (const n of L) n.no = true; return; } // (no room while all of it is being played: these stay live)
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; let c; try { c = new OAC(1, len, sr); const e2 = { ctx: c, noise: E.noise, send: c.createGain(), live: false }; for (const n of L) n.call(e2, (n.f0 + (n.noisy ? Math.random() : 0)) / sr, n.v, c.destination); /* (noise as it falls when played live, anywhere between two samples: on one it would hiss brighter) */ } catch (e) { Book.on = false; return; }
    Book.busy = true; Book.bytes += size; const fail = () => { Book.busy = false; Book.on = false; }; const ok = (buf) => { Book.busy = false; if (!buf) return fail(); const h = { buf, size, used: E.ctx.currentTime, notes: L }; for (const n of L) { n.at = n.f0 / sr; n.sheet = h; n.call = null; } Book.sheets.push(h); };
    try { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.catch) p.catch(fail); } catch (e) { fail(); } }
  const INST = {}, DRUM = {};
  for (const k in PLAY) INST[k] = (E, t, f, dur, v, out, o) => { const cut = typeof o === 'number' ? o : undefined; if (!fromBook(E, k, (e2, t2, v2, out2) => PLAY[k](e2, t2, f, dur, v2, out2, o), t, f, dur, v, out, cut === undefined ? o : null, cut)) PLAY[k](E, t, f, dur, v, out, o); };
  for (const k in BEAT) DRUM[k] = (E, t, v, out) => { if (!fromBook(E, k, (e2, t2, v2, out2) => BEAT[k](e2, t2, v2, out2), t, 0, 0, v, out)) BEAT[k](E, t, v, out); }; // (drip rings into the reverb by a way of its own: no TAIL, always live)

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

  // ---------- the story's music: a short piece for each picture, as long as that picture stays (js/story.js). Turned over early, the next one comes in on its first beat, and the one before dies away under it ----------
  // User, 28 Dec: "Ensure there is ominous music upon seeing the demon emperor-empress in the beginning scene, as well as victorious music slowly turning ominous as the final scene watches the player grow more corrupt"
  // All of it is one tune, the one the game opens with (town1: 1 - 3 4 5): a fanfare in D major at first; then its sixth goes flat, its third, its second and at last its fifth, while it gets slower, lower and duller. What it has become in the end
  // is what is heard in the prologue, where the last one it happened to sits on the throne.
  // p.mel(voice, octave, tokens (eighths, degrees of D major), loudness, its o, from beat) p.ch(voice, from beat, beats, [semitones from D4], loudness, o) p.dr(drum, sixteenths, loudness) p.hit(drum, [beats], loudness)
  const KEY = { root: 62, mode: 'major' }, SAIL = ['1 2 3 5 - 5 8 - 7 5 - - 7 - 5 4 3 2 3 - 1 1 - - 1 2 3 5 - 5 6 - 8 9 - 8 7 5 4 3 2 7, 1 - - 1 - .', '10 - 10 10 9 8 9 - 7 4 - - 6 - 6 6 7 8 5 - - 5 - 5 10 - 10 10 9 8 9 - 7 11 - 9 8 - 6 7 - 5 8 - - 8 - .', [1, 1, 7, 1, 1, 4, 7, 1], [3, 7, 4, 1, 3, 7, 4, 1]] /* (the sea's tune: two halves, and the chord under each bar) */, SC = {
    omen1: { bpm: 60, gain: 1.3, len: 5.2, over: 1.5, write(p) { // the throne, and two eyes that open
      p.ch('drone', 0, 7, [-24, -12], 0.075, 300); p.ch('gong', 0.05, 4.6, [-24], 0.13); p.hit('heart', [1.1, 3.1, 4.6], 0.6);
      p.ch('choir', 0.9, 4.2, [-12, -5, 3], 0.06, { w: 0.8, a: 1.3 }); p.ch('choir', 3, 2.2, [1], 0.05, { w: 0.7, a: 1.2 }); p.ch('bell', 1.5, 2, [12], 0.05);
      p.mel('horn', -12, '1 - b3 4 b5 - -', 0.13, { b: 0.3, a: 0.12, det: 12 }, 1.9); } },
    omen2: { bpm: 60, gain: 1.3, len: 5.8, write(p) { // the dark that pours out of them
      p.ch('drone', 0, 7.6, [-24, -12], 0.08, 320); p.ch('breath', 0, 2.8, [0], 0.09); p.hit('heart', [0.1, 1.5, 2.9, 4.1, 5], 0.7);
      p.ch('choir', 0, 2.9, [-11, -4, 1, 5], 0.055, { w: 0.6, a: 0.6 }); p.ch('choir', 2.9, 2.8, [-18, -12, -6, 3], 0.065, { w: 0.4, a: 0.5, sag: 0.5 }); p.ch('bell', 2.9, 2, [-6, 6], 0.05); p.ch('rise', 3.6, 2.1, [0], 0.09);
      p.mel('horn', -12, '4 - b3 - b2 - 1 - - - -', 0.14, { b: 0.35, a: 0.1, det: 16, sag: 0.4 }, 0.2); } },

    fall1: { bpm: 120, len: 8, over: 0.7, write(p) { // The Demon Emperor is dead
      p.mel('horn', 0, '1 - 3 4 5 - 5 - 6 - 7 - 8 - - -', 0.14); p.mel('horn', 12, '1 - 3 4 5 - 5 - 6 - 7 - 8 - - -', 0.06); p.mel('horn', 0, '5, - 1 1 3 - 3 - 4 - 5 - 5 - - -', 0.075, { b: 0.8 }); p.mel('bass', -24, '1 - 1 - 5, - 1 - 4 - 5 - 1 - - -', 0.2);
      p.ch('choir', 0, 3.9, [0, 4, 7], 0.045, { a: 0.1 }); p.ch('choir', 4, 1, [5, 9, 12], 0.05, { a: 0.06 }); p.ch('choir', 5, 1, [7, 11, 14], 0.05, { a: 0.06 }); p.ch('choir', 6, 4.5, [7, 12, 16], 0.06, { a: 0.06 });
      p.ch('crash', 0, 3, [0], 0.16); p.ch('crash', 6, 3, [0], 0.18); p.mel('bell', 24, '. . . . . . . . . . . . 1 3 5 8', 0.03); p.dr('taiko', 'X...x.x.X...x.x.X...X...X..xx.X.', 0.45); p.dr('snare', '....x..xx...x.xxx.x.x.xxX.......', 0.5); } },
    fall2: { bpm: 96, len: 8, write(p) { // the land is clean again
      p.mel('flute', 0, '6 - 5 4 6 - 4 - 5 - 4 3 2 - - -', 0.15); p.mel('horn', 0, '4 - 3 2 4 - 2 - 3 - 2 1 7, - - -', 0.06, { b: 0.6, a: 0.07 }); p.mel('bass', -24, '4 - - - 2 - - - 1 - - - 5 - - -', 0.2);
      p.ch('choir', 0, 3.9, [-3, 5, 9], 0.04, { a: 0.3 }); p.ch('choir', 4, 2, [-5, 4, 7], 0.04, { a: 0.2 }); p.ch('choir', 6, 4, [-5, 2, 11], 0.045, { a: 0.2 });
      p.mel('pluck', 0, '4, 1 4 6 8 6 4 1 1 3 5 8 7, 2 5 7', 0.12); p.mel('pluck', 12, '. . . . 4 6 8 11 . . . . . 5 7 9', 0.05); p.dr('taiko', 'X.......o.......x.......o...o.x.', 0.4); p.dr('tamb', '....x.......x.......x.......x...', 0.6); } },
    fall3: { bpm: 480 / 5.8, len: 8, write(p) { // the empty throne, and we climb to it: the first flat note
      p.mel('horn', 0, '1 - 3 4 5 - - - b6 - 5 4 5 - - -', 0.11, { b: 0.55, a: 0.07 }); p.mel('horn', -12, '1 - 3 4 5 - - - b6 - 5 4 1 - - -', 0.08, { b: 0.5, a: 0.07 });
      p.ch('organ', 0, 3.9, [0, 4, 7], 0.07); p.ch('organ', 4, 1.9, [0, 5, 8], 0.075); p.ch('organ', 6, 1.9, [0, 4, 7], 0.075); p.ch('drone', 0, 10.4, [-24, -12], 0.045, 400);
      p.ch('choir', 0, 3.9, [-5, 4], 0.035, { w: 0.2 }); p.ch('choir', 4, 2, [-4, 5], 0.045, { w: 0.4 }); p.ch('choir', 6, 3.5, [-5, 4], 0.04, { w: 0.3 }); p.ch('bell', 0, 2, [12], 0.05); p.dr('taiko', 'X...o...x...o...X...o...x...o...', 0.45); } },
    fall4: { bpm: 360 / 4.6, gain: 1.2, len: 6, write(p) { // the crown is still warm: its third falls while one looks at it
      p.mel('bell', 12, '1 - 3 4 5 - - - b3 - - -', 0.06); p.mel('pluck', 0, '1 5 3 4 5 1 5 8 b3 b6 8 b6', 0.1); p.mel('horn', -12, '1 - - - - - - - b6, - - -', 0.09, { b: 0.35, a: 0.2, det: 8 });
      p.ch('choir', 0, 4, [-5, 0, 4], 0.05, { w: 0.4, a: 0.6 }); p.ch('choir', 4, 3.5, [-4, 0, 3], 0.06, { w: 0.6, a: 0.3 }); p.ch('drone', 0, 8.4, [-24, -12], 0.055, 340); p.ch('breath', 2.6, 3, [0], 0.05); p.hit('heart', [4], 0.5); } },
    fall5: { bpm: 72, gain: 1.25, len: 6, write(p) { // the first year: it is in the minor now, and somebody whispers
      p.mel('horn', -12, '1 - b3 4 5 - - - b6 - 5 -', 0.13, { b: 0.4, a: 0.08, det: 10 }); p.mel('choir', 0, '1 - b3 4 5 - - - b6 - 5 -', 0.04, { w: 0.7, a: 0.15 });
      p.ch('choir', 0, 4, [-12, -5, 3], 0.05, { w: 0.7 }); p.ch('choir', 4, 3.5, [-12, -4, 3], 0.055, { w: 0.7, a: 0.3 }); p.ch('drone', 0, 8, [-24, -17], 0.06, 300); p.ch('bell', 0, 3, [-12], 0.07); p.ch('breath', 1, 2.2, [0], 0.06); p.ch('breath', 3.8, 2.2, [0], 0.075); p.hit('heart', [1, 4], 0.6); } },
    fall6: { bpm: 72, gain: 1.2, len: 6, write(p) { // the tenth: our own tune, and what answers in our voice
      p.mel('flute', 0, '1 - b3 4 5 - - - . . . .', 0.11); p.mel('horn', -12, '. . . . 1 - b3 4 b5 - - -', 0.15, { b: 0.35, a: 0.08, det: 18, sag: 0.5 }); p.mel('choir', -12, '. . . . 1 - b3 4 b5 - - -', 0.05, { w: 0.8, a: 0.12, det: 8 });
      p.ch('choir', 0, 3, [-12, -5, 3], 0.055, { w: 0.8 }); p.ch('choir', 3, 4.5, [-11, -4, 5], 0.06, { w: 0.7, a: 0.4, sag: 0.3 }); p.ch('drone', 0, 8, [-24, -12], 0.07, 290); p.ch('bell', 4, 3, [-6], 0.07); p.ch('breath', 0, 2.4, [0], 0.07); p.ch('breath', 3, 2.6, [0], 0.08); p.hit('heart', [0, 2, 4], 0.7); } },
    fall7: { bpm: 60, gain: 1.2, len: 6, write(p) { // the hundredth: lower, flat in every note that can be, and it swells
      const L = '1 - b3 - 4 - b5 - 4 b3 b2 -'; p.mel('horn', -12, L, 0.15, { b: 0.35, a: 0.08, det: 18 }); p.mel('horn', -24, L, 0.1, { b: 0.7, a: 0.08, det: 12 });
      p.ch('organ', 0, 2, [-12, 0, 3], 0.07); p.ch('organ', 2, 2, [-11, 1, 5], 0.08); p.ch('organ', 4, 1.9, [-18, -6, 3], 0.09); p.ch('choir', 0, 2, [-12, -5, 3], 0.05, { w: 0.7 }); p.ch('choir', 2, 2, [-11, -4, 5], 0.06, { w: 0.5, a: 0.4 }); p.ch('choir', 4, 3.2, [-12, -6, 3, 6], 0.07, { w: 0.3, a: 0.6 });
      p.ch('drone', 0, 7.5, [-24, -12], 0.075, 280); p.ch('rise', 3, 2.95, [0], 0.1); p.hit('heart', [0, 1, 2, 3, 4], 0.7); p.dr('taiko', 'o.......o.......x.....x.x...x.x.x.x.xxXX', 0.45); } },
    fall8: { bpm: 60, gain: 1.45, len: 32, loop: 1, write(p) { // long live the demon emperor
      const L = '1 - - - b3 - 4 - b5 - - - 4 - b3 - b2 - - - b3 - b2 - 1 - - - - - . . 1 - - - b3 - 4 - 5 - b6 - b5 - - - 4 - b3 - b2 - b7, - 1 - - - - - . .', H = [[0, 4, [0, 3], [-12, -5, 3]], [4, 4, [-6, 1], [-18, -6, 1]], [8, 4, [1, 5], [-11, -4, 5]], [12, 4, [0, 3], [-17, -12, 3]], [16, 4, [0, 3], [-12, -5, 3]], [20, 2, [-4, 3], [-16, -4, 0]], [22, 2, [-6, 3], [-18, -6, 0]], [24, 4, [1, 5], [-11, -4, 5]], [28, 4, [0, 3], [-17, -12, 3]]];
      p.mel('horn', -12, L, 0.16, { b: 0.35, a: 0.09, det: 18 }); p.mel('horn', -24, L, 0.1, { b: 0.7, a: 0.09, det: 12 }); p.mel('choir', 0, L, 0.05, { w: 0.5, a: 0.25, det: 6 });
      H.forEach(([t, d, o, c], i) => { p.ch('organ', t, d * 0.97, o, 0.1); p.ch('choir', t, d, c, i ? 0.06 : 0.08, { w: i ? 0.6 : 0.35, a: i ? 0.5 : 2.6, det: 4 }); }); // (the first of them swells while he comes apart: js/meld.js)
      for (let i = 0; i < 4; i++) p.ch('drone', i * 8, 8, [-24, -12], 0.07, 280); p.ch('gong', 0, 6, [-24], 0.12); p.ch('gong', 16, 6, [-24], 0.1); p.ch('crash', 0, 3.4, [0], 0.07); for (const b of [4, 22]) p.ch('bell', b, 3, [-6], 0.07); for (const b of [12, 28]) { p.ch('bell', b, 3, [-12], 0.07); p.ch('breath', b, 3.4, [0], 0.08); }
      for (let b = 0; b < 32; b += 2) p.hit('heart', [b + 0.01], 0.7); p.dr('taiko', 'X.......o.....o.'.repeat(7) + 'X...o...x.x.xxXX', 0.5); } },
    reign: { bpm: 66, gain: 2.1, len: 64, loop: 1, over: 1.5, write(p) { // and life at the new court: the tune in the minor, played softly, and at the end of it, for a moment, the third it once had
      const L = "1 - b3 4 5 - 5 - b6 - 5 4 b6 - 4 - 5 4 b3 2 b3 - 1 - 2 - - - 7, - 5, - 1 - b3 4 5 - 8 - b7 b6 5 4 b6 - 4 - 5 - 4 - b2 - b3 - 1 - - - . . . .", C = [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-5, -1, 2], [0, 3, 7], [-4, 0, 3], [-11, -7, -4], [-12, -5, 4]];
      p.mel('pluck', 0, L, 0.16); p.mel('bell', 12, L, 0.018); p.mel('flute', 0, L, 0.12, null, 32); p.mel('pluck', 12, L, 0.05, null, 32);
      for (let r = 0; r < 2; r++) C.forEach((c, i) => { const t = (r * 8 + i) * 4; p.ch('choir', t, 4, i === 7 ? [-5, 4] : c.slice(1), 0.03, { w: 0.6, a: 0.7 }); [0, 1, 2, 1].forEach((k, j) => p.ch('pluck', t + j, 1.2, [c[k] - 12], j ? 0.07 : 0.11)); }); for (let i = 0; i < 8; i++) p.ch('drone', i * 8, 8, [-24], 0.04, 340);
      p.ch('bell', 0, 3, [-12], 0.06); p.ch('bell', 32, 3, [-12], 0.05); p.dr('frame', 'x.......o.......'.repeat(16), 0.35); } },
    // ---------- at sea ----------
    // User, 28 Dec: "Give the travel scenes a different music as well, as well as a super relaxing one for the fishing scene, that changes if a dragonturtle is found. Combat like pirates and others obv change from the travel scene prior as well"
    // The crossing has a tune of its own, rolling along in sixes (SAIL); the pirates come aboard to the same one, twice as fast and in the minor, and over the Styx it creeps
    voyage: { bpm: 99, len: 96, loop: 1, over: 1.5, gain: 1.2, rev: 0.4, six: 1, key: { root: 62, mode: 'dorian' }, write(p) {
      p.mel('flute', 0, SAIL[0], 0.15); p.mel('pluck', 0, SAIL[0], 0.07); p.mel('horn', 0, SAIL[0], 0.075, { b: 0.55, a: 0.05 }, 24); p.mel('flute', 12, SAIL[0], 0.055, null, 24); p.mel('horn', 0, SAIL[1], 0.09, { b: 0.65, a: 0.05 }, 48); p.mel('choir', -12, SAIL[1], 0.06, { w: 0.2, a: 0.08 }, 48); p.mel('flute', 0, SAIL[0], 0.14, null, 72); p.mel('pluck', 12, SAIL[0], 0.06, null, 72);
      [...SAIL[2], ...SAIL[2], ...SAIL[3], ...SAIL[2]].forEach((d, i) => { const c = p.tri(d), t = i * 3, r = c[0] - 24; p.ch('bass', t, 1.1, [r], 0.2); p.ch('bass', t + 1.5, 1, [r + (c[0] > 5 ? -5 : 7)], 0.15); for (const q of [1, 2.5]) p.ch('pluck', t + q, 0.5, [c[1] - 12, c[2] - 12], 0.09); if (i % 2 === 0) p.ch('organ', t, 5.8, [c[0] - 12, c[2] - 12], 0.035); });
      for (let i = 0; i < 8; i++) p.ch('breath', i * 12 + 2, 6, [0], 0.04); p.dr('frame', 'X...o.x...o.'.repeat(32), 0.5); p.dr('tamb', '....x.....x.'.repeat(32), 0.55); } },
    styx: { bpm: 58, len: 48, loop: 1, over: 1.5, gain: 1.4, six: 1, key: { root: 62, mode: 'phrygian' }, write(p) {
      p.mel('choir', 0, SAIL[0], 0.06, { w: 0.7, a: 0.2 }); p.mel('horn', -12, SAIL[0], 0.06, { b: 0.3, a: 0.12, det: 10 }); p.mel('flute', 0, SAIL[1], 0.07, null, 24); p.mel('choir', -12, SAIL[1], 0.06, { w: 0.6, a: 0.2 }, 24); p.mel('bell', 12, '1 - - - - - - - - - - - 5 - - - - - 1 - - - - -', 0.035);
      [...SAIL[2], ...SAIL[3]].forEach((d, i) => { const c = p.tri(d); p.ch('choir', i * 3, 3, [c[0] - 12, c[2] - 12], 0.035, { w: 0.9, a: 0.6 }); p.ch('pluck', i * 3, 2, [c[0] - 12], 0.1); p.ch('pluck', i * 3 + 1.5, 1.5, [c[2] - 12], 0.06); }); for (let i = 0; i < 6; i++) { p.ch('drone', i * 8, 8, [-24, -12], 0.05, 290); p.ch('breath', i * 8 + 1, 5, [0], 0.06); } p.dr('frame', 'X.....o.....'.repeat(16), 0.4); } },
    // the sirens' rocks: next to nothing, a hollow fifth and the swell, for they do the singing (js/sirens.js, in the same D minor)
    mist: { bpm: 60, len: 32, loop: 1, over: 1.5, gain: 1.6, write(p) { for (let i = 0; i < 4; i++) { p.ch('drone', i * 8, 8, [-24, -17], 0.055, 300); p.ch('breath', i * 8, 5.5, [0], 0.06); p.ch('breath', i * 8 + 4, 5, [0], 0.045); } p.ch('choir', 2, 12, [-12, -5], 0.025, { w: 1, a: 3 }); p.ch('choir', 18, 12, [-12, -5], 0.025, { w: 1, a: 3 }); p.ch('bell', 0, 3, [-12], 0.05); p.ch('bell', 16, 3, [-5], 0.035); } },
    // a calm day with the rods out: few notes, a great deal of room between them, the swell coming and going under it
    fishing: { bpm: 56, len: 64, loop: 1, over: 1.5, rev: 0.7, gain: 1.8, key: { root: 65, mode: 'major' }, write(p) {
      const I = [0, 4, 7, 11], V = [-3, 0, 4, 7], F = [-7, -3, 0, 4], S = [-5, 0, 2, 7], D = [-10, -3, 0, 5];
      p.mel('flute', 0, '5 - - - 3 - 2 - 1 - - - - - . . 6, - 1 - 3 - - - 2 - - - - - . . 5 - - - 6 - 5 - 3 - - - 1 - - - 2 - 1 - 6, - - - 1 - - - - - . .', 0.085); const L = '8 - - - 6 - 5 - 3 - - - - - . . 4 - 6 - 8 - - - 5 - - - - - . . 8 - - - 9 - 8 - 6 - - - 5 - - - 3 - 2 - 1 - 6, - 1 - - - - - . .'; p.mel('bell', 0, L, 0.05, null, 32); p.mel('pluck', 0, L, 0.08, null, 32);
      [I, V, F, S, I, V, F, I, F, I, D, S, I, V, F, I].forEach((c, i) => { const t = i * 4; [0, 1, 2, 3, 2].forEach((k, j) => { if (j < 4 || i % 2) p.ch('pluck', t + [0, 0.5, 1, 2, 3][j], 2, [c[k] - (j ? 0 : 12)], j ? 0.06 : 0.1); }); p.ch('choir', t, 4.4, [c[1] - 12, c[3] - 12], 0.026, { w: 0.9, a: 1.6 }); });
      for (let i = 0; i < 8; i++) { p.ch('drone', i * 8, 8, [-24], 0.026, 300); p.ch('breath', i * 8, 5.5, [0], 0.045); p.ch('breath', i * 8 + 4.4, 4.6, [0], 0.03); } p.hit('drip', [6.3, 14.8, 23.1, 38.6, 47.2, 55.4], 0.35); } },
    awe: { bpm: 60, len: 2.9, over: 0.9, gain: 1.3, write(p) { p.ch('drone', 0, 4.5, [-22, -10], 0.085, 320); p.ch('gong', 0, 4, [-22], 0.12); p.ch('choir', 0.1, 4, [-10, -4, 2], 0.07, { w: 0.5, a: 1.7 }); p.ch('rise', 0.5, 2.4, [0], 0.12); p.hit('heart', [0.3, 1.2, 1.9, 2.5], 0.7); p.ch('horn', 1.6, 1.8, [-22, -15], 0.12, { b: 0.5, a: 0.7, det: 14 }); } },
    turtle: { bpm: 84, len: 64, loop: 1, over: 0.8, key: { root: 52, mode: 'phrygian' }, write(p) {
      const L = '1 - - - - - 1 2 1 - - - 5, - - - 1 - - - - - 2 3 2 - - - - - . . 4 - - - - - 3 2 3 - - - 1 - - - 2 - - 1 7, - 1 2 1 - - - - - . . 5 - - - - - 6 5 4 - - - 1 - - - 5 - - - 6 - 8 - 7 - - - - - . . 8 - - - 7 - 6 - 5 - - - 3 - - - 4 - 3 - 2 - 7, - 1 - - - - - . .';
      p.mel('horn', 0, L, 0.16, { b: 0.55, a: 0.06, det: 12 }); p.mel('horn', -12, L, 0.13, { b: 0.8, a: 0.06, det: 10 }); p.mel('choir', 12, L.split(' ').map((q, i) => (i < 64 ? '.' : q)).join(' '), 0.06, { w: 0.2, a: 0.12 });
      [1, 1, 1, 2, 4, 1, 2, 1, 1, 4, 6, 7, 6, 1, 2, 1].forEach((d, i) => { const c = p.tri(d), t = i * 4, r = c[0] - 12 - (c[0] > 5 ? 12 : 0); p.ch('choir', t, 4, [c[0], c[1], c[2]], 0.04, { w: 0.4, a: 0.3 }); for (const q of [0, 1, 2, 3, 3.5]) p.ch('bass', t + q, 0.7, [r], q ? 0.17 : 0.24); if (i % 4 === 0) p.ch('gong', t, 5, [-12], 0.09); });
      p.dr('taiko', ('X.......X.....x.' + 'X.......X...x.x.').repeat(7) + 'X.......X...x.x.X.x.x.xxX.xxXxXX', 0.7); p.dr('kick', 'X...X...X...X...'.repeat(16), 0.5); p.dr('snare', '....o.......x...'.repeat(16), 0.5); } },
    raid: { bpm: 186, len: 96, loop: 1, over: 0.8, rev: 0.25, six: 1, key: { root: 62, mode: 'aeolian' }, write(p) {
      for (const [t, k] of [[0, 0], [24, 0], [48, 1], [72, 0]]) p.mel('horn', 0, SAIL[k], k ? 0.12 : 0.13, { b: 0.9, a: 0.02 }, t); p.mel('flute', 12, SAIL[0], 0.075, null, 24); p.mel('choir', 0, SAIL[1], 0.05, { w: 0, a: 0.05 }, 48); p.mel('horn', -12, SAIL[0], 0.1, { b: 0.8, a: 0.03 }, 72); p.mel('pluck', 12, SAIL[0], 0.07, null, 72);
      [...SAIL[2], ...SAIL[2], ...SAIL[3], ...SAIL[2]].forEach((d, i) => { const c = p.tri(d), t = i * 3, r = c[0] - 24; for (const [q, m] of [[0, 0], [1, 0], [1.5, 0], [2.5, c[0] > 5 ? -5 : 7]]) p.ch('bass', t + q, 0.5, [r + m], q ? 0.18 : 0.24); p.ch('choir', t, 1.2, [c[0], c[2]], 0.04, { w: 0.1, a: 0.04 }); if (i % 8 === 0) p.ch('crash', t, 3.5, [0], 0.1); });
      p.dr('kick', 'X.....X.....'.repeat(32), 0.6); p.dr('snare', ('x.o.o.X.o.o.'.repeat(7) + 'x.o.o.X.xxxx').repeat(4), 0.42); p.dr('taiko', ('X...........'.repeat(7) + 'X...x.X.x.x.').repeat(4), 0.6); p.dr('tamb', 'x.....x.....'.repeat(32), 0.6); } },
    deep: { bpm: 112, len: 64, loop: 1, over: 0.8, rev: 0.45, key: { root: 57, mode: 'phrygian' }, write(p) {
      const L = '1 - - - 3 - 4 - 5 - - - - - 4 5 6 - - - 5 - 3 - 4 - - - 2 - - - 1 - - - 3 - 5 - 8 - - - - - 7 6 5 - 4 - 3 - 2 - 1 - - - - - . .', M = '5 - - 6 5 - 3 - 4 - - 5 4 - 2 - 3 - - 4 3 - 1 - 2 - - - 5 - - - 8 - - 9 8 - 6 - 7 - - 8 7 - 5 - 6 - 5 - 4 - 3 - 2 - - - 7, - - -';
      p.mel('horn', 0, L, 0.13, { b: 0.6, a: 0.05, det: 10 }); p.mel('choir', 12, L, 0.045, { w: 0.3, a: 0.15 }); p.mel('horn', 0, M, 0.13, { b: 0.75, a: 0.04, det: 10 }, 32); p.mel('horn', -12, M, 0.09, { b: 0.8, a: 0.04 }, 32);
      [1, 1, 6, 2, 1, 1, 4, 1, 1, 2, 6, 2, 1, 7, 6, 2].forEach((d, i) => { const c = p.tri(d), t = i * 4, r = c[0] - 12 - (c[0] > 4 ? 12 : 0); [0, 1, 1.5, 2, 3, 3.5].forEach((q, j) => p.ch('bass', t + q, 0.45, [r + [0, 0, 1, 0, -5, 0][j]], j ? 0.17 : 0.24)); /* (it coils round its note and back) */ p.ch('choir', t, 4, c, 0.035, { w: 0.6, a: 0.3 }); }); for (const t of [0, 16, 32, 48]) { p.ch('breath', t, 6, [0], 0.07); p.ch('rise', t + 12, 3.95, [0], 0.07); }
      p.dr('taiko', ('X..x..x.X...x.x.'.repeat(7) + 'X..x..x.XxxxXxXx').repeat(2), 0.62); p.dr('snare', '....x.......x..o'.repeat(16), 0.45); p.dr('kick', 'X.......X.......'.repeat(16), 0.5); } },
    lure: { bpm: 118, len: 64, loop: 1, over: 0.8, rev: 0.6, key: { root: 62, mode: 'aeolian' }, write(p) {
      const L = '5 - - - 8 - - - 7 - 6 - 5 - - - 4 - - - 6 - 5 - 3 - - - - - . . 5 - - - 8 - 9 - 10 - 9 - 8 - 6 - 5 - - - #7, - - - 1 - - - - - . .', M = '1 - 3 - 5 - 4 3 4 - - - 1 - - - 3 - 5 - 8 - 7 5 6 - - - - - 5 4 3 - - - 6 - 5 - 4 - - - 2 - - - 5 - 4 - #7, - 2 - 1 - - - - - . .', V = [-5, -1, 2];
      p.mel('choir', 12, L, 0.1, { w: 0.25, a: 0.14 }); p.mel('choir', 0, L, 0.05, { w: 0.6, a: 0.14 }); p.mel('horn', 0, M, 0.12, { b: 0.7, a: 0.04 }, 32); p.mel('flute', 12, M, 0.06, null, 32);
      [1, 3, 4, 6, 1, 6, V, 1, 1, 4, 1, 6, 6, 4, V, 1].forEach((d, i) => { const c = Array.isArray(d) ? d : p.tri(d), t = i * 4, r = c[0] - 24 + (c[0] < 0 ? 12 : 0); [0, 0.5, 1.5, 2, 2.5, 3.5].forEach((q, j) => p.ch('bass', t + q, 0.45, [r + (j === 2 || j === 5 ? 12 : 0)], j ? 0.16 : 0.22)); [0, 1, 2, 1, 0, 1, 2, 1].forEach((k, j) => p.ch('pluck', t + j / 2, 0.7, [c[k]], j % 4 ? 0.06 : 0.09)); });
      for (const t of [0, 32]) p.ch('crash', t, 4, [0], 0.09); p.dr('kick', 'X.......X..x....'.repeat(16), 0.55); p.dr('snare', ('....X.......X...'.repeat(7) + '....X..x..x.XxXx').repeat(2), 0.42); p.dr('hat', 'x.x.x.x.x.x.x.x.'.repeat(16), 0.6); } },
  };
  for (const k in SC) SC[k].name = k;
  // written out once, when it is first wanted: [[second, (E, second, out) => ..], ...]
  function score(sp) { if (sp.ev) return sp.ev; const b = 60 / sp.bpm, R = rng(hash(sp.name)), ev = [], K = sp.key || KEY, bar = sp.six ? 3 : 4, put = (t, f, m) => ev.push([Math.max(0, t * b + (t > 0 ? (R() - 0.5) * 0.01 : 0)), f, m]);
    const note = (ins, t, m, d, v, o) => { v *= 0.92 + R() * 0.16; put(t, (E, q, out) => INST[ins](E, q, mtof(m), d * b, v, out, o || undefined), [ins, m, d * b]); };
    sp.write({ mel: (ins, oct, str, v, o, at = 0) => { for (const e of parseBar(K, str)) note(ins, at + e.slot / 2, e.midi + oct, e.len / 2 * 0.97, v * (e.slot % bar ? 0.9 : 1), o); }, tri: (d) => triad(K, d).map((m) => m - K.root), ch: (ins, t, d, L, v, o) => { if (ins === 'choir') put(t, (E, q, out) => INST.choir(E, q, L.map((m) => mtof(K.root + m)), d * b, v, out, o), [ins, L.map((m) => K.root + m), d * b]); else for (const m of L) note(ins, t, K.root + m, d, v, o); },
      dr: (k, str, v) => { for (let i = 0; i < str.length; i++) { const x = vel(str[i]) * v; if (x) put(i / 4, (E, q, out) => DRUM[k](E, q, x, out), [k]); } }, hit: (k, L, v) => { for (const t of L) put(t, (E, q, out) => DRUM[k](E, q, v, out), [k]); } });
    return (sp.ev = ev.sort((x, y) => x[0] - y[0])); }
  // what of it comes before the moment `until`; now: what lies further back than this moment is let go
  function pump(E, inst, until, now) { for (;;) { if (inst.i >= inst.ev.length) { if (inst.fading) return; inst.start += inst.len; inst.i = 0; } const e = inst.ev[inst.i], t = inst.start + e[0]; if (t >= until || (inst.fading && t > inst.endAt)) return; inst.i++; if (t > now - 0.08 && !(E.live && muted)) try { e[1](E, Math.max(now, t), inst.bus); } catch (q) { /* one note less */ } } }

  // ---------- scheduling ----------
  function startTrack(E, name, t, fade) {
    if (SC[name]) { const sp = SC[name], c = E.ctx, bus = c.createGain(), sg = c.createGain(); bus.gain.value = sp.gain || 1; sg.gain.value = sp.rev || 0.5; bus.connect(E.master); bus.connect(sg); sg.connect(E.send); // (a picture that stays longer than its music, on a slow device: its last chord and its drone hold on a while, and then it is heard again)
      const inst = { name, sp, bus, sg, ev: score(sp), i: 0, t0: t, start: t, len: sp.len * 60 / sp.bpm + (sp.loop ? 0 : 2.2), barDur: 7, fading: false, endAt: 0 }; E.insts.push(inst); return inst; }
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
    if (!E || E.ctx.state === 'suspended') return; const now = E.ctx.currentTime; if (!muted) writeDown(E);
    for (const inst of E.insts) {
      if (inst.ev) { pump(E, inst, now + LOOK, now); continue; }
      if (muted) { inst.nextBar = Math.max(inst.nextBar, now + 0.1); continue; }
      while (inst.nextBar < now + LOOK && !(inst.fading && inst.nextBar > inst.endAt)) {
        if (inst.nextBar < now - 0.05) inst.nextBar = now + 0.05;
        try { scheduleBar(E, inst); } catch (e) {}
        inst.nextBar += inst.barDur; inst.bar++;
      }
    }
    E.insts = E.insts.filter((i) => { if (i.fading && now > i.endAt + i.barDur + 2) { try { i.bus.disconnect(); i.sg.disconnect(); } catch (e) {} return false; } return true; });
  }
  // (switched off, the whole context goes to sleep once it has faded out; switched on again it goes on where it was)
  const silent = () => muted || vol <= 0; let restT = 0; const rest = () => { clearTimeout(restT); if (silent()) restT = setTimeout(() => { if (E && silent() && E.ctx.state === 'running') try { E.ctx.suspend(); } catch (e) { /* then it plays on, unheard */ } }, 700); else G.Sound.wake(true); };
  function applyMaster() { if (!E) return; const g = E.master.gain, t = E.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(muted ? 0 : loud() * duckF, t + 0.4); }
  function go(name) {
    if (!E) return; const t = E.ctx.currentTime;
    if (cur && cur.name === name && !cur.fading) return;
    // (from one of the story's pictures to the next: a short overlap; and leafed through quickly, only the one it comes to rest on starts)
    const sc = SC[name], wait = cur && cur.ev && cur.t0 > t + 0.05, out = wait ? 0.12 : sc ? sc.over || CUT : FADE, on = sc && cur && cur.ev && !sc.over ? (wait ? cur.t0 : Math.max(t + 0.03, cur.t0 + 0.6)) : t + (sc ? 0.03 : 0.05);
    if (cur) { cur.fading = true; cur.endAt = t + out; const g = cur.bus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + out); }
    cur = name && (TR[name] || sc) ? startTrack(E, name, on, FADE) : null;
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!E) return; try { if (document.hidden) E.ctx.suspend(); else if (!silent()) E.ctx.resume(); } catch (e) {} });

  // (a new context, js/sound.js: the same track goes on from the bar it was in)
  G.Sound.add({ name: 'music', calm: true, off: silent, ctx: () => E && E.ctx, make: (c) => { const old = cur, t0 = old && old.ev && E ? E.ctx.currentTime - old.start : 0; E = makeEngine(c, true); cur = null; if (!timer) timer = setInterval(tick, 50); if (want) go(want); if (cur && old && old.name === cur.name) { if (old.ev) cur.start = c.currentTime + 0.03 - Math.max(0, t0 % old.len); else cur.bar = old.bar; } } });

  return {
    TRACKS: Object.keys(TR).concat(Object.keys(SC)),
    unlock() { G.Sound.wake(true); },
    setTrack(name) { want = name || null; try { go(want); } catch (e) {} },
    get track() { return want; },
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem(LS, muted ? '1' : '0'); } catch (e) {} applyMaster(); rest(); G.Sound.look(); },
    get volume() { return vol; }, set volume(v) { const was = silent(); vol = Math.max(0, Math.min(0.35, v)); applyMaster(); if (was !== silent()) rest(); G.Sound.look(); try { localStorage.setItem('warcamp_music_vol', String(vol)); } catch (e) {} }, // capped: above ~0.35 the mix can clip
    duck(on) { duckF = on ? 0.5 : 1; applyMaster(); },
    get _book() { return { notes: Book.notes.size, sheets: Book.sheets.length, mb: +(Book.bytes / 1048576).toFixed(1), live: Book.live, read: Book.read, on: Book.on }; }, _useBook(v) { Book.on = v; },
    _notes: (n) => score(SC[n]).map((e) => [+e[0].toFixed(2), ...e[2]]), // (testing)
    _renderOffline(name, seconds = 8, volume) {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; const sr = 44100;
      const ctx = new OAC(2, Math.ceil(sr * seconds), sr), Eo = makeEngine(ctx, false);
      if (volume != null) Eo.master.gain.value = volume;
      if (Array.isArray(name)) { let c0 = null; name.forEach(([t, n], k) => { const sc = SC[n], out = sc ? sc.over || CUT : FADE, end = name[k + 1] ? name[k + 1][0] : seconds; if (c0) { c0.bus.gain.setValueAtTime(1, t); c0.bus.gain.linearRampToValueAtTime(0, t + out); } // (testing: [[second, track], ...], as setTrack would do it)
          c0 = startTrack(Eo, n, t + 0.03, k ? FADE : 0); if (c0.ev) pump(Eo, c0, end + 0.1, 0); else while (c0.nextBar < Math.min(seconds, end + FADE)) { scheduleBar(Eo, c0); c0.nextBar += c0.barDur; c0.bar++; } }); return ctx.startRendering(); }
      const inst = startTrack(Eo, name, 0, 0); if (inst.ev) { pump(Eo, inst, seconds, 0); return ctx.startRendering(); }
      while (inst.nextBar < seconds) { scheduleBar(Eo, inst); inst.nextBar += inst.barDur; inst.bar++; }
      return ctx.startRendering();
    },
  };
})();
