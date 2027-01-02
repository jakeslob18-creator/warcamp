// ===== ROGUEWAR — a fight played again, forwards and backwards =====
// (user, 31 Dec: "Add an option to replay a battle, with the normal speed controls and a reverse option")
// The fight is not fought a second time: too much in it hangs on the very moment (when a picture was ready, how fast the machine drew), and the second
// one would soon go its own way. Instead a tape runs along. Some twenty-five times a second of battle time it notes what has changed in all that can be reached
// from the battle (units, shots, sparks, the fallen, the critters), which cells of the ground were painted over and what was there before, where it
// burns and what was heard. Playing it puts those values back into the very same objects, one step on or one step back, and in between every position
// is drawn on the line from one to the next, so that it runs as smoothly as the fight did.
//   const tape = G.Tape(B)      from the moment the fight starts
//   tape.step(dt, fn)           fn moves the battle on by dt: it is listened to and, when it is time, noted
//   tape.open() / close()       begins and ends the showing: after close() everything stands exactly as it stood
//   tape.seek(s)                the battle as it was s seconds in (tape.lo ... tape.len); tape.sounds(a, b) plays what was heard between them
//   tape.ready()                before every drawing of it
G.Tape = (() => {
  const STEP = 1 / 25, CAP = 130e6; // (how often it is noted; how many bytes it may take: the beginning of a fight that is longer than that is let go)
  // never looked into: what never changes (cards, pictures, the units' own definitions) or only holds others. Not noted at all: what the drawing leaves behind for itself and makes anew each time.
  // (things: a list whose things never change once they lie in it. mine: a thing that is made anew again and again and is still the same one)
  const look0 = (L) => new Set(L.split(' ')), SKIP = look0('def card spr api FX T tickers _wimg _src img im src0 _by hull HP forms px rig foot _wsd'), NOT = look0('iconHits _cp _hC _hHand _hTip _e8p _e8 _rpF _sv _shT _shN _shX _shY _rchD _rch _bx _bxS'), THINGS = look0('decals'), MINE = look0('_mp _hyPick M E');
  // (of a spark only where it is: its speed is nobody's business, nobody draws it, and how long it still glows follows from the time: every one of them fades by the clock)
  const FL = new WeakMap(), SPARK = look0('k life vx vy vz g fade flame bounce dry w h grow wind max'), flagOf = (k) => (NOT.has(k) ? 2 : SKIP.has(k) ? 1 : THINGS.has(k) ? 3 : 0), flags = (K) => { let F = FL.get(K); if (!F || F.length !== K.length) { const sp = K.includes('life') && K.includes('vz') && K.includes('k'); F = Uint8Array.from(K, (k) => (sp && SPARK.has(k) ? 2 : flagOf(k))); const D = []; F.forEach((f, j) => { if (f !== 2) D.push(j); }); F.D = Uint16Array.from(D); F.sp = sp; FL.set(K, F); } return F; };
  // what is drawn on the line between two notes: places by as much as a body can move in a 25th of a second, everything else (a step, a beat of a wing, the time itself) only as long as it runs on evenly
  const POS = { x: 30, y: 30, z: 30, alt: 30, r: 14, x1: 30, y1: 30, x2: 30, y2: 30, a: 1, th: 1, rot: 1, spin: 1, anim: 0.7, ph: 0.7, _wp: 0.5, hx: 30, hy: 30, s: 3 }, EVEN = 0.14;
  const kindOf = (v) => { if (Array.isArray(v)) return 2; if (v instanceof Map) return 3; if (v instanceof Set) return 4; if (ArrayBuffer.isView(v)) return v.length > 0 && v.length <= 2048 ? 5 : 0; const p = Object.getPrototypeOf(v); if (p !== Object.prototype && p !== null) return 0; if (v._src !== undefined) return 0; /* (a picture of a unit, known by what it was painted from: to ask such a one for its canvas would have it painted there and then, js/art.js later(), and most of a set are never shown) */ return v.c instanceof HTMLCanvasElement && v.ax !== undefined ? 0 : 1; }; // (the last: a picture of a unit, with its marks)
  const SH = new Map(), flat = (o, k) => { const L = []; if (k === 3) for (const [a, b] of o) L.push(a, b); else for (const a of o) L.push(a); return L; };
  const fill = (r, L) => { const o = r.o; if (r.k === 2) { const n = L.length; for (let i = 0; i < n; i++) o[i] = L[i]; o.length = n; } else if (r.k === 5) o.set(L); else if (r.k === 3) { o.clear(); for (let i = 0; i < L.length; i += 2) o.set(L[i], L[i + 1]); } else { o.clear(); for (const v of L) o.add(v); } };
  return (B) => {
    const ids = new Map(), recs = [], segs = [], at = [], heard = [], CH = []; let stamp = 0, now = null, used = 0, kept = 0, clock = 0, acc = 0, live = false, last = [];
    const rec = (v) => { let r = ids.get(v); if (r === undefined) { r = { o: v, k: kindOf(v), i: recs.length, s: 0, K: null, V: null, E: null, F: null, d: 0, leaf: false, rare: false, born: stamp, L: 0 }; ids.set(v, r); recs.push(r); } return r; };
    // ---- noting ----
    const num = (r, j, old) => { const c = used >> 16, e = used & 65535; let q = CH[c]; if (q === undefined) { q = CH[c] = { R: new Uint32Array(65536), J: new Uint16Array(65536), X: new Float32Array(65536) }; kept += 655360; } q.R[e] = r.i; q.J[e] = j; q.X[e] = old; used++; };
    const chg = (r, j, v) => { const V = r.V, old = V[j]; if (v !== v && old !== old) return; V[j] = v;
      if (typeof v === 'object' && v !== null && typeof old === 'object' && old !== null && !ids.has(v) && (Array.isArray(v) ? Array.isArray(old) : MINE.has(r.K[j]))) { const q = ids.get(old); if (q !== undefined && q.o === old) { ids.delete(old); ids.set(v, q); q.o = v; return; } } // (a list that was sifted, a pair of numbers set anew: still the same one)
      if (now) { if (typeof old === 'number' && typeof v === 'number' && r.K[j] !== 'hp') num(r, j, old); /* (health to the last digit: a bar shows as soon as a hair of it is missing) */ else { now.oth.push(r, j, old); kept += 32; } } };
    let all = false; const Q = [], see = (v, leaf) => { const r = rec(v); if (r.k !== 0 && r.s !== stamp) { r.s = stamp; if (leaf) r.leaf = true; Q.push(r); } };
    const fresh = (r, o) => { const K = [], V = []; for (const k in o) { K.push(k); V.push(o[k]); } if (K.length < 40) { const id = K.join(), q = SH.get(id); if (q) r.K = q; else { SH.set(id, K); K.shared = true; r.K = K; } } else r.K = K; r.V = V; const F = r.F = flags(r.K); if (F.sp) r.L = o.life + B.time; for (let j = 0; j < V.length; j++) { const v = V[j]; if (typeof v === 'object' && v !== null && (F[j] === 0 || F[j] === 3)) see(v, F[j] === 3); } };
    const slow = (r, o) => { const K0 = r.K, ix = r.ix && r.ix.size === K0.length ? r.ix : (r.ix = new Map(K0.map((k, i) => [k, i]))), hit = new Uint8Array(K0.length); let K = K0;
      for (const k in o) { const v = o[k]; let j = ix.get(k); if (j === undefined) { if (K.shared) r.K = K = K.slice(); j = K.length; K.push(k); r.V.push(typeof v === 'number' && stamp - r.born < 12 ? v : undefined); ix.set(k, j); } /* (a number given to what has only just come into being was always there) */ if (j < hit.length) hit[j] = 1; const f = flagOf(k); if (r.V[j] !== v && f !== 2) chg(r, j, v); if (typeof v === 'object' && v !== null && (f === 0 || f === 3)) see(v, f === 3); }
      r.F = flags(K); for (let j = 0; j < hit.length; j++) if (!hit[j] && r.V[j] !== undefined && r.F[j] !== 2) chg(r, j, undefined); }; // (something was taken away or came in between)
    const look = (r) => { const o = r.o, k = r.k;
      if (k === 1) { if (r.V === null) { fresh(r, o); return; } if (o.alive === false) { if (++r.d > 90 && r.d & 7 && !all) return; } else r.d = 0; /* (long dead: now and then) */ const K = r.K;
        // (has it been given something new? Asked now and then only: to go through the names of a unit's two hundred things costs more than to compare them all)
        if ((stamp + r.i) % (r.F.sp ? 7 : 1) === 0 || all) { let j = 0, n = K.length; for (const q in o) { if (j >= n || K[j] !== q) { j = -1; break; } j++; } if (j !== n) { slow(r, o); return; } }
        const V = r.V, F = r.F, D = F.D; for (let e = 0; e < D.length; e++) { const j = D[e], v = o[K[j]]; if (V[j] !== v) chg(r, j, v); if (typeof v === 'object' && v !== null && F[j] !== 1) see(v, F[j] === 3); } return; }
      if (k === 6) { const K = r.K; if (r.V === null) r.V = K.map(() => undefined); for (let j = 0; j < K.length; j++) { const v = o[K[j]]; if (r.V[j] !== v) chg(r, j, v); if (v) { see(v); ids.get(v).rare = true; } } return; }
      if (k === 2 || k === 5) { const V = r.V, n = o.length; let same = V !== null && V.length === n; if (same) for (let i = 0; i < n; i++) if (V[i] !== o[i]) { same = false; break; } if (!same) { if (V !== null && now) { now.arr.push(r, V); kept += 24 + V.length * 8; } r.V = o.slice(); }
        if (k === 2 && !r.leaf && (!r.rare || all || (stamp & 3) === 0)) for (let i = 0; i < n; i++) { const v = o[i]; if (typeof v === 'object' && v !== null) see(v); else if (typeof v === 'number') break; } return; }
      const L = flat(o, k), V = r.V; let same = V !== null && V.length === L.length; if (same) for (let i = 0; i < L.length; i++) if (V[i] !== L[i]) { same = false; break; } if (!same) { if (V !== null && now) { now.arr.push(r, V); kept += 24 + V.length * 8; } r.V = L; } for (const v of L) if (typeof v === 'object' && v !== null) see(v); };
    // the ground: the cells painted over since the last note, each with what was there before; and where it burns
    const ER = B.T && B.T.tapeOf ? B.T.tapeOf() : null, mark = ER ? new Uint32Array(ER.N) : null; let cI = [], cP = [], burn = null;
    const put = (a, i, back) => { const { D32, CW, CS, W } = ER, x = (i % CW) * CS, y = ((i / CW) | 0) * CS; for (let k = 0; k < 16; k++) { const p = (y + (k >> 2)) * W + x + (k & 3), q = D32[p]; if (back !== undefined) D32[p] = a[back + k]; a[(back === undefined ? a.length : back + k)] = q; } };
    if (ER) ER.hook((i) => { if (mark[i] === stamp + 1) return; mark[i] = stamp + 1; cI.push(i); put(cP, i); });
    const flames = () => Uint16Array.from(ER.burning), alike = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const ROOT = { o: B.T || {}, k: 6, i: 0, s: 0, K: ['trees', 'decor'], V: null, E: null }; recs.push(ROOT);
    function shot() { stamp++; now = at.length ? { a: used, b: used, oth: [], arr: [], cI: null, cP: null, fire: null } : null; Q.length = 0; if (B.T) { ROOT.s = stamp; Q.push(ROOT); } see(B); for (let i = 0; i < Q.length; i++) look(Q[i]); last = Q.slice();
      if (ER) { const f = ER.burning.size ? flames() : NONE; if (now) { if (cI.length) { now.cI = Uint16Array.from(cI); now.cP = Uint32Array.from(cP); kept += cI.length * 66; } if (burn && !alike(burn, f)) { now.fire = burn; kept += burn.length * 2 + 32; } } burn = f; cI = []; cP = []; }
      if (now) { now.b = used; segs.push(now); now = null; } at.push(clock); while (kept > CAP && T.first < segs.length - 60) { const s = segs[T.first]; kept -= (s.oth.length / 3) * 32 + (s.cI ? s.cI.length * 66 : 0); for (let i = 1; i < s.arr.length; i += 2) kept -= 24 + s.arr[i].length * 8; for (let c = s.a >> 16; c < s.b >> 16; c++) if (CH[c]) { CH[c] = null; kept -= 655360; } segs[T.first++] = null; } }
    const NONE = new Uint16Array(0);
    // ---- playing ----
    let n = 0, over = null, fireNow = null; // n: the note that stands on the field; over: what is drawn on the way to the next one
    const swap = (s) => { for (let e = s.a; e < s.b; e++) { const q = CH[e >> 16], i = e & 65535, r = recs[q.R[i]], j = q.J[i], v = q.X[i]; q.X[i] = r.V[j]; r.V[j] = v; r.o[r.K[j]] = v; }
      const O = s.oth; for (let e = O.length - 3; e >= 0; e -= 3) { const r = O[e], j = O[e + 1], v = O[e + 2]; O[e + 2] = r.V[j]; r.V[j] = v; r.o[r.K[j]] = v; }
      const A = s.arr; for (let e = 0; e < A.length; e += 2) { const r = A[e], L = A[e + 1]; A[e + 1] = r.V; r.V = L; fill(r, L); }
      if (s.cI) { for (let e = 0; e < s.cI.length; e++) put(s.cP, s.cI[e], e * 16); ER.touch(); } if (s.fire) { const f = s.fire; s.fire = burn; burn = f; kindle(f); } };
    const kindle = (f) => { for (const i of ER.burning) ER.fire[i] = 0; ER.burning.clear(); for (const i of f) { ER.burning.add(i); ER.fire[i] = 1; } };
    const evenly = (k, a, b) => { const d = Math.abs(b - a), m = POS[k]; return m !== undefined ? d <= m : d <= EVEN && !(Number.isInteger(a) && Number.isInteger(b)); };
    const between = (s) => { const L = { o: [], k: [], a: [], b: [], A: [] }; for (let e = s.a; e < s.b; e++) { const q = CH[e >> 16], i = e & 65535, r = recs[q.R[i]], j = q.J[i], k = r.K[j], a = r.V[j], b = q.X[i]; if (evenly(k, a, b)) { L.o.push(r.o); L.k.push(k); L.a.push(a); L.b.push(b); } }
      for (let e = 0; e < s.arr.length; e += 2) { const r = s.arr[e], a = r.V, b = s.arr[e + 1]; if ((r.k === 2 || r.k === 5) && a.length === b.length && typeof a[0] === 'number') { let ok = true; for (let i = 0; i < a.length && ok; i++) ok = Math.abs(b[i] - a[i]) <= 30; if (ok) L.A.push(r.o, a, b); } } return L; };
    const lay = (f) => { const { o, k, a, b, A } = over; for (let i = 0; i < o.length; i++) o[i][k[i]] = a[i] + (b[i] - a[i]) * f; for (let i = 0; i < A.length; i += 3) { const q = A[i], a = A[i + 1], b = A[i + 2]; for (let j = 0; j < a.length; j++) q[j] = a[j] + (b[j] - a[j]) * f; } };
    const glow = () => { const P = B.parts, t = B.time; for (let i = 0; i < P.length; i++) { const q = ids.get(P[i]); if (q && q.F && q.F.sp) P[i].life = q.L - t; } };
    const T = {
      first: 0, heard, get lo() { return at[T.first]; }, get len() { return at[T.end != null ? T.end : at.length - 1]; }, get bytes() { return kept; }, get notes() { return at.length; }, recs, Q: () => last,
      step(dt, fn, quick) { if (live) return; const STP = STEP * (G.LOW ? 1.7 : 1) * (quick ? 1.6 : 1); G.Tape.ear = T; try { fn(); } finally { G.Tape.ear = null; } clock += dt; acc += dt; if (acc >= STP - 1e-4) { acc = acc > STP * 2 ? 0 : acc - STP; shot(); } },
      shot, hear(name, o) { if (heard.length < 20000) heard.push([clock, name, o]); },
      open() { if (live) return; if (T.end == null) T.end = at.length - 1; all = true; shot(); all = false; /* (all that has happened since the end of it, as one last step) */ live = true; n = at.length - 1; for (const r of last) r.E = r.k === 1 || r.k === 6 || r.k === 2 ? r.V.slice() : r.V; T.endL = last; if (ER) fireNow = [Float32Array.from(ER.fire), flames()]; },
      close() { if (!live) return; if (over) { lay(0); over = null; } while (n < at.length - 1) swap(segs[n++]); for (const r of T.endL) { r.V = r.E; r.E = null; if (r.k === 1 || r.k === 6) for (let j = 0; j < r.K.length; j++) { if (r.F && r.F[j] === 2) continue; const k = r.K[j]; if (r.o[k] !== r.V[j]) r.o[k] = r.V[j]; } else fill(r, r.V); if (r.k === 1 && r.K.length > 40) { const n = new Set(r.K); for (const k in r.o) if (!n.has(k)) r.o[k] = undefined; } /* (and what the drawing has put down with them meanwhile) */ if (r.k === 2 || r.k === 5) r.V = r.V.slice(); } T.endL = null; glow(); if (ER) { kindle(fireNow[1]); ER.fire.set(fireNow[0]); ER.touch(); } live = false;
        },
      seek(s) { s = Math.max(at[T.first], Math.min(at[T.end], s)); let m = n; if (m > T.end) m = T.end; while (m < T.end && at[m + 1] <= s) m++; while (m > T.first && at[m] > s) m--; if (over && m !== n) { lay(0); over = null; } while (n > m) swap(segs[--n]); while (n < m) swap(segs[n++]); if (n < T.end) { if (!over) over = between(segs[n]); lay(Math.min(1, (s - at[n]) / Math.max(1e-4, at[n + 1] - at[n]))); } glow(); },
      ready() { for (const k of HELD) { const a = B[k], q = ids.get(B), j = q.K.indexOf(k); if (j < 0) continue; const v = q.V[j]; if (v !== a) B[k] = v; const r = v && ids.get(v); if (r && r.V && r.k === 2) fill(r, r.V); } }, // (what the drawing itself lets go or adds)
      sounds(a, b) { const S = G.Sfx; if (!S || b <= a) return; let i = 0, j = heard.length; while (i < j) { const m = (i + j) >> 1; if (heard[m][0] <= a) i = m + 1; else j = m; } for (; i < heard.length && heard[i][0] <= b; i++) S.play(heard[i][1], heard[i][2]); },
      drop() { if (ER) ER.hook(null); for (const q of CH) if (q) for (const k of ['R', 'J', 'X']) G.letBuf(q[k].buffer); ids.clear(); recs.length = segs.length = CH.length = heard.length = 0; },
    };
    const HELD = ['groundFx', 'sortFx', 'airFx', 'sweepFx', 'parts', 'rings', 'bolts', 'beams', 'texts', 'decals', 'dying'];
    shot(); return T; };
})();
// what is heard while the battle takes a step is noted with the moment it was heard
{ const S = G.Sfx; if (S && S.play) { const play = S.play; S.play = function (name, o) { const E = G.Tape.ear; if (E && name !== 'win' && name !== 'lose') E.hear(name, o); return play.call(this, name, o); }; } }
