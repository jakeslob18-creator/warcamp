// ===== WARCAMP — the final boss registry (stage 3-3) =====
// Every run ends against one of four (the demon lords Miasmar the Plague, Vharzul and the Chain Queen, and Omvara, the First Mother of dragons), drawn once per run from the run's seed and kept in the save
// (RN.s.finalBoss = the entry's id: js/bosswaves.js RN.finalBoss() picks it, so a reload never changes it). Each one has
// two forms: beating the first shows the usual victory box, and its "Accolades" button is a trap: the boss's
// own hand comes for the box in its own way (Miasmar: his flies rot it and his crook drags it off; the others: see their files) and he
// rises again where he fell. Beating the second form is the true victory (the Hall of Fame, js/runend.js).
//
// ---------------------------------------------------------------------------------------------------------------------
// THE INTERFACE: one entry per boss in G.FINAL_BOSSES (G.FinalBoss.register(entry), or push it yourself)
// ---------------------------------------------------------------------------------------------------------------------
//   id         'miasmar'               saved in RN.s.finalBoss
//   name       'Miasmar the Plague'    shown in the Hall of Fame line and the tests
//   unit       'miasmar'               G.UNITS id of the first form (hidden, enemyOnly; its race is that of its court)
//   unit2      'miasmar_unmasked'      G.UNITS id of the second form
//   phaseKey   'plaguePhase'           the run-save field that is 2 while the second form is being fought (1 or 0 otherwise)
//   p1Key      'plagueP1'              the run-save field that keeps phase 1's tallies when the game is reloaded mid-phase-2
//   fallLine   'Miasmar falls. ...'    (optional) the Hall of Fame's first line
//   race       'Undead'                the people her or his army is made of, and her or his own (the unit's race as well); 'Demons' if left out
//   voice      'miasmar'               whose voice he speaks with (js/voice.js: THE FINAL BOSSES, his lines there too)
//   lord       'Empress'               (optional) the title on the throne: Demon Emperor or Demon Empress (js/story.js)
//   intro      'DEMON EMPRESS · ...'   (optional) the battle header's title (default: 'DEMON EMPEROR · ' + the name up to a comma)
//   army(stage)  -> the whole enemy army for the 3-3 boss node, boss card included, nobody but its own people, in RN.enemyArmy's format (FB.court(id)):
//                   [{ card: { id, kind: 'unit', tier, boss?, uid }, x?, y? }] (the boss: boss: true, uid: 'boss', x 585, y 146)
//   army2()      -> just the second form and a small escort (only tests ask for it since v0.9.257: a fight left and begun again starts with the first)
//   scene(getB, s, restart) -> the BattleScene controller (js/scenes.js). G.FinalBoss.controller(getB, s, restart, spec)
//                   builds one; or write your own with the same methods:
//                     fake()         true while the box on screen is the false victory (phase 1 won)
//                     onFinish(won)  the battle's result is in (phase 1 win: keep the fight going in the save)
//                     tear(x,y,w,h)  "Accolades" was pressed on the false victory: the boss comes for the box
//                     update(dt)     drawWorld(c, t) (inside the camera)   drawScreen(c, t) -> true while it draws
//                     label()        the button's text            active()  the cinematic is running
//   revive(B, o) -> spawn the second form where the first fell and resume the battle (B.over = false...); o.quiet: no music, o.roared: he has just roared at us (FB.cry), so he needn't howl again as he begins
//   handSprite(closed) (optional) the hand's art, for the frame sheets
//   api        (optional) an object holding any of the functions above (entries may keep them there instead)
//
// The battle side: the first form's passive onDeath sets B.finalFall = { x, y, face, t: 0, spr } and returns 'vanish'
// (the husk stays on the field, drawn by the controller); revive() sets B.finalFall = null and B.finalPhase = 2.
//
// Hooks (used by js/scenes.js, js/run.js, js/runend.js and the tests):
//   G.FinalBoss.current(s)                  the run's entry (RN.finalBoss(), else the same seeded pick)
//   G.FinalBoss.isFinal(kind, s)            is this the final boss fight?
//   G.FinalBoss.afresh(kind, s)             the save is mid-phase-2, but the fight begins again: from the beginning
//   G.FinalBoss.scene(kind, s, getB, restart) the entry's controller for the final fight, else null
//   G.FinalBoss.revive(B, o)                the entry's revive (tests)
//   G.FinalBoss.fallLine(s)                 the Hall of Fame's first line
//   G.FinalBoss.intro(s)                    the battle header's title
// Helpers for the bosses: controller(getB, s, restart, spec), court(id), vol(PW, PH, k) (the volume renderer)
G.finalPick = (seed, n) => { let h = Math.imul(seed | 0, 2654435761) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0; return ((h ^ (h >>> 13)) >>> 0) % n; }; // (the run's final boss by its seed: all of them equally often)
(() => {
  const L = (G.FINAL_BOSSES = G.FINAL_BOSSES || []);
  const get = (fb, k) => (fb ? (fb[k] !== undefined ? fb[k] : fb.api ? fb.api[k] : undefined) : undefined);
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
  const rgb = (c) => { const n = parseInt(String(c).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };

  const FB = {
    list: L, get,
    register(e) { FB.speaks(e); const i = L.findIndex((x) => x.id === e.id); if (i >= 0) L[i] = e; else L.push(e); return e; },
    // he can speak (js/voice.js): say(api, u, which of his lines) at a great blow; whoever he kills himself he may have a word for
    say(api, u, k) { if (u && u.copy) return; if (G.Voice && G.Voice.fight) G.Voice.fight.boss(api, u, k); },
    speaks(e) { for (const id of [e.unit, e.unit2]) { const d = G.UNITS[id], P = d && G.PASSIVES && G.PASSIVES[d.passive]; if (!P || !e.voice) continue; d.finalVoice = e.voice; if (!P.onKill) P.onKill = (api, u, t) => { if (t && t.def && !t.summoned && (t.big || (G.RAR[t.def.rarity] ? G.RAR[t.def.rarity].idx : 0) >= 2)) FB.say(api, u, 'kill'); }; } }, // (not for every goblin)
    byId(id) { return L.find((x) => x.id === id) || null; },
    unit(id) { return L.some((f) => (f.unit || f.id) === id || f.unit2 === id); }, // is this one of the final bosses, in whichever form? (their fights alone stand in the throne's own hall: js/terrain.js opts.throne)
    // the run's final boss: js/bosswaves.js (RN.finalBoss) picks and saves it; the same pick here if that isn't loaded
    current(s) {
      const RN = G.Run; s = s || (RN && RN.s);
      if (RN && RN.finalBoss && (!s || s === RN.s)) return RN.finalBoss();
      const A = L.filter((f) => G.UNITS[f.unit || f.id]); if (!A.length) return null;
      let f = s && s.finalBoss && A.find((x) => x.id === s.finalBoss);
      if (!f) { f = A[G.finalPick((s && s.seed) | 0, A.length)]; if (s) s.finalBoss = f.id; }
      return f;
    },
    isFinal(kind, s) { return kind === 'boss' && !!s && s.stage >= G.BIOMES.length - 1 && !!FB.current(s); },
    is(id, kind, s) { if (!FB.isFinal(kind, s)) return false; const f = FB.current(s); return !!f && f.id === id; },
    phase(s) { const f = FB.current(s); return f && s && s[f.phaseKey || 'finalPhase'] === 2 ? 2 : 1; },
    // a fight against him that is begun again (the game was left and opened again) begins at the beginning, whatever the save says of his last form. (Until v0.9.256 it went on with that form alone. User, 31 Dec: "Ensure that
    // quitting the game and coming back doesnt reset the final boss to their 2nd form after beating the first, but resets the entire battle")
    afresh(kind, s) { if (!FB.isFinal(kind, s) || FB.phase(s) !== 2) return; const f = FB.current(s); s[f.phaseKey || 'finalPhase'] = 0; s[f.p1Key || 'finalP1'] = null; delete s.plagueDead; },
    scene(kind, s, getB, restart) {
      if (!FB.isFinal(kind, s)) return null; FB.afresh(kind, s);
      const f = get(FB.current(s), 'scene'); return f ? f(getB, s, restart) : null;
    },
    revive(B, o) { const f = get(FB.current(), 'revive'); return f ? f(B, o || {}) : null; },
    fallLine(s) { const f = FB.current(s); return (f && f.fallLine) || 'The Demon Emperor falls. Long live the Demon Emperor.'; },
    intro(s) { const f = FB.current(s); return f ? f.intro || `DEMON ${(f.lord || 'Emperor').toUpperCase()} · ` + String(f.name || f.id).split(',')[0] : null; }, // the battle header: whoever sits on the throne this run (js/story.js)
  };

  // ===================================================================================================================
  // THE CONTROLLER: the false victory, the hand, and the rising. The bookkeeping is shared; the hand is the boss's own.
  // spec = {
  //   phaseKey, p1Key            (as in the entry)
  //   revive(B)                  spawn the second form (called 'spawnAt' seconds into the rising)
  //   sprite2                    the second form's sprite key (it climbs out of the ground)
  //   riseAt (3.9)               seconds into the hand's cinematic when the rising starts
  //   spawnAt (2.2)              seconds into the rising when the second form is spawned and the battle restarts
  //   col: { husk, a, b, core, ring, tint }   the husk's tint and the rising column's colours (hex strings)
  //   riseFx(api, f, dt)         (optional) particles while he rises
  //   cine: { art, box(ctl, W), start(cin, ctl, B), update(cin, dt, ctl, B), draw(c, cin, ctl, B, t) }   (js/winscenes.js has all four)
  //     art: { name: () => a picture }: the hands, the claws..., painted while the screen is black before the fight (ctl.pic(name) asks for one)
  //     W: the box as a board that can be stamped on and torn (js/winbreak.js); box(ctl, W): what is to be painted for a box of this size, a little a
  //     frame, while the false victory stands there. cin = { t, x, y, w, h, coins }; draw paints the whole screen layer over the battle (the box is
  //     no longer drawn by the scene while the cinematic runs)
  //   drawWorld(c, t, ctl, B)    (optional) extra world drawing; return true to replace the husk and column entirely
  //   cry: { sfx, cols: [light ... dark], fly, back(c, T, f, q, dir) }   his roar, when he stands (FB.cry below): its sound, the colours of what comes out of his mouth (fly: and flies), back: what flies out behind him
  //   fallen(B, s)               (optional) the false victory is in: what the save must keep of phase 1 for his last form
  //   label                      ('Accolades')
  // }
  // ===================================================================================================================
  // HE STANDS BACK UP (user, 28 Dec: "Make it so the final boss' have a reanimation of them standing back up, rather than spawning back when they go into their 2nd phase. Just like how units can revive as zombies, but they stand back up with the revive in a smooth
  // transition"): the husk stirs, what is in it burns through (the last form, slumped just as he lies there, comes up from under the first), it heaves once, sinks back, and gets to its feet. r.t: seconds into the rising; it stands at STAND, a moment before the second form is there to fight.
  // key: the last form's sprite; col: { husk, tint }. The pictures are the two forms' own 'limp' ones (js/eight.js), painted while the box of the false victory stands there (ctl.ready)
  const UP = [[0, 0], [0.75, 0], [0.98, 0.2], [1.16, 0.12], [1.3, 0.16], [2.08, 1]], UPS = 20, STAND = 2.08;
  FB.upPose = (i) => ({ limp: 1, s: i / UPS }); FB.UPS = UPS;
  FB.standUp = (c, t, f, r, key, col) => {
    const L = G.Eight && G.Eight.lives(key), a = f.husk || (f.husk = f.fr); let i = 0; while (i < UP.length - 2 && UP[i + 1][0] <= r.t) i++; const [t0, u0] = UP[i], [t1, u1] = UP[i + 1], up = u0 + (u1 - u0) * ease((r.t - t0) / (t1 - t0)), mix = ease((r.t - 0.3) / 0.5), sh = r.t < 1.2 ? Math.round(Math.sin(t * 61) * 1.4 * clamp01(r.t / 0.3)) : 0, hot = Math.sin(Math.PI * clamp01((r.t - 0.1) / 1.3)), T = G.tintOf;
    const b = L ? G.Eight.frame(key, 1, 'e', FB.upPose(Math.round((1 - up) * UPS))) : (() => { try { return G.Art.sprite(key, 1).walk[0]; } catch (e) { return null; } })();
    const lay = (fr, al, q) => { if (!fr || al <= 0.01) return; const x = -Math.round(fr.ax), y = -Math.round(fr.ay); c.globalAlpha = al; c.drawImage(fr.c, x, y); const d = al * 0.66 * (1 - ease(q)); if (T && d > 0.01) { c.globalAlpha = d; c.drawImage(T(fr.c, col.husk), x, y); } if (T && hot > 0.01) { c.globalAlpha = al * 0.4 * hot; c.drawImage(T(fr.c, col.tint), x, y); } };
    c.save(); c.translate(Math.round(f.x) + sh, Math.round(f.y)); if ((f.face || -1) < 0) c.scale(-1, 1); if (!L && b) c.scale(1, 0.68 + 0.32 * up);
    lay(a, mix < 0.5 ? 1 : 1 - (mix - 0.5) * 2, 0); lay(b, Math.min(1, mix * 2), up); c.restore();
    if (b && mix > 0.5) f.fr = b; }; // (ctl.face: the light in his eyes goes up with him)
  // a low fire round him on the ground while it happens, and one ring running out from him as he stands
  FB.riseGlow = (c, t, f, r, col) => { const a = clamp01(r.t / 0.5) * (1 - clamp01((r.t - 2.5) / 0.5)), w = 44 + 26 * ease(r.t / 1.6) + 3 * Math.sin(t * 9); c.save(); c.translate(Math.round(f.x), Math.round(f.y)); c.scale(1, 0.4); const g = c.createRadialGradient(0, 0, 2, 0, 0, w); g.addColorStop(0, rgba(col.core, 0.5 * a)); g.addColorStop(0.35, rgba(col.a, 0.42 * a)); g.addColorStop(1, rgba(col.b, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w, 0, 7); c.fill(); c.restore();
    const q = clamp01((r.t - 1.7) / 0.7); if (q > 0 && q < 1) { c.strokeStyle = rgba(col.ring, 0.8 * (1 - q)); c.lineWidth = 2; c.beginPath(); c.ellipse(f.x, f.y, 26 + 70 * ease(q), (26 + 70 * ease(q)) * 0.36, 0, 0, 7); c.stroke(); } };
  // ===================================================================================================================
  // HE ROARS (user, 31 Dec: "Have the final bosses turn their heads to the camera and roar upon reviving for phase 2, before turning back to fight"): he stands, his head comes round to us, the mouth opens, he roars, and he turns back to them. Only then revive() is called,
  // just as before: till that moment the battle is still the one that was won, nobody can be hurt in it, and what goes on begins exactly as it always did, two seconds later. His pictures are a move like his others (js/moves/finals.js G.Roar); they are painted
  // while the box of the false victory stands there, by the second painter if there is one (ctl.cryPaint). Behind him rings of sound run out, before him what he breathes: small pictures, made once, placed by the clock alone.
  // ===================================================================================================================
  const CRY_AT = STAND + 0.04, HX = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  FB.criesFor = (spec) => !!(spec.cry && spec.sprite2 && G.Roar && G.Roar.OF[spec.sprite2] && G.Eight && G.Eight.lives(spec.sprite2));
  // a ring of a roar: ragged, thinner and with more gaps the further out it is; and the puffs: a small bright one, growing, darkening, coming apart
  FB.cryArt = (cols) => { const P = cols.map(rgb), cv = (w) => { const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), I = g.createImageData(w, w); return [c, g, I, (x, y, q, a = 255) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= w) return; const i = (y * w + x) * 4; I.data[i] = q[0]; I.data[i + 1] = q[1]; I.data[i + 2] = q[2]; I.data[i + 3] = a; }]; };
    const rings = Array.from({ length: 34 }, (_, n) => { const k = n / 33, r = 12 + 92 * k, w = Math.ceil(r + 5) * 2, [c, g, I, px] = cv(w), N = Math.round(r * 8); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, e = r + 1.6 * Math.sin(a * 7 + 1) + 1.1 * Math.sin(a * 13 + 2), gap = 0.5 + 0.5 * Math.sin(a * 5 + 0.7) * Math.cos(a * 3); if (gap < k * 0.72) continue; for (let t = 0; t < (k < 0.35 ? 3 : 2); t++) px(w / 2 + Math.cos(a) * (e - t), w / 2 + Math.sin(a) * (e - t) * 0.86, P[t ? 2 : 1], t === 2 ? 130 : 255); } g.putImageData(I, 0, 0); return c; });
    const puffs = Array.from({ length: 8 }, (_, a) => [0, 1, 2].map((v) => { const r = [0.9, 1.4, 2, 2.7, 3.3, 3.8, 4.1, 4][a], w = 14, [c, g, I, px] = cv(w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = x + 0.5 - w / 2, dy = y + 0.5 - w / 2, d = Math.hypot(dx * (1 + 0.1 * (v - 1)), dy) + 0.7 * (HX(x + v * 9, y + a * 5) - 0.5); if (d > r || HX(x + a * 3, y + v * 7) < (a - 3.4) * 0.17) continue; const l = (-dx - dy * 1.4) / Math.max(1, r); px(x, y, P[Math.max(0, Math.min(3, Math.floor(a * 0.42 + (l > 0.5 ? -0.5 : l < -0.7 ? 1 : 0.3))))]); } g.putImageData(I, 0, 0); return c; })); return { rings, puffs }; };
  // where his mouth is on the field
  FB.mouthOf = (f, fr) => { const d = (f.face || -1) < 0 ? -1 : 1, q = fr.mouth || (fr.face ? [fr.face.x, fr.face.y + 3] : [fr.ax, fr.ay * 0.3]); return [f.x + (q[0] - fr.ax) * d, f.y + q[1] - fr.ay]; };
  FB.cry = (c, f, T, spec, art) => { const R = G.Roar, E = G.Eight, key = spec.sprite2, d = (f.face || -1) < 0 ? -1 : 1, q = R.at(Math.min(1, T / R.SEC)); let i = Math.min(R.N - 1, Math.floor(T / R.SEC * R.N)); if (G.LOW) i -= i % 2; { const ok = (n) => n >= 0 && n < R.N && E.ready(key, 1, 'e', R.pose(key, n)); if (!ok(i)) for (let e = 1; e < 5; e++) { if (ok(i - e)) { i -= e; break; } if (ok(i + e)) { i += e; break; } } } /* (not there after all: the nearest one that is) */ const fr = E.frame(key, 1, 'e', R.pose(key, i)) || f.fr; if (!fr) return; f.fr = fr; const X = Math.round(f.x), Y = Math.round(f.y), [mx, my] = FB.mouthOf(f, fr), on = 0.42, off = 1.3;
    if (art) for (let n = 0; n < (G.LOW ? 2 : 4); n++) { const a = (T - on - n * 0.24) / 0.85; if (a <= 0 || a >= 1) continue; const p = art.rings[Math.min(33, Math.floor((1 - Math.pow(1 - a, 1.5)) * 34))]; c.globalAlpha = 0.85 * (1 - a) * (1 - n * 0.14); c.drawImage(p, Math.round(mx - p.width / 2), Math.round(my - p.height / 2)); } c.globalAlpha = 1;
    if (spec.cry.back) spec.cry.back(c, T, f, q, d);
    c.save(); c.translate(X, Y); if (d < 0) c.scale(-1, 1); c.drawImage(fr.c, -Math.round(fr.ax), -Math.round(fr.ay)); c.restore();
    if (art) { const N = G.LOW ? 30 : 64, C = spec.cry.cols; for (let n = 0; n < N; n++) { const big = n % 3 === 0, life = (big ? 0.55 : 0.34) + 0.3 * HX(n, 1), a = (T - on - (off - on) * n / N - 0.05 * HX(n, 2)) / life; if (a <= 0 || a >= 1) continue; const e = 1 - Math.pow(1 - a, 2);
      if (!big) { const z = HX(n, 3) * 6.2832, r = 5 + e * (30 + 52 * HX(n, 4)), x = mx + Math.cos(z) * r, y = my + Math.sin(z) * r * 0.8 + 16 * a * a; if (spec.cry.fly && n % 3 === 1) { const w = T * 23 + n; c.fillStyle = '#14100e'; c.fillRect(Math.round(x + Math.cos(w) * 3), Math.round(y + Math.sin(w * 1.3) * 3), 2, 1); continue; } c.fillStyle = C[a < 0.3 ? 0 : a < 0.65 ? 1 : 2]; const s = a < 0.5 && n % 2 ? 2 : 1; c.fillRect(Math.round(x), Math.round(y), s, s); continue; } // (sparks, or spittle, on all sides; flies)
      const z = 1.5708 + (HX(n, 3) - 0.5) * 2.5, r = 4 + e * (20 + 34 * HX(n, 4)), x = mx + Math.cos(z) * r * 1.1, y = my + Math.sin(z) * r; /* (his breath: toward us and down, never over his eyes) */ c.drawImage(art.puffs[Math.floor(a * 8)][n % 3 + (n % 2)], Math.round(x) - 7, Math.round(y) - 7); } } };
  // the ground trembles under it, and the small ones flinch (js/fx.js: only seen, nothing in the fight knows of it)
  FB.cryStep = (B, f, T, k, spec) => { const q = G.Roar.at(Math.min(1, T / G.Roar.SEC)); if (!k.on && T > 0.38) { k.on = 1; G.Sfx.play(spec.cry.sfx); B.shake = Math.max(B.shake || 0, 5); if (B.api && B.api.FX) B.api.FX.dust(f.x, f.y, 12); } if (q.o > 0.3) { B.shake = Math.max(B.shake || 0, 2.6 * q.o); if (B.api && B.api.FX && T > (k.d || 0.5)) { k.d = T + 0.16; B.api.FX.dust(f.x + (HX(T * 91, 5) - 0.5) * 60, f.y + (HX(T * 57, 6) - 0.5) * 10, 2); } }
    if (k.on) for (const u of B.units) { if (!u.alive || u.gone || u.big || u.team !== 0) continue; const s = Math.hypot(u.x - f.x, u.y - f.y); if (s > 260) continue; const at = 0.42 + s / 420, n = Math.floor((T - at) / 0.34); if (n < 0 || n > 2 || HX(u.x, n) < n * 0.3) continue; const K = k.fl || (k.fl = new Map()); if ((K.get(u) || 0) > n) continue; K.set(u, n + 1); u.flinch = Math.max(u.flinch || 0, 0.17); u.flinchDir = Math.sign(u.x - f.x) || 1; } };
  FB.controller = (getB, s, restart, spec) => {
    const PK = spec.phaseKey || 'finalPhase', P1K = spec.p1Key || 'finalP1', col = Object.assign({ husk: '#2a2a2a', a: '#ff8a2a', b: '#ff3a1a', core: '#fff4e0', ring: '#ffb04a' }, spec.col || {});
    const RISE_AT = spec.riseAt || 3.9, UP_AT = spec.spawnAt || 2.2, CRIES = FB.criesFor(spec), SPAWN_AT = CRIES ? Math.max(UP_AT, CRY_AT + G.Roar.SEC) : UP_AT; // (the roar between his standing up and the fight)
    const ctl = { stage: s[PK] === 2 ? 2 : 1, cin: null, rise: null, spec }, voice = (FB.current(s) || {}).voice, VF = voice && G.Voice && G.Voice.fight; if (VF) VF.begin(voice, ctl.stage);
    ctl.fake = () => { const B = getB(); return ctl.stage === 1 && !!B && B.over && B.winner === 0; };
    ctl.label = () => spec.label || 'Accolades';
    ctl.active = () => !!(ctl.cin || ctl.rise);
    // the battle's result is in (from finish()): a false victory keeps the fight going in the save; the true one closes it
    // (the false victory pays and tallies nothing: the true end tallies the whole battle, both phases, from the same field.
    // If the game is reloaded mid-phase-2 the fight restarts in his last form, so phase 1's share is kept in the save.)
    ctl.reloaded = ctl.stage === 2;
    ctl.onFinish = (won) => {
      const B = getB();
      if (won && ctl.stage === 1 && B) {
        if (VF) VF.ready(2); s[PK] = 2; s.inBattle = s.node; if (spec.fallen) spec.fallen(B, s);
        { const f = FB.current(s), E = G.Eight; if (spec.sprite2 && f && E && E.prewarm && E.lives(spec.sprite2)) E.prewarm([{ spr: G.Art.sprite(spec.sprite2, 1), def: G.UNITS[f.unit2] }]); ctl.cryAsk(); } // (while the box stands there, his last form is painted from every side, a little at a time)
        let rows = []; try { rows = B.statRows ? B.statRows() : []; } catch (e) { rows = []; }
        s[P1K] = { kills: B.units.filter((u) => u.team === 1 && !u.alive).length, lost: B.units.filter((u) => u.team === 0 && !u.summoned && !u.alive).length,
          rows: rows.filter((r) => r.team === 0).map((r) => ({ team: 0, spell: r.spell, dmg: r.dmg || 0, tank: r.tank || 0, heal: r.heal || 0, card: r.card ? { uid: r.card.uid } : null, id: r.id, tier: r.tier, summoned: r.summoned, key: r.key })) };
        return;
      }
      // the end of his last stand (won or lost): add phase 1's share if this field only held phase 2
      const P1 = s[P1K];
      if (P1 && ctl.reloaded && s.stats) {
        s.stats.kills = (s.stats.kills || 0) + (P1.kills || 0);
        if (G.runTally) { G.runTally({ statRows: () => P1.rows, units: [] }, won); s.stats.battles = Math.max(0, (s.stats.battles || 0) - 1); }
        s.stats.lost = (s.stats.lost || 0) + (P1.lost || 0);
      }
      if (ctl.stage === 2) s[P1K] = null;
      if (won) s[PK] = 0; // (a loss keeps it: the run ends on Continue, and a retry could only ever be his last form)
    };
    // the pictures of his scene: painted while the screen is black before the fight (js/ui.js making()), or in the quiet of the false victory
    const cine = spec.cine || {}, art = {}, W = (ctl.W = G.WinBreak.board());
    ctl.pic = (k) => { if (art[k] === undefined) { art[k] = null; art[k] = cine.art[k](ctl); } return art[k]; };
    ctl.ready = () => (ctl.stage !== 1 ? [] : [() => { if (spec.sprite2) G.Art.sprite(spec.sprite2, 1); }].concat(Object.keys(cine.art || {}).filter((k) => art[k] === undefined).map((k) => () => { ctl.pic(k); }), spec.sprite2 && G.Eight && G.Eight.lives(spec.sprite2) ? Array.from({ length: UPS + 1 }, (_, i) => () => { G.Eight.frame(spec.sprite2, 1, 'e', FB.upPose(UPS - i)); }) : [])); // (his last form first: it is the largest of them, and used to be painted the moment he climbs out of the ground)
    // the pictures of his roar: asked of the second painter when the false victory is in; what it has not brought shortly before they are wanted is painted here, a little at a time
    let cry = null; ctl.cryAsk = () => { if (!CRIES || cry) return; const R = G.Roar, L = []; for (const [a, st] of G.LOW ? [[0, 4], [2, 4]] : [[0, 4], [2, 4], [1, 2]]) for (let i = a; i < R.N; i += st) L.push(R.pose(spec.sprite2, i)); /* (every fourth first, then those between: should time run short he still moves) */ cry = { L, i: 0, art: null }; G.Eight.want(L.map((p) => [spec.sprite2, 1, 'e', p]), true); };
    ctl.cryPaint = (ms, soon, frames) => { if (!cry) return; const E = G.Eight, t0 = performance.now(); if (!cry.art) { cry.art = FB.cryArt(spec.cry.cols); return; } let must = soon ? Math.min(6, Math.ceil((cry.L.length - cry.i) / Math.max(1, frames))) : 0; /* (so many in every frame that is left, or they won't all be there) */ while (cry.i < cry.L.length && (must-- > 0 || performance.now() - t0 < ms)) { const p = cry.L[cry.i]; if (!soon && G.Easel && G.Easel.on && !E.ready(spec.sprite2, 1, 'e', p)) return; E.frame(spec.sprite2, 1, 'e', p); cry.i++; } };
    // js/scenes.js drawResult has just drawn the box of the false victory (o: what is on it, js/winbreak.js W.fit): get ready for it, or take it as it is once the button was pressed
    ctl.box = (c, o) => {
      if (!ctl.fake()) return; const c2 = ctl.cin; if (W.fit(o)) { if (cine.box) cine.box(ctl, W); for (const f of ctl.ready()) W.job(f); }
      if (!c2) { W.work(G.LOW ? 2 : 3); if (!W.jobs.length) ctl.cryPaint(2); return; } if (!c2.wait) return;
      W.take(c, o); c2.wait = false; c2.coins = o.coins; const B = getB(); if (cine.start) cine.start(c2, ctl, B); else { G.Sfx.play('thud'); if (B) B.shake = Math.max(B.shake || 0, 4); }
    };
    // the trap is sprung: the box is drawn once more, and from then on it is his
    ctl.tear = (x, y, w, h) => { if (!ctl.cin) ctl.cin = { t: 0, x, y, w, h, wait: true, coins: null }; };
    // where the face of his husk is on the screen: { x, y, k: how large a pixel of the field is there }
    ctl.face = () => { const B = getB(), f = B && B.finalFall, m = ctl.M; if (!f || !m || !f.fr) return null; const fr = f.fr, q = fr.face || { x: fr.ax, y: fr.ay * 0.3 }, d = (f.face || -1) < 0 ? -1 : 1; return { x: (m.a * (f.x + (q.x - fr.ax) * d) + m.e - (G.OX || 0)) / G.S, y: (m.d * (f.y + q.y - fr.ay) + m.f - (G.OY || 0)) / G.S, k: m.a / G.S }; };
    ctl.update = (dt) => {
      const B = getB();
      if (B && B.finalFall) B.finalFall.t += dt;
      const c2 = ctl.cin; if (c2 && c2.wait) return false;
      if (c2) {
        c2.t += dt; if (W.jobs.length) W.work(6); else if (!ctl.rise || ctl.rise.t < CRY_AT) ctl.cryPaint(4, c2.t > RISE_AT - 0.6, (ctl.rise ? CRY_AT - ctl.rise.t : RISE_AT + CRY_AT - c2.t) / Math.max(0.004, dt) - 2);
        if (spec.cine && spec.cine.update) spec.cine.update(c2, dt, ctl, B);
        if (c2.t > RISE_AT && !ctl.rise) { ctl.rise = { t: 0, spawned: false }; G.Sfx.play('roar'); }
      }
      const r = ctl.rise;
      if (r) {
        r.t += dt;
        const f = B && B.finalFall;
        if (B && r.t > 0.35 && !r.cr) { r.cr = true; B.shake = Math.max(B.shake || 0, 4); G.Sfx.play('boom'); } if (B && r.t > 1.3 && !r.cr2) { r.cr2 = true; B.shake = Math.max(B.shake || 0, 7); G.Sfx.play('thud'); if (B.api && B.api.FX && f) B.api.FX.dust(f.x, f.y, 16); }
        if (f && r.t < UP_AT && B.api && spec.riseFx) spec.riseFx(B.api, f, dt);
        if (CRIES && f && !r.spawned && r.t > CRY_AT) FB.cryStep(B, f, r.t - CRY_AT, r, spec);
        if (!r.spawned && r.t > SPAWN_AT) { r.spawned = true; if (B) spec.revive(B, { roared: CRIES }); ctl.stage = 2; s[PK] = 2; s.inBattle = s.node; G.Run.save(); restart(); }
        if (r.t > SPAWN_AT + 0.8) { ctl.rise = null; ctl.cin = null; cry = null; W.free(); for (const k in art) delete art[k]; }
      }
      return false;
    };
    // he gets to his feet, and roars
    ctl.getUp = (c, t, f, r, Q) => { if (r.spawned || !spec.sprite2) return; if (CRIES && r.t >= CRY_AT) FB.cry(c, f, r.t - CRY_AT, spec, cry && cry.art); else FB.standUp(c, t, f, r, spec.sprite2, Q); };
    // in the world (inside the camera): his fallen husk, then the rising
    ctl.drawWorld = (c, t) => {
      const B = getB(); if (!B) return; ctl.M = c.getTransform();
      if (VF) VF.tick(voice, B, ctl.stage); // (every frame, before the fight too)
      // the true death: the souls that were in the emperor leave the body, float straight up and come apart in the air (js/story.js; user, 28 Dec: "Make the purple souls after the final boss fight float from out of the body straight up into the air and disperse rather than flying into our camp")
      if (ctl.stage === 2 && B.over && B.winner === 0 && G.Story && G.Story.ascend) { if (ctl.dark == null) { ctl.dark = t; const u = B.units.find((q) => q.card && q.card.uid === 'boss2') || B.units.find((q) => q.team === 1 && q.card && q.card.boss); ctl.from = u ? [u.x, u.y, 30] : [500, 160, 30]; } { const d = B.dying && B.dying.find((q) => q.u && q.u.card && q.u.card.uid === 'boss2'), R = d && d.rag; if (R && R.X && R.X.length) { let lo = 1e9, hi = -1e9; for (const x of R.X) { lo = Math.min(lo, x); hi = Math.max(hi, x); } ctl.from = [R.x0 + R.face * (lo + hi) / 2, d.y || ctl.from[1], Math.max(18, (hi - lo) * 0.4)]; } } /* (wherever the body has fallen) */ const a = t - ctl.dark - 1.4; if (a > 0) G.Story.ascend(c, a, [ctl.from[0], ctl.from[1] - 4, ctl.from[2], 14], { n: 36 }); }
      if (spec.drawWorld && spec.drawWorld(c, t, ctl, B) === true) return;
      const f = B.finalFall, r = ctl.rise;
      if (f && f.spr && !r) { // the husk: on his knees, slumped, dark and smoking
        const src = f.spr.walk[0]._src, sink = ease(f.t / 1.1), fr = (src && G.Eight && G.Eight.lives(src.key) && G.Eight.frame(src.key, src.tier, 'e', { limp: 1, s: Math.round(sink * 12) / 12 })) || f.spr.walk[0], cl = Math.min(1, f.t / 0.8), fade = 1; f.fr = fr;
        c.save(); c.translate(Math.round(f.x), Math.round(f.y)); if ((f.face || -1) < 0) c.scale(-1, 1);
        c.globalAlpha = fade; if (fr === f.spr.walk[0]) { c.scale(1, 1 - 0.32 * sink); c.rotate(0.12 * sink); } // (painted sinking to his knees, js/eight/bosses.js: never a squashed picture)
        c.drawImage(fr.c, -Math.round(fr.ax), -Math.round(fr.ay));
        c.globalAlpha = fade * (0.35 + 0.35 * cl); c.drawImage(G.tintOf ? G.tintOf(fr.c, col.husk) : fr.c, -Math.round(fr.ax), -Math.round(fr.ay));
        c.restore();
        if (!r && Math.random() < 0.35) { c.fillStyle = rgba(col.husk, 0.5); const sx = f.x + (Math.random() - 0.5) * 40, sy = f.y - Math.random() * 70; c.fillRect(sx | 0, sy | 0, 2, 2); }
      }
      if (r && f) { FB.riseGlow(c, t, f, r, col); ctl.getUp(c, t, f, r, { husk: col.husk, tint: col.tint || col.ring }); } // (the light of it at his feet, and he gets up)
    };
    // on screen: the hand's own cinematic (the box is drawn by it, as it was when the button was pressed)
    ctl.drawScreen = (c, t) => {
      const c2 = ctl.cin; if (!c2 || c2.wait) return false;
      if (spec.cine && spec.cine.draw) spec.cine.draw(c, c2, ctl, getB(), t);
      return true;
    };
    return ctl;
  };

  // ===================================================================================================================
  // THE COURTS: who stands with a final boss, always the same four, all of its own people. User, 29 Dec: "I want the bosses to have fitting armies that give them buffs based on their archetypes. Omvara for example should have at least 4 dragon so
  // she wears the bone crown and gets those buffs. She could have a tier 3 wyrmfiend, a tier 2 red dragon, and 2 tier 3 scalehulks, with her counting as the last dragon. I understand this will give her great strength, but that is the point ...
  // Vharzul can have constructs beside him, Vexhara demons, and miasmar undead. Give them the same layout of rarity and tiers": an epic at Tier 3, a legendary at Tier 2, one uncommon twice at Tier 3. The boss is the fifth of them (G.foeTraits, js/data.js).
  // "Ensure army layouts don't cover up the final bosses before the fight": two above, two below, a step before the boss, and nothing of the boss behind any of them (x, y: by hand, measured with work/dens/bossroom.js; nobody moves them afterwards)
  // ===================================================================================================================
  FB.COURTS = {
    miasmar: [['death_knight', 3, 416, 104], ['bone_colossus', 2, 428, 226], ['plague_bearer', 2, 362, 120], ['plague_bearer', 2, 356, 194]],
    vharzul: [['steel_construct', 2, 400, 104], ['primordial', 2, 440, 226], ['clay_golem', 2, 338, 118], ['clay_golem', 2, 366, 196]],
    chain_queen: [['chain_devil', 3, 436, 100], ['pit_fiend', 2, 408, 226], ['hellhound', 2, 372, 118], ['hellhound', 2, 344, 190]],
    omvara: [['wyrmfiend', 3, 317, 198], ['red_dragon', 2, 392, 238], ['drakebrute', 2, 330, 58], ['drakebrute', 2, 318, 104]],
  };
  FB.court = (id) => FB.COURTS[id].filter(([k]) => G.UNITS[k]).map(([k, tier, x, y], i) => ({ card: { id: k, kind: 'unit', tier, uid: 'e' + i }, x, y })).concat([{ card: { id, kind: 'unit', tier: 1, boss: true, uid: 'boss' }, x: G.BOSS_X, y: 146 }]);
  // what the four are worth together, [health, attack]: the share of it that Omvara's crown of bones gives her stays with her in her last form, whoever of them still stands (js/battle.js crownElder)
  FB.courtWorth = (unit) => { const f = L.find((e) => e.unit === unit || e.unit2 === unit), o = [0, 0]; for (const [k, tier] of (f && FB.COURTS[f.unit]) || []) if (G.UNITS[k]) { const s = G.tierStats(G.UNITS[k], tier); o[0] += s.hp * s.count; o[1] += s.atk * s.count; } return o; };

  // ===================================================================================================================
  // THE VOLUME RENDERER: capsules and ellipsoids with a depth and a normal; shade() lights each pixel through
  // the boss's own material callback, then outlines where one volume passes in front of another.
  //   const V = G.FinalBoss.vol(PW, PH, k);  V.cap(A, B, ra, rb, z0, mat, dark) / V.ell(C, rx, ry, rot, z0, mat, dark, rz)
  //   V.shade(imageData, (i, x, y, b, m) => [r, g, b] | null, { lx, ly, lz, outline: [6, 8, 6], depth: 5 })
  //   (coordinates are in the sprite's design units; k is the pixel scale. b: light 0..1 before texture; Uc/Vc: the part's
  //   own coordinates, PART: the part id, DARK: the darkening it was drawn with)
  // ===================================================================================================================
  FB.vol = (PW, PH, k) => {
    const N = PW * PH, V = { PW, PH, k, N, n: 0 };
    const DEP = (V.DEP = new Float32Array(N).fill(-1e9)), NX = (V.NX = new Float32Array(N)), NY = (V.NY = new Float32Array(N)), NZ = (V.NZ = new Float32Array(N));
    const Uc = (V.Uc = new Float32Array(N)), Vc = (V.Vc = new Float32Array(N)), MAT = (V.MAT = new Uint8Array(N)), PART = (V.PART = new Uint16Array(N)), DARK = (V.DARK = new Float32Array(N));
    const put = (V.put = (i, d, nx, ny, nz, u, v, mat, part, dark) => { if (d <= DEP[i]) return; DEP[i] = d; NX[i] = nx; NY[i] = ny; NZ[i] = nz; Uc[i] = u; Vc[i] = v; MAT[i] = mat; PART[i] = part; DARK[i] = dark; });
    V.cap = (A2, B2, ra, rb, z0, mat = 1, dark = 0) => {
      const part = ++V.n, ax = A2[0] * k, ay = A2[1] * k, bx = B2[0] * k, by2 = B2[1] * k, Ra = ra * k, Rb = rb * k;
      const dx = bx - ax, dy = by2 - ay, L2 = dx * dx + dy * dy || 1e-6, Ln = Math.sqrt(L2), R = Math.max(Ra, Rb);
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - R)), x1 = Math.min(PW - 1, Math.ceil(Math.max(ax, bx) + R));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by2) - R)), y1 = Math.min(PH - 1, Math.ceil(Math.max(ay, by2) + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
        const qx = ax + dx * t, qy = ay + dy * t, r = Ra + (Rb - Ra) * t, ex = px - qx, ey = py - qy, d2 = ex * ex + ey * ey;
        if (d2 >= r * r) continue;
        const h = Math.sqrt(r * r - d2);
        put(y * PW + x, z0 * k + h, ex / r, ey / r, h / r, t * Ln, (ex * -dy + ey * dx) / Ln, mat, part, dark);
      }
      return part;
    };
    V.ell = (C, rx, ry, rot, z0, mat = 1, dark = 0, rz) => {
      const part = ++V.n, cxp = C[0] * k, cyp = C[1] * k, RX = rx * k, RY = ry * k, RZ = (rz || Math.min(rx, ry)) * k, cs = Math.cos(rot), sn = Math.sin(rot), R = Math.max(RX, RY);
      const x0 = Math.max(0, Math.floor(cxp - R)), x1 = Math.min(PW - 1, Math.ceil(cxp + R)), y0 = Math.max(0, Math.floor(cyp - R)), y1 = Math.min(PH - 1, Math.ceil(cyp + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const ox = x + 0.5 - cxp, oy = y + 0.5 - cyp, lx = ox * cs + oy * sn, ly = -ox * sn + oy * cs, q = (lx * lx) / (RX * RX) + (ly * ly) / (RY * RY);
        if (q >= 1) continue;
        const h = Math.sqrt(1 - q); let gx = lx / (RX * RX), gy = ly / (RY * RY), gz = h / RZ; const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
        put(y * PW + x, z0 * k + h * RZ, gx * cs - gy * sn, gx * sn + gy * cs, gz, lx, ly, mat, part, dark);
      }
      return part;
    };
    const BAY = [0, 0.5, 0.75, 0.25];
    V.shade = (img, fn, o = {}) => {
      const D = img.data, LX = o.lx != null ? o.lx : -0.48, LY = o.ly != null ? o.ly : -0.72, LZ = o.lz != null ? o.lz : 0.5, LL = Math.hypot(LX, LY, LZ), lx = LX / LL, ly = LY / LL, lz = LZ / LL;
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const i = y * PW + x, m = MAT[i]; if (!m) continue;
        let b = 0.06 + 0.98 * Math.max(0, NX[i] * lx + NY[i] * ly + NZ[i] * lz);
        b -= DARK[i]; b += (BAY[(x & 1) + ((y & 1) << 1)] - 0.375) * 0.09;
        const col = fn(i, x, y, b, m); if (!col) continue;
        const q = i * 4; D[q] = col[0]; D[q + 1] = col[1]; D[q + 2] = col[2]; D[q + 3] = 255;
      }
      const OL = o.outline || [6, 6, 6], dz = (o.depth || 5) * k;
      for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
        const i = y * PW + x; if (!MAT[i] || (o.noOutline && o.noOutline(i))) continue;
        for (const j of [i - 1, i + 1, i - PW, i + PW]) if (MAT[j] && PART[j] !== PART[i] && DEP[j] - DEP[i] > dz) { const q = i * 4; D[q] = OL[0]; D[q + 1] = OL[1]; D[q + 2] = OL[2]; break; }
      }
      return img;
    };
    return V;
  };
  FB.hashN = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  FB.vnoise = (x, y, s) => { const H = FB.hashN, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = H(xi, yi, s), b = H(xi + 1, yi, s), c = H(xi, yi + 1, s), d = H(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  FB.ease = ease; FB.clamp01 = clamp01; FB.rgba = rgba; FB.rgb = rgb;

  G.FinalBoss = FB;

  // ===================================================================================================================
  // SCULPTED VOLUMES for the bosses' side views: their layers, their light, and small helpers
  // ===================================================================================================================
  const A = G.Art;
  // ---------- the volume bosses' layers for the turning views ----------
  // Their bodies are lit pixel by pixel in one go, so what a part hides is never painted. This keeps every volume under its
  // part's name (at) and, only while a frame's layers are being noted, paints the parts one by one: what shows takes the
  // finished pixel, what is hidden its plain ramp. Drawing the frame itself is untouched.
  G.volLayers = (g, PW, PH, k) => {
    const list = [], own = []; let cur = null;
    const L = {
      at(name, o) { cur = { name, o: o || {}, calls: [] }; list.push(cur); },
      wrap: (f, kind) => (...a) => { const p = f(...a); own[p] = list.length - 1; cur.calls.push([kind, a]); return p; }, // kind: 'cap' | 'ell'
      sheet(part, z, col) { own[part] = list.length - 1; cur.calls.push(['sheet', z, col]); }, // a flat painted shape at depth z; col(i): its colour, or null
      paint(img, MAT, PART, ramp) { let on = false; A.part(g, null, { get noted() { on = true; return 1; } }); if (!on) return; // (nobody is noting layers)
        const V = G.FinalBoss.vol(PW, PH, k), N = PW * PH, D = img.data, C = new Array(N), n = Math.hypot(0.48, 0.72, 0.5), lx = -0.48 / n, ly = -0.72 / n, lz = 0.5 / n;
        list.forEach((q, qi) => { if (!q.calls.length) return; V.DEP.fill(-1e9); V.MAT.fill(0);
          for (const [kind, a, col] of q.calls) { if (kind !== 'sheet') { V[kind](...a); continue; } for (let i = 0; i < N; i++) { const c = a > V.DEP[i] && col(i); if (c) { V.put(i, a, 0, 0, 1, 0, 0, 255, 0, 0); C[i] = c; } } }
          const out = new ImageData(PW, PH), O = out.data;
          for (let i = 0; i < N; i++) { const m = V.MAT[i]; if (!m) continue; const j = i * 4, w = MAT[i] ? own[PART[i]] : D[j + 3] > 60 ? 0 : -1; if (w >= 0 && w < qi) continue; // (what shows here is painted earlier: it must stay on top)
            const up = q.o.lift || 0, tone = (dk) => ramp(m, Math.max(0, 0.06 + 0.98 * Math.max(0, V.NX[i] * lx + V.NY[i] * ly + V.NZ[i] * lz) - V.DARK[i] * dk)); // (lift: a far limb, dark in the side view, takes some of the light back as he turns)
            let c = w === qi ? [D[j], D[j + 1], D[j + 2]] : m === 255 ? C[i] : tone(1 - up); if (up && w === qi && m !== 255) { const t = tone(0); c = [c[0] + (t[0] - c[0]) * up, c[1] + (t[1] - c[1]) * up, c[2] + (t[2] - c[2]) * up]; } O[j] = c[0]; O[j + 1] = c[1]; O[j + 2] = c[2]; O[j + 3] = 255; }
          g.clearRect(0, 0, PW, PH); A.part(g, q.name, q.o); g.putImageData(out, 0, 0); A.part(g, null); });
        g.clearRect(0, 0, PW, PH); A.part(g, null); } };
    return L; };
  // ---------- the bosses' sculpting light ----------
  // Takes a G.FinalBoss.vol full of volumes and lights it like one carved figure: volumes of one group (o.grp[part]) melt
  // into each other as muscles do under a hide; hollows darken where something stands beside them; whatever is in front
  // throws its shadow away from the light (upper left, toward you). fn(i, x, y, b, m) picks a pixel's colour from b (0..1),
  // with the melted normals in V.NX/NY/NZ and the cast shadow in V.SH; volumes that pass in front get a dark contour.
  G.volShade = (V, img, fn, o = {}) => {
    const { PW, PH, N, k, DEP, NX, NY, NZ, MAT, PART, DARK } = V, grp = o.grp || [], D = img.data;
    const LX = -0.5, LY = -0.68, LZ = 0.54, LL = Math.hypot(LX, LY, LZ), lx = LX / LL, ly = LY / LL, lz = LZ / LL, hl = Math.hypot(lx, ly), dx = lx / hl, dy = ly / hl, rise = lz / hl;
    // work inside the figure's own box, with each pixel's group at hand
    const GP = new Uint8Array(N); let X0 = PW, X1 = -1, Y0 = PH, Y1 = -1; for (let i = 0; i < N; i++) if (MAT[i]) { const x = i % PW, y = (i / PW) | 0; if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; GP[i] = grp[PART[i]] || 0; }
    const x0 = Math.max(1, X0), x1 = Math.min(PW - 2, X1), y0 = Math.max(1, Y0), y1 = Math.min(PH - 2, Y1);
    // melt: the depth evens out inside a group (never across a big step), and the slope of that gives the soft normals
    const lim = (o.melt || 4) * k; let A0 = DEP.slice(), B0 = DEP.slice();
    for (let pass = 0; pass < (o.passes || 4); pass++) {
      for (let y = y0; y <= y1; y++) for (let i = y * PW + x0, e = y * PW + x1; i <= e; i++) { const g = GP[i]; if (!g) continue; const c = A0[i]; let s = c * 2, n = 2, v;
        if (GP[i - 1] === g && (v = A0[i - 1]) - c < lim && c - v < lim) { s += v; n++; } if (GP[i + 1] === g && (v = A0[i + 1]) - c < lim && c - v < lim) { s += v; n++; }
        if (GP[i - PW] === g && (v = A0[i - PW]) - c < lim && c - v < lim) { s += v; n++; } if (GP[i + PW] === g && (v = A0[i + PW]) - c < lim && c - v < lim) { s += v; n++; } B0[i] = s / n; }
      const t = A0; A0 = B0; B0 = t; }
    const mixW = o.soft == null ? 0.7 : o.soft;
    for (let y = y0; y <= y1; y++) for (let i = y * PW + x0, e = y * PW + x1; i <= e; i++) { const g = GP[i]; if (!g) continue; const c = A0[i];
      const near = (j) => GP[j] === g && Math.abs(A0[j] - c) < lim, l = near(i - 1), r = near(i + 1), u = near(i - PW), d = near(i + PW);
      const gx = l && r ? (A0[i + 1] - A0[i - 1]) / 2 : r ? A0[i + 1] - c : l ? c - A0[i - 1] : 0, gy = u && d ? (A0[i + PW] - A0[i - PW]) / 2 : d ? A0[i + PW] - c : u ? c - A0[i - PW] : 0;
      const q = Math.sqrt(gx * gx + gy * gy + 1), w = mixW * Math.max(0, Math.min(1, (NZ[i] - 0.12) / 0.4)), ax = NX[i] * (1 - w) - (gx / q) * w, ay = NY[i] * (1 - w) - (gy / q) * w, az = NZ[i] * (1 - w) + w / q, L = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
      NX[i] = ax / L; NY[i] = ay / L; NZ[i] = az / L; }
    const SH = (V.SH = new Float32Array(N)), ring = [], ray = []; for (const r of [1.6, 3.6, 6.5]) for (let a = 0; a < 8; a++) ring.push([Math.round(Math.cos(a * 0.7854 + r) * r * k), Math.round(Math.sin(a * 0.7854 + r) * r * k), r * k]);
    const RN = ring.length, reach = Math.round((o.reach || 20) * k), ao = o.ao == null ? 0.5 : o.ao, shK = o.shadow == null ? 0.55 : o.shadow; for (let s = 2; s <= reach; s++) ray.push([Math.round(dx * s), Math.round(dy * s), s * rise + 1.2 * k]);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = y * PW + x, m = MAT[i]; if (!m) continue; const z = DEP[i];
      let occ = 0; for (let j = 0; j < RN; j++) { const q = ring[j], X = x + q[0], Y = y + q[1]; if (X < X0 || Y < Y0 || X > X1 || Y > Y1) continue; const v = (DEP[Y * PW + X] - z) / q[2] - 0.35; if (v > 0) occ += v < 1 ? v : 1; } // (nothing there: far behind)
      let sh = 0; for (let j = 0; j < ray.length && sh < 1; j++) { const q = ray[j], X = x + q[0], Y = y + q[1]; if (X < X0 || Y < Y0) break; const v = (DEP[Y * PW + X] - z - q[2]) / (3.2 * k); if (v > sh) sh = v < 1 ? v : 1; }
      SH[i] = sh; let b = 0.1 + 0.92 * Math.max(0, NX[i] * lx + NY[i] * ly + NZ[i] * lz) * (1 - shK * sh) - (occ / RN) * ao * 2 - DARK[i];
      b += (((x + y) & 1) - 0.5) * 0.022;
      const col = fn(i, x, y, b, m); if (!col) continue; const q = i * 4; D[q] = col[0]; D[q + 1] = col[1]; D[q + 2] = col[2]; D[q + 3] = 255; }
    const OL = o.outline || [8, 7, 9], dz = (o.depth || 4.5) * k, dg = (o.depthIn || 7) * k;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * PW + x; if (!MAT[i]) continue; const z = DEP[i], p = PART[i], g = GP[i];
      for (let s = 0; s < 4; s++) { const j = s === 0 ? i - 1 : s === 1 ? i + 1 : s === 2 ? i - PW : i + PW; if (MAT[j] && PART[j] !== p && DEP[j] - z > (g && GP[j] === g ? dg : dz)) { const q = i * 4; for (let c = 0; c < 3; c++) D[q + c] = OL[c] + (D[q + c] - OL[c]) * 0.16; break; } } }
    return img; };
  // a tone from a ramp of colours, in half steps between them
  G.volRamp = (cols, b) => { const n = cols.length - 1, t = Math.round(Math.max(0, Math.min(1, b)) * n * 2) / 2, i = Math.min(n - 1, Math.floor(t)), f = t - i, a = cols[i], c = cols[i + 1]; return f ? [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f] : i + f >= n ? c : a; };
  // volumes strung along a path: pts [x, y], radii, depths (each a list as long as pts)
  G.volChain = (cap, pts, rad, z, mat, dark) => { for (let i = 0; i < pts.length - 1; i++) cap(pts[i], pts[i + 1], rad[i], rad[i + 1], z[i], mat, dark); };
  G.volCurve = (a, c, b, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([a[0] * u * u + 2 * c[0] * u * t + b[0] * t * t, a[1] * u * u + 2 * c[1] * u * t + b[1] * t * t]); } return o; };
  // a flat face of something hewn or forged, painted into the volume with one normal: poly in drawing units
  G.volFacet = (V, LAY, poly, z, n, mat, dark, col) => { const { PW, PH, N, k } = V, [c, g] = A.canvas(PW, PH); g.fillStyle = '#fff'; g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); g.fill();
    let x0 = PW, x1 = 0, y0 = PH, y1 = 0; for (const [x, y] of poly) { x0 = Math.min(x0, x * k - 1); x1 = Math.max(x1, x * k + 2); y0 = Math.min(y0, y * k - 1); y1 = Math.max(y1, y * k + 2); } x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(PW, Math.ceil(x1)); y1 = Math.min(PH, Math.ceil(y1)); const w = x1 - x0, h = y1 - y0, part = ++V.n, zz = z * k; if (w < 1 || h < 1) return part;
    const md = g.getImageData(x0, y0, w, h).data, on = (i) => { const x = (i % PW) - x0, y = Math.floor(i / PW) - y0; return x >= 0 && y >= 0 && x < w && y < h && md[(y * w + x) * 4 + 3] > 110; }, L = Math.hypot(...n) || 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (md[(y * w + x) * 4 + 3] > 110) { const i = (y + y0) * PW + x + x0; V.put(i, zz, n[0] / L, n[1] / L, n[2] / L, x, y, mat, part, dark || 0); }
    LAY.sheet(part, zz, (i) => on(i) && col); return part; };
})();
