// ===== ROGUEWAR — keeping the sound awake =====
// The effects (js/core.js G.Sfx) and the music (js/music.js) each play on an AudioContext of their own. Browsers let one start only while the player really does something, and phones put it to sleep again whenever they like.
// An iPhone is the strictest, in four ways, and each of them alone leaves the game without a sound:
//   1. a finger coming down doesn't count, only one that is lifted (pointerup, touchend, click). A mouse button or a key counts at once
//   2. what is played this way follows the ring switch: with the phone on silent nothing is heard, unless the page says that it is there to play (navigator.audioSession), or, before iOS 16.4, while an <audio> element is playing
//   3. after a call, an alarm or a while in another app the context is 'interrupted', a state no other browser has, and must be woken again
//   4. sometimes it says 'running' then and its clock stands still, or it never wakes at all: only a new context helps
//   G.Sound.add({ name, ctx(), make(ctx) })   whoever plays: gives its context, and takes a new one
//   G.Sound.look()                            music or effects were switched on or off: what the phone is told (2) goes by it
//   G.Sound.state                             'ok' | 'none' (nobody has touched the page yet) | 'asleep' | 'blocked' (asked again and again, in vain)       G.Sound.ios
G.Sound = (() => {
  const AC = window.AudioContext || window.webkitAudioContext, who = [], N = navigator, ua = N.userAgent || '', ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && N.maxTouchPoints > 1);
  const BACK = 'back from another app'; let away = false, tag = null, told = '', awake = false; const now = () => performance.now(), say = (t) => { if (t !== told && G.note) { told = t; G.note('Sound: ' + t); } };
  const add = (w) => { who.push(Object.assign(w, { asked: 0, tries: 0, bad: false, at: null, still: 0, vain: 0 })); };
  // (2) With the music on, the game plays like a music app: heard on silent too, and other apps' music makes room. With the music off it leaves the player's own music alone, and then the ring switch counts for the effects
  const wants = () => !!(G.Music && !G.Music.muted && G.Music.volume > 0);
  const look = () => { try { if (N.audioSession) { const t = wants() ? 'playback' : 'ambient'; if (N.audioSession.type !== t) N.audioSession.type = t; } else if (ios && tag && !wants()) tag.pause(); } catch (e) { /* as the phone likes */ } };
  const hush = () => { // half a second of nothing, round and round, in an <audio> element
    if (!ios || N.audioSession || !wants()) return; try { if (!tag) { const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
      tag = document.createElement('audio'); tag.setAttribute('playsinline', ''); tag.setAttribute('x-webkit-airplay', 'deny'); tag.disableRemotePlayback = true; tag.loop = true; tag.preload = 'auto'; tag.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }
      if (tag.paused) { const p = tag.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* then the ring switch counts */ } };
  const ask = (c) => { try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* asked again at the next touch */ } };
  // w.calm: what it plays was settled long before, so the phone may fetch it in larger portions and sleep in between (the music); w.off(): it is switched off, and its context rests until it is wanted again (user, 28 Dec: "reduce how much battery this game seems to drain")
  const newCtx = (w) => { if (w.calm) try { return new AC({ latencyHint: 'playback' }); } catch (e) { /* an old browser: as ever */ } return new AC(); }, off = (w) => !!(w.off && w.off());
  const fresh = (w, why) => { const old = w.ctx(); if (old) { if (why !== BACK) say(`${w.name} started anew (${why})`); try { old.onstatechange = null; const p = old.close(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* gone already */ } } try { w.make(newCtx(w)); } catch (e) { say(`${w.name} can't start: ${(e && e.message) || e}`); return null; } Object.assign(w, { asked: 0, tries: 0, bad: false, at: null, still: 0 }); return w.ctx(); };
  // real: the player did something that counts (1)
  function wake(real) { if (!AC || document.hidden) return; look(); if (real) hush(); const t = now();
    for (const w of who) { if (off(w)) continue; let c = w.ctx(); if (!c || c.state === 'closed') { if (!real) continue; c = fresh(w, 'closed'); if (!c) continue; }
      else if (real && (w.bad || (c.state !== 'running' && w.tries >= 2 && t - w.asked > (ios ? 600 : 3000) * 2 ** Math.min(3, w.vain)))) { /* (each time it is given longer: some phones, or a speaker over the air, take their time) */ if (c.state !== 'running') w.vain++; const why = w.bad || `${c.state} after ${w.tries} touches`; c = fresh(w, why); if (!c) continue; }
      if (c.state === 'running') { w.tries = 0; w.vain = 0; continue; } ask(c); if (!real) continue; if (!w.tries++) w.asked = t; try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(0); } catch (e) { /* (old iPhones wake by playing something) */ } }
    if (real) awake = true; }
  // (4) once a second: does the clock of a context that says it runs move?
  const watch = () => { if (document.hidden) return; for (const w of who) { const c = w.ctx(); if (!c || c.state !== 'running') { w.at = null; w.still = 0; continue; } const q = c.currentTime; if (w.at === q) { if (++w.still === 3) { w.bad = 'its clock stood still'; ask(c); } } else { w.still = 0; if (w.bad === 'its clock stood still') w.bad = false; } w.at = q; } };
  if (AC) { setInterval(watch, 1000);
    const real = (e) => { if (e.type === 'keydown' && e.key === 'Escape') return; if (/^pointer/.test(e.type) && (e.pointerType === 'mouse') !== (e.type === 'pointerdown')) { if (e.type === 'pointerdown') wake(false); return; } wake(true); };
    for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(k, real, { capture: true, passive: true });
    // (3) away and back again. An iPhone's contexts are put to sleep on the way out and woken on the way in; that is not always enough there, so the first touch after it gives them new ones
    const out = () => { away = true; if (tag) try { tag.pause(); } catch (e) { /* no matter */ } if (ios) for (const w of who) { const c = w.ctx(); if (c && c.state === 'running') try { const p = c.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no matter */ } } }, back = () => { if (!away || document.hidden) return; away = false; if (ios) for (const w of who) if (w.ctx()) w.bad = BACK; wake(false); };
    document.addEventListener('visibilitychange', () => (document.hidden ? out() : back())); window.addEventListener('pageshow', back); window.addEventListener('focus', () => { if (awake) wake(false); }); }
  return { add, look, wake, ios, get state() { const L = who.filter((w) => !off(w)).map((w) => [w, w.ctx()]).filter((q) => q[1]); if (!AC) return 'blocked'; if (!L.length) return 'none'; if (L.every(([w, c]) => c.state === 'running' && !w.still)) return 'ok'; return L.some(([w, c]) => c.state !== 'running' && w.vain >= 2) ? 'blocked' : 'asleep'; }, get heardOnSilent() { return !ios || wants(); } };
})();
