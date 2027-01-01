// ===== ROGUEWAR — the Unferried: the dead pirates who raid the crossing of the Styx (enemy-only) =====
// (user, 31 Dec: "I want the pirate invasion and all the river styx ocean travel scenes to be underworld / undead themed. The pirate ship can be decayed with skeleton/decaying pirates")
// They died at sea without a coin for the ferryman, and rob whoever crosses for the fare. Each of them stands in for one of the living raiders (js/units/sea.js), man for man: the same
// health, attack, armour, speed, reach, cost and abilities, as far as it goes even the same blows; only what they are made of is another matter, and what it looks like.
//   their bodies: js/eight/styx_pirates.js · their ship, their words, and when it is their turn: js/sea_styxship.js
(() => {
  const A = G.Art, U = G.UNITS, GHOST = ['#e4fff2', '#8af0c4', '#3ad89a', '#1f8f6c'], PI = Math.PI;
  const as = (id, of, o, ab) => { const d = U[of], n = U[id] = Object.assign({}, d, { id, race: 'Undead', material: 'bone', body: 'bones', sprite: id, likeSprite: d.sprite, unferried: 1 }, o); n.ability = Object.assign({}, d.ability, ab);
    const R = A.REG[d.sprite]; if (R) A.register(id, R.fn, R.opts); }; // (how tall he is and how he strides, as his living fellow: js/art.js measure; how far his blows reach: js/eight/styx_pirates.js)
  const all = () => {
    as('styx_deckhand', 'pirate_deckhand', { name: 'Drowned Deckhands', tierNames: ['Drowned Deckhands', 'Bilge Bones', 'Deathless Corsairs'], foot: [2, 'bare'] }, { name: 'Boarding Leap', desc: 'Leaps onto the weakest enemy nearby, all bones and cutlass.' });
    as('styx_musketeer', 'pirate_musketeer', { name: 'Rotted Musketeer', tierNames: ['Rotted Musketeer', 'Hollow Sharpshooter', 'Coin-Eyed Deadeye'], passive: 'styx_smoke', shotLook: (u) => shotLook(1) }, { name: 'Steady Aim', desc: 'Holds the breath he no longer has and fires a heavy ball for triple damage (T3: it punches through the line).' });
    as('styx_bosun', 'pirate_bosun', { name: 'Weedbeard Bosun', tierNames: ['Weedbeard Bosun', 'Barnacle Quartermaster', 'Undrowned Bosun'] }, { id: 'styx_hook', name: 'Haul Under', desc: 'Hurls his rusty boarding hook at a distant foe and drags it across the deck to him, stunned.' });
    as('styx_captain', 'pirate_captain', { name: 'Unferried Captain', tierNames: ['Unferried Captain', 'Dead Man\'s Captain', 'Lord of the Unferried'] }, { id: 'styx_broadside', name: 'Ghostly Broadside', desc: 'Signals his wreck: its cannons fire a salvo of cold fire into your ranks, and his crew fights harder for a few seconds.', up: ['T2: Four ghost shots.', 'T3: Five ghost shots, and they set the deck alight.'] });
  };
  all();
  // a ball of cold fire, r px: white at the heart, and a few sparks of it left behind on its way
  const ball = (c, x, y, r) => { x = Math.round(x); y = Math.round(y); for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r + r * 0.6 - j * j)); c.fillStyle = '#1f8f6c'; c.fillRect(x - w, y + j, w * 2 + 1, 1); if (w > 1 && Math.abs(j) < r) { c.fillStyle = '#7dffc0'; c.fillRect(x - w + 1, y + j, w * 2 - 1, 1); } } c.fillStyle = '#ffffff'; c.fillRect(x - (r > 2 ? 1 : 0), y - 1, r > 2 ? 2 : 1, r > 2 ? 2 : 1); };
  const shotLook = (r) => (c, p, x, y, time) => { const dx = p.tx - p.sx, dy = p.ty - p.tz - p.sy + p.sz, l = Math.hypot(dx, dy) || 1; for (let i = 5; i > 0; i--) { const q = Math.round(r * 0.8 * (1 - i / 7)), X = Math.round(x - dx / l * i * r * 1.1), Y = Math.round(y - dy / l * i * r * 1.1 + Math.sin(time * 30 + i * 2) * 0.8); c.fillStyle = i > 3 ? '#1f8f6c' : i > 1 ? '#3ad89a' : '#8af0c4'; c.fillRect(X - q, Y - q, q * 2 + 1, q * 2 + 1); } ball(c, x, y, r); };
  const burst = (B, x, y, n) => { for (let k = 0; k < n; k++) { const a = Math.random() * PI * 2, v = 15 + Math.random() * 45; parts(B, { k: 'p', x, y, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vz: 30 + Math.random() * 60, life: 0.35 + Math.random() * 0.3, c: GHOST[k % 4], s: k % 3 ? 1 : 2, g: 160, fade: 1 }); } };

  const tick = (B, fn) => (B.tickers || (B.tickers = [])).push(fn), fxList = (B) => (B.T.fx || (B.T.fx = [])), parts = (B, o) => { if (B.parts.length < 1400) B.parts.push(o); };
  // the smoke of a gun whose powder drowned long ago: as the living musketeer's (js/units/sea.js musket_smoke), green and cold
  G.PASSIVES.styx_smoke = { onTick: (api, u, dt) => {
    if (u.atkT > (u._pa != null ? u._pa : 99) + 0.05 && u.swingKind === 'shot') { const B = api.B, mx = u.x + u.face * 15, mz = u.spr.h * 0.62;
      for (let k = 0; k < 6; k++) parts(B, { k: 'p', x: mx + u.face * Math.random() * 6, y: u.y + (Math.random() - 0.5) * 2, z: mz + (Math.random() - 0.5) * 3, vx: u.face * (10 + Math.random() * 16) + (B.T.windAt ? B.T.windAt(B.time) * 8 : 0), vy: (Math.random() - 0.5) * 4, vz: 4 + Math.random() * 8, life: 1.1 + Math.random() * 0.6, c: k % 3 ? '#a8d0bc' : '#6fa08c', s: 2, g: 0, fade: 1, grow: 1 });
      parts(B, { k: 'p', x: mx + u.face * 2, y: u.y, z: mz, vx: 0, vy: 0, vz: 0, life: 0.08, c: '#c8ffe8', s: 3, g: 0, fade: 1 });
      api.S.play('boom'); u._ram = 1; }
    if (u._ram && !(u.swing > 0) && !u._act) { if (!(u.atkT > 0.8) || u._aimT || !G.Moves) u._ram = 0; else if (!u.moving && !u.channel) { u._ram = 0; G.Moves.act(u, 'pi_reload', Math.min(1.5, u.atkT), { free: 1 }); } }
    u._pa = u.atkT; } };
  // his hook flies and bites just as the living bosun's does (js/units/sea.js); its rope is green with weed
  G.ABILITIES.styx_hook = (api, u, t, tier) => {
    const B = api.B, far = api.enemies(u).filter((v) => !v.gone && !api.flying(v) && api.dist(u, v) > 34 && api.dist(u, v) < 150).sort((a, b) => (b.def.ranged ? 1 : 0) - (a.def.ranged ? 1 : 0) || api.dist(u, b) - api.dist(u, a));
    const pullOne = (v, delay) => { const h = { t: -delay, T: 0.32, hit: false };
      fxList(B).push({ y: () => Math.max(u.y, v.y) + 0.5, life: () => h.t < 0.95 && u.alive, draw: (c) => { if (h.t < 0) return; const ux = u.x + u.face * 6, uy = u.y - u.spr.h * 0.55, k = Math.min(1, h.t / h.T), ex = ux + (v.x - ux) * k, ey = uy + (v.y - v.z - v.spr.h * 0.5 - uy) * k - Math.sin(k * PI) * 10, mx = (ux + ex) / 2, my = Math.max(uy, ey) + 6, n = Math.max(4, Math.ceil(Math.hypot(ex - ux, ey - uy) / 1.5));
        for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= n; i++) { const q = i / n, x = Math.round((1 - q) * (1 - q) * ux + 2 * q * (1 - q) * mx + q * q * ex), y = Math.round((1 - q) * (1 - q) * uy + 2 * q * (1 - q) * my + q * q * ey); c.fillStyle = pass ? (i % 3 ? '#7a8a5c' : '#4a6a48') : '#14201c'; c.fillRect(x, pass ? y : y + 1, 1, 1); if (pass && i % 9 === 4) { c.fillStyle = '#3c5e42'; c.fillRect(x, y + 1, 1, 2 + (i % 2)); } } // (a rope of whole pixels, rags of weed on it)
        c.fillStyle = '#14201c'; c.fillRect(Math.round(ex) - 2, Math.round(ey) - 3, 5, 5); c.fillStyle = '#8a6448'; c.fillRect(Math.round(ex) - 1, Math.round(ey) - 2, 3, 3); c.fillStyle = '#c8b898'; c.fillRect(Math.round(ex), Math.round(ey) - 2, 1, 1); } });
      tick(B, (dt) => { h.t += dt; if (!u.alive || !v.alive) return h.t < 1;
        if (!h.hit && h.t >= h.T) { h.hit = true;
          api.damage(u, v, u.atk * (u.ap || 1) * (tier >= 2 ? 1.6 : 1.2), {}); api.stun(v, 0.8); api.text(v.x, v.y - v.spr.h - 8, 'HOOKED!', '#9affd8', 1);
          if (!v.big && !v.heavy) { const dx = u.x + u.face * (u.rad + v.rad + 4) - v.x, dy = u.y - v.y; v.z = 1; v.vz = 70; v.vx = dx / 0.42; v.vy = dy / 0.42; }
          api.S.play('swish'); }
        return h.t < 1; }); };
    const list = far.length ? far : t ? [t] : []; if (!list.length) return;
    u.swing = 0.3; if (G.Moves) G.Moves.act(u, 'hu_castline', 0.72, { hit: 0.05 }); pullOne(list[0], 0); if (tier >= 3 && list[1]) pullOne(list[1], 0.6);
  };

  // he signals his wreck: as many shots, as hard and as often as the living captain's, but her guns speak in cold fire: a green flash at the port, a shot that trails it, pale smoke that hangs
  G.ABILITIES.styx_broadside = (api, u, t, tier) => {
    const B = api.B, T = B.T, foes = api.enemies(u).filter((v) => !v.gone), n = tier >= 3 ? 5 : tier >= 2 ? 4 : 3; if (!foes.length) return;
    u.swing = 0.35; if (G.Moves) G.Moves.act(u, 'hu_broadside', 0.75, { hit: 0.16 });
    for (const v of api.allies(u)) if (api.dist(u, v) < 90) api.buff(v, 'atk', 1.25, 4);
    for (let i = 0; i < n; i++) { const v = foes[(Math.random() * foes.length) | 0], ax = v.x + (Math.random() - 0.5) * 24, ay = v.y + (Math.random() - 0.5) * 14;
      const sx = T.gunX ? T.gunX(ax, i) : ax - 20, sy = T.gunY != null ? T.gunY : 8;
      tick(B, ((d) => { let w = d; return (dt) => { w -= dt; if (w > 0) return true;
        for (let k = 0; k < 5; k++) parts(B, { k: 'p', x: sx + (Math.random() - 0.5) * 6, y: sy + 30, z: 30 + Math.random() * 4, vx: (Math.random() - 0.5) * 16, vy: 6, vz: 6 + Math.random() * 8, life: 1.2, c: k % 2 ? '#a8d8c4' : '#6fa896', s: 3, g: 0, fade: 1, grow: 1 });
        for (let k = 0; k < 7; k++) parts(B, { k: 'p', x: sx + (Math.random() - 0.5) * 4, y: sy + 30, z: 30, vx: (Math.random() - 0.5) * 50, vy: 20 + Math.random() * 30, vz: (Math.random() - 0.4) * 40, life: 0.22 + Math.random() * 0.16, c: GHOST[k % 3], s: k < 3 ? 2 : 1, g: 60, fade: 1 });
        api.shoot(u, null, { kind: 'boulder', size: 2.6, aim: { x: ax, y: ay }, x: sx, y: sy + 30, z: 30, sx, sy: sy + 30, sz: 30, speed: 210, arc: 28, aoe: 20, dmg: u.atk * 1.15, knock: 60, ignite: tier >= 3 ? 0.4 : 0, look: shotLook(3), onLand: (api2, p, hit) => { burst(B, p.tx, p.ty, 10); if (!hit && T.crater) T.crater(p.tx, p.ty, 5); } }); api.S.play('boom'); return false; }; })(0.15 + i * 0.22));
    }
  };
})();
