// ===== WARCAMP — a second painter: unit pictures made in a thread of their own, so painting never holds up a frame =====
// Every picture of a unit (js/eight.js) is painted once, the first time it is wanted, and takes a millisecond or three: a large battle wants
// thousands of them. This file loads the game's painters a second time in a Worker and has the pictures made there, dot for dot the same
// (the same code, the same plain-memory canvases); here each one is only laid onto a canvas. It is the same file on both sides.
// Where there is no Worker to be had (the game opened as a file, an old browser, a page that forbids it, very little memory), or it
// fails or falls silent, nothing changes: js/eight.js paints here as it always did, a few ms to a frame.
//   G.Easel.on                     the second painter is at work
//   G.Easel.faces(list, soon)      [[sprite key, tier], ...]: the card portraits that will be wanted (js/cards.js), first ones first; soon: these before all others
//   G.Easel.face(key, tier)        true: that portrait is there (or costs next to nothing); else it is asked for and will be, in a moment
//   G.Easel.strokes(ms)          where there is only the page: that long, at most, spent on portraits asked for (called once a frame by the lists that show them)
//   G.Easel.cards(cards)          a scene's cards, as it is made; -> () => jobs for its ready()
//   G.Easel.frames(list, now)      card frames (js/cards.js G.frameMake) that will be wanted; now: before the others. One at a time, never while a battle stands
//   G.Easel.idle                   how many pictures are still to come
if (typeof document === 'undefined' && typeof importScripts === 'function') {
  // ---------- in the thread ----------
  const send = self.postMessage.bind(self), later = new MessageChannel(), soon = [], list = []; let turn = 0; let G = null, busy = false; const loads = [];
  const nothing = () => {}, none = () => 0;
  self.window = self; self.innerWidth = 640; self.innerHeight = 360; self.devicePixelRatio = 1; self.screen = self.screen || { width: 640, height: 360 };
  self.document = { createElement: (n) => (n === 'canvas' ? new OffscreenCanvas(1, 1) : { style: {}, appendChild: nothing }), addEventListener: nothing, removeEventListener: nothing, getElementById: () => null, querySelector: () => null, body: { appendChild: nothing }, head: { appendChild: nothing }, documentElement: { style: {} }, hidden: false };
  self.localStorage = self.sessionStorage = { getItem: () => null, setItem: nothing, removeItem: nothing };
  self.setTimeout = self.setInterval = self.requestAnimationFrame = self.requestIdleCallback = none; // (the painters only: no clock, no title, no sound)
  const aEL = self.addEventListener.bind(self); self.addEventListener = (n, f) => { if (n === 'load') loads.push(f); };
  if (typeof OffscreenCanvas !== 'undefined') { self.HTMLCanvasElement = OffscreenCanvas; self.CanvasRenderingContext2D = self.OffscreenCanvasRenderingContext2D;
    const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (k) { return get.call(this, k, { willReadFrequently: true }); }; } // (plain memory, as js/art.js asks for on the page)
  // a picture and all that is noted with it, as plain data; anything that can't be sent (a function) is refused: that one is painted on the page
  const lay = (v, out) => { if (v === null || typeof v !== 'object') { if (typeof v === 'function' || typeof v === 'symbol') throw new Error('not plain'); return v; } if (ArrayBuffer.isView(v)) return v;
    if (v.getContext) { const w = v.width, h = v.height, px = v.getContext('2d').getImageData(0, 0, w, h).data.buffer, geo = G.Hy && G.Hy.geo.get(v); out.push(px); return { _cv: 1, w, h, px, geo: geo ? lay(geo, []) : null, pad: v._pad || null }; }
    if (Array.isArray(v)) { const a = v.map((q) => lay(q, out)); if (Object.keys(v).length > v.length) for (const k of Object.keys(v)) if (!(k in a)) a[k] = lay(v[k], out); return a; }
    const P = Object.getPrototypeOf(v); if (P && P !== Object.prototype) throw new Error('not plain'); const o = {}; for (const k of Object.keys(v)) o[k] = lay(v[k], out); return o; };
  // (what nothing waits for goes over several at a time)
  let bag = [], bagOut = []; const ship = () => { if (!bag.length) return; const L = bag, O = bagOut; bag = []; bagOut = []; send({ many: L }, O); };
  const one = (j, now) => { const t0 = performance.now(), out = []; let r = null; try {
      if (j.velvet) r = lay({ cv: G.velvetMake(j.S, ...j.velvet) }, out); else if (j.frame) { if (G.eyesFor) G.eyesFor(j.eyes); r = lay(G.frameMake(j.S, j.style, j.frame), out); if (G.eyesFor) G.eyesFor(null); } else if (j.gait) { const g = G.Gait.of(G.Art.measure(j.k, j.t)); if (g) { r = Object.assign({}, g); delete r.L; r = lay(r, out); } }
      else if (j.face) r = lay(G.Art.portrait(j.k, j.t), out); else { const f = G.Eight.frame(j.k, j.t, j.d, j.p); r = f ? lay(f, out) : null; }
    } catch (e) { r = null; bag.push({ id: j.id, no: String((e && e.message) || e) }); if (now) ship(); return; }
    bag.push({ id: j.id, r, ms: performance.now() - t0 }); bagOut.push(...out); if (now || bag.length > 5) ship(); if (G.Eight.area() > 2e6) G.Eight.flush(); };
  // how a kind's body comes apart when it falls (js/ragdoll.js cook): worked out here a step at a time, a picture or the cutting, so that nothing wanted sooner waits for it
  const rigged = (j) => { let r = null, t0 = performance.now(); try { r = G.Ragdoll.cook(j.k, j.t, j.rig, j.bare); if (r === undefined) return false; r = r ? lay(r, []) : null; } catch (e) { r = null; } bag.push({ id: j.id, r, ms: performance.now() - t0 }); ship(); return true; };
  const step = () => { const q = list.length && (!soon.length || ++turn % 3 === 0) ? list : soon, j = q.shift(); if (j && j.rig) { if (!rigged(j)) list.unshift(j); } else if (j) one(j, q === soon); if (list.length || soon.length) later.port2.postMessage(0); else { ship(); busy = false; } };
  later.port1.onmessage = step;
  aEL('message', (e) => { const m = e.data; if (m.scripts) { try { importScripts(...m.scripts); G = self.G; for (const f of loads) { try { f(); } catch (err) { /* words and voices: not needed here */ } } if (!G || !G.Eight || !G.Eight.frame) throw new Error('no painters'); send({ ready: 1 }); } catch (err) { send({ fail: String((err && err.message) || err) }); } return; }
    (m.soon ? soon : list).push(...m.jobs); /* (what a drawing waits for comes first, but every third picture is one of the others: a crowd standing about asks for new ones all the time) */ if (!busy) { busy = true; later.port2.postMessage(0); } });
} else (() => {
  // ---------- on the page ----------
  const G = window.G, A = G.Art, AHEAD = 48, SLOW = 240; // (AHEAD: ms of work the thread always has waiting; SLOW: ms a picture may be late before it is painted here after all)
  const E = (G.Easel = { on: false, made: 0, late: 0, why: '', get idle() { return away.size + faceQ.length + (G.Eight.queued ? G.Eight.queued() : 0); } });
  let W = null, avg = 1.5, heard = 0, mine = 0, calm = 0, ahead = 0; /* (ahead: how many of the pictures away are of the queue, not asked for by a drawing) */ const away = new Map(), refused = new Set(), waits = new Map(); let faceQ = [];
  const un = (v) => { if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v)) return v;
    if (v._cv) { const [c, g] = A.canvas(v.w, v.h); g.putImageData(new ImageData(new Uint8ClampedArray(v.px), v.w, v.h), 0, 0); if (v.geo) G.Hy.geo.set(c, v.geo); if (v.pad) c._pad = v.pad; return c; }
    for (const k of Object.keys(v)) { const q = v[k]; if (q !== null && typeof q === 'object') v[k] = un(q); } return v; };
  // card frames: some 50 to 100 ms of painting each. One is away at a time, so that nothing else waits long for its turn
  let frameQ = [], frameOut = null, frameT = 0; const frameNext = () => { if (frameOut && !away.has(frameOut)) frameOut = null; if (!E.on || frameOut || !frameQ.length) return; if ((G.scene && G.scene.loading) || !G.S) { if (!frameT) frameT = setTimeout(() => { frameT = 0; frameNext(); }, 1500); return; }
    const a = frameQ.shift(), v = a.velvet; if (v ? G.velvetHere(...v) : G.frameHere(a)) { frameNext(); return; } const id = v ? 'velvet:' + G.velvetId(...v) : 'frame:' + G.frameId(a); if (refused.has(id)) { frameNext(); return; } frameOut = id; try { post([v ? { id, k: id, velvet: v, S: G.S } : { id, k: id, frame: a, S: G.S, style: G.CARD_FRAME, eyes: G.eyesNow ? G.eyesNow() : null }], true); } catch (e) { away.delete(id); refused.add(id); frameOut = null; } };
  E.frames = (L, now) => { const seen = new Set(), want = []; for (const a of now ? L.concat(frameQ) : frameQ.concat(L)) { const k = a.velvet ? 'v' + a.velvet : a.join('|') + (a[6] ? a[6].y0 : ''); if (!seen.has(k)) { seen.add(k); want.push(a); } } frameQ = want.slice(0, 140); frameNext(); };
  const plain = (key) => A.owns(key) && !(A.REG[key] && A.REG[key].opts.portrait); // (its portrait is one of js/eight.js's own pictures)
  const faceId = (key, tier) => (plain(key) ? G.Eight.sideId({ walk: 0 }, tier, key) : 'f:' + key + '|' + tier);
  const gotFace = (key, tier) => A.hasPortrait(key, tier) || (plain(key) && G.Eight.got(faceId(key, tier)));
  const faceJob = (key, tier) => { const id = faceId(key, tier); return plain(key) ? { id, k: key, t: tier, d: 'e', p: Object.assign({}, G.Eight.sideP({ walk: 0 }, tier, key)) } : { id, face: 1, k: key, t: tier }; };
  const post = (jobs, soon) => { if (!jobs.length) return; const now = performance.now(); if (!away.size) heard = now; for (const j of jobs) away.set(j.id, j); W.postMessage({ jobs, soon }); };
  let again = 0; const drop = (why) => { if (!W && !E.on) return; E.on = false; E.why = why; try { W.terminate(); } catch (e) { /* gone already */ } W = null; ahead = 0; away.clear(); waits.clear(); G.Eight.setHand(null); if (why === 'silent' && !again++) setTimeout(() => { E.why = ''; E.start(); }, 5000); }; // (fallen silent: once more, then never again this visit)
  // while a battle stands or is fought, the pictures that have come are laid on canvases ahead, in what is left of a frame when all is drawn (a moment later they are wanted, fifty at once)
  const RIC = window.requestIdleCallback ? (f) => window.requestIdleCallback(f) : (f) => setTimeout(() => f({ timeRemaining: () => 4 }), 40); let resting = false;
  const rest = () => { if (resting || !G.Eight.raws()) return; resting = true; RIC((dl) => { resting = false; if (!(G.scene && G.scene.loading)) return; const ms = Math.min(4, dl.timeRemaining() - 2); if (ms > 0.4 && !document.hidden) G.Eight.thaw(ms); rest(); }); };
  let fedAt = 0, slow = 0, spareAt = 0; // (on the map, in the shop: what the next fight will want is painted at a stroll, a few every 50 ms, so that even a phone with few cores has nothing to notice; portraits, and all that a battle wants, at full speed)
  const hand = {
    feed() { if (!E.on) return; if (G.scene && G.scene.loading) rest(); else if (!faceQ.length && !G.fade && !G.overlay) { const w = 50 - (performance.now() - fedAt); if (w > 0) { if (!slow) slow = setTimeout(() => { slow = 0; hand.feed(); }, w); return; } fedAt = performance.now(); } const jobs = [], must = []; let n = Math.max(8, Math.min(48, Math.ceil(AHEAD / Math.max(0.2, avg)))) - ahead; if (n > 8 && !(G.scene && G.scene.loading) && !faceQ.length && !G.fade && !G.overlay) n = 8;
      // (in the middle of a fight, what is painted only because there is time comes a few at a time too: each one is memory, and the browser stops everything to tidy up when it gets much at once)
      const now = performance.now(), fight = now - (G.fightAt || -1e9) < 400, still = fight && now - spareAt < 60; let spare = 0;
      while (n > 0) { let j = G.Eight.pressing() || !faceQ.length ? G.Eight.next(still || spare >= 6) : null; if (j && j.later) { if (!slow) slow = setTimeout(() => { slow = 0; hand.feed(); }, 6); break; } if (fight && j && j.spare) { spare++; spareAt = now; } if (!j) { const q = faceQ.shift(); if (!q) break; if (gotFace(q[0], q[1])) continue; j = faceJob(q[0], q[1]); } if (away.has(j.id) || refused.has(j.k)) continue; j.fed = 1; (j.must || j.gait ? must : jobs).push(j); n--; ahead++; } if (fight && !jobs.length && !must.length && !slow && G.Eight.queued()) slow = setTimeout(() => { slow = 0; hand.feed(); }, 62); try { post(must, true); post(jobs); } catch (e) { for (const j of must.concat(jobs)) { if (away.delete(j.id)) ahead--; refused.add(j.k); } } },
    // a drawing wants this picture now
    wait(id, k, t, d, p) { if (!E.on || p.solo || refused.has(k)) return false; const now = performance.now(); let at = waits.get(id); if (at === undefined) { waits.set(id, (at = now)); if (!away.has(id)) try { post([{ id, k, t, d, p: Object.assign({}, p) }], true); } catch (e) { away.delete(id); refused.add(k); return false; } } if (now - at < (p.idle ? SLOW * 5 : SLOW)) return true; if (now - at < SLOW * 2) E.late++; return false; }, // (standing: the last picture of its loop will do for longer)
  };
  const got = (m) => { heard = performance.now(); if (m.ready) { E.on = true; G.Eight.setHand(hand); frameNext(); hand.feed(); return; } if (m.fail) { drop(m.fail); return; } if (!E.on) return; for (const q of m.many) take(q); if (frameQ.length) frameNext(); hand.feed(); };
  const take = (m) => { const j = away.get(m.id); away.delete(m.id); waits.delete(m.id); if (!j) return; if (j.fed) ahead--;
    if (j.frame || j.velvet) { if (j.frame && (j.eyes ? j.eyes.id : 'off') !== (G.CB || 'off')) return; /* (made for another colorblind mode) */ if (m.no) { console.warn('[warcamp] easel', j.id, m.no); refused.add(j.k); } else if (m.r) try { const r = m.r, f = r.cv, cv = document.createElement('canvas'); cv.width = f.w; cv.height = f.h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(f.px), f.w, f.h), 0, 0); r.cv = cv; if (j.velvet) G.velvetTake(j.S, ...j.velvet, cv); else G.frameTake(j.S, j.style, j.frame, r); } catch (e) { refused.add(j.k); } return; }
    if (m.no) { console.warn('[warcamp] easel', j.id, m.no); refused.add(j.k); if (j.gait) G.Eight.gaitIs(j.k, j.t); else G.Eight.arrived(j.id); } else { avg += ((m.ms || 0) - avg) * 0.05; E.made++; mine++;
      try { if (j.rig) G.Eight.rigIs(j.id, m.r); else if (j.gait) G.Eight.gaitIs(j.k, j.t, m.r ? un(m.r) : null); else if (j.face) { if (!A.hasPortrait(j.k, j.t)) A.givePortrait(j.k, j.t, un(m.r)); } else { if (!G.Eight.got(j.id)) { const r = m.r; G.Eight.put(j.id, !r ? null : r.c && r.c._cv ? { c: { width: r.c.w, height: r.c.h }, raw: () => un(r) } : un(r)); } G.Eight.arrived(j.id); } } catch (e) { refused.add(j.k); } } };
  E.start = () => { if (W || E.why) return; const me = [...document.scripts].find((s) => /\/js\/easel\.js/.test(s.src)); if (!me || location.protocol === 'file:' || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof OffscreenCanvasRenderingContext2D === 'undefined' || (navigator.deviceMemory || 8) <= 2 || /[?&]nohand/.test(location.search)) { E.why = 'not here'; return; }
    try { W = new Worker(me.src); W.onmessage = (e) => got(e.data); W.onerror = (e) => { if (e.preventDefault) e.preventDefault(); drop('error'); }; W.onmessageerror = () => drop('error'); W.postMessage({ scripts: [...document.scripts].map((s) => s.src).filter((s) => /\/js\/.+\.js/.test(s) && !/\/js\/easel\.js/.test(s)) }); heard = performance.now();
      let seen = performance.now(); const w0 = W, watch = () => { if (W !== w0) return; const n = performance.now(); if (n - seen > 3500) heard = n; seen = n; /* (the page itself stood still: a phone put away) */ if (!document.hidden && !E.on && n - heard > 30000) { drop('never ready'); return; } if (!document.hidden && E.on && away.size && n - heard > 6000) { drop('silent'); return; } if (document.hidden) heard = n; calm = E.on && !document.hidden && !E.idle && !(G.scene && G.scene.loading) ? calm + 1 : 0; if (calm > 4 && mine > 2500) { calm = mine = 0; drop(''); E.start(); return; } setTimeout(watch, 2000); }; // (after a few thousand pictures, in a quiet moment outside a fight, a fresh thread takes its place: all the old one still held on to is given back)
      setTimeout(watch, 4000); } catch (e) { W = null; E.why = 'no thread'; } };
  // ---------- portraits ----------
  E.faces = (L, soon) => { const want = L.filter(([k, t]) => k && !gotFace(k, t)); faceQ = soon ? want.concat(faceQ) : faceQ.concat(want); if (faceQ.length > 1500) faceQ.length = 1500; if (E.on) hand.feed(); };
  // the cards a scene is about to show (called as it is made: the fade before it is time enough for the thread) -> a list of small jobs for its ready(): the figures still missing by then (js/ui.js making())
  E.cards = (L) => { const all = (L || []).filter((cd) => cd && cd.kind !== 'spell' && G.UNITS[cd.id] && G.UNITS[cd.id].sprite).map((cd) => [G.UNITS[cd.id].sprite, Math.max(1, Math.min(3, cd.tier || 1))]); if (E.on) E.faces(all, true); return () => all.map(([k, t]) => () => { if (!gotFace(k, t)) try { A.portrait(k, t); } catch (e) { /* its card shows none */ } }); };
  const now1 = new Map(); // (asked for by a drawing, where there is only the page's own hand)
  E.face = (k, t) => { if (gotFace(k, t)) return true; const j = faceId(k, t); if (E.on && !refused.has(k)) { if (!waits.has(j)) { waits.set(j, performance.now()); if (!away.has(j)) post([faceJob(k, t)], true); } } else if (!now1.has(j)) now1.set(j, [k, t]); return false; };
  // the page's own hand, where there is no other: ms of portraits, the ones in sight first (one, however long it takes; a dear one only while nothing moves: ms over 5)
  E.strokes = (ms) => { if (E.on && !now1.size) return; const t0 = performance.now(), one = (q) => { if (gotFace(q[0], q[1])) return; try { A.portrait(q[0], q[1]); } catch (e) { A.givePortrait(q[0], q[1], { c: null }); } };
    for (const [id, q] of now1) { if (ms < 5 && !plain(q[0]) && now1.size > 1) continue; now1.delete(id); one(q); if (performance.now() - t0 > ms) return; } if (!E.on) while (faceQ.length && performance.now() - t0 < ms * 0.6) one(faceQ.shift()); };
  E.still = () => faceQ.length;
  const boot0 = G.boot; G.boot = () => { boot0(); setTimeout(E.start, 900); }; // (the title first)
})();
