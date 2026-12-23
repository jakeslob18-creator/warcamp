// ===== voice.js: character babble ("simlish") for the NPCs who talk =====================================================
// Synthesized on the fly (no audio files): each syllable is a short pitched burst (oscillators through two vowel formant
// filters, picked from the real vowels of the line) with a consonant tick of filtered noise in front. Every character has
// its own voice: pitch, range, speed, timbre, rasp, growl, reverb. The same line always sounds the same (seeded by its text).
//   G.Voice.say(id, text, { cps })   speak a line now; cps = the bubble's typewriter speed when the text types out
//   G.Voice.line(id, text)           speak the quoted part of a text once (safe to call every frame from a draw)
//   G.Voice.laugh(id, kind, after)   a giggle / cackle (after: start when the current line ends)
//   G.Voice.bark(id, word)           a quick shout in battle (rate limited)
//   G.Voice.stop()                   cut whatever is being said (also on every scene change and on mute)
// One voice at a time: a new line cuts the old one. Routed through the SFX bus, so the sound settings and mute apply.
G.Voice = (() => {
  // ---- the cast. f: base pitch (Hz), rng: pitch spread (semitones), cps: speaking speed (letters a second) for lines that
  // aren't typed out, w: waveform(s), fm: formant shift (small heads > 1), q: formant sharpness, nasal / rasp / breath 0..1,
  // glide: pitch slide into each syllable (semitones), sing: sing-song alternation, vib: vibrato (semitones), growl: AM rate,
  // verb: reverb wet, vol (levelled so every voice sits at about the same loudness, quietly under the music), gap: silence between syllables (fraction), fall: how far a sentence sinks (semitones)
  const CAST = {
    goblin: { f: 470, rng: 4, cps: 24, w: ['square', 'sawtooth'], fm: 1.32, q: 7, nasal: 0.8, rasp: 0.1, glide: 1.5, vib: 0.3, vol: 0.35, gap: 0.18, fall: 1.5 }, // Snik: high, quick, nasal chatter
    goblinElite: { f: 400, rng: 3, cps: 17, w: ['square', 'triangle'], fm: 1.25, q: 8, nasal: 0.45, rasp: 0.05, glide: 2.5, sing: 1.2, vib: 0.5, vol: 0.3, gap: 0.22, fall: 2 }, // the posh Snik: slower, rounder
    oldGoblin: { f: 360, rng: 4, cps: 15, w: ['sawtooth', 'square'], fm: 1.2, q: 6, nasal: 0.6, rasp: 0.45, breath: 0.2, glide: 1, vib: 0.9, vol: 0.44, gap: 0.2, fall: 2.5 }, // Grizzlebeard: cracked and wheezy
    trickster: { f: 285, rng: 6, cps: 15, w: ['triangle', 'square'], fm: 1.08, q: 9, nasal: 0.25, glide: 4, sing: 3, vib: 0.4, vol: 0.48, gap: 0.16, fall: 1 }, // sly, sliding, sing-song
    healer: { f: 300, rng: 3, cps: 13, w: ['sine', 'triangle'], fm: 1.15, q: 7, breath: 0.25, glide: 1.5, sing: 0.8, vib: 0.35, vol: 0.5, gap: 0.24, fall: 1.5 }, // Sister Maren: soft and warm
    soldier: { f: 175, rng: 2.5, cps: 12, w: ['sawtooth', 'triangle'], fm: 0.98, q: 6, rasp: 0.25, breath: 0.15, glide: 0.5, vib: 0.2, vol: 0.99, gap: 0.24, fall: 3.5 }, // the deserter: tired, sinking
    ferryman: { f: 128, rng: 3, cps: 10, w: ['sawtooth', 'triangle'], fm: 0.92, q: 5, rasp: 0.7, breath: 0.3, glide: 0.5, vib: 1.4, vol: 0.9, gap: 0.28, fall: 3 }, // old, slow and gravelly
    dwarf: { f: 150, rng: 4, cps: 16, w: ['square', 'sawtooth'], fm: 0.9, q: 6, rasp: 0.3, glide: 1, vib: 0.3, vol: 0.76, gap: 0.14, fall: 1 }, // Borin: deep, loud, boisterous
    trader: { f: 230, rng: 4, cps: 14, w: ['triangle', 'sawtooth'], fm: 1.04, q: 8, nasal: 0.5, glide: 2.5, sing: 1.6, vib: 0.7, vol: 0.29, gap: 0.2, fall: 1.5 }, // Mirza: smooth salesman's lilt
    miasmar: { f: 96, rng: 3, cps: 6, w: ['sawtooth', 'triangle'], fm: 0.86, q: 7, nasal: 0.35, rasp: 0.85, breath: 0.45, growl: 17, verb: 0.6, glide: -2, vib: 1.1, vol: 1.25, gap: 0.2, fall: 3 }, // a dry, buzzing rasp behind a mask, echoing
    pirate: { f: 165, rng: 3, cps: 14, w: ['sawtooth', 'square'], fm: 0.96, q: 6, rasp: 0.4, glide: 1, vol: 0.63, gap: 0.12, fall: 1 },
    pirateCaptain: { f: 120, rng: 3, cps: 12, w: ['sawtooth', 'square'], fm: 0.9, q: 6, rasp: 0.5, glide: 1, verb: 0.15, vol: 0.84, gap: 0.1, fall: 1 },
    merfolk: { f: 240, rng: 4, cps: 14, w: ['sine', 'triangle'], fm: 1.1, q: 10, breath: 0.2, glide: 3, sing: 2, vib: 1.6, vol: 0.24, gap: 0.16, fall: 1 }, // burbling
  };
  const VOW = { a: [800, 1200], e: [500, 1850], i: [320, 2300], o: [520, 900], u: [360, 820], y: [330, 2100] };
  const isV = (ch) => 'aeiouy'.includes(ch);
  const FRIC = 'sfhzvxjc', PLOS = 'ptkbdgq';
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { let s = seed || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return ((s >>> 8) & 0xffff) / 0x10000; }; };

  // ---- a line of text -> syllables with start times, vowels, consonant onsets, sentence position, emphasis ----
  function plan(text, P, cps) {
    const typed = !!cps, rate = cps || P.cps, out = []; let t = 0, i = 0;
    const s = String(text), wordAt = (j) => { let a = j, b = j; while (a > 0 && /[A-Za-z']/.test(s[a - 1])) a--; while (b < s.length && /[A-Za-z']/.test(s[b])) b++; return s.slice(a, b); };
    while (i < s.length) {
      const ch = s[i].toLowerCase();
      if (/[a-z0-9]/.test(ch)) { // a syllable: optional consonants, then a vowel group (or a digit / bare consonant cluster)
        const t0 = t; let cons = ''; while (i < s.length && /[a-z]/i.test(s[i]) && !isV(s[i].toLowerCase())) { cons += s[i].toLowerCase(); i++; t += 1 / rate; if (cons.length >= 3) break; }
        let vow = ''; while (i < s.length && isV(s[i].toLowerCase())) { vow += s[i].toLowerCase(); i++; t += 1 / rate; }
        let tail = 0; while (i < s.length && /[a-z]/i.test(s[i]) && !isV(s[i].toLowerCase()) && !(i + 1 < s.length && isV(s[i + 1].toLowerCase()))) { i++; t += 1 / rate; tail++; }
        if (!vow && /[0-9]/.test(ch)) { vow = 'a'; i++; t += 1 / rate; }
        if (!vow && !cons) { i++; t += 1 / rate; continue; }
        const w = wordAt(i - 1); out.push({ t: t0, d: Math.max(0.045, (t - t0) * (1 - P.gap)), v: (vow || 'u')[0], c: cons[0] || '', caps: w.length > 1 && /[A-Z]/.test(w) && w === w.toUpperCase() });
        continue;
      }
      i++; t += 1 / rate;
      if (!typed) { if (ch === ',' || ch === ';' || ch === ':') t += 0.12; else if ('.!?'.includes(ch)) t += 0.24; else if (ch === '-') t += 0.05; } // a typed bubble keeps its own pace
    }
    // sentence shape: which syllables end a sentence, and with what mark
    const words = s.replace(/([.!?])\s+/g, '$1\n').split('\n'); let k = 0; // (no look-behind: older Safaris can't read it, and would drop this whole file)
    words.forEach((sent, wi) => { const n = (sent.match(/[aeiouy0-9]+/gi) || []).length || 0, mk = (sent.match(/[.!?]+\s*$/) || [''])[0].trim();
      for (let j = 0; j < n && k < out.length; j++, k++) { out[k].pos = n > 1 ? j / (n - 1) : 1; out[k].mark = mk.includes('?') ? '?' : mk.includes('!') ? '!' : ''; out[k].last = j >= n - 2; out[k].sent = wi; } });
    for (; k < out.length; k++) { out[k].pos = 1; out[k].mark = ''; }
    return { syl: out, dur: t };
  }

  // ---- the sound ----
  let line = null, lastKey = '', lastBark = 0, verbIR = null;
  const live = () => (G.Sfx && G.Sfx.ctx) || null;
  const allowed = () => G.Sfx && !G.Sfx.muted && G.Sfx.volume > 0 && !G.Sfx.quiet;
  function impulse(ctx) { // a 2.2 s dark hall for the final bosses
    const n = Math.floor(ctx.sampleRate * 2.2), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; const r = rng(77 + ch); for (let i = 0; i < n; i++) { lp += ((r() * 2 - 1) - lp) * 0.35; d[i] = lp * Math.pow(1 - i / n, 2.6); } }
    return b;
  }
  let noiseBuf = null;
  const noise = (ctx) => { if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf; const n = ctx.sampleRate, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = rng(9); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; return (noiseBuf = b); };

  // build one line's audio on ctx into dest, starting at t0. Returns { gain, nodes, end, n }
  function render(ctx, dest, id, text, o = {}) {
    const P = CAST[id] || CAST.goblin, pl = plan(text, P, o.cps), R = rng(hash(id + '|' + text));
    const g = ctx.createGain(); g.gain.value = 0.2 * (P.vol || 1) * (o.vol == null ? 1 : o.vol);
    let out = g;
    if (P.verb) { // reverb send: dry + wet
      const cv = ctx.createConvolver(); if (!verbIR || verbIR.sampleRate !== ctx.sampleRate) verbIR = impulse(ctx); cv.buffer = verbIR;
      const wet = ctx.createGain(); wet.gain.value = P.verb; g.connect(cv); cv.connect(wet); wet.connect(dest); }
    out.connect(dest);
    const nodes = [], t0 = o.t0 != null ? o.t0 : ctx.currentTime + 0.02, fm = P.fm || 1;
    let peak = 0;
    pl.syl.forEach((sy, k) => {
      const t = t0 + sy.t, d = Math.min(0.32, sy.d);
      // pitch: seeded scatter, sing-song alternation, a sentence that sinks, a question that rises, a shout that lifts
      let semi = (R() * 2 - 1) * P.rng + (P.sing ? (k % 2 ? 1 : -1) * P.sing : 0) - (P.fall || 0) * (sy.pos || 0);
      if (sy.mark === '?' && sy.last) semi += 5 + (sy.pos || 0) * 2; if (sy.mark === '!') semi += 2; if (sy.caps) semi += 1.5;
      const f = P.f * Math.pow(2, semi / 12), fStart = f * Math.pow(2, (P.glide || 0) * (R() * 0.6 + 0.4) / 12);
      const loud = (sy.mark === '!' ? 1.35 : 1) * (sy.caps ? 1.15 : 1) * (0.85 + R() * 0.3);
      const vg = ctx.createGain(); vg.gain.setValueAtTime(0.0001, t); vg.gain.linearRampToValueAtTime(loud, t + Math.min(0.018, d * 0.3)); vg.gain.setValueAtTime(loud * 0.85, t + d * 0.6); vg.gain.exponentialRampToValueAtTime(0.0001, t + d);
      // source: one or two oscillators (a little detuned), with vibrato and optional growl (amplitude wobble)
      const [F1, F2] = VOW[sy.v] || VOW.a, bp1 = ctx.createBiquadFilter(), bp2 = ctx.createBiquadFilter(); bp1.type = bp2.type = 'bandpass';
      bp1.frequency.value = F1 * fm; bp2.frequency.value = F2 * fm; bp1.Q.value = P.q * 0.6; bp2.Q.value = P.q;
      const mix = ctx.createGain(); mix.gain.value = 1; const b2g = ctx.createGain(); b2g.gain.value = 0.7; const dry = ctx.createGain(); dry.gain.value = 0.12;
      mix.connect(bp1); mix.connect(bp2); bp2.connect(b2g); mix.connect(dry);
      let tail = ctx.createGain(); tail.gain.value = 3.2; bp1.connect(tail); b2g.connect(tail); dry.connect(tail);
      if (P.nasal) { const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1150 * fm; pk.Q.value = 3; pk.gain.value = 9 * P.nasal; tail.connect(pk); tail = pk; }
      tail.connect(vg); vg.connect(g);
      (P.w || ['square']).forEach((type, wi) => {
        const osc = ctx.createOscillator(); osc.type = type; const of = wi ? 1.006 : 1;
        osc.frequency.setValueAtTime(fStart * of, t); osc.frequency.exponentialRampToValueAtTime(Math.max(30, f * of), t + Math.min(0.07, d * 0.5));
        if (P.vib) { const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.5 + R() * 1.5; lg.gain.value = f * (Math.pow(2, P.vib / 12) - 1); lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); lfo.stop(t + d + 0.02); nodes.push(lfo); }
        const og = ctx.createGain(); og.gain.value = wi ? 0.45 : 0.7; osc.connect(og);
        if (P.growl) { const am = ctx.createGain(), lfo = ctx.createOscillator(), dep = ctx.createGain(); am.gain.value = 0.6; lfo.frequency.value = P.growl; dep.gain.value = 0.4; lfo.connect(dep); dep.connect(am.gain); og.connect(am); am.connect(mix); lfo.start(t); lfo.stop(t + d + 0.02); nodes.push(lfo); }
        else og.connect(mix);
        osc.start(t); osc.stop(t + d + 0.02); nodes.push(osc);
      });
      // rasp / breath: noise through the vowel's upper formant under the tone
      if (P.rasp || P.breath) { const ns = ctx.createBufferSource(); ns.buffer = noise(ctx); const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = (P.breath ? 2600 : F2) * fm; nf.Q.value = 1.2;
        const ng = ctx.createGain(); ng.gain.value = (P.rasp || 0) * 0.5 + (P.breath || 0) * 0.35; ns.connect(nf); nf.connect(ng); ng.connect(vg); ns.start(t, R() * 0.5); ns.stop(t + d + 0.02); nodes.push(ns); }
      // the consonant in front: a hiss for fricatives, a click for plosives, nothing for the soft ones (m, n, l, r, w)
      if (sy.c && (FRIC.includes(sy.c) || PLOS.includes(sy.c))) { const fr = FRIC.includes(sy.c), cd = fr ? 0.045 : 0.012, ct = Math.max(t0, t - cd * 0.6);
        const ns = ctx.createBufferSource(); ns.buffer = noise(ctx); const nf = ctx.createBiquadFilter(); nf.type = fr ? 'highpass' : 'bandpass'; nf.frequency.value = (fr ? (sy.c === 's' || sy.c === 'z' ? 4800 : 2600) : 1800) * Math.sqrt(fm); nf.Q.value = 0.9;
        const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, ct); ng.gain.linearRampToValueAtTime(fr ? 0.35 : 0.6, ct + 0.003); ng.gain.exponentialRampToValueAtTime(0.0001, ct + cd);
        ns.connect(nf); nf.connect(ng); ng.connect(g); ns.start(ct, R() * 0.5); ns.stop(ct + cd + 0.01); nodes.push(ns); }
      peak = Math.max(peak, t + d);
    });
    return { gain: g, nodes, end: Math.max(peak, t0 + 0.05) + (P.verb ? 1.6 : 0.05), n: pl.syl.length, P };
  }

  // laughs: a run of short "he"s; kind 'giggle' (descending titter) or 'cackle' (sharper, see-sawing, longer)
  const laughText = (kind) => (kind === 'cackle' ? 'Ah hah hah ha ha haa!' : 'Hee hee hehe heh.');
  function cut(fadeT = 0.04) { if (!line) return; const L = line; line = null; try { const ctx = L.ctx, t = ctx.currentTime; L.gain.gain.cancelScheduledValues(t); L.gain.gain.setValueAtTime(L.gain.gain.value, t); L.gain.gain.linearRampToValueAtTime(0.0001, t + fadeT); setTimeout(() => { L.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }); try { L.gain.disconnect(); } catch (e) {} }, (fadeT + 0.05) * 1000); } catch (e) {} }

  const V = {
    cast: CAST, log: [], plan: (text, id, cps) => plan(text, CAST[id] || CAST.goblin, cps),
    get speaking() { const ctx = live(); return !!(line && ctx && ctx.currentTime < line.end); },
    get current() { return line ? { id: line.id, text: line.text, end: line.end } : null; },
    say(id, text, o = {}) {
      text = String(text || '').trim(); if (!text) return 0;
      const entry = { id, text, n: 0, at: performance.now(), cps: o.cps || null, kind: o.kind || 'line', played: false };
      V.log.push(entry); if (V.log.length > 200) V.log.shift();
      if (!allowed()) return 0; const ctx = live(); if (!ctx || !G.Sfx.out) return 0;
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      const t0 = o.after && line ? Math.max(ctx.currentTime + 0.02, line.end - (line.P.verb ? 1.4 : 0) + 0.06) : ctx.currentTime + 0.02;
      if (!o.after) cut(); else if (line) { const keep = line; line = null; setTimeout(() => { try { keep.gain.disconnect(); } catch (e) {} }, Math.max(0, (keep.end - ctx.currentTime) * 1000 + 300)); }
      try { const r = render(ctx, G.Sfx.out, id, text, { cps: o.cps, vol: o.vol, t0 }); line = Object.assign(r, { ctx, id, text }); entry.n = r.n; entry.played = true; return r.end - ctx.currentTime; } catch (e) { return 0; }
    },
    // the quoted words of a text, spoken once (repeat calls with the same words are ignored until something else is said)
    line(id, text) {
      if (!id || !text) return; const q = V.spoken(text); if (!q) return;
      const key = id + '|' + q; if (key === lastKey) return; lastKey = key; V.say(id, q);
    },
    spoken(text) { const m = String(text).match(/"([^"]+)"/g); return m ? m.map((x) => x.slice(1, -1)).join(' ') : ''; },
    laugh(id, kind = 'giggle', after = false) { lastKey = id + '|laugh|' + Math.random(); return V.say(id, laughText(kind), { after, kind: 'laugh', vol: kind === 'cackle' ? 1.1 : 0.95 }); },
    bark(id, word) { const now = performance.now(); if (now - lastBark < 700) return; lastBark = now; V.say(id, word, { kind: 'bark', vol: 0.8 }); },
    stop() { lastKey = ''; cut(); },
    reset() { lastKey = ''; },
    // tests: render a line offline -> Promise<AudioBuffer>
    _render(id, text, o = {}) {
      const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, P = CAST[id] || CAST.goblin, pl = plan(String(text), P, o.cps);
      const secs = pl.dur + (P.verb ? 2.4 : 0.6), ctx = new C(1, Math.ceil(44100 * secs), 44100), m = ctx.createGain(); m.gain.value = 1; m.connect(ctx.destination);
      render(ctx, m, id, text, { cps: o.cps, t0: 0.02 }); return ctx.startRendering();
    },
  };
  // scene changes and muting cut the voice
  if (G.go) { const go0 = G.go; G.go = (s) => { V.stop(); return go0(s); }; }
  if (G.Sfx && G.Sfx.toggle) { const t0 = G.Sfx.toggle.bind(G.Sfx); G.Sfx.toggle = () => { t0(); if (G.Sfx.muted) V.stop(); }; }
  return V;
})();
