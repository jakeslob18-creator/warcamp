// ===== WARCAMP — the WYRMSWORN: winged guards of honour, sworn to the great wyrms (Dragonkind, rare, a pair, assassin) =====
// They take wing and, like every assassin, go for the enemy's back rank: straight over the heads of the front line, to come down behind their mark.
// They strike in passing, hang over a foe on beating wings, or land and fight on foot for a while (js/battle.js 'on the wing', G.FLIGHT 'sworn';
// overhead: they needn't go round anybody). Their gift is the GLIDING STRIKE: wings open, up and over the line, level on the air, and down on the
// enemy farthest back within reach, on their feet; from the ground or out of the air.
// Everything they need is registered here (biomes, flavor, balance); their pictures are painted in js/eight/wyrmsworn.js.
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const REACH = 175, HOP = 40; // how far they glide; nearer than HOP they'd rather have somebody else to land on

  G.UNITS.wyrmsworn = { id: 'wyrmsworn', name: 'Wyrmsworn', tierNames: ['Wyrmsworn', 'Wyrmsworn Glaives', 'Wyrmsworn Honor Guards'], race: 'Dragonkind', cls: 'assassin', rarity: 'rare', count: 2,
    hp: 60, atk: 8.3, armor: 25, tierMul: [1, 1.8, 3.25], range: 16, speed: 38, aspd: 1.05, cost: 3, sprite: 'wyrmsworn', weapon: 'glaive', body: 'biped', fly: true, overhead: true, rad: [8, 8.5, 9], foot: [4, 'claw'], poise: 26,
    resist: { fire: 0.25 }, passive: 'wyrmsworn', biomes: ['volcano', 'magma', 'throne'],
    ability: { id: 'wyrm_glide', mana: 40, name: 'Gliding Strike', desc: 'Flies over the front line and comes down behind the back rank. Gliding Strike: swoops onto the enemy farthest back within reach, landing with a blow for 2× damage.',
      up: ['T2: The landing beats its wings and throws small enemies round the target back.', 'T3: After landing it attacks 40% faster for 4s.'] } };

  // ---------- Gliding Strike ----------
  const ez = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  // how high it is at q (0..1) of the way: up on one great beat, a long level glide that sinks a little, then down on its mark
  // (z0: from where it begins, 0 on the ground)
  const height = (q, H, z0) => (q < 0.2 ? z0 + (H - z0) * Math.sin((q / 0.2) * Math.PI / 2) : q < 0.8 ? H * (1 - 0.2 * ((q - 0.2) / 0.6)) : H * 0.8 * (1 - Math.pow((q - 0.8) / 0.2, 1.7)));
  const deep = (u, v) => (u.team ? -v.x : v.x); // (how far back it stands behind its own lines)
  function mark(api, u, t) {
    const all = api.enemies(u).filter((v) => !(v.invis > 0) && !v.gone && !v.held), low = all.filter((v) => !api.flying(v)), es = low.length ? low : all; if (!es.length) return null; // (a flyer only where nobody else is left)
    const near = es.filter((v) => api.dist(u, v) < REACH), far = near.filter((v) => api.dist(u, v) > HOP + v.rad), L = far.length ? far : near;
    if (!L.length) return t && es.includes(t) ? t : es.sort((a, b) => api.dist(u, a) - api.dist(u, b))[0];
    return L.sort((a, b) => deep(u, b) + (b.def.ranged ? 40 : 0) - deep(u, a) - (a.def.ranged ? 40 : 0))[0];
  }
  AB.wyrm_glide = (api, u, t, tier) => {
    const v = mark(api, u, t); if (!v || u.z > 0) return; const z0 = u.alt > 1 ? u.alt : 0, d = Math.min(api.dist(u, v), REACH + 30), T = Math.max(0.72, Math.min(1.12, 0.6 + d / 340));
    u._glide = { v, t: 0, T, H: Math.max(20 + d * 0.05, z0 + 3), z0, tier, x: v.x, y: v.y }; u.sw = u.tk = null; u.alt = 0; u.aloft = false; u.tgt = v; u.retarget = T + 0.4; u.stalk = 0; u.pend = null; u.face = Math.sign(v.x - u.x) || u.face; u.z = Math.max(0.5, z0); u.vz = 0.01; u.vx = u.vy = 0;
    if (api.aoe) api.aoe(u, 'glide', T, 0.55); else u.swing = T; api.S.play('whoosh'); if (!z0) api.FX.dust(u.x, u.y, 10);
  };
  const beat = (api, u, r) => { const B = api.B; if (!B.parts || B.parts.length > 1300) return; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, c = Math.cos(a), s = Math.sin(a) * 0.5; B.parts.push({ k: 'p', x: u.x + c * 8, y: u.y + s * 8, z: 2, vx: c * r * 2.6, vy: s * r * 2.6, vz: 6 + (i % 3) * 5, life: 0.36 + (i % 4) * 0.05, c: i % 3 ? '#d8ccb0' : '#f4ecd8', s: i % 2 ? 2 : 1, g: 20, fade: 1 }); } };
  PS.wyrmsworn = {
    onStart(api, u) { u._lane = api.B.units.filter((v) => v.team === u.team && v.def === u.def).indexOf(u) % 2 ? 1 : -1; }, // (the two of them fly side by side, not one on top of the other)
    onTick(api, u, dt) {
      const g = u._glide; if (!g) { if (u.alt > 3 && !u.held && !(u.stun > 0)) for (const v of api.B.units) if (v !== u && v.alive && !v.gone && v.def === u.def && v.team === u.team && v.alt > 3) { const dx = u.x - v.x, dy = u.y - v.y, d = Math.hypot(dx, dy); if (d < 22) { const k = Math.min(26, (22 - d) * 3) * dt / (d || 1); u.x += (d ? dx : u._lane || 1) * k; u.y += (d ? dy : 0) * k; } } return; } // (nothing else keeps two flyers apart)
      g.t += dt; const q = g.t / g.T;
      if (u.held || u.stun > 0 || u.status.frozen > 0 || (u.vz > 20 && q > 0.05)) { u._glide = null; u.aoe = null; u.swing = 0; return; } // (caught, stunned, or knocked off its course: it falls as anybody does)
      if (q < 1) { const v = g.v, left = Math.max(0.05, g.T - g.t); if (v && v.alive && !v.gone && Math.hypot(v.x - g.x, v.y - g.y) < 60) { g.x = v.x; g.y = v.y; } // (it follows its mark)
        const stop = (u.rad + (v ? v.rad : 8)) * 0.85, dx = g.x - u.x, dy = g.y - u.y, d = Math.hypot(dx, dy) || 1, k = Math.max(0, d - stop) / d / left, w = 0.55 + 0.45 * ez(q / 0.3); // (it gathers way)
        u.vx = dx * k * w; u.vy = dy * k * w; const sp = Math.hypot(u.vx, u.vy); if (sp > 330) { u.vx *= 330 / sp; u.vy *= 330 / sp; }
        u.z = Math.max(0.5, height(q, g.H, g.z0)); u.vz = 0.01; if (Math.abs(dx) > 4) u.face = Math.sign(dx) || u.face; if (q > 0.12 && q < 0.8 && api.R() < dt * 9) { const B = api.B; if (B.parts && B.parts.length < 1300) B.parts.push({ k: 'p', x: u.x - Math.sign(u.vx) * 12, y: u.y + (api.R() - 0.5) * 16, z: u.z + 12 + api.R() * 10, vx: -u.vx * 0.12, vy: 0, vz: 0, life: 0.28, c: '#e8eef8', s: 1, g: 0, fade: 1 }); }
        return; }
      // down it comes: the blow, the dust, the beat of its wings
      u._glide = null; const v = g.v, T2 = g.tier >= 2, m = u.atk * (u.ap || 1); if (v && v.alive && !v.gone && !api.flying(v)) u.sw = { v, k: 'land', ph: 'stand', t: 0, n: 0, S: 1.8 + api.R() * 1.4, open: true }; /* (it stays down and fights on foot for a moment before it is up again) */ u.z = 0; u.vz = 0; u.vx *= 0.15; u.vy *= 0.15; u.atkT = Math.max(u.atkT || 0, 0.4);
      if (api.aoeLand) api.aoeLand(u, 'glide', 0.55); api.FX.dust(u.x, u.y, 14); api.S.play('thud'); if (api.T && api.T.trample) api.T.trample(u.x, u.y, 7, 0.6);
      if (v && v.alive && !v.gone && api.dist(u, v) < u.range + u.rad + v.rad + 12) { u.face = Math.sign(v.x - u.x) || u.face; api.damage(u, v, m * 2, { knock: 30 }); api.S.play('slash'); }
      if (T2) { const r = 32; beat(api, u, r); api.FX.ring(u.x, u.y, r, '#e8dcc0'); api.S.play('whoosh');
        for (const w of api.enemies(u)) if (w.alive && !w.gone && w !== v && !api.flying(w) && !w.big && !w.heavy && w.rad <= 11 && !(w.card && w.card.boss) && api.dist(u, w) < r + w.rad) { const a = Math.atan2(w.y - u.y, w.x - u.x); w.vx = (w.vx || 0) + Math.cos(a) * 190; w.vy = (w.vy || 0) + Math.sin(a) * 90; w.vz = Math.max(w.vz || 0, 55); w.z = Math.max(w.z || 0, 0.5); } }
      if (g.tier >= 3) { api.buff(u, 'aspd', 1.4, 4); if (api.text) api.text(u.x, u.y - (u.spr ? u.spr.h : 40) - 12, 'OATHBOUND', '#ffd86a', 0.95); }
    },
  };

  // ---------- where they turn up, what is said of them ----------
  const hook = () => { const F = G.FLAVOR && G.FLAVOR.u; if (F && !F.wyrmsworn) F.wyrmsworn = 'Their oath is older than the crown it protects.'; const H = G.BIOME_THEME; if (H) for (const b of ['volcano', 'magma', 'throne']) if (H[b] && H[b].home && H[b].home.add) H[b].home.add('wyrmsworn'); };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
})();
