// ===== WARCAMP — the SIRENS (enemy only): they come aboard when their song has turned the helm (js/sirens.js) =====
// A back-rank singer who strums a lyre. Her song turns one enemy round for a moment; whoever has just heard it is safe from it for a while,
// legendary and mythic units shrug it off, and it never takes the last one standing. Painted in js/eight/siren.js.
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), REACH = 150, DEAF = 7; // DEAF: seconds of peace after the spell
  if (G.RACES && !G.RACES.Sirens) G.RACES.Sirens = '#5ac8b0'; // (card frame colour only: no trait)
  G.UNITS.siren = { id: 'siren', name: 'Siren', tierNames: ['Siren', 'Reef Siren', 'Siren Queen'], race: 'Sirens', cls: 'mage', rarity: 'rare', count: 1,
    hp: 46, atk: 7.5, armor: 5, range: 105, speed: 27, aspd: 1.45, cost: 2, hidden: true, enemyOnly: true, sprite: 'siren', weapon: 'staff', ranged: true, proj: 'bolt', projColor: '#8af0dc', dmgType: 'arcane', body: 'biped', foot: [3, 'claw'],
    ability: { id: 'siren_song', mana: 60, name: 'Siren Song', desc: 'Sings to the strongest enemy in reach: it fights for her for 2s, and those beside it are slowed. Legendary and Mythic units resist.',
      up: ['T2: The spell holds for 2.5s.', 'T3: The song also mends her sisters for 12% of their health.'] } };
  const COL = ['#8af0dc', '#d0fff4', '#ffd88a'];
  // a note of light, whole pixels: a head, a stem, a flag (also for the crossing: js/sirens.js)
  const NOTE = [['..##', '..#.', '..#.', '###.', '###.'], ['.####', '.#..#', '.#..#', '##.##', '##.##'], ['..#.', '..##', '..#.', '##..', '##..']];
  G.sirenNote = (c, x, y, i, col, a = 1, z = 1) => { const N = NOTE[((i % 3) + 3) % 3]; x = Math.round(x) - 2 * z; y = Math.round(y) - 2 * z; const a0 = c.globalAlpha; c.globalAlpha = a0 * a; for (const pass of [0, 1]) { c.fillStyle = pass ? col : 'rgba(8,20,30,0.55)'; for (let r = 0; r < N.length; r++) for (let q = 0; q < N[r].length; q++) if (N[r][q] === '#') c.fillRect(x + q * z + (pass ? 0 : z), y + r * z + (pass ? 0 : z), z, z); } c.globalAlpha = a0; };
  AB.siren_song = (api, u, t, tier) => {
    const B = api.B, idx = (v) => (G.RAR[v.def.rarity] || {}).idx || 0, es = api.enemies(u).filter((v) => v.alive && !v.gone && !v.held && !v.pin && !v.charm && api.dist(u, v) < REACH); if (!es.length) return;
    api.aoe(u, 'song', 0.5, 0.65); if (G.Voice && G.Voice.cast.siren) G.Voice.bark('siren', ['Aaa-ooo', 'Ooo-aaa', 'Laa-ooh'][(api.R() * 3) | 0]);
    const free = es.filter((v) => !(v._deaf > B.time)), pool = free.length ? free : es, v = pool.slice().sort((a, b) => b.atk * (b.cnt || 1) - a.atk * (a.cnt || 1))[0], own = B.units.filter((q) => q.alive && !q.gone && (q.charm ? q.charm.team : q.team) !== u.team && !q.charm).length;
    const fl = { t: 0, x: v.x, y: v.y }; (B.airFx || (B.airFx = [])).push({ draw: (c) => { if (fl.t >= 1.15) return false; for (let i = 0; i < 9; i++) { const q = fl.t * 1.5 - i * 0.085; if (q < 0 || q > 1) continue; const x = u.x + (fl.x - u.x) * q, y = u.y - u.spr.h * 0.7 + (fl.y - v.spr.h * 0.6 - (u.y - u.spr.h * 0.7)) * q - Math.sin(q * Math.PI) * 14 + Math.sin(q * 9 + i * 2) * 5; G.sirenNote(c, x, y, i, COL[i % 3], Math.min(1, (1 - q) * 4, q * 6)); } return true; } });
    (B.tickers || (B.tickers = [])).push((dt) => { fl.t += dt; if (v.alive) { fl.x = v.x; fl.y = v.y - (v.alt || 0) - v.z; } if (fl.t < 0.6) { if (!u.alive) fl.t = 9; return u.alive; } if (!fl.hit) { fl.hit = 1; if (!v.alive || v.gone || !u.alive) return true;
        const top = v.y - (v.alt || 0) - v.z - v.spr.h - 8; for (const q of api.enemies(u)) if (q !== v && q.alive && Math.hypot(q.x - v.x, q.y - v.y) < 34 + q.rad) { api.buff(q, 'aspd', 0.75, 2.5); api.buff(q, 'spd', 0.6, 2.5); }
        api.FX.ring(v.x, v.y, 30, '#8af0dc');
        if (B._waxed && v.team === 0) api.charm(v, 1, u); else if (idx(v) >= 4 || (v.card && v.card.boss) || v._deaf > B.time || own < 2) { api.text(v.x, top, 'RESISTED', '#e0d8f0', 0.9); if (!(idx(v) >= 4)) { api.buff(v, 'aspd', 0.75, 2.5); api.buff(v, 'spd', 0.6, 2.5); } }
        else { v._deaf = B.time + DEAF; api.charm(v, tier >= 2 ? 2.5 : 2, u); }
        if (tier >= 3) for (const q of api.allies(u)) if (q.alive && q.def.id === 'siren' && api.dist(u, q) < 110) { api.heal(q, q.maxhp * 0.12); api.FX.sparkle(q.x, q.y - q.spr.h * 0.6, '#8af0dc', 5); } }
      return fl.t < 1.2; });
  };
  if (typeof window !== 'undefined') window.addEventListener('load', () => { const F = G.FLAVOR && G.FLAVOR.u; if (F && !F.siren) F.siren = 'Lovely voice. Terrible navigation advice.'; });
})();
