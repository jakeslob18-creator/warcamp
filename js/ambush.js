// ===== WARCAMP — ambushes and the '?' (Mystery) node roll =====
// An ambush starts as a quiet road with a couple of scouts on it. A second or so into the fight (or as soon as your
// units advance) a fortress-strength war party bursts out from behind the field's own trees, bushes and rocks (they shake and
// shed leaves, snow or grit first; with no cover near, they charge in from off the field). Its units are in
// the battle from the start, hidden ('lurk': not drawn, not targetable, not acting) so the fight can't end early.
(() => {
  const RN = G.Run;
  G.Ambush = {
    // the army: two weak scouts in plain sight + the hidden war party (a fortress-sized force for this sub-stage)
    army(col) {
      const st = RN.s.stage, bk = G.BIOME_KEYS[st] || 'forest', home = G.BIOME_RACES[bk] || ['Goblins', 'Orcs'];
      // just a couple of bodies on foot: one pair-card (count 2), or two single units
      const pool = Object.values(G.UNITS).filter((u) => !u.hidden && !u.econ && u.rarity === 'common' && u.cost <= 1 && (!u.ranged || u.hybrid) && !u.fly && (u.count || 1) <= 2);
      const mine = pool.filter((u) => home.includes(u.race)), from = mine.length ? mine : pool, first = RN.pick(from);
      const ids = (first.count || 1) >= 2 ? [first.id] : [first.id, RN.pick(from.filter((u) => (u.count || 1) < 2)).id];
      const scouts = ids.map((id, i) => ({ card: { id, kind: 'unit', tier: 1, uid: 'sc' + i }, x: 520 + RN.rnd() * 20, y: 120 + i * 50 + (ids.length < 2 ? 25 : 0) + (RN.rnd() - 0.5) * 16 }));
      const party = RN.enemyArmy('elite', col, true).map((e, i) => Object.assign({}, e, { card: Object.assign({}, e.card, { uid: 'amb' + i }), lurk: true }));
      return scouts.concat(party);
    },
    // per battle: hides the war party after every rebuild, springs it from behind the field's own cover, draws the banner
    make(o) {
      const { FW, FH, ZX } = o, lurk = new Set(o.enemies.filter((e) => e.lurk).map((e) => e.card.uid));
      const A = { state: 'wait', t: 0, spots: [], start: null, flash: 0 };
      A.hide = (B) => { for (const u of B.units) if (u.team === 1 && lurk.has(u.card.uid)) { u.gone = 'lurk'; u.x = -400; u.y = FH / 2; } };
      // where they come from: the field's own cover — the tree lines along the top and bottom edges (flanking your line),
      // the bushes, ferns, rocks and spires out in the field and the trees in the far corners. Each hides behind a real
      // tree or prop (a big tree hides up to three, a bush one or two); where there is nothing to hide behind they come
      // running in from beyond the field's edge instead. No foliage is ever conjured up: the cover itself rustles.
      const pickSpots = (B) => {
        const hid = B.units.filter((u) => u.team === 1 && u.gone === 'lurk'), out = [];
        const ax = B.units.filter((u) => u.team === 0 && u.alive).map((u) => u.x), mx = ax.length ? ax.reduce((a, b) => a + b, 0) / ax.length : ZX;
        const cover = B.T && B.T.cover ? B.T.cover().filter((cv) => cv.x > 24 && cv.x < FW - 4 && cv.y > 20 && cv.y < FH + 2) : [];
        const used = new Map(), cap = (cv) => (cv.tree ? (cv.h > 44 ? 3 : 2) : cv.h >= 15 ? 2 : 1), n0 = (cv) => used.get(cv) || 0;
        hid.forEach((u, i) => { const j = Math.floor(i / 3), yMin = 26 + (u.big ? 62 : u.spr && u.spr.h > 40 ? 30 : 0); // (as high up the field as it may stand: js/battle.js yTopOf)
          const side = i % 3 === 0 && yMin > 50 ? 1 : i % 3; // (a giant can't stand up in the top tree line: it takes the bottom one)
          // where the war party wants to be: on the flanks just ahead of your line (top / bottom), or at the far edge
          const wx = side === 2 ? FW - 30 - (j % 2) * 18 : Math.max(40, Math.min(FW - 60, mx + 40 + j * 46 + (RN.rnd() - 0.5) * 30 + (side ? 30 : 0)));
          const wy = side === 0 ? 40 : side === 1 ? FH - 8 : 50 + ((j + 0.5) / Math.max(1, Math.ceil(hid.length / 3))) * (FH - 100);
          let best = null, bd = 1e9;
          for (const cv of cover) { if (n0(cv) >= cap(cv)) continue;
            if (side === 0 && cv.y > FH * 0.45) continue; if (side === 1 && cv.y < FH * 0.55) continue; if (side === 2 && cv.x < FW * 0.62) continue;
            if (cv.x < mx - 10 && side !== 2) continue; // (never behind your own line)
            if (cv.y - 3 - n0(cv) < yMin - 1) continue; // (it must be able to stand there, behind the cover)
            const d = Math.hypot(cv.x - wx, (cv.y - wy) * 0.6) + n0(cv) * 26 - Math.min(cv.h, 50) * 0.3; if (d < bd) { bd = d; best = cv; } }
          if (best && bd < 190) { const k = n0(best); used.set(best, k + 1);
            const spread = Math.min(9, best.w * 0.28), x = best.x + (k === 0 ? 0 : k === 1 ? -spread : spread) + (RN.rnd() - 0.5) * 3;
            out.push({ u, x, y: Math.max(yMin, best.y - 5 - k), side, d: i * 0.06, cv: best }); } // (just behind it: the tree or rock hides them until they step out)
          else out.push({ u, x: side === 2 ? FW + 16 : wx, y: side === 0 ? -14 : side === 1 ? FH + 14 : wy, side, d: i * 0.06, edge: true }); }); // nothing to hide behind: in from off the field
        return out;
      };
      // the pieces of cover in play, each shaking (o.rus, js/terrain.js) and shedding its own leaves / snow / grit until its
      // last ambusher is out, then settling over about half a second
      const covers = () => { const m = new Map(); for (const sp of A.spots) if (sp.cv) { const e = m.get(sp.cv) || { cv: sp.cv, n: 0, out: 0, last: 0 }; e.n++; if (sp.out) e.out++; e.last = Math.max(e.last, 0.55 + sp.d); m.set(sp.cv, e); } return [...m.values()]; };
      A.tick = (B, dt) => {
        if (A.state === 'done') { A.t += dt; if (A.live) { let any = false; for (const e of A.live) { const o = e.cv.o; o.rus = Math.max(0, (o.rus || 0) - dt / 0.45); if (o.rus > 0) any = true; } if (!any) A.live = null; } return; }
        if (!A.start) A.start = B.units.filter((u) => u.team === 0).map((u) => [u, u.x]);
        if (A.state === 'wait') {
          const moved = A.start.some(([u, x0]) => u.alive && u.x > x0 + 24), hurt = B.units.some((u) => u.team === 1 && !lurk.has(u.card.uid) && (!u.alive || u.hp < u.maxhp * 0.85));
          if (B.time > 1.6 || moved || hurt) { A.state = 'rustle'; A.t = 0; A.spots = pickSpots(B); A.live = covers(); G.Sfx.play('thud'); B.shake = Math.max(B.shake || 0, 3); }
          return;
        }
        A.t += dt;
        const FX = B.api.FX, fx = FX.fleck ? FX.fleck : (x, y, z, c) => FX.sparkle(x, y, c, 1);
        for (const e of A.live || []) { const cv = e.cv, o = cv.o, done = e.out >= e.n;
          o.rus = done ? Math.max(0, (o.rus || 0) - dt / 0.45) : Math.min(1, 0.55 + A.t * 1.5); // (it builds up, then dies away once they're all out)
          if (!done && Math.random() < dt * (cv.tree ? 22 : 12)) { const cols = B.T.fleckColors(o), c = cols[(Math.random() * Math.min(3, cols.length)) | 0];
            fx(cv.x + (Math.random() - 0.5) * cv.w * 0.8, cv.y + 1 + Math.random() * 2, cv.h * (cv.tree ? 0.45 + Math.random() * 0.45 : 0.5 + Math.random() * 0.5), c, cv.soft); } }
        for (const sp of A.spots) if (!sp.out) {
          if (sp.edge && Math.random() < dt * 10) B.api.FX.dust(Math.max(4, Math.min(FW - 4, sp.x)), Math.max(30, Math.min(FH - 4, sp.y)), 1); // (feet drumming just off the field)
          if (A.t > 0.55 + sp.d) { // out it bursts
            const u = sp.u; sp.out = true; u.gone = null; u.x = sp.x; u.y = sp.y; u.face = sp.x > ZX ? -1 : 1; u.retarget = 0;
            if (sp.edge) { u.z = 0; u.vz = 0; u.stun = 0.1; u.vx = sp.side === 2 ? -90 : 0; u.vy = sp.side === 0 ? 90 : sp.side === 1 ? -90 : 0; } // charging in
            else { // a leap out from behind the cover, toward the fight
              u.z = 1; u.vz = 70; u.stun = 0.25; const cv = sp.cv, mid = FH / 2;
              u.vx = sp.side === 2 ? -60 : cv.x > ZX + 60 ? -20 : 0; u.vy = sp.side === 0 ? 50 : sp.side === 1 ? -50 : (cv.y < mid ? 40 : -40);
              const cols = B.T.fleckColors(cv.o); for (let k = 0; k < (cv.tree ? 10 : 6); k++) fx(cv.x + (Math.random() - 0.5) * cv.w * 0.7, cv.y + 1, cv.h * (0.3 + Math.random() * 0.6), cols[k % Math.min(3, cols.length)], cv.soft);
              B.api.FX.dust(sp.x, sp.y + 2, 6); }
            for (const e of A.live || []) if (e.cv === sp.cv) e.out++;
          }
        }
        if (A.spots.every((sp) => sp.out)) { A.state = 'done'; A.t = 0; G.Sfx.play('roar'); B.shake = Math.max(B.shake || 0, 5); }
      };
      // world space: nothing of its own any more (the field's real trees and props do the rustling, js/terrain.js)
      A.drawWorld = () => {};
      // screen space: the AMBUSH! banner
      A.drawHud = (c, t) => {
        if (A.state === 'wait') return;
        const age = A.state === 'rustle' ? A.t : 0.6 + A.t; if (age > 2.2) return;
        const a = Math.min(1, age * 6) * Math.max(0, Math.min(1, (2.2 - age) * 2)), sc = 1 + Math.max(0, 0.18 - age) * 3;
        c.save(); c.globalAlpha = a; const gr = c.createLinearGradient(G.W / 2 - 190, 0, G.W / 2 + 190, 0); // a centred band that fades out, clear of the trait list
        gr.addColorStop(0, 'rgba(60,0,0,0)'); gr.addColorStop(0.25, 'rgba(60,0,0,0.6)'); gr.addColorStop(0.75, 'rgba(60,0,0,0.6)'); gr.addColorStop(1, 'rgba(60,0,0,0)');
        c.fillStyle = gr; c.fillRect(G.W / 2 - 190, 50, 380, 40);
        c.translate(G.W / 2, 70); c.scale(sc, sc); G.txt(c, 'AMBUSH!', 0, 0, '#ff4a3a', 30, 'center', true, true); c.restore();
        if (age < 0.25) { c.fillStyle = `rgba(255,40,20,${(0.25 - age) * 0.6})`; c.fillRect(0, 0, G.W, G.H); }
      };
      return A;
    },
  };

  // ---------- the '?' node: ambushes and mimic chests join the event registry (js/events.js: G.addEvent / RN.pickEvent) ----------
  // A mimic looks exactly like the supply cache ('cache', weight 26): at weight 4.5 about 1 in 7 of the chests you open bite (halved 2026-12-21).
  const col = () => { const n = RN.s.map && RN.s.map.nodes.find((q) => q.id === RN.s.node); return n ? n.col : 3; };
  const add = G.addEvent || ((e) => { (G.EVENTS = G.EVENTS || []).push(e); });
  add({ id: 'ambush', name: 'Ambush', weight: 15, kind: 'bad', scene: () => G.BattleScene('ambush', col()) });
  add({ id: 'mimic', name: 'Supply Cache', weight: 4.5, kind: 'bad', scene: (keep) => G.EventScene({ mimic: true, keep }) });
})();
