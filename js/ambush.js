// ===== WARCAMP — ambushes and the '?' (Mystery) node roll =====
// An ambush starts as a quiet road with a couple of scouts on it. A second or so into the fight (or as soon as your
// units advance) a fortress-strength war party bursts out of the foliage at the edges of the field. Its units are in
// the battle from the start, hidden ('lurk': not drawn, not targetable, not acting) so the fight can't end early.
(() => {
  const RN = G.Run;
  G.Ambush = {
    // the army: two weak scouts in plain sight + the hidden war party (a fortress-sized force for this sub-stage)
    army(col) {
      const st = RN.s.stage, bk = G.BIOME_KEYS[st] || 'forest', home = G.BIOME_RACES[bk] || ['Goblins', 'Orcs'];
      // just a couple of bodies on foot: one pair-card (count 2), or two single units
      const pool = Object.values(G.UNITS).filter((u) => !u.hidden && u.rarity === 'common' && u.cost <= 1 && !u.ranged && !u.fly && (u.count || 1) <= 2);
      const mine = pool.filter((u) => home.includes(u.race)), from = mine.length ? mine : pool, first = RN.pick(from);
      const ids = (first.count || 1) >= 2 ? [first.id] : [first.id, RN.pick(from.filter((u) => (u.count || 1) < 2)).id];
      const scouts = ids.map((id, i) => ({ card: { id, kind: 'unit', tier: 1, uid: 'sc' + i }, x: 520 + RN.rnd() * 20, y: 120 + i * 50 + (ids.length < 2 ? 25 : 0) + (RN.rnd() - 0.5) * 16 }));
      const party = RN.enemyArmy('elite', col).map((e, i) => Object.assign({}, e, { card: Object.assign({}, e.card, { uid: 'amb' + i }), lurk: true }));
      return scouts.concat(party);
    },
    // per battle: hides the war party after every rebuild, springs it, draws the rustling bushes and the banner
    make(o) {
      const { FW, FH, ZX } = o, lurk = new Set(o.enemies.filter((e) => e.lurk).map((e) => e.card.uid));
      const A = { state: 'wait', t: 0, spots: [], start: null, flash: 0 };
      A.hide = (B) => { for (const u of B.units) if (u.team === 1 && lurk.has(u.card.uid)) { u.gone = 'lurk'; u.x = -400; u.y = FH / 2; } };
      // where they come from: the treelines along the top and bottom edges (flanking your line) and the far edge
      const pickSpots = (B) => {
        const hid = B.units.filter((u) => u.team === 1 && u.gone === 'lurk'), out = [];
        const ax = B.units.filter((u) => u.team === 0 && u.alive).map((u) => u.x), mx = ax.length ? ax.reduce((a, b) => a + b, 0) / ax.length : ZX;
        hid.forEach((u, i) => { const side = i % 3, j = Math.floor(i / 3);
          const x = side === 2 ? FW - 26 - (j % 2) * 18 : Math.max(40, Math.min(FW - 60, mx + 40 + j * 46 + (RN.rnd() - 0.5) * 30 + (side ? 30 : 0)));
          const y = side === 0 ? 24 + RN.rnd() * 8 : side === 1 ? FH - 14 - RN.rnd() * 6 : 50 + ((j + 0.5) / Math.max(1, Math.ceil(hid.length / 3))) * (FH - 100);
          out.push({ u, x, y, side, d: i * 0.06 }); });
        return out;
      };
      A.tick = (B, dt) => {
        if (A.state === 'done') { A.t += dt; return; }
        if (!A.start) A.start = B.units.filter((u) => u.team === 0).map((u) => [u, u.x]);
        if (A.state === 'wait') {
          const moved = A.start.some(([u, x0]) => u.alive && u.x > x0 + 24), hurt = B.units.some((u) => u.team === 1 && !lurk.has(u.card.uid) && (!u.alive || u.hp < u.maxhp * 0.85));
          if (B.time > 1.6 || moved || hurt) { A.state = 'rustle'; A.t = 0; A.spots = pickSpots(B); G.Sfx.play('thud'); B.shake = Math.max(B.shake || 0, 3); }
          return;
        }
        A.t += dt;
        for (const sp of A.spots) if (!sp.out) {
          if (Math.random() < dt * 30) B.api.FX.sparkle(sp.x + (Math.random() - 0.5) * 14, sp.y, Math.random() < 0.5 ? '#4c8a34' : '#86c64a', 1);
          if (A.t > 0.55 + sp.d) { // out it bursts
            const u = sp.u; sp.out = true; u.gone = null; u.x = sp.x; u.y = sp.y; u.face = sp.x > ZX ? -1 : 1; u.z = 1; u.vz = 70; u.stun = 0.25; u.retarget = 0;
            u.vx = (sp.side === 2 ? -60 : 0); u.vy = sp.side === 0 ? 50 : sp.side === 1 ? -50 : 0;
            B.api.FX.dust(sp.x, sp.y, 10); B.api.FX.sparkle(sp.x, sp.y, '#5aa83a', 8); B.api.FX.sparkle(sp.x, sp.y, '#9ad058', 6);
          }
        }
        if (A.spots.every((sp) => sp.out)) { A.state = 'done'; A.t = 0; G.Sfx.play('roar'); B.shake = Math.max(B.shake || 0, 5); }
      };
      // world space: a bush shaking at each spot before (and just after) something leaps out of it
      A.drawWorld = (c, t) => {
        if (A.state === 'wait' || (A.state === 'done' && A.t > 0.6)) return;
        for (const sp of A.spots) {
          const fade = sp.out ? Math.max(0, 1 - (A.state === 'done' ? A.t + 0.2 : 0.3) / 0.6) : 1; if (fade <= 0) continue;
          const shk = sp.out ? 0 : Math.sin(t * 46 + sp.x) * 2.2, x = Math.round(sp.x + shk), y = Math.round(sp.y + 2);
          c.globalAlpha = fade;
          c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y + 2, 12, 3, 0, 0, 7); c.fill();
          for (const [dx, dy, r, col] of [[-6, -4, 6, '#2e5a24'], [6, -4, 6, '#2e5a24'], [0, -8, 7, '#3d7a2e'], [-4, -7, 4, '#4c8a34'], [5, -9, 3.5, '#5aa83a'], [0, -11, 3, '#6cb84a']]) {
            c.fillStyle = col; c.beginPath(); c.arc(x + dx + shk * 0.4 * (dy < -6 ? 1 : 0), y + dy, r, 0, 7); c.fill(); }
          c.globalAlpha = 1;
        }
      };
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
  add({ id: 'mimic', name: 'Supply Cache', weight: 4.5, kind: 'bad', scene: () => G.EventScene({ mimic: true }) });
})();
