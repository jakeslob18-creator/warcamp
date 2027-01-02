// ===== WARCAMP — particles, gore and battle rendering =====
// a puff of dust: a round blot of whole pixels, painted once for its size (to a quarter pixel) and its colour, then only laid down: one stroke where there were eight to twelve. (x, y): its middle, r: half its width, rgb: 'r,g,b', sq: how high it is for its width
G.puff = (() => { const M = new Map(); if (G.Mem) G.Mem.add(() => M.clear()); return (c, x, y, r, rgb, sq) => { const q = Math.max(1, Math.round(r * 4)), id = rgb + '|' + q + '|' + sq; let v = M.get(id);
  if (v === undefined) { const R = q / 4, J = Math.round(R * sq * 0.923), W = Math.round(R), cv = document.createElement('canvas'); cv.width = Math.max(1, W * 2); cv.height = J * 2 + 1; const g = cv.getContext('2d'); g.fillStyle = `rgb(${rgb})`; for (let j = -J; j <= J; j++) { const w = Math.round(R * Math.sqrt(Math.max(0, 1 - (j / (R * sq)) ** 2))); if (w > 0) g.fillRect(W - w, J + j, w * 2, 1); } if (M.size > 400) M.clear(); M.set(id, (v = W ? { cv, W, J } : null)); }
  if (v) c.drawImage(v.cv, x - v.W, y - v.J); }; })();
G.FX = function (B, R1) {
  let idle = 0; const R = () => (idle ? Math.random() : R1()); // (idle: what a falling body stirs up is rolled with other dice than the battle's: how it lands never changes how the fight goes on)
  const P = B.parts, T = B.T;
  const add = (o) => { if (P.length < 1400) P.push(o); };
  const palCache = G._pal || (G._pal = new Map());
  function palette(u) {
    const key = u.def.sprite; if (palCache.has(key)) return palCache.get(key);
    const c = u.spr.walk[0].c, sk = u.spr.walk[0].skin, out = []; if (sk) { const [w, h, m, ...cols] = sk, b = atob(m); for (let i = 0; i < 400 && out.length < 14; i++) { const p = (R() * w * h) | 0; if (b.charCodeAt(p >> 3) >> (p & 7) & 1) out.push(cols[out.length % cols.length]); } palCache.set(key, out); return out; } // (its painter names the colours: js/eight/oddities.js)
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < 400 && out.length < 14; i++) { const p = ((R() * c.width * c.height) | 0) * 4; if (d[p + 3] && d[p] + d[p + 1] + d[p + 2] > 90) out.push(`rgb(${d[p]},${d[p + 1]},${d[p + 2]})`); }
    if (!out.length) out.push('#888'); palCache.set(key, out); return out;
  }
  const RAGEV = { impact(x, sp, R) { idle = 1; try { this.lands(x, sp, R); } finally { idle = 0; } }, lands(x, sp, R) {
    const big = R.big, first = R.hits === 0; F.dust(x, R.y, Math.max(1, Math.min(big ? 22 : 7, Math.round(sp / (big ? 16 : 45)))));
    if (first) { if (big) { B.shake = Math.max(B.shake, Math.min(9, 3 + sp / 60)); T.trample(x, R.y, R.P.size * 0.4, 1); if (G.Sfx && !F.hush) G.Sfx.play('thud'); } if (R.stain) T.bleed(x, R.y, big ? 0.5 : 0.3, R.stain); }
  } };
  G.RAG_CAP = G.RAG_CAP || 24; const ragRoom = () => { let n = 0; for (const d of B.dying || []) if ((d.rag || d.st) && ++n >= G.RAG_CAP) return false; return true; }; // how many bodies are being simulated at once
  // A body whose fall isn't worked out yet (js/ragdoll.js soon) stands as it was seen last till the painter's thread has done it: a tenth of a second or two, never longer than `most` ms by the clock; then it is done here, as it always was.
  // (User's list, 1 Jan: "death of hydra T3 54 ms".) d.st: what is seen of it meanwhile, kept with the fall, so that the fight shown again shows the same (js/replay.js); WAIT: what is to be done then: got() its picture, fall(), and whatever else waited for it (F.later).
  // Not in a fight nobody looks at, nor one in the air, in somebody's grip, or getting up just now: those fall at once
  const WAIT = new Map(), stands = (d, u, S, rb, most, arms, got, fall) => { if (!B.iconHits || !u._pic || u.held || u.gone || u.drawHook || u._rz || u._cwBy || u.alt + u.z > 6) return false; let here = null, st = null; try { here = G.Ragdoll.soon(S, rb, u); st = here && G.asSeen(u, B, arms); } catch (e) { st = null; } if (!st) return false; d.st = st; WAIT.set(d, { here, got, fall, arms, t0: performance.now(), most, n: 0, then: [] }); return true; };
  const falls = (d, now) => { const w = WAIT.get(d); if (!w) { d.st = null; return true; } if (!now && performance.now() - w.t0 < w.most && G.Easel.on) { if (!w.n && !w.here()) return false; if (w.n++ < 2) { const t0 = performance.now(); try { w.got(w.n); } catch (e) { w.most = 0; } if (G.Slow) G.Slow.did(() => `${d.def && d.def.id} about to fall (${w.n})`, t0); return false; } } // (its wounds painted on, its parts cut out of that, and the fall: each in a frame of its own)
    const t1 = performance.now(); WAIT.delete(d); d.st = null; try { w.fall(); } catch (e) { d.rag = null; console.warn('[warcamp] fall', d.def && d.def.id, e && e.stack); } if (G.Slow) G.Slow.did(() => `fall of ${d.def && d.def.id}`, t1); for (const f of w.then) f(); return true; };
  const F = {
    text: (x, y, s, c, sz = 1) => B.texts.push({ x, y, s, c, sz, t: 0.9, vy: -26 }),
    // what a hit knocks out of a body, by its material (G.matOf): flesh bleeds in its own colour; undead ooze dark ichor;
    // demons spill dark ichor and embers; insects green ichor; a treant sheds bark chips, sap and leaves; machines throw
    // sparks and shards and leak oil; stone and bone chip; ice shatters and drips; magma spits embers; a mimic splinters and
    // spills coins; spirits only shed motes. Wet drops stain the ground in their own colour where they land
    blood(x, y, z, n, dir, u) {
      const def = u && u.def, sto = !!(u && u.status && u.status.stone > 0), mat = sto ? 'stone' : u && u.soulOf ? 'spirit' : def ? G.matOf(def) : 'flesh', bc = sto ? ['#6f6c66', '#8f8b82', '#b4afa4'] : def ? G.bloodOf(def) : G.BLOODC.flesh, st = sto ? null : def ? G.stainOf(def) : 'red'; // (sto: turned to stone, js/units/basilisk.js)
      const pal = !sto && u && u.spr && u.def && u.def.sprite ? palette(u) : null, own = () => (pal && R() < 0.55 ? pal[(R() * pal.length) | 0] : bc[(R() * 3) | 0]);
      const drop = (c, sz, stain) => add({ k: 'b', x, y, z, vx: (R() - 0.5) * 50 + dir * R() * 50, vy: (R() - 0.5) * 24, vz: 30 + R() * 70, life: 2, c, s: sz || (R() < 0.2 ? 2 : 1), g: 320, dry: !stain, st: stain });
      const chip = (c, w, h, sp) => add({ k: 'gib', x, y, z, vx: ((R() - 0.5) * 60 + dir * R() * 55) * (sp || 1), vy: (R() - 0.5) * 26, vz: (40 + R() * 70) * (sp || 1), life: 2.5, c, w: w || 1, h: h || 1, g: 360, bounce: 1, dry: true, small: 1 });
      const spark = (c, k) => add({ k: 'p', x, y, z, vx: ((R() - 0.5) * 120 + dir * R() * 70) * (k || 1), vy: (R() - 0.5) * 40, vz: (20 + R() * 90) * (k || 1), life: 0.12 + R() * 0.22, c, s: 1, g: 300, fade: 1 });
      const dust = (c, m) => { for (let i = 0; i < m; i++) add({ k: 'p', x: x + (R() - 0.5) * 5, y, z: z + (R() - 0.5) * 4, vx: (R() - 0.5) * 24 + dir * 10, vy: (R() - 0.5) * 8, vz: 4 + R() * 14, life: 0.35 + R() * 0.35, c, s: 2, g: 0, fade: 1 }); };
      if (mat === 'spirit') { for (let i = 0; i < Math.ceil(n / 3); i++) F.mote(x + (R() - 0.5) * 6, y, z + (R() - 0.5) * 6, R() < 0.3 ? '#ffffff' : u && u.soulOf ? '#8fd0fa' : G.elemColOf(def || {}), 0.4); return; }
      for (let i = 0; i < n; i++) {
        const q = R();
        switch (mat) {
          case 'wood': if (q < 0.45) chip(R() < 0.7 ? ['#3a2414', '#5a3a20', '#7a5432'][(R() * 3) | 0] : '#d8b878', R() < 0.4 ? 2 : 1, 1); // bark chips, pale heartwood
            else if (q < 0.75) drop(R() < 0.5 ? bc[1] : bc[2], 1, st); // sap
            else add({ k: 'p', x: x + (R() - 0.5) * 6, y, z: z + R() * 6, vx: (R() - 0.5) * 30 + dir * 12, vy: (R() - 0.5) * 10, vz: 10 + R() * 30, life: 1.2 + R() * 0.8, c: ['#2e6a26', '#4a9a34', '#7ac048'][(R() * 3) | 0], s: R() < 0.3 ? 2 : 1, g: 40, sway: 14, ph: R() * 6, fade: 1 }); // a leaf, drifting down
            break;
          case 'plant': if (q < 0.5) drop(R() < 0.5 ? bc[1] : bc[2], 0, st); // green-amber sap, torn stems and petals, a leaf
            else if (q < 0.76) chip(own(), R() < 0.4 ? 2 : 1, 1);
            else add({ k: 'p', x: x + (R() - 0.5) * 6, y, z: z + R() * 6, vx: (R() - 0.5) * 34 + dir * 14, vy: (R() - 0.5) * 10, vz: 12 + R() * 34, life: 1 + R() * 0.7, c: ['#1f6a4e', '#3fae7a', '#7fd8a0'][(R() * 3) | 0], s: R() < 0.3 ? 2 : 1, g: 44, sway: 14, ph: R() * 6, fade: 1 });
            break;
          case 'metal': if (q < 0.5) spark(R() < 0.35 ? '#ffffff' : R() < 0.6 ? '#ffe680' : '#ffb040');
            else if (q < 0.8) chip(own(), R() < 0.3 ? 2 : 1, 1); // shards and bolts
            else drop(R() < 0.5 ? '#141218' : '#2a2830', 1, st); // oil
            break;
          case 'stone': if (q < 0.7) chip(own(), R() < 0.4 ? 2 : 1, R() < 0.3 ? 2 : 1); else dust(R() < 0.5 ? '#a89e90' : '#8a8276', 1); break; // chips and grit
          case 'bone': if (q < 0.6) chip(R() < 0.7 ? bc[1] : bc[2], R() < 0.35 ? 2 : 1, 1); else dust(R() < 0.5 ? '#d8d0bc' : '#a8a090', 1); break; // bone chips and dust
          case 'ice': if (q < 0.6) chip(R() < 0.5 ? '#e8f8ff' : R() < 0.5 ? '#a8d8f0' : '#6aa8d8', R() < 0.3 ? 2 : 1, 1); else drop(R() < 0.5 ? '#9ad0f0' : '#d8f0ff', 1, st); break; // shards, meltwater
          case 'magma': if (q < 0.55) spark(R() < 0.5 ? '#ff6a14' : '#ffd060', 0.7); else chip(R() < 0.6 ? '#2a1a14' : '#ff7a2a', 1, 1); break; // embers, cooled crust
          case 'chest': if (q < 0.7) chip(own(), R() < 0.45 ? 2 : 1, 1); else chip(R() < 0.5 ? '#ffd23a' : '#e0a020', R() < 0.3 ? 2 : 1, 1, 1.1); break; // splinters, coins
          case 'infernal': if (q < 0.28) spark(R() < 0.5 ? '#ff7a2a' : '#ffc040', 0.6); else drop(R() < 0.5 ? bc[1] : bc[2], 0, st); break; // dark ichor, embers
          default: drop(R() < 0.5 ? bc[1] : bc[2], 0, G.WET.has(mat) ? st : null); // flesh, undead, insect ichor: drops
        }
      }
      if (def && G.COINY.has(def.id) && mat !== 'chest' && R() < 0.5) chip(R() < 0.5 ? '#ffd23a' : '#e0a020', 1, 1, 1.1); // (the coin golem sheds a coin now and then)
      if (mat === 'metal' && n >= 6 && R() < 0.5) add({ k: 'p', x, y, z: z + 3, vx: (R() - 0.5) * 8 + dir * 6, vy: 0, vz: 10 + R() * 8, life: 0.9, c: '#d8dce0', s: 2, g: 0, fade: 1, grow: 1, max: 5 }); // a hiss of steam
    },
    // (at most G.RAG_CAP bodies are simulated at once: a mass death past that, all in the same moment, falls the old animated
    // way, or is just the spray of chunks when blown apart, so a huge blast never stalls the battle)
    gibs(u, power, src) { // one-shot: the body blows apart at its joints (head, arms, torso, legs fly and land) in a spray of chunks and blood
      if (G.Deaths && G.Deaths.start(B, u, src, null, 1 + power * 0.5)) return; // (light, ash, smoke, water and stone fly apart in their own way: js/deaths.js)
      const S = u.spr, body = G.bodyOf(u.def, S), mat0 = G.matOf(u.def); let rag = null;
      const rb = (u.def.holeFight || u.def.passive === 'tentacle') && G.Ragdoll && G.Ragdoll.ok('wurm') ? 'wurm' : body; // (blown apart, a wurm's root stays in its hole)
      if (G.Ragdoll && G.Ragdoll.ok(rb) && S && S.walk && mat0 !== 'spirit' && ragRoom()) { // the body comes apart at its joints (js/ragdoll.js)
        const rfOf = () => (rb === 'wurm' ? S.walk[0] : (G.Ragdoll.pick && G.Ragdoll.pick(S, body, u)) || S.walk[0]), dir = src ? (Math.sign(u.x - src.x) || -u.face) : -u.face, air = u.alt + u.z > 6;
        const d = { u, rag: null, x: u.x, y: u.y, face: u.face, body, mat: mat0, def: u.def, age: 0.1, alt: 0, rad: u.rad }, mvx = u.mvx || 0; let q = null; const got = () => q || (q = ((rf) => ({ f: rf, src: G.woundOf(rf.c, mat0, 3, G.bloodOf(u.def), true) }))(rfOf()));
        const burst = () => { d.age = 0.1; d.rag = G.Ragdoll.make(Object.assign({ body: rb, mat: mat0, x: u.x, y: u.y, face: u.face, alt: air ? u.alt + u.z : 0,
          kd: dir * u.face, explode: power, mvx, wl: 4, wr: (T.W || 640) - 4, walls: T.solidsAt ? T.solidsAt(u.y) : null, big: u.big || u.rad > 17 }, got())); if (d.rag) { d.rag.stain = G.stainOf(u.def); d.rag.veil = u.def.veil; if (u.scars) G.Ragdoll.mark(d.rag, u, u.scars); } };
        if (!air && stands(d, u, S, rb, 250, false, got, burst)) { d.boom = 1; d.age = 0; rag = d; } else { burst(); rag = d.rag; } // (the spray of it is there at once; what it held falls out of it at once as well: js/battle.js kill)
        if (rag) (B.dying || (B.dying = [])).push(d);
      }
      if (u.def.holeFight && G.WurmFx) { const hc = T.dirtCol ? T.dirtCol() : [110, 80, 55]; B.decals.push({ k: 'hole', part: 'back', x: u.x, y: u.y, col: hc }, { k: 'hole', part: 'front', x: u.x, y: u.y, col: hc }); } // its burrow stays
      // the spray of chunks: in the body's own colours, plus what it's made of (wet gore only for things that bleed;
      // a machine's bolts and plates, a treant's bark and leaves, a mimic's splinters and coins), then the stain it leaves
      const pal = palette(u), n = Math.round((u.big ? 40 : 8 + u.rad * 1.2) * Math.min(2, power) * (rag ? 0.5 : 1)), h = u.spr.h, mat = mat0, bc = G.bloodOf(u.def), st = G.stainOf(u.def);
      const meat = G.WET.has(mat) ? bc[0] : null, extra = mat === 'wood' ? ['#3a2414', '#5a3a20', '#4a9a34'] : mat === 'metal' ? ['#2a2c32', '#c8ccd6', '#141218'] : mat === 'chest' ? ['#ffd23a', '#e0a020'] : mat === 'bone' ? [bc[1], bc[2]] : mat === 'plant' ? ['#1f6a4e', '#3fae7a'] : null;
      for (let i = 0; i < n; i++) { const q = R(), c = meat && q < 0.35 ? meat : extra && q < 0.3 ? extra[(R() * extra.length) | 0] : pal[(R() * pal.length) | 0];
        add({ k: 'gib', x: u.x + (R() - 0.5) * u.rad, y: u.y + (R() - 0.5) * 4, z: u.alt + u.z + R() * h, vx: (R() - 0.5) * 140 * power, vy: (R() - 0.5) * 70 * power, vz: 60 + R() * 140 * power,
          life: 9, c, w: 1 + ((R() * (u.big ? 5 : 3)) | 0), h: 1 + ((R() * (u.big ? 4 : 2)) | 0), g: 360, bounce: 1, dry: !(meat && c === meat), st }); }
      F.blood(u.x, u.y, u.alt + h * 0.5, 22 + n, 0, u);
      if (st) for (let i = 0; i < (meat || mat === 'metal' || mat === 'wood' ? 10 : 6); i++) T.bleed(u.x + (R() - 0.5) * u.rad * 3, u.y + (R() - 0.5) * u.rad * 1.6, 0.35, st); // a pool: blood, ichor, sap, an oil slick, grit, bone dust
      if (!meat) F.dust(u.x, u.y, u.big ? 24 : 10);
      if (mat === 'metal') { for (let i = 0; i < (u.big ? 5 : 2); i++) F.smoke(u.x + (R() - 0.5) * u.rad, u.y); for (let i = 0; i < 14; i++) F.blood(u.x, u.y, u.alt + h * 0.4, 1, 0, u); }
    },
    corpse(u) { B.decals.push({ k: 'corpse', u, x: u.x, y: u.y, face: u.face }); const st = u.def ? G.stainOf(u.def) : 'red'; if (st) { T.bleed(u.x, u.y, 0.5, st); T.bleed(u.x + u.face * -3, u.y + 1, 0.3, st); } },
    // animated death: topple (bipeds), buckle and slump (quadrupeds), crash from the sky (flyers), crumble (constructs),
    // dissipate (spirits), collapse into bones (skeletons). Ends in a resting corpse decal (or rubble / nothing).
    die(u, src, how) {
      { const z = G.Deaths && G.Deaths.start(B, u, src, how); if (z) { if (z.limp && z.limp.dice) F.quiet(() => F.die(u, src, how)); return z; } } /* (dice: its old fall is reckoned unseen, so that the battle's dice roll on as they always did) */ // what isn't flesh and blood has a death of its own (js/deaths.js)
      const S = u.spr, body = G.bodyOf(u.def, S), mat = G.matOf(u.def), air = u.alt + u.z > 6; how = how || {};
      const dir = src ? (Math.sign(u.x - src.x) || -u.face) : -u.face, big = u.big || u.rad > 17, small = !big && (u.rad < 7 || (u.def.count || 1) >= 3);
      const T0 = { biped: 0.62, quad: 0.72, spider: 0.5, blob: 0.6, serpent: 0.95, bones: 0.38, construct: 0.55, spirit: 0.8 }[body] || 0.6;
      const d = { u, spr: S, body, mat, def: u.def, x: u.x, y: u.y, face: u.face, dir, sign: dir === u.face ? 1 : -1, t: 0, T: T0 * (big ? 1.55 : small ? 0.75 : 1),
        f: S.walk[0], ff: air && S.fly ? S.fly[0] : null, alt: air ? u.alt + u.z : 0, vz: 0, spin: 0, big, small, hit: false, rad: u.rad, h: S.h || S.walk[0].ay };
      if (air && body === 'spirit') d.alt = 0; if (d.f.stk && G.StalkEyes) { d.T = G.StalkEyes.FALL / 0.55; d.over = how.over || 0; d.wr = (T.W || 640) - 8; } // (js/watcher.js: time for every one of its arms to go limp)
      if (u.def.holeFight && G.WurmFx) d.hole = T.dirtCol ? T.dirtCol() : [110, 80, 55]; // a burrower dies in its burrow: the hole stays (js/units/beasts.js G.WurmFx)
      const rb = (u.def.holeFight || u.def.passive === 'tentacle') && G.Ragdoll && G.Ragdoll.ok('wurm') ? 'wurm' : body; // (rooted in the hole, it slumps over the rim)
      if (G.Ragdoll && G.Ragdoll.ok(rb) && ragRoom()) { // limp physics: the body buckles, topples or is thrown, then settles into a corpse
        const Sh = !u.altPose && (u.unarmed || u.oneLeft) && G.hasUnarmed(S) ? G.barePick(S, u.unarmed ? 'unarmed' : 'one') : S, rfOf = () => (rb === 'wurm' ? S.walk[0] : (G.Ragdoll.pick && G.Ragdoll.pick(Sh, body, u)) || Sh.walk[0]); // (its weapon thrown: it falls with empty hands) // (upright bodies die from the stride frame: each leg shows whole) even a flyer killed in the air goes limp: wings fold, legs dangle, and it tumbles down
        const mvx = u.mvx || 0; let q = null; const got = (n) => { if (!q) { const rf = rfOf(); q = { f: rf, src: G.woundOf(rf.c, mat, 3, G.bloodOf(u.def), true) }; } else if (n) G.Ragdoll.warm(q.f, rb, q.src); return q; };
        const fall = () => { d.rag = G.Ragdoll.make(Object.assign({ body: rb, mat, x: u.x, y: u.y, face: u.face, alt: air && rb !== 'wurm' ? u.alt + u.z : 0,
          kd: dir * u.face, over: how.over || 0, heavy: !!how.heavy, ranged: !!how.ranged, mvx, wl: 4, wr: (T.W || 640) - 4, walls: T.solidsAt ? T.solidsAt(u.y) : null, big, fl: air && u._fg && u._fg.l == null ? u._fg : null, flv: [u.vx, u.vz] }, got())); if (!d.rag) return;
          d.rag.stain = G.stainOf(u.def); d.rag.veil = u.def.veil; u._rag = d.rag;
          if (u.stuckW && G.Ragdoll.stick(d.rag, u)) u.stuckW = null; // the weapons in it stay in the corpse
          if (u.scars) G.Ragdoll.mark(d.rag, u, u.scars); }; // and the wounds others left
        if (air || !stands(d, u, Sh, rb, 500, true, got, fall)) fall();
      }
      d.stain = G.stainOf(u.def);
      (B.dying || (B.dying = [])).push(d);
      const bc = G.bloodOf(u.def), cx = u.x, top = d.alt + d.h * 0.5;
      if (body === 'construct') { // crumble: chunks in the unit's own colours + a dust cloud
        const pal = palette(u), n = Math.min(60, Math.round((big ? 40 : 10) + u.rad * 0.9));
        for (let i = 0; i < n; i++) add({ k: 'gib', x: cx + (R() - 0.5) * u.rad * 1.4, y: u.y + (R() - 0.5) * 4, z: d.alt + R() * d.h, vx: (R() - 0.5) * 90 + dir * 25, vy: (R() - 0.5) * 40, vz: 20 + R() * 90,
          life: 9, c: pal[(R() * pal.length) | 0], w: 1 + ((R() * (big ? 4 : 3)) | 0), h: 1 + ((R() * (big ? 3 : 2)) | 0), g: 380, bounce: 1, dry: true });
        F.dust(cx, u.y, big ? 26 : 10); if (mat === 'magma') for (let i = 0; i < 6; i++) F.smoke(cx + (R() - 0.5) * u.rad, u.y); if (big) B.shake = Math.max(B.shake, 6);
        if (mat === 'metal') { F.blood(cx, u.y, top, big ? 16 : 8, dir, u); for (let i = 0; i < (big ? 5 : 2); i++) F.smoke(cx + (R() - 0.5) * u.rad, u.y); } // sparks, a last hiss of steam
        if (mat !== 'spirit' && d.stain) for (let i = 0; i < (big ? 6 : 3); i++) T.bleed(cx + (R() - 0.5) * u.rad * 2, u.y + (R() - 0.5) * u.rad, 0.3, d.stain); // its oil, grit or meltwater where it fell
      } else if (body === 'spirit') {
        const ec = G.elemColOf(u.def); for (let i = 0; i < (big ? 30 : 14); i++) add({ k: 'p', x: cx + (R() - 0.5) * u.rad * 1.6, y: u.y, z: R() * d.h, vx: (R() - 0.5) * 30, vy: (R() - 0.5) * 8, vz: 10 + R() * 30, life: 0.6 + R() * 0.6, c: R() < 0.3 ? '#ffffff' : ec, s: R() < 0.3 ? 2 : 1, g: 0, fade: 1 });
      } else if (mat !== 'spirit') {
        F.blood(cx, u.y, top, small ? 4 : 10, dir, u);
        if (body === 'biped' && !small && !['Beasts', 'Aberrations', 'Plants'].includes(u.def.race) && R() < 0.75) // the weapon flies out of the hand
          add({ k: 'gib', x: cx + u.face * u.rad * 0.6, y: u.y + 1, z: d.alt + d.h * 0.55, vx: -dir * (20 + R() * 30), vy: (R() - 0.5) * 16, vz: 50 + R() * 40, life: 9, c: R() < 0.5 ? '#c8ccd4' : '#9a9ea8', w: big ? 6 : 3, h: 1, g: 360, bounce: 1, dry: true });
      }
      return d;
    },
    // death for something that isn't a unit (e.g. a rider's mount): { spr, x, y, face, alt, body, def, dir }
    dieAt(o) {
      const fake = { spr: o.spr, def: o.def || { id: o.id || 'mount', sprite: o.id || 'mount', race: o.race || 'Beasts', body: o.body || 'quad' }, x: o.x, y: o.y, face: o.face || 1, alt: o.alt || 0, z: 0, big: !!o.big, rad: o.rad || 12, copy: o.copy }; // (copy: the mount of a Facetaker's copy, clay like the rest of it)
      return F.die(fake, o.dir ? { x: o.x - o.dir } : null);
    },
    // what has to be reckoned, for its dice are the battle's own, but isn't to be seen or heard: a body that a ray turns to dust dies its old death in here (js/deaths.js dust).
    // Whatever that throws up is marked (hs: a body, gh: a particle) and never drawn, stains nothing, leaves nothing lying and no trampled patch to be seen; the hole it lived in stays
    idly(fn) { const i0 = idle; idle = 1; try { return fn(); } finally { idle = i0; } }, // (with other dice than the battle's)
    quiet(fn) { const L = B.dying || (B.dying = []), n0 = L.length, n1 = P.length, n2 = B.decals.length, n3 = B.sortFx ? B.sortFx.length : 0, sk = B.shake, bl = T.bleed, tr = T.trample, S = G.Sfx, q = S && S.quiet, h = F.hush; F.hush = 1; T.bleed = () => {}; T.trample = (x, y, r, a) => tr(x, y, r, a, true); if (S) S.quiet = true;
      try { return fn(); } finally { F.hush = h; T.bleed = bl; T.trample = tr; if (S) S.quiet = q; B.shake = sk; for (let i = n0; i < L.length; i++) L[i].hs = 1; for (let i = n1; i < P.length; i++) P[i].gh = 1; for (let i = B.decals.length - 1; i >= n2; i--) if (B.decals[i].k !== 'hole') B.decals.splice(i, 1); if (B.sortFx && B.sortFx.length > n3) B.sortFx.length = n3; } },
    // fn: as soon as that body falls. false: it isn't standing, or what was in it has dropped out already: do it now
    later(u, fn) { for (const [d, w] of WAIT) if (d.u === u && w.arms) { w.then.push(fn); return true; } return false; },
    standing(u) { for (const d of WAIT.keys()) if (d.u === u) return true; return false; },
    // it must fall this very moment (somebody raises it: js/rising.js, js/units/dawnwyrm.js)
    down(u) { for (const d of [...WAIT.keys()]) if (d.u === u) falls(d, true); },
    dyingUpdate(dt) {
      const L = B.dying; if (WAIT.size) for (const [d, w] of WAIT) if (!L || !L.includes(d)) { WAIT.delete(d); d.st = null; for (const f of w.then) f(); } /* (taken away while it stood) */ if (!L || !L.length) return;
      for (let i = L.length - 1; i >= 0; i--) { const d = L[i]; if (d.hs) F.quiet(() => F.dying1(L, d, i, dt)); else F.dying1(L, d, i, dt); }
    },
    dying1(L, d, i, dt) {
      { d.age = (d.age || 0) + dt;
        if (d.dz) { if (G.Deaths.step(d, dt)) L.splice(i, 1); return; } // (js/deaths.js)
        if (d.st) { if (!falls(d)) return; if (d.boom && !d.rag) { L.splice(i, 1); return; } } // (it stands till its fall is ready)
        if (d.f && d.f.stk && G.StalkEyes) { const hit = G.StalkEyes.update(d, dt); // the Gallows Squid: a sack that folds over, arms that flop (js/watcher.js)
          if (hit) { F.dust(d.x, d.y, d.big ? 12 : 5); if (d.big && hit > 90) B.shake = Math.max(B.shake, 5); if (d.stain) { T.bleed(d.x, d.y, d.small ? 0.25 : 0.5, d.stain); T.bleed(d.x + d.dir * 4, d.y + 1, 0.25, d.stain); } }
          if (d.stk.done) { L.splice(i, 1); const r = G.StalkEyes.rest(d); B.decals.push({ k: 'dead', r, x: Math.round(d.x), y: Math.round(d.y), face: r.face }); } return; }
        if (d.rag) {
          const done = G.Ragdoll.step(d.rag, dt, RAGEV); d.alt = d.rag.air;
          if (done) { L.splice(i, 1); const r = G.Ragdoll.bake(d.rag); if (d.hole) B.decals.push({ k: 'hole', part: 'back', x: d.x, y: d.y, col: d.hole });
            if (r && !(d.u && d.u._felled)) B.decals.push({ k: 'dead', r, x: Math.round(d.rag.x0), y: Math.round(d.y), face: d.face, u: d.u }); // (a treant lies there withered: js/deaths.js)
            if (d.hole) B.decals.push({ k: 'hole', part: 'front', x: d.x, y: d.y, col: d.hole }); } // (the burrow's near lip over the corpse's root)
          return;
        }
        if (d.alt > 0) { // falling out of the sky: gravity and a little spin, then a crash
          d.vz += 420 * dt; d.alt -= d.vz * dt; d.spin = Math.min(0.7, d.spin + dt * (d.big ? 0.8 : 1.6)); d.x += d.dir * 10 * dt;
          if (d.alt <= 0) { d.alt = 0; d.ff = null; d.spin = 0; F.dust(d.x, d.y, d.big ? 30 : 10); B.shake = Math.max(B.shake, d.big ? 9 : 2); if (d.big) { T.trample(d.x, d.y, d.rad * 0.9, 1); T.crater(d.x, d.y, d.rad * 0.4); } d.t = d.T * 0.55; }
          return;
        }
        d.t += dt; const p = d.t / d.T, imp = { biped: 0.72, quad: 0.82, spider: 0.6, blob: 0.7, serpent: 0.75, bones: 0.7 }[d.body];
        if (d.body !== 'spirit' && d.body !== 'construct' && p < (imp || 0.7)) d.x += d.dir * (d.small ? 16 : d.big ? 5 : 10) * dt * (1 - p);
        if (d.body === 'spirit' && R() < dt * 30) F.mote(d.x + (R() - 0.5) * d.rad * 1.4, d.y, d.h * (0.2 + R() * 0.7), R() < 0.3 ? '#ffffff' : G.elemColOf(d.def), 0.5);
        if (imp && !d.hit && p >= imp) { d.hit = true; // impact
          const hx = d.body === 'biped' ? d.x + d.face * d.sign * d.h * 0.5 : d.x;
          F.dust(hx, d.y, d.big ? 28 : d.small ? 3 : 8); if (d.body === 'biped') F.dust(d.x, d.y, d.small ? 1 : 3);
          if (d.big) { B.shake = Math.max(B.shake, 8); T.trample(d.x, d.y, d.rad * 0.9, 1); const pal = d.u && d.u.spr ? palette(d.u) : ['#6a5a4a'];
            for (let k = 0; k < 14; k++) add({ k: 'gib', x: hx + (R() - 0.5) * d.rad, y: d.y + (R() - 0.5) * 4, z: 2, vx: (R() - 0.5) * 90, vy: (R() - 0.5) * 30, vz: 30 + R() * 60, life: 6, c: R() < 0.5 ? '#6a5a44' : pal[(R() * pal.length) | 0], w: 2, h: 1, g: 360, bounce: 1, dry: true }); }
          if (d.stain) { T.bleed(d.x, d.y, d.small ? 0.25 : 0.55, d.stain); T.bleed(hx, d.y + 1, d.small ? 0.15 : 0.35, d.stain); }
        }
        if (p >= 1) { L.splice(i, 1);
          if (d.body === 'bones') B.decals.push({ k: 'dead', r: G.bonesOf(d.f, d.big), x: d.x, y: d.y, face: d.face, u: d.u });
          else if (d.stk) { const r = G.StalkEyes.rest(d); B.decals.push({ k: 'dead', r, x: Math.round(d.x), y: Math.round(d.y), face: r.face }); }
          else if (d.body !== 'spirit' && d.body !== 'construct' && !(d.u && d.u._felled)) B.decals.push({ k: 'dead', r: G.restOf(d.f, d.body, d.sign, d.mat), x: d.x, y: d.y, face: d.face, u: d.u });
        }
      }
    },
    // a big flyer comes down: its last wingbeats press the dust out in a ring that rolls away from it, thins and settles (over water: rings
    // and spray). half of it lies behind the creature, half before it
    landing(u) { const T = B.T, x = u.x, y = u.y, big = Math.min(26, u.rad), n = Math.round(16 + big * 1.3), t0 = B.time;
      if (T.isWater && T.isWater(x, y)) { for (let k = 0; k < 3; k++) B.rings.push({ x, y, r: 3 + k * 4, R: big * 1.5 + 8 + k * 9, t: 0.45 + k * 0.16, c: '#cfe8f4' }); for (let i = 0; i < n; i++) { const a = R() * 6.283; add({ k: 'p', x: x + Math.cos(a) * big * 0.7, y: y + Math.sin(a) * big * 0.3, z: 1, vx: Math.cos(a) * 46, vy: Math.sin(a) * 18, vz: 24 + R() * 30, life: 0.5 + R() * 0.3, c: R() < 0.5 ? '#e8f6ff' : '#a8d0e4', s: 1, g: 120, fade: 1 }); } return; }
      const snow = T.style === 'snow' || T.style === 'ice', d0 = snow ? [214, 224, 234] : T.dirtCol ? T.dirtCol() : [150, 122, 92], lt = (m, w) => d0.map((v) => Math.min(255, v * m + w) | 0).join(','), cols = snow ? [lt(1, 8), lt(1.08, 20), lt(0.86, 0)] : [lt(1.2, 40), lt(1.4, 62), lt(1.02, 26)];
      const puffs = Array.from({ length: n }, (_, i) => ({ a: (i + R() * 0.8) / n * 6.283, v: (30 + R() * 26) * (0.7 + big * 0.045), r: 2 + R() * 2 + big * 0.13, h: 2 + R() * 5, l: 0.9 + R() * 0.7, d: R() * 0.09, c: cols[(R() * 3) | 0] }));
      const half = (front) => ({ y: y + (front ? 1.5 : -1.5), done: (now) => now - t0 > 1.75, draw(c, now) { const ga = c.globalAlpha; for (const q of puffs) { if ((Math.sin(q.a) > 0) !== front) continue; const t = now - t0 - q.d; if (t <= 0 || t >= q.l) continue; const k = t / q.l, d = big * 0.55 + q.v * (1 - Math.exp(-3.4 * t)) / 3.4 * 1.6, px = x + Math.cos(q.a) * d, py = y + Math.sin(q.a) * d * 0.42, up = q.h * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.8), rr = q.r * (0.65 + k * 1.15);
        c.globalAlpha = ga * 0.82 * (1 - k) ** 1.1; G.puff(c, Math.round(px), Math.round(py - up), rr, q.c, 0.65); } c.globalAlpha = ga; } });
      (B.sortFx || (B.sortFx = [])).push(half(false), half(true));
      for (let i = 0; i < n * 1.4; i++) { const a = R() * 6.283, v = 40 + R() * 50; add({ k: 'p', x: x + Math.cos(a) * big * 0.5, y: y + Math.sin(a) * big * 0.22, z: 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4, vz: 10 + R() * 26, life: 0.5 + R() * 0.5, c: `rgb(${cols[(R() * 3) | 0]})`, s: 1, g: 90, fade: 1 }); } },
    dust(x, y, n) { for (let i = 0; i < n; i++) add({ k: 'p', x: x + (R() - 0.5) * 8, y: y + (R() - 0.5) * 3, z: 1, vx: (R() - 0.5) * 40, vy: (R() - 0.5) * 10, vz: 8 + R() * 18, life: 0.6 + R() * 0.5, c: '#b8a080', s: 2, g: 0, fade: 1 }); },
    steam(x, y, z) { add({ k: 'p', x, y, z: z || 2, vx: (R() - 0.5) * 16, vy: 0, vz: 16 + R() * 16, life: 0.9, c: R() < 0.5 ? '#e8e4da' : '#cfcabf', s: 2, g: 0, fade: 1, grow: 1 }); }, // (gas out of a torn bag: js/deaths.js)
    smoke(x, y, z) { add({ k: 'p', x, y, z: z || 2, vx: (R() - 0.5) * 6, vy: 0, vz: 12 + R() * 10, life: 1.6, c: '#3a3434', s: 3, g: 0, fade: 1, grow: 1 }); },
    sparks(x, y, z, n) { for (let i = 0; i < n; i++) add({ k: 'p', x, y, z, vx: (R() - 0.5) * 70, vy: (R() - 0.5) * 20, vz: 20 + R() * 60, life: 0.12 + R() * 0.2, c: R() < 0.35 ? '#ffffff' : R() < 0.6 ? '#ffe680' : '#ffb040', s: 1, g: 300, fade: 1 }); },
    leaf(x, y, z) { add({ k: 'p', x, y, z, vx: (R() - 0.5) * 10, vy: (R() - 0.5) * 4, vz: 2 + R() * 6, life: 1.6 + R(), c: ['#2e6a26', '#4a9a34', '#7ac048', '#a8a030'][(R() * 4) | 0], s: 1, g: 30, sway: 12, ph: R() * 6, fade: 1 }); },
    // a leaf, needle, snow clump, ash flake (soft: it flutters down) or a chip of rock / crystal (it drops and bounces)
    // knocked off a piece of cover as an ambusher pushes through it (js/ambush.js)
    fleck(x, y, z, c, soft) { if (soft) add({ k: 'p', x, y, z, vx: (R() - 0.5) * 26, vy: (R() - 0.5) * 6, vz: 6 + R() * 12, life: 1.1 + R() * 0.8, c, s: 1, g: 34, sway: 12, ph: R() * 6, fade: 1 });
      else add({ k: 'gib', x, y, z, vx: (R() - 0.5) * 44, vy: (R() - 0.5) * 12, vz: 30 + R() * 40, life: 1 + R() * 0.8, c, w: 1, h: 1, g: 320, bounce: 1, dry: true }); },
    coin(x, y, z) { add({ k: 'gib', x, y, z, vx: (R() - 0.5) * 30, vy: (R() - 0.5) * 10, vz: 30 + R() * 30, life: 3, c: R() < 0.5 ? '#ffd23a' : '#e0a020', w: 1, h: 1, g: 360, bounce: 1, dry: true }); },
    clods(x, y, n, col) { // a burst of earth: clods and pebbles thrown up out of a hole (col: the soil's [r,g,b])
      const cs = col ? [0.75, 0.55, 1, 1.15].map((m) => `rgb(${Math.min(255, col[0] * m) | 0},${Math.min(255, col[1] * m) | 0},${Math.min(255, col[2] * m) | 0})`) : ['#6a4a30', '#4a3220', '#8a6a48', '#7a7a74'];
      for (let i = 0; i < n; i++) { const a = R() * 6.283, sp = 30 + R() * 90; add({ k: 'gib', x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 3, z: 4 + R() * 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.45, vz: 70 + R() * 120, life: 2.5 + R() * 2, c: i % 9 === 0 ? '#8a8a84' : cs[i % cs.length], w: 1 + (R() * 2 | 0), h: 1 + (R() * 2 | 0), g: 360, bounce: 1, dry: true }); }
      F.dust(x, y, 18); },
    splinters(x, y) { for (let i = 0; i < 14; i++) add({ k: 'gib', x, y, z: 10 + R() * 14, vx: (R() - 0.5) * 120, vy: (R() - 0.5) * 50, vz: 40 + R() * 90, life: 6, c: R() < 0.5 ? '#6a4628' : '#3a7d32', w: 2, h: 1, g: 340, bounce: 1 }); },
    fireBit(x, y, z, s = 1) { add({ k: 'p', x: x + (R() - 0.5) * 3, y, z: z || 0, vx: (R() - 0.5) * 10, vy: 0, vz: 14 + R() * 20, life: 0.35 + R() * 0.3, c: R() < 0.5 ? '#ff6a1a' : '#ffc040', s, g: 0, fade: 1 }); },
    flame(x, y, z, ang, len) { const sp = 150 + R() * 60; add({ k: 'p', x, y, z, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.6, vz: -z / (len / sp), life: len / sp, c: '#ffd060', s: 3, g: 0, flame: 1, grow: 1 }); },
    // (look: 'bang' a bigger charge: a shock ring and earth thrown up. 'barrel': a keg of powder: all that, a ball of fire that rolls up, staves and hoops flying, embers)
    explosion(x, y, r, look) {
      if (look) { const lo = G.LOW ? 0.55 : 1, keg = look === 'barrel'; B.rings.push({ x, y, r: 2, R: r * 1.3, t: 0.3, c: keg ? '#ffc868' : '#f2e2b4' }); F.dust(x, y, Math.round((keg ? 16 : 10) * lo));
        for (let i = 0; i < (keg ? 16 : 11) * lo; i++) { const a = R() * 6.283, s = r * (1.4 + R() * 1.8); add({ k: 'p', x, y, z: 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.45, vz: 60 + R() * 110, life: 0.5 + R() * 0.45, c: R() < 0.5 ? '#3a2c20' : '#6a5038', s: 1 + (R() * 2 | 0), g: 340, fade: 1 }); }
        if (keg) { B.rings.push({ x, y: y - r * 0.3, r: 2, R: r * 0.62, t: 0.42, c: '#ffb648', fill: 1 });
          for (let i = 0; i < 26 * lo; i++) { const a = R() * 6.283, d = R() * r * 0.45; add({ k: 'p', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.5, z: 2 + R() * 6, vx: Math.cos(a) * 16, vy: 0, vz: 46 + R() * 62, life: 0.5 + R() * 0.5, c: '#ffd060', s: 3 + (R() * 2 | 0), g: 0, fade: 1, flame: 1 }); }
          for (let i = 0; i < 9 * lo; i++) { const a = R() * 6.283, s = 40 + R() * 80, hoop = i % 4 === 3; add({ k: 'gib', x, y, z: 6 + R() * 8, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.45, vz: 90 + R() * 110, life: 2.6 + R() * 1.6, c: hoop ? '#5a5a64' : R() < 0.5 ? '#8a5a30' : '#5e3c20', w: hoop ? 4 : 3 + (R() * 3 | 0), h: 1 + (R() < 0.3 ? 1 : 0), g: 360, bounce: 1, dry: true }); } } }
      B.rings.push({ x, y, r: 2, R: r, t: 0.35, c: '#fff4c0', fill: 1 });
      for (let i = 0; i < r * 1.5; i++) { const a = R() * 6.28, s = R() * r * 3; add({ k: 'p', x, y, z: 3, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5, vz: 20 + R() * 60, life: 0.4 + R() * 0.4, c: R() < 0.5 ? '#ff7a1a' : '#ffd040', s: 2 + (R() * 2 | 0), g: 0, fade: 1, flame: 1 }); }
      for (let i = 0; i < r / 3; i++) F.smoke(x + (R() - 0.5) * r, y + (R() - 0.5) * r * 0.5);
    },
    ring: (x, y, r, c, z) => B.rings.push({ x, y, z: z || 0, r: 2, R: r, t: 0.45, c }), // (z: how high over the ground it hangs)
    // jagged coloured bolt between two points (lightning, chain arcs)
    bolt(x1, y1, x2, y2, col = '#9ad0ff') { const pts = [[x1, y1]], n = 5; for (let i = 1; i < n; i++) { const k = i / n; pts.push([x1 + (x2 - x1) * k + (R() - 0.5) * 8, y1 + (y2 - y1) * k + (R() - 0.5) * 8]); } pts.push([x2, y2]); B.bolts.push({ pts, t: 0.25, col }); },
    // straight glowing beam (eye rays, radiant lances)
    beam: (x1, y1, x2, y2, col = '#ff5aff', w = 3) => (B.beams || (B.beams = [])).push({ x1, y1, x2, y2, col, w, t: 0.28, T: 0.28 }),
    mote(x, y, z, c, life = 0.6) { add({ k: 'p', x, y, z: z || 0, vx: (R() - 0.5) * 8, vy: 0, vz: 8 + R() * 10, life, c, s: 1, g: 0, fade: 1 }); },
    drip(x, y, z, c) { add({ k: 'p', x, y, z: z || 0, vx: 0, vy: 0, vz: 0, life: 1, c, s: 1, g: 200, fade: 1 }); },
    PCOL: { bolt: '#c070ff', poison: '#7aff5a', frost: '#9ae4ff', acid: '#c8ff3a', lightning: '#9ad0ff', eye: '#ff5aff', chain: '#b0b0b8', radiant: '#fff0a0' },
    clang(x, y, z, dir, kind, col) { // a shot glancing off a shield: sparks fly back toward the shooter, the shot breaks or fizzles
      for (let i = 0; i < 9; i++) add({ k: 'p', x, y: y + (R() - 0.5) * 2, z: z + (R() - 0.5) * 4, vx: dir * (30 + R() * 70) + (R() - 0.5) * 30, vy: (R() - 0.5) * 20, vz: 10 + R() * 70, life: 0.18 + R() * 0.2, c: R() < 0.45 ? '#ffffff' : R() < 0.5 ? '#ffe680' : '#ffc040', s: 1, g: 260, fade: 1 });
      if (kind === 'arrow' || kind === 'rock') { // the shaft snaps (the stone bounces) and tumbles away
        const shaft = kind === 'rock' ? '#8a8078' : '#c8a878';
        add({ k: 'gib', x, y, z, vx: dir * (25 + R() * 35), vy: (R() - 0.5) * 16, vz: 70 + R() * 50, life: 3, c: shaft, w: kind === 'rock' ? 2 : 3, h: kind === 'rock' ? 2 : 1, g: 360, bounce: 1, dry: true });
        if (kind === 'arrow') add({ k: 'gib', x, y, z, vx: dir * (10 + R() * 25), vy: (R() - 0.5) * 16, vz: 40 + R() * 40, life: 3, c: '#9aa0a8', w: 1, h: 1, g: 360, bounce: 1, dry: true });
      } else if (col) for (let i = 0; i < 8; i++) add({ k: 'p', x, y, z: z + (R() - 0.5) * 4, vx: dir * R() * 40 + (R() - 0.5) * 40, vy: (R() - 0.5) * 16, vz: (R() - 0.3) * 50, life: 0.3 + R() * 0.25, c: col, s: 1, g: 0, fade: 1 }); // magic splashes off
    },
    // a stone breaks where it comes down: pieces of its own picture (js/props.js) or, without one, of a grey lump as large as it was, hop off, lie still a moment and crumble; grit and dust with them
    rockBreak(x, y, size, img) { const lo = G.LOW ? 0.6 : 1, S = G.rockShards(img, size), n = Math.max(2, Math.round(S.length * lo)); for (let i = 0; i < n; i++) { const s = S[i], a = R() * 6.283, v = 24 + R() * 38 + size * 3; add({ k: 'shard', im: s, x: x + s.dx * 0.6, y: y + (R() - 0.5) * 3, z: 1 + R() * size * 0.8, vx: Math.cos(a) * v + s.dx * 4, vy: Math.sin(a) * v * 0.4, vz: 32 + R() * 45 + size * 2, life: 1.3 + R() * 0.5, g: 340, hop: 2, q: (R() * 4) | 0, sp: (R() - 0.5) * 22 }); }
      for (let i = 0; i < (5 + size * 1.6) * lo; i++) add({ k: 'p', x: x + (R() - 0.5) * size, y: y + (R() - 0.5) * 3, z: 2 + R() * 4, vx: (R() - 0.5) * 100, vy: (R() - 0.5) * 34, vz: 35 + R() * 75, life: 0.5 + R() * 0.5, c: S.cols[(R() * S.cols.length) | 0], s: 1, g: 340, fade: 1 });
      F.dust(x, y, Math.round((3 + size) * lo)); },
    sparkle(x, y, c, n) { for (let i = 0; i < n; i++) add({ k: 'p', x: x + (R() - 0.5) * 12, y, z: R() * 6, vx: 0, vy: 0, vz: 16 + R() * 16, life: 0.8, c, s: 1, g: 0, fade: 1 }); },
    update(dt) {
      F.dyingUpdate(dt);
      for (const p of P) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.g || 0) * dt;
        if (p.flame) { p.c = p.life > 0.35 ? '#ffd060' : p.life > 0.2 ? '#ff7a1a' : '#a02a10'; if (p.z < 2 && R() < 0.08) T.ignite(p.x, p.y, 4, 0.7); }
        if (p.grow) p.s = Math.min(p.max || 6, p.s + dt * (p.grow > 1 ? p.grow : 4));
        if (p.sway && p.z > 0) p.vx = Math.sin((p.life + p.ph) * 5) * p.sway; // a leaf seesaws down
        if (p.wind) { const w = T.windAt ? T.windAt(B.time) * p.wind : 0; p.vx += (w - p.vx) * Math.min(1, dt * 1.6); p.vz *= 1 - Math.min(0.6, dt * 0.5); } // steam and smoke roll away downwind
        if (p.g && p.z <= 0) {
          p.z = 0;
          if (p.k === 'b') { if (!p.dry && !p.gh) T.bleed(p.x, p.y, 0.12, p.st); p.life = 0; }
          else if (p.k === 'gib') {
            if (p.bounce && p.vz < -40) { p.vz = -p.vz * 0.3; p.vx *= 0.5; p.vy *= 0.5; p.bounce = 0; if (!p.dry && !p.gh) T.bleed(p.x, p.y, 0.2, p.st); }
            else { p.life = 0; if ((!p.small || R() < 0.35) && !p.gh) B.decals.push({ k: 'chunk', x: p.x, y: p.y, c: p.c, w: p.w, h: p.h }); if (!p.dry && R() < 0.6 && !p.gh) T.bleed(p.x, p.y, 0.25, p.st); }
          } else if (p.k === 'shard') { if (p.hop > 0 && p.vz < -30) { p.vz *= -0.34; p.vx *= 0.55; p.vy *= 0.55; p.sp *= 0.5; p.hop--; } else { p.vz = 0; p.vx *= 0.7; p.vy *= 0.7; p.sp = 0; } }
          else { p.vz = 0; p.vx *= 0.8; p.vy *= 0.8; }
        }
      }
      for (let i = P.length - 1; i >= 0; i--) if (P[i].life <= 0) P.splice(i, 1);
      if (B.decals.length > 900) B.decals.splice(0, B.decals.length - 900);
      B.texts = B.texts.filter((t) => { t.t -= dt; t.y += t.vy * dt; t.vy *= 0.94; return t.t > 0; });
      if (G.SpellFx && G.SpellFx.boltDown) for (const b of B.bolts) if (!b._g) { b._g = 1; G.SpellFx.boltDown(B, b); } // where lightning touches down it throws up earth and leaves a black scar (js/spellfx.js)
      B.bolts = B.bolts.filter((b) => (b.t -= dt) > 0);
      if (B.beams) B.beams = B.beams.filter((b) => (b.t -= dt) > 0);
      B.rings = B.rings.filter((r) => { r.t -= dt; r.r += (r.R - r.r) * Math.min(1, dt * 12); return r.t > 0; });
      B.shake = Math.max(0, B.shake - dt * 18);
    },
  };
  return F;
};

// ---------- sprite caches ----------
// coloured silhouette (status tints: frozen, poison, acid, zombie, charm)
G.tintOf = (() => { const m = new Map(); return (c, col) => { let w = m.get(col); if (!w) m.set(col, (w = new G.OnMap(true))); if (w.has(c)) return w.get(c);
  const [t, g] = G.Art.canvas(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); w.set(c, t); return t; }; })();
G.whiteOf = (() => { const m = new G.OnMap(true); return (c) => { if (m.has(c)) return m.get(c); const [w, g] = G.Art.canvas(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); m.set(c, w); return w; }; })();
// a picture in the colours of wet clay: what a Facetaker makes of whomever it copies (js/units/facetaker.js). Once for each picture, and gone with it
G.clayOf = (() => { const m = new G.OnMap(true), R = [[18, 15, 22], [58, 52, 58], [104, 96, 98], [150, 142, 138], [196, 188, 180], [236, 230, 222]], L = new Uint32Array(256); for (let i = 0; i < 256; i++) { const q = Math.pow(i / 255, 0.86) * 5, a = Math.min(4, q | 0), t = q - a, z = (k) => Math.round(R[a][k] + (R[a + 1][k] - R[a][k]) * t); L[i] = z(0) | (z(1) << 8) | (z(2) << 16); }
  return (c) => { if (!c || !c.getContext) return c; let w = m.get(c); if (w) return w; const W = c.width, H = c.height, im = c.getContext('2d').getImageData(0, 0, W, H), D = new Uint32Array(im.data.buffer); for (let i = 0; i < D.length; i++) { const v = D[i]; if (v >>> 24) D[i] = ((v & 0xff000000) | L[((v & 255) * 77 + ((v >>> 8) & 255) * 150 + ((v >>> 16) & 255) * 29) >> 8]) >>> 0; } const [n, g] = G.Art.canvas(W, H); g.putImageData(im, 0, 0); m.set(c, n); return n; }; })();
// a picture turned to stone (js/units/basilisk.js). st: 'a0' 'a1' 'a2' the stone creeping up it from the ground; 0 stone, 1 cracked, 2 about to break. Each made once a picture
G.stoneOf = (() => { const M = {}, R = [[24, 23, 24], [62, 60, 58], [98, 95, 90], [136, 132, 124], [174, 170, 160], [214, 210, 200]], L = []; for (let i = 0; i < 256; i++) { const q = Math.pow(i / 255, 0.8) * 5, a = Math.min(4, q | 0), t = q - a; L.push([0, 1, 2].map((k) => R[a][k] + (R[a + 1][k] - R[a][k]) * t)); }
  const hs = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  return (c, st) => { if (!c || !c.getContext) return c; const m = M[st] || (M[st] = new G.OnMap(true)); let w = m.get(c); if (w) return w; const W = c.width, H = c.height, im = c.getContext('2d').getImageData(0, 0, W, H), D = new Uint32Array(im.data.buffer), S = D.slice(), cr = st === 1 ? 0.34 : st === 2 ? 0.8 : 0, up = typeof st === 'string' ? [0.28, 0.58, 0.86][+st[1]] : 2, Q = 8;
    let y0 = H, y1 = 0; if (up < 1) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (S[y * W + x] >>> 24) { if (y < y0) y0 = y; y1 = y; break; }
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const v = S[i]; if (!(v >>> 24)) continue; if (up < 1) { const e = (y1 - y) / Math.max(1, y1 - y0) - up - (hs(x >> 1, 3, 1) - 0.5) * 0.12; if (e > 0) { if (e < 0.05) D[i] = ((v & 0xff000000) | (0x8a << 16) | (0xe8 << 8) | 0xf4) >>> 0; continue; } }
      const l = L[((v & 255) * 77 + ((v >>> 8) & 255) * 150 + ((v >>> 16) & 255) * 29) >> 8], n = hs(x >> 1, y >> 1, 7); let k = n > 0.86 ? 1.13 : n < 0.13 ? 0.84 : 1; // (grain, two pixels wide)
      if (cr) { let f1 = 99, f2 = 99, i1 = 0, i2 = 0; const gx = Math.floor(x / Q), gy = Math.floor(y / Q); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = gx + a, Y = gy + b, dx = x / Q - X - hs(X, Y, 1), dy = y / Q - Y - hs(X, Y, 2), d = dx * dx + dy * dy, id = X * 131 + Y; if (d < f1) { f2 = f1; i2 = i1; f1 = d; i1 = id; } else if (d < f2) { f2 = d; i2 = id; } } const e = Math.sqrt(f2) - Math.sqrt(f1); if (hs(Math.min(i1, i2), Math.max(i1, i2), 5) < cr) { if (e < 0.13) k = 0.3; else if (e < 0.26) k *= 1.2; } }
      const z = (q) => { const o = l[q] * k; return o > 255 ? 255 : o | 0; }; D[i] = ((v & 0xff000000) | z(0) | (z(1) << 8) | (z(2) << 16)) >>> 0; }
    const [n, g] = G.Art.canvas(W, H); g.putImageData(im, 0, 0); m.set(c, n); return n; }; })();
G.corpseOf = (() => { const m = new Map(); return (spr) => { if (m.has(spr)) return m.get(spr); const f = spr.walk[0], c = f.c; const [w, g] = G.Art.canvas(c.height, c.width);
  g.translate(c.height, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(60,0,0,0.38)'; g.fillRect(0, 0, w.width, w.height);
  const o = { c: w, ax: c.height - f.ay, ay: f.ax }; m.set(spr, o);
  const p = c._pad; if (p) { o.dx = 0.6 * p[1] - 0.4 * (c.height - p[1] - p[3]); o.dy = c.width - p[0] - p[2]; } // a padded sprite (art.js SPRITE_PAD) lies where its unpadded self would
  return o; }; })();

// ---------- bodies & materials: how a unit dies and how its wounds look ----------
// body: biped | quad | spider | blob | serpent | bones | construct | spirit   (def.body overrides the guess)
// mat:  flesh | undead | bone | infernal | ichor | wood | metal | stone | ice | magma | chest | spirit   (def.material / G.MAT_IDS override the guess)
// (D: all its pixels, kept with it for whoever asks again. once: not kept: a fight hurts a thousand pictures, and each held its pixels a second time for as long as it was there)
G.bboxOf = (() => { const m = new G.OnMap(); return (c, once) => { let b = m.get(c); if (b) return b;
  const W = c.width, H = c.height, D = c.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; // (W, H: to ask the canvas itself how wide it is for every pixel took longer than all the rest)
  for (let y = 0, r = 3; y < H; y++, r += W * 4) { let a = 0; while (a < W && !(D[r + a * 4] > 40)) a++; if (a === W) continue; let b2 = W - 1; while (!(D[r + b2 * 4] > 40)) b2--; if (a < x0) x0 = a; if (b2 > x1) x1 = b2; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
  b = { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, D }; if (once !== true) m.set(c, b); return b; }; })();
G.bodyOf = (() => {
  const m = new Map();
  const QUAD = new Set(['worg_riders', 'hound_rider', 'boar_riders', 'war_elephant', 'cerberus', 'chimera', 'druid_stag', 'druid_bear', 'drake_rider', 'hydra', 'wyvern', 'wyvern_rider', 'elf_outrider', 'phoenix', 'wild_boars', 'wolves', 'dire_wolves', 'ice_wolves', 'worgs', 'brown_bear', 'hellhound', 'giant_rats']);
  const BIPED = new Set(['orc_berserker', 'orc_warchief', 'black_orc', 'balor', 'deva', 'planetar', 'solar', 'goblin_minion', 'dragonfolk', 'kobolds', 'farmhands', 'human_cleric']);
  const BLOB = new Set(['gibbering_mouther', 'lemure', 'intellect_devourer', 'beholder']);
  const SPIRIT = new Set(['fire_elemental', 'water_elemental', 'air_elemental', 'wraith', 'spectre']);
  return (def, spr) => {
    const k = def.id || def.sprite; if (m.has(k)) return m.get(k);
    let b = def.body;
    if (!b) {
      const id = def.id || '';
      if (SPIRIT.has(id)) b = 'spirit';
      else if (def.race === 'Constructs') b = 'construct';
      else if (/^skeleton/.test(id)) b = 'bones';
      else if (BLOB.has(id)) b = 'blob';
      else if (id === 'giant_spiders') b = 'spider';
      else if (id === 'purple_wurm') b = 'serpent';
      else if (QUAD.has(id) || /dragon$/.test(id)) b = 'quad';
      else if (BIPED.has(id) || def.race === 'Angels') b = 'biped';
      else { const bb = spr && spr.walk ? G.bboxOf(spr.walk[0].c) : null; b = bb && bb.w / bb.h >= 1.35 ? 'quad' : 'biped'; }
    }
    m.set(k, b); return b;
  };
})();
// what a body is made of decides what a hit knocks out of it, the stain it leaves on the ground, how its wounds look
// as it weakens, and what's left when it dies: flesh (red, or its race's own blood), undead (dark rotten ichor), bone,
// infernal (demons: dark ichor and embers), ichor (insects / spiders: green), wood (treants: bark, sap, leaves),
// metal (machines: sparks, shards, oil, steam), stone (grit and chips), ice, magma, chest (mimics: splinters and coins), spirit
G.MAT_IDS = {
  ent: 'wood', moonstag: 'spirit',
  giant_spiders: 'ichor', spiderling: 'ichor', spider_queen: 'ichor', giant_scorpion: 'ichor',
  mimic_r: 'chest', mimic_big: 'chest', mimic_e: 'chest', mimic_l: 'chest', mimicling: 'chest',
  animated_armor: 'metal', steel_construct: 'metal', goblin_stomper: 'metal', goblin_cannon: 'metal', goblin_gyrocopter: 'metal', goblin_mech: 'metal', goblin_blimp: 'metal', coinheart_golem: 'metal',
  colossus: 'stone', clay_golem: 'stone', stone_golem: 'stone', earth_elemental: 'stone',
  lich: 'bone', ice_golem: 'ice',
  balor: 'magma', lava_golem: 'magma', hellhound: 'magma', cerberus: 'magma', hound_rider: 'magma', phoenix: 'magma',
};
// per-unit colours for chips / shards / splinters (else the material's own, mixed with the unit's sprite colours)
G.MATC = {
  moonstag: ['#3a56b0', '#9cc4ff', '#ffffff'],
  mimic_r: ['#4a2e16', '#8a5a2a', '#b07a3a'], mimic_big: ['#4a2e16', '#8a5a2a', '#b07a3a'], mimicling: ['#4a2e16', '#8a5a2a', '#b07a3a'], mimic_e: ['#2e3038', '#6a6e78', '#a8acb6'], mimic_l: ['#7a5410', '#d8a020', '#ffe070'],
  coinheart_golem: ['#6a4a10', '#c89a30', '#ffe070'], clay_golem: ['#4a2a18', '#8a5a3a', '#b07a52'],
};
G.COINY = new Set(['mimic_r', 'mimic_big', 'mimic_e', 'mimic_l', 'mimicling', 'coinheart_golem']); // a hit shakes coins loose
G.matOf = (() => {
  const m = new Map();
  return (def) => {
    const k = def.id || def.sprite; if (m.has(k)) return m.get(k);
    let r = def.material || G.MAT_IDS[def.id];
    if (!r) { const id = def.id || '', b = G.bodyOf(def, null);
      r = b === 'spirit' ? 'spirit' : b === 'bones' ? 'bone' : def.race === 'Constructs' ? 'stone' : def.race === 'Undead' ? 'undead' : def.race === 'Demons' ? 'infernal' : def.race === 'Plants' ? 'plant' : 'flesh'; }
    m.set(k, r); return r;
  };
})();
G.BLOODC = { flesh: ['#5a0606', '#a81414', '#d42020'], magma: ['#7a1a04', '#ff6a14', '#ffd060'], undead: ['#1e1a14', '#4a4636', '#6a6a52'], stone: ['#1a1612', '#4a443c', '#9a9288'], metal: ['#18161c', '#4a4c56', '#e8ecf4'], ice: ['#2a4a66', '#6aa8d8', '#e8f8ff'], spirit: ['#000', '#000', '#000'],
  infernal: ['#14060a', '#4a0c16', '#7a1420'], ichor: ['#14300a', '#4a9a22', '#9ae050'], wood: ['#8a5a0e', '#d0901a', '#f0c050'], bone: ['#6a6050', '#c8bca0', '#efe6d0'], plant: ['#4a5a10', '#a8b02a', '#e8d860'], chest: ['#4a2e16', '#8a5a2a', '#b07a3a'] };
G.bloodOf = (def) => { const mat = G.matOf(def); if (mat !== 'flesh') return G.MATC[def.id] || G.BLOODC[mat]; return def.race === 'Aberrations' ? ['#2a0a3a', '#7a2aa8', '#b060e0'] : def.race === 'Angels' ? ['#8a6a20', '#e8c050', '#fff0a0'] : G.BLOODC.flesh; };
// materials that bleed something wet (drops fly, land and stain); the rest chip, spark or shed motes
G.WET = new Set(['flesh', 'undead', 'infernal', 'ichor', 'plant']);
// the ground stain a body leaves (T.bleed colour): 'red' = ordinary blood; [r,g,b,mix] = its own (mix < 1: a dusting
// over the ground rather than a pool); undefined = none
G.stainOf = (() => { const m = new Map(), S = { undead: [52, 46, 30, 0.85], infernal: [72, 10, 24, 0.9], ichor: [52, 112, 24, 1], wood: [214, 148, 24, 0.7], plant: [150, 158, 40, 0.85], metal: [16, 14, 20, 1], ice: [44, 78, 110, 0.5], magma: [30, 24, 22, 0.75], stone: [112, 106, 96, 0.45], bone: [196, 186, 164, 0.45], chest: undefined, spirit: undefined };
  return (def) => { const k = def.id || def.sprite; if (m.has(k)) return m.get(k); const mat = G.matOf(def);
    let r = mat === 'flesh' ? (def.race === 'Aberrations' ? [70, 16, 92, 1] : def.race === 'Angels' ? [168, 128, 34, 0.9] : 'red') : S[mat];
    if (def.id === 'clay_golem') r = [120, 76, 46, 0.5]; else if (def.id === 'coinheart_golem') r = undefined;
    m.set(k, r); return r; }; })();
G.elemColOf = (def) => ({ fire_elemental: '#ff8a2a', water_elemental: '#5ab0ff', air_elemental: '#e8f4ff', wraith: '#8affd0', spectre: '#b8c0ff', phoenix: '#ffb040', moonstag: '#cfe0ff' })[def.id] || (def.element === 'fire' ? '#ff8a2a' : '#c8d0e0');

// resting pose for a dead body, baked once per frame canvas: { c, ox, oy } relative to the ground point, unit facing right.
// sign: +1 fell forward, -1 fell backward (bipeds); quads/blobs ignore it.
G.REST = {
  biped: (g, f, sign, bb) => { g.translate(0, -((sign > 0 ? bb.x1 - f.ax : f.ax - bb.x0) - 1)); g.rotate(sign * Math.PI / 2); },
  quad: (g) => { g.rotate(0.1); g.scale(1.06, 0.58); },
  spider: (g, f, s, bb) => { g.translate(0, -(bb.y1 - bb.y0) * 0.5); g.scale(0.92, -0.5); g.translate(0, (f.ay - bb.y0) * 0.0); },
  blob: (g) => { g.scale(1.22, 0.38); },
  serpent: (g) => { g.scale(1.02, 0.55); },
};
G.restOf = (() => { const m = new WeakMap(); return (f, body, sign, mat) => {
  let e = m.get(f.c); if (!e) m.set(f.c, (e = {})); const key = body + sign + mat; if (e[key]) return e[key];
  const bb = G.bboxOf(f.c), S = Math.ceil(Math.max(f.c.width, f.c.height) * 2.2) + 8, cx = S / 2 | 0, cy = S / 2 | 0;
  const [c, g] = G.Art.canvas(S, S); g.imageSmoothingEnabled = false; g.translate(cx, cy); (G.REST[body] || G.REST.quad)(g, f, sign, bb);
  g.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay)); g.setTransform(1, 0, 0, 1, 0, 0);
  // settle it onto the ground line: nothing should poke more than 1px below the feet
  const b2 = G.bboxOf(c), drop = Math.min(0, cy + 1 - b2.y1);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = mat === 'flesh' ? 'rgba(40,6,6,0.36)' : 'rgba(10,8,12,0.38)'; g.fillRect(0, 0, S, S);
  const [o, og] = G.Art.canvas(b2.w, b2.h); og.drawImage(c, b2.x0, b2.y0, b2.w, b2.h, 0, 0, b2.w, b2.h);
  return (e[key] = { c: o, ox: b2.x0 - cx, oy: b2.y0 - cy + (b2.y1 > cy + 1 ? cy + 1 - b2.y1 : 0) + 0 * drop });
}; })();
// a heap of bones for collapsed skeletons, coloured from the skeleton's own palette
G.bonesOf = (() => { const m = new WeakMap(); return (f, big) => {
  if (m.has(f.c)) return m.get(f.c);
  const bb = G.bboxOf(f.c), D = bb.D, W = f.c.width, cols = [];
  for (let i = 0; i < D.length && cols.length < 40; i += 4 * 7) if (D[i + 3] > 200 && D[i] + D[i + 1] + D[i + 2] > 420) cols.push(`rgb(${D[i]},${D[i + 1]},${D[i + 2]})`);
  if (!cols.length) cols.push('#e8dcc0', '#c8bca0');
  const pw = Math.max(12, Math.min(big ? 90 : 34, Math.round(bb.w * 1.3))), ph = Math.max(6, Math.round(pw * 0.42)), R = G.Art.rng(W * 31 + bb.h);
  const [c, g] = G.Art.canvas(pw + 4, ph + 6), px = (x, y, cc) => { g.fillStyle = cc; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const n = Math.round(pw / 3) + 3;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const r = G.Art.rng(i * 97 + W), x = 2 + r() * pw, y = 3 + ph * 0.3 + r() * ph * 0.65, a = r() * Math.PI, L = 2 + r() * (big ? 9 : 4), cc = cols[(r() * cols.length) | 0];
    for (let t = -L / 2; t <= L / 2; t += 0.5) { const qx = x + Math.cos(a) * t, qy = y + Math.sin(a) * t * 0.6; if (pass === 0) { g.fillStyle = '#18141a'; g.fillRect(Math.round(qx) - 1, Math.round(qy) - 1, 3, 3); } else px(qx, qy, cc); }
    if (pass === 1) { px(x + Math.cos(a) * L / 2 + 1, y + Math.sin(a) * L * 0.3, cc); px(x - Math.cos(a) * L / 2 - 1, y - Math.sin(a) * L * 0.3, cc); }
  }
  // the skull on top
  const sx = 2 + pw * (0.35 + R() * 0.3), sy = 2 + ph * 0.25, sk = big ? 3 : 1;
  g.fillStyle = '#18141a'; g.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 4 * sk + 2, 3 * sk + 2); g.fillStyle = cols[0]; g.fillRect(Math.round(sx), Math.round(sy), 4 * sk, 3 * sk);
  g.fillStyle = '#18141a'; g.fillRect(Math.round(sx) + sk, Math.round(sy) + sk, sk, sk); g.fillRect(Math.round(sx) + 2 * sk + (sk > 1 ? 1 : 0), Math.round(sy) + sk, sk, sk);
  const o = { c, ox: -Math.round(c.width / 2), oy: -c.height + 2 }; m.set(f.c, o); return o;
}; })();

// the marks of battle, baked into a copy of the picture (cached per picture / material / level), always inside its outline. Each is fixed to one spot of the body
// (js/wounds.js marks): in any other picture of it, from any side and in any pose, it is where it was, or out of sight; the worse it is hurt the more there are.
// (the few whose pictures don't keep what they are made of: at the same place of their outline)
// (the dots are set in plain numbers and laid on a canvas once at the end; only a see-through layer, or a piece moved, is drawn on the canvas itself, and all that follows it)
const INKS = new Map(), inkOf = (s) => { let v = INKS.get(s); if (v === undefined) { const g = G.Art.canvas(1, 1)[1]; g.fillStyle = s; const q = g.fillStyle; v = q[0] === '#' ? (0xff000000 | parseInt(q.slice(5, 7), 16) << 16 | parseInt(q.slice(3, 5), 16) << 8 | parseInt(q.slice(1, 3), 16)) >>> 0 : 0; INKS.set(s, v); } return v; }; // ('#rrggbb' as one number; 0: not a full colour)
// (a see-through colour laid over a solid one, as the canvas itself does it: asked of it once for each colour, for all 256 steps of red, green and blue)
const VEILS = new Map(), veilOf = (s) => { let v = VEILS.get(s); if (!v) { const [, g] = G.Art.canvas(256, 1), im = g.createImageData(256, 1), D = new Uint32Array(im.data.buffer); for (let i = 0; i < 256; i++) D[i] = (0xff000000 | i << 16 | i << 8 | i) >>> 0; g.putImageData(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = s; g.fillRect(0, 0, 256, 1); const q = g.getImageData(0, 0, 256, 1).data, at = (o) => Uint8Array.from({ length: 256 }, (_, k) => q[k * 4 + o]); VEILS.set(s, (v = [at(0), at(1), at(2)])); } return v; };
// (c: the picture itself. As long as every pixel of it is either solid or nothing, and no colorblind mode is on, all of it is done in numbers, and no canvas is made here at all: see lay below)
const penOn = (D, W, H, c) => { const P = new Uint32Array(W * H), S = new Uint32Array(D.buffer, D.byteOffset, W * H); P.set(S); let cv = null, r = null, clean = !G.Eyes.on && !(G.Eyes.rest && G.Eyes.rest()); if (clean) for (let i = 0; i < P.length; i++) { const a = P[i] >>> 24; if (a !== 0 && a !== 255) { clean = false; break; } }
  const real = () => { if (!r) { [cv, r] = G.Art.canvas(W, H); const im = new ImageData(new Uint8ClampedArray(P.buffer), W, H); r.putImageData(im, 0, 0); } return r; };
  return { fillStyle: '#000', globalCompositeOperation: 'source-over', real, canvas() { if (r || !clean) { real(); return cv; } const n = document.createElement('canvas'); n.width = W; n.height = H; n._num = P; return n; },
    fillRect(x, y, w, h) { const o = this.globalCompositeOperation, k = r ? 0 : inkOf(this.fillStyle), out = o === 'destination-out', atop = o === 'source-atop'; if (!r && (atop ? clean : k && (out || o === 'source-over')) && Number.isInteger(x + y + w + h)) { const x0 = Math.max(0, x), x1 = Math.min(W, x + w), y1 = Math.min(H, y + h), v = out ? 0 : k, L = atop && !k ? veilOf(this.fillStyle) : null;
        for (let j = Math.max(0, y); j < y1; j++) for (let i = j * W + x0, e = j * W + x1; i < e; i++) { if (!atop) { P[i] = v; continue; } const q = P[i]; if (q >>> 24) P[i] = L ? (0xff000000 | L[2][q >>> 16 & 255] << 16 | L[1][q >>> 8 & 255] << 8 | L[0][q & 255]) >>> 0 : k; } return; }
      const g = real(); g.globalCompositeOperation = o; g.fillStyle = this.fillStyle; g.fillRect(x, y, w, h); },
    drawImage(...a) { const [im, sx, sy, w, h, dx, dy, w2, h2] = a; if (!r && clean && im === c && a.length === 9 && this.globalCompositeOperation === 'source-atop' && w === w2 && h === h2 && Number.isInteger(sx + sy + w + h + dx + dy)) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = sx + i, Y = sy + j, U = dx + i, V = dy + j; if (X < 0 || Y < 0 || X >= W || Y >= H || U < 0 || V < 0 || U >= W || V >= H) continue; const v = S[Y * W + X], q = V * W + U; if (v >>> 24 && P[q] >>> 24) P[q] = v; } return; }
      const g = real(); g.globalCompositeOperation = this.globalCompositeOperation; g.drawImage(...a); }, getImageData(...a) { return real().getImageData(...a); }, putImageData(...a) { real().putImageData(...a); } }; };
// A wounded picture is as a rule never drawn as it is, only leaned or breathing a little (G.pixPose), and that is made from numbers: so it stays numbers (_num, on a canvas that has its size and nothing else yet) till somebody wants to draw it. To make that
// canvas, lay the numbers on it and read them back was more than half of what a wounded picture cost. woundOf(..., true): for those who can do with the numbers; everybody else gets it laid
G.woundOf = (() => { let m = new WeakMap(), m0 = new WeakMap(), area = 0; G.Mem.add(() => { m = new WeakMap(); m0 = new WeakMap(); area = 0; }); /* (two lots, as G.TwoGen: when the newer is full the older goes, and what is on the field is in the newer again by then) */
  // (after a battle nobody needs them any more: they are let go, a few at a time)
  // (made: the canvases alone. What is still numbers only the two lots hold, so that no more than those is ever kept: this list used to hold every wounded picture of a fight to its end, however many lots had gone by)
  G.layNum = (cv) => { const P = cv._num; if (P) { cv._num = undefined; const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.putImageData(new ImageData(new Uint8ClampedArray(P.buffer), cv.width, cv.height), 0, 0); own(cv); } return cv; };
  let made = [], waiting = false; const own = (cv) => { if (!cv._num) made.push(cv); if (!waiting && G.quietly) { waiting = true; const go = () => G.quietly(() => { const t0 = performance.now(); if (!go.on) { go.on = made; made = []; m = new WeakMap(); m0 = new WeakMap(); area = 0; } while (go.on.length && performance.now() - t0 < 2) G.letGo(go.on.pop()); if (go.on.length) go(); else { go.on = null; waiting = false; } }, 900); go(); } return cv; }; const loose = new Map(); return (c, mat, lvl, bloodC, num) => {
  if (!lvl || mat === 'spirit') return c;
  let e = m.get(c); if (!e) { e = m0.get(c); if (e) area += c.width * c.height; else e = {}; m.set(c, e); } const key = mat + lvl + (bloodC ? bloodC[1] : ''); if (e[key]) return num ? e[key] : G.layNum(e[key]);
  const mk0 = performance.now(), bb = G.bboxOf(c, true), D = bb.D, W = c.width, H = c.height, op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D[(y * W + x) * 4 + 3] > 120;
  area += W * H; if (area > 9e6 * G.Mem.k) { m0 = m; m = new WeakMap(); area = W * H; m.set(c, e); }
  const g = penOn(D, W, H, c);
  const col = bloodC || G.BLOODC[mat] || G.BLOODC.flesh, geo = G.Wounds && G.Wounds.geo(c), who = (geo && geo.who) || mat, wide = geo && geo.who ? (geo.size || (geo.size = G.woundOf.size(who, bb))) : bb.w * bb.h;
  const n = Math.max(lvl + 1, Math.round([0, 3, 6, 10][lvl] * Math.max(0.5, Math.min(1, wide / 800)))) + Math.round(wide / 900) * lvl, SIDES = 2.1; // (all round the body: about half of them show from any one side)
  // the row of spots is dealt out by turns, sixteen to a round: k 0 cuts and cracks, 1 slashes and splits, 2 chips, holes and dents, 3 what else its stuff shows. NO: which one of its kind the i-th is
  const DEAL = G.woundOf.DEAL, NO = (i) => Math.floor(i / 16) * DEAL.per[DEAL.k[i % 16]] + DEAL.no[i % 16], most = Math.ceil(n * SIDES / (mat === 'wood' ? 3 : mat === 'stone' || mat === 'metal' || mat === 'ice' || mat === 'bone' || mat === 'chest' ? 5 : 8)) * 16;
  let L = G.Wounds ? G.Wounds.marks(c, most) : null; if (!L) { let R = loose.get(who); if (!R) { const r = G.Art.rng(mat.charCodeAt(0) * 77 + 5); R = Array.from({ length: 400 }, () => [r(), r(), [r(), r(), r()], r() * 6.283]); loose.set(who, R); } L = []; const n1 = Math.min(400, most); for (let i = 0; i < n1; i++) { const q = R[i]; let x = Math.round(bb.x0 + 1 + q[0] * (bb.w - 3)), y = Math.round(bb.y0 + 2 + q[1] * (bb.h - 4)); const mx = (bb.x0 + bb.x1) / 2, my = (bb.y0 + bb.y1) / 2; for (let k = 0; k < 40 && !op(x, y); k++) { x += Math.sign(mx - x) * (k % 2); y += Math.sign(my - y) * ((k + 1) % 2); } if (op(x, y)) L.push({ x, y, i, r: q[2], dx: Math.cos(q[3]), dy: Math.sin(q[3]) }); } }
  const of = (k, m) => L.filter((q) => DEAL.k[q.i % 16] === k && NO(q.i) < m * SIDES), dot = (x, y, cc) => { if (op(x, y)) { g.fillStyle = cc; g.fillRect(x, y, 1, 1); } };
  const edge = (x, y) => op(x, y) && (!op(x - 1, y) || !op(x + 1, y) || !op(x, y - 1)), cut = (fn) => { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; fn(); g.globalCompositeOperation = 'source-over'; };
  // a line along the skin, l px long, with a kink in it now and then (its own, always the same): fn(x, y, step)
  const run = (q, l, fn) => { const s = Math.abs(q.dy) > Math.abs(q.dx) ? 1 : 0, u = s ? q.dx / (Math.abs(q.dy) || 1) : q.dy / (Math.abs(q.dx) || 1), sg = s ? 1 : q.dx < 0 ? -1 : 1; for (let k = 0; k < l; k++) { const w = Math.round(k * u * 0.8 + ((k * 7 + Math.floor(q.r[2] * 9)) % 5 === 0 ? 0.6 : 0)); fn(s ? q.x + w : q.x + sg * k, s ? q.y + k : q.y + w, k); } };
  if (mat === 'flesh' || mat === 'undead' || mat === 'infernal' || mat === 'ichor' || mat === 'plant') { // cuts that bleed in the body's own colour
    for (const { x, y, r } of of(0, n)) { dot(x, y, col[0]); dot(x + 1, y, col[0]); if (r[0] < 0.6) dot(x, y - 1, col[0]); dot(x, y + 1, col[1]); if (r[1] < 0.5) dot(x + 1, y + 1, col[2]); if (r[2] < 0.4) dot(x, y + 2, col[1]); }
    if (lvl >= 2) for (const q of of(1, lvl)) run(q, 4 + lvl, (x, y) => { dot(x, y, col[0]); dot(x, y + 1, col[2]); }); // a slash
    if (mat === 'undead') cut(() => { for (const q of of(2, n / 2)) g.fillRect(q.x, q.y, q.r[0] < 0.5 ? 2 : 1, 1); });
    if (mat === 'infernal' && lvl >= 2) for (const { x, y, r } of of(3, lvl * 2)) { dot(x, y, '#ff7a2a'); if (r[0] < 0.5) dot(x, y - 1, '#ffd060'); } // embers glowing in the wounds
    if (lvl >= 3) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = mat === 'flesh' ? 'rgba(60,0,0,0.14)' : mat === 'ichor' || mat === 'plant' ? 'rgba(10,30,0,0.14)' : 'rgba(0,0,0,0.16)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  } else if (mat === 'wood' || mat === 'chest') { // the bark (or the chest's boards) split along the grain: a dark rift with pale heartwood beside it
    const tough = mat === 'chest', leafy = (x, y) => { if (!op(x, y)) return false; const i = (y * W + x) * 4; return D[i + 1] > D[i] + 14 && D[i + 1] > D[i + 2] + 6; };
    for (const q of of(0, Math.ceil(n * 0.55))) run(tough ? q : { x: q.x, y: q.y, r: q.r, dx: q.dx * 0.25, dy: 1 }, 3 + lvl * 2 + ((q.r[0] * 3) | 0), (x, y, k) => { dot(x, y, '#1a1008'); if ((k * 5 + Math.floor(q.r[1] * 7)) % 5 < 3) dot(x + 1, y, tough ? '#c89a5a' : '#d8b878'); });
    if (!tough) { // sap weeping from the splits, and the leaves thinning out as it weakens
      for (const { x, y } of of(1, lvl * 2 + 1)) { if (leafy(x, y)) continue; dot(x, y, col[2]); dot(x, y + 1, col[1]); if (lvl >= 2) dot(x, y + 2, col[0]); } // sap weeps from the bark, not the leaves
      cut(() => { for (const { x, y, r } of [...of(2, n * 2), ...of(3, n * 2)]) for (let k = 0; k < 5 + lvl * 3; k++) { const a = Math.floor(r[k % 3] * 97 + k * 31), X = x + (a % 7) - 3, Y = y + (Math.floor(a / 7) % 6) - 3; if (leafy(X, Y)) g.fillRect(X, Y, (a >> 2) % 3 === 0 ? 2 : 1, 1); } }); // whole tufts and single leaves gone, always the same ones
    } else { // a mimic: dents knocked out of its edges, and a glint of the coins inside showing through the cracks
      cut(() => { for (const { x, y } of of(2, n)) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, -1]]) if (edge(x + a, y + b)) { g.fillRect(x + a, y + b, lvl > 1 ? 2 : 1, 1); break; } });
      if (lvl >= 2) for (const { x, y } of of(3, lvl)) { dot(x, y, '#ffd23a'); dot(x + 1, y, '#a87010'); }
    }
  } else { // stone / metal / ice / magma: cracks (glowing for magma), chipped edges
    const crackC = mat === 'magma' ? ['#ff6a14', '#ffd060'] : mat === 'metal' ? ['#1a1820', '#e8ecf4'] : mat === 'ice' ? ['#2a5a80', '#ffffff'] : mat === 'bone' ? ['#2a241c', '#efe6d0'] : ['#16120e', '#8a8278'];
    for (const q of of(0, Math.ceil(n * 0.6))) { let zig = 0; run(q, 4 + ((q.r[0] * (3 + 6)) | 0) - (3 - lvl), (x, y, k) => { zig = (k + Math.floor(q.r[1] * 4)) % 4 < 2 ? 0 : 1; const s = Math.abs(q.dy) > Math.abs(q.dx), X = x + (s ? zig : 0), Y = y + (s ? 0 : zig); dot(X, Y, crackC[0]); if (mat !== 'stone' && (k * 3 + Math.floor(q.r[2] * 5)) % 5 < 2) dot(X + 1, Y, crackC[1]); }); }
    if (mat !== 'magma') { const chips = of(2, n), dark = []; cut(() => { for (const { x, y, r } of chips) { let hit = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, -1], [2, 0], [-2, 0]]) if (edge(x + a, y + b)) { g.fillRect(x + a, y + b, lvl > 1 ? 2 : 1, lvl > 2 ? 2 : 1); hit = 1; break; } if (!hit && r[0] < 0.6) dark.push([x, y]); } }); for (const [x, y] of dark) { dot(x, y, crackC[0]); dot(x + 1, y, crackC[0]); dot(x, y + 1, crackC[1]); } } // (a chip out of its edge; seen from the front, a notch)
    else if (lvl >= 3) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,110,30,0.12)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    if (mat === 'metal' && lvl >= 2) { // a machine: scorched soot smudges, and a plate or two knocked loose (sagging a pixel, a dark gap above it)
      g.globalCompositeOperation = 'source-atop';
      for (const { x, y, r } of of(1, lvl * 2)) { g.fillStyle = 'rgba(16,12,10,0.38)'; g.fillRect(x - 1, y, 3 + ((r[0] * 2) | 0), 2); }
      for (const { x, y, r } of of(3, lvl - 1 + Math.round(Math.sqrt(wide) / 40))) { const w = 3 + ((r[0] * 3) | 0), h = 2 + ((r[1] * 2) | 0); g.drawImage(c, x - 1, y, w, h, x - 1 + (r[2] < 0.5 ? 1 : 0), y + 1, w, h); g.fillStyle = '#0c0a0e'; g.fillRect(x - 1, y, w, 1); }
      g.globalCompositeOperation = 'source-over';
    }
  }
  // a rooted thing: the wounds of the ground part it stands on are that part's own, the same in every picture of it (c._on: { B, x, y }, js/units/plants3.js)
  if (c._on) { const { B, x: X, y: Y } = c._on, b0 = B.of || B, wd = G.woundOf(b0.c, mat, lvl, bloodC), W2 = b0.w, q = new Uint32Array(wd.getContext('2d').getImageData(0, 0, W2, b0.h).data.buffer), src = new Uint32Array(D.buffer, D.byteOffset, W * H), im = g.getImageData(0, 0, W, H), out = new Uint32Array(im.data.buffer);
    for (let y = 0; y < B.h; y++) for (let x = 0; x < W2; x++) { const i = y * W2 + x, j = (y + Y) * W + x + X; if (B.px[i] && src[j] === B.px[i]) out[j] = q[B.of ? y * W2 + W2 - 1 - x : i]; } g.putImageData(im, 0, 0); }
  const cv = own(g.canvas()); if (G.Slow) G.Slow.made(() => 'wounds of ' + who, mk0); e[key] = cv; return num ? cv : G.layNum(cv);
}; })();
{ const k = [0, 2, 0, 1, 0, 2, 3, 0, 2, 0, 1, 2, 0, 3, 2, 0], per = [0, 0, 0, 0], no = k.map((v) => per[v]++); G.woundOf.DEAL = { k, per, no }; }
{ const Z = new Map(); G.woundOf.size = (who, bb) => { let v = Z.get(who); if (!v) Z.set(who, (v = bb.w * bb.h)); return v; }; } // (how large this kind is: by the first picture of it that was hurt, so the number of its marks doesn't change with its pose)
G.hurtLvl = (u) => { const f = u.hp / u.maxhp; return f <= 0.2 ? 3 : f <= 0.45 ? 2 : f <= 0.7 ? 1 : 0; };

// ---------- which sprite frame a unit shows right now (shared by the renderer and the rope physics) ----------
// one wing clock for every winged unit: a fixed beat (2 frames per flap, 2.5 flaps a second) with a per-unit offset so a flock
// doesn't flap in step. It never depends on distance walked, so a flyer on the move beats its wings at the same calm pace.
// Wings beat on a per-unit phase that the motion layer advances every battle update (G.Motion.step): about 2 flaps a second,
// drifting slower and faster, slower for big bodies and labouring while breathing. Outside a battle it falls back to the clock.
G.WING_RATE = 4;
G.wingPhase = (u, time) => (u._wp != null ? u._wp : time * G.WING_RATE + (u._wph != null ? u._wph : (u._wph = Math.random() * 2)));
// flight follows the wings: a surge on the downstroke, an ease on the upstroke (averages to 1)
G.flapSurge = (u) => (u._wp == null ? 1 : 1 + 0.32 * (1 - (u._fl ? u._fl.g : 0)) * Math.cos(Math.PI * (u._wp - 1.3)));
// the slow drift up and down of things that just float (ghosts, mages, machines): winged ones are carried by their beat instead (js/motion.js)
G.hoverBob = (u, time) => (u.hover && !(u.spr && G.Wings.has(u.spr)) ? Math.sin(G.clockOf(u, time) * 3 + u.anim) * 2 : 0);
// where the wings stand right now: +1 raised, -1 down (js/motion.js flight; a plain beat outside a battle)
G.wingW = (u, time) => (u._fl && u._wp != null ? u._fl.w : Math.sin(Math.PI * G.wingPhase(u, time)));
// a drawn body bent along its length: columns away from the middle (mx, half length hl; px from the anchor) lifted by up to
// d px (+ up). Whole-pixel steps, so the pixels stay crisp
// A picture leaned, stretched or squashed a little without mangling its pixels: whole rows and columns are moved, let in or taken
// out, never resampled (a lean is three shears by whole pixels, so not one pixel is lost). It turns and stretches about (ax, ay),
// its feet; breath 1: it draws a breath (a row more at the chest, however small it is). -> { c, ax, ay }, kept with the picture
{ let area = 0; const LOT = 2.5e6; G.Mem.add(G._clearPoses = () => { for (const K of KNOW.concat(KOLD)) if (K.img[KS] === K) K.img[KS] = undefined; KNOW = []; KOLD = []; NOW = []; OLD = []; area = 0; });
  // (the steps in between are worked out on two sheets that are used over and over)
  const SH = [null, null]; let sh = 0; const sheet = (w, h) => { sh ^= 1; let q = SH[sh]; if (!q || q[0].width < w || q[0].height < h) { q = SH[sh] = G.Art.canvas(Math.max(w, q ? q[0].width : 64), Math.max(h, q ? q[0].height : 64)); } else q[1].clearRect(0, 0, w, h); return q; };
  const runs = (n, src) => { const R = []; for (let i = 0, s = 0; i <= n; i++) if (i === n || (i > s && src(i) !== src(i - 1) + 1)) { if (i > s) R.push([s, src(s), i - s]); s = i; } return R; }; // [to, from, how many]
  const shear = (im, w, h, k, ox, oy, across) => { const n = across ? h : w, at = (i) => Math.round(k * (i - (across ? oy : ox) + 0.5)); let m = 0; for (const i of [0, n - 1]) m = Math.max(m, Math.abs(at(i))); if (!m) return [im, w, h, ox, oy]; // rows moved across, or columns up and down
    const W = across ? w + m * 2 : w, H = across ? h : h + m * 2, [c, g] = sheet(W, H); for (let i = 0, s = 0; i <= n; i++) if (i === n || at(i) !== at(s)) { if (across) g.drawImage(im, 0, s, w, i - s, m + at(s), s, w, i - s); else g.drawImage(im, s, 0, i - s, h, s, m + at(s), i - s, h); s = i; } return [c, W, H, across ? ox + m : ox, across ? oy : oy + m]; };
  // The same moves on plain numbers, for a picture kept in plain memory (all of js/art.js's are): for every pixel of the new picture it is worked out where it comes from (the three shears, then the rows and columns
  // let in or taken out, undone one after the other), and it is written on a used canvas in one go, instead of a hundred strips drawn from sheet to sheet
  let SC = null, SD = null, SW = 0; const O1 = new Int32Array(4096), O2 = new Int32Array(4096), O3 = new Int32Array(4096), CL = new Int32Array(4096), RW = new Int32Array(4096);
  const readable = (img) => { const g = img.getContext && img.getContext('2d'); return !!(g && g.getContextAttributes && (g.getContextAttributes() || {}).willReadFrequently) && g; };
  // (hal: [colour, how wide]: with a line round it, js/colorsafe.js)
  function quick(K, img, w, h, ax, ay, q, n, ml, mr, L, ink, hal) { let S = K.px; if (!S && img._num) { if (G.Eyes.on) G.layNum(img); else S = K.px = img._num; } if (!S) { const g = readable(img); if (!g) return null; S = K.px = new Uint32Array(G.Eyes.peek(g, w, h).data.buffer); /* (as it lies there, whatever the colorblind mode, js/eyes.js, and laid down so again) */ }
    const W0 = w + ml + mr, H0 = h + n; let X = ax + ml, Y = ay + n, W1 = W0, H1 = H0, W2, m1 = 0, m2 = 0, m3 = 0; if (W0 < 1 || H0 < 1) return null;
    const offs = (O, k, N, mid) => { let m = 0; if (k) for (const i of [0, N - 1]) m = Math.max(m, Math.abs(Math.round(k * (i - mid + 0.5)))); if (m) for (let i = 0; i < N; i++) O[i] = m + Math.round(k * (i - mid + 0.5)); else O.fill(0, 0, N); return m; };
    const a = q / L, t = q ? -Math.tan(a / 2) : 0; if (Math.max(W0, H0) + Math.abs(q) * 8 > 3000) return null;
    m1 = offs(O1, t, H0, Y); W1 = W0 + m1 * 2; X += m1; m2 = offs(O2, q ? Math.sin(a) : 0, W1, X); H1 = H0 + m2 * 2; Y += m2; m3 = offs(O3, t, H1, Y); W2 = W1 + m3 * 2; X += m3;
    if (n || ml || mr) { const x0 = ax + ml, y0 = ay + n; for (let i = 0; i < W0; i++) { const c = i < x0 ? ax - 1 - Math.floor((x0 - 1 - i + 0.5) * ax / x0) : ax + Math.floor((i - x0 + 0.5) * (w - ax) / Math.max(1, W0 - x0)); CL[i] = c >= 0 && c < w ? c : -1; } for (let j = 0; j < H0; j++) { const r = j >= y0 ? j - n : ay - 1 - Math.floor((y0 - 1 - j + 0.5) * ay / y0); RW[j] = r >= 0 && r < h ? r * w : -1; } }
    else { for (let i = 0; i < w; i++) CL[i] = i; for (let j = 0; j < h; j++) RW[j] = j * w; }
    if (ink) ink = G.Eyes.ink(ink); const p = hal ? hal[1] + 1 : 0, [c, g] = G.Art.spare.take(W2 + p * 2, H1 + p * 2), CW = c.width, CH = c.height; if (!SC || CW > SW || CH > SC.height) { SW = Math.max(256, CW, SW); SC = new ImageData(SW, Math.max(256, CH, SC ? SC.height : 0)); SD = new Uint32Array(SC.data.buffer); } const D = SD;
    for (let y = 0; y < CH; y++) D.fill(0, y * SW, y * SW + CW); for (let y = 0; y < H1; y++) { const o3 = (y + p) * SW + p + O3[y]; for (let x = 0; x < W1; x++) { const y1 = y - O2[x]; if (y1 < 0 || y1 >= H0) continue; const x0 = x - O1[y1]; if (x0 < 0 || x0 >= W0) continue; const r = RW[y1], k = CL[x0]; if (r >= 0 && k >= 0) { const v = S[r + k]; D[o3 + x] = ink && v ? (v & 0xff000000) | ink : v; } } }
    if (p) G.CBC.line(D, SW, CW, CH, hal); G.Eyes.lay(g, SC, CW, CH); return { c, ax: X + p, ay: Y + p, w: W2 + p * 2, h: H1 + p * 2, own: 1 }; }
  const inked = (img, ink) => (ink === '#ffffff' ? G.whiteOf(img) : G.tintOf(img, ink));
  // (kept in two lots: what the older one still holds when the newer is full is let go, and its canvases are used again; what was looked at since has gone over into the newer)
  // (KS: a picture's own poses hang on the picture itself: { px, m: pose -> picture, lot, prev: the same from the lot before }; KNOW, KOLD: those of this lot and the last)
  let NOW = [], OLD = [], KNOW = [], KOLD = [], lot = 1; const KS = Symbol('poses'), store = (K, key, v) => { v.lot = lot; NOW.push(v); K.m.set(key, v); area += v.c.width * v.c.height; };
  const turnOver = () => { for (const v of OLD) if (v.own && v.lot < lot && !v.c._keyed) { v.lot = 1e9; G.Art.spare.give(v.c); } for (const K of KOLD) if (K.img[KS] === K) K.img[KS] = undefined; for (const K of KNOW) K.prev = null; OLD = NOW; KOLD = KNOW; NOW = []; KNOW = []; lot++; area = 0; };
  // (ink: '#rrggbb', only its shape, all in that colour: what G.whiteOf and G.tintOf make of it, without a picture in between)
  // (a picture painted anew every frame on the one canvas it has, js/watcher.js: _live says which painting is on it now. Nothing of an earlier one may be shown again: its poses are kept for as long as that painting stands, and their canvases go straight back)
  const LIVE = new G.OnMap(), moving = (img, w, h, ax, ay, q, n, ml, mr, L, key, ink, hal) => { let K = LIVE.get(img); if (!K) LIVE.set(img, (K = { px: null, at: 0, m: new Map() })); if (K.at !== img._live) { for (const v of K.m.values()) if (v.own && !v.c._keyed) G.Art.spare.give(v.c); K.m.clear(); K.px = null; K.at = img._live; }
    let v = K.m.get(key); if (!v) { v = quick(K, img, w, h, ax, ay, q, n, ml, mr, L, ink ? inkOf(ink) & 0xffffff : 0, hal) || { c: img, ax, ay }; K.m.set(key, v); } return v; };
  G.putPose = (c, v, x, y) => { if (v.own) c.drawImage(v.c, 0, 0, v.w, v.h, x, y, v.w, v.h); else c.drawImage(v.c, x, y); }; // (a used canvas may be larger than what is on it)
  G.pixPose = (img, ax, ay, rot, sx, sy, breath, ink, hal) => { let w = img.width, h = img.height; const L = Math.max(ay, ax, w - ax, 1); let q = Math.round(rot * L), ml = Math.round(ax * (sx - 1)), mr = Math.round((w - ax) * (sx - 1)), n = Math.round(ay * (sy - 1)); if (!n && breath > 0.4) n = 1; if (G.LOW) { if (Math.abs(n) < 2) n = 0; if (Math.abs(q) < 2) q = 0; if (Math.abs(ml) + Math.abs(mr) < 3) ml = mr = 0; }
    if (!q && !n && !ml && !mr && img._num) G.layNum(img); if (!q && !n && !ml && !mr) return hal ? G.CBC.lined(img, ax, ay, hal) : { c: ink ? inked(img, ink) : img, ax, ay }; const key = q + ',' + n + ',' + ml + ',' + mr + (ink || '') + (hal ? hal[2] : ''); if (img._live) return moving(img, w, h, ax, ay, q, n, ml, mr, L, key, ink, hal); if (area > LOT * G.Mem.k) turnOver(); let K = img[KS], v = null, K0 = null; if (K && K.lot === lot) { v = K.m.get(key); if (v) return v; K0 = K.prev; } else { K0 = K && K.lot === lot - 1 ? K : null; K = img[KS] = { img, px: K0 ? K0.px : null, m: new Map(), lot, prev: K0 }; KNOW.push(K); } v = K0 && K0.m.get(key); if (v && v.lot === lot - 1) { store(K, key, v); return v; }
    v = quick(K, img, w, h, ax, ay, q, n, ml, mr, L, ink ? inkOf(ink) & 0xffffff : 0, hal); if (v) { store(K, key, v); return v; } if (img._num) G.layNum(img); if (ink) img = inked(img, ink); if (hal) { v = G.CBC.lined(img, ax, ay, hal); img = v.c; ax = v.ax; ay = v.ay; w = img.width; h = img.height; }
    let im = img, W = w, H = h, X = ax, Y = ay; if (n || ml || mr) { W = w + ml + mr; H = h + n; X = ax + ml; Y = ay + n; const [c, g] = sheet(W, H), row = (j) => (j >= Y ? j - n : ay - 1 - Math.floor((Y - 1 - j + 0.5) * ay / Y)), col = (i) => (i < X ? ax - 1 - Math.floor((X - 1 - i + 0.5) * ax / X) : ax + Math.floor((i - X + 0.5) * (w - ax) / Math.max(1, W - X))); const CR = runs(W, col); for (const [ty, fy, nh] of runs(H, row)) for (const [tx, fx, nw] of CR) g.drawImage(img, fx, fy, nw, nh, tx, ty, nw, nh); im = c; }
    if (q) { const a = q / L, t = -Math.tan(a / 2); [im, W, H, X, Y] = shear(im, W, H, t, X, Y, true); [im, W, H, X, Y] = shear(im, W, H, Math.sin(a), X, Y, false); [im, W, H, X, Y] = shear(im, W, H, t, X, Y, true); }
    if (im !== img) { const [c, g] = G.Art.canvas(W, H); g.drawImage(im, 0, 0, W, H, 0, 0, W, H); im = c; }
    v = { c: im, ax: X, ay: Y }; store(K, key, v); return v; }; }
G.BLOCK_T = 0.42; // a block: ~0.07 s raising, shield up, ~0.1 s lowering
// where a sprite frame's body really is, relative to its anchor (the feet): the centre of its solid pixels, and a radius
// that wraps them (a thin weapon barely moves the centre). Measured once per frame and kept on it
// where unit u's mouth i is on the battlefield: { x, y (the ground under it), z (its height) }, as it was last drawn, whichever way it faces; null
// when it isn't drawn (a fight worked out unseen). ang: the way it breathes. Turned away from you, the breath comes into sight past its head
// ---- the Elder Wyrm (battle.js crownElder): a crown of bones and claws that floats over its head, slowly turning, and a ring of gold on the ground
// round it. The crown is worked out once per size: a hoop of finger bones, long black claws standing on it with short bone spikes between, and it is
// turned round its middle; after a fifth of a turn it looks the same again, so ten pictures are the whole loop ----
{ const N = 5, PICS = 10, BONE = ['#5e4a32', '#98825c', '#ccb890', '#ecdfbc', '#fffaea'], CLAW = ['#1c1216', '#3c2a30', '#644c50', '#a08a80', '#f2e6cc'], kept = new Map();
  const paint = (w, ph) => { const R = w * 0.33, T = 0.34, H = Math.ceil(w * 0.86) + 4, W = w + 4, [cv, g] = G.Art.canvas(W, H), zb = new Float32Array(W * H).fill(-1e9), col = new Array(W * H).fill(null), cx = W / 2, cy = H - 3 - R * T - w * 0.05;
    const ball = (x, y, z, r, ramp, dim = 0) => { const X = cx + x, Y = cy - y + z * T, zz = z + y * 0.3; for (let j = Math.floor(Y - r); j <= Y + r; j++) for (let i = Math.floor(X - r); i <= X + r; i++) { if (i < 1 || j < 1 || i >= W - 1 || j >= H - 1) continue; const dx = (i + 0.5 - X) / r, dy = (j + 0.5 - Y) / r, q = dx * dx + dy * dy; if (q > 1) continue; const n = Math.sqrt(1 - q), d = zz + n * r, k = j * W + i; if (d <= zb[k]) continue; zb[k] = d;
      const l = Math.max(0, (-dx * 0.55 - dy * 0.65 + n * 0.55)) * (1 - dim), t = l > 0.86 ? 4 : l > 0.62 ? 3 : l > 0.38 ? 2 : l > 0.16 ? 1 : 0; col[k] = ramp[t]; } };
    const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], u = w / 24;
    for (let i = 0; i < N; i++) { const a0 = (i + ph) / N * Math.PI * 2, a1 = a0 + Math.PI * 2 / N, m = (a0 + a1) / 2, dim = (a) => (Math.cos(a) < 0 ? 0.3 : 0);
      for (let q = 0; q <= 12; q++) { const s = q / 12, a = a0 + (a1 - a0) * (0.12 + 0.76 * s), knob = Math.abs(s - 0.5) * 2; ball(...at(a, R, 0), Math.max(0.8, u * (1.25 + 0.75 * knob ** 4)), BONE, dim(a)); } // a finger bone of the hoop, knuckled at both ends
      for (let q = 0; q <= 16; q++) { const s = q / 16, out = R * (1 + 0.42 * Math.sin(s * 2.5)); ball(...at(a0, out, u * (0.5 + s * 14.5)), Math.max(0.62, u * 2.15 * (1 - s) ** 0.8), s < 0.13 ? BONE : CLAW, dim(a0)); } // a claw: out, then in again at its tip
      for (let q = 0; q <= 7; q++) { const s = q / 7; ball(...at(m, R * (1 + 0.12 * s), u * (0.6 + s * 6)), Math.max(0.55, u * 1.3 * (1 - s * 0.75)), BONE, dim(m)); } } // a short bone spike between two claws
    for (let k = 0; k < col.length; k++) if (col[k]) { g.fillStyle = col[k]; g.fillRect(k % W, (k / W) | 0, 1, 1); }
    g.fillStyle = '#140c10'; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (col[k]) continue; if ((i && col[k - 1]) || (i < W - 1 && col[k + 1]) || (j && col[k - W]) || (j < H - 1 && col[k + W])) g.fillRect(i, j, 1, 1); }
    return { cv, W, H, y0: cy }; };
  const crown = (w, ph) => { const key = w * 100 + ph; let v = kept.get(key); if (!v) kept.set(key, (v = paint(w, ph / PICS))); return v; };
  // the top of what this picture has right over the head (its horns), no higher than a tall pair of horns: raised wings behind it don't count
  const topOf = (f, F, r, hi = 2.6) => { if (f._crTop != null) return f._crTop; let top = F.y - r; try { const x0 = Math.max(0, Math.round(F.x - r * 1.1)), y0 = Math.max(0, Math.round(F.y - r * hi)), W = Math.min(f.c.width - x0, Math.round(r * 2.2)), H = Math.round(F.y) - y0; if (W > 0 && H > 0) { const d = f.c.getContext('2d').getImageData(x0, y0, W, H).data; for (let j = H - 1; j >= 0; j--) { let n = 0; for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 100) n++; if (!n) break; top = Math.min(top, y0 + j); } } } catch (e) { /* unreadable */ } return (f._crTop = top); };
  // a few souls out of the dark that holds the throne still go round the final bosses, as they do in their story (js/story.js orbit; user, 29 Dec: "Give the final bosses some residual purple souls / dark energy that they have in other scenes to their in-game
  // sprites. Only a couple is fine, and ensure they circle around and behind"). Each on a tilted ring of its own; every bead of its tail is drawn on the side it is on: the far ones before the boss and all he holds, the near ones after.
  // sprite: [how wide the rings are, how high he stands]
  const ORBIT = { miasmar: [58, 111], miasmar2: [80, 124], vharzul: [64, 95], vharzul2: [74, 118], chainqueen: [44, 104], chainqueen2: [74, 125], omvara: [110, 112], omvara2: [114, 116] }; // (wide enough that a soul goes round his outline, not through it: where it passes from one side to the other it also grows faint)
  // [lap in seconds, where it starts, height of its ring 0..1, width, tilt, size]
  const SOULS3 = [[5.6, 0, 0.34, 1, 0.13, 1], [-7.4, 2.3, 0.6, 0.94, -0.13, 0.86], [6.6, 4.4, 0.8, 0.84, 0.08, 0.72]], ORBC = ['#e6c4ff', '#c878ff', '#8a34cc', '#5c1c94', '#3a0e64', '#240842'], ORBD = new Map();
  const orbDisc = (d, k) => { const id = d * 10 + k; let v = ORBD.get(id); if (v) return v; v = document.createElement('canvas'); v.width = v.height = d; const g = v.getContext('2d'), r = d / 2; for (let j = 0; j < d; j++) for (let i = 0; i < d; i++) { const a = i + 0.5 - r, b = j + 0.5 - r, q = Math.hypot(a, b); if (q > r + 0.02) continue; const h = Math.hypot(a + r * 0.25, b + r * 0.3) / r; g.fillStyle = k ? ORBC[Math.min(5, k + (q > r - 1 && d > 3 ? 1 : 0))] : q > r - 1 ? ORBC[4] : h < 0.3 ? ORBC[0] : h < 0.62 ? ORBC[1] : ORBC[2]; g.fillRect(i, j, 1, 1); } ORBD.set(id, v); return v; };
  G.bossOrbs = (c, u, x, y, time, front) => { const O = ORBIT[u.def.sprite]; if (!O || !u.alive) return; const n = G.LOW ? 2 : 3, J = G.LOW ? 8 : 17, k = u.elderK || 1, big = 0.92 + O[0] / 250, W = O[0] * k, H = O[1] * k, a0 = c.globalAlpha, on = u.invis > 0 ? 0.25 : 1;
    for (let i = 0; i < n; i++) { const [T, ph, lv, w, tl, sz] = SOULS3[i], w0 = 6.2832 / T, sw = Math.sin(time * 0.7 + i * 2); for (let j = J - 1; j >= 0; j--) { const t = time - j * (G.LOW ? 0.085 : 0.042), a = ph + t * w0, sn = Math.sin(a); if ((sn > 0 ? 1 : 0) !== front) continue; const cs = Math.cos(a), R = W * w, f = j / J, d = Math.max(1, Math.round((j ? 7.4 * (1 - f) : 8.4) * sz * big * (sn > 0 ? 1 : 0.86))), px = x + cs * R, py = y - H * lv + sn * Math.min(R * 0.3, 24) + cs * R * tl + Math.sin(t * 2.1 + i * 2) * 2.6 + sw;
        c.globalAlpha = a0 * on * (j ? 0.85 - f * 0.6 : 0.96) * (front ? 1 : 0.9) * (0.4 + 0.6 * Math.min(1, Math.abs(sn) / 0.22)); c.drawImage(orbDisc(d, j ? 2 + Math.min(3, Math.floor(f * 3.6)) : 0), Math.round(px - d / 2), Math.round(py - d / 2)); } } c.globalAlpha = a0; };
  // as wide as its wearer's head: a kobold's is 10 px, a grown dragon's 40 (by the body's radius, which grows with the tier)
  G.elderCrown = (c, u, f, X0, Y0, time) => { const bn = f.bone /* (a painter's own word for where it hangs and how wide it is: Omvara, who has more heads than one) */, F = f.face, r = F ? Math.max(3, F.r || 5) : 6, want = bn ? bn[2] : Math.max(10, Math.min(42, Math.round(1.9 + Math.pow(u.rad || 8, 1.2) * 0.36) * 2)); let q = u._cr; const dt = q ? time - q.t : 1;
    // (on one who changes his shape it grows with him, over half a second, from what fitted the old man to what fits the dragon. User, 28 Dec: "Make it so the dragon hermits bone crown with dragon trait active fits to his size, and then grows to his dragon forms size when he transforms")
    const ws = !q || dt < 0 || dt > 0.4 || !q.ws ? want : q.ws + (want - q.ws) * (1 - Math.exp(-dt * 6)), w = Math.abs(want - ws) < 1 ? want : Math.max(10, Math.round(ws / 2) * 2), P = crown(w, Math.floor(time * 3.2) % PICS), tx = bn ? X0 + bn[0] : F ? X0 + F.x : 0, ty = (bn ? Y0 + bn[1] : F ? Y0 + topOf(f, F, r, u.def.crTop) : Y0) - (w < 18 ? 1 : w < 30 ? 2 : 3); // it hangs in the air: it follows the head a moment late, and bobs
    if (!q || dt < 0 || dt > 0.4) q = u._cr = { x: tx, y: ty, t: time, w, ws }; else { const k = 1 - Math.exp(-dt * 10); q.x += (tx - q.x) * k; q.y += (ty - q.y) * k; q.t = time; q.w = w; q.ws = ws; }
    const y = q.y + Math.sin(time * 2.1) * 1.2; u._crH = Math.round(-(q.y - P.H - 1)); // (how high its top stands over the feet: the health bar goes above it)
    c.drawImage(P.cv, Math.round(q.x - P.W / 2), Math.round(y - P.H)); }; }
G.elderRing = (c, u, time) => { const R = u.rad * 1.18 + 4; c.save(); c.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + time * 0.35, k = 0.55 + 0.35 * Math.sin(time * 2 + i * 1.7), x = u.x + Math.cos(a) * R, y = u.y + Math.sin(a) * R * 0.45; c.globalAlpha = k; c.fillStyle = i % 3 ? '#ffc84a' : '#fff2b0'; c.fillRect(Math.round(x) - 1, Math.round(y), i % 3 ? 2 : 3, 1); } c.restore(); };
G.mouthOf = (u, B, i = 0, ang = null) => { u._brT = B.time; const p = u._mp; if (!p || !(B.time - p.t < 0.2) || B.time < p.t) return null; const q = p.q[Math.min(i, p.q.length - 1)], d = p.back && ang != null ? p.r * 0.9 : 0; const zr = (u.alt || 0) + q[1] - Math.sin(ang || 0) * d * 0.6; return { x: u.x + q[0] + Math.cos(ang || 0) * d, y: u.y, z: Math.max(2, zr), zr }; }; // (zr: a head hanging toward you is drawn lower than its own feet)
G.massCenter = (f) => f._mc || (f._mc = (() => { const w = f.c.width, hh = f.c.height; let d = null; try { d = f.c.getContext('2d').getImageData(0, 0, w, hh).data; } catch (e) { /* unreadable */ }
  if (!d) return { cx: 0, cy: -f.ay / 2, r: f.ay / 2 };
  let sx = 0, sy = 0, n = 0; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) { sx += x; sy += y; n++; }
  if (!n) return { cx: 0, cy: -f.ay / 2, r: f.ay / 2 };
  const mx = sx / n, my = sy / n; let r2 = []; for (let y = 0; y < hh; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 100) r2.push(Math.hypot(x - mx, y - my));
  r2.sort((a, b) => a - b); const r = r2.length ? r2[Math.floor(r2.length * 0.92)] : 8; // wrap ~all of the body; a long spear or wing tip may poke out
  return { cx: mx - f.ax, cy: my - f.ay, r }; })());
// the swarm sweeps (battle.js sweepHit): a wide crescent for a slash, three claw streaks for a swipe, a dust arc for a
// tail whipping round, radial cracks for a slam. Each lives dur seconds of battle time
G.drawSweeps = (ctx, B) => {
  const now = B.time; B.sweepFx = B.sweepFx.filter((e) => now - e.t0 < e.dur);
  for (const e of B.sweepFx) {
    const q = Math.max(0, Math.min(1, (now - e.t0) / e.dur)), fade = 1 - q, flat = 0.36;
    const P = (a, r, h) => [e.x + e.face * Math.cos(a) * r, e.y - h + Math.sin(a) * r * flat], W = e.th != null ? (a, r, h) => [e.x + Math.cos(e.th - a * e.sx) * r, e.y - h + Math.sin(e.th - a * e.sx) * r * 0.42] : P; // (W: round the way it is turned, from its weapon hand's side across to the other)
    if (e.k === 'slash' || e.k === 'swipe') { // the arc sweeps in from behind the shoulder to the far side, then fades
      const lines = e.k === 'swipe' ? [[1, 0], [0.86, -3], [0.72, -6]] : [[1, 0], [0.9, 0], [0.8, 0]], span = e.th != null ? Math.min(1, 0.56 + q * 1.9) : Math.min(1, q * 3.2), tail0 = e.th != null ? Math.max(0, q * 1.5 - 0.25) : 0; // (it has already come round to the front when the blow lands)
      for (const [rk, dh] of lines) { const n = Math.max(12, Math.round(e.r * 1.4));
        for (let i = 0; i <= n; i++) { const u = i / n; if (u > span) break; if (u < tail0) continue; const a = -1.75 + 3.5 * u, [px, py] = W(a, e.r * rk, e.h + dh);
          ctx.globalAlpha = fade * (e.th != null ? Math.max(0.12, 1 - (span - u) * 1.3) : 0.25 + 0.75 * u) * (e.k === 'swipe' ? 0.85 : rk === 1 ? 1 : 0.45);
          ctx.fillStyle = e.k === 'swipe' ? (u > (e.th != null ? span - 0.14 : 0.85) ? '#fff' : '#ffd8d0') : u > (e.th != null ? span - 0.12 : 0.88) ? '#ffffff' : '#e4ecf6'; ctx.fillRect(Math.round(px), Math.round(py), e.k === 'swipe' ? 1 : 2, rk === 1 ? 2 : 1); } }
    } else if (e.k === 'tailswipe') { // the Basilisk's: thrown round before it from its right to its left, along the ground, whichever way it is turned; the dust stays hanging where it has been
      const lead = -0.15 + 2.6 * Math.min(1, q * 1.7); for (const [rk, al, col, w] of [[1, 1, '#fff6dc', 2], [0.94, 0.7, '#f2ead6', 2], [0.86, 0.5, '#d8c49a', 1], [0.76, 0.35, '#b89e70', 1]]) { const n = Math.max(16, Math.round(e.r * 1.1)); for (let i = 0; i <= n; i++) { const u = i / n, a = lead - 1.7 * u; if (a < -2.2) break; const [px, py] = W(a, e.r * rk * (0.94 + q * 0.12), 4); ctx.globalAlpha = fade * al * (1 - u); ctx.fillStyle = col; ctx.fillRect(Math.round(px), Math.round(py - q * 2), w + (u < 0.12 ? 1 : 0), 1); } }
      const n = 40; for (let i = 0; i < n; i++) { const a = -2.2 + 4.6 * i / n; if (a > lead || i % 4 === 3) continue; const r = e.r * (0.62 + 0.4 * ((i * 7) % 5) / 4) * (0.92 + q * 0.16), [px, py] = W(a, r, 1); ctx.globalAlpha = fade * 0.6; ctx.fillStyle = i % 2 ? '#d8c49a' : '#b89e70'; ctx.fillRect(Math.round(px), Math.round(py - q * (3 + (i % 3) * 2)), 2 + (i % 5 === 0 ? 1 : 0), i % 3 ? 1 : 2); }
    } else if (e.k === 'tail') { // the tail's sweep along the ground: a curved swoosh racing round the near side, dust kicked out behind it
      const lead = Math.PI * (0.7 - 0.85 * Math.min(1, q * 1.7));
      for (const [rk, al, col, w] of [[1, 0.85, '#f2ead6', 2], [0.88, 0.5, '#d8c49a', 1], [0.76, 0.3, '#b89e70', 1]]) {
        const n = Math.max(16, Math.round(e.r * 1.3));
        for (let i = 0; i <= n; i++) { const qq = i / n, a = lead + 1.7 * qq; if (a > Math.PI) break; const [px, py] = P(a, e.r * rk * (0.9 + q * 0.2), 0);
          ctx.globalAlpha = fade * al * (1 - qq); ctx.fillStyle = col; ctx.fillRect(Math.round(px), Math.round(py - q * 2), w + (qq < 0.12 ? 1 : 0), 1); } }
      const n = 24; for (let i = 0; i < n; i++) { const a = Math.PI * (i / n) + q * 1.5; if (i % 3 === 2) continue; const r = e.r * (0.8 + 0.2 * ((i * 7) % 5) / 4) * (0.85 + q * 0.4), [px, py] = P(a, r, 0);
        ctx.globalAlpha = fade * 0.4; ctx.fillStyle = i % 2 ? '#d8c49a' : '#b89e70'; ctx.fillRect(Math.round(px), Math.round(py - q * 3), 2, 1); }
    } else if (e.k === 'spin') { // a ring of kicked-up dust (the spin's sweep along the ground)
      const n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + q * 3; if (i % 3 === 2) continue; const r = e.r * (0.75 + 0.25 * ((i * 7) % 5) / 4) * (0.8 + q * 0.35), [px, py] = P(a, r, 0);
        ctx.globalAlpha = fade * 0.7; ctx.fillStyle = i % 2 ? '#d8c49a' : '#b89e70'; ctx.fillRect(Math.round(px), Math.round(py - q * 3), 3, 1); }
    } else if (e.k === 'slam') { // cracks racing out from the impact
      const cx = e.gx != null ? e.gx : e.x + e.face * e.r * 0.25, cy = e.gy != null ? e.gy : e.y; for (let j = 0; j < 9; j++) { const a = j * 0.698 + 0.3, L = e.r * (0.45 + 0.35 * ((j * 5) % 3) / 2) * Math.min(1, q * 4);
        for (let i = 0; i < L; i += 1.5) { const wob = Math.sin(i * 0.7 + j) * 1.2; ctx.globalAlpha = fade * 0.8; ctx.fillStyle = '#3a2a1a'; ctx.fillRect(Math.round(cx + Math.cos(a) * i - Math.sin(a) * wob), Math.round(cy + (Math.sin(a) * i + Math.cos(a) * wob) * 0.5), 1, 1); } }
    }
  }
  ctx.globalAlpha = 1;
};
// The strokes of a claw blow. A frame that strikes with a paw says where its claws end (f.rake: { tips: [[x, y], ...] and root, the
// shoulder, in px from the feet; k: how far into the blow it is, 0-3 wound up, 4-5 the blow, 6-8 back; w: how thick a claw is; act: it is
// a blow of an ability's own pictures, js/moves.js, which come before the harm is done), and
// from the moment the paw moves each claw leaves a streak along the way it really went: from where it was held to where it is
// now, side by side as far apart as the claws are. They hang there a moment, wear away from their far end and are gone.
// at(p): a point of the frame -> px from where the unit stands, as it is drawn (its lean, its lunge); wind(): the rake of the wound-up frame
G.RAKE = { life: 0.24, hold: 0.07 };
G.drawRake = (c, u, B, x, y, R, view, at, wind) => {
  const now = B.time; let s = u._rk;
  if (R) {
    if (R.k < 4) { u._rk = { W: R.tips.map(at), root: at(R.root), view, now, age: 0 }; return; } // the paw is up: only remember where
    if (R.k < 7) {
      if (!s || s.over || s.view !== view) { const w = wind(); if (w) s = u._rk = { W: w.tips.map(at), root: at(w.root), view, now, age: s && !s.over ? s.age : 0 }; else s = null; }
      if (s) { s.w = R.w; s.hot = R.hot; if (R.k < 6) { s.C = R.tips.map(at); s.root = at(R.root); s.E = null; } else s.E = R.tips.map(at); s.path = null; }
    } else if (s) s.over = 1;
  } else if (s) s.over = 1;
  if (!s) return; if (!(u.hitStop > 0)) s.age += Math.max(0, now - s.now); s.now = now;
  const T = G.RAKE; if (!(s.C || s.E) || s.age >= T.life || !u.alive) { if (s.over || s.age >= T.life) u._rk = s.over ? null : s; return; }
  const P = s.path || (s.path = G.rakePath(s)); if (!P) return;
  const q = s.age / T.life, wear = Math.max(0, (s.age - T.hold) / (T.life - T.hold)), s0 = wear * 0.8, al = wear < 0.35 ? 1 : wear < 0.6 ? 0.8 : wear < 0.8 ? 0.55 : 0.3, px = new Map();
  for (const L of P) { const n = L.length - 1; for (let i = Math.floor(n * s0); i <= n; i++) { const e = (i / n - s0) / (1 - s0), [lx, ly, nx, ny] = L[i]; // e: 0 at its worn end .. 1 at the claw
    const w = Math.max(1, s.w * Math.min(1, e * 1.7, (1 - e) * 2.2 + 0.25) * (1 - 0.5 * q)), tone = e < 0.3 ? 1 : e < 0.6 ? 2 : 3;
    for (let j = 0; j < Math.round(w); j++) { const o = j - (Math.round(w) - 1) / 2, k = Math.floor(lx + nx * o) + ',' + Math.floor(ly + ny * o); if (!(px.get(k) >= tone)) px.set(k, tone); } } }
  const g0 = c.globalAlpha, dim = u.invis > 0 ? 0.3 : 1, edge = new Set(); for (const [k, t] of px) { if (t < 2) continue; const [i, j] = k.split(',').map(Number); for (const n of [(i - 1) + ',' + j, (i + 1) + ',' + j, i + ',' + (j - 1), i + ',' + (j + 1)]) if (!px.has(n)) edge.add(n); } // a thin dark edge, so they show on snow and on a pale hide too
  c.fillStyle = s.hot ? '#8c1606' : '#2a1420'; c.globalAlpha = g0 * al * (s.hot ? 0.7 : 0.42) * dim; for (const k of edge) { const [i, j] = k.split(','); c.fillRect(x + +i, y + +j, 1, 1); }
  for (const [k, t] of px) { const [i, j] = k.split(','); c.globalAlpha = g0 * al * (t === 1 ? 0.6 : 1) * dim; c.fillStyle = s.hot ? (t === 3 ? '#fff6c8' : t === 2 ? '#ffb82e' : '#f0581a') : t === 3 ? '#fffaf0' : t === 2 ? '#f2e6d2' : '#d8c8ae'; /* (hot: talons of fire) */ c.fillRect(x + +i, y + +j, 1, 1); } c.globalAlpha = g0;
};
// the ways its claws went: one line of [x, y, and which way is across it] for each. The paw swings about the shoulder, so its way is an arc
G.rakePath = (s) => {
  const mid = (A) => [A.reduce((a, p) => a + p[0], 0) / A.length, A.reduce((a, p) => a + p[1], 0) / A.length], hyp = Math.hypot, C = s.C || s.E, a = mid(s.W), b = mid(C), ln = hyp(b[0] - a[0], b[1] - a[1]); if (ln < 3) return null;
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v = [m[0] - s.root[0], m[1] - s.root[1]], d = hyp(v[0], v[1]), bow = Math.max(0, Math.min(ln * 0.3, (hyp(a[0] - s.root[0], a[1] - s.root[1]) + hyp(b[0] - s.root[0], b[1] - s.root[1])) / 2 - d)), dir = d > 2 ? [v[0] / d, v[1] / d] : [-(b[1] - a[1]) / ln, (b[0] - a[0]) / ln], h = [m[0] + dir[0] * bow * 2, m[1] + dir[1] * bow * 2];
  const pts = [], n = Math.ceil(ln * 2.2); for (let i = 0; i <= n; i++) { const t = i / n, r = 1 - t; pts.push([a[0] * r * r + 2 * h[0] * r * t + b[0] * t * t, a[1] * r * r + 2 * h[1] * r * t + b[1] * t * t]); }
  const End = s.C && s.E ? s.E : C; if (End !== C) { const e = mid(End), l = hyp(e[0] - b[0], e[1] - b[1]), k = Math.ceil(l * 2); for (let i = 1; i <= k; i++) pts.push([b[0] + (e[0] - b[0]) * i / k, b[1] + (e[1] - b[1]) * i / k]); }
  if (End !== C) { const r = Math.ceil(ln * 0.55), sm = pts.map((p, i) => { const k = Math.min(r, i, pts.length - 1 - i); let X = 0, Y = 0; for (let j = i - k; j <= i + k; j++) { X += pts[j][0]; Y += pts[j][1]; } return [X / (2 * k + 1), Y / (2 * k + 1)]; }); pts.splice(0, pts.length, ...sm); } // (pulled round into the follow-through, no corner)
  const N = pts.length - 1, tan = pts.map((_, i) => { const p = pts[Math.max(0, i - 6)], q = pts[Math.min(N, i + 6)], l = hyp(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; });
  const e = pts[N], [tx, ty] = tan[N], tip = End.map((p) => ({ on: (p[0] - e[0]) * tx + (p[1] - e[1]) * ty, off: -(p[0] - e[0]) * ty + (p[1] - e[1]) * tx })), row = tip.slice().sort((p, q) => p.off - q.off);
  let gap = 0; for (let i = 1; i < End.length; i++) gap += hyp(End[i][0] - End[i - 1][0], End[i][1] - End[i - 1][1]) / (End.length - 1); gap = Math.max((s.w || 1) + 1.5, gap * 0.85);
  const len = N / 2.1, near = Math.min(len * 0.5, gap * 2.5) / len; // over its last stretch each line comes in to its own claw
  return tip.map((p) => { const lane = (row.indexOf(p) - (row.length - 1) / 2) * gap; return pts.map(([X, Y], i) => { const z = Math.max(0, (i / N - 1 + near) / near), k = z * z * (3 - 2 * z), [ux, uy] = tan[i], o = lane * (1 - k) + p.off * k, f = p.on * k; return [X - uy * o + ux * f, Y + ux * o + uy * f, -uy, ux]; }); });
};
// the steady centre of a unit's main body, for things that ride on it (the shield bubble): measured once per sprite set
// on its standing frame, using the median of its solid pixels (wings, weapons and tails barely move a median), so it
// doesn't jump about as wings flap or poses change
G.bodyCenter = (spr, f) => { const f0 = (spr && (spr.walk && spr.walk[0] || spr.idle && spr.idle[0])) || f; if (!f0) return { cx: 0, cy: -10, r: 10 }; if (f0._bc) return f0._bc;
  const w = f0.c.width, hh = f0.c.height; let d = null; try { d = f0.c.getContext('2d').getImageData(0, 0, w, hh).data; } catch (e) { /* unreadable */ }
  if (!d) return (f0._bc = { cx: 0, cy: -f0.ay / 2, r: f0.ay / 2 });
  const xs = [], ys = []; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) { xs.push(x); ys.push(y); }
  if (!xs.length) return (f0._bc = { cx: 0, cy: -f0.ay / 2, r: f0.ay / 2 });
  const med = (a) => { const b = a.slice().sort((p, q) => p - q); return b[b.length >> 1]; }, mx = med(xs), my = med(ys);
  const ds = xs.map((x, i) => Math.hypot(x - mx, ys[i] - my)).sort((p, q) => p - q), r = ds[Math.floor(ds.length * 0.85)] || 8; // the body, not the wingtips
  return (f0._bc = { cx: mx - f0.ax, cy: my - f0.ay, r }); };
// a force-field bubble: clear in the middle, a faint blue tint thickening toward the rim (like looking through a soap bubble's
// edge), a bright rim, a glossy highlight and a slow shimmer band sweeping round it
// Drawn in the game's own pixels: a hard two-tone rim lit from the upper left, bands of blue that thin toward the middle in a dither,
// a stepped highlight, and a gleam that runs round the rim (16 frames for each size, made when first needed).
{ const FIELD = new Map(), N = 16, TAU = Math.PI * 2; G.Mem.addGone(() => FIELD.clear());
  const bubble = (R, k) => { const key = R * 32 + k; let cv = FIELD.get(key); if (cv) return cv;
    const S = R * 2 + 1; cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), im = g.createImageData(S, S), D = im.data, ga = (k / N) * TAU;
    const inside = (x, y) => x * x + y * y <= (R + 0.3) * (R + 0.3);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { if (!inside(i, j)) continue;
      const d = Math.hypot(i, j) / R, an = Math.atan2(j, i), lit = (-i * 0.6 - j * 0.8) / R, rim = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1), chk = (i + j) & 1, spa = !(i & 1) && !(j & 1); let da = Math.abs(an - ga); da = Math.min(da, TAU - da);
      let q; if (rim) q = da < 0.34 ? [255, 255, 255, 240] : lit > 0.25 ? [214, 240, 255, 225] : lit > -0.45 ? [138, 198, 248, 205] : [74, 134, 220, 205];
      else { const rim2 = !inside(i - 2, j) || !inside(i + 2, j) || !inside(i, j - 2) || !inside(i, j + 2);
        if (rim2) q = da < 0.22 ? [222, 244, 255, 190] : lit > 0.25 ? [150, 210, 255, 120] : [84, 150, 232, 120];
        else if (d > 0.8) q = chk ? [110, 178, 246, 92] : [96, 160, 236, 44]; else if (d > 0.64) q = spa ? [120, 186, 250, 78] : [110, 176, 246, 28]; else q = [120, 184, 250, 20]; }
      const h = d > 0.66 && d < 0.66 + Math.max(0.1, 2.2 / R) && an > -2.9 && an < -1.95, dot = R > 7 && Math.abs(i + Math.round(R * 0.2)) < 1 && Math.abs(j + Math.round(R * 0.7)) < 1; // the highlight: a stepped stroke, and a dot past its end
      if (h || dot) q = [255, 255, 255, 205];
      const o = ((j + R) * S + i + R) * 4; D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2]; D[o + 3] = q[3]; }
    g.putImageData(im, 0, 0); FIELD.set(key, cv); return cv; };
  G.forceField = (c, cx, cy, r, time, seed) => { const R = Math.max(5, Math.round(r)), k = (((time * 7 + (seed % 7) * 3) | 0) % N + N) % N, sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(bubble(R, k), Math.round(cx) - R, Math.round(cy) - R); c.imageSmoothingEnabled = sm; }; }
// ---------- throws (battle.js throwAct): the frame for each moment, the hand it leaves from, the weapon in flight ----------
// at = 'wind' asks for the windup frame (the release reads its hand); otherwise: windup → release (arm whipped through,
// hand empty) → back to normal. Rigs that draw pose.throw get set.throw = [windup, release] (js/art.js); the rest use
// their raised attack frame for the windup and the empty-handed (or follow-through) frame for the release.
// (the two pictures are cut to what is painted on them, so they are laid over each other by the feet)
G.hasUnarmed = (S) => { if (S._hu != null) return S._hu; const a = S.walk[0], b = S.unarmed && S.unarmed[0]; let n = 0; if (b && G.Eight && !G.Eight.have(b)) return true; // (not painted yet: most do have them)
  if (a && b && a !== b) { const D = (f) => f.c.getContext('2d').getImageData(0, 0, f.c.width, f.c.height).data, da = D(a), db = D(b), at = (f, d, x, y) => { x += f.ax; y += f.ay; return x >= 0 && y >= 0 && x < f.c.width && y < f.c.height ? d[(y * f.c.width + x) * 4 + 3] : 0; };
    for (const [f, d, g, e] of [[a, da, b, db], [b, db, a, da]]) for (let y = 0; y < f.c.height && n < 12; y++) for (let x = 0; x < f.c.width && n < 12; x++) if (Math.abs(d[(y * f.c.width + x) * 4 + 3] - at(g, e, x - Math.round(f.ax), y - Math.round(f.ay))) > 40) n++; }
  return (S._hu = n >= 8); };
// ---------- what is in its hands ----------
// the weapon it holds at its tier, where that isn't the one its def names (null: nothing it could let go of: a rider's lance is part of him, a bomb is no blade)
const HELD = { beast_minotaur: ['club', 'greataxe', 'greataxe'], goblin_minion: ['club', 'spear', 'sword'], farmer: ['pitchfork', 'pitchfork', 'scythe'], gi_fire_giant: ['greatsword', 'greatsword', 'greatsword'], black_orc: ['cleaver', 'cleaver', 'cleaver'], torch: ['torch', 'torch', 'torch'], goblin_bomber: [], orc_drummer: [], drake_rider: [], elf_eagleknight: [], elf_hawkrider: [], elf_horserider: [], wyvern_rider: [], beast_werewolf_h: ['dagger', 'dagger'], miasmar: [], miasmar2: [], vharzul: [], vharzul2: [], chainqueen: [], chainqueen2: [] };
// from which tier it has a second one in its left hand
const TWO = { goblin: 3, goblin_sneak: 2, goblin_cutpurse: 3, orc: 3, orc_bounty: 3, black_orc: 3, wyvern_rider_orc: 3, u_draugr: 3, u_skel_minotaur: 3, beast_minotaur: 3, dm_quasit: 3 };
const tierOfArt = (u) => Math.max(1, Math.min(3, u.asT || (u.card && u.card.tier) || u.tier || 1));
G.weaponOf = (u) => { const h = HELD[u.def.sprite]; return h ? h[tierOfArt(u) - 1] || null : u.def.weapon || null; };
G.weaponCount = (u) => (TWO[u.def.sprite] <= tierOfArt(u) ? 2 : 1);
G.throwFrame = (u, at) => {
  const A = u.throwA, S = u.spr; if (!A || !S) return null;
  if (!at && A.done && (u.swing > 0 || u.moving)) return null; // a new blow or a step cuts the follow-through short
  const ph = at || (A.t < A.T1 ? 'wind' : A.t < A.T1 + A.T2 * 0.65 ? 'rel' : null); if (!ph) return null;
  if (A.style === 'arm') {
    if (S.throw) return S.throw[ph === 'wind' ? 0 : 1];
    if (ph === 'wind') return S.atk[0];
    return A.kind === 'weapon' && A.opt.unarm && u.unarmed && G.hasUnarmed(S) ? S.unarmed[0] : S.atk[1];
  }
  if (A.style === 'scoop') { if (ph === 'wind') return !at && A.t < A.T1 * 0.4 ? S.walk[0] : S.atk[0]; return S.atk[1]; }
  return ph === 'wind' ? S.walk[0] : S.atk[0]; // 'head': nose down to the rock, then the toss
};
// taking its weapon back out of somebody (u.pullA, battle.js): the pictures of a throw the other way round, the empty hand out ahead, on the hilt; then the arm back, the weapon in it
G.pullFrame = (u) => { const A = u.pullA, S = u.spr; if (!A || !S) return null; if (S.throw) return S.throw[A.done ? 0 : 1]; return A.done ? S.atk[0] : u.unarmed && G.hasUnarmed(S) && G.Art.unarmedAtk && G.Art.unarmedAtk(S) ? G.Art.unarmedAtk(S)[1] : S.atk[1]; };
// it darts in till its hand is on the hilt, and is back where it stood with the weapon (for the eye only: large bodies keep their distance). -> [px across, px up or down] or null
G.lungeOf = (u, B) => { const A = u.pullA, now = B.time; let g = u._lg; if (!g && (!A || A.done)) return null;
  if (g && G.still(u)) return [Math.round(g.x * g.k), Math.round(g.y * g.k)];
  if (A && !A.done) { if (!A.L) { const v = A.v, H = u.spr.h || 20, fr = G.pullFrame(u), th = u._mo && u._mo.th != null ? u._mo.th : u.face < 0 ? Math.PI : 0, hd = fr && (!fr._id || G.Eight.have(fr)) && fr.hand ? G.handPt(fr) : [H * 0.45, -H * 0.45], q = v && G.Wounds.hilt(v, A.w), R = !v && A.q.inB && A.q.inB.u._rag, r = R && G.Ragdoll.whereIs(R, A.q.inB.s), X = r ? r[0] : v ? v.x + (q ? (v._sv.sg < 0 ? -1 : 1) * q[0] : 0) : A.to.x, Y = r ? R.y - r[1] : v ? v.y - v.alt - v.z + (q ? q[1] : -(v.spr.h || 20) * 0.45) : A.to.y;
      const dx = X - u.x - Math.cos(th) * hd[0], dy = Y - u.y - Math.sin(th) * hd[0] * 0.5 - hd[1], m = Math.max(12, Math.min(40, H * 0.95)), n = 6 * Math.max(1, H / 24); A.L = [dx * (A.to.x - u.x) > 0 ? Math.max(-m, Math.min(m, dx)) : 0, Math.max(-H * 0.9, Math.min(n, dy))]; } // (high up in a big one: it jumps for it)
    const e = Math.min(1, A.t / (A.T1 * 0.34)); g = u._lg = { x: A.L[0], y: A.L[1], k: e * e * (3 - 2 * e), t: now }; }
  else { g.k -= Math.max(0, now - g.t) / 0.12; g.t = now; if (!(g.k > 0)) { u._lg = null; return null; } }
  return [Math.round(g.x * g.k), Math.round(g.y * g.k)]; };
// the highest solid pixel of a frame (the front-most one in that row), relative to its feet anchor: a raised hand / weapon
G.topPoint = (f) => { if (f._tp) return f._tp; const w = f.c.width, h = f.c.height, d = f.c.getContext('2d').getImageData(0, 0, w, h).data; let r = [0, -f.ay * 0.8];
  out: for (let y = 0; y < h; y++) { let bx = -1; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) bx = x; if (bx >= 0) { r = [bx - f.ax - 1, y - f.ay + 2]; break out; } }
  return (f._tp = r); };
// the front-most solid pixel at chest height (a hand reaching forward / a raised fist), relative to the feet anchor
G.frontPoint = (f) => { if (f._fp) return f._fp; const w = f.c.width, h = f.c.height, d = f.c.getContext('2d').getImageData(0, 0, w, h).data, top = G.topPoint(f)[1] + f.ay;
  const y0 = Math.max(0, Math.round(top)), y1 = Math.min(h - 1, Math.round(top + (f.ay - top) * 0.55)); let bx = -1, by = y0;
  for (let y = y0; y <= y1; y++) for (let x = w - 1; x > bx; x--) if (d[(y * w + x) * 4 + 3] > 120) { bx = x; by = y; break; }
  return (f._fp = bx < 0 ? G.topPoint(f) : [bx - f.ax - 1, by - f.ay - 1]); };
// where a rock is held up for the throw: over the top if this frame raises the arms above the head, else in the front hand
// a frame's hand, from its anchor (the giants and golems, which mark both hands, keep theirs in canvas space)
G.handPt = (f) => (f.handF ? [f.hand[0] - f.ax, f.hand[1] - f.ay] : f.hand);
G.holdPoint = (u, f, r = 2) => { const S = u.spr, tp = G.topPoint(f), w0 = S && S.walk ? G.topPoint(S.walk[0]) : tp;
  return tp[1] < w0[1] - 2 ? [tp[0] - 1, tp[1] - r * 0.5] : G.frontPoint(f); };
// the unit's own weapon as a picture, just as it carries it: its painter lays down the weapon alone (js/eight.js p.solo), whole, with nothing of
// the hand over it. { c, cx, cy: its middle, axis: the way its tip points, len, tip: how far the tip lies from the middle, edge: +1 / -1 the side
// its edge is on (+: to the right of the way it points, as it lies on the picture), px: [a, b, colour] of each pixel, a: from the tip on, b: toward the edge }
// null: nothing it could throw
G.weaponImg = (u) => { const S = u.spr; if (!S || S._wimg !== undefined) return S && S._wimg; S._wimg = null; if (G.weaponOf(u) === null || !G.hasUnarmed(S)) return null;
  const s0 = S.walk[0]._src, L = s0 && G.Eight && G.Eight.lives(s0.key); if (!L || !L.side) return G.weaponImg0(S);
  for (const [i, p] of [{ k: 5, s: 0.55 }, { idle: 1, ii: 0, in: L.idle }].entries()) { const f = G.Eight.frame(s0.key, s0.tier, 'e', Object.assign({ unarmed: false, one: 1, solo: 1 }, p)); if (!f || f.c.width < 3) continue;
    const w = f.c.width, h = f.c.height, g0 = f.c.getContext('2d'), im = g0.getImageData(0, 0, w, h), D = im.data, P = []; let mx = 0, my = 0; for (let k = 0; k < w * h; k++) if (D[k * 4 + 3] > 200) { P.push([k % w + 0.5, ((k / w) | 0) + 0.5, new Uint32Array(D.buffer)[k]]); } if (P.length < 8) continue;
    for (const q of P) { mx += q[0]; my += q[1]; } mx /= P.length; my /= P.length; let sxx = 0, syy = 0, sxy = 0; for (const [x, y] of P) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
    let ax = 0.5 * Math.atan2(2 * sxy, sxx - syy); if (i ? Math.sin(ax) > 0.05 : Math.cos(ax) < 0) ax += Math.PI; // (struck out ahead its tip lies to the right; held up, it is the upper end)
    // an axe's head pulls the middle off the haft: the line of the haft is that of its lower half
    const fit = () => { const c = Math.cos(ax), s = Math.sin(ax), a = P.map(([x, y]) => (x - mx) * c + (y - my) * s), hi = Math.max(...a), lo = Math.min(...a); let n = 0, sa = 0, sb = 0, saa = 0, sab = 0; P.forEach(([x, y], k) => { if (a[k] > lo + (hi - lo) * 0.5) return; const b = -(x - mx) * s + (y - my) * c; n++; sa += a[k]; sb += b; saa += a[k] * a[k]; sab += a[k] * b; }); const d = n * saa - sa * sa; return n > 6 && d > 1 ? [(n * sab - sa * sb) / d, sb / n, sa / n] : null; };
    const W = G.weaponOf(u) || '', axe = G.EDGED_RE.test(W); if (axe) for (let k = 0; k < 2; k++) { const r = fit(); if (r) ax += Math.max(-0.4, Math.min(0.4, Math.atan(r[0]))); }
    const c = Math.cos(ax), s = Math.sin(ax), A = P.map(([x, y]) => (x - mx) * c + (y - my) * s), B = P.map(([x, y]) => -(x - mx) * s + (y - my) * c), hi = Math.max(...A), lo = Math.min(...A), r = axe ? fit() : null, b0 = r ? r[1] - r[0] * r[2] : 0; let up = 0, dn = 0; B.forEach((b, k) => { if (A[k] > lo + (hi - lo) * 0.45) { up = Math.max(up, b - b0); dn = Math.max(dn, b0 - b); } });
    const edge = up >= dn * 0.95 ? 1 : -1; return (S._wimg = { c: f.c, cx: mx, cy: my, axis: ax, len: hi - lo + 1, tip: hi, edge, px: P.map((q, k) => [hi - A[k], (B[k] - b0) * edge, q[2]]) }); }
  return null; };
// the set a body falls from when its weapon is gone (or one of its two)
G.barePick = (S, k) => { const id = '_bp_' + k; return S[id] || (S[id] = Object.create(S, { walk: { value: k === 'one' ? S.one || S.walk : S.unarmed } })); };
G.EDGED_RE = /axe|cleaver|hatchet|scythe|sickle/; // (those that go in with their edge, the haft standing across; the others with their point)
// (for a sprite its side rig still draws: the pixels its armed frame has and its empty-handed frame lacks, the largest connected piece)
G.weaponImg0 = (S) => {
  if (S.walk[0].c.width !== S.unarmed[0].c.width || S.walk[0].c.height !== S.unarmed[0].c.height) return null;
  const a = S.walk[0], b = S.unarmed[0], w = a.c.width, h = a.c.height, da = a.c.getContext('2d').getImageData(0, 0, w, h).data, db = b.c.getContext('2d').getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const j = i * 4; if (da[j + 3] > 60 && (Math.abs(da[j + 3] - db[j + 3]) > 40 || Math.abs(da[j] - db[j]) + Math.abs(da[j + 1] - db[j + 1]) + Math.abs(da[j + 2] - db[j + 2]) > 60)) m[i] = 1; }
  let best = null; const seen = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (m[i] && !seen[i]) { const q = [i], px = []; seen[i] = 1; while (q.length) { const k = q.pop(); px.push(k); const x = k % w, y = (k / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const n = yy * w + xx; if (m[n] && !seen[n]) { seen[n] = 1; q.push(n); } } }
    if (!best || px.length > best.length) best = px; }
  if (!best || best.length < 5) return null;
  let x0 = w, y0 = h, x1 = 0, y1 = 0, mx = 0, my = 0; for (const k of best) { const x = k % w, y = (k / w) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); mx += x; my += y; }
  mx /= best.length; my /= best.length; let sxx = 0, syy = 0, sxy = 0; for (const k of best) { const x = k % w - mx, y = ((k / w) | 0) - my; sxx += x * x; syy += y * y; sxy += x * y; }
  let ax = 0.5 * Math.atan2(2 * sxy, sxx - syy); if (Math.sin(ax) > 0.05 || (Math.abs(Math.sin(ax)) <= 0.05 && Math.cos(ax) < 0)) ax += Math.PI; // the tip: the upper (else front) end
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const g = cv.getContext('2d'), im = g.createImageData(cw, ch);
  for (const k of best) { const x = k % w, y = (k / w) | 0, o = ((y - y0) * cw + (x - x0)) * 4, j = k * 4; im.data[o] = da[j]; im.data[o + 1] = da[j + 1]; im.data[o + 2] = da[j + 2]; im.data[o + 3] = da[j + 3]; }
  g.putImageData(im, 0, 0);
  return (S._wimg = { c: cv, cx: mx - x0, cy: my - y0, axis: ax, len: Math.max(cw, ch) }); };
G.POLE_RE = /spear|lance|pike|pitchfork|trident|javelin|halberd|glaive|harpoon/;
// a rock held in the hand / jaws while winding up (drawn in the unit's own transformed space, facing right)
G.heldRock = (c, u, f) => { const A = u.throwA; if (u._tipBall && f.face) { const x = f.face.x - f.ax, y = f.face.y - f.ay, im = u._tipBall; c.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); return [x, y]; } /* (curled up in the very tip of a kraken's arm: js/units/sea.js) */ if (!A || A.done || A.style === 'arm') return;
  const lump = (u.heavy || u.big) && G.Hold ? G.Hold.lump(u) : null, r = lump ? lump.height / 2 : Math.max(2, Math.min(3.6, (u.rad || 6) * 0.3)); let x, y;
  if (A.t < A.T1 * 0.4 && (A.style === 'scoop' || lump)) { x = (u.rad || 6) * 0.7 + (A.style === 'head' && f.face ? Math.max(0, f.face.x - f.ax - (u.rad || 6) * 0.4) : 0); y = -r; if (A.t < A.T1 * 0.15) return; } // on the ground in front, then up it comes
  else if (f.grip && f.grip.R) [x, y] = f.grip.R; // (where it says its hand, jaws or trunk have it: js/props.js)
  else if (f.hand) [x, y] = G.handPt(f); else if (A.style === 'head' && f.face) { x = f.face.x - f.ax + f.face.r * 0.8; y = f.face.y - f.ay + f.face.r * 0.4; } else [x, y] = G.holdPoint(u, f, r);
  if (lump) c.drawImage(lump, Math.round(x - lump.width / 2), Math.round(y - r)); else G.drawPebble(c, x, y, r, A.t * 3); return [x, y]; };
// a stone in pieces: its picture cut along a few cracks -> [canvas, with dx: how far from the middle it was], .cols: colours of its grit. Without a picture: of a lump size across. The last few are kept
G.rockShards = (() => { const kept = new Map(), lump = (r) => { const w = Math.ceil(r * 2) + 2, [c, g] = G.Art.canvas(w, w), m = w / 2, im = g.createImageData(w, w), D = new Uint32Array(im.data.buffer); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const X = x + 0.5 - m, Y = y + 0.5 - m, a = Math.atan2(Y, X), d = Math.hypot(X, Y) / (r * (0.86 + 0.12 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7))); if (d > 1) continue; const s = d > 0.84 ? 0 : -X * 0.5 - Y > r * 0.42 ? 3 : -X * 0.5 - Y > -r * 0.25 ? 2 : 1; D[y * w + x] = [0xff30363e, 0xff4a545e, 0xff646e78, 0xff808a94][s]; } g.putImageData(im, 0, 0); return c; };
  return (img, size) => { const key = img || Math.round(size), v = kept.get(key); if (v) return v; if (kept.size > 12) kept.delete(kept.keys().next().value); let c = img || lump(Math.max(2, Math.round(size))); const w = c.width, h = c.height; let px; try { px = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer); } catch (e) { return G.rockShards(null, size); }
    const on = []; for (let i = 0; i < px.length; i++) if ((px[i] >>> 24) > 120) on.push(i); const out = [], n = Math.max(2, Math.min(7, Math.round(Math.sqrt(on.length) * 0.42))), R = G.Art.rng(on.length * 7 + w), seeds = []; if (!on.length) { out.cols = ['#8a8078']; return out; }
    for (let k = 0; k < n; k++) { let best = on[0], bd = -1; for (let q = 0; q < 6; q++) { const i = on[(R() * on.length) | 0], x = i % w, y = (i / w) | 0; let d = 1e9; for (const s of seeds) d = Math.min(d, (s[0] - x) ** 2 + (s[1] - y) ** 2); if (d > bd) { bd = d; best = i; } } seeds.push([best % w, (best / w) | 0]); }
    const L = seeds.map(() => []); for (const i of on) { const x = i % w, y = (i / w) | 0; let b = 0, bd = 1e9; seeds.forEach((s, k) => { const d = (s[0] - x) ** 2 + (s[1] - y) ** 2; if (d < bd) { bd = d; b = k; } }); L[b].push(i); }
    for (const P of L) { if (P.length < 2) continue; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (const i of P) { const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const W = x1 - x0 + 1, H = y1 - y0 + 1, [q, g] = G.Art.canvas(W, H), im = g.createImageData(W, H), D = new Uint32Array(im.data.buffer), S = new Set(P); for (const i of P) { const x = i % w - x0, y = ((i / w) | 0) - y0, v = px[i], rim = P.length > 9 && (!S.has(i + w) || !S.has(i + 1)); D[y * W + x] = rim ? (0xff000000 | (((v >> 16) & 255) * 0.55) << 16 | (((v >> 8) & 255) * 0.55) << 8 | ((v & 255) * 0.55)) >>> 0 : (v | 0xff000000) >>> 0; } g.putImageData(im, 0, 0); q.dx = x0 + W / 2 - w / 2; out.push(q); } // (its broken side in shade)
    out.cols = [0.2, 0.4, 0.6, 0.8].map((k) => { const v = px[on[(on.length * k) | 0]]; return `rgb(${v & 255},${(v >> 8) & 255},${(v >> 16) & 255})`; }); kept.set(key, out); return out; }; })();
// one of them: turned by quarters, so its pixels stay square; at the end it crumbles away, dot by dot
G.drawShard = (c, p) => { const im = p.im, w = im.width, h = im.height, q = (((p.q + Math.round(p.life * (p.sp || 0))) % 4) + 4) % 4, x = Math.round(p.x), y = Math.round(p.y - p.z) - (h >> 1), k = p.life < 0.4 ? p.life / 0.4 : 1; if (k < 1) c.globalAlpha = Math.max(0, Math.round(k * 5) / 5); if (p.z > 1.5 && k === 1) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x - (w >> 1), Math.round(p.y), w, 1); } if (!q) c.drawImage(im, x - (w >> 1), y); else { c.save(); c.translate(x, y + (h >> 1)); c.rotate(q * Math.PI / 2); c.drawImage(im, -(w >> 1), -(h >> 1)); c.restore(); } c.globalAlpha = 1; };
G.drawPebble = (c, x, y, r, a) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(a || 0);
  c.fillStyle = '#2e2a28'; c.beginPath(); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, k = r * (0.85 + ((i * 7) % 3) * 0.1) + 0.8; c.lineTo(Math.cos(t) * k, Math.sin(t) * k * 0.85); } c.fill();
  c.fillStyle = '#7a7470'; c.beginPath(); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, k = r * (0.85 + ((i * 7) % 3) * 0.1); c.lineTo(Math.cos(t) * k, Math.sin(t) * k * 0.85); } c.fill();
  c.fillStyle = '#aaa49c'; c.fillRect(-r * 0.6, -r * 0.6, Math.max(1, r * 0.7), Math.max(1, r * 0.5)); c.fillStyle = '#4e4844'; c.fillRect(r * 0.1, r * 0.15, Math.max(1, r * 0.5), Math.max(1, r * 0.4)); c.restore(); };
// a thrown weapon in flight: the unit's own weapon art tumbling end over end (spears fly point-first), else a drawn one by kind
G.drawThrownWeapon = (ctx, p, x, y) => {
  const s = Math.min(1, p.t / p.T), vx = p.tx - p.sx, vy = (p.ty - p.sy) - ((p.tz - p.sz) + p.arc * 4 * (1 - 2 * s)), dir = p.dir || Math.sign(vx) || 1, pole = G.POLE_RE.test(p.weapon || '');
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (dir < 0) ctx.scale(-1, 1);
  const va = Math.atan2(vy, vx * dir), im = p.img;
  const tt = (p.t || 0) + (p.tOff || 0); // (a miss flying on keeps tumbling where it left off)
  if (im) { ctx.rotate(pole ? va - im.axis : tt * 15 - im.axis); ctx.drawImage(im.c, -Math.round(im.cx), -Math.round(im.cy)); }
  else { const k = p.weapon || p.wshape || (p.src && p.src.def && p.src.def.weapon) || '', L = (p.src && p.src.spr ? Math.max(6, Math.min(16, p.src.spr.h * 0.45)) : 8) * (p.wshape ? 0.6 : 1);
    ctx.rotate(pole ? va : tt * 15);
    if (pole) { ctx.fillStyle = '#8a6a44'; ctx.fillRect(-L, -0.5, L * 1.6, 1.2); ctx.fillStyle = '#d8dce4'; ctx.fillRect(L * 0.6, -1, 3, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(L * 0.6 + 2, -0.5, 1, 1); }
    else if (/axe|cleaver|hatchet/.test(k)) { ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-L * 0.5, -0.6, L, 1.4); ctx.fillStyle = '#c8ccd4'; ctx.fillRect(L * 0.3, -3, 3, 5); ctx.fillStyle = '#eef0f4'; ctx.fillRect(L * 0.3 + 2, -3, 1, 5); }
    else if (/club|mallet|hammer|mace|staff|torch/.test(k)) { ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-L * 0.5, -0.8, L, 1.8); ctx.fillStyle = '#4a3220'; ctx.fillRect(L * 0.3, -2, 3, 4); }
    else { const bl = /shank|dagger|knife/.test(k) ? L * 0.55 : L; ctx.fillStyle = '#c8ccd4'; ctx.fillRect(-bl * 0.2, -0.6, bl * 0.75, 1.5); ctx.fillStyle = '#eef0f4'; ctx.fillRect(-bl * 0.2, -0.6, bl * 0.75, 0.6); ctx.fillStyle = '#a07a30'; ctx.fillRect(-bl * 0.25, -1.6, 1, 3.4); ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-bl * 0.5, -0.6, bl * 0.25, 1.5); } }
  ctx.restore(); };
// ---------- weapons stuck in bodies ----------
// (js/wounds.js fixes them to the very part they hit; what follows is for the few whose pictures don't keep what they are made of, and the look of those in a corpse)
// A blade, spear, axe or arrow sunk into a body lives on it in 3D. battle.js stickWeapon keeps, on the unit (u.stuckW):
//   b: where round the body it went in, from the way the unit looked at that moment (0 its front, PI its back, + its right side)
//   v: how far down the trunk (0 top, 1 bottom) · e: how far its free end is raised (it came down at a slant) · j: -1..1, along a long flank
// Whatever way the body is drawn, the wound is found again on that picture's own trunk, and the shaft points out of it in
// perspective: short when it points at you or away, and drawn BEFORE the body when the wound is on the side turned from you.
// where the trunk is in a side-view frame, px from its feet anchor: for each row from y0 on, how far it reaches back and ahead
// (l, r; f: with a beast's neck and head, where they stand in front of it) and how deep it is toward you (d, half its thickness). Read off the layers the art marks (L: G.Art.record), else the
// silhouette about its middle. Measured once per frame and kept on it
G.trunkOf = (f, L) => { if (f._trk) return f._trk; const w = f.c.width, h = f.c.height, n = w * h, m = new Uint8Array(n); let k = 0;
  try { L = L || (G.Art.record ? G.Art.record(f) : null); } catch (e) { L = null; }
  if (L) for (const q of L) if (q.px && /^(torso|body|robe)$/.test(q.name)) for (let i = 0; i < n; i++) if ((q.px[i] >>> 24) > 110 && !m[i]) { m[i] = 1; k++; }
  const H = k >= 12 && L.filter((q) => q.name === 'head').length === 1 ? L.filter((q) => q.px && /^(neck|head|trunk)$/.test(q.name)) : []; // (several heads: they weave about, so what comes at it from the front goes into the chest)
  if (k < 12) { const D = G.bboxOf(f.c).D, q = G.bodyCenter(null, f), a = q.cy + f.ay - q.r * 0.6, b = q.cy + f.ay + q.r * 0.6; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) m[i] = y >= a && y <= b && D[i * 4 + 3] > 100 ? 1 : 0; }
  const R = []; let y0 = -1, y1 = -1; for (let y = 0; y < h; y++) { let bl = 0, br = -1, s = -1; for (let x = 0; x <= w; x++) { const on = x < w && m[y * w + x]; if (on && s < 0) s = x; else if (!on && s >= 0) { if (x - s > br - bl + 1) { bl = s; br = x - 1; } s = -1; } } if (br >= 0) { if (y0 < 0) y0 = y; y1 = y; } R.push([bl, br]); } // (its longest solid run in each row)
  if (y0 < 0) return (f._trk = { y0: -f.ay * 0.7, l: [-4, -4], r: [4, 4], f: [4, 4], d: [4, 4] });
  const T = { y0: y0 - f.ay, l: [], r: [], f: [], d: [] }; let p = R[y0]; for (let y = y0; y <= y1; y++) { if (R[y][1] >= 0) p = R[y]; const x = (p[0] + p[1]) >> 1; let a = y, b = y; while (a > 0 && m[(a - 1) * w + x]) a--; while (b < h - 1 && m[(b + 1) * w + x]) b++; T.l.push(p[0] - f.ax); T.r.push(p[1] + 1 - f.ax);
    let e = p[1]; for (let q = e + 1, gap = 0; H.length && q < w && gap < 3; q++) if (m[y * w + q] || H.some((o) => (o.px[y * w + q] >>> 24) > 110)) { e = q; gap = 0; } else gap++; T.f.push(e + 1 - f.ax);
    T.d.push(Math.max(1.5, Math.min((p[1] - p[0] + 1) / 2, (b - a + 1) / 2))); }
  return (f._trk = T); };
// the trunk of the frame a unit shows (a frame whose layers aren't at hand borrows its set's first one)
G.trunkFor = (S, f) => { if (f._trk || f._lay) return G.trunkOf(f); const b = f._src && f._src.pose && f._src.pose.wing && S.fly ? S.fly[0] : S.walk && S.walk[0]; return G.trunkOf(b || f); };
// which way the body is drawn right now: [angle off the side view (+ toward you), +1 or -1 (the picture mirrored)]. E: the view js/eight.js chose, null if it drew none, left out if not known yet
const HS = [0, 1];
G.headSeen = (u, B, E) => { const H = G.Motion && G.Motion.headOf ? G.Motion.headOf(u, B) : null; HS[0] = 0; HS[1] = H ? H[0] : u.face; if (E) { HS[0] = E.V.a; HS[1] = E.sx; return HS; }
  if (!H || H[2] == null) return HS; 
  if (E !== null && G.Eight.on(u)) { const w = G.Eight.WAYS[G.Eight.wayOf(u, H[2])]; HS[0] = G.Eight.views[w[0]].a; HS[1] = w[1]; }
  else { HS[1] = Math.cos(H[2]) < 0 ? -1 : 1; HS[0] = Math.atan2(Math.sin(H[2]), Math.abs(Math.cos(H[2]))); } return HS; };
// a stuck weapon's wound on trunk K seen from angle a (sg: the picture is mirrored), in the picture's own space (feet at 0, 0, facing right):
// { x, y: the wound, ux, uy: its shaft as it shows (1 long when square to you), bx, by: up across it (the way an axe's edge runs), f: + the wound faces you, - it is round the far side, cx, cy: the trunk's middle there, hd: it is in the head or neck in front of it }
const SP = { x: 0, y: 0, ux: 0, uy: 0, bx: 0, by: -1, f: 0, cx: 0, cy: 0, hd: false };
G.stuckAt = (w, K, a, sg, eight) => { const n = K.l.length, i = Math.max(0, Math.min(n - 1, Math.round(w.v * (n - 1)))), i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1), l = (K.l[i0] + K.l[i] + K.l[i1]) / 3, r = (K.r[i0] + K.r[i] + K.r[i1]) / 3, fr = (K.f[i0] + K.f[i] + K.f[i1]) / 3;
  const b = sg * w.b, cb = Math.cos(b), sb = Math.sin(b), cs = Math.cos(a), sn = Math.sin(a), A = Math.max(1, (r - l) / 2), D = K.d[i], mx = (l + r) / 2, X = mx + (A - 1 + (cb > 0 ? (fr - r) * cb * cb : 0)) * cb + w.j * A * 0.55 * Math.abs(sb), Z = (D - 0.8) * sb;
  const t = eight ? G.Eight.TILT : 0.5, tz = eight ? t * cs : t * (cs - 1 + Math.abs(sn)), Y = K.y0 + i + 0.5, ce = Math.cos(w.e), ph = a + b; // (the slant the views are painted with)
  SP.x = X * cs - Z * sn; SP.y = Y + t * X * sn + tz * Z; SP.hd = X > r + 1; SP.cx = mx * cs; SP.cy = Y + t * mx * sn; SP.ux = ce * Math.cos(ph); SP.uy = 0.55 * ce * Math.sin(ph) - Math.sin(w.e) * (Math.sin(ph) > 0 ? 1 - 0.6 * Math.sin(ph) : 1);
  SP.bx = -Math.sin(w.e) * Math.cos(ph); SP.by = -ce;
  SP.f = (D * cb * sn + A * sb * cs) / Math.hypot(D * cb, A * sb); return SP; };
// the solid pixels of a picture (kept with it): a wound that would come out beside the drawn body is brought in onto it
const SOLID = new G.OnMap(), solidOf = (c) => { let s = SOLID.get(c); if (!s) { const n = c.width * c.height, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; s = new Uint8Array(n); for (let i = 0; i < n; i++) s[i] = d[i * 4 + 3] > 100 ? 1 : 0; SOLID.set(c, s); } return s; };
G.solidAt = (c, x, y) => { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < c.width && y < c.height && solidOf(c)[y * c.width + x]; };
G.stuckOnto = (p, c, ax, ay) => { const s = solidOf(c), w = c.width, h = c.height, on = (x, y) => { x = Math.floor(x + ax); y = Math.floor(y + ay); return x >= 0 && y >= 0 && x < w && y < h && s[y * w + x]; };
  if (on(p.x, p.y)) return p; const dx = p.cx - p.x, dy = p.cy - p.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy))); for (let i = 1; i <= n; i++) if (on(p.x + dx * i / n, p.y + dy * i / n)) { const k = Math.min(1, (i + 1) / n); p.x += dx * k; p.y += dy * k; return p; }
  for (let i = 1; i < 14; i++) for (const q of [i, -i]) if (on(p.cx, p.cy + q)) { p.x = p.cx; p.y = p.cy + q + Math.sign(q); return p; } return p; };
// what sticks out of the wound at p, blood and all. L: how long it is; q: how much of it is left (a corpse lying on it snaps it short)
G.stuckLen = (w, h) => (w.img && w.img.px ? w.img.len : Math.max(11, Math.min(20, w.img && w.img.len ? w.img.len * 1.05 : (h || 20) * 0.45)));
// how the very weapon sticks: each of its pixels as [out, along, colour] from the wound: out of the body, and along its haft (0 for a blade or spear, which goes in point
// first and stands straight out). What is in the wound is left out. side: how far a pixel lies across a blade
G.stuckPx = (w) => { const im = w.img, k = w.weapon || ''; if (!im || !im.px) return null; const e = G.EDGED_RE.test(k), id = e ? '_sE' : '_sP'; if (im[id]) return im[id]; const L = [];
  if (!e) { const cut = Math.min(im.len * 0.3, G.POLE_RE.test(k) ? 7 : 9); for (const [a, b, c] of im.px) if (a >= cut) L.push([a - cut, b, c]); return (im[id] = { e: 0, L, out: im.len - cut }); }
  let bm = 0, n = 0, s = 0; for (const [, b] of im.px) bm = Math.max(bm, b); for (const [a, b] of im.px) if (b > bm * 0.55) { s += a; n++; } const a0 = n ? s / n : 0, cut = Math.min(bm * 0.45, 5); for (const [a, b, c] of im.px) if (bm - b >= cut) L.push([bm - b - cut, a - a0, c]); return (im[id] = { e: 1, L, out: bm }); };
// a shaft as [from, to, half-width, colour] along it (0 the wound, 1 its length out), and what stands across it, up and down (an axe's
// head, a sword's guard), as [at, half-length, half-width, colour]; end: its butt, seen when it points at you, [half-width, colour]
const STUCK = {
  pole: { shaft: [[0, 1.35, 0.7, '#8a6a44'], [1.25, 1.35, 0.9, '#5a4028']], cross: [], end: [1.4, '#c09a68'] }, // a long shaft, the head buried
  arrow: { shaft: [[0, 0.68, 0.55, '#b8965e'], [0.44, 0.72, 1.2, '#ece6d8']], cross: [], end: [1.2, '#f6f0e2'], ol: 0.6 }, // the shaft and its feathers
  axe: { shaft: [[0, 0.95, 0.75, '#6b4a2e']], cross: [[0.06, 2.6, 1, '#c8ccd4'], [0.03, 2.6, 0.5, '#eef0f4']], end: [1.3, '#9a7048'] }, // the haft, and the head with its edge bitten in
  sword: { shaft: [[0, 0.44, 0.8, '#c8ccd4'], [0.44, 0.72, 0.85, '#6b4a2e'], [0.7, 0.78, 1.15, '#c8a040']], cross: [[0.43, 2.3, 0.6, '#c8a040']], end: [1.3, '#e8c060'] } }; // blade, guard, grip, pommel
G.putStuck = (c, w, p, L, blood, q = 1) => { const k = w.weapon || w.wshape || '', D = STUCK[G.POLE_RE.test(k) ? 'pole' : /arrow|bolt/.test(k) ? 'arrow' : /axe|cleaver|hatchet/.test(k) ? 'axe' : 'sword'], s = Math.hypot(p.ux, p.uy), Z = L * Math.max(0.3, Math.min(1, s)), cut = 1.35 * Z * q, o = D.ol || 0.7;
  const an = Math.atan2(p.uy, p.ux), bn = Math.atan2(p.by, p.bx), X = Math.round(p.x), Y = Math.round(p.y), W0 = G.stuckPx(w), end = s < 0.62 && p.f > 0 && q === 1;
  if (blood && p.f > -0.1) { c.fillStyle = blood; c.fillRect(X - 1, Y - 1, 3, 3); c.fillRect(X, Y + 2, 1, 2); } // the wound, and a trickle from it
  if (W0) { // its own picture, turned as it stands there: [out, along] laid along the way out of the wound and, for an axe, down its haft (away from where the body's up is), leaning out a little
    const ux = Math.cos(an) * Math.max(0.35, Math.min(1, s)), uy = Math.sin(an) * Math.max(0.35, Math.min(1, s)); let vx = -Math.sin(an), vy = Math.cos(an); if (W0.e && vx * -p.bx + vy * -p.by < 0) { vx = -vx; vy = -vy; } if (W0.e) { vx = vx * 0.9 + ux * 0.42; vy = vy * 0.9 + uy * 0.42; } const mo = q < 1 && !W0.e ? W0.out * q : 1e9;
    for (const [o0, a, col] of W0.L) { if (o0 > mo) continue; c.fillStyle = 'rgb(' + (col & 255) + ',' + (col >>> 8 & 255) + ',' + (col >>> 16 & 255) + ')'; for (const [i, j] of [[-0.25, -0.25], [0.25, 0.25]]) c.fillRect(Math.floor(X + ux * (o0 + i) + vx * (a + j)), Math.floor(Y + uy * (o0 + i) + vy * (a + j)), 1, 1); } return; }
  // each piece twice: a dark outline so it reads against any body, then its colour
  const along = (d) => { for (const [a, b, hw, col] of D.shaft) { const x0 = a ? a * Z : -0.5, x1 = Math.min(cut, Math.max(b * Z, x0 + 1)); if (x1 <= x0) continue; c.fillStyle = d ? '#1a1410' : col; c.fillRect(x0 - d, -hw - d, x1 - x0 + d * 2, hw * 2 + d * 2); } };
  const across = (d) => { for (const [a, hl, hw, col] of D.cross) { if (a * Z > cut) continue; const m = a * Z; c.save(); c.translate(p.ux / s * m || 0, p.uy / s * m || 0); c.rotate(bn); c.fillStyle = d ? '#1a1410' : col; c.fillRect(-hl - d, -hw - d, hl * 2 + d * 2, hw * 2 + d * 2); c.restore(); } };
  c.save(); c.translate(X, Y); c.save(); c.rotate(an); along(o); c.restore(); across(o); c.save(); c.rotate(an); along(0);
  if (!D.ol) { const [, b, hw] = D.shaft[0], e = Math.min(cut, b * Z); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(e * 0.45, Math.cos(an) < 0 ? hw - 0.6 : -hw, Math.max(1, e * 0.5), 0.6); } // a glint along the top
  c.restore(); across(0);
  if (end) { const m = D.shaft[D.shaft.length - 1][1] * Z, r = D.end[0], x = p.ux / s * m, y = p.uy / s * m; c.fillStyle = '#1a1410'; c.fillRect(x - r - 0.6, y - r - 0.6, r * 2 + 1.2, r * 2 + 1.2); c.fillStyle = D.end[1]; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.restore(); };
G.stuckBlood = (def) => { const mat = G.matOf ? G.matOf(def) : 'flesh'; return G.WET && (G.WET.has(mat) || mat === 'wood') ? G.bloodOf(def)[1] : null; }; // (blood, ichor, sap round the wound; none for stone, metal or bone)
// what a wound cut into it by a weapon looks like (js/wounds.js scars): [what it is made of, its blood]
G.scarLook = (u) => { const st = u.status && u.status.stone > 0, mat = st ? 'stone' : u.soulOf || G.bodyOf(u.def, u.spr) === 'spirit' ? 'spirit' : G.matOf(u.def); return u.grey && !st ? CLAYCUT : st ? STONECUT : [mat, G.WET.has(mat) || mat === 'wood' ? G.bloodOf(u.def) : G.BLOODC[mat] || G.BLOODC.flesh]; };
const CLAYCUT = ['clay', ['#3a3438', '#6a6066', '#968e88']], STONECUT = ['stone', G.BLOODC.stone];
// the same for the few whose pictures don't keep what they are made of. L: the marks, V: as for drawStuck
G.drawScars = (c, u, V, L) => { const look = G.scarLook(u); if (look[0] === 'spirit') return; for (const s of L) { const p = G.stuckAt(s, V.K, V.a, V.sg, V.eight); if (V.roll < 0) p.f = -p.f; if (p.f < 0.05) continue; if (V.c) G.stuckOnto(p, V.c, V.ax, V.ay); const X = Math.round(p.x), Y = Math.round(p.y), f = Math.max(0.4, Math.min(1, p.f)), a = (s.j || 0) * 0.6, L2 = []; G.Wounds.carve(s.k, look[0], look[1], [Math.sin(a) * f, Math.cos(a)], [Math.cos(a) * f, -Math.sin(a)], [0, 1], Math.max(0.65, Math.min(1.7, (s.n || 16) / 17)), ((s.j || 0) + 1) / 2, () => 0xff808080, (x, y, col, o) => L2.push([o, X + Math.floor(x), Y + Math.floor(y), col]));
    L2.sort((q, r) => q[0] - r[0]); for (const [, x, y, col] of L2) { if (V.c && !G.solidAt(V.c, x + V.ax, y + V.ay)) continue; c.fillStyle = 'rgb(' + (col & 255) + ',' + (col >>> 8 & 255) + ',' + (col >>> 16 & 255) + ')'; c.fillRect(x, y, 1, 1); } } };
// the ones on the far side of the body (front 0: before it is drawn) or the ones on the side toward you (1: after). V: { a, sg: the way it is drawn (headSeen), eight: a view js/eight.js painted, K: its trunk, c, ax, ay: the picture, roll: < 0 upside down }
G.drawStuck = (c, u, V, front) => { const bl = front ? G.stuckBlood(u.def) : null;
  for (const w of V.list || u.stuckW) { const p = G.stuckAt(w, V.K, V.a, V.sg, V.eight); if (V.roll < 0) p.f = -p.f; if ((p.f > -0.12 ? 1 : 0) !== front) continue; if (V.c) G.stuckOnto(p, V.c, V.ax, V.ay); if (w.out) { p.x += p.ux * w.out; p.y += p.uy * w.out; } G.putStuck(c, w, p, G.stuckLen(w, u.spr && u.spr.h), bl); } };
// STILL (user, 28 Dec: "Flying units that are petrified/frozen solid become grounded and any petrified/frozen solid unit have no movement animations"): frozen solid, or of stone, which always goes with it (js/units/basilisk.js).
// It keeps the very look it had when it was drawn last, whatever it was doing: drawUnit (below) puts that down in u._pic (one for each unit, written over with every drawing), and as long as it is still everybody who asks gets just that: f its frame
// (G.unitFrame), E its picture and the side it is seen from (js/eight.js of), M its pose (js/motion.js pose); ax, ay, bx, by, lean, fl, hit: what else shoved or tilted it; t: its own clock, which stands and goes on from there; spr: the pictures it is from (in another
// body it is looked at anew, once). z, low: how high it was caught, and how far its picture is lowered till it lies on the ground. How it falls: js/battle.js downStill. (_cw: a hydra's coils come loose first)
G.still = (u) => !!(u.status && u.status.frozen > 0) && !u._cw;
// how u was seen last, all in one picture, in whole pixels: wounds, colours, the weapons in it (arms) -> { c, ax, ay: its feet in it, x, y: where on the field they were, sx: -1 mirrored, k: how large, dx, dy: how far its pose moved it }, or null: it was never drawn, or is none to stand like that
G.asSeen = (u, B, arms) => { const P = u._pic, E = P && P.E, f0 = P && (E ? E.f : P.f); if (!f0 || u._vx == null || f0.stk) return null; const sx = (E ? E.sx : G.Motion ? G.Motion.faceOf(u) : u.face) < 0 ? -1 : 1, f = (sx < 0 && f0.mir) || f0, E1 = E && E.f !== P.f ? E : null, M = P.M, mat = G.matOf(u.def), img = P.lv ? G.woundOf(f.c, mat, P.lv, G.bloodOf(u.def), true) : f.c, ax = Math.round(f.ax), ay = Math.round(f.ay);
  if (M.rollS != null) return null; const hit = P.hit || 0, rot = M.rot * (E1 ? E1.V.c : 1) + P.lean, kx = M.sx * (1 - 0.05 * hit), ky = M.sy * (1 + 0.04 * hit); if (!(Math.abs(rot) < 0.7 && kx > 0.7 && kx < 1.4 && ky > 0.7 && ky < 1.4)) return null;
  const pose = (im, ink) => G.pixPose(im, ax, ay, rot, kx, ky, M.br || 0, ink), v = pose(img), L = arms && u.stuckW && u.stuckW.length ? u.stuckW : null, m = L ? 44 : 3, w = (v.w || v.c.width) + m * 2, h = (v.h || v.c.height) + m * 2, X = v.ax + m, Y = v.ay + m, [c, g] = G.Art.canvas(w, h), put = (q) => G.putPose(g, q, -q.ax, -q.ay); g.translate(X, Y); const T0 = g.getTransform(), st = u.status || {};
  const all = L && G.Wounds && G.Wounds.geo(f.c), loose = L && (all ? L.filter((q) => !q.at) : L), hd = loose && loose.length ? G.headSeen(u, B, E) : null, sk = hd && { list: loose, a: hd[0], sg: hd[1], eight: !!E1, K: G.trunkFor(u.spr, P.f), c: f.c, ax: f.ax, ay: f.ay, roll: 1 }; const turned = (fn) => { g.save(); g.rotate(rot); g.scale(kx, ky); fn(); g.restore(); };
  if (sk) turned(() => G.drawStuck(g, u, sk, 0)); put(v); if (u.scars && G.Wounds) turned(() => G.Wounds.scars(g, u, f.c, G.scarLook(u), { T0, cs: Math.cos(rot), sn: Math.sin(rot), kx, ky, jx: 0 }));
  for (const [on, col, a] of [[u.zombie, '#5a8a2a', 0.45], [st.frozen > 0, '#9ae4ff', 0.6], [st.frost && !(st.frozen > 0), '#bfefff', 0.25], [st.poison, '#6aff4a', 0.2 + 0.05 * (st.poison ? st.poison.n : 0)], [st.acid, '#d8ff3a', 0.25], [u.charm, u.charm && u.charm.own ? '#c88aff' : '#ff7aff', 0.22]]) if (on) { g.globalAlpha = a; put(pose(f.c, col)); g.globalAlpha = 1; }
  if (all) turned(() => G.Wounds.draw(g, u, f.c, G.stuckBlood(u.def))); if (sk) turned(() => G.drawStuck(g, u, sk, 1));
  return { c, ax: X, ay: Y, x: u._vx + (P.fl || 0), y: u._vy, sx, k: u.elderK || 1, dx: E1 ? Math.round(M.dx * E1.V.c) : M.dx, dy: E1 ? Math.round(M.dy + M.dx * E1.V.s * 0.5) : M.dy }; };
G.stillPic = (u) => { const P = u._pic; return P && P.spr === u.spr && G.still(u) ? P : null; };
G.clockOf = (u, time) => (u._pic && G.still(u) ? u._pic.t : u._frT ? time - u._frT : time);
// how far down it goes for the picture it was caught in to lie on the ground: its belly comes to rest there, and wings that hang lower lie spread out on it, toward you (whoever does not fly stands on its feet as ever)
const lowOf = (u, P) => { const M = P.M, k = u.elderK || 1, o = P.ay + P.by + M.dy * k; if (!P.air) return -o; const F = P.E ? P.E.f : P.f, b = G.bboxOf(F.c), W = F.c.width, s = Math.sin(M.rot + P.lean) * M.sx, c = Math.cos(M.rot + P.lean) * M.sy; const near = Math.max(4, (u.rad || 8) * 0.5); let m = -1e9, a = -1e9;
  for (let x = b.x0; x <= b.x1; x++) for (let y = b.y1; y >= b.y0; y--) if (b.D[(y * W + x) * 4 + 3] > 40) { const q = (x - F.ax) * s + (y + 1 - F.ay) * c; if (q > a) a = q; if (q > m && Math.abs(x - F.ax) <= near) m = q; break; } return Math.round((u.rad || 8) * 0.3 - o - (P.air === 1 && F.tr && F.tr.length ? Math.max(F.tr[1] + (F.legL || 0) * 0.7, a - (u.spr.h || 20) * 0.75) : Math.max(m, a - (u.spr.h || 20) * 0.3)) * k); }; // (tr, legL: where its painter says the trunk is, and how long its legs; by its lowest point a dragon caught on the downstroke stood on the tip of its wing)
G.unitFrame = (u, time) => { const P0 = G.stillPic(u); if (P0) return P0.f;
  time = G.clockOf(u, time);
  if (u.throwA && !(u.alt > 6)) { const tf = G.throwFrame(u); if (tf) return tf; } // winding up / letting fly (battle.js throwAct)
  if (u.pullA && u.alive) return G.pullFrame(u);
  if (u.gulp && G.WurmFx && G.WurmFx.gulpFrame) { const gf = G.WurmFx.gulpFrame(u); if (gf) return gf; } // the wurm swallowing its catch (js/units/beasts.js)
  if (u.def.holeFight && u.swing > 0 && !(u.alt > 6)) return u.spr.atk[u.swing > 0.17 ? 0 : 1]; // the wurm: jaws flung open, then SNAP shut just as the bite lands
  const S = u.spr, fl = u.alt > 6 || u.z > 6 || (u.aloft && !!S.fly), V = u.atkVar; // (u.aloft: off the ground, or its wings already flung up for the jump: battle.js)
  if (S.live && !u.club && !u.lift) { const lf = S.live(u, time, S); if (lf) return lf; } // (the hydra: js/units/dragons.js)
  if (S.fly && (fl || (u.channel && !u.channel.foot))) { const wp = G.wingW(u, time) >= 0 ? 0 : 1;
    if (u.bankV && Math.abs((time || 0) - u.bankV.at) < 0.1) return S.fly[wp]; // wheeling round between breath runs: jaws shut, wings beating
    if (u.swing > 0 && S.flyShoot && (u.swingKind ? u.swingKind === 'shot' : u.def.ranged)) return S.flyShoot[wp]; // casting on the wing
    if (S.fly[2] && u.swing > 0) return (V && S.flyAtkV && S.flyAtkV[V]) || (wp && S.fly[3] ? S.fly[3] : S.fly[2]); // strikes and breath keep the wings beating
    return S.fly[wp]; }
  const bare = u.unarmed || u.altPose || !!u.club || (u.lift && u.lift.held && u.def.weapon && u.def.weapon !== 'fists'); // (a trunk-swinger's own weapon, even a fist-fighter's ornamental one, is put by) // its weapon is gone (thrown), or laid by while it lifts a rock / tree or swings a trunk
  // striking or shooting on the move (an archer giving ground): the same blow over walking legs (js/gait.js)
  u._sm = 0; if (u.swing > 0 && u.moving && G.Gait && !u.club && Math.abs(u.mvx || 0) + Math.abs(u.mvy || 0) > 9) { const sh = S.shoot && (u.swingKind ? u.swingKind === 'shot' : u.def.ranged), w = G.Gait.frame(S, u.anim, sh ? 's' : (bare && G.hasUnarmed(S) ? 'u' : '') + (u.swing > 0.13 ? 'a1' : 'a2'), time); if (w) { u._sm = 1; return w; } }
  if (u.swing > 0 && bare && G.Art.unarmedAtk && !(u.swingKind === 'shot')) { const ua = G.Art.unarmedAtk(S); if (ua) return ua[u.swing > (u.club && G.Props ? G.Props.upT(u) : 0.13) ? 0 : 1]; }
  if (u.swing > 0) return S.shoot && (u.swingKind ? u.swingKind === 'shot' : u.def.ranged) ? S.shoot : ((V && S.atkV && S.atkV[V]) || S.atk)[u.swing > (u.club && G.Props ? G.Props.upT(u) : u._lash ? 0.23 : 0.13) ? 0 : 1]; // alternate attacks (claw, tail, sweep...) picked per swing
  const stride = u.walkVis != null ? u.walkVis : u.moving; // (brief pauses hold the stride)
  if (stride && G.Gait) { const up = u.blockT > 0 && S.block ? (G.BLOCK_T - u.blockT > 0.07 && u.blockT > 0.1 ? 'b1' : 'b0') : '', w = G.Gait.frame(S, u.anim, up || (bare && G.hasUnarmed(S) ? 'u' : ''), time); if (w) return w; } // walking: feet planted, step by step (js/gait.js)
  if (u.blockT > 0 && S.block) { const up = G.BLOCK_T - u.blockT > 0.07 && u.blockT > 0.1; return S.block[up ? 1 : 0][u.moving ? (u.anim | 0) % 4 : 0]; } // shield coming up / up / going down
  return (bare && S.unarmed ? S.unarmed : S.walk)[(u.walkVis != null ? u.walkVis : u.moving) ? (u.anim | 0) % 4 : 0]; // walkVis: brief pauses hold the stride
};

// ---------- ropes, chains and whips: pixel-crisp, drawn 1 px at a time along the simulated points ----------
G.ROPE_COLS = { whip: { out: '#1e120c', a: '#7a4a2a', b: '#5a3420' }, chain: { out: '#18161c', a: '#c4c8d4', b: '#6a6e78' }, rope: { out: '#2a1e12', a: '#b8986a', b: '#8a6a44' } };
// (turning round on its feet: where its picture is mirrored, its left hand is the right one)
G.whirlSwap = (u, B, f) => u._whT > B.time && u._whA == null && f * (u._mo && u._mo.face < 0 ? -1 : 1) < 0;
// a briar for a whip (sp.vine): a living cane, light above and dark below, thorns by turns on either side, a few leaves that flutter, its end young and green (or a rosebud, sp.tip). Everything on it keeps to its own place along it.
// Plain rectangles only, one colour after the other, and neighbouring pixels in a row are one rectangle
const VX = new Int16Array(400), VY = new Int16Array(400), VL = new Uint8Array(400), VW = new Uint8Array(400), VH = new Uint8Array(400), VI = new Int16Array(400), VO = new Uint8Array(400), VT = new Int16Array(160); // runs: place, length, thickness, lying (1) or upright, how far along, only laid over an edge; VT: thorns, then leaves
function drawVine(c, r, ox, oy, alpha, taper, i0, i1) {
  if (i1 <= i0) return; const sp = r.s, n = r.n, X = r.x, Y = r.y, col = sp.colors, wa = sp.width > 2 ? 0.36 : 0.17, L = n * r.seg, plain = !!G.LOW; let N = 0, T = 0, F = 100, lt = -1, lf = -1;
  if (r.blur && r.gx) for (let q = plain ? 0 : 1; q >= 0; q--) { const A = r.gx[q], D = r.gy[q]; c.globalAlpha = (q ? 0.15 : 0.32) * alpha; c.fillStyle = col.h; for (let i = Math.max(i0, Math.ceil(n * 0.25)); i < i1; i++) { const x1 = A[i], y1 = D[i], dx = A[i + 1] - x1, dy = D[i + 1] - y1, m = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), w = i < n * 0.7 ? 2 : 1; for (let k = 0; k < m; k += w) c.fillRect(Math.round(x1 + dx * k / m), Math.round(y1 + dy * k / m), w, w); } } // (thrown this fast it is a smear: where it was a moment ago)
  const j0 = Math.max(0, i0 - 1), j1 = Math.min(n, i1 < n ? i1 + 1 : i1);
  for (let i = j0; i < j1; i++) { const f1 = taper ? Math.max(0, 1 - i / taper) : 1, f2 = taper ? Math.max(0, 1 - (i + 1) / taper) : 1, x1 = X[i] + ox * f1, y1 = Y[i] + oy * f1, dx = X[i + 1] + ox * f2 - x1, dy = Y[i + 1] + oy * f2 - y1, h = Math.abs(dx) > Math.abs(dy) ? 1 : 0, m = Math.max(1, Math.ceil(h ? Math.abs(dx) : Math.abs(dy))), o = i < i0 || i >= i1 ? 1 : 0; // (drawn in stretches, each lies a little over the next, so that no edge shows between them)
    for (let k = i < i0 ? Math.max(0, m - 2) : 0; k < (i >= i1 ? Math.min(m, 2) : m) && N < 399; k++) { const e = (i + k / m) / n, x = Math.round(x1 + dx * k / m), y = Math.round(y1 + dy * k / m), w = e < wa ? 3 : e < 0.68 ? 2 : 1, a = Math.round(e * L), l = N - 1;
      if (l >= 0 && VW[l] === w && VO[l] === o && VH[l] === h && VI[l] + 6 > a) { if (h ? VY[l] === y && x >= VX[l] - 1 && x <= VX[l] + VL[l] : VX[l] === x && y >= VY[l] - 1 && y <= VY[l] + VL[l]) { const at = h ? x : y, s0 = h ? VX[l] : VY[l]; if (at < s0) { VL[l]++; if (h) VX[l] = x; else VY[l] = y; } else if (at === s0 + VL[l]) VL[l]++; } else { VX[N] = x; VY[N] = y; VL[N] = 1; VW[N] = w; VH[N] = h; VI[N] = a; VO[N++] = o; } }
      else { VX[N] = x; VY[N] = y; VL[N] = 1; VW[N] = w; VH[N] = h; VI[N] = a; VO[N++] = o; }
      if (o) continue; if (a % 6 === 3 && a !== lt && a < L - 2 && T < 96) { lt = a; const s = a % 12 === 3; VT[T++] = h ? x : s ? x - 2 : x + w; VT[T++] = h ? (s ? y - 2 : y + w) : y; VT[T++] = h; }
      if (!plain) { const g = Math.round(e * 20); if ((g === 5 || g === 10 || g === 14) && g !== lf && F < 155) { lf = g; const s = g === 10 ? 1 : -1; VT[F++] = h ? x : s < 0 ? x - 2 : x + w + 1; VT[F++] = h ? (s < 0 ? y - 2 : y + w + 1) : y; VT[F++] = h ? 1 : s; VT[F++] = h ? s : -1; } } } }
  c.globalAlpha = alpha; const thin = L * 0.8, put = (j, a, w) => { if (VH[j]) c.fillRect(VX[j], VY[j] + a, VL[j], w); else c.fillRect(VX[j] + a, VY[j], w, VL[j]); };
  c.fillStyle = col.out; for (let j = 0; j < N; j++) { if (VO[j]) continue; const w = VW[j], h = VH[j], l = VL[j]; if (w > 1) c.fillRect(VX[j] - 1, VY[j] - 1, h ? l + 2 : w + 2, h ? w + 2 : l + 2); else { const u = VI[j] < thin ? 1 : 0; c.fillRect(VX[j], VY[j] - u, h ? l + 1 : 2, (h ? 1 : l) + 1 + u); } } // (its end is fine)
  c.fillStyle = col.b; for (let j = 0; j < N; j++) if (VW[j] > 1) put(j, VW[j] - 1, 1);
  c.fillStyle = col.a; for (let j = 0; j < N; j++) if (VW[j] > 1) put(j, 0, VW[j] - 1); else if (VI[j] <= L * 0.84) put(j, 0, 1);
  if (!plain) { c.fillStyle = col.h; for (let j = 0; j < N; j++) if (VW[j] > 1 && VI[j] % 6 < 3) c.fillRect(VX[j], VY[j], VH[j] ? Math.min(3, VL[j]) : 1, VH[j] ? 1 : Math.min(3, VL[j])); }
  c.fillStyle = sp.tipG; for (let j = 0; j < N; j++) if (VW[j] === 1 && VI[j] > L * 0.84) put(j, 0, 1);
  c.fillStyle = sp.thorn; for (let j = 0; j < T; j += 3) c.fillRect(VT[j], VT[j + 1], VT[j + 2] ? 1 : 2, VT[j + 2] ? 2 : 1);
  if (F > 100) { const fw = Math.sin((r.w || 0) * 1.7) > 0 ? 1 : 0; for (let q = 1; q >= 0; q--) { c.fillStyle = sp.leaf[q]; for (let j = 100; j < F; j += 4) { const x = VT[j], y = VT[j + 1], g = VT[j + 2], v = VT[j + 3]; if (q) { c.fillRect(g > 0 ? x : x - 1, y, 2, 1); c.fillRect(x + g * 2, y + v * (1 - fw), 1, 1); } else { c.fillRect(g > 0 ? x : x - 1, y + v, 2, 1); c.fillRect(x + g * (2 - fw), y + v * 2, 1, 1); } } } } // (leaves)
  if (i1 >= n) { const tx = Math.round(X[n] + (taper ? 0 : ox)), ty = Math.round(Y[n] + (taper ? 0 : oy)); if (sp.tip === 'bud') { c.fillStyle = '#2a0610'; c.fillRect(tx - 2, ty - 1, 5, 4); c.fillRect(tx - 1, ty - 2, 3, 6); c.fillStyle = sp.tipC; c.fillRect(tx - 1, ty - 1, 3, 4); c.fillStyle = '#ff8a9a'; c.fillRect(tx - 1, ty - 1, 1, 2); c.fillStyle = '#8a0e22'; c.fillRect(tx + 1, ty + 1, 1, 2); } else { const ux = Math.sign(Math.round((X[n] - X[n - 1]) * 0.5)), uy = Math.sign(Math.round((Y[n] - Y[n - 1]) * 0.5)); c.fillStyle = col.out; c.fillRect(tx, ty, 2, 2); c.fillRect(tx + ux, ty + uy, 2, 2); c.fillStyle = sp.thorn; c.fillRect(tx, ty, 1, 1); c.fillRect(tx + ux, ty + uy, 1, 1); } // (a long thorn at the very end)
    if (r.crack > 0) { const k = r.crack > 0.05 ? 1 : 0; c.fillStyle = '#ffffff'; c.fillRect(tx - 3 + (1 - k), ty, 5 + 2 * k, 1); c.fillRect(tx, ty - 3 + (1 - k), 1, 5 + 2 * k); if (k) { c.fillRect(tx - 1, ty - 1, 3, 3); c.fillStyle = sp.leaf[0]; for (const [a, b] of VSTAR) c.fillRect(tx + a, ty + b, 1, 1); } } } // (the crack)
  c.globalAlpha = 1; }
const VSTAR = [[-3, -3], [3, -3], [-3, 3], [3, 3]];
G.drawRope = (c, r, ox = 0, oy = 0, alpha = 1, taper = 0, i0 = 0, i1 = r.n) => { // (i0..i1: only that stretch of it, the tip with the last) taper: the offset fades out along the first part of the rope (the hand moves, the rest follows by physics)
  if (r.s.vine) return drawVine(c, r, ox, oy, alpha, taper, i0, i1);
  const sp = r.s, n = r.n, X = r.x, Y = r.y, kind = sp.kind || 'rope', col = sp.colors || G.ROPE_COLS[kind] || G.ROPE_COLS.rope, w0 = sp.width || (kind === 'rope' ? 1 : 2);
  if (alpha < 1) c.globalAlpha = alpha;
  const whip = kind === 'whip', heat = sp.heat, fl = heat ? Math.floor((r.w || 0) * 4) : 0, fz = (a, b) => { let h = Math.imul(a * 374761393 + b * 668265263, 1274126177); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  if (r.blur && r.gx) for (let q = 1; q >= 0; q--) { // a line thrown this fast is a smear: where its outer part was a moment ago
    const A = r.gx[q], D = r.gy[q]; c.globalAlpha = (q ? 0.16 : 0.32) * alpha; c.fillStyle = sp.glow || col.a; for (let i = Math.max(i0, Math.ceil(n * 0.3)); i < i1; i++) { const x1 = A[i], y1 = D[i], dx = A[i + 1] - x1, dy = D[i + 1] - y1, m = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))); for (let k = 0; k < m; k++) c.fillRect(Math.round(x1 + dx * k / m), Math.round(y1 + dy * k / m) + (taper ? 0 : oy), 1, 1); } c.globalAlpha = alpha; }
  for (let pass = sp.glow ? -1 : 0; pass < 2; pass++) {
    let step = 0;
    if (pass === -1) c.globalAlpha = 0.22 * alpha;
    for (let i = i0; i < i1; i++) {
      const f1 = taper ? Math.max(0, 1 - i / taper) : 1, f2 = taper ? Math.max(0, 1 - (i + 1) / taper) : 1, x1 = X[i] + ox * f1, y1 = Y[i] + oy * f1, x2 = X[i + 1] + ox * f2, y2 = Y[i + 1] + oy * f2, m = Math.max(1, Math.ceil(Math.abs(x2 - x1) > Math.abs(y2 - y1) ? Math.abs(x2 - x1) : Math.abs(y2 - y1)));
      for (let k = 0; k < m; k++, step++) {
        const t = k / m, px = Math.round(x1 + (x2 - x1) * t), py = Math.round(y1 + (y2 - y1) * t), along = (i + t) / n;
        const w = whip ? (along < 0.34 ? w0 : along < 0.72 ? Math.max(1, w0 - 1) : 1) : w0;
        if (pass === -1) { if (step % 2 === 0) { c.fillStyle = sp.glow; c.fillRect(px - 2, py - 2, w + 4, w + 4); } continue; }
        if (pass === 0) { c.fillStyle = col.out; c.fillRect(px - 1, py - 1, w + 2, w + 2); continue; }
        if (kind === 'chain') { const link = (step >> 1) & 1; c.fillStyle = link ? col.a : col.b; if (Math.abs(x2 - x1) > Math.abs(y2 - y1) ? link : !link) c.fillRect(px, py, w, w > 1 ? w - 1 : 1); else c.fillRect(px, py, w > 1 ? w - 1 : 1, w); }
        else if (heat) { // living fire: white-gold at the hand, red at the tip, flickering, with small tongues licking up from it
          const v = along * 3.1 + (fz(step >> 1, fl) - 0.5) * 1.3, hc = heat[Math.max(0, Math.min(heat.length - 1, Math.round(v)))]; c.fillStyle = hc; c.fillRect(px, py, w, w); if (w > 1) { c.fillStyle = heat[Math.max(0, Math.round(v) - 1)]; c.fillRect(px, py, 1, 1); }
          if (step % 4 === 1) { const z = fz(step, fl >> 1); if (z > 0.35) { c.fillStyle = heat[Math.min(heat.length - 1, 1 + Math.round(z * 2.4))]; c.fillRect(px + (z > 0.7 ? 1 : 0), py - 1 - (z > 0.62 ? 1 : 0), 1, 1 + (z > 0.62 ? 1 : 0)); } } }
        else { c.fillStyle = whip ? (step % 4 < 2 ? col.a : col.b) : (step >> 1) & 1 ? col.a : col.b; c.fillRect(px, py, w, w); if (sp.thorn && step % 7 === 3) { const o = step % 14 === 3, h = Math.abs(x2 - x1) > Math.abs(y2 - y1); c.fillStyle = sp.thorn; if (h) c.fillRect(px, o ? py - 2 : py + w, 1, 2); else c.fillRect(o ? px - 2 : px + w, py, 2, 1); } } // (a briar's thorns, first one side, then the other)
      }
    }
    if (pass === -1) c.globalAlpha = alpha;
  }
  if (i1 < n) { c.globalAlpha = 1; return; }
  // tip item
  const tq = taper ? Math.max(0, 1 - n / taper) : 1, tx = Math.round(X[n] + ox * tq), ty = Math.round(Y[n] + oy * tq), dx = X[n] - X[n - 1], dy = Y[n] - Y[n - 1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, tk = sp.tipScale || 1;
  const px = (x, y, w, h, cc) => { c.fillStyle = cc; c.fillRect(Math.round(x), Math.round(y), w, h); };
  switch (sp.tip) {
    case 'hook': { // a barbed hook continuing the chain, curling back
      const L = 4 * tk, ex = tx + ux * L, ey = ty + uy * L, bx = ex - ux * 2.4 * tk - uy * 2.6 * tk, by = ey - uy * 2.4 * tk + ux * 2.6 * tk;
      for (const [cc, o] of [['#18161c', 1], [sp.hookC || '#dfe3ea', 0]]) { c.fillStyle = cc; for (let q = 0; q <= 1; q += 0.25) { c.fillRect(Math.round(tx + (ex - tx) * q) - o, Math.round(ty + (ey - ty) * q) - o, 1 + o * 2, 1 + o * 2); c.fillRect(Math.round(ex + (bx - ex) * q) - o, Math.round(ey + (by - ey) * q) - o, 1 + o * 2, 1 + o * 2); } }
      px(bx, by, 1, 1, '#ffffff'); break; }
    case 'censer': { // a domed, perforated censer hanging from its ring, fumes glowing through the holes
      const pc = sp.potC || '#8a7a4a', hi = sp.potH || '#c8b070', fu = sp.fumeC || '#9aff6a';
      px(tx - 1, ty - 1, 3, 2, '#18161c'); px(tx, ty, 1, 1, hi);                 // ring
      px(tx - 2, ty + 1, 5, 5, '#18161c'); px(tx - 3, ty + 3, 7, 3, '#18161c'); // outline: dome + wider bowl
      px(tx - 1, ty + 2, 3, 1, hi); px(tx - 2, ty + 3, 5, 2, pc); px(tx - 1, ty + 5, 3, 1, pc);
      px(tx - 1, ty + 3, 1, 1, fu); px(tx + 1, ty + 3, 1, 1, fu); px(tx, ty + 4, 1, 1, fu); break; }
    case 'lantern': { // a soul lantern: an iron cap and foot, a barred cage and the soul glowing in it
      const lc = sp.lampC || '#7affe0', ga = c.globalAlpha; c.fillStyle = lc; for (const [rr, al] of [[9, 0.1], [6.5, 0.14], [4.5, 0.18]]) { c.globalAlpha = al * alpha; c.beginPath(); c.arc(tx + 0.5, ty + 4.5, rr, 0, 7); c.fill(); } c.globalAlpha = ga;
      px(tx - 1, ty - 1, 3, 2, '#18161c'); px(tx - 2, ty + 1, 5, 7, '#18161c'); px(tx - 3, ty + 2, 7, 1, '#18161c'); px(tx - 3, ty + 7, 7, 1, '#18161c'); // the outline: ring, cap, cage, foot
      px(tx, ty - 1, 1, 1, '#aeb8c4'); px(tx - 1, ty + 1, 3, 1, '#7a8694'); px(tx - 2, ty + 2, 5, 1, '#5a6472'); px(tx - 2, ty + 7, 5, 1, '#5a6472');
      px(tx - 1, ty + 3, 3, 4, lc); px(tx, ty + 4, 1, 2, '#ffffff'); break; }
    case 'bud': px(tx - 2, ty - 1, 5, 4, '#2a0610'); px(tx - 1, ty - 2, 3, 6, '#2a0610'); px(tx - 1, ty - 1, 3, 4, sp.tipC || '#d81e3a'); px(tx - 1, ty - 1, 1, 2, '#ff8a9a'); px(tx + 1, ty + 1, 1, 2, '#8a0e22'); break; // a rosebud
    case 'charm': px(tx - 2, ty, 4, 4, '#18161c'); px(tx - 1, ty + 1, 2, 2, sp.charmC || '#e8dcc0'); px(tx - 1, ty + 2, 1, 1, '#3a2a1a'); break;
    case 'stone': px(tx - 1, ty - 1, 3, 3, '#18161c'); px(tx, ty, 1, 1, '#9a9aa0'); break;
    case 'spike': px(tx - 3, ty - 3, 6, 6, '#18161c'); px(tx - 2, ty - 2, 4, 4, '#8a8e98'); px(tx - 2, ty - 2, 2, 2, '#c8ccd4'); px(tx - 4, ty, 1, 1, '#c8ccd4'); px(tx + 3, ty, 1, 1, '#c8ccd4'); px(tx, ty - 4, 1, 1, '#c8ccd4'); px(tx, ty + 3, 1, 1, '#c8ccd4'); break;
  }
  if (r.crack > 0) { px(tx - 2, ty, 5, 1, '#ffffff'); px(tx, ty - 2, 1, 5, '#ffffff'); if (sp.embers) { px(tx - 1, ty - 1, 3, 3, '#fff6c0'); } }
  c.globalAlpha = 1;
};

// ---------- render ----------
// ---------- overhead status / buff icons: 7×7 pixel glyphs on a 9×9 tile (green rim = buff, red rim = debuff) ----------
// letters are colours; a stat buff gets a small ▲ in the corner, a debuff a ▼, so "attack up" and "attack down" differ
const ICON_COL = { w: '#eef2fa', s: '#9aa8c0', S: '#d4def2', g: '#ffc531', b: '#8a5a32', B: '#c89060', y: '#ffe04a', Y: '#fff6b0', o: '#ff7a1a', O: '#ffb040',
  r: '#e8384a', R: '#ff8a9a', p: '#ff7ad8', c: '#9ae4ff', C: '#e8f8ff', G: '#5adc6a', l: '#b8ff6a', a: '#d8ff3a', k: '#1a1014', v: '#c080ff', t: '#6ad8ff' };
const ICON_GLYPH = {
  sword: ['.....ww', '....www', '...www.', '.gww...', '..g....', '.b.g...', 'b......'],
  shield: ['.sssss.', 'sSSSSSs', 'sSSgSSs', 'sSggqSs', '.sSgSs.', '..sSs..', '...s...'],
  fast: ['YYYYYYY', '.yyyyy.', '..yyy..', '...y...', '..y.y..', '.yyyyy.', 'YYYYYYY'],
  boot: ['..BB...', 't.BB...', '..BB...', 'ttBBB..', '..BBBBB', 't.bbbbb', '.......'],
  regen: ['..GGG..', '..GwG..', 'GGGwGGG', 'GwwwwwG', 'GGGwGGG', '..GwG..', '..GGG..'],
  fang: ['...r...', '..rrr..', '.rrrrr.', '.rRrrr.', 'rrrrrrr', '.rrrrr.', '..rrr..'],
  flame: ['...o...', '..oo...', '..ooo.o', '.oOoooo', '.oOYOo.', '.oOYOo.', '..ooo..'],
  poison: ['...l...', '..lll..', '.lllll.', '.lCGll.', 'lGGGGGl', '.GGGGG.', '..GGG..'],
  snow: ['...c...', '.c.c.c.', '..ccc..', 'cccCccc', '..ccc..', '.c.c.c.', '...c...'],
  ice: ['ccccccc', 'cCCcccc', 'cCccctc', 'cccccct', 'ccctcct', 'ctccctt', 'ccccccc'],
  stone: ['..sss..', '.sSSsz.', '.SkSkz.', '.sSssz.', '..szz..', '.sSSsz.', 'sSsszzz'], // a grey bust
  bolt: ['....y..', '...yy..', '..yy...', '.yyyyy.', '...yy..', '..yy...', '..y....'],
  acid: ['..a....', '.aaa.a.', '.aaa...', 'aaaaa..', 'aaaaa.a', '.aaa...', '.......'],
  stun: ['.y...y.', 'yYy.yYy', '.y...y.', '...y...', '..yYy..', '...y...', '.......'],
  charm: ['.pp.pp.', 'ppRpppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...', '.......'],
  skull: ['.wwwww.', 'wwwwwww', 'wkwwwkw', 'wwwwwww', '.wwkww.', '.w.w.w.', '.......'],
  bleed: ['...r...', '..rRr..', '..rrr..', '.rRrrr.', '.rrrrr.', '.rrrrr.', '..rrr..'],
  aura: ['B......', 'BGGGGG.', 'BGlllG.', 'BGGGGG.', 'BGGG...', 'B......', 'B......'], // a little banner: a Support ally's aura
};
ICON_COL.q = '#fff6b0'; if (!ICON_COL.z) ICON_COL.z = '#5e6678';
const iconCache = new Map(); G._clearStatusIcons = () => iconCache.clear();
G.statusIcon = (key, pol) => { // pol: 1 buff (green rim, ▲), -1 debuff (red rim, ▼), 0 status (red rim)
  const ck = key + pol; let cv = iconCache.get(ck); if (cv) return cv;
  const [c, g] = G.Art.canvas(9, 9), rim = G.CBC ? G.CBC.rim[pol > 0 ? 0 : pol < 0 ? 1 : 2] : pol > 0 ? '#3ee070' : pol < 0 ? '#ff4a5a' : '#b84ad8'; // buff green · stat debuff red · affliction purple
  g.fillStyle = '#0a0608'; g.fillRect(0, 0, 9, 9); g.fillStyle = rim; g.fillRect(0, 0, 9, 1); g.fillRect(0, 8, 9, 1); g.fillRect(0, 0, 1, 9); g.fillRect(8, 0, 1, 9);
  g.fillStyle = '#1c1220'; g.fillRect(1, 1, 7, 7);
  (ICON_GLYPH[key] || []).forEach((row, y) => { for (let x = 0; x < 7; x++) { const ch = row[x]; if (ch !== '.' && ICON_COL[ch]) { g.fillStyle = ICON_COL[ch]; g.fillRect(1 + x, 1 + y, 1, 1); } } });
  if (pol && (key === 'sword' || key === 'shield' || key === 'fast' || key === 'boot')) { // ▲ / ▼ in the bottom-right corner
    g.fillStyle = '#0a0608'; g.fillRect(5, 5, 4, 4); g.fillStyle = G.CBC ? G.CBC.rim[pol > 0 ? 0 : 1] : pol > 0 ? '#5aff7a' : '#ff5a5a';
    if (pol > 0) { g.fillRect(7, 6, 1, 1); g.fillRect(6, 7, 3, 1); } else { g.fillRect(6, 6, 3, 1); g.fillRect(7, 7, 1, 1); }
  }
  if (G.CBC) G.CBC.rimOf(g, pol); iconCache.set(ck, c); return c;
};
// every timed effect on a unit, in a fixed order so the row never shuffles: buffs first, then afflictions
G.unitIcons = (u) => {
  const out = [], st = u.status || {}; let atk = 1, arm = 0, aspd = 1, spd = 1, hot = false, ls = false;
  let aura = false;
  for (const b of u.buffs || []) { if (b.aura) { aura = true; continue; } /* trait auras get their own banner icon */ if (b.k === 'atk') atk *= b.v; else if (b.k === 'armor') arm += b.v; else if (b.k === 'aspd') aspd *= b.v; else if (b.k === 'spd') spd *= b.v; else if (b.k === 'hot') hot = true; else if (b.k === 'ls') ls = true; }
  if (atk > 1.01) out.push(['sword', 1]); if (arm > 0) out.push(['shield', 1]); if (aspd > 1.01) out.push(['fast', 1]); if (spd > 1.01) out.push(['boot', 1]);
  if (hot) out.push(['regen', 1]); if (ls) out.push(['fang', 1]); if (aura) out.push(['aura', 1]);
  if (atk < 0.99) out.push(['sword', -1]); if (arm < 0) out.push(['shield', -1]); if (aspd < 0.99) out.push(['fast', -1]); if (spd < 0.99) out.push(['boot', -1]);
  if (u.burn > 0) out.push(['flame', 0]); if (st.poison) out.push(['poison', 0]); if (st.stone > 0) out.push(['stone', 0]); else if (st.frozen > 0) out.push(['ice', 0]); else if (st.frost) out.push(['snow', 0]);
  if (st.shock > 0) out.push(['bolt', 0]); if (st.acid) out.push(['acid', 0]); if (u.stun > 0 && !(st.frozen > 0) && !(st.jolt > 0)) out.push(['stun', 0]);
  if (u._bleed) out.push(['bleed', 0]); if (u.charm) out.push(['charm', 0]); if (u.zombie) out.push(['skull', 0]);
  if ((u.held || u.fall) && !(u.stun > 0)) out.push(['stun', 0]); // grabbed / carried / dropped: helpless
  return out;
};
// how far a frame's head reaches above its feet: the first row (from the top) with at least 3 solid pixels, so a thin
// spear shaft or antenna doesn't count. Measured once per frame and kept on it
G.headH = (f) => {
  if (!f) return 20; if (f._hd != null) return f._hd;
  let top = 0; const c = f.c;
  try { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    out: for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60 && ++n >= 3) { top = y; break out; } } } catch (e) { top = 0; }
  return (f._hd = Math.max(6, (f.ay || c.height) - top));
};
// some carry wings, antlers or a crest far over their heads: their bar hangs over the head itself (measured in its own columns), not up there at the tips
{ const HIGH = new Set(['balor', 'pit_fiend', 'horned_devil', 'red_dragon', 'omvara', 'omvara_unbound', 'chain_queen2', 'solar', 'planetar', 'roc', 'wyrmsworn', 'wyrmfiend', 'chimera', 'hermit_dragon', 'basilisk', 'brood_wyrm', 'undefeated', 'soulmonger']);
  G.barH = (u) => { const f = u.spr.walk[0], all = G.headH(f), id = u.def.id, F = f && f.face; if (!F || !HIGH.has(id)) return all; if (f._hc != null) return f._hc;
    let top = -1; try { const c = f.c, w = c.width, h = c.height, r = Math.max(4, F.r || 4) * 1.25, x0 = Math.max(0, Math.floor(F.x - r)), n = Math.min(w, Math.ceil(F.x + r) + 1) - x0, d = c.getContext('2d').getImageData(x0, 0, n, h).data;
      out: for (let y = 0; y < h; y++) { let q = 0; for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 60 && ++q >= 3) { top = y; break out; } } } catch (e) { top = -1; }
    return (f._hc = top < 0 ? all : Math.max(6, Math.min(all, f.ay - top + 4))); }; }
// where a frame's feet touch the ground: the solid runs along its bottom few rows, as x offsets from the anchor (facing
// right). A biped gives two, a beast up to four; a robe or a coiled tail gives one. Measured once per frame
G.footXs = (f) => {
  if (!f) return [0]; if (f._ft) return f._ft;
  const c = f.c, out = [];
  try { const w = c.width, h = c.height, ay = Math.min(h, Math.round(f.ay || h)), d = c.getContext('2d').getImageData(0, Math.max(0, ay - 4), w, Math.min(4, ay)).data, rows = Math.min(4, ay);
    const col = new Uint8Array(w); for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) col[x] = 1;
    const runs = []; for (let x = 0; x < w;) { if (!col[x]) { x++; continue; } let e = x; while (e + 1 < w && (col[e + 1] || (e + 2 < w && col[e + 2]))) e++; runs.push([x, e]); x = e + 1; }
    const feet = runs.filter(([a, b]) => b - a + 1 <= Math.max(9, w * 0.3)); // a dragging tail or a long hem isn't a foot
    for (const [a, b] of feet.length ? feet : runs) out.push((a + b) / 2 - (f.ax || 0)); } catch (e) { /* no pixels to read */ }
  return (f._ft = out.length ? out : [0]);
};
// what an overhead icon means for this unit right now (hover / hold one to read it)
G.statusInfo = (u, k, pol) => {
  const pct = (v) => Math.round(Math.abs(v - 1) * 100), st = u.status || {}, bs = u.buffs || [];
  const prod = (key) => bs.filter((b) => b.k === key && !b.aura).reduce((m, b) => m * b.v, 1), prod2 = (key) => bs.filter((b) => b.k === key && b.aura).reduce((m, b) => m * b.v, 1), sum = (key) => bs.filter((b) => b.k === key).reduce((m, b) => m + b.v, 0);
  const secs = (t) => (t > 0 ? ` (${t.toFixed(1)}s left)` : '');
  const left = (key) => { const ts = bs.filter((b) => b.k === key).map((b) => b.t || 0); return ts.length ? secs(Math.max(...ts)) : ''; };
  const troll = /troll/.test((u.def && u.def.id) || ''), R = G.STATUS_RULES || {}, plant = u.def && u.def.race === 'Plants', fireRes0 = Math.max(0, Math.min(1, (u.resist && u.resist.fire) || u.fireRes || 0)), fireRes = (fireRes0 >= 1 && G.immuneLeft && G.immuneLeft(u) <= 0 ? 0 : fireRes0) || (plant ? -(G.PLANT_FIRE || 0) : 0);
  const I = {
    'sword1': ['Attack up', `Deals ${pct(prod('atk'))}% more damage${left('atk')}.`],
    'sword-1': ['Attack down', `Deals ${pct(prod('atk'))}% less damage${left('atk')}.`],
    'shield1': ['Shielded', `+${Math.round(sum('armor'))} armor: a force field soaks up more of every hit${left('armor')}.`],
    'shield-1': ['Armor broken', `${Math.round(sum('armor'))} armor: every hit lands harder${left('armor')}.`],
    'fast1': ['Frenzy', `Attacks ${pct(prod('aspd'))}% faster${left('aspd')}.`],
    'fast-1': ['Sluggish', `Attacks ${pct(prod('aspd'))}% slower${left('aspd')}.`],
    'boot1': ['Swift', `Moves ${pct(prod('spd'))}% faster${left('spd')}.`],
    'boot-1': ['Hobbled', `Moves ${pct(prod('spd'))}% slower${left('spd')}.`],
    'regen1': ['Regenerating', `Heals a little every moment${left('hot')}.`],
    'fang1': ['Lifesteal', `Heals for part of the damage it deals${left('ls')}.`],
    'flame0': ['Burning', `On fire: the fiercest damage over time, ${R.burnPct ? ((R.burnFlat + u.maxhp * R.burnPct + (u.burnDps || 0)) * (1 - fireRes)).toFixed(1) : 'a lot of'} damage a second${secs(u.burn)}.${troll ? ' A burning troll heals 50% less.' : ''}${plant ? ` Plants take ${Math.round((G.PLANT_FIRE || 0) * 100)}% more fire damage.` : ''}`],
    'poison0': ['Poisoned', st.poison ? `Takes ${(st.poison.dps * st.poison.n).toFixed(1)} poison damage a second and moves and attacks ${Math.round(R.poisonSlow[Math.min(3, st.poison.n || 1)] * 100)}% slower${st.poison.n > 1 ? ` (${st.poison.n} doses)` : ''}${secs(st.poison.t)}.` : 'Takes poison damage over time, and moves and attacks slower.'],
    'snow0': ['Chilled', `Frost slows it: moves and attacks 40% slower${st.frost ? secs(st.frost.t) : ''}.`],
    'ice0': ['Frozen', `Frozen solid: can't move or attack, and takes 50% more damage while frail. Fliers drop to the ground${secs(st.frozen)}.`],
    'stone0': ['Turned to stone', `A statue: can't move or attack. Blows do ${Math.round((1 - G.Stone.K.soft) * 100)}% less to it, but those of large creatures and explosions ${Math.round((G.Stone.K.hard - 1) * 100)}% more. Killed like this it shatters, and the splinters hurt its comrades beside it${secs(st.stone)}.`],
    'bolt0': ['Shocked', `Jolted by lightning (a brief stun), then it builds mana at half the usual rate${secs(st.shock)}.`],
    'acid0': ['Acid', `Eaten by acid: takes ${st.acid ? st.acid.dps.toFixed(1) + ' acid damage a second' : 'acid damage over time'}${st.acid && !st.acid.eat ? '' : ` and has lost ${Math.round((st.acid ? st.acid.eat : R.acidEat) * 100)}% of its armor`}${st.acid ? secs(st.acid.t) : ''}.${troll ? ' An acid-burned troll heals 50% less.' : ''}`],
    'stun0': (u.held || u.fall) && !(u.stun > 0) ? ['Helpless', 'Grabbed or dropped from the sky: can\'t act until it lands.'] : ['Stunned', `Can't move or attack${secs(u.stun)}.`],
    'bleed0': ['Bleeding', u._bleed ? `An open wound: loses ${u._bleed.dps.toFixed(1)} health a second, half of any armor ignored${secs(u._bleed.t)}.` : 'Loses health over time.'],
    'charm0': u.charm && u.charm.own ? ['On strings', `A Mindspinner's puppet: ${u.charm.idle ? 'hangs there helpless' : 'fights for the other side'}${secs(u.charm.t / (u.charm.idle && u.charm.fast ? u.charm.fast : 1))}.`] : ['Charmed', `Bewitched: fights for the other side${u.charm ? secs(u.charm.t) : ''}.`],
    'aura1': ['Support aura', `A nearby Support ally${u.auraBy && u.auraBy.def ? ' (' + u.auraBy.def.name + ')' : ''} speeds its attacks by ${pct(prod2('aspd'))}%${bs.some((b) => b.aura && b.k === 'armor') ? ' and gives +' + Math.round(bs.filter((b) => b.aura && b.k === 'armor').reduce((m, b) => m + b.v, 0)) + ' armor' : ''}${u.auraMana > 1 ? ' and ' + Math.round((u.auraMana - 1) * 100) + '% more mana' : ''}. (The Support class trait: allies take only the strongest aura near them.)`],
    'skull0': ['Undead thrall', 'Raised from the dead to fight on: weaker than it was in life.'],
  }[k + pol] || [k, ''];
  return { name: I[0], desc: I[1], col: pol > 0 ? '#5aff7a' : pol < 0 ? '#ff6a7a' : '#d090ff', k, pol };
};
// health-bar frames. Ours are bezelled metal by tier (copper · silver · gold) with little end studs, and a crest on top
// from silver up; a mythic's is red. Enemies keep a plain dark rim; a world boss's bar has a skull at its left end, a miniboss's a smaller one
const BAR_METAL = { 1: ['#f0b47a', '#b87333', '#5a3012'], 2: ['#f8fbff', '#a9b4c4', '#4a5262'], 3: ['#fff3a8', '#dcaa2c', '#6a4a0a'], m: ['#ffb0bc', '#d42a42', '#560818'] };
// (the skulls beside a boss's and a miniboss's bar: one little picture each, its dark edge following the bone. User, 28 Dec: "Make the skull icons next to bosses and minibosses not have dark lines cutting the pixels apart, and ensure it's not a black box
// around the skull, but a more fitting border shape": they were painted square by square over a black box, which showed through between them at every zoom but whole ones). l: lit bone, w: bone, s: its shaded side, k: hollow, r: the red in a boss's eyes
const SKULLS = { boss: ['.llwww.', 'llwwwws', 'lkkwkks', 'wkrwrks', 'wwwkwws', '.wwwws.', '.w.w.s.'], mini: ['.lww.', 'lkwks', 'wwwws', '.wks.', '.w.s.'] }, SKULL_COL = { boss: { l: '#fffaf0', w: '#ece4d4', s: '#b8aa9a', k: '#2a0a10', r: '#ff3a4a' }, mini: { l: '#ece4d2', w: '#d4cab6', s: '#a0937f', k: '#2a0a10' } }, SKULL_CV = {};
const skullPic = (kind) => { if (SKULL_CV[kind]) return SKULL_CV[kind]; const R = SKULLS[kind], C = SKULL_COL[kind], w = R[0].length, h = R.length, cv = document.createElement('canvas'); cv.width = w + 2; cv.height = h + 2; const g = cv.getContext('2d'), on = (a, b) => R[b] && R[b][a] && R[b][a] !== '.';
  for (let b = -1; b <= h; b++) for (let a = -1; a <= w; a++) { const c = on(a, b) ? C[R[b][a]] : on(a - 1, b) || on(a + 1, b) || on(a, b - 1) || on(a, b + 1) ? '#12080c' : null; if (c) { g.fillStyle = c; g.fillRect(a + 1, b + 1, 1, 1); } } return (SKULL_CV[kind] = cv); };
function barFrame(ctx, u, x, y, w, h, boss) { // a one-pixel band round the bar (it used to be two: outline plus metal)
  const K = '#0a0608';
  if (u.team !== 0 || u.summoned) { ctx.fillStyle = K; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); }
  else {
    const myth = u.def.rarity === 'mythic', tier = Math.max(1, Math.min(3, u.card.tier || 1)), [lt, md, dk] = BAR_METAL[myth ? 'm' : tier];
    ctx.fillStyle = md; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); // the metal band (the bar fills its middle)
    ctx.fillStyle = lt; ctx.fillRect(x - 1, y - 1, w + 1, 1); // lit top edge
    ctx.fillStyle = dk; ctx.fillRect(x - 1, y + h, w + 2, 1); ctx.fillRect(x + w, y - 1, 1, h + 2); // shaded bottom and right edges
    for (const ex of [x - 2, x + w + 1]) { ctx.fillStyle = md; ctx.fillRect(ex, y, 1, h); ctx.fillStyle = lt; ctx.fillRect(ex, y, 1, 1); } // tiny end caps
    if (tier >= 2 || myth) { const cx = Math.round(x + w / 2); // the crest: a small peak on the top edge (a gem in it for gold and mythic)
      ctx.fillStyle = K; ctx.fillRect(cx - 2, y - 3, 5, 2); ctx.fillRect(cx - 1, y - 4, 3, 1);
      ctx.fillStyle = md; ctx.fillRect(cx - 1, y - 2, 3, 1); ctx.fillRect(cx, y - 3, 1, 1); ctx.fillStyle = lt; ctx.fillRect(cx - 1, y - 2, 1, 1);
      if (tier >= 3 || myth) { ctx.fillStyle = myth ? '#fff0f2' : (G.RAR[u.def.rarity] || G.RAR.common).color; ctx.fillRect(cx, y - 2, 1, 1); } } // (its gemstone's colour, like the star on its card)
  }
  if (boss === 'boss' || boss === 'mini') { const cv = skullPic(boss), sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, x - cv.width, Math.round(y + h / 2 - cv.height / 2)); ctx.imageSmoothingEnabled = sm; } // (at the bar's left end, up against its rim; a miniboss, a fortress's commander or a den's alpha: a smaller, plainer one)
}
// which skull a boss-flagged enemy wears, by the battle it is in: the full skull only on a world's boss level (and the final
// boss); a smaller miniboss skull for a fortress's commander and a beast den's alpha; none for any other leader
G.skullFor = (kind) => kind === 'boss' ? 'boss' : kind === 'elite' || kind === 'tame' ? 'mini' : 'none';
const skullOf = (u) => !(u.card.boss || u.card.lead) || u.team === 0 ? null : u.card.skull ? (u.card.skull === 'none' ? null : u.card.skull) : 'boss'; // (unmarked: a final boss's second form, the sandbox)
const PX = { a: 1, d: 1, e: 0, f: 0 }; // how the field lies on the screen while a battle is drawn: scale and offset
// One thing on the field that can't be drawn must not take the others with it, nor the screen's own things that are drawn after the field: what fails is left out, the canvas is brought back to
// where it was (each part of the picture is drawn in a state of its own, known by a mark that nothing else sets), and it is noted down (G.fault, js/slowlog.js).  sure: one part; sureAll: each of a list by itself
{ let lv = 0; const back = (c, m0) => { for (let i = 0; i < 90 && c.miterLimit !== m0; i++) c.restore(); };
  G.sure = (c, f, who) => { const m0 = c.miterLimit; c.save(); c.miterLimit = 11 + ++lv; try { f(); } catch (e) { G.fault(e, who); } lv--; back(c, m0); };
  G.sureAll = (c, L, f, who) => { const m0 = c.miterLimit, m = 11 + ++lv; c.save(); c.miterLimit = m; for (const o of L) try { f(o); } catch (e) { G.fault(e, o.who || who); back(c, m0); c.save(); c.miterLimit = m; } lv--; back(c, m0); }; }
// where an Elf stepping aside is drawn: [x, y from where it stands, how far it leans, how much of the breath behind it is left, seconds since]; js/battle.js stepAside
G.sidestep = (u, B) => { const d = u._dg, t = B.time - d.t0; if (t < 0 || t > 0.46 || !u.alive) { u._dg = null; return null; } if (d.at === B.time) return d.r; d.at = B.time; const s3 = (v) => v * v * (3 - 2 * v), o = 1 - Math.min(1, t / 0.1), q = t < 0.1 ? 1 - o * o : t < 0.19 ? 1 : 1 - s3((t - 0.19) / 0.27), k = Math.max(0.8, Math.min(1.7, ((u.spr && u.spr.h) || 26) / 27)), a = d.shot ? 2 : 5.5, b = (d.shot ? 5.5 : 2.5) * d.sd;
  return (d.r = [(d.ax * a - d.ay * b) * k * q, (d.ay * a + d.ax * b) * k * q * 0.72 - (t < 0.19 ? 1.2 * Math.sin(t / 0.19 * Math.PI) : 0), d.ax * (d.shot ? 0.09 : 0.17) * q, Math.max(0, 1 - t / 0.3), t]); };
const BACKSHOT = new Set(['arcane', 'bolt', 'poison', 'frost', 'acid', 'eye', 'radiant', 'arrow', 'firebolt', 'fireball', 'lightning', 'needle', 'spore', 'sunray', 'web']); // (shots that lie behind the back of one who is turned away; what is thrown leaves a raised hand, over the head)
// ---- who stands in front: a unit, or a thing of the field (user, 1 Jan: "Ensure units that are standing further down than any object in the environment arent clipping behind it like stones and bushes. I'm seeing it with the new / bigger units") ----
// A unit's place on the field is the middle of it, and a great body comes 15 to 40 px further down than that: a foreleg, a coil, a hand on the ground. So a thing between its middle and its front foot is not in front of it.
// What counts is how far down its picture goes right there, over the thing's own foot. A picture is read for that once, the first time such a thing stands by (rim: the lowest dot in every 4 columns); the lowest of its last
// pictures counts (HOLD s), so that nothing flickers from step to step.
//   mark(u, time) -> fore(x0, x1, c0, c1, by): does it stand in front of a thing that reaches from x0 to x1, its foot from c0 to c1, at the height by?     of(c, ax, ay, x, y, s) -> the same for one picture that stays as it is
G.Fore = (() => { const HOLD = 0.8, N = 8;
  const rim = (c) => { if (c._rim) return c._rim; const w = c.width, h = c.height, R = new Int16Array((w >> 2) + 1).fill(-1); if (w > 1 && h > 1 && c.getContext) { const d = c.getContext('2d').getImageData(0, 0, w, h).data; for (let x = 0; x < w; x++) for (let y = h - 1, k = x >> 2; y > R[k]; y--) if (d[(y * w + x) * 4 + 3] > 140) { R[k] = y; break; } } return (c._rim = R); };
  const low = (c, ax, ay, x, s, x0, x1) => { const p = c._pad, l = p ? p[0] : 0, t = p ? p[1] : 0; let a = (x0 - x) / s + ax + l, b = (x1 - x) / s + ax + l; if (a > b) { const q = a; a = b; b = q; } const R = rim(c), i1 = Math.min(R.length - 1, Math.floor(b) >> 2); let m = -1; for (let i = Math.max(0, Math.floor(a) >> 2); i <= i1; i++) if (R[i] > m) m = R[i]; return m < 0 ? -1e9 : (m + 1 - t - ay) * Math.abs(s); };
  const OF = new WeakMap(); let now = 0;
  const own = (u) => { let o = OF.get(u); if (!o) { const L = []; const go = (x0, x1, by, at) => { let m = -1e9; for (let i = 0; i < L.length; i++) { const q = L[i], e = q.e, k = Math.abs(q.s); if (now - q.t > HOLD || at + (e.c.height - e.ay) * k < by) continue; const v = low(e.c, e.ax, e.ay, u.x, q.s, x0, x1); if (v > m) m = v; } return m > -1e8 ? at + m : m; };
      o = { L, fore: (x0, x1, c0, c1, by) => { const at = u.y - (u.alt || 0) - (u.z || 0), a = go(c0, c1, by, at); return (a > -1e8 ? a : go(x0, x1, by, at)) >= by; } }; OF.set(u, o); } return o; };
  const mark = (u, time) => { now = time; const o = own(u), L = o.L, e = u._e8; if (!e || !e.c) return L.length ? o.fore : null; const s = ((u._e8s || 1) < 0 ? -1 : 1) * (u.elderK || 1); let z = null, old = L[0]; for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.e === e && q.s === s) { z = q; break; } if (q.t < old.t) old = q; } if (!z) { if (L.length < N) L.push((z = {})); else z = old; z.e = e; z.s = s; } z.t = time; return o.fore; };
  const of = (c, ax, ay, x, y, s = 1) => (x0, x1, c0, c1, by) => { if (y + c.height - ay < by) return false; const a = low(c, ax, ay, x, s, c0, c1); return (a > -1e8 ? a : low(c, ax, ay, x, s, x0, x1)) + y >= by; };
  // the depth a thing of the field is drawn at: its own, or just behind the first of those who stand in front of it
  const cap = (act, x0, x1, y0, y1, c0, c1, by) => { let m = by; for (let i = 0; i < act.length; i++) { const a = act[i]; if (a.fore && a.y < m && a.x1 > x0 && a.x0 < x1 && a.y1 > y0 && a.y0 < y1 && a.fore(x0, x1, c0, c1, by)) m = a.y - 0.01; } return m; };
  return { mark, of, cap }; })();
G.drawBattle = (ctx, B, time, opts = {}) => { if (B.started && !B.over) G.fightAt = performance.now(); /* (js/easel.js: a fight is on) */
  { const m = ctx.getTransform(), a = m.a || 1, d = m.d || 1; PX.a = a; PX.d = d; PX.e = m.e; PX.f = m.f; } // (units glide by the screen's own pixels, not by the field's: drawUnit)
  const T = B.T; B.iconHits = []; // where each overhead icon was drawn this frame (world space), for hover / hold
  ctx.save();
  // (it shakes as long as the battle goes on: with its time standing still, paused, nothing moves. A screen may be drawn twice between two steps of the battle)
  if (B.shake > 0) { if (B._shT !== B.time) { B._shT = B.time; B._shN = 0; B._shX = Math.round((Math.random() - 0.5) * B.shake); B._shY = Math.round((Math.random() - 0.5) * B.shake); } else B._shN++; if (B._shN < 4) ctx.translate(B._shX, B._shY); }
  G.Kept.begin(ctx);
  G.sure(ctx, () => { T.drawGround(ctx, time);
  // decals
  for (const d of B.decals) {
    if (d.k === 'chunk') { ctx.fillStyle = d.c; ctx.fillRect(d.x | 0, d.y | 0, d.w, d.h); }
    else if (d.k === 'arrow') { ctx.strokeStyle = d.needle ? '#b890e0' : '#d8c8a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - Math.cos(d.a) * 4, d.y - 3); ctx.stroke(); }
    else if (d.k === 'hole') { if (G.WurmFx) G.WurmFx.hole(ctx, d.x, d.y, d.part, d.col); }
    else if (d.k === 'dead') { const r = d.r; ctx.save(); ctx.translate(d.x | 0, d.y | 0); if (d.face < 0) ctx.scale(-1, 1); ctx.drawImage(r.c, r.ox, r.oy); ctx.restore(); }
    else if (d.k === 'corpse') { const c = G.corpseOf(d.u.spr); ctx.save(); ctx.translate(d.x | 0, d.y | 0); if (d.face < 0) ctx.scale(-1, 1); ctx.drawImage(c.c, (-c.c.width * 0.6 + (c.dx || 0)) | 0, -c.c.height + 2 + (c.dy || 0)); ctx.restore(); }
  }
  if (B.groundFx && B.groundFx.length) B.groundFx = B.groundFx.filter((g) => g.draw(ctx, B.time, time) !== false); // spell circles, clouds: on the ground, under everyone
  for (const it of B.items) { if (it.inB) continue; // (still in a corpse, which shows it: battle.js inCorpse) // a thrown weapon lying where it fell (the thrower's own, laid flat), fading after a few seconds
    const age = it.t != null ? B.time - it.t : 0, al = it.keepFor && it.keepFor.alive ? 1 : Math.max(0, Math.min(1, 6 - age)), im = it.img || (it.owner && G.weaponImg ? G.weaponImg(it.owner) : null); if (al <= 0) continue; ctx.globalAlpha = al;
    if (im) { ctx.save(); ctx.translate(Math.round(it.x), Math.round(it.y - 1)); if ((it.x * 7 | 0) % 2) ctx.scale(-1, 1); ctx.rotate(-im.axis + 0.12); ctx.drawImage(im.c, -Math.round(im.cx), -Math.round(im.cy)); ctx.restore(); }
    else { ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(it.x - 3, it.y); ctx.lineTo(it.x + 3, it.y - 1); ctx.stroke(); }
    if (age < 1.2 && (time * 4 | 0) % 2) { ctx.fillStyle = '#fff'; ctx.fillRect(it.x | 0, (it.y - 3) | 0, 1, 1); } ctx.globalAlpha = 1; }
  }, 'ground'); G.sure(ctx, () => { // team rings + flyer shadows
  for (const u of B.units) if (u.alive) {
    if (u.gone === 'burrow') { // moving dirt mound
      if (u.def.holeFight) { // the wurm's bulge: a heaving hump of earth at the head of its tunnel, clods tumbling off it
        if (u.dive) continue; // (still pouring itself into its new hole: drawn as the arch)
        const col = u._trail && u._trail.colAt ? u._trail.colAt(u.x, u.y + 12) : T.dirtCol ? T.dirtCol() : [110, 80, 55], sh = (m) => `rgb(${Math.min(255, col[0] * m) | 0},${Math.min(255, col[1] * m) | 0},${Math.min(255, col[2] * m) | 0})`, hv = 1 + Math.sin(time * 14 + u.anim) * 0.12;
        const bump = (cx, cy, rx, ry, c2) => { ctx.fillStyle = c2; for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) { const q = 1 - (dy / ry) ** 2; if (q <= 0) continue; const w = rx * Math.sqrt(q); ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), Math.max(1, Math.round(w * 2)), 1); } };
        bump(u.x, u.y + 1, 10, 4.2 * hv, sh(0.5)); bump(u.x, u.y - 0.5, 8.5, 3.6 * hv, sh(0.85)); bump(u.x - 1, u.y - 2.5 * hv, 5, 1.6, sh(1.15));
        ctx.fillStyle = sh(0.4); for (let k = 0; k < 4; k++) ctx.fillRect(Math.round(u.x - 6 + k * 4 + Math.sin(time * 9 + k) * 1.5), Math.round(u.y - 1 - (k % 2)), 1, 2); // cracks
        continue; }
      if (u._tm && G.THORN && G.THORN.mound) { G.THORN.mound(ctx, u, T, time, B); continue; } // (the Thorn Mother's ridge: js/units/thornmother.js)
      const r = Math.max(5, u.rad * 0.8); ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.ellipse(u.x, u.y, r, r * 0.45, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a5a40'; ctx.beginPath(); ctx.ellipse(u.x - 1, u.y - 2, r * 0.7, r * 0.3, 0, 0, 7); ctx.fill(); continue;
    }
    if (u.gone) continue;
    if (u.def.holeFight && G.WurmFx) { G.WurmFx.hole(ctx, u.x, u.y, 'back', T.dirtCol ? T.dirtCol() : [110, 80, 55]); } // its burrow (the near lip is drawn over it, below)
    const fly = u.alt + u.z;
    let hx = 0, hk = 1; if (u.def.hop && G.Motion) { const M = G.Motion.pose(u, time, B); hx = M.dx * G.Motion.faceOf(u); if (!G.still(u)) hk = 1 - Math.min(0.4, Math.max(0, -M.dy) / 28); } // a hopper: under the box as drawn, smaller while it's up
    if (u.pullA || u._lg) { const g = G.lungeOf(u, B); if (g) hx += g[0]; } let hy = 0; if (u._dg) { const g = G.sidestep(u, B); if (g) { hx += g[0]; hy = g[1]; if (!G.LOW && g[4] < 0.42) { const q = g[4] / 0.42, d = u._dg, col = ['#a8d890', '#dceca8', '#c0ecd4']; for (let i = 0; i < 3; i++) { const s = i - 1; ctx.globalAlpha = 0.75 * (1 - q) * (i === 1 ? 1 : 0.8); ctx.fillStyle = col[i]; ctx.fillRect(Math.round(u.x + s * 4 - d.ax * 5 * q + Math.sin(q * 5 + i * 2) * 2), Math.round(u.y - fly - 3 - i * 3 - 5 * Math.sin(q * 2.6) + s), 2, 1); } ctx.globalAlpha = 1; } } } // (a few leaves stirred up where it stood)
    const sunk = u._tm && u._tm.sk > 0 ? Math.min(1, u._tm.sk * 1.6) : 0; if (sunk >= 1) continue; if (sunk) hk *= 1 - sunk; // (going into the ground: her shadow and the ring go with her)
    if (!u.def.holeFight) G.Kept.oval(ctx, u.x + hx, u.y + hy, u.rad * (fly > 4 ? 0.8 : 1) * hk, u.rad * 0.4 * hk, '#000', 0.28 * (0.5 + 0.5 * hk)); // (a burrow is its own shadow)
    if (u.invis > 0 && u.team === 1) continue;
    if (sunk) ctx.globalAlpha = 1 - sunk; if (G.CBC) { if (hy) ctx.translate(0, hy); G.CBC.ring(ctx, u, hx); if (hy) ctx.translate(0, -hy); } else G.Kept.oval(ctx, u.x + hx, u.y + hy, u.rad + 1.5, u.rad * 0.45 + 1, u.team ? 'rgba(255,70,60,0.75)' : 'rgba(70,140,255,0.8)', 1, 1);
    if (sunk) ctx.globalAlpha = 1; if (u.elder) G.elderRing(ctx, u, time);
  } }, 'shadows'); G.sure(ctx, () => {
  // y-sorted world
  const list = T.drawables(time);
  if (B.beams) for (const b of B.beams) if (b.ge && G.StalkEyes.away(b.ge, b)) list.push({ y: b.ge.y - 0.2, draw: (c) => G.StalkEyes.beam(c, b) }); // (the Gallows Squid's eye looks away from you: its ray starts behind it)
  for (const u of B.units) if (u.alive && !u.gone) { const hp = u._hop && G.SkullHermits.at(u, B); list.push({ y: hp ? hp.y : u.pullA && u.pullA.v && u.y < u.pullA.v.y + 0.3 && u.y > u.pullA.v.y - 14 ? u.pullA.v.y + 0.3 : u.y, who: u.def.id, draw: (c) => drawUnit(c, u, time) }); } // whoever stands (or flies over ground) lower on the field is in front, always (wrenching its weapon out of somebody: before him)
  for (const u of B.units) if (u.alive && !u.gone && u.def.holeFight && G.WurmFx) list.push({ y: u.y + 0.5, draw: (c) => G.WurmFx.hole(c, u.x, u.y, 'front', T.dirtCol ? T.dirtCol() : [110, 80, 55]) }); // the burrow's near lip, over the wurm's base
  for (const p of B.proj) { p._farS = shotBack(p); if (p._farS === 1) list.push({ y: p.src.y - 0.2, draw: () => drawShot(p) }); } // (shot away from you: behind the shooter's back)
  if (B.dying && G.WurmFx) for (const d of B.dying) if (d.hole) { G.WurmFx.hole(ctx, d.x, d.y, 'back', d.hole); list.push({ y: d.y + 0.5, draw: (c) => G.WurmFx.hole(c, d.x, d.y, 'front', d.hole) }); } // a dying wurm keeps its burrow
  if (B.dying) for (const d of B.dying) list.push({ y: d.y - 0.5, who: 'fallen', draw: (c) => drawDying(c, d) });
  if (B.sortFx && B.sortFx.length) { B.sortFx = B.sortFx.filter((o) => !(o.done && o.done(B.time))); for (const o of B.sortFx) { if (o.slices) o.slices(list, B.time, time); else list.push({ y: o.y, draw: (c) => o.draw(c, B.time, time) }); } } /* (slices: one that reaches over several depths, a chain say, lays each stretch of it into the list where it is) */ // standing effects sorted into the field (the wurm's dive)
  ringSlices(list); ropeSlices(list); // rings and flung dust: each stretch of a ring in its own depth, the back of it behind whoever it goes round, the front before him; chains and whips in the air: each stretch in its own depth, behind whoever stands in front of it
  if (T.occluders) { // trees / props with something standing behind them are drawn again in depth order (see T.occluders)
    const act = [];
    for (const u of B.units) if (u.alive && !u.gone && u.spr) { const h = u.spr.h || 30, w = Math.max(8, u.rad * 1.3), up = (u.alt || 0) + (u.z || 0), fore = G.Fore.mark(u, time); act.push({ x0: u.x - w, x1: u.x + w, y0: u.y - up - h, y1: u.y - up + 2, y: u.y, fore }); const e = u._e8; if (up < 6 && e && e.c && e.c.width > w * 2.6) { const k = u.elderK || 1, s = (u._e8s || 1) < 0 ? -k : k, a = u.x - e.ax * s, b = a + e.c.width * s; act.push({ x0: Math.min(a, b) + 4, x1: Math.max(a, b) - 4, y0: u.y - up - Math.min(34, e.ay * k * 0.5), y1: u.y - up, y: u.y, fore }); } } // (and low over the ground as far as its picture goes: a cleaver dragged along, a tail go behind a tree like the body they belong to)
    if (B.dying) for (const d of B.dying) { const r = Math.max(16, d.u && d.u.rad ? d.u.rad * 2.2 : 0), h = Math.max(30, d.u && d.u.spr ? d.u.spr.h : 0), up = d.up || 0; act.push({ x0: d.x - r, x1: d.x + r, y0: d.y - up - h, y1: d.y + 2, y: d.y - 0.5, fore: d.dz && G.Deaths.fore ? G.Deaths.fore(d) : null }); }
    for (const d of B.decals) if (d.k === 'dead' && d.r && d.r.c) { const a = d._act || (d._act = ((r, s, x, y) => ({ x0: s > 0 ? x + r.ox : x - r.ox - r.c.width, x1: s > 0 ? x + r.ox + r.c.width : x - r.ox, y0: y + r.oy, y1: y + r.oy + r.c.height, y: d.y - 0.5, fore: G.Fore.of(r.c, -r.ox, -r.oy, x, y, s) }))(d.r, d.face < 0 ? -1 : 1, d.x | 0, d.y | 0)); act.push(a); } // (the fallen lie on the ground like the ground itself: what stands nearer than they lie goes over them again)
    if (B.critters && B.critters.list) for (const c of B.critters.list) if (!c.dead && !c.gone) { const up = c.alt || 0; act.push({ x0: c.x - 6, x1: c.x + 6, y0: c.y - up - 10, y1: c.y - up + 1, y: c.y - 0.3 }); }
    if (B.sortFx) for (const o of B.sortFx) { if (o.box) o.box(act); else if (typeof o.x === 'number' && typeof o.y === 'number') { const r = o.r > 0 && o.r < 60 ? o.r : 7, z = o.z > 0 ? o.z : 0; act.push({ x0: o.x - r, x1: o.x + r, y0: o.y - z - r * 2, y1: o.y - z + r, y: o.y }); } } // (and what stands among them without being one of them. box(act): it says itself how far it goes: { x0, x1, y0, y1, y })
    for (const o of list) if (o.env) { const e = o.env; o.y = G.Fore.cap(act, e[0], e[1], e[2], o.y, e[0], e[1], o.y); } // (the camp's fence and tents, a castle's towers, a ship's masts)
    for (const o of T.occluders(time, act)) list.push(o); }
  G.sureAll(ctx, list.sort((a, b) => a.y - b.y), (o) => o.draw(ctx), 'field'); }, 'field'); G.sure(ctx, () => {
  if (B.airFx && B.airFx.length) B.airFx = B.airFx.filter((g) => g.draw(ctx, B.time, time) !== false); // spell light: pillars, beams, storms over the field
  // projectiles
  for (const p of B.proj) if (!p._farS) drawShot(p);
  }, 'shots'); G.sure(ctx, () => { // particles
  for (const p of B.parts) {
    if (p.gh || p.flat) continue; if (p.fade) ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2.5));
    if (p.k === 'shard') { G.drawShard(ctx, p); continue; }
    ctx.fillStyle = p.c; if (p.k === 'gib') ctx.fillRect(p.x | 0, (p.y - p.z) | 0, p.w, p.h); else ctx.fillRect((p.x - p.s / 2) | 0, (p.y - p.z - p.s / 2) | 0, p.s, p.s);
    ctx.globalAlpha = 1;
  }
  if (T.drawAmbient) T.drawAmbient(ctx, time);
  if (B.sweepFx && B.sweepFx.length) G.drawSweeps(ctx, B); // big units' swarm sweeps: slash arcs, claw swipes, tail dust, slam cracks
  for (const r of B.rings) if (r.fill) { ctx.globalAlpha = Math.min(1, r.t * 3); ctx.fillStyle = r.c; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.55, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } // (the others lie on the ground among the units: ringSlices)
  if (B.beams) for (const b of B.beams) { if (b.ge) { if (!G.StalkEyes.away(b.ge, b)) G.StalkEyes.beam(ctx, b); continue; } const k = Math.max(0, b.t / b.T); if (b.u && b.u.alive && b.u._cp) { const q = G.Cast.pt(b.u, B); if (q.drawn) { b.x1 = q.x; b.y1 = q.y - q.z; } } // (it stays on the staff it comes from)
    ctx.globalAlpha = 0.35 * k; ctx.strokeStyle = b.col; ctx.lineWidth = b.w * 2.4; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    ctx.globalAlpha = k; ctx.lineWidth = b.w; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, b.w * 0.35); ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); ctx.globalAlpha = 1; }
  for (const b of B.bolts) { if (b.hid && B.time < b.hid) continue; /* (another way of drawing it: a thrown bolt, js/eight/beasts.js G.StormThrow) */ if (b.u && b.u.alive && b.u._cp) { const q = G.Cast.pt(b.u, B); if (q.drawn) b.pts[0] = [q.x, q.y - q.z]; } for (const [w, c] of [[3, b.col || '#6a8aff'], [1, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); b.pts.forEach(([x, y], i) => { const jx = i && i < b.pts.length - 1 ? (Math.random() - 0.5) * 6 : 0; i ? ctx.lineTo(x + jx, y) : ctx.moveTo(x, y); }); ctx.stroke(); } }
  }, 'effects'); G.sure(ctx, () => { // bars
  // always just above the head (the top of the standing sprite, ignoring thin spear shafts and antennae), flyers at
  // their altitude; only when that would leave the view (under the title bar, B.viewTop) are they held at its edge
  for (const u of B.units) if (u.alive && !u.gone && !(u.invis > 0 && u.team === 1) && !u.def.noBar) {
    const hb = u.elder || u.elderK > 1 ? Math.max(G.barH(u), u._crH || 0) * u.elderK + 2 : G.barH(u), large = u.big || hb > 34;
    const icons = G.unitIcons(u), per = 6, rows = Math.ceil(icons.length / per), boss = skullOf(u);
    const w = Math.max(12, Math.min(48, u.rad * 2 + 4)), x = (u.x - w / 2) | 0, hpH = large ? 3 : 2, caster = u.manaMax > 0 && !u.summoned && /^(mage|summoner|support)$/.test(u.def.cls), mH = u.manaMax ? (large || caster ? 2 : 1) : 0;
    let top = Math.round(u.y - u.alt - u.z - hb + (u._low || 0) - 3 - hpH - (mH ? mH + 1 : 0) - (u.lift && G.Props ? G.Props.barLift(u) : 0)); // (a rock held overhead lifts it)
    if (B.viewTop != null) top = Math.max(top, Math.ceil(B.viewTop) + 3 + rows * 10 + (boss === 'boss' ? 11 : boss ? 7 : 0));
    const crest = u.team === 0 && !u.summoned && ((u.card.tier || 1) >= 2 || u.def.rarity === 'mythic') ? 2 : 0; // silver+ bars wear a crest on top
    const swarm = u.team === 1 && !boss && (u._swm != null ? u._swm : (u._swm = u.summoned || (u.card.n || G.tierStats(u.def, u.tier).count || 1) > 1 ? 1 : 0)); // (the enemy's packs show theirs once they are hurt, however tall they stand: user, 26 Dec: "Enemy swarm troops' healthbars don't need to show up until damaged")
    if (u.hp < u.maxhp || boss || ((large || caster) && !swarm)) { // (large creatures always show theirs, and so do those who live by their mana: a Necromancer at the back is seldom hurt, and his next spell is what you watch for)
      const fw = Math.ceil(w * Math.max(0, u.hp) / u.maxhp), clk = u.clock; // (clock: nothing can put it down for a moment, and this is how long: a bar of light that runs out in place of its health, js/units/undefeated.js)
      barFrame(ctx, u, x, top, w, hpH + (mH ? mH + 1 : 0), boss);
      if (!G.CBC || clk != null) { ctx.fillStyle = u.team ? '#4a1418' : '#123a1c'; ctx.fillRect(x, top, w, hpH); // the lost part stays visible, dark
      ctx.fillStyle = u.team ? '#ff3e50' : '#3ee070'; ctx.fillRect(x, top, fw, hpH);
      ctx.fillStyle = u.team ? '#ff9aa4' : '#a8ffbc'; ctx.fillRect(x, top, fw, 1); }
      if (clk != null) { const cw = Math.ceil(w * clk), hot = clk < 0.3 && ((time * 8) | 0) % 2; ctx.fillStyle = '#4a3410'; ctx.fillRect(x, top - 1, w, hpH + 1); ctx.fillStyle = hot ? '#ffffff' : '#ffd23a'; ctx.fillRect(x, top - 1, cw, hpH + 1); ctx.fillStyle = '#fff8d8'; ctx.fillRect(x, top - 1, cw, 1); } else if (G.CBC) G.CBC.bar(ctx, u, x, top, w, fw, hpH); // (colorblind modes: js/colorsafe.js)
      if (mH) { const my = top + hpH + 1; ctx.fillStyle = '#16223a'; ctx.fillRect(x, my, w, mH); ctx.fillStyle = G.CBC ? G.CBC.mana : '#4aa8ff'; ctx.fillRect(x, my, Math.ceil(w * u.mana / u.manaMax), mH); }
    }
    const pp = u.pips ? 4 : 0; if (pp) { const [n, m] = u.pips, x0 = Math.round(u.x - (m * 3 - 1) / 2), y0 = top - 4 - crest; ctx.fillStyle = '#0a0608'; ctx.fillRect(x0 - 1, y0 - 1, m * 3 + 1, 4); for (let i = 0; i < m; i++) { ctx.fillStyle = i < n ? '#ffb45a' : '#4a3a34'; ctx.fillRect(x0 + i * 3, y0, 2, 2); } } // (pips: how many of its steps it has climbed)
    // status and buff icons in rows of up to six above the bar (a boss is marked by the skull on its bar, no crown)
    for (let r = 0; r < rows; r++) {
      const row = icons.slice(r * per, r * per + per), sx = Math.round(u.x - (row.length * 10 - 1) / 2), iy = top - 12 - crest - pp - r * 10;
      row.forEach(([k, pol], i) => { ctx.drawImage(G.statusIcon(k, pol), sx + i * 10, iy); B.iconHits.push({ x: sx + i * 10, y: iy, k, pol, u }); });
    }
    if (u.hawkT > B.time) G.HawkCall.sign(ctx, B, u, top - 3 - crest - pp - rows * 10); // (marked by a ranger's hawk)
  }
  }, 'bars'); G.sure(ctx, () => { ctx.textAlign = 'center';
  for (const num of [false, true]) for (const t of B.texts) { if (t.num === undefined) t.num = G.isNum(String(t.s)); if (t.num !== num) continue; /* (words first, the numbers over them) */ ctx.globalAlpha = Math.min(1, t.t * 3); if (!(G.hitNum && G.hitNum(ctx, t.s, t.x, t.y, G.sg ? G.sg(t.c) : t.c, 7 * t.sz))) G.txt(ctx, t.s, t.x, t.y, t.c, 7 * t.sz, 'center'); ctx.globalAlpha = 1; } }, 'words');
  ctx.restore();

  // one shot in flight
  function drawShot(p) {
    if (p.hold && p.t < p.hold && p.src && G.Cast.gun(p.src.def)) return; // (still in the barrel)
    const q0 = p.hold && p.t < p.hold && p.src && p.src.alive && G.Cast ? G.Cast.pt(p.src, B) : null, held = q0 && q0.drawn; let x = held ? q0.x : p.x, y = held ? q0.y - q0.z : p.y - p.z; // (still in the hand: just where the hand is drawn)
    if (p.kind === 'arrow' && p.basic && !p.hold && p.src && p.src.alive && !p.look) { const l = Math.min(0.12, p.T * 0.42); if (p.t < l) return; const s = Math.min(1, (p.t - l) / (p.T - l)); x = p.sx + (p.tx - p.sx) * s; y = p.sy + (p.ty - p.sy) * s - (p.sz + (p.tz - p.sz) * s + p.arc * 4 * s * (1 - s)); } // (seen from the moment the string is let go: until then it is the one on the bow, in the archer's own picture. It strikes when it always did)
    if (p.look) { p.look(ctx, p, x, y, B.time); return; } // a spell's own missile (js/spellfx.js)
    switch (p.kind) {
      case 'arrow': { const a = Math.atan2((p.ty - p.tz) - (p.sy - p.sz), p.tx - p.sx); const cs = Math.cos(a), sn = Math.sin(a), ln = (d0, d1, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - cs * d0, y - sn * d0); ctx.lineTo(x - cs * d1, y - sn * d1); ctx.stroke(); };
        ln(-1.8, 0, 1, '#2a1a12'); ln(0, 8.6, 1.9, '#2a1a12'); ln(-0.4, 1.6, 0.8, '#ffffff'); ln(1.6, 6.4, 0.8, '#c89a66'); ln(6.4, 8, 1.1, '#f0eade'); break; } // (a dark edge, or it is lost on snow: steel tip, shaft, feathers)
      case 'weapon': G.drawThrownWeapon(ctx, p, x, y); break; // the thrower's own weapon, tumbling (spears point-first)
      case 'boulder': if (p.img && G.Props) { G.Props.drawProj(ctx, p, x, y); break; } { // scales with the thrower; a jagged, spinning rock with shading and dirt crumbs
        const r = p.size || Math.max(4, Math.min(9, ((p.src && p.src.rad) || 8) * 0.42)), sp = (p.t || 0) * 7;
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(sp);
        ctx.fillStyle = '#3e3630'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, k = r * (0.82 + ((i * 37) % 5) * 0.06); ctx.lineTo(Math.cos(a) * (k + 1), Math.sin(a) * (k + 1)); } ctx.fill();
        ctx.fillStyle = '#6a6058'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, k = r * (0.82 + ((i * 37) % 5) * 0.06); ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k); } ctx.fill();
        ctx.fillStyle = '#8a8078'; ctx.fillRect(-r * 0.55, -r * 0.6, r * 0.6, r * 0.45); ctx.fillStyle = '#4e463e'; ctx.fillRect(r * 0.1, r * 0.2, r * 0.5, r * 0.4);
        ctx.fillStyle = '#5a7a3a'; if (r > 5) ctx.fillRect(-r * 0.2, -r * 0.85, r * 0.5, 2); ctx.restore();
        break; }
      case 'needle': G.Plants.needle(ctx, p, x, y); break; // a thistle's needle, a puff of spores, a mote of sun (js/units/plants.js)
      case 'spore': G.Plants.spore(ctx, p, x, y); break;
      case 'sunray': G.Plants.ray(ctx, p, x, y); break;
      case 'web': if (G.SpiderQueen) G.SpiderQueen.drawWeb(ctx, p, x, y); break; // the Spider Queen's web shot (js/units/spiderqueen.js)
      case 'prop': if (G.Props) G.Props.drawProj(ctx, p, x, y); break; // a rock / log / trunk hurled by a giant (js/props.js)
      case 'rock': G.drawPebble(ctx, x, y, p.size || Math.max(2, Math.min(3.6, ((p.src && p.src.rad) || 6) * 0.3)) * (p.crit ? 1.3 : 1), p.t * 12 * (p.dir || 1)); break; // a tumbling stone
      case 'pot': if (p.src && p.src.def.passive === 'gob_blimp') { const X = Math.round(x), Y = Math.round(y); for (let j = -4; j <= 4; j++) { const w = [2, 3, 4, 4, 4, 4, 4, 3, 2][j + 4]; ctx.fillStyle = '#14121a'; ctx.fillRect(X - w, Y + j, w * 2 + 1, 1); if (Math.abs(j) < 4) { ctx.fillStyle = j < 0 ? '#4a4a56' : '#34343e'; ctx.fillRect(X - w + 1, Y + j, w * 2 - 1, 1); } } ctx.fillStyle = '#8a8a98'; ctx.fillRect(X - 2, Y - 2, 2, 1); ctx.fillStyle = '#c0a070'; ctx.fillRect(X + 1, Y - 5, 1, 1); ctx.fillRect(X + 2, Y - 6, 1, 1); ctx.fillStyle = Math.sin(p.t * 60) > 0 ? '#fff2a0' : '#ffb040'; ctx.fillRect(X + 3, Y - 7, 1, 1); break; } // (the blimp's bomb, as it hung on the winch)
        ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#ffb040'; ctx.fillRect(x - 1, y - 3, 1, 1); break;
      case 'arcane': if (p.eye && G.StalkEyes) { G.StalkEyes.bolt(ctx, p); break; } ctx.fillStyle = '#8af0ff'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2); break;
      case 'bolt': case 'poison': case 'frost': case 'acid': case 'eye': case 'radiant': {
        const col = p.color || B.FX.PCOL[p.kind], r = p.size || (p.aoe ? 4 : 3);
        ctx.globalAlpha = 0.35; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2);
        if (p.kind === 'frost') { ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x - r - 1, y, 1, 1); ctx.fillRect(x + r, y - 1, 1, 1); }
        break; }
      case 'lightning': { if (p.src && p.src._sf && G.StormThrow) { G.StormThrow.dart(ctx, p, x, y, B.time, held); break; } const col = p.color || '#9ad0ff'; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 5, y - 2); ctx.lineTo(x - 1, y + 1); ctx.lineTo(x + 1, y - 2); ctx.lineTo(x + 5, y + 1); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2); break; }
      case 'chain': { const col = p.color || '#b0b0b8', sx = p.src ? p.src.x : p.sx, sy = p.src ? p.src.y - (p.src.alt || 0) - p.src.spr.h * 0.6 : p.sy - p.sz; ctx.strokeStyle = '#3a3036'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([2, 1]); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = col; ctx.fillRect(x - 2, y - 2, 4, 4); break; }
      default: { const s = p.kind === 'meteor' ? 9 : p.kind === 'fireball' ? 5 : 2; ctx.fillStyle = '#ff5a14'; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe080'; ctx.beginPath(); ctx.arc(x, y, s * 0.5, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(p.x - 1, p.y, 3, 1);
  }
  // Whoever is turned away from you shoots away from you: his shot is on the far side of him, so it is drawn behind his back (1), and not at all while it would lie
  // on his health bar (2), till it is clear of both. (User, 26 Dec: "Ensure pallbearers green circle upon charging his ranged attack doesn't overlap his face if he's facing away, clipping through his health")
  function shotBack(p) {
    const u = p.src; if (p._shClr || !u || !u.alive || u.gone || !u.spr || !BACKSHOT.has(p.kind) || (p.look && !u.def.shotLook) || p.eye || u._sf || !u._e8n || !(p.ty < p.sy - 2) || (u._e8n[0] !== 'n' && p.sy - p.ty < 0.5 * Math.hypot(p.tx - p.sx, p.ty - p.sy))) return 0; // (or about to turn that way)
    const q0 = p.hold && p.t < p.hold && G.Cast ? G.Cast.pt(u, B) : null, held = q0 && q0.drawn, x = held ? q0.x : p.x, y = held ? q0.y - q0.z : p.y - p.z, r = p.kind === 'arrow' ? 6 : p.look ? 9 : (p.size || (p.aoe ? 4 : 3)) + 2, dx = Math.abs(x - u.x);
    const hb = G.barH(u), head = u.y - (u.alt || 0) - (u.z || 0) - hb, bar = head - 10, bw = Math.max(12, Math.min(48, u.rad * 2 + 4)) / 2 + 2, w = Math.max(u.rad + 3, Math.min(hb * 0.42, u.rad * 2));
    if (y + r < bar || (dx > w + r && (dx > bw + r || y - r > head))) { p._shClr = 1; return 0; }
    return y - r < head && dx < bw + r ? 2 : 1;
  }

  function drawDying(c, d) {
    if (d.dz) { G.Deaths.draw(c, d); return; } if (d.hs || (d.u && d.u._felled)) return; // (js/deaths.js)
    if (d.st) { const s = d.st, a = d.age || 0, k = Math.min(1, Math.max(0, a - 0.06) / 0.4), v = G.pixPose(s.c, s.ax, s.ay, 0, 1, 1 - 0.05 * k * k * (3 - 2 * k), 0); c.save(); c.translate(s.x, s.y); if (s.sx < 0) c.scale(-1, 1); if (s.k !== 1) c.scale(s.k, s.k); c.translate(s.dx, s.dy); G.putPose(c, v, -v.ax, -v.ay); if (a < 0.08) { const w = G.pixPose(s.c, s.ax, s.ay, 0, 1, 1, 0, '#ffffff'); c.globalAlpha *= 0.8; G.putPose(c, w, -w.ax, -w.ay); } c.restore(); return; } // (as it stood, its knees giving a little: the longer it takes the more)
    if (d.rag) { const a = d.age || 0; G.Ragdoll.draw(c, d.rag, { white: a < 0.08 ? 0.8 : 0 }); return; }
    if (d.f.stk && G.StalkEyes) { G.StalkEyes.drawDead(c, d); return; } // (the Gallows Squid: its arms go limp one after another)
    const p = Math.min(1, d.t / d.T), f = d.ff || d.f, ea = (q) => q * q;
    if (d.alt > 0) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(d.x, d.y, d.rad * 0.7, d.rad * 0.3, 0, 0, 7); c.fill(); }
    c.save(); c.translate(Math.round(d.x), Math.round(d.y - d.alt)); if (d.face < 0) c.scale(-1, 1);
    let alpha = 1, darken = 0;
    if (d.alt > 0) c.rotate(d.spin); // nose dips as it drops
    else switch (d.body) {
      case 'biped': { const bb = G.bboxOf(f.c), oyE = -((d.sign > 0 ? bb.x1 - f.ax : f.ax - bb.x0) - 1);
        let k, ang, oy; if (p < 0.72) { k = ea(p / 0.72); ang = d.sign * Math.PI / 2 * k; oy = oyE * k; }
        else { const q = (p - 0.72) / 0.28, b = Math.sin(q * Math.PI); ang = d.sign * Math.PI / 2 * (1 - 0.07 * b); oy = oyE - b * (d.big ? 3 : 2); }
        c.translate(0, Math.round(oy)); c.rotate(ang); darken = p * 0.36; break; }
      case 'quad': case 'serpent': { let sy, sx = 1, rot;
        if (p < 0.3) { const q = p / 0.3; sy = 1 - 0.16 * q; rot = -0.06 * Math.sin(q * Math.PI); }
        else if (p < 0.82) { const q = Math.pow((p - 0.3) / 0.52, 1.6); sy = 0.84 - 0.26 * q; sx = 1 + 0.06 * q; rot = 0.1 * q; }
        else { const q = (p - 0.82) / 0.18; sy = 0.58 + 0.03 * Math.sin(q * Math.PI); sx = 1.06; rot = 0.1; }
        if (d.body === 'serpent') { rot = 0; sx = Math.min(sx, 1.02); sy = Math.max(sy, 0.55); }
        c.rotate(rot); c.scale(sx, sy); darken = p * 0.36; break; }
      case 'spider': { const bb = G.bboxOf(f.c), hh = bb.y1 - bb.y0;
        if (p < 0.5) { c.scale(1, 1 - 0.5 * (p / 0.5)); } else { const q = (p - 0.5) / 0.5; c.translate(0, -hh * 0.5 * q); c.scale(0.92 + 0.08 * (1 - q), -0.5 * q || -0.001); }
        darken = p * 0.36; break; }
      case 'blob': { const q = ea(Math.min(1, p / 0.7)); c.scale(1 + 0.22 * q, 1 - 0.62 * q); darken = p * 0.36; break; }
      case 'bones': { const q = ea(Math.min(1, p / 0.7)); c.translate((Math.random() - 0.5) * (1 - q), 0); c.scale(1 + 0.15 * q, 1 - 0.8 * q); alpha = 1 - Math.max(0, (p - 0.75) / 0.25); break; }
      case 'construct': { c.translate(0, Math.round(d.h * 0.3 * p)); c.scale(1 + 0.12 * p, 1 - 0.45 * p); alpha = 1 - p; break; }
      case 'spirit': { c.translate(0, -12 * p); c.scale(1 + 0.35 * p + Math.sin(p * 20) * 0.04, 1 + 0.15 * p); alpha = Math.pow(1 - p, 1.3); break; }
    }
    if (alpha < 1) c.globalAlpha = Math.max(0, alpha);
    c.drawImage(f.c, -Math.round(f.ax), -Math.round(f.ay));
    if (darken > 0) { c.globalAlpha = darken * alpha; c.drawImage(G.tintOf(f.c, d.mat === 'flesh' ? '#280606' : '#0a080c'), -Math.round(f.ax), -Math.round(f.ay)); }
    if ((d.age || 0) < 0.08) { c.globalAlpha = 0.8; c.drawImage(G.whiteOf(f.c), -Math.round(f.ax), -Math.round(f.ay)); }
    c.restore();
  }
  // a spinning attack: the weapon sweeps a full circle round the body (a crisp pixel arc on the ground-plane ellipse,
  // its near half in front of the body, its far half behind), a dust swirl turns at the feet and wind streaks whip round
  // where the weapon's tip is in a frame (the farthest-forward solid pixels), cached per frame canvas
  function tipOf(f) {
    const tipCache = G._tipCache || (G._tipCache = new WeakMap());
    let t = tipCache.get(f.c); if (t) return t;
    const W = f.c.width, H = f.c.height, d = f.c.getContext('2d').getImageData(0, 0, W, H).data; let x1 = -1;
    for (let x = W - 1; x >= 0 && x1 < 0; x--) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 60) { x1 = x; break; }
    let sy = 0, n = 0; for (let x = Math.max(0, x1 - 2); x <= x1; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 60) { sy += y; n++; }
    t = { r: Math.max(6, x1 - f.ax), h: Math.max(3, f.ay - (n ? sy / n : f.ay * 0.5)) }; tipCache.set(f.c, t); return t;
  }
  // where the tail's tip is in a frame (the farthest-back solid pixels), cached per frame canvas
  function tailOf(f) {
    const cache = G._tailCache || (G._tailCache = new WeakMap());
    let t = cache.get(f.c); if (t) return t;
    const W = f.c.width, H = f.c.height, d = f.c.getContext('2d').getImageData(0, 0, W, H).data; let x0 = -1;
    for (let x = 0; x < W && x0 < 0; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 60) { x0 = x; break; }
    let sy = 0, n = 0; for (let x = x0; x <= Math.min(W - 1, x0 + 2); x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 60) { sy += y; n++; }
    t = { r: Math.max(8, f.ax - x0), h: Math.max(2, f.ay - (n ? sy / n : f.ay * 0.5)) }; cache.set(f.c, t); return t;
  }
  // a tail whip (js/motion.js): the tail lashes from behind round the near side to the front. Its path is a crescent on
  // the ground-plane ellipse at the tail's height: a hard bright leading edge, motion-blur bands trailing behind it, and
  // dust kicked up underneath where it skims the ground. The far part draws behind the body, the near part in front
  function whipFx(c, u, f, x, y, vf, p, front) {
    const TW = G.Motion.TW, e0 = (p - TW[0] + 0.04) / (TW[1] - TW[0] + 0.04); if (e0 <= 0 || p > TW[1] + 0.2) return;
    const fade = p > TW[1] ? 1 - (p - TW[1]) / 0.2 : 1, e = Math.min(1, e0), lead = Math.PI * (1 - e * e * (3 - 2 * e)); // the tip's angle: PI = behind, 0 = in front
    const tp = tailOf(f), r = Math.max(10, Math.min(95, tp.r * 1.05)), h = Math.max(2, Math.min(f.ay * 0.6, tp.h * 0.8)), flat = 0.34;
    const P = (a, rr, hh) => [x + vf * Math.cos(a) * rr, y - hh + Math.sin(a) * rr * flat];
    const span = 1.9 * Math.min(1, e0 * 1.6), n = Math.max(14, Math.round(r * 1.1));
    for (let i = 0; i <= n; i++) { const q = i / n, a = lead + span * q; if (a > Math.PI + 0.35) break; if ((Math.sin(a) > 0) !== front) continue;
      const al = fade * Math.pow(1 - q, 1.4);
      for (const [rk, dh, ak, col, w] of [[1, 0, 1, q < 0.08 ? '#ffffff' : '#f4eee2', 2], [0.93, -1, 0.7, '#e2dacb', 2], [0.84, -2, 0.45, '#cfc6b4', 1], [0.74, -3, 0.25, '#bdb3a0', 1]]) {
        const [px, py] = P(a, r * rk, h + dh); c.globalAlpha = al * ak; c.fillStyle = col; c.fillRect(Math.round(px), Math.round(py), w, rk === 1 && q < 0.35 ? 2 : 1); }
      if (u.alt + u.z < 3 && i % 3 === 0 && q < 0.5) { const [gx, gy] = P(a, r * 0.95, 0); c.globalAlpha = al * 0.5; c.fillStyle = i % 2 ? '#d8c49a' : '#b89e70'; c.fillRect(Math.round(gx), Math.round(gy), 2, 1); }
    }
    c.globalAlpha = 1;
  }
  function spinFx(c, u, f, x, y, vf, th, time, front) {
    const tp = tipOf(f), reach = Math.max(8, Math.min(60, tp.r)), hw = Math.min(f.ay * 0.8, Math.max(4, tp.h)), flat = 0.32;
    const P = (a, r, h) => [x + vf * Math.cos(a) * r, y - h + Math.sin(a) * r * flat];
    if (u.spinTrail !== 0) { // the blade's trail: the last ~130 degrees of the sweep, brightest at the edge
      const n = Math.max(10, Math.round(reach * 1.6));
      for (let i = 0; i <= n; i++) { const q = i / n, a = th - 2.3 * (1 - q); if ((Math.sin(a) > 0) !== front) continue;
        const [px, py] = P(a, reach, hw), al = 0.15 + q * 0.8; // a solid crescent: bright edge, a softer band inside it
        c.globalAlpha = al; c.fillStyle = q > 0.9 ? '#ffffff' : '#eef2f8'; c.fillRect(Math.round(px), Math.round(py), 2, q > 0.5 ? 2 : 1);
        for (const [rk, ak] of [[0.82, 0.5], [0.64, 0.25]]) { const [ix, iy] = P(a, reach * rk, hw); c.globalAlpha = al * ak; c.fillStyle = '#c8d6ea'; c.fillRect(Math.round(ix), Math.round(iy), 1, 1); } }
    }
    for (let k = 0; k < 3; k++) { // wind streaks curling round, at a few heights
      const a0 = th * 1.15 + k * 2.1, h = hw * (0.35 + 0.45 * k), r = reach * (1.05 + 0.08 * k);
      for (let i = 0; i < 7; i++) { const a = a0 - i * 0.11; if ((Math.sin(a) > 0) !== front) continue; const [px, py] = P(a, r, h);
        c.globalAlpha = 0.32 * (1 - i / 7); c.fillStyle = '#ffffff'; c.fillRect(Math.round(px), Math.round(py), 1, 1); }
    }
    if (!front && u.alt + u.z < 3) { // dust swirl at the feet
      for (let i = 0; i < 24; i++) { const a = th * 0.8 + i * 0.262; if (i % 4 === 3) continue; const r = Math.max(7, reach * (0.7 + 0.3 * ((i % 4) / 3))), [px, py] = P(a, r, 0);
        c.globalAlpha = 0.6 - 0.12 * (i % 4); c.fillStyle = i % 2 ? '#e0d0a8' : '#c4ac7c'; c.fillRect(Math.round(px), Math.round(py), 3, 1); }
    }
    c.globalAlpha = 1;
  }
  // weapons stuck in a unit: how its body is seen in this frame (G.drawStuck, above).
  function stuckView(u, f, E, E1, fv) { const h = G.headSeen(u, B, E), m = u._mo;
    return { a: h[0], sg: h[1], eight: !!E1, K: G.trunkFor(u.spr, f), c: fv.c, ax: fv.ax, ay: fv.ay, roll: m && m.rollOn ? Math.cos(m.rollA) : 1 }; }
  // Ropes that reach out over the field don't lie on top of it: a thrown chain, a whirling one or the far part of a lash is cut
  // into short stretches, each drawn at its own depth between the hand that holds it and the one it reaches
  // [where its hands are in the picture about to be drawn, the way that is mirrored, its place]; a chain whirled round on its own is taken along to the nearest of them
  function handsOf(u) { const th = G.Motion.headOf(u, B)[2]; if (th != null) G.Eight.of(u, G.unitFrame(u, B.time), th, B.time, B); return [G.Eight.ropesOf(u), G.Motion.faceOf(u), Math.round(u.x), Math.round(u.y - u.alt - u.z + G.hoverBob(u, B.time))]; }
  function toHand(fr) { const [L, f, x, y] = handsOf(fr.u), r = fr.r; if (!L) return; let bd = 34, ox = 0, oy = 0; for (const h of L) { if (!h) continue; const X = x + f * h.x - r.x[0], Y = y + h.y + (fr.z || 0) - r.y[0], d = Math.abs(X) + Math.abs(Y); if (d < bd) { bd = d; ox = X; oy = Y; } } const n = Math.max(2, r.n * 0.35); for (let i = 0; i < n; i++) { r.x[i] += ox * (1 - i / n); r.y[i] += oy * (1 - i / n); } }
  // what lies flat on the ground, a ring rolling outward or dust flung out in one, belongs among the units: every stretch of it is drawn at its own depth (user, 26 Dec: the back of a take-off's ring lay over the creature)
  function ringSlices(list) { const RING_CUTS = 5;
    for (const r of B.rings) { if (r.fill || r.r < 0.5) continue; const z = r.z || 0;
      for (let i = 0; i < RING_CUTS * 2; i++) { const back = i >= RING_CUTS, k = i % RING_CUTS, a0 = Math.PI * (k / RING_CUTS + (back ? 1 : 0)), a1 = a0 + Math.PI / RING_CUTS; // (the back half first cut on the left, clockwise)
        list.push({ y: r.y + Math.sin((a0 + a1) / 2) * r.r * 0.5, draw: (c) => { c.globalAlpha = Math.min(1, r.t * 3); c.strokeStyle = r.c; c.lineWidth = 2; c.beginPath(); c.ellipse(r.x, r.y - z, r.r, r.r * 0.5, 0, a0, a1 + 0.004); c.stroke(); c.globalAlpha = 1; } }); } }
    let n = 0; for (const p of B.parts) if (p.flat && !p.gh) { if (++n > 400) break; list.push({ y: p.y, draw: (c) => { if (p.fade) c.globalAlpha = Math.max(0, Math.min(1, p.life * 2.5)); c.fillStyle = p.c; c.fillRect((p.x - p.s / 2) | 0, (p.y - p.z - p.s / 2) | 0, p.s, p.s); c.globalAlpha = 1; } }); }
  }
  function ropeSlices(list) {
    const cut = (r, from, dep, oy, al, ox = 0, tp = 0) => { for (let i = from; i < r.n; i += 2) { const j = Math.min(r.n, i + 2); list.push({ y: dep((i + j) / 2), draw: (c) => G.drawRope(c, r, ox, oy, al, tp, i, j) }); } };
    for (const fr of B.ropes || []) { if (fr.hide) continue; if (fr.whirl && fr.u) toHand(fr); const r = fr.r, u = fr.u, y0 = u ? u.y + (fr.s.back ? -0.4 : 0.4) : fr.dep != null ? fr.dep : r.y[0], g = typeof fr.ground === 'function' ? fr.ground(fr) - 1 : null, al = (fr.fade ? Math.max(0, Math.min(1, fr.t / fr.fade)) : 1) * (u && u.invis > 0 ? 0.25 : 1);
      cut(r, 0, fr.z ? (i) => { const k = Math.floor(i); return r.y[k] + (r.y[Math.min(r.n, k + 1)] - r.y[k]) * (i - k) + 0.2; } : (i) => (g == null ? y0 : y0 + (g + 0.4 - y0) * i / r.n), -(fr.z || 0), al); } // (z: its points lie on the ground plane, drawn that much higher)
    for (const u of B.units) if (u._lash && u._ropes && u.alive && !u.gone && !(u._ropeHide > B.time)) for (let q = 0, h8 = null; q < u._ropes.length; q++) { const r = u._ropes[q]; if (r && r.wh && r.dep) { r._cut = 0; r._cutT = B.time; if (!h8) h8 = handsOf(u); const a = h8[0] && h8[0][r.s.vine && G.whirlSwap(u, B, h8[1]) ? 1 - q : q], ox = a ? h8[2] + h8[1] * a.x - r.x[0] : 0, oy = a ? h8[3] + a.y - r.y[0] : 0; cut(r, 0, (i) => r.dep[Math.min(r.n, Math.round(i))] + 0.2, oy, u.invis > 0 ? 0.25 : 1, ox, Math.max(2, r.n * 0.35)); continue; } /* (whirled round it: before it and behind it by turns) */ const v = r && r.lash && r.lash.tgt; if (!v || r.hid > B.time) continue;
      let i0 = Math.ceil(Math.max(2, r.n * 0.35)); while (i0 < r.n && Math.abs(r.x[i0] - u.x) < u.rad + 3) i0++; if (i0 >= r.n) continue; r._cut = i0; r._cutT = B.time; const y0 = u.y + 0.2, y1 = v.y + 0.3; cut(r, i0, (i) => y0 + (y1 - y0) * Math.min(1, (i - i0) / Math.max(1, r.n - i0)), 0, u.invis > 0 ? 0.25 : 1); }
  }
  // Prey in the jaws: held crosswise at the bite, its middle between the teeth, limbs hanging out on both sides. The grabber draws
  // it: over its own lower jaw, then its upper jaw (everything of the head above the bite) comes down over it again
  function inJaws(v) { const g = v.held, u = g && g.by; return !!(g && g.jaws && !g.carry && u && u.alive && u.grab === g && (g.ph === 'hold' || g.ph === 'raise' || g.ph === 'throw' || (g.ph === 'lift' && g.t > 0.11))); };
  function drawPrey(c, u, F, put, time) {
    const v = u.grab.v, fc = F.face; if (!fc) return; if (u.grab.draw) { u.grab.draw(c, u, F, put, time); return; } /* (its own way of holding it: the flytrap, js/units/plants2.js) */ const air = u.grab.air, vf = air ? v.spr.walk[(v.anim | 0) % 4] : G.unitFrame(v, time), /* (a flyer's wings fold in the bite) */ lv = G.hurtLvl(v), body = lv ? G.woundOf(vf.c, G.matOf(v.def), lv, G.bloodOf(v.def)) : vf.c, R = fc.r || 5;
    const mx = fc.x - F.ax + R * 0.78, my = fc.y - F.ay + R * (air ? -0.12 : 0.42), g = u.grab, h = vf.ay, wob = Math.sin((g.t || 0) * (air ? 28 : 38)) * (air ? 0.2 : 0.14), ga = c.globalAlpha;
    const sv = v.stuckW ? { a: 0, sg: 1, eight: false, K: G.trunkFor(v.spr, vf), c: null, roll: 1 } : null, sw = (n) => { if (!sv) return; const wg = G.Wounds && G.Wounds.geo(vf.c); if (wg && !n) return; c.save(); c.translate(0, Math.round(h * 0.48)); if (wg) { sv.list = G.Wounds.draw(c, v, vf.c, null) || []; } G.drawStuck(c, v, sv, n); c.restore(); }; // (weapons stuck in it go along)
    c.save(); c.translate(mx, my); c.rotate((air ? 0.95 : 1.25) + wob); if (air) c.scale(-1, 1); sw(0); c.drawImage(body, -Math.round(vf.ax), -Math.round(vf.ay) + Math.round(h * 0.48)); if (v.scars) { c.translate(0, Math.round(h * 0.48)); G.Wounds.scars(c, v, vf.c, G.scarLook(v)); c.translate(0, -Math.round(h * 0.48)); } sw(1); if (v.flash > 0) { c.globalAlpha = ga * Math.min(1, v.flash * 8); c.drawImage(G.whiteOf(vf.c), -Math.round(vf.ax), -Math.round(vf.ay) + Math.round(h * 0.48)); } c.restore();
    c.save(); c.beginPath(); if (air) c.rect(mx - R * 2.4, my - R * 1.7, R * 3.4, R * 1.75); else c.rect(mx - R * 1.9, my - 400, 800, 400); c.clip(); put(); c.restore(); // the upper jaw and its teeth
  }
  function alone(g, v, time) { const { a, d, e, f } = PX; PX.a = PX.d = 1; PX.e = PX.f = 0; try { drawUnit(g, v, time); } finally { PX.a = a; PX.d = d; PX.e = e; PX.f = f; } } // (one unit as it is, on a canvas of its own, a pixel a pixel)
  function drawUnit(c, u, time) {
    if ((u.held || u._cwBy) && G.HydraCoil.inside(u)) return; // (drawn between the coils it is held in: js/units/hydracoil.js)
    if (u.held && u.held.jaws && inJaws(u) && u.held.by.spr) return; // (drawn between the jaws that hold it)
    if (u.held && !u.held.jaws && G.Props && G.Props.preyIn(u)) return; // (drawn in the hand that holds it: js/props.js prey)
    if (u._frrBy && G.Farrier && G.Farrier.holds(u)) return; // (drawn in the Hellfarrier's tongs: js/eight/hellfarrier.js)
    const PC = u._pic || (u._pic = { spr: null, f: null, E: null, M: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, br: 0, mirY: 0, rollS: null, hc: 0 }, ax: 0, ay: 0, bx: 0, by: 0, lean: 0, fl: 0, hit: 0, t: 0, air: 0, on: 0, at: 0, z: 0, low: null, up: 0, dn: 0 }), P = G.stillPic(u); // (P: it is still, and this is how it looks: G.still)
    if (G.still(u)) { if (!PC.on) { PC.on = 1; PC.at = B.time; PC.z = u.alt + u.z; PC.low = null; } } else if (PC.on) { PC.on = 0; u._frT = time - PC.t; PC.up = PC.low && PC.air !== 1 ? B.time : 0; }
    const tm = G.clockOf(u, time), f = G.unitFrame(u, time), lvl = G.hurtLvl(u), mat = G.matOf(u.def); let dn = 0; // (dn: how far its picture has come down by now: with the fall, or from the middle of a hop in a moment)
    if (P) { f._lk = G.frameNo; if (P.E) P.E.f._lk = G.frameNo; /* (still looked at: js/eight.js settle) */ if (P.low == null) P.low = P.z > 2 || P.ay + P.by + P.M.dy < -4 ? lowOf(u, P) : 0; if (P.low) dn = P.low * (P.z > 2 ? 1 - Math.min(1, (u.alt + u.z) / P.z) : Math.min(1, ((B.time - P.at) / 0.14) ** 2)); } else if (PC.up) { const q = (B.time - PC.up) / 0.4; if (q < 1) dn = PC.low * (1 - q * q * (3 - 2 * q)); else PC.up = 0; } PC.dn = dn; // (and a machine or a ghost rises off the ground again; one with wings gets up on its feet)
    const bob = P ? 0 : G.hoverBob(u, time) - (u.charm && u.charm.own && G.SpinFx ? G.SpinFx.bob(u, B.time) : 0), grounded = u.alt < 4 && u.z < 2 && !u.aloft;
    const walkV = u.walkVis != null ? u.walkVis : u.moving; // brief pauses hold the stride (no stand/walk flicker)
    const limp = !P && lvl >= 2 && walkV && grounded && mat !== 'spirit' ? (u.spr._gait ? ((((u.anim + 3) % 4) + 4) % 4 < 2 ? 1 : 0) : (u.anim | 0) % 2 ? 1 : 0) : 0; // (it gives on one leg)
    const fl = P ? P.fl : u.flinch > 0 && !u.def.rooted ? Math.round(2 * Math.min(1, u.flinch / 0.1)) * (u.flinchDir || -u.face) : 0;
    const lg = (u.pullA || u._lg) && !P ? G.lungeOf(u, B) : null; // (in to the hilt of its weapon, and out again)
    const DG = u._dg && !P ? G.sidestep(u, B) : null; // (an Elf stepping out of the way)
    const hp = u._hop && G.SkullHermits ? G.SkullHermits.at(u, B) : null; /* (a Skull Hermit on somebody's head: js/eight/skullhermits.js) */ const OF = u._frO && G.Farrier ? G.Farrier.off(u, B.time) : null, /* (just let go: from the tongs to where it is) */ y = (Math.round((u.y - u.alt - u.z + bob - (hp ? hp.up : 0) + (DG ? DG[1] : P ? P.ay : 0) + dn) * PX.d + PX.f) - PX.f) / PX.d + limp + (OF ? OF[1] : 0) + (lg ? lg[1] : P ? P.by : 0), x = (Math.round((u.x + (hp ? hp.x : 0) + (DG ? DG[0] : P ? P.ax : 0)) * PX.a + PX.e) - PX.e) / PX.a + fl + (OF ? OF[0] : 0) + (lg ? lg[0] : P ? P.bx : 0); u._vx = x - fl; u._vy = y - limp; // (it moves by the screen's own pixels, so it travels evenly; its feet are drawn in enough steps to stay where they stand: js/gait.js)
    const fr = f._id && G.Eight && !G.Eight.have(f) ? (u.spr.walk && u.spr.walk[0]) || f : f; // (still being painted: what hangs from it is asked of a picture that is there)
    if (fr.ropes && G.Eight && G.Motion && !P && (u._bf || u._lash || (u._ropes && u._ropes[0] && u._ropes[0].s.len < 16))) { const h8 = G.Motion.headOf(u, B)[2]; if (h8 != null) G.Eight.of(u, f, h8, time, B); } // (his whip hangs from the hand of the picture about to be drawn, not of the last one)
    const L8 = fr.ropes && G.Eight ? G.Eight.ropesOf(u) : null, RL = fr.ropes && u._ropes && !(u._ropeHide > B.time) ? L8 || (G.ropeGone(u) ? null : fr.ropes) : null, ra = u.invis > 0 ? 0.25 : u.soulOf ? 0.6 : 1;
    // a rope is drawn shifted so its first point sits exactly on the hand of the frame being drawn
    const M = G.Motion ? G.Motion.pose(u, time, B) : null; // motion layer: gait bob, lean, wind-ups, turns (js/motion.js)
    const vf = G.Motion ? G.Motion.faceOf(u) : u.face, spinA = G.Motion && !P ? G.Motion.spinOf(u) : null; // the facing as drawn (eases through turns), spin angle
    const whipP = G.Motion && G.Motion.whipOf && !P ? G.Motion.whipOf(u) : null; // a tail whip in progress (0..1)
    if (u.drawHook && u.drawHook(c, u, f, x, y, vf, time) === true) return; // a unit drawing itself for a moment (the phoenix as ash: units/celestial.js)
    if (fr.stacks && u.alive && B.time >= (u._smT || 0) && !(u.status && u.status.frozen > 0)) { // steam-walker smokestacks: puffs that rise, swell and roll with the wind, like the leaves
      u._smT = B.time + (u.moving ? 0.12 : 0.2); const sc = Math.max(1, fr.c.width / 60);
      const st8 = G.Eight && G.Eight.stacksOf ? G.Eight.stacksOf(u) : null; for (const [sx, sy] of st8 || fr.stacks) { const [hx, hy] = st8 ? [sx * vf, sy] : M ? G.Motion.xf(u, sx, sy, time, B) : [sx, sy]; if (B.parts.length > 1300) break; // (st8: where the chimneys are in the view drawn, js/eight.js)
        const blk = f.sputter && Math.random() < 0.09; // a rickety engine (the goblin gyrocopter) now and then coughs a fat black puff
        B.parts.push({ k: 'p', x: x + vf * hx + (Math.random() - 0.5), y: u.y, z: u.y - (y + hy), vx: 0, vy: 0, vz: (blk ? 7 : 11) + Math.random() * 6, life: 1.4 + Math.random() * 0.5, c: blk ? (Math.random() < 0.5 ? '#2a2a30' : '#3c3c44') : Math.random() < 0.5 ? '#9a9aa2' : '#b4b4bc', s: (blk ? 2.4 : 1.6) * sc, g: 0, fade: 1, grow: 3.2, max: (blk ? 7 : 5.5) * sc, wind: 16 }); } }
    const rope = (back) => { for (let i = 0; i < RL.length; i++) { const a = RL[i], r = u._ropes[i]; if (!a || !r || r.hid > B.time || (!!a.under || !!a.s.back && (a.s.back === 2 || !(r.lash && r.lash.t > 0.09) && !r.coil)) !== back) continue; /* (under: in this view it hangs behind the body, js/eight/beasts.js dm_cerberus) */ // a lashing whip comes round in front of the body
      const [hx, hy] = L8 ? [a.x, a.y] : M ? G.Motion.xf(u, a.x - fr.ax, a.y - fr.ay, time, B) : [a.x - fr.ax, a.y - fr.ay], tp = Math.max(2, r.n * 0.35);
      if (P && r.iced !== P.at) { r.iced = P.at; const ox = x + vf * hx - r.x[0], oy = y + hy - r.y[0]; for (let j = 0; j < tp && j <= r.n; j++) { r.x[j] += ox * (1 - j / tp); r.y[j] += oy * (1 - j / tp); } } // (stiff with ice or of stone it hangs from the hand all in one piece, just as it was seen)
      const ox = x + vf * hx - r.x[0], oy = y + hy - r.y[0], all = P || (!r.s.lash && r.s.kind !== 'whip' && Math.hypot(ox, oy) > Math.max(2.5, r.s.len * 0.4)); // (all: the hand is so far off already that the whole of it goes along: js/battle.js unitRopes)
      G.drawRope(c, r, ox, oy, ra, all ? 0 : tp, 0, r._cutT === B.time ? r._cut : r.n); } };
    G.bossOrbs(c, u, x, y, time, 0); // (the souls that go round a final boss: those on the far side)
    if (RL) rope(true);
    const spinW = u.aoe === 'spin' ? Math.PI / 2 : 0, spinV = u.aoe === 'spin' && u._mo && u._mo.face ? u._mo.face : vf; // (the weapon is held out to its side while its feet turn, one way round)
    if (spinA != null) spinFx(c, u, fr, x, y, spinV, spinA + spinW, time, false); // the far half of the sweep and the swirl, behind the body
    if (u._pall && G.Pall) G.Pall.ring(c, u, x, y, time, false); // (the Pallbearer's wrappings: js/eight/pallbearer.js)
    if (whipP != null) whipFx(c, u, fr, x, y, (u._mo && u._mo.face) || vf, whipP, false); // the tail's lash: the far part, behind the body
    // a burrower bursting up out of its hole: it rises from below the ground line (clipped there) over the first moments
    const rise = u.riseT > 0 ? 1 - Math.pow(1 - Math.min(1, 1 - u.riseT / 0.34), 3) : 1, sinkPx = rise < 1 ? Math.round((1 - rise) * fr.ay) : 0;
    if (sinkPx) { c.save(); c.beginPath(); c.rect(x - 400, y - 600, 800, 600); c.clip(); }
    // its picture painted for the way it faces (js/eight.js); E.V: that view
    const hd8 = G.Motion ? G.Motion.headOf(u, B)[2] : null, E = hd8 != null ? G.Eight.of(u, f, hd8, time, B) : null, E1 = E && E.f !== f ? E : null;
    c.save(); c.translate(x, y + sinkPx); if ((E ? E.sx : vf) < 0) c.scale(-1, 1); const eK = u.elderK || 1; if (eK !== 1) c.scale(eK, eK); // (the Elder Wyrm stands taller: battle.js crownElder)
    if (M && (M.dx || M.dy)) { if (E1 && !M.tum) c.translate(Math.round(M.dx * E.V.c), Math.round(M.dy + M.dx * E.V.s * 0.5)); else c.translate(M.dx, M.dy); }
    // its lean and stretch: the body is posed in whole pixels (G.pixPose, in put() below); what it holds or has stuck in it goes along on the canvas
    let pR = 0, pX = 1, pY = 1, jx = 0; const T0 = c.getTransform(); if (M) { pR = M.rot * (E1 && !M.tum ? E.V.c : 1); pX = M.sx; pY = M.sy; }
    const p0 = pR; if (P) pR += P.lean; if (DG) pR += DG[2] * ((E ? E.sx : vf) < 0 ? -1 : 1) * (E1 ? Math.abs(E.V.c) : 1); // (leaning away from it)
    if (lvl >= 2 && walkV && grounded && !u.big && !P) pR += lvl >= 3 ? 0.07 : 0.04; // hunched forward when badly hurt
    PC.lv = lvl; if (!P) { PC.spr = u.spr; PC.f = f; PC.E = E; PC.t = tm; PC.ax = DG ? DG[0] : 0; PC.ay = bob + (DG ? DG[1] : 0); PC.bx = lg ? lg[0] : 0; PC.by = limp + (lg ? lg[1] : 0); PC.lean = pR - p0; PC.fl = fl; PC.hit = u.flinch > 0 && !u.big ? Math.min(1, u.flinch / 0.1) : 0; PC.air = !u.def.fly && !u.hover ? 0 : !G.Wings.has(u.spr) ? 2 : u.alt > 6 || u.z > 6 || u.aloft ? 1 : 0; /* (1: on the wing, 2: a machine or a ghost) */ if (M) { const q = PC.M; q.dx = M.dx; q.dy = M.dy; q.rot = M.rot; q.sx = M.sx; q.sy = M.sy; q.br = M.br || 0; q.mirY = M.mirY; q.rollS = M.rollS; q.hc = M.hc; } } // (how it looks at this moment, in case it is frozen in the next: G.still)
    if (PC.hit) { const k = PC.hit; pX *= 1 - 0.05 * k; pY *= 1 + 0.04 * k; }
    if (pR) c.rotate(pR); if (pX !== 1 || pY !== 1) c.scale(pX, pY); const whole = Math.abs(pR) < 0.7 && pX > 0.7 && pX < 1.4 && pY > 0.7 && pY < 1.4 && !(M && (M.rollS != null || M.tum));
    if (u.invis > 0) c.globalAlpha = u.def.creeps ? 0.62 + Math.sin(tm * 5) * 0.08 : 0.25 + Math.sin(tm * 20) * 0.08; // (creeps: it hides by lying flat, it isn't see-through: the strangler vine)
    else if (u.soulOf && G.Souls) c.globalAlpha = G.Souls.alpha(u, tm, B); // (js/units/soulmonger.js)
    else if (mat === 'spirit' && lvl >= 1) c.globalAlpha = u.def.calmSpirit ? [1, 1, 0.92, 0.82 + 0.08 * Math.sin(tm * 3)][lvl] /* (so large a one only thins a little: js/units/moonstag.js) */ : lvl === 1 ? 0.86 : lvl === 2 ? 0.5 + 0.42 * Math.abs(Math.sin(tm * 9 + u.anim)) : (0.28 + 0.55 * Math.abs(Math.sin(tm * 17 + u.anim))) * (((tm * 5 + u.anim) % 1) < 0.1 ? 0.35 : 1); // a spirit thins and flickers as it weakens
    if (mat === 'metal' && lvl >= 3 && !P && ((time * 4 + u.anim) % 1) < 0.08) c.translate((jx = ((time * 50) | 0) % 2 ? 1 : -1), 0); // a failing machine judders
    // wounds are baked into a copy of the frame (blood, slashes, cracks, chips) and deepen at 70% / 45% / 20% HP
    const b8 = E1 ? E1.f : f, bf1 = ((E ? E.sx : vf) < 0 && b8.mir) || b8, /* (mir: a rooted thing's picture for drawing mirrored, the ground it stands on turned over beforehand, so its roots stay as they are: js/units/plants3.js) */ LV = bf1.stk && G.StalkEyes ? G.StalkEyes.live(u, bf1, (E ? E.sx : vf) < 0 ? -1 : 1, time, B, lvl) : null, bf0 = LV || bf1; // (LV: the Gallows Squid's arms, each alive on its own: js/watcher.js)
    const body0 = lvl && !LV ? G.woundOf(bf0.c, mat, lvl, G.bloodOf(u.def), whole && !u.soulOf && !u.grey && !(u.status && u.status.stone > 0)) : bf0.c;
    const sto = u.status && u.status.stone > 0 ? G.Stone.look(u, B) : null; /* ([how far it has come over it / how cracked it is, a tremble of a pixel]: js/units/basilisk.js) */ const body = sto && !LV ? G.stoneOf(body0, sto[0]) : u.soulOf && !LV ? G.ghostOf(body0) : u.grey && !LV ? G.clayOf(body0) : body0, X0 = -Math.round(bf0.ax) + (sto ? sto[1] : 0), Y0 = -Math.round(bf0.ay), PV = [], put = (img, ink, hal) => { if (!whole) { if (hal) { const e = G.CBC.lined(img, -X0, -Y0, hal); c.drawImage(e.c, 0, 0, e.w, e.h, -e.ax, -e.ay, e.w, e.h); return; } c.drawImage(!ink ? img : ink === '#ffffff' ? G.whiteOf(img) : G.tintOf(img, ink), X0, Y0); return; } const v = G.pixPose(img, -X0, -Y0, pR, pX, pY, M ? M.br : 0, ink, hal), t1 = c.getTransform(); c.setTransform(T0); G.putPose(c, v, jx - v.ax, -v.ay); c.setTransform(t1); PV.push({ c: v.c, w: v.w, h: v.h, own: v.own, ax: v.ax, ay: v.ay, jx, a: c.globalAlpha }); };
    // things held are drawn in its side view's space: lean that space round with the body
    const lean = E1 ? () => { const V = E1.V; c.save(); c.transform(Math.max(0.25, V.c), 0.5 * V.s, 0, 1, 0, 0); } : () => c.save();
    if (u.gulp && G.WurmFx) G.WurmFx.drawGulp(c, u, f, 'back'); // its catch, in (behind) the jaws
    // what it has in its hands (js/props.js): in whole pixels, where the hands of this very picture are; first what lies behind the body
    let HD = null, HO = null, PY = null, CW = null; if ((u.lift || u.club || u.throwA || u.grab || u._tipBall || u._cw || (b8.tongs && u._frr)) && G.Props) { const sg = (E ? E.sx : vf) < 0 ? -1 : 1, dx = M ? (E1 ? Math.round(M.dx * E.V.c) : M.dx) : 0, dy = M ? (E1 ? Math.round(M.dy + M.dx * E.V.s * 0.5) : M.dy) : 0, ox = sg * (x - u.x) + dx, cs = Math.cos(pR), sn = Math.sin(pR), oy = y + sinkPx - u.y + dy;
      HO = { V: E ? E.V : { n: 'e', c: 1, s: 0 }, sg, pose: (im) => (whole ? G.pixPose(im, -X0, -Y0, pR, pX, pY, M ? M.br : 0) : { c: im, ax: -X0, ay: -Y0 }), T0, time: B.time, rot: pR, ox, oy, wx: sg * ox, pt: (px, py) => { const a = px * pX, b = py * pY; return [a * cs - b * sn, a * sn + b * cs]; } }; HD = G.Props.held(u, b8, HO); if (HD) HD(c, 0, null); if (u.grab) { PY = G.Props.prey(u, b8, HO, time); if (PY) PY(c, 0, null); } else if (b8.tongs && u._frr) { PY = G.Farrier.hang(u, b8, HO, time); if (PY) PY(c, 0, null); } if (u._cw) CW = G.HydraCoil.hang(u, b8, HO, time, alone); }
    const pic = G.Wounds && G.Wounds.geo(bf0.c) ? bf0.c : b8.c, sv = u._sv || (u._sv = { c: null, sg: 1 }); sv.c = pic; sv.sg = (E ? E.sx : vf) < 0 ? -1 : 1; // (the picture it is seen in: js/wounds.js)
    const WG = u.stuckW && G.Wounds && G.Wounds.geo(pic), wl = u.stuckW ? (WG ? u.stuckW.filter((w) => !w.at) : u.stuckW) : null, sk = wl && wl.length ? stuckView(u, f, E, E1, LV ? LV.bare : bf0) : null; if (sk) { sk.list = wl; G.drawStuck(c, u, sk, 0); } // weapons stuck in it, on the side turned from you: behind the body, only what sticks out past it shows
    if (LV) G.StalkEyes.at(u, B, x, y + sinkPx, (E ? E.sx : vf) < 0 ? -1 : 1, eK, M ? (E1 ? Math.round(M.dx * E.V.c) : M.dx) : 0, M ? (E1 ? Math.round(M.dy + M.dx * E.V.s * 0.5) : M.dy) : 0, pR, pX, pY, M && M.br > 0.4 && !Math.round(-Y0 * (pY - 1)) ? 1 : 0); // (where its eyes are, for what they let fly)
    if (u.lit && u.alive) { const [col, al] = u.lit, a0 = c.globalAlpha, v = whole ? G.pixPose(bf0.c, -X0, -Y0, pR, pX, pY, M ? M.br : 0, col) : null, t1 = c.getTransform(); c.globalAlpha = a0 * al; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { if (v) { c.setTransform(T0); c.translate(dx, dy); G.putPose(c, v, jx - v.ax, -v.ay); } else c.drawImage(G.tintOf(bf0.c, col), X0 + dx, Y0 + dy); } c.setTransform(t1); c.globalAlpha = a0; } // (lit: a rim of light round it)
    if (DG && DG[3] > 0 && whole && !G.LOW && !LV) { const sg = (E ? E.sx : vf) < 0 ? -1 : 1, a0 = c.globalAlpha, t1 = c.getTransform(), v = G.pixPose(bf0.c, -X0, -Y0, pR, pX, pY, M ? M.br : 0, '#dcf6e6'); for (const [k, al] of [[1, 0.2], [0.5, 0.3]]) { c.setTransform(T0); c.translate(Math.round(-DG[0] * k * sg), Math.round(-DG[1] * k)); c.globalAlpha = a0 * al * DG[3]; G.putPose(c, v, jx - v.ax, -v.ay); } c.setTransform(t1); c.globalAlpha = a0; } // (a breath of itself where it stood a moment ago)
    if (G.CBC && u.alive) put(body, null, G.CBC.hal[u.team ? 1 : 0]); // (colorblind modes: with a line round it, whose it is: js/colorsafe.js)
    else put(body); if (u.scars && u.alive) { const L = G.Wounds.scars(c, u, pic, G.scarLook(u), whole ? { T0, cs: Math.cos(pR), sn: Math.sin(pR), kx: pX, ky: pY, jx } : null); if (L) { const V = stuckView(u, f, E, E1, LV ? LV.bare : bf0); G.drawScars(c, u, V, L); } } if (u.elder && u.alive) G.elderCrown(c, u, bf1, X0, Y0, tm);
    if (u.gulp && G.WurmFx) G.WurmFx.drawGulp(c, u, f, 'front'); // the gulp sliding down its throat
    if (u.grab && u.grab.jaws && inJaws(u.grab.v)) { if (E1 && E1.f.face) drawPrey(c, u, E1.f, () => put(body), time); else if (f.face) { lean(); drawPrey(c, u, f, () => put(body), time); c.restore(); } }
    if ((u.throwA || u._tipBall) && !HD) { const q = G.heldRock(c, u, b8); if (q && HO) { const w = HO.pt(q[0], q[1]); u._hC = [HO.sg * (w[0] + HO.ox), w[1] + HO.oy]; u._hAt = B.time; } } // a rock in the fist / jaws while winding up
    if (M && M.rollS != null) { const ga = c.globalAlpha; // a death roll (js/motion.js): a faint flipped twin fills the squashed body; the pale belly / dark back show at the quarter turns
      if (M.mirY > 0.02) { c.save(); c.translate(0, -M.hc); c.scale(1, -1); c.translate(0, M.hc); c.globalAlpha = ga * M.mirY; c.drawImage(body, X0, Y0); c.restore(); }
      const k = Math.abs(M.rollS); if (k > 0.05) { c.globalAlpha = ga * k * 0.42; c.drawImage(G.tintOf(fr.c, M.rollS > 0 ? '#e6dcb0' : '#26301e'), -Math.round(fr.ax), -Math.round(fr.ay)); }
      c.globalAlpha = ga; }
    const h = u.def.rooted ? bf1.ay : !(u.burn > 0) ? 0 : f._id && (f._src.pose.gait || fr !== f) ? u.spr.walk[0].ay : f.ay; // (for the flames on it, below)
    const st = u.status || {}, tint = (col, a) => { c.globalAlpha = a; if (LV) put(G.StalkEyes.tint(LV, col)); else put(bf0.c, col); c.globalAlpha = 1; };
    if (sto && LV) tint('#96918a', 0.85); else if (u.soulOf && LV) tint('#8fd0fa', 0.7); else if (u.grey && LV) tint('#a8a0a0', 0.75); if (u.zombie) tint('#5a8a2a', 0.45);
    if (u.soulT > B.time) tint('#eef8ff', 0.32 * Math.min(1, (u.soulT - B.time) / 0.18)); // its soul being torn out (wraith / spectre): it blanches
    if (st.frozen > 0 && !sto) tint('#9ae4ff', 0.6); else if (st.frost && !sto) tint('#bfefff', 0.25);
    if (st.poison && !sto) tint('#6aff4a', 0.2 + 0.05 * st.poison.n);
    if (st.acid && !sto) tint('#d8ff3a', 0.25);
    if (st.jolt > 0 && (time * 30 | 0) % 2) tint('#ffffff', 0.5); // the jolt flickers; the longer SHOCKED shows as its icon
    if (u.charm) { if (u.charm.own) tint('#c88aff', 0.2 + Math.sin(tm * 6) * 0.07); else tint('#ff7aff', 0.25 + Math.sin(tm * 6) * 0.1); } // (own: on the Mindspinner's strings)
    if (u.flash > 0) { c.globalAlpha = Math.min(u.def.rooted || u.def.softFlash ? 0.35 : 1, u.flash * 8); /* (a house-high plant doesn't blink white at every scratch) */ if (LV) put(G.StalkEyes.tint(LV, '#ffffff')); else put(bf0.c, '#ffffff'); }
    if (PY || CW) c.globalAlpha = u.invis > 0 ? 0.25 : 1; /* (not as faint as the white of a blow it has just taken) */ if (PY) PY(c, 1, PV); if (CW) CW(c, PV); // (CW: whom it has in its coils, and what of them is in front of him)
    if (HD) { c.globalAlpha = u.invis > 0 ? 0.25 : 1; HD(c, 1, PV); } // and what is in front of it, with its fingers over it
    if (WG) { c.globalAlpha = u.invis > 0 ? 0.25 : 1; G.Wounds.draw(c, u, pic, G.stuckBlood(u.def)); c.globalAlpha = 1; } // (each in the spot it hit, behind whatever of the body is nearer)
    if (sk) { c.globalAlpha = u.invis > 0 ? 0.25 : 1; G.drawStuck(c, u, sk, 1); } // and the ones on the side toward you (battle.js stickWeapon)
    c.restore();
    if (sinkPx) c.restore();
    if (u.channel) { // where its mouth (each of its mouths) is in this very picture: a breath leaves from there (G.mouthOf). A picture that doesn't say has it at the front of its face
      const sg = (E ? E.sx : vf) < 0 ? -1 : 1, V = E1 ? E1.V : { c: 1, s: 0 }, ox = M ? (E1 ? Math.round(M.dx * V.c) : M.dx) : 0, oy = M ? (E1 ? Math.round(M.dy + M.dx * V.s * 0.5) : M.dy) : 0, cs = Math.cos(pR), sn = Math.sin(pR), fc = bf1.face, r = (fc && fc.r) || 5;
      const L = bf1.mouths || (bf1.maw ? [[bf1.ax + bf1.maw[0], bf1.ay + bf1.maw[1]]] : bf1.mouth ? [bf1.mouth] : fc ? [[fc.x + V.c * r * 0.95, fc.y + r * (0.3 + Math.max(0, V.s) * 0.35)]] : null);
      u._mp = L ? { t: B.time, r, back: V.s < -0.3, q: L.map(([X, Y]) => { const a = (X - bf1.ax) * pX, b = (Y - bf1.ay) * pY; return [x + sg * eK * (ox + a * cs - b * sn) - u.x, u.y - (y + sinkPx + eK * (oy + a * sn + b * cs)) - (u.alt || 0)]; }) } : null; }
    if (G.Cast.is(u.def)) { // where its magic leaves it in this very picture (js/castfx.js)
      const P = G.Cast.of(bf1); if (P) { const sg = (E ? E.sx : vf) < 0 ? -1 : 1, V = E1 ? E1.V : { c: 1, s: 0 }, ox = M ? (E1 ? Math.round(M.dx * V.c) : M.dx) : 0, oy = M ? (E1 ? Math.round(M.dy + M.dx * V.s * 0.5) : M.dy) : 0, cs = Math.cos(pR), sn = Math.sin(pR), a = P[0] * pX, b = P[1] * pY;
        u._cp = { t: B.time, x: x + sg * eK * (ox + a * cs - b * sn) - u.x, z: u.y - (y + sinkPx + eK * (oy + a * sn + b * cs)) - (u.alt || 0) - (u.z || 0) };
        if (bf1.cast2) { const a2 = bf1.cast2[0] * pX, b2 = bf1.cast2[1] * pY; u._cp.x2 = x + sg * eK * (ox + a2 * cs - b2 * sn) - u.x; u._cp.z2 = u.y - (y + sinkPx + eK * (oy + a2 * sn + b2 * cs)) - (u.alt || 0) - (u.z || 0); } } } // (two guns: the other one's mouth)
    if (bf1.rake || u._rk) { const sg = (E ? E.sx : vf) < 0 ? -1 : 1, ox = M ? (E1 ? Math.round(M.dx * E.V.c) : M.dx) : 0, oy = M ? (E1 ? Math.round(M.dy + M.dx * E.V.s * 0.5) : M.dy) : 0, cs = Math.cos(pR), sn = Math.sin(pR); // the strokes of its claws: from where they really are, leaned and stretched with the body
      G.drawRake(c, u, B, x, y + sinkPx, (u.swing > 0 || (bf1.rake && bf1.rake.act)) && u.alive && !P ? bf1.rake : null, (E1 ? E1.V.n : 'side') + sg, ([lx, ly]) => { const a = lx * pX, b = ly * pY; return [sg * eK * (ox + a * cs - b * sn), eK * (oy + a * sn + b * cs)]; }, () => { const src = f._src, w = E1 ? src && G.Eight.frame(src.key, src.tier, E1.V.n, Object.assign({}, G.Eight.poseOf(u, f, time), { k: 3 }), time) : u.spr.atkV && u.spr.atkV[u.atkVar] && u.spr.atkV[u.atkVar][0]; return w && w.rake; }); }
    if (spinA != null) spinFx(c, u, fr, x, y, spinV, spinA + spinW, time, true); // the near half of the sweep, in front of the body
    if (u._pall && G.Pall) G.Pall.ring(c, u, x, y, time, true);
    if (whipP != null) whipFx(c, u, fr, x, y, (u._mo && u._mo.face) || vf, whipP, true); // the tail's lash: the near part, in front of the body
    if (RL) rope(false);
    if (u.burn > 0) for (let k = 0; k < 3; k++) { c.fillStyle = k % 2 ? '#ff6a1a' : '#ffd040'; c.fillRect(x - u.rad + ((k * 7 + time * 50) % (u.rad * 2)), y - h * 0.4 - ((time * 30 + k * 5) % (h * 0.6)), 2, 3); }
    const bf = u.buffs.find((b) => b.k === 'armor' && b.v > 0 && !b.aura); if (bf) { const mc = G.bodyCenter(u.spr, f); G.forceField(c, x + vf * mc.cx, y + mc.cy, Math.max(u.rad + 4, mc.r + 3), time, u.id || 0); } // shielded: a see-through blue bubble, centred on the body itself
    G.bossOrbs(c, u, x, y, time, 1);
  }
};
