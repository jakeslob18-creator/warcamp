// ===== WARCAMP — the SOULMONGER (Demons, legendary, one body): what he is, his bargain, and the souls he keeps (G.Souls). His picture: js/eight/soulmonger.js =====
// He keeps a middle distance and flicks a long hooked chain. When his mana is full he makes the strongest enemy in reach an offer: the chain goes out, bites and holds, and he hauls on it, hand over hand, while its
// health and its mana run down the chain into him. Whoever dies on the chain, or a moment after it, is his: a pale likeness of that very creature fights for him until he falls. Then they are free.
//   u._brg   the bargain he is making just now: { v, ph: 0 he offers and throws, 1 the chain is on its way, 2 it holds, 3 over, t0 tH tE: since when, fr: the chain (a free rope of js/battle.js) }
//   v._brg   the same, on the one it was made with; owed: until when its soul is still his
//   z.soulOf whose soul it is. js/battle.js: slain, it only goes out (kill: like something swallowed, it leaves nothing and nothing brings it back); whom a soul calls is one too (summon). js/fx.js draws it with G.ghostOf
(() => {
  const AB = (G.ABILITIES = G.ABILITIES || {}), PS = (G.PASSIVES = G.PASSIVES || {}), PI = Math.PI;
  // By tier: reach: how far the chain goes; hold: how long it holds; share: how much of the dead one's health and blows its soul has; most: how many he keeps
  // wind: seconds from the offer to the throw; fly: till it bites; slack: how much further than its reach it lets anybody go; grace: how long after the chain a death still counts
  // pay: how much of his health a soul he has won gives back to him (he is a summoner: his own body is no match for a brawler's, what he wins makes up for it. User, 25 Dec)
  // drain: every so many seconds, dm x his attack (boss: a final boss gives this much of it), heal: how much of it he gains, by tier; mana: of its own, a second; back: how much of that is his
  // slow: a large one's speed, and by tier its blows, while it is held (soft: the same for the leader of a boss level); drag: px a second he hauls a small one in; firm: no stun makes him let go (the third tier: else every third of his bargains there is broken off); stay: seconds his souls fight on once he has fallen
  const N = { reach: [150, 158, 166], hold: [4, 4.5, 5], share: [0.7, 0.9, 1.1], pay: [0.5, 0.5, 0.5], most: [1, 2, 3], wind: 0.7, cast: 0.8, fly: 0.15, end: 0.26, slack: 70, grace: 3, drain: { every: 0.4, dm: [0.58, 0.75, 0.9], boss: 0.5, heal: [0.1, 0.1, 0.1], mana: 0.18, back: [0.6, 0.6, 0.25] }, slow: [0.35, [0.78, 0.78, 1]], soft: [0.65, [0.85, 0.85, 1]], drag: 18, rise: 0.95, firm: [0, 0, 1], stay: [0, 0, 10] };
  const here = (v) => v && v.alive && !v.gone && !v.held && !v.swallowed, large = (v) => !!(v.big || v.heavy || (v.wrad || v.rad) >= 13 || v.pin || v.def.rooted), leader = (v) => !!(v.card && v.card.boss), top = (v) => v.y - (v.alt || 0) - (v.z || 0) - v.spr.h, mine = (B, u) => B.units.filter((z) => z.alive && z.soulOf === u && !z.soul2);

  G.UNITS.soulmonger = { id: 'soulmonger', name: 'Soulmonger', tierNames: ['Soul Peddler', 'Soulmonger', 'Master of Bargains'], race: 'Demons', cls: 'summoner', rarity: 'legendary', count: 1,
    hp: 330, atk: 26, armor: 20, tierMul: [0.92, 1.7, 3.5], range: 62, speed: 27, aspd: 1.3, cost: 6, sprite: 'soulmonger', weapon: 'chain', body: 'biped', rad: 8, foot: [5, 'boot'], poise: 50, swats: 0.8, passive: 'soulmonger', biomes: ['hell', 'throne', 'styx'],
    ability: { id: 'bargain', mana: 50, name: 'The Bargain', desc: 'Chains the strongest enemy in reach for 4s and drains its health and mana. If it dies on the chain, he heals by half and its soul fights for him at 70% strength. He keeps one soul.',
      up: ['T2: The chain holds for 4.5s. Two souls, at 90% strength.', 'T3: 5s, and no stun makes him let go. Three souls, at 110% strength, and they outlast him by 10s.'] } };

  Object.assign(G.CARD_SHORT || (G.CARD_SHORT = {}), { 'Master of Bargains': 'Soul Master' }); // (on small cards; else it would read 'of Bargains')

  // ---------- the bargain ----------
  const pick = (api, u, R) => { let best = null, bw = 0; for (const v of api.enemies(u)) { if (!here(v) || v.soulOf || v.invis > 0 || (v._brg && v._brg.u !== u && v._brg.ph === 2) || Math.hypot(v.x - u.x, v.y - u.y) - v.rad > R) continue; const w = api.faceWorth(v); if (w > bw) { bw = w; best = v; } } return best; };
  // where the chain leaves his fist, and where it bites
  const hand = (u) => { const e = u._e8, sx = u._e8s || u.face; return e && e.chain && u._vx != null ? [u._vx + sx * e.chain[0], u._vy + e.chain[1]] : [u.x + u.face * 14, u.y - (u.z || 0) - u.spr.h * 0.62]; };
  const bite = (v) => [v.x, v.y - (v.alt || 0) - (v.z || 0) - Math.min(v.spr.h * 0.5, 46)];
  AB.bargain = (api, u, t, tier) => {
    const B = api.B, T = Math.max(0, Math.min(2, tier - 1)), R = N.reach[T] + u.rad, v0 = pick(api, u, R); if (!v0) { u.mana = u.manaMax * 0.85; return; } // (nobody near enough to deal with: he walks on)
    const P = (u._brg = { u, v: v0, T, ph: 0, t0: B.time, tH: 0, tE: 0, next: 0, got: 0, fr: null, ch: null }), D = N.hold[T];
    u.pend = null; api.faceTo(u, v0.x); u._look = P.at = { x: v0.x, y: v0.y }; api.aoe(u, 'bargain', N.wind + D + 1, N.end); ahead(u);
    api.channel(u, N.wind + D + 1.5, (a, u, dt, el) => step(a, u, P, dt, el)); P.ch = u.channel; P.ch.foot = true; P.ch.aoe = 'bargain';
    (B.tickers || (B.tickers = [])).push(() => { if (P.ph === 3) return false; if (N.firm[P.T] && u.stun > 0 && !(u.status && u.status.frozen > 0)) u.stun = 0; if (u.alive && u.channel === P.ch && !(u.stun > 0.04) && !(u.status && u.status.frozen > 0) && u._brg === P) return true; over(api, P, u.alive && P.ph === 2 ? 'SNAPS' : null); return false; }); }; // (stunned, slain or turned into something else in the middle of it)
  function step(api, u, P, dt, el) { const B = api.B, v = P.v, T = P.T;
    if (P.ph === 3) return;
    if (P.ph < 2 && !here(v)) { const w = P.ph ? null : pick(api, u, N.reach[T] + u.rad); if (!w) { u.mana = Math.max(u.mana, u.manaMax * 0.5); over(api, P); return; } P.v = w; return; }
    P.at.x = v.x; P.at.y = v.y; api.faceTo(u, v.x);
    if (P.ph === 0) { if (el < N.wind * N.cast) return; P.ph = 1; P.tF = B.time; api.S.play('swish', { pitch: -3 }); chain(api, P); return; }
    if (P.ph === 1) { if (B.time - P.tF < N.fly) return; P.ph = 2; P.tH = B.time; P.next = 0.05; v._brg = P; P.owed = 1e9; if (v.stalk) v.stalk = 0; api.S.play('clank', { pitch: -4, vol: 0.8 }); api.FX.sparkle(v.x, bite(v)[1], '#d8f4ff', 6); api.text(v.x, top(v) - 12, 'BOUND', '#bfe6ff', 1); return; }
    // it holds
    const d = Math.hypot(v.x - u.x, v.y - u.y); if (!v.alive || B.time - P.tH >= N.hold[T]) { over(api, P); return; } if (v.gone || v.swallowed || d - v.rad - u.rad > N.reach[T] + N.slack) { over(api, P, 'SNAPS'); return; }
    const end = api.finalOne(v.def.id) || (v.card && v.card.boss && v.def.hidden), lead = leader(v), big = large(v);
    if (!end) { if (!lead && !big && !v.stunImm) { v.stun = Math.max(v.stun || 0, 0.12); const q = N.drag * dt / Math.max(1, d); if (d > u.rad + v.rad + 22 && !(v.alt > 6)) { v.x += (u.x - v.x) * q; v.y += (u.y - v.y) * q; } } else { const s = lead ? N.soft : N.slow; api.buff(v, 'spd', s[0], 0.3, 'bargain'); if (s[1][T] < 1) api.buff(v, 'aspd', s[1][T], 0.3, 'bargain'); } }
    if (!(api.finalOne(v.def.id)) && v.manaMax) { const m = Math.min(v.mana || 0, v.manaMax * N.drain.mana * dt * (lead ? 0.5 : 1)); v.mana -= m; P.got += m / v.manaMax * N.drain.back[T]; }
    P.next -= dt; if (P.next > 0) return; P.next += N.drain.every;
    const dm = u.atk * (u.ap || 1) * N.drain.dm[T] * (api.finalOne(v.def.id) ? N.drain.boss : 1), h0 = Math.max(0, v.hp); v.soulT = Math.max(v.soulT || 0, B.time + 0.22); api.damage(u, v, dm, { knock: 0, drain: 1 }); const won = Math.max(0, h0 - Math.max(0, v.hp)); if (won > 0) api.heal(u, won * N.drain.heal[T]); if (!v.alive) over(api, P); }
  // the chain lets go: it is done, it has snapped, or he was struck down with it in his hands
  function over(api, P, why) { if (P.ph === 3) return; const B = api.B, u = P.u, v = P.v, held = P.ph === 2; P.ph = 3; P.tE = B.time; P.why = why || null; if (held) P.owed = B.time + N.grace; if (u._look === P.at) u._look = null; if (u._brg === P) P.off = true;
    if (why && held) { api.S.play('snap'); api.text(v.x, top(v) - 12, why, '#c8ccd8', 0.9); api.FX.sparkle((u.x + v.x) / 2, (u.y + v.y) / 2 - 20, '#c4c8d4', 5); }
    if (u.alive && u.channel === P.ch) { P.ch.t = N.end; P.ch.aoe = null; P.ch.fn = () => {}; if (u._ao && u.aoe === 'bargain') { u._ao.t = u._ao.hit; u.swing = N.end; } if (P.got > 0 && u.manaMax) u.mana = Math.min(u.manaMax * 0.9, u.mana + u.manaMax * Math.min(0.5, P.got)); }
    else if (u.alive && u.aoe === 'bargain' && !(u.status && u.status.frozen > 0)) { u.aoe = null; u.swing = 0; }
    if (P.fr) P.fr.t = Math.min(P.fr.t, 0.24); u._ropeHide = Math.min(u._ropeHide || 0, B.time + 0.2); }
  PS.soulmonger = {
    onStart(api, u) { u.grabCD = 1e9; }, // (his hands are full)
    onDeath(api, u) { if (!u.soulOf) X.burst(api.B, u); }, // (every lamp of his is open: those he had bought go up, and his papers come down)
  };

  // ---------- his souls ----------
  const X = (G.Souls = { N });
  // js/battle.js kill: somebody has died for good. Is his soul owed?
  X.take = (api, v) => { const P = v._brg, B = api.B; v._brg = null; if (!P || !(P.ph === 2 || (P.ph === 3 && B.time <= P.owed)) || v.soulOf || !P.u.alive || P.u.team === v.team || P.u.def.id !== 'soulmonger' || P.u.soulOf || !(v.def.atk > 0) || !(v.def.speed > 0) || v.def.rooted || v.def.passive === 'tentacle' || api.finalOne(v.def.id)) return; const u = P.u;
    const C = { id: v.def.id, tier: Math.max(1, Math.min(3, v.asT || v.tier || 1)), hp: v.maxhp, atk: v.atk, armor: v.armor, aspd: v.aspd, T: P.T, t0: B.time, lead: !!(v.card && (v.card.boss || v.card.alphaHp > 1)) }; flight(B, v, u); api.S.play('toll', { pitch: 7, vol: 0.45 }); (B.soulQ || (B.soulQ = [])).push({ at: B.time + N.rise, u, C }); };
  // js/battle.js update, once a soul was owed in this fight: those on their way arrive, and when he falls they go free (stay: that very moment, or a little later). (No ticker: one that is added while the tickers run is lost)
  X.step = (api) => { const B = api.B, L = B.soulQ; B.soulQ = []; for (const q of L) { if (!q.u.alive || B.over) continue; if (B.time < q.at) B.soulQ.push(q); else bind(api, q.u, q.C); } for (const z of B.units) { const u = z.alive && z.soulOf; if (!u || u.alive) continue; if (u.fellS == null) u.fellS = B.time; if (B.time - u.fellS >= N.stay[Math.max(0, Math.min(2, (u.tier || 1) - 1))]) api.release(z); } };
  function bind(api, u, C) { const B = api.B, L = mine(B, u); if (N.pay[C.T] && u.alive && !u.gone) api.heal(u, u.maxhp * N.pay[C.T]); while (L.length >= N.most[C.T]) { const z = L.reduce((a, b) => (a.maxhp * a.atk <= b.maxhp * b.atk ? a : b)); if (z.maxhp * z.atk > C.hp * C.atk * N.share[C.T] ** 2 * 1.02) return; L.splice(L.indexOf(z), 1); api.release(z); } // (no more than he can keep: the weakest one is let go, and that may be the new one)
    const n = L.length, a = [0, 0.9, -0.9, 1.8][n] || 0, d = G.UNITS[C.id], r = u.rad + (d.big ? 20 : 14), z = api.FX.quiet(() => api.summon(u, C.id, C.tier, u.x + u.face * Math.cos(a) * r, u.y + Math.sin(a) * r * 0.8 + 2)); if (!z) return;
    if (C.lead) { C.hp = Math.min(C.hp, z.maxhp); C.atk = Math.min(C.atk, z.atk); } /* (a boss or a den's leader comes as what its kind is, without what made it the leader) */ const k = N.share[C.T] * (1 + ((B.tv[u.team] && B.tv[u.team].summoner) || 0)); z.soulOf = u; z.bornS = B.time; z.maxhp = z.hp = Math.max(1, C.hp * k); z.atk = C.atk * k; z.armor = C.armor; z.aspd = C.aspd || z.aspd; z.undeadRise = 0; z.raiser = false; z.gobBang = false; z.overgrow = 0; z.revives = null; z.shiftBack = 0; z.transformed = true;
    if (G.Moves && u.alive) G.Moves.act(u, 'd_bow', 1.1, { free: true }); api.S.play('heal', { pitch: -7, vol: 0.5 }); api.text(z.x, top(z) - 12, 'SOUL', '#bfe6ff', 1); }

  // ==================================================================================================================
  // For the eye only: none of this takes a throw of the battle's dice or changes anything
  // ==================================================================================================================
  const COL = { w: '#ffffff', h: '#d8f4ff', m: '#8fd0fa', l: '#4a86c4', d: '#1e3a64' }, hsh = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, ez = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // a picture as its own ghost: pale blue light, its dark parts thinner than its bright ones, thinning out toward its feet. Once for each picture, and gone with it
  G.ghostOf = (() => { let m = null, L = null; const R = [[20, 34, 70], [44, 82, 138], [84, 144, 204], [146, 206, 246], [212, 240, 255], [255, 255, 255]];
    return (c) => { if (!c || !c.getContext) return c; if (!m) { m = new G.OnMap(true); L = new Uint32Array(256); for (let i = 0; i < 256; i++) { const q = Math.pow(i / 255, 0.72) * 5, a = Math.min(4, q | 0), t = q - a, z = (k) => Math.round(R[a][k] + (R[a + 1][k] - R[a][k]) * t); L[i] = z(0) | (z(1) << 8) | (z(2) << 16); } }
      let w = m.get(c); if (w) return w; const W = c.width, H = c.height, im = c.getContext('2d').getImageData(0, 0, W, H), D = new Uint32Array(im.data.buffer); let y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (D[y * W + x] >>> 24) { if (y < y0) y0 = y; y1 = y; break; }
      const hh = Math.max(1, y1 - y0); for (let y = y0, i = y0 * W; y <= y1; y++) { const q = (y1 - y) / hh, f = q > 0.3 ? 1 : 0.25 + 0.75 * q / 0.3; for (let x = 0; x < W; x++, i++) { const v = D[i], a = v >>> 24; if (!a) continue; const g = ((v & 255) * 77 + ((v >>> 8) & 255) * 150 + ((v >>> 16) & 255) * 29) >> 8; D[i] = ((Math.round(a * f * (0.7 + 0.3 * Math.min(1, g / 110))) << 24) | L[g]) >>> 0; } }
      const [n, g] = G.Art.canvas(W, H); g.putImageData(im, 0, 0); m.set(c, n); return n; }; })();
  // (for js/fx.js: how much of it is seen; it comes out of nothing, and breathes)
  X.alpha = (z, time, B) => { const e = B.time - (z.bornS || 0); return (0.88 + 0.07 * Math.sin(time * 2.1 + (z.anim || 0))) * (e < 0.4 ? ez(e / 0.4) : 1); };
  const still = (B, u) => { try { const f0 = G.unitFrame(u, B.time), hd = G.Motion ? G.Motion.headOf(u, B)[2] : null, E = hd != null && G.Eight ? G.Eight.of(u, f0, hd, B.time, B) : null; let f = E ? E.f : f0; const sx = (E ? E.sx : u.face) < 0 ? -1 : 1; if (sx < 0 && f.mir) f = f.mir; if (!f || !f.c || !f.c.getContext || f.c.width < 2) return null; return { c: G.ghostOf(f.c), ax: Math.round(f.ax), ay: Math.round(f.ay), sx, h: f.h || f.ay, x: Math.round(u.x), y: Math.round(u.y - (u.alt || 0) - (u.z || 0)) }; } catch (e) { return null; } };
  const seen = (B) => typeof document !== 'undefined' && !B.dry, air = (B, draw) => (B.airFx || (B.airFx = [])).push({ draw }), wisp = (c, x, y, s, k) => { c.fillStyle = k ? COL.m : COL.l; c.fillRect(x - 1, y - 1, s + 2, s + 2); c.fillStyle = COL.h; c.fillRect(x, y, s, s); c.fillStyle = COL.w; c.fillRect(x, y, Math.max(1, s - 1), Math.max(1, s - 1)); };
  // a soul goes free: up, and out
  X.fade = (api, z) => { const B = api.B, S = seen(B) && still(B, z); if (!S) return; const t0 = B.time, n = Math.min(14, 5 + (S.h >> 3)), w = S.c.width; api.FX.quiet(() => {}); air(B, (c) => { const q = (B.time - t0) / 1; if (q >= 1 || q < 0) return false; const a0 = c.globalAlpha, up = Math.round(ez(q) * (18 + S.h * 0.35)); c.save(); c.translate(S.x, S.y - up); if (S.sx < 0) c.scale(-1, 1); c.globalAlpha = a0 * 0.85 * (1 - ez(q)); c.drawImage(S.c, -S.ax, -S.ay); c.restore();
      for (let i = 0; i < n; i++) { const t = q * 1.4 - hsh(i) * 0.4; if (t <= 0 || t >= 1) continue; c.globalAlpha = a0 * (1 - t); c.fillStyle = i % 3 ? COL.h : COL.m; const s = i % 4 ? 1 : 2; c.fillRect(Math.round(S.x + (hsh(i + 30) - 0.5) * w * 0.7 + Math.sin(t * 7 + i) * 2), Math.round(S.y - S.h * hsh(i + 60) - t * (20 + 20 * hsh(i + 90))), s, s); } c.globalAlpha = a0; return true; }); };
  // his own end: the lights out of his lamps rise, one after the other, and the coat comes down as single sheets
  X.burst = (B, u) => { if (!seen(B)) return; const t0 = B.time, h = u.spr.h, x0 = Math.round(u.x) - u.face * h * 0.12, y0 = Math.round(u.y - (u.alt || 0) - (u.z || 0)), n = [4, 6, 10][Math.max(0, Math.min(2, (u.tier || 1) - 1))], m = 7 + u.tier * 2, PAP = ['#ece0be', '#cdb688', '#b89c70']; air(B, (c) => { const e = B.time - t0; if (e > 2.4 || e < 0) return false; const a0 = c.globalAlpha;
      for (let i = 0; i < n; i++) { const t = (e - hsh(i) * 0.5) / 1.7; if (t <= 0 || t >= 1) continue; const at = (q) => [x0 + (hsh(i + 20) - 0.5) * h * 0.7 + Math.sin(q * 6 + i * 2) * (3 + 7 * q), y0 - h * (0.7 + 0.35 * hsh(i + 40)) - q * q * 90 - q * 14]; for (let j = 4; j >= 1; j--) { const p = at(Math.max(0, t - j * 0.03)); c.globalAlpha = a0 * (1 - t) * (0.8 - j * 0.16); c.fillStyle = j < 3 ? COL.h : COL.m; const s = j < 3 ? 2 : 1; c.fillRect(Math.round(p[0]), Math.round(p[1]), s, s); } const p = at(t); c.globalAlpha = a0 * Math.min(1, (1 - t) * 2.5); wisp(c, Math.round(p[0]) - 1, Math.round(p[1]) - 1, i % 3 ? 2 : 3, 1); }
      for (let i = 0; i < m; i++) { const t = (e - 0.1 - hsh(i + 70) * 0.5) / 1.5; if (t <= 0) continue; const q = Math.min(1, t), sw = Math.sin(q * 9 + i * 2), X = x0 + (hsh(i + 80) - 0.5) * h * 0.8 + sw * 5 * (1 - q * 0.5) + (hsh(i + 90) - 0.5) * 26 * q, Y = y0 - h * (0.3 + 0.5 * hsh(i + 60)) * (1 - q) + (hsh(i + 50) - 0.4) * 9 * q; c.globalAlpha = a0 * (e > 1.9 ? Math.max(0, (2.4 - e) / 0.5) : 1); const w = Math.abs(sw) > 0.6 ? 2 : 4; c.fillStyle = '#2a2018'; c.fillRect(Math.round(X) - 1, Math.round(Y) - 1, w + 2, 5); c.fillStyle = PAP[i % 3]; c.fillRect(Math.round(X), Math.round(Y), w, 3); if (w > 2) { c.fillStyle = '#8a7048'; c.fillRect(Math.round(X) + 1, Math.round(Y) + 1, 2, 1); } }
      c.globalAlpha = a0; return true; }); };
  // the soul of the slain one: it stands up out of the body, draws together into a light, and the light runs along to him
  function flight(B, v, u) { const S = seen(B) && still(B, v); if (!S) return; const t0 = B.time, T = N.rise, mid = Math.min(S.h * 0.5, 40); air(B, (c) => { const q = (B.time - t0) / T; if (q >= 1 || q < 0) return false; const a0 = c.globalAlpha, x1 = u._vx != null ? u._vx : u.x, y1 = u.y - u.spr.h * 0.55;
      if (q < 0.55) { const e = q / 0.55, k = e < 0.6 ? 1 : 1 - 0.8 * ez((e - 0.6) / 0.4); c.save(); c.translate(S.x, Math.round(S.y - ez(e) * 14 - mid * (1 - k))); c.scale(S.sx * k, k); c.globalAlpha = a0 * 0.85 * Math.min(1, e * 5) * (e > 0.85 ? 1 - (e - 0.85) / 0.15 : 1); c.drawImage(S.c, -S.ax, -S.ay); c.restore(); }
      if (q > 0.42) { const at = (t) => { const e = ez(t); return [S.x + (x1 - S.x) * e, S.y - mid - 10 + (y1 - S.y + mid + 10) * e - Math.sin(PI * e) * 16]; }, t = (q - 0.42) / 0.58; for (let i = 6; i >= 1; i--) { const p = at(Math.max(0, t - i * 0.035)); c.globalAlpha = a0 * (0.75 - i * 0.1); c.fillStyle = i < 3 ? COL.h : COL.m; const s = i < 3 ? 2 : 1; c.fillRect(Math.round(p[0]), Math.round(p[1] + Math.sin(i * 1.3 + q * 20)), s, s); } const p = at(t); c.globalAlpha = a0; wisp(c, Math.round(p[0]) - 1, Math.round(p[1]) - 1, 3, 1); }
      c.globalAlpha = a0; return true; }); }
  // the chain itself, and the lights that run down it
  function chain(api, P) { const B = api.B, u = P.u, T = P.T, K = (G.Soulmonger && G.Soulmonger.CHAIN[T + 1]) || {}; u._ropeHide = B.time + 60;
    const len = N.reach[T], segs = 18, spec = { kind: 'chain', len, segs, width: 2, tip: 'hook', tipScale: K.tipScale || 1, colors: K.colors, hookC: K.hookC, g: 90, damp: 0.9 };
    P.fr = api.rope({ s: spec, u, life: 60, fade: 0.1, ground: () => Math.max(u.y, P.v.y) + 1, pull: 1, a: (fr) => { const h = hand(u); P.h = h; if (fr.r) { const e = fr.r, D = Math.hypot(e.x[e.n] - h[0], e.y[e.n] - h[1]); e.seg = Math.max(0.5, D * (P.ph === 2 ? 1.012 : 1.05) / e.n); } return h; },
      b: () => { const h = P.h || hand(u); if (P.ph < 2 || (P.ph === 3 && !P.tH)) { const q = clamp((B.time - (P.tF || B.time)) / N.fly, 0, 1), p = bite(P.v); return P.ph === 3 ? h : (P.last = [h[0] + (p[0] - h[0]) * q, h[1] + (p[1] - h[1]) * q - Math.sin(q * PI) * 10]); } if (P.ph === 2) return (P.last = bite(P.v)); const q = clamp((B.time - P.tE) / 0.22, 0, 1), e = q * q, l = P.last || h; return [l[0] + (h[0] - l[0]) * e, l[1] + (h[1] - l[1]) * e + Math.sin(q * PI) * 14]; } });
    if (!seen(B)) return; const fr = P.fr; let off = 0; air(B, (c) => { if (P.ph === 3) off = off || B.time; if (off && B.time - off > 0.3) return false; if (P.ph < 2 || !P.tH) return P.ph < 3; const r = fr.r, n = r.n, a0 = c.globalAlpha, k = off ? 1 - (B.time - off) / 0.3 : Math.min(1, (B.time - P.tH) / 0.2), v = P.v, el = B.time - P.tH;
      // two turns of it round the one it holds
      if (!off && v.alive && v.spr) { const w = clamp((v.wrad || v.rad) * 0.95, 5, 20), X0 = Math.round(v._vx != null ? v._vx : v.x), Y0 = Math.round(bite(v)[1]); for (const [dy, s] of [[-3, 1], [3, -1]]) for (let i = -Math.round(w); i <= w; i++) { const y = Y0 + dy + Math.round(Math.sqrt(Math.max(0, 1 - (i / w) ** 2)) * w * 0.32 + s * i * 0.12); c.fillStyle = '#18141e'; c.fillRect(X0 + i, y - 1, 1, 4); c.fillStyle = ((i + 60) >> 1) & 1 ? '#dfe4f0' : '#7c8194'; c.fillRect(X0 + i, y, 1, 2); } }
      const at = (q) => { const g = q * n, i = Math.min(n - 1, g | 0), t = g - i; return [r.x[i] + (r.x[i + 1] - r.x[i]) * t, r.y[i] + (r.y[i + 1] - r.y[i]) * t]; }; // (0 his hand, 1 its hook)
      const M = G.LOW ? 4 : 7; for (let i = 0; i < M; i++) { const q = 1 - ((el * 0.95 + i / M) % 1), al = Math.min(1, (1 - q) * 6, q * 9) * k; if (q > 1 - 0 || el * 0.95 < 1 - q) continue; for (let j = 3; j >= 0; j--) { const p = at(Math.min(1, q + j * 0.022)); c.globalAlpha = a0 * al * (j ? 0.6 - j * 0.14 : 1); if (j) { c.fillStyle = COL.m; c.fillRect(Math.round(p[0]), Math.round(p[1]), 2, 2); } else { c.fillStyle = i % 3 === 2 ? COL.m : COL.l; c.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 4, 4); c.fillStyle = i % 3 === 2 ? COL.h : '#ff9a8a'; c.fillRect(Math.round(p[0]), Math.round(p[1]), 2, 2); c.fillStyle = '#ffffff'; c.fillRect(Math.round(p[0]), Math.round(p[1]), 1, 1); } } }
      c.globalAlpha = a0; return true; }); }
  // the pictures of it, called for as he begins (js/eight/soulmonger.js names them)
  const ahead = (u) => { const M = G.Soulmonger; if (M && M.poses && G.Eight && G.Eight.ahead && u._mo && u._e8n != null) G.Eight.ahead(u, M.poses()); };

  const hook = () => {  const H = G.BIOME_THEME; if (H) for (const b of G.UNITS.soulmonger.biomes) if (H[b] && H[b].home && H[b].home.add) H[b].home.add('soulmonger'); };
  if (typeof window !== 'undefined') window.addEventListener('load', hook);
  G.Soulmonger = Object.assign(G.Soulmonger || {}, { N });
})();
