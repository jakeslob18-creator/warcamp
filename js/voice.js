// ===== voice.js: character babble ("simlish") for the NPCs who talk =====================================================
// Synthesized on the fly (no audio files): each syllable is a short pitched burst (oscillators through two vowel formant
// filters, picked from the real vowels of the line) with a consonant tick of filtered noise in front. Every character has
// its own voice: pitch, range, speed, timbre, rasp, growl, reverb. The same line always sounds the same (seeded by its text).
//   G.Voice.say(id, text, { cps })   speak a line now; cps = the bubble's typewriter speed when the text types out
//   G.Voice.line(id, text)           speak the quoted part of a text once (safe to call every frame from a draw)
//   G.Voice.laugh(id, kind, after)   a giggle / cackle (after: start when the current line ends)
//   G.Voice.bark(id, word)           a quick shout in battle (rate limited)
//   G.Voice.fight                    the final bosses' own voices and lines (below): ready / tick / boss, called by js/finalboss.js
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
    orcDice: { f: 112, rng: 4, cps: 13, w: ['sawtooth', 'square'], fm: 0.84, q: 5, rasp: 0.6, growl: 21, glide: 0.8, vib: 0.2, vol: 0.86, gap: 0.14, fall: 2 }, // Gorzug, who throws the bones: deep, loud and rough
    trickster: { f: 285, rng: 6, cps: 15, w: ['triangle', 'square'], fm: 1.08, q: 9, nasal: 0.25, glide: 4, sing: 3, vib: 0.4, vol: 0.48, gap: 0.16, fall: 1 }, // sly, sliding, sing-song
    healer: { f: 300, rng: 3, cps: 13, w: ['sine', 'triangle'], fm: 1.15, q: 7, breath: 0.25, glide: 1.5, sing: 0.8, vib: 0.35, vol: 0.5, gap: 0.24, fall: 1.5 }, // Sister Maren: soft and warm
    nan: { f: 215, rng: 4, cps: 12, w: ['triangle', 'square'], fm: 1.2, q: 7, nasal: 0.35, rasp: 0.2, breath: 0.2, glide: 2, sing: 1.2, vib: 0.8, vol: 0.5, gap: 0.24, fall: 1.5 }, // Nan Puffcap, the healer under the earth: old, warm, through the nose
    marrow: { f: 196, rng: 2.5, cps: 9, w: ['triangle', 'sawtooth'], fm: 1.1, q: 9, rasp: 0.55, breath: 0.5, verb: 0.45, glide: -2, vib: 1, vol: 0.6, gap: 0.32, fall: 3 }, // Sister Marrow, the healer of the underworld: the same kind voice, with nothing behind it
    soldier: { f: 175, rng: 2.5, cps: 12, w: ['sawtooth', 'triangle'], fm: 0.98, q: 6, rasp: 0.25, breath: 0.15, glide: 0.5, vib: 0.2, vol: 0.99, gap: 0.24, fall: 3.5 }, // the deserter: tired, sinking
    ferryman: { f: 128, rng: 3, cps: 10, w: ['sawtooth', 'triangle'], fm: 0.92, q: 5, rasp: 0.7, breath: 0.3, glide: 0.5, vib: 1.4, vol: 0.9, gap: 0.28, fall: 3 }, // old, slow and gravelly
    dwarf: { f: 150, rng: 4, cps: 16, w: ['square', 'sawtooth'], fm: 0.9, q: 6, rasp: 0.3, glide: 1, vib: 0.3, vol: 0.76, gap: 0.14, fall: 1 }, // Borin: deep, loud, boisterous
    trader: { f: 230, rng: 4, cps: 14, w: ['triangle', 'sawtooth'], fm: 1.04, q: 8, nasal: 0.5, glide: 2.5, sing: 1.6, vib: 0.7, vol: 0.29, gap: 0.2, fall: 1.5 }, // Mirza: smooth salesman's lilt
    // the ones who sit there in World 2 and 3 (js/eventart_gob.js, _trick, _dwarf, _trader, _dice: say.<event>[world].voice)
    palecap: { f: 335, rng: 3, cps: 11, w: ['triangle', 'sawtooth'], fm: 1.3, q: 8, nasal: 0.7, rasp: 0.25, breath: 0.55, verb: 0.14, glide: 1.5, vib: 1.5, vol: 0.7, gap: 0.27, fall: 2.5 }, // Old Palecap: thin and breathy, he has not had to speak up for years
    hollowgrin: { f: 300, rng: 3.5, cps: 12, w: ['sawtooth', 'triangle'], fm: 1.14, q: 10, rasp: 0.8, breath: 0.35, growl: 12, verb: 0.35, glide: -1.5, vib: 0.5, vol: 0.86, gap: 0.26, fall: 3 }, // Old Hollowgrin: Grizzlebeard's wheeze with the throat gone: it rattles
    jester: { f: 258, rng: 5, cps: 13, w: ['triangle', 'square'], fm: 1, q: 11, nasal: 0.75, glide: 5, sing: 4, vib: 0.5, verb: 0.2, vol: 0.3, gap: 0.2, fall: 1 }, // the Masked Jester: up and down the scale, and all of it from behind a mask
    croupier: { f: 134, rng: 2.5, cps: 11, w: ['sawtooth', 'triangle'], fm: 0.98, q: 10, rasp: 0.45, growl: 25, verb: 0.3, glide: -2.5, sing: 1.4, vib: 0.3, vol: 1.75, gap: 0.24, fall: 2.5 }, // the Croupier: smooth, low and polite, with a rattle of teeth in it
    odrun: { f: 118, rng: 4, cps: 14, w: ['square', 'sawtooth'], fm: 0.82, q: 6, rasp: 0.35, verb: 0.2, glide: 1, vib: 0.3, vol: 0.76, gap: 0.15, fall: 1 }, // Odrun: deeper than Borin and as loud; the cave says it after him
    ragni: { f: 146, rng: 4, cps: 13, w: ['sawtooth', 'square'], fm: 0.94, q: 10, rasp: 0.75, breath: 0.25, growl: 16, verb: 0.38, glide: -1, vib: 0.3, vol: 1.15, gap: 0.19, fall: 1.5 }, // Ragni: bellowing through an empty barrel of ribs
    ossla: { f: 236, rng: 3, cps: 11, w: ['sawtooth', 'triangle'], fm: 1.22, q: 8, nasal: 0.65, rasp: 0.45, breath: 0.1, verb: 0.1, glide: 1, sing: 0.6, vib: 1.6, vol: 0.68, gap: 0.27, fall: 2.5 }, // Ossla: an old woman, dry and a little shaky, who has weighed better offers
    mortmain: { f: 122, rng: 1.3, cps: 9, w: ['sawtooth', 'triangle'], fm: 1.04, q: 11, nasal: 0.5, rasp: 0.4, breath: 0.5, verb: 0.35, glide: -1, vib: 0.2, vol: 1.1, gap: 0.31, fall: 2 }, // Mortmain: reads it out as he would a will, on one note, all dust
    grund: { f: 70, rng: 2.5, cps: 8, w: ['sawtooth', 'square'], fm: 0.68, q: 4.5, rasp: 0.6, growl: 11, verb: 0.25, glide: -0.8, vib: 0.2, vol: 0.86, gap: 0.2, fall: 2 }, // Grund: a boulder being rolled, slowly
    bazgur: { f: 94, rng: 3.5, cps: 11, w: ['sawtooth', 'square'], fm: 0.78, q: 5, rasp: 0.5, growl: 28, verb: 0.38, glide: -2.2, vib: 0.3, vol: 0.9, gap: 0.16, fall: 2.5 }, // Bazgur: lower than Gorzug, it burns, and it enjoys itself
    miasmar: { f: 96, rng: 3, cps: 6, w: ['sawtooth', 'triangle'], fm: 0.86, q: 7, nasal: 0.35, rasp: 0.85, breath: 0.45, growl: 17, verb: 0.6, glide: -2, vib: 1.1, vol: 1.25, gap: 0.2, fall: 3 }, // (the four final bosses: only heard if their real voices, THE FINAL BOSSES below, can't be made)
    vharzul: { f: 56, rng: 2, cps: 4.5, w: ['sawtooth', 'square'], fm: 0.62, q: 4, rasp: 0.75, growl: 24, verb: 0.45, glide: -2.5, vib: 0.2, vol: 1.4, gap: 0.14, fall: 3 },
    chainqueen: { f: 138, rng: 2.5, cps: 6, w: ['sawtooth', 'triangle'], fm: 1.02, q: 6, rasp: 0.32, growl: 19, breath: 0.22, verb: 0.55, glide: -2, vib: 0.35, vol: 1.1, gap: 0.14, fall: 2.5 },
    omvara: { f: 84, rng: 2.5, cps: 5, w: ['sawtooth', 'triangle'], fm: 0.8, q: 6, rasp: 0.4, growl: 13, breath: 0.35, verb: 0.7, glide: -1.5, vib: 0.5, vol: 1.2, gap: 0.16, fall: 3 },
    styxPirate: { f: 148, rng: 3.5, cps: 11, w: ['sawtooth', 'triangle'], fm: 0.94, q: 9, rasp: 0.75, breath: 0.45, glide: -2, vib: 0.9, verb: 0.35, vol: 0.62, gap: 0.2, fall: 2.5 }, // (the dead ones of the Styx: hollow, breathing water)
    styxCaptain: { f: 98, rng: 2.5, cps: 9, w: ['sawtooth', 'square'], fm: 0.84, q: 8, rasp: 0.8, breath: 0.4, growl: 15, glide: -2.5, vib: 0.7, verb: 0.5, vol: 0.85, gap: 0.16, fall: 3 },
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

  // ===================================================================================================================
  // THE FINAL BOSSES: a tongue of their own (made-up words like everybody else's, user 26 Dec; until then they spoke English), in their own voices
  // ===================================================================================================================
  // A small speech synthesizer of their own: every word of a line becomes one of its owner's tongue (gib below), as many syllables long and always the same, its sounds become a score of
  // moving mouth shapes (formants), and one or more THROATS sing that score: an uneven glottal pulse and breath through six
  // resonances, consonants as bursts and hisses in front. Over it whatever makes the voice its owner's (P): a swarm that hums
  // the words, an anvil under each stressed one, chains that ring along, a child half a beat late... then a hall.
  // Lines are worked out ahead by a helper thread, each into one stereo sound: the fight never waits, and speaking costs one node.
  // (All of it stands in one function that needs nothing but hash and rng: the helper thread is made from its text.)
  const SPEAKER = () => {
    const SR = 24000, STEP = 48; // (what they say lies below 10 kHz; mouths move every 2 ms)
    // the sounds, a letter each: [F1, F2, F3 (Hz, a grown man's), length (ms), kind, more]. Kinds: v vowel (more: where it glides
    // to), g glide, n nasal, s / z hiss without / with voice (more: [centre, sharpness, loudness]), p / b stop without / with voice (its burst), h breath
    const PH = {
      i: [280, 2250, 2900, 135, 'v'], I: [400, 1950, 2550, 100, 'v'], E: [540, 1800, 2500, 115, 'v'], a: [690, 1680, 2450, 150, 'v'], A: [750, 1120, 2450, 155, 'v'], O: [570, 860, 2450, 155, 'v'], U: [440, 1030, 2250, 105, 'v'], u: [310, 900, 2250, 140, 'v'],
      '^': [650, 1200, 2400, 115, 'v'], '@': [510, 1400, 2450, 65, 'v'], 3: [480, 1280, 1700, 125, 'v'], e: [510, 1850, 2500, 160, 'v', [330, 2200, 2750]], Y: [740, 1200, 2450, 185, 'v', [370, 2050, 2600]], W: [740, 1250, 2400, 185, 'v', [430, 920, 2300]], o: [540, 960, 2400, 165, 'v', [370, 780, 2300]],
      w: [300, 650, 2200, 70, 'g'], y: [280, 2250, 2950, 60, 'g'], r: [330, 1080, 1480, 70, 'g'], l: [360, 1050, 2700, 65, 'g'], m: [260, 1050, 2200, 80, 'n'], n: [260, 1600, 2500, 70, 'n'], N: [260, 2050, 2600, 85, 'n'],
      f: [320, 1050, 2250, 95, 's', [4200, 0.5, 0.16]], T: [320, 1350, 2550, 90, 's', [5200, 0.6, 0.14]], s: [320, 1700, 2600, 105, 's', [6200, 2, 0.42]], S: [320, 1850, 2500, 115, 's', [3000, 1.7, 0.5]],
      v: [280, 1050, 2250, 60, 'z', [4200, 0.5, 0.07]], D: [290, 1350, 2550, 48, 'z', [5200, 0.6, 0.05]], z: [280, 1700, 2600, 85, 'z', [6000, 2, 0.24]], Z: [280, 1850, 2500, 80, 'z', [3000, 1.7, 0.26]],
      p: [260, 850, 2200, 72, 'p', [900, 0.8, 0.5]], t: [260, 1750, 2650, 66, 'p', [4300, 1, 0.5]], k: [260, 1900, 2350, 72, 'p', [1900, 1.4, 0.6]], b: [230, 850, 2200, 60, 'b', [700, 0.8, 0.3]], d: [230, 1750, 2650, 52, 'b', [3600, 1, 0.3]], g: [230, 1900, 2350, 60, 'b', [1700, 1.3, 0.35]],
      h: [0, 0, 0, 85, 'h'],
    };
    // a word of theirs (c = ch, j = the g of forge; ' before the stressed vowel): as many syllables as the word in the bubble has, made of the sounds its owner likes (gib: beginnings, vowels, what may close a syllable). The same word is always the same. Laughter is laughter in any tongue
    const LAUGH = { hah: "h'A", heh: "h'E", huh: "h'^", hm: "hm'm" };
    const gib = (w, L) => { if (LAUGH[w]) return LAUGH[w]; const [on, vow, end] = L.map((q) => q.split(' ')), R = rng(hash(L[0] + w)), of = (q) => q[(R() * q.length) | 0], n = Math.max(1, (w.replace(/([^aeiouy])e$/, '$1').match(/[aeiouy]+/g) || []).length), small = n === 1 && w.length < 4, at = n > 2 && R() < 0.5 ? 1 : 0; let s = '';
      for (let i = 0; i < n; i++) s += of(on) + (i === at && !small ? "'" : '') + of(vow) + (small ? '' : i === n - 1 ? of(end) : R() < 0.3 ? of(end)[0] : ''); return s; };

    // a line -> its score: segments { t, d, f: [F1, F2, F3], av voice, ah breath, af hiss (fc, fq), nas, semi pitch, hit: a stressed vowel begins }
    function score(text, P, R) {
      const S = [], few = (String(text).match(/[aeiou]+/gi) || []).length < 3 ? 1.45 : 1, laugh = /^(\W*(heh|hah|huh|hm)\b\W*)+$/i.test(text); let t = P.lead || 0.12, words = [];
      const put = (ms, f, o) => { const q = Object.assign({ t, d: ms / 1000, f, av: 0, ah: 0, af: 0, fc: 3000, fq: 1, nas: 0, semi: null, dec: 0 }, o); S.push(q); t += q.d; return q; };
      const still = [500, 1450, 2450], gasp = (s, v) => { if (s > 0.05) { put(s * 1000 * 0.8, [430, 1350, 2350], { ah: v, dec: -1, gasp: 1 }); put(s * 1000 * 0.2, still, {}); } };
      gasp(P.gasp || 0, 0.5);
      const sent = String(text).toLowerCase().match(/[^.!?,]+[.!?,]*/g) || [];
      sent.forEach((q, si) => {
        const W = q.match(/[a-z']+/g); if (!W) return; const comma = /,$/.test(q.trim()), dots = /\.\.\./.test(q), ask = /\?/.test(q), snd = W.map((w) => gib(w, P.gib)), nV = snd.join('').replace(/[^iIEaAOUu^@3eYWo]/g, '').length + (laugh ? W.length : 0); let k = 0;
        const base = laugh ? 1.5 - si * 1.2 : -(P.fall || 2) * 0.35 * si; // (each phrase begins a little lower than the last)
        snd.forEach((w, wi) => { words.push({ t, w: W[wi] }); let st = 0; const L = [...w];
          L.forEach((c, i) => { if (c === "'") { st = 1; return; } const nx = L.slice(i + 1).find((x) => x !== "'"), nv = PH[nx] && PH[nx][0] ? PH[nx] : null;
            if (c === 'c' || c === 'j') { const v = c === 'j'; put((v ? 48 : 62) * P.cd, PH.d, { av: v ? 0.16 : 0 }); put(95 * P.cd, PH.S, { af: (v ? 0.34 : 0.55) * (P.hiss || 1), fc: 3000, fq: 1.7, av: v ? 0.35 : 0 }); return; }
            const p = PH[c]; if (!p) return; const x = p[5], loud = x && x[2] * (P.hiss || 1);
            if (p[4] === 'v') { const pos = nV > 1 ? k / (nV - 1) : 1, end = !L.slice(i + 1).some((y) => PH[y] && PH[y][4] === 'v') && wi === snd.length - 1; k++;
              const semi = base + (P.rise || 0) * (1 - pos) - (P.fall || 2) * pos + (st ? P.acc || 1.5 : 0) + (R() * 2 - 1) * (P.rng || 0.5) + (ask && end ? 3 : 0) - (laugh ? wi * (P.step || 1) : 0);
              const ms = laugh ? (P.ha || 150) : p[3] * P.vd * few * (st ? 1.25 : 0.82) * (end ? (comma ? 1.25 : 1.6) * (dots ? 1.25 : 1) : 1), av = (st ? 1 : 0.78) * (laugh ? 1 - wi * 0.07 : 1), o = { av, semi, hit: st && !laugh, vow: 1 };
              if (x) { put(ms * 0.55, p, o); put(ms * 0.45, x, { av: av * 0.92, semi: semi - (end ? P.drop || 2 : 0.4), dec: end ? 0.5 : 0 }); }
              else if (laugh) put(ms, p, Object.assign(o, { dec: 0.8 }));
              else if (end) { put(ms * 0.5, p, o); put(ms * 0.5, p, { av: av * 0.95, semi: semi - (P.drop || 2), dec: 0.55 }); }
              else put(ms, p, o);
              st = 0; }
            else if (p[4] === 'g') put(p[3] * P.cd, c === 'l' && !nv ? [430, 800, 2650] : p, { av: 0.72 });
            else if (p[4] === 'n') put(p[3] * P.cd * (laugh ? 2 : 1) * (i === L.length - 1 && wi === snd.length - 1 ? 1.5 : 1), p, { av: laugh ? 0.9 : 0.6, nas: 1, dec: laugh ? 0.7 : i === L.length - 1 ? 0.4 : 0, semi: laugh ? base - wi * (P.step || 1) : null, vow: laugh && c === 'm' ? 1 : 0 });
            else if (p[4] === 's' || p[4] === 'z') put(p[3] * P.cd * (i === L.length - 1 ? 1.25 : 1), p, { af: loud, fc: x[0] * (P.sib || 1), fq: x[1], av: p[4] === 'z' ? 0.42 : 0, dec: i === L.length - 1 ? 0.6 : 0 });
            else if (p[4] === 'h') put((laugh ? P.hh || 90 : p[3]) * P.cd, nv || still, { ah: laugh ? 0.75 : 0.6 });
            else { const v = p[4] === 'b', F = (c === 'k' || c === 'g') && nv ? [p[0], nv[1] * 0.75 + 620, 2350] : p; // (the back of the tongue meets the palate where the next vowel wants it)
              put(p[3] * P.cd, F, { av: v ? 0.16 : 0 }); put(13, F, { af: loud, fc: c === 'k' || c === 'g' ? F[1] : x[0], fq: x[1] }); if (!v) put((nv && PH[nx][4] === 'v' ? 42 : 24) * P.cd, nv || F, { ah: 0.5 }); }
          });
          if (laugh && wi < snd.length - 1) put((P.lg || 90) * (0.85 + R() * 0.3), still, {}); });
        if (si < sent.length - 1) { const g = (P.gap || 0.4) * (comma ? 0.55 : dots ? 1.25 : 1); if (g > 0.34 && P.gasp) { put(g * 350, still, { rest: 1 }); gasp(g * 0.65, 0.32); } else put(g * 1000, still, { rest: 1 }); }
      });
      if (P.sigh) put(P.sigh * 1000, [430, 1150, 2300], { ah: 0.42, dec: 1 }); // (what is left of the breath goes out after the words)
      return { S, end: t, words, syl: S.filter((q) => q.vow).length, laugh };
    }

    // one throat reads the score into out (Float32Array). L: { p pitch x, fm size x, g, lag / sway (s), src 'voice' | 'swarm' | 'whisper', jit, shim, sub, growl, br, oq, ring, from: only what comes after that time }
    function* throat(sc, P, L, seed, out) {
      const V = Object.assign({ jit: 0.02, shim: 0.15, sub: 0, growl: 0, br: 0.2, oq: 0.6, tilt: 2200, vib: 0, bw: 1 }, P, L), S = sc.S, n = out.length, R = rng(seed), fm = P.fm * (L.fm || 1), fp = P.f * (L.p || 1), NF = 6;
      const F4 = [3350, 3900, 4900], BW = [70, 95, 150, 220, 300, 420], F = [500 * fm, 1450 * fm, 2450 * fm], A = new Float64Array(NF), B = new Float64Array(NF), C = new Float64Array(NF), y1 = new Float64Array(NF), y2 = new Float64Array(NF);
      for (let k = 3; k < NF; k++) { const f = Math.min(F4[k - 3] * fm, 10500), r = Math.exp(-Math.PI * BW[k] * V.bw / SR); C[k] = -r * r; B[k] = 2 * r * Math.cos(2 * Math.PI * f / SR); A[k] = 1 - B[k] - C[k]; }
      let i = 0, j = 0, s = seed | 1, ph = 0, T = SR / fp, amp = 1, odd = 0, gw = 0, gt = 0, gT = 0, tl = 0, av = 0, ah = 0, af = 0, nas = 0, nl = 0, semi = 0, want = 0, wob = 0, fc = 3000, fq = 1, b1 = 0, b2 = 0, vt = 0, vp = R() * 6, rp = 0, idle = 0;
      const kF = 1 - Math.exp(-0.002 / (V.slur || 0.026)), kP = 1 - Math.exp(-0.002 / (V.slide || 0.07)), kT = 1 - Math.exp(-2 * Math.PI * V.tilt / SR), swarm = V.src === 'swarm', whisper = V.src === 'whisper', sway = R() * 6, z = swarm ? [148, 187, 231, 409].map((f) => ({ f, p: R(), w: f, to: f, a: 1 })) : null;
      const lag = (L.lag || 0) + (L.sway || 0), lim = S.length ? S[S.length - 1] : null;
      for (; i < n; i += STEP) {
        const t = i / SR - lag + (L.sway || 0) * Math.sin(i / SR * 1.7 + sway); while (j < S.length - 1 && t >= S[j].t + S[j].d) j++;
        const q = S[j], on = lim && t >= q.t && t < q.t + q.d && !(L.from && t < L.from), u = on ? (t - q.t) / q.d : 0, sh = q ? (q.dec > 0 ? 1 - q.dec * u * u : q.dec < 0 ? u : 1) : 0, ahead = t + 0.03, m = q && j < S.length - 1 && ahead >= q.t + q.d ? S[j + 1] : q; // (the mouth is on its way to the next sound before this one ends)
        for (let k = 0; k < 3; k++) { F[k] += (m.f[k] * fm * (k ? 1 : 0.94 + 0.06 / Math.max(0.5, fm)) - F[k]) * kF; const f = Math.min(F[k], 10500), r = Math.exp(-Math.PI * BW[k] * V.bw * (whisper ? 1.5 : 1) / SR); C[k] = -r * r; B[k] = 2 * r * Math.cos(2 * Math.PI * f / SR); A[k] = 1 - B[k] - C[k]; }
        if (q && q.semi != null) want = q.semi; semi += (want - semi) * kP; wob += ((R() * 2 - 1) - wob) * 0.012; vt = on && q.av > 0.5 ? Math.min(1, vt + 0.006) : 0; vp += (4.3 + wob * 6) * 0.01257; // (a slow drift no two moments of which are alike; the tremble only comes on held vowels)
        let v = on ? q.av * sh : 0, h = on ? q.ah * sh : 0, a = on ? q.af * sh : 0; if (whisper) { h = h + v * 0.75; v = 0; } else if (on && q.gasp && L.p) h = 0; // (one of them draws breath, not all)
        if (swarm) { v = Math.max(v, V.hum || 0); h = 0; a *= 0.3; }
        idle = v + h + a + av + ah + af < 0.001 ? idle + 1 : 0; if (idle > 30) { out.fill(0, i, i + STEP); if (i % 24000 === 0) yield; continue; } // (nothing to do while it is silent)
        const kA = 0.22, av1 = av + (v - av) * kA, ah1 = ah + (h - ah) * kA, af1 = af + (a - af) * 0.55, n1 = nas + ((on ? q.nas : 0) - nas) * 0.2, f0 = Math.max(18, fp * Math.pow(2, (semi * (L.flat ? 1 - L.flat : 1) + wob * (V.drift || 3) + V.vib * vt * Math.sin(vp)) / 12));
        if (on && q.af) { fc = q.fc * Math.min(1.12, Math.max(0.8, Math.sqrt(fm))); fq = q.fq; } const w0 = 2 * Math.PI * Math.min(fc, 10500) / SR, al = Math.sin(w0) / (2 * fq), ga = al / (1 + al), g1 = 2 * Math.cos(w0) / (1 + al), g2 = -(1 - al) / (1 + al), kN = 1 - 0.86 * n1, dv = (av1 - av) / STEP, dh = (ah1 - ah) / STEP, da = (af1 - af) / STEP, to = Math.min(n, i + STEP), rs = V.ring ? 2 * Math.PI * V.ring / SR : 0;
        if (swarm) for (const o of z) { o.w += (o.to - o.w) * 0.03; if (R() < 0.02) { o.a = 0.3 + R() * 0.9; o.to = o.f * (0.72 + R() * 0.6); } } // (each fly turns when it likes)
        for (let x = i; x < to; x++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; const ns = s * 4.6566e-10; let src, op = 1;
          if (swarm) { src = 0; for (let k = 0; k < 4; k++) { const o = z[k]; o.p += o.w / SR; if (o.p >= 1) o.p -= 1; src += (o.p < 0.3 ? o.p * 4 - 0.6 : 0.6 - (o.p - 0.3) * 1.7) * o.a; } src *= 0.12; }
          else { if (++ph >= T) { ph -= T; odd ^= 1; if ((gT -= T) <= 0) { gt = R(); gT = SR * (0.012 + R() * 0.03); } gw += (gt - gw) * 0.7; // (a new pulse: never as long or as loud as the last; every second one held back gives the octave below; the false folds close now and then: the growl)
                T = SR / f0 * (1 + (R() * 2 - 1) * V.jit) * (odd ? 1 + V.sub * 0.07 : 1 - V.sub * 0.07); amp = (1 - R() * V.shim) * (odd ? 1 - V.sub : 1) * (1 - V.growl * gw); }
            const o = ph / (T * V.oq); if (o < 1) src = o * (2 - 3 * o) * amp; else { src = 0; op = 0.3; } }
          tl += (src - tl) * kT; av += dv; ah += dh; af += da;
          let y = tl * av + ns * (ah + av * V.br * op) * 0.075;
          for (let k = 0; k < NF; k++) { const w = A[k] * y + B[k] * y1[k] + C[k] * y2[k]; y2[k] = y1[k]; y1[k] = w; y = w; }
          nl += (y - nl) * kN; const w = ga * ns * af + g1 * b1 + g2 * b2; const hs = w - b2; b2 = b1; b1 = w; y = nl + hs * 1.1;
          if (rs) { rp += rs; y *= 0.35 + 0.65 * Math.sin(rp) * 1.4; } out[x] = y; }
        av = av1; ah = ah1; af = af1; nas = n1;
        if (i % 2400 === 0) yield;
      }
    }

    // a whole line in one boss's voice -> { L, R, end (where the words are over), syl, words } (a generator: it stops for breath every few ms of work)
    function* speak(P, text, seed, k = 1) {
      if (k !== 1) P = Object.assign({}, P, { vd: P.vd * k, cd: P.cd * k, gap: P.gap * k }); const R = rng(seed), sc = score(text, P, R), tail = P.tail || 1.2, n = Math.ceil((sc.end + tail) * SR / STEP) * STEP, X = [new Float32Array(n), new Float32Array(n)], lw = sc.words.length > 1 ? sc.words[sc.words.length - 1].t : 0, tmp = new Float32Array(n);
      for (const [k, L0] of P.throats.entries()) { let L = L0; if (L.echo) { if (!lw || sc.laugh) continue; L = Object.assign({}, L, { from: lw - 0.01, lag: sc.end - lw + L.echo }); } // (echo: only the last word, after the others are done)
        yield* throat(sc, P, L, hash(text + k) ^ seed, tmp); let mx = 0, e = 0, c = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(tmp[i])); for (let i = 0; i < n; i += 2) if (Math.abs(tmp[i]) > mx * 0.04) { e += tmp[i] * tmp[i]; c++; } // (g: how loud each of them is beside the others, whatever its size does to it)
        const pan = ((L.pan || 0) + 1) * Math.PI / 4, g = c ? L.g * 0.2 / Math.sqrt(e / c) : 0, gl = Math.cos(pan) * g * 1.41, gr = Math.sin(pan) * g * 1.41, [A, B] = X; for (let i = 0; i < n; i++) { A[i] += tmp[i] * gl; B[i] += tmp[i] * gr; } yield; }
      // set to one loudness before anything is overdriven
      let e = 0, c = 0; for (let i = 0; i < n; i += 3) { const v = X[0][i] * X[0][i] + X[1][i] * X[1][i]; if (v > 1e-7) { e += v; c++; } } const k0 = c ? 0.2 / Math.sqrt(e / c / 2) : 1, dr = P.drive || 0, D = [new Float32Array(n), new Float32Array(n)], r2 = rng(seed + 5);
      // what else sounds when he speaks: struck and sung-along metal (modes), sparks / rattle / links (dust), a low swell under it all, the tube of a mask
      const env = new Float32Array(Math.ceil(n / STEP) + 1); { let j = 0, v = 0; for (let i = 0; i < env.length; i++) { const t = i * STEP / SR; while (j < sc.S.length - 1 && t >= sc.S[j].t + sc.S[j].d) j++; const q = sc.S[j], on = t >= q.t && t < q.t + q.d ? Math.max(q.av, q.ah * 0.6) : 0; v += (on - v) * (on > v ? 0.1 : 0.03); env[i] = v; } }
      const M = P.modes, kick = new Map(), at = (t, v, some) => { const i = Math.round(t * SR); if (i >= 0 && i < n) kick.set(i, [v, some ? 1 + (r2() * 63 | 0) : 63]); }; // (no two links ring alike)
      if (M && M.hit) for (const q of sc.S) if (q.hit) at(q.t - 0.012, M.hit); if (M && M.hit && sc.laugh) for (const q of sc.S) if (q.vow) at(q.t, M.hit * 0.5);
      if (M && M.links) { const run = (t, m, v) => { for (let k = 0; k < m; k++) { at(t, v * (0.4 + r2() * 0.8), 1); t += 0.02 + r2() * 0.07; } }; run(0.02, 5, M.links); for (const q of sc.S) if (q.rest) run(q.t + 0.03, 3 + (r2() * 3 | 0), M.links * 0.8); run(sc.end - 0.05, 9, M.links * 0.9); } // (links slide over links wherever she is silent)
      const nm = M ? M.f.length : 0, ma = [], mb = [], mg = [], u1 = new Float64Array(nm), u2 = new Float64Array(nm); for (let k = 0; k < nm; k++) { const r = Math.exp(-6.9 / (M.d[k] * SR)), w = 2 * Math.PI * M.f[k] / SR; ma.push(2 * r * Math.cos(w)); mb.push(-r * r); mg.push((M.g ? M.g[k] : 1) * Math.sin(w)); }
      const U = P.dust, W = P.swell, tu = P.tube, td = tu ? new Float32Array(Math.round(SR / 2 / tu.f)) : null; let ti = 0, tz = 0, d1 = 0, d2 = 0, dq = 0, hp = 0, s1 = 0, s2 = 0, sv = 0, sa = 0, sb = 0, sn = seed | 1, ew = 0; const dw = U ? 2 * Math.PI * U.f / SR : 0, dR = U ? Math.exp(-Math.PI * U.f / U.q / SR) : 0, dA = 2 * dR * Math.cos(dw), dB = -dR * dR;
      const E = P.echo, ed = E ? new Float32Array(Math.round(E.t * SR)) : null, V = P.hall, sz = V.size || 1, q1 = [149, 397].map((x) => new Float32Array(x)), qi = [0, 0], N4 = [1117, 1361, 1723, 2053].map((x) => new Float32Array(Math.round(x * sz))), ni = [0, 0, 0, 0], lz = [0, 0, 0, 0], fb = N4.map((b) => Math.pow(10, -3 * b.length / SR / V.d)), kd = 1 - Math.exp(-2 * Math.PI * (V.damp || 2500) / SR); let ei = 0, el = 0, o1 = 0, o2 = 0, x1 = 0, x2 = 0, l1 = 0, l2 = 0;
      const kD = P.dark ? 1 - Math.exp(-2 * Math.PI * P.dark / SR) : 1, kL = 1 - Math.exp(-2 * Math.PI * 420 / SR); let p1 = 0, p2 = 0;
      for (let i = 0; i < n; i++) {
        let a = X[0][i] * k0, b = X[1][i] * k0; const ev = env[(i / STEP) | 0];
        if (P.lift) { p1 += (a - p1) * kL; p2 += (b - p2) * kL; a += (a - p1) * P.lift - p1 * P.cut; b += (b - p2) * P.lift - p2 * P.cut; } // (more mouth, less rumble)
        if (tu) { const m = (a + b) * 0.5; tz += (td[ti] - tz) * 0.55; const y = m - tu.fb * tz; td[ti] = y; if (++ti >= td.length) ti = 0; a += (y * tu.g - m) * tu.mix; b += (y * tu.g - m) * tu.mix; }
        sn = (Math.imul(sn, 1664525) + 1013904223) | 0; const ns = sn * 4.6566e-10; let add = 0;
        if (U) { const p = U.rate * (U.bed + (1 - U.bed) * ev) / SR; dq = (ns + 1) * 0.5 < p ? ((sn >>> 5) & 1023) / 1023 : 0; const y = dq * dq + dA * d1 + dB * d2; d2 = d1; d1 = y; add += y * U.g * (i < 4800 ? i / 4800 : 1); }
        if (W) { const t = i / SR; sv += ((t < sc.end ? 1 : 0) - sv) * (t < sc.end ? 0.00011 : 0.00016); sa += W.f / SR; if (sa >= 1) sa -= 1; sb += W.f * (W.k || 1.007) / SR; if (sb >= 1) sb -= 1; ew += (ns - ew) * 0.0008; const w = (sa - 0.5 + sb - 0.5) * (1 + ew * 26) + ns * (W.air || 0); s1 += (w - s1) * W.c; s2 += (s1 - s2) * W.c; add += s2 * W.g * sv; }
        if (dr) { a *= dr; b *= dr; a = a / (1 + Math.abs(a)) * (0.55 + 0.45 / dr); b = b / (1 + Math.abs(b)) * (0.55 + 0.45 / dr); }
        if (nm) { const m = (a + b) * 0.5; hp += (m - hp) * 0.2; const x = (m - hp) * (M.v || 0), K = kick.get(i); let y = 0; for (let k = 0; k < nm; k++) { const w = (x + (K && (K[1] >> k % 6) & 1 ? K[0] : 0)) * mg[k] + ma[k] * u1[k] + mb[k] * u2[k]; u2[k] = u1[k]; u1[k] = w; y += k & 1 ? w : -w; } add += y; }
        a += add; b += add; let into = (a + b) * 0.5;
        if (E) { const y = ed[ei]; el += (y - el) * 0.45; ed[ei] = into * 0.7 + el * E.fb; if (++ei >= ed.length) ei = 0; into += el * E.g; a += el * E.g; b += el * E.g * 0.8; }
        for (let k = 0; k < 2; k++) { const Q = q1[k], y = Q[qi[k]], w = into - 0.6 * y; Q[qi[k]] = w; into = y + 0.6 * w; if (++qi[k] >= Q.length) qi[k] = 0; }
        const r0 = N4[0][ni[0]], r1 = N4[1][ni[1]], r3 = N4[2][ni[2]], r4 = N4[3][ni[3]], sm = (r0 + r1 + r3 + r4) * 0.5, inn = into * 0.5;
        lz[0] += ((r0 - sm) * fb[0] - lz[0]) * kd; lz[1] += ((r1 - sm) * fb[1] - lz[1]) * kd; lz[2] += ((r3 - sm) * fb[2] - lz[2]) * kd; lz[3] += ((r4 - sm) * fb[3] - lz[3]) * kd;
        for (let k = 0; k < 4; k++) { N4[k][ni[k]] = lz[k] + inn; if (++ni[k] >= N4[k].length) ni[k] = 0; }
        a = a * (V.dry || 1) + (r0 - r3 + r1 * 0.5) * V.wet; b = b * (V.dry || 1) + (r1 - r4 + r0 * 0.5) * V.wet;
        l1 += (a - l1) * kD; l2 += (b - l2) * kD; a = l1; b = l2; o1 = a - x1 + 0.988 * o1; x1 = a; o2 = b - x2 + 0.988 * o2; x2 = b; D[0][i] = o1; D[1][i] = o2; // (nothing under 45 Hz: it only eats the loudness)
        if (i % 1200 === 0) yield;
      }
      // the same loudness for all of them, as a small loudspeaker hears it, and no peak left standing
      let la = 0, lb = 0; const win = []; e = 0; c = 0; for (let i = 0; i < n; i++) { const m = (D[0][i] + D[1][i]) * 0.5; la += (m - la) * 0.06; const h = m - la * 0.8; e += h * h; if (++c === 1200) { win.push(e / c); e = c = 0; } if (i % 24000 === 0) yield; } yield;
      const top = Math.max(1e-9, ...win), loud = win.filter((v) => v > top * 0.06), g = (P.vol || 1) * 0.13 / Math.sqrt(loud.reduce((x, y) => x + y, 0) / Math.max(1, loud.length)), fade = Math.min(n, SR * 0.35);
      for (const d of D) for (let i = 0; i < n; i++) { const v = d[i] * g * (i > n - fade ? (n - i) / fade : 1), m = Math.abs(v); d[i] = m > 0.6 ? Math.sign(v) * (0.6 + 0.36 * (1 - Math.exp(-(m - 0.6) / 0.36))) : v; if (i % 12000 === 0) yield; }
      return { L: D[0], R: D[1], end: sc.end, syl: sc.syl, words: sc.words, secs: n / SR, S: sc.S };
    }
    // who they are. f pitch (Hz), fm size of the mouth and throat (1 = a man, less = larger), vd / cd length of vowels / consonants, rise, fall, acc, drop, rng: the tune of a line in semitones
    // (where it starts, how far it sinks, what a stressed syllable adds, how the last vowel falls away, chance), gap pauses, gasp the breath before, sigh the breath after;
    // gib: the sounds of their tongue; throats: see throat(); drive: how hard it is overdriven; dust, swell, tube, modes, echo, hall: see speak(). bare: what changes in the second form
    const BOSS = {
      // Miasmar: thin and hollow, a sermon wheezed through a beak of bone; the flies on him hum the words along with him
      miasmar: { gib: ['s v S h fl sw m z vr Sl', 'i I E U u @', 's S z m f v'], f: 101, fm: 0.96, vd: 1.1, cd: 1.2, hiss: 1.5, rise: 2.2, fall: 2.6, acc: 2.4, drop: 2.6, rng: 1.3, gap: 0.42, gasp: 0.42, sigh: 0.3, br: 1.3, oq: 0.78, tilt: 1500, jit: 0.045, shim: 0.4, sub: 0.12, growl: 0.35, tail: 1.3,
        throats: [{ g: 1 }, { src: 'swarm', g: 0.6, pan: -0.7, lag: 0.03, sway: 0.03, fm: 1.08, hum: 0.09 }, { src: 'swarm', g: 0.5, pan: 0.7, lag: 0.07, sway: 0.04, fm: 1.2, hum: 0.07 }, { src: 'whisper', g: 0.45, lag: 0.015 }],
        tube: { f: 350, fb: 0.5, g: 0.8, mix: 0.75 }, dust: { rate: 34, bed: 0.05, f: 900, q: 3, g: 0.16 }, hall: { d: 1.5, wet: 0.3, damp: 2600, size: 0.8 },
        bare: { f: 112, br: 0.8, tilt: 2400, growl: 0.55, shim: 0.5, sub: 0.3, drive: 1.6, tube: null, lift: 0.6, cut: 0.3, hall: { d: 1.9, wet: 0.34, damp: 3200, size: 1 },
          throats: [{ g: 1 }, { src: 'swarm', g: 0.75, pan: -0.8, lag: 0.03, sway: 0.03, fm: 1.05, hum: 0.16 }, { src: 'swarm', g: 0.65, pan: 0.8, lag: 0.06, sway: 0.04, fm: 1.22, hum: 0.14 }, { p: 0.5, g: 0.5, fm: 0.8, lag: 0.02 }] } },
      // Vharzul: a landslide that has learned to talk; each stressed word falls like his hammer, coals spit under it
      vharzul: { gib: ['g k gr kr d dr b r g T', 'A O U o ^ A', 'k g rk T m N rd'], f: 45, fm: 0.7, vd: 1.5, cd: 1.3, rise: 1.4, fall: 2.2, acc: 1.6, drop: 3, rng: 0.4, gap: 0.5, gasp: 0, sigh: 0.4, br: 0.25, oq: 0.5, tilt: 3000, jit: 0.07, shim: 0.4, sub: 0.4, growl: 0.55, bw: 1.15, drive: 2.6, lift: 1.6, cut: 0.6, hiss: 0.5, tail: 1.2,
        throats: [{ g: 1 }, { p: 1.5, g: 0.5, lag: 0.012, jit: 0.1 }, { src: 'whisper', g: 0.4 }],
        modes: { f: [83, 139, 222, 367, 611, 977, 1523], d: [0.7, 0.5, 0.42, 0.34, 0.26, 0.2, 0.14], g: [1, 0.8, 0.7, 0.55, 0.4, 0.3, 0.2], hit: 0.6 }, dust: { rate: 16, bed: 0.35, f: 2300, q: 2, g: 0.22 }, swell: { f: 45, k: 1.013, g: 0.36, c: 0.05, air: 0.5 }, hall: { d: 1.1, wet: 0.2, damp: 1500, size: 1.1 },
        bare: { f: 52, drive: 3.6, growl: 0.65, vd: 1.35, throats: [{ g: 1 }, { p: 1.5, g: 0.6, lag: 0.012, jit: 0.1 }, { src: 'whisper', g: 0.7 }], dust: { rate: 34, bed: 0.4, f: 2600, q: 2, g: 0.24 } } },
      // Vexhara: low, slow and quite calm, every vowel drawn out and let fall; something an octave below says it with her, and her chains ring with the words
      chainqueen: { gib: ['v z l s n kl S v y dz', 'a e i Y E A', 'l n z s r S n'], f: 166, fm: 1.12, vd: 1.35, cd: 1, rise: 3, fall: 4, acc: 2.4, drop: 5.5, rng: 0.5, gap: 0.38, gasp: 0, sigh: 0, br: 0.42, oq: 0.64, tilt: 2400, jit: 0.007, shim: 0.07, vib: 0.35, slide: 0.11, slur: 0.034, tail: 1.9,
        throats: [{ g: 1 }, { p: 0.5, g: 0.34, fm: 0.8, lag: 0.03, growl: 0.45, jit: 0.04, sub: 0.2 }, { src: 'whisper', g: 0.26, lag: 0.05, pan: 0.5 }],
        modes: { f: [743, 1117, 1651, 2473, 3307, 4210], d: [0.5, 0.42, 0.36, 0.28, 0.22, 0.16], g: [0.4, 0.8, 1, 0.9, 0.7, 0.6], v: 0.016, links: 0.075 }, echo: { t: 0.29, fb: 0.34, g: 0.3 }, hall: { d: 2, wet: 0.2, damp: 4500, size: 1.2 },
        bare: { f: 172, drive: 2.2, vd: 1.22, throats: [{ g: 1 }, { p: 0.5, g: 0.75, fm: 0.8, lag: 0.02, growl: 0.65, jit: 0.05, sub: 0.35 }, { src: 'whisper', g: 0.4, lag: 0.04, pan: 0.5 }], dust: { rate: 22, bed: 0.3, f: 2900, q: 2, g: 0.12 } } },
      // Omvara: three heads of three ages say it together and never quite at once: the Mother, the Elder's cracked whisper, the Young one's child voice, who has the last word again alone
      omvara: { gib: ['m w n h y l b m nw', 'u o O W ^ e', 'm n N l m r'], f: 66, fm: 0.74, vd: 1.4, cd: 1.1, rise: 0.8, fall: 1.4, acc: 2, drop: 1.6, rng: 0.9, gap: 0.5, gasp: 0.4, sigh: 0, br: 0.6, oq: 0.7, tilt: 1700, jit: 0.015, shim: 0.12, sub: 0.2, growl: 0.12, slide: 0.12, slur: 0.034, lift: 1.2, cut: 0.45, tail: 2.6,
        throats: [{ g: 1 }, { p: 1.62, fm: 1.22, g: 0.42, lag: 0.12, sway: 0.04, pan: -0.75, jit: 0.1, shim: 0.6, br: 3, sub: 0.3, growl: 0.3 }, { p: 4.35, fm: 1.85, bw: 1.9, g: 0.3, lag: 0.05, sway: 0.05, pan: 0.75, jit: 0.012, br: 1.2, flat: 0.3, sub: 0, growl: 0, vib: 0.3 },
          { src: 'whisper', g: 0.32, lag: 0.21, sway: 0.05, pan: -0.95, fm: 1.4 }, { src: 'whisper', g: 0.28, lag: 0.3, sway: 0.06, pan: 0.95, fm: 1.1 }, { p: 4.35, fm: 1.85, bw: 1.9, g: 0.3, echo: 0.35, pan: 0.6, br: 1.6, sub: 0, growl: 0, jit: 0.012 }],
        swell: { f: 66, k: 1.5, g: 0.35, c: 0.045, air: 0 }, hall: { d: 3, wet: 0.42, damp: 2200, size: 1.5 },
        bare: { f: 60, drive: 1.5, lift: 1.9, cut: 0.55, throats: [{ g: 1 }, { p: 1.009, g: 0.8, lag: 0.02, fm: 0.95, pan: -0.4 }, { p: 1.62, fm: 1.22, g: 0.4, lag: 0.05, sway: 0.02, pan: -0.75, jit: 0.1, shim: 0.6, br: 3, sub: 0.3 }, { p: 4.35, fm: 1.85, bw: 1.9, g: 0.28, lag: 0.03, sway: 0.03, pan: 0.75, jit: 0.012, br: 1.2, flat: 0.3, sub: 0, growl: 0 },
          { src: 'whisper', g: 0.5, lag: 0.16, sway: 0.05, pan: 0.95, fm: 1.1 }], swell: { f: 60, k: 1.5, g: 0.45, c: 0.05, air: 0.6 } } },
    };
    return { SR, BOSS, gib, line: (id, form, text, seed, k) => speak(form === 2 ? Object.assign({}, BOSS[id], BOSS[id].bare) : BOSS[id], text, seed, k) };
  };
  // what they say. * before a line: the game writes those words over the field itself (js/units/...), so only the voice is added. Several: taken in turn
  const LINES = {
    miasmar: { tint: '#e4f7a0', enter: 'HUSH. THE SHEPHERD IS HERE.', cloud: 'BREATHE DEEP.', swarm: 'THEY ARE HUNGRY.', flock: '*COME, MY LAMBS.', herald: '*THE BELL IS ANSWERED.', toll: 'HEAR IT RING FOR YOU.', harvest: 'GIVE ME YOUR SICKNESS.', kill: 'ONE MORE FOR THE FLOCK.', hurt: ['THAT FLAG. I KNEW THAT FLAG.', 'YOU CANNOT KILL A SICKNESS.'],
      fall: 'AT LAST... QUIET...', trap: '*YOUR DEAD ARE MINE.', rise: '*RISE, MY FLOCK.', alone: '*THE MASK IS BROKEN.', end: 'WHO WILL COUNT THEM NOW?', win: 'COUNT THEM WITH ME. ONE. TWO.', laugh: '*HEH. HEH HEH HEH.' },
    vharzul: { tint: '#ffc070', enter: 'YOU WILL MAKE GOOD COALS.', magma: 'TASTE THE MOUNTAIN.', hounds: '*HOUNDS OF THE FORGE!', cerberus: '*CERBERUS, TO ME!', nova: 'BURN WITH ME.', kill: ['ONLY ASH.', 'TOO SOFT.'], hurt: ['I CARRIED THAT FLAG ONCE. IT BURNS WELL.', 'HARDER. STRIKE HARDER.'],
      fall: 'THE FIRE... GOES OUT...', trap: '*INTO THE FORGE.', rise: 'NOW I AM THE FIRE.', end: 'THE THRONE... IS STILL WARM...', win: 'THE FORGE IS FED.', laugh: '*HUH. HUH. HUH.' },
    chainqueen: { tint: '#ffb870', enter: 'ANOTHER CHAMPION FOR MY CHAIN.', hook: '*COME HERE.', lash: 'DANCE FOR ME.', bound: '*TO ME, MY BOUND!', storm: 'NO ONE LEAVES.', brand: 'WEAR MY MARK.', kneel: '*KNEEL!', kill: 'MINE NOW.', hurt: ['I KNELT UNDER THAT FLAG ONCE.', 'YOU DARE BREAK MY CHAINS?'],
      fall: 'NOT ON MY KNEES...', trap: '*KNEEL.', rise: 'NOTHING HOLDS ME NOW.', end: 'THE CHAINS ARE YOURS NOW.', win: 'LOOK. THEY KNEEL SO WELL.', laugh: '*HM HM HM. HAH HAH.' },
    omvara: { tint: '#b8f0dc', enter: 'COME CLOSER, CHILD. WE ARE HUNGRY.', trine: 'ALL OF US AGREE.', brood: '*WAKE, LITTLE ONES.', tempest: 'THE SKY IS MINE.', call: '*COME TO ME.', kill: 'SO SMALL. SO WARM.', hurt: ['WE CAME HERE UNDER THAT FLAG.', 'WE HAVE OUTLIVED MOUNTAINS.'],
      fall: 'LET ME SLEEP, CHILDREN.', trap: '*HOW SWEET. YOU THOUGHT THAT WAS ME.', rise: 'NOW MEET THEIR MOTHER.', end: 'SIT DOWN, CHILD. IT IS YOUR TURN.', win: 'HUSH NOW. WE ARE FULL.', laugh: '*HAH HAH HAH HAH.' },
  };
  // which of them can come up in the first form and in the second, the likely ones first (that is the order they are made ready in)
  const ONE = 'enter laugh cloud swarm flock magma hounds hook lash bound trine brood herald cerberus kill hurt fall trap win', TWO = 'rise alone laugh toll swarm cloud harvest nova magma hounds storm brand kneel lash bound tempest call cerberus kill hurt end win';
  const HURRY = { 'HOW SWEET. YOU THOUGHT THAT WAS ME.': 0.8 }; // (the length of its cutscene)

  // ---- made ahead, line after line, by a helper thread, so that no fight ever waits for it; where there are none: here, a few ms at a time ----
  const HERE = SPEAKER(), { BOSS, SR } = HERE, JOBS = new Map(), later = typeof requestIdleCallback === 'function' ? (f) => requestIdleCallback(f, { timeout: 40 }) : (f) => setTimeout(f, 16);
  let hand = null, alone = typeof Worker !== 'function', busy = null, wait = null, fresh = false, musicT = 0, tail = null, talk = null;
  const words = (s) => String(s).replace(/^\*/, ''), formOf = (id) => (talk && talk.id === id ? talk.form : 1), now = () => performance.now() / 1000;
  function job(id, form, text) { const key = id + form + text; let J = JOBS.get(key); if (!J) JOBS.set(key, (J = { form, ask: [key, id, form, text, (hash(key) % 1e6) | 1, HURRY[text] || 1], todo: true, gen: null, snd: null, bad: false, buf: null })); return J; }
  const helper = () => { if (hand || alone) return hand; try {
    hand = new Worker(URL.createObjectURL(new Blob([`const hash = ${hash}, rng = ${rng}, S = (${SPEAKER})(); onmessage = (e) => { const [key, ...q] = e.data; try { const g = S.line(...q); let r; do r = g.next(); while (!r.done); r = r.value; postMessage([key, r], [r.L.buffer, r.R.buffer]); } catch (x) { postMessage([key, null]); } };`], { type: 'text/javascript' })));
    hand.onmessage = (e) => { const J = JOBS.get(e.data[0]); if (J) done(J, e.data[1]); else { busy = null; next(); } }; hand.onerror = () => { alone = true; dismiss(); next(); }; } catch (e) { alone = true; hand = null; } return hand; };
  const dismiss = () => { if (hand) hand.terminate(); hand = busy = null; };
  function done(J, snd) { J.todo = false; J.gen = null; J.snd = snd; J.bad = !snd; if (busy === J) busy = null; const W = wait; if (W && W.J === J) { wait = null; if (performance.now() - W.at < W.late) W.go(); } next(); } // (too late is worse than never)
  function work(J, ms) { const t0 = performance.now(); try { J.gen = J.gen || HERE.line(...J.ask.slice(1)); do { const r = J.gen.next(); if (r.done) return r.value; } while (performance.now() - t0 < ms); return 0; } catch (e) { return null; } } // -> the sound, 0: not yet, null: it can't be done
  function next() { if (busy) return; const J = wait ? wait.J : [...JOBS.values()].find((q) => q.todo); if (!J || (!wait && !allowed())) return; busy = J; if (helper()) { hand.postMessage(J.ask); return; }
    (wait ? (f) => setTimeout(f, 0) : later)(() => { if (busy !== J) return; busy = null; const r = work(J, wait ? 9 : 4); if (r === 0) next(); else done(J, r); }); }
  function bufOf(ctx, J) { if (!J.buf) { const s = J.snd, b = ctx.createBuffer(2, s.L.length, SR); b.getChannelData(0).set(s.L); b.getChannelData(1).set(s.R); s.L = s.R = null; J.buf = b; } return J.buf; }
  const LOUD = 0.8; // (how loud they are on the effects' bus)
  // speak a line of a final boss now, or as soon as it is worked out (in his plain voice if that can't be done at all). -> about how long it takes
  function utter(ctx, id, text, o, entry) {
    if (line && ctx.currentTime >= line.end) { hush(tail); tail = line; line = null; } cut(); // (what still rings in the hall may ring on)
    const J = job(id, o.form || formOf(id), text), go = () => { if (!allowed() || !G.Sfx.out) return; entry.played = true;
      if (J.bad) { const r = render(ctx, G.Sfx.out, id, text); entry.n = r.n; line = Object.assign(r, { ctx, id, text }); return; }
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bufOf(ctx, J); g.gain.value = LOUD * (o.vol == null ? 1 : o.vol); s.connect(g); g.connect(G.Sfx.out); s.start(); entry.n = J.snd.syl;
      line = { gain: g, nodes: [s], ctx, id, text, P: CAST[id], end: ctx.currentTime + J.snd.end + 0.3 }; duck(J.snd.end + 0.4); if (talk) talk.next = Math.max(talk.next, now() + J.snd.end + 10); };
    if (J.todo) { wait = { J, go, at: performance.now(), late: o.late || 2600 }; next(); } else go();
    return J.snd ? J.snd.end : 0.6 + text.length * 0.085;
  }
  // the music steps back while one of them talks (0: now it may come forward again)
  function duck(s) { if (!G.Music || !G.Music.duck || (!s && !musicT)) return; clearTimeout(musicT); musicT = 0; G.Music.duck(!!s); if (s) musicT = setTimeout(() => duck(0), s * 1000); }

  // ---- the last fight: who speaks, and when. js/finalboss.js calls tick() every frame of it, and boss() at a great blow. Nothing in here
  // touches the fight: it has a chance of its own, and its words stand over a head like any others ----
  const MUST = 'enter fall rise alone end win', SOON = 'hurt herald cerberus brood'; // (the first cut in on anything; the second need not wait for their turn)
  const fight = {
    begin(id, form, mid) { if (!BOSS[id]) return; JOBS.clear(); talk = { id, form, R: rng((Date.now() & 0xffffff) | 1), said: mid || {}, q: [], n: {}, show: [], next: 0, last: 0, i: 0, seen: 0, B: null, u: null, was: null }; fresh = !mid; fight.ready(form); },
    keys: (form) => (form === 2 ? TWO : ONE).split(' '), pending: () => [...JOBS.values()].filter((J) => J.todo).length, size: () => [...JOBS.values()].reduce((a, J) => a + (J.buf ? J.buf.length : J.snd && J.snd.L ? J.snd.L.length : 0) * 8, 0), // (tests: what a form can say, lines still to be made, bytes held)
    // the lines of a form are made ready, one after another
    ready(form) { const K = talk; if (!K || !live() || !allowed()) return; for (const k of (form === 2 ? TWO : ONE).split(' ')) for (const s of [].concat(LINES[K.id][k] || [])) job(K.id, form, words(s)); next(); },
    turn(form) { const K = talk; if (K.form === form) return; Object.assign(K, { form, said: {}, q: [], u: null, was: null }); for (const [k, J] of JOBS) if (J.form !== form && !(wait && wait.J === J)) JOBS.delete(k); fight.ready(form); },
    tick(id, B, form) {
      if (!B || (G.fade && G.fade.next)) return; const him = () => B.units.find((v) => v.alive && v.team === 1 && v.def.finalVoice === id) || null;
      if (!talk || talk.id !== id) { const u = him(); fight.begin(id, form, B.started ? { laugh: 1, enter: 1, rise: 1, hurt: u && u.hp < u.maxhp * 0.3, fall: !u, end: !u } : { laugh: 1 }); } // (back from the main menu, in the middle of it)
      const K = talk, t = now(), S = K.said; if (!K) return; K.seen = K.seen || t; K.B = B; if (form !== K.form) { fight.turn(form); return; }
      if (!K.u || !K.u.alive || !B.units.includes(K.u)) { K.was = K.u || K.was; K.u = him(); }
      const u = K.u, soon = (k, s) => { if (!S[k]) { S[k] = 1; K.q.push({ k: k.replace('2', ''), t: t + s }); } };
      if (!B.started) { if (u && t > K.seen + 1.8) soon('laugh', 0); } // (he has been waiting for you)
      else if (u && !B.over) { soon(form === 2 ? 'rise' : 'enter', B.finalPhase === 2 ? 0.9 : 0.7); if (u.hp < u.maxhp * 0.3) soon('hurt', 0); }
      else if (u && B.winner === 1) { soon('win', 0.8); soon('laugh2', 1.2); } else if (!u && K.was) soon(form === 2 ? 'end' : 'fall', 0.5);
      for (const q of K.q.slice()) if (t >= q.t && (MUST.includes(q.k) || (!V.speaking && t > K.last + 0.4))) { K.q.splice(K.q.indexOf(q), 1); fight.say(q.k, u || K.was); }
      K.show = K.show.filter((w) => t < w.till && (w.L.forEach((x) => (x.t = Math.max(x.t, 0.4))), true)); // (words stay up as long as they are heard, at any speed of the fight)
    },
    // a great blow, a call, a kill: spoken if this is the fight on the screen, nobody is speaking and he has been silent for ten seconds or more
    boss(api, u, k) { const K = talk, t = now(); if (!K || !api || !K.B || K.B !== api.B) return; if (k === 'rise' || k === 'alone') { fight.turn(2); K.said.rise = 1; K.B = api.B; fight.say(k, u); return; }
      if (api.B.over || V.speaking || K.q.length || t < (SOON.includes(k) ? K.last + 2 : K.next) || t < (K.n[k] || 0)) return; if (k === 'kill') { if (K.R() > 0.45) return; if (K.R() < 0.35) k = 'laugh'; } fight.say(k, u); },
    say(k, u) {
      const K = talk, L = [].concat(LINES[K.id][k] || []), t = now(); if (!L.length || !u) return; const s = L[K.i++ % L.length], text = words(s), d = V.say(K.id, text, { kind: k === 'laugh' ? 'laugh' : 'line', late: MUST.includes(k) || k === 'laugh' ? 7000 : 0 }) || 1 + text.length * 0.08;
      K.n[k] = t + 32; K.last = t + d; K.next = t + d + 10 + K.R() * 4; if (s[0] === '*') return; // (the same again only after a while)
      const B = K.B, P = text.match(/[^.!?]+[.!?]+/g) || [text], f = B.finalFall || u, y = k === 'fall' || k === 'end' ? f.y + 14 + P.length * 11 : f.y - (u.alt || 0) - (u.z || 0) - u.spr.h * 0.6 - 36, W = (B.T && B.T.W) || 640, H = (B.T && B.T.H) || 272; // (a sentence a row, over the name of the blow and clear of the edges; his last words at his feet)
      const rows = P.map((q, j) => { q = q.trim(); const w = q.length * 2.9; return { x: Math.max(w + 4, Math.min(W - w - 6, f.x)), y: Math.max((B.viewTop || 0) + 10 + j * 11, Math.min(H - 14, y) - (P.length - 1 - j) * 11), s: q, c: LINES[K.id].tint, sz: 1.2, t: 0.9, vy: -10 }; }); B.texts.push(...rows); K.show.push({ till: t + d, L: rows });
    },
  };
  // the scene is left: nothing of them is kept (begin() comes just before the G.go() to the fight itself)
  const leave = () => { if (fresh) { fresh = false; return; } talk = null; JOBS.clear(); dismiss(); };

  // laughs: a run of short "he"s; kind 'giggle' (descending titter) or 'cackle' (sharper, see-sawing, longer)
  const laughText = (kind) => (kind === 'cackle' ? 'Ah hah hah ha ha haa!' : 'Hee hee hehe heh.');
  function cut(fadeT) { wait = null; duck(0); const L = line; line = null; hush(L, fadeT); }
  function hush(L, fadeT = 0.04) { if (!L) return; try { const ctx = L.ctx, t = ctx.currentTime; L.gain.gain.cancelScheduledValues(t); L.gain.gain.setValueAtTime(L.gain.gain.value, t); L.gain.gain.linearRampToValueAtTime(0.0001, t + fadeT); setTimeout(() => { L.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }); try { L.gain.disconnect(); } catch (e) {} }, (fadeT + 0.05) * 1000); } catch (e) {} }

  const V = {
    cast: CAST, lines: LINES, fight, log: [], plan: (text, id, cps) => plan(text, CAST[id] || CAST.goblin, cps),
    get speaking() { const ctx = live(); return !!(wait || (line && ctx && ctx.currentTime < line.end)); },
    get current() { return line ? { id: line.id, text: line.text, end: line.end } : null; },
    say(id, text, o = {}) {
      text = String(text || '').trim(); if (!text) return 0;
      const entry = { id, text, n: 0, at: performance.now(), cps: o.cps || null, kind: o.kind || 'line', played: false };
      V.log.push(entry); if (V.log.length > 200) V.log.shift();
      if (!allowed()) return 0; const ctx = live(); if (!ctx || !G.Sfx.out) return 0;
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      if (BOSS[id]) { try { return utter(ctx, id, text, o, entry); } catch (e) { return 0; } }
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
    laugh(id, kind = 'giggle', after = false) { if (BOSS[id]) return V.say(id, words(LINES[id].laugh), { kind: 'laugh' }); lastKey = id + '|laugh|' + Math.random(); return V.say(id, laughText(kind), { after, kind: 'laugh', vol: kind === 'cackle' ? 1.1 : 0.95 }); },
    bark(id, word) { const now = performance.now(); if (now - lastBark < 700) return; lastBark = now; V.say(id, word, { kind: 'bark', vol: 0.8 }); },
    stop() { lastKey = ''; cut(); hush(tail); tail = null; },
    reset() { lastKey = ''; },
    // tests: render a line offline -> Promise<AudioBuffer>
    _render(id, text, o = {}) {
      const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (BOSS[id] && !o.plain) { const J = job(id, o.form || 1, String(text)); if (J.todo) { J.snd = work(J, 1e6); J.todo = false; J.gen = null; } if (!J.snd) return Promise.reject(new Error('no voice: ' + id)); const c = new C(1, Math.ceil(J.snd.secs * 44100), 44100), s = c.createBufferSource(), g = c.createGain(); s.buffer = bufOf(c, J); g.gain.value = LOUD; s.connect(g); g.connect(c.destination); s.start(); return c.startRendering(); }
      const P = CAST[id] || CAST.goblin, pl = plan(String(text), P, o.cps);
      const secs = pl.dur + (P.verb ? 2.4 : 0.6), ctx = new C(1, Math.ceil(44100 * secs), 44100), m = ctx.createGain(); m.gain.value = 1; m.connect(ctx.destination);
      render(ctx, m, id, text, { cps: o.cps, t0: 0.02 }); return ctx.startRendering();
    },
  };
  // scene changes and muting cut the voice
  if (G.go) { const go0 = G.go; G.go = (s) => { V.stop(); leave(); return go0(s); }; }
  if (G.Sfx && G.Sfx.toggle) { const t0 = G.Sfx.toggle.bind(G.Sfx); G.Sfx.toggle = () => { t0(); if (G.Sfx.muted) V.stop(); }; }
  return V;
})();
