// ===== WARCAMP — the SCALEHULK: a wingless dragon built like an ape (Dragonkind, uncommon, one body, tank) =====
// It goes on its knuckles, gallops on all fours when the foe is far off, and fights with fists as big as a man. Its gift is the HAYMAKER: a fist dragged
// back along the ground and swung up from under, which sends its target flying into its own ranks (the fall and the crash are the game's own: js/battle.js toss).
// Everything it needs is registered here (biomes, flavor, balance); its pictures are painted in js/eight/drakebrute.js.
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {});
  const WIND = 0.46, WIND2 = 0.36, AFTER = 0.42, REACH = 12; // (seconds from the first move to the blow, for the first fist and the second; how far past its usual reach it still lands)

  G.UNITS.drakebrute = { id: 'drakebrute', name: 'Scalehulk', tierNames: ['Scalehulk', 'Horned Scalehulk', 'Scalehulk Alpha'], race: 'Dragonkind', cls: 'tank', rarity: 'uncommon', count: 1,
    hp: 68, atk: 7.8, armor: 20, tierMul: [0.94, 1.62, 2.85], range: 13, speed: 32, aspd: 1.25, cost: 2, sprite: 'drakebrute', weapon: 'fists', body: 'biped', rad: [9, 9.5, 10], foot: [4, 'claw'], poise: 32, sweep: 'slam',
    resist: { fire: 0.25 }, passive: 'drakebrute', tameable: true, biomes: ['forest', 'caves', 'volcano'],
    ability: { id: 'hulk_haymaker', mana: 55, near: REACH - 2, name: 'Haymaker', desc: 'Swings a huge fist up from the ground for 1.3× damage and sends its target flying into its own ranks, hurting whoever it lands on. Big enemies stay put: they take 1.8× and are stunned for 0.8s.',
      up: ['T2: The crash hits a wider area, hurts more and stuns everyone in it.', 'T3: Swings the other fist at a second enemy right after.'] } };

  // ---------- Haymaker ----------
  const here = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed && !(v.invis > 0), low = (api, v) => !api.flying(v) && !(v.z > 6);
  const inReach = (api, u, v, more = 0) => api.gap(u, v) < u.range + u.rad + v.rad + REACH + more;
  const light = (v) => !v.big && !v.heavy && !v.pin && !v.stunImm && !(v.card && v.card.boss) && !v.def.holeFight && (v.wrad || v.rad) < 14;
  const mark = (api, u, t, not) => { if (here(t) && t !== not && low(api, t) && inReach(api, u, t)) return t; const L = api.enemies(u).filter((v) => v !== not && here(v) && low(api, v) && inReach(api, u, v)); return L.sort((a, b) => (light(b) ? 20 : 0) - api.dist(u, b) - (light(a) ? 20 : 0) + api.dist(u, a))[0] || null; };
  // where it comes down: on whoever stands behind it, the thickest knot of them or the archers; with nobody there, simply away
  function spot(api, u, v) {
    const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1, ex = dx / d, ey = dy / d, foes = api.enemies(u).filter((w) => w !== v && here(w) && low(api, w)); let best = null, bs = 0;
    for (const w of foes) { const x = w.x - v.x, y = w.y - v.y, l = Math.hypot(x, y); if (l < 26 || l > 150 || (x * ex + y * ey) / l < 0.15) continue; const n = foes.filter((q) => Math.hypot(q.x - w.x, q.y - w.y) < 24).length, q = n + (w.def.ranged || w.def.kite ? 1 : 0) - l / 200; if (q > bs) { bs = q; best = w; } }
    return best ? [best.x, best.y, 1] : [v.x + ex * 38, v.y + ey * 20, 0]; }
  function land(api, u, v, tier) {
    const m = u.atk * (u.ap || 1), B = api.B, S = api.S; if (!here(v) || !inReach(api, u, v, 8)) { S.play('swish'); return; }
    u.face = Math.sign(v.x - u.x) || u.face; const x0 = v.x, y0 = v.y; api.FX.dust(x0, y0, 8); S.play('crit'); B.shake = Math.max(B.shake || 0, 3); if (B.parts && B.parts.length < 1300) for (let i = 0; i < 9; i++) B.parts.push({ k: 'p', x: x0 + (i % 3 - 1) * 4, y: y0 + 1, z: 4 + i * 2.4, vx: u.face * (20 + (i % 4) * 14), vy: (i % 3 - 1) * 10, vz: 60 + (i % 5) * 16, life: 0.3 + (i % 3) * 0.06, c: i % 3 ? '#e8d6a8' : '#fff4d8', s: i % 2 ? 1 : 2, g: 160, fade: 1 });
    if (!light(v)) { api.damage(u, v, m * 1.8, { knock: 20 }); if (v.alive) api.stun(v, 0.8); return; }
    const [x, y, on] = spot(api, u, v); api.damage(u, v, m * 1.3, { knock: 110 }); if (!v.alive) return; // (killed by it, the body flies all the same)
    const D = Math.hypot(x - v.x, y - v.y), vz = 78 + Math.min(150, D) * 0.52, t = 2 * vz / 320; v.pend = null; v.channel = null; api.toss(u, v, (x - v.x) / t, (y - v.y) / t, vz); if (!on) v.tossBy = null; /* (nobody to crash into: it lands on its feet) */ if (api.text) api.text(v.x, v.y - (v.spr ? v.spr.h : 24) - 10, 'LAUNCHED!', '#ffb070', 0.9);
    (u._sent || (u._sent = [])).push({ v, t: 0, T: tier, m }); }
  AB.hulk_haymaker = (api, u, t, tier) => {
    const v = mark(api, u, t); if (!v) { u.mana = u.manaMax * 0.9; return; }
    const go = { v, tier, at: WIND, n: tier >= 3 ? 2 : 1, done: 0 }; u.pend = null; u.tgt = v; api.faceTo(u, v.x); api.aoe(u, 'haymaker', WIND, AFTER); api.S.play('roar'); api.FX.dust(u.x - u.face * 10, u.y, 5);
    api.channel(u, WIND + AFTER * 0.8 + (go.n > 1 ? WIND2 + AFTER : 0), (api, u, dt, el) => {
      if (!here(go.v) && el < go.at) go.v = mark(api, u, u.tgt, go.last) || go.v; // (its mark may fall while it draws back)
      if (here(go.v) && el < go.at) { u.tgt = go.v; api.faceTo(u, go.v.x); }
      if (el < go.at || go.done >= go.n) return; go.done++; api.aoeLand(u, go.done > 1 ? 'haymakerL' : 'haymaker', AFTER); land(api, u, go.v, tier); go.last = go.v;
      if (go.done < go.n) { const w = mark(api, u, null, go.v); if (!w) { go.n = go.done; if (u.channel) u.channel.t = Math.min(u.channel.t, AFTER * 0.8); return; } go.v = w; go.at = el + AFTER * 0.55 + WIND2; go.next = el + AFTER * 0.55; }
    });
    const c = u.channel; if (c) { c.foot = true; const fn = c.fn; c.fn = (api, u, dt, el) => { if (go.next && el >= go.next) { go.next = 0; api.aoe(u, 'haymakerL', go.at - el, AFTER); } fn(api, u, dt, el); }; }
  };
  // ---------- far from the foe it gallops; and it watches where the ones it hit come down ----------
  const FAR = 78, NEAR = 46; let ready = {};
  const paces = (u) => { const k = 'drakebrute_run', T = u.tier, r = G.Art.sprite(k, T); if (!ready[T] && G.Eight && G.Eight.ahead && G.Gait) { ready[T] = 1; const N = G.Gait.N8(r), L = Array.from({ length: N }, (_, w) => ({ walk: w * 4 / N })); for (const d of ['n', 's', 'ne', 'se', 'e']) G.Eight.ahead({ spr: r, _e8n: d }, L); } return r; };
  PS.drakebrute = {
    onStart(api, u) { u._spr0 = u.spr; u._at = [u.x, u.y]; },
    onTick(api, u, dt) { if (G.still(u)) return; // (in the very step it was taking: js/fx.js G.still)
      const t = u.tgt, d = t && t.alive ? api.dist(u, t) - u.range - u.rad - t.rad : 0, free = !u.channel && !u.pend && !(u.swing > 0) && !(u.z > 0) && !(u.stun > 0) && !u.held && !(u.status && u.status.frozen > 0);
      const P = u._at || (u._at = [u.x, u.y]), gone = Math.hypot(u.x - P[0], u.y - P[1]); P[0] = u.x; P[1] = u.y; if (dt > 0) u._go = (u._go || 0) * 0.8 + (gone / dt > 9 ? 0.2 : 0); // (is it really getting anywhere? u.moving is not yet known here)
      const run = u._go > 0.4 && free && t && t.alive && d > (u._run ? NEAR : FAR); if (!!run !== !!u._run && u.spr) { if (run) { const r = paces(u); if (r && u.spr !== r) { u._spr0 = u.spr; u.spr = r; } } else if (u._spr0) u.spr = u._spr0; u._run = !!run; }
      if (run) { api.buff(u, 'spd', 1.45, 0.12, 'hulk_run'); if (api.R() < dt * 7) api.FX.dust(u.x - u.face * 8, u.y + 1, 1); }
      const L = u._sent; if (!L || !L.length) return;
      u._sent = L.filter((q) => { const v = q.v; q.t += dt; if (!v.alive || v.gone || q.t > 2.5) return false; if (v.z > 0 && q.t < 2.4) { if (api.R() < dt * 14) api.FX.dust(v.x, v.y, 1); return true; }
        const T2 = q.T >= 2, r = T2 ? 38 : 30; api.FX.ring(v.x, v.y, r, '#e8c88a'); api.FX.dust(v.x, v.y, T2 ? 14 : 7); if (T2) { if (api.T && api.T.crater) api.T.crater(v.x, v.y, 5); api.B.shake = Math.max(api.B.shake || 0, 4); }
        for (const w of api.enemies(u)) if (w !== v && here(w) && low(api, w) && api.dist(v, w) < r + w.rad) { api.damage(u, w, q.m * (T2 ? 1.4 : 1.2), { knock: 30 }); if (T2 && w.alive && !(w.card && w.card.boss)) api.stun(w, 0.7); } return false; });
    },
  };

  // ---------- where it turns up, what is said of it ----------
  const hook = () => { ready = {}; const F = G.FLAVOR && G.FLAVOR.u; if (F && !F.drakebrute) F.drakebrute = 'Evolution offered it wings. It chose arms.'; const H = G.BIOME_THEME; if (H) for (const b of G.UNITS.drakebrute.biomes) if (H[b] && H[b].home && H[b].home.add) H[b].home.add('drakebrute'); };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
})();
