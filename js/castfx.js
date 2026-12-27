// ===== WARCAMP — where magic leaves a caster: the head of its staff or, if it has none, its hand, just as it is drawn at that moment =====
// The painters mark the point on every picture (f.cast; else a tip, a hand, a grip, a mouth); js/fx.js notes where it lies on the field each time the
// unit is drawn (u._cp). All of it is for the eye: a fight reckoned without being drawn never has a u._cp, and runs exactly as it always did.
//   G.Cast.is(def)                    is this a caster?
//   G.Cast.of(f)                      the point of a picture, px from its feet
//   G.Cast.pt(u, B)                   -> { x, y, z, drawn }: on the field, z up from the ground
//   G.Cast.beam(B, u, x, y, col, w)   a beam from there to a point of the screen; it stays on the staff while the staff moves
//   G.Cast.to(B, u, x, y, col, o)     a streak of light that leaps from there to where the spell lands · G.Cast.flash(B, u, col, r)  a flare on it
(() => {
  const C = (G.Cast = {}), MAGIC = new Set(['arcane', 'bolt', 'poison', 'frost', 'acid', 'radiant', 'firebolt', 'fireball', 'lightning']), CLS = new Set(['mage', 'support', 'summoner', 'shapeshifter']);
  // those whose shots have a place of their own: an eye, a throat, a flower, an orb it carries
  const OWN = new Set(['beholder', 'wyrmfiend', 'mandrake', 'spider_queen', 'sunpetal', 'sporecaps', 'goblin_blimp', 'primordial', 'dawnwyrm', 'gorebloom']);
  const GUNS = new Set(['goblin_cannon']); C.gun = (d) => GUNS.has(d.id); // (no magic, but its shot too leaves where the picture says: the mouth of the gun. It is not seen till the powder flashes: js/fx.js drawShot)
  C.is = (d) => { if (d._cst == null) d._cst = GUNS.has(d.id) || !OWN.has(d.id) && !d.finalBoss && ((d.ranged && MAGIC.has(d.proj || '')) || (CLS.has(d.cls) && !!d.ability && !(d.ranged && !MAGIC.has(d.proj || '')))); return d._cst; };
  C.of = (f) => { if (f._cst !== undefined) return f._cst; let p = f.cast || (f.hand ? G.handPt(f) : null) || (f.grip && f.grip.R) || (f.joints && f.joints.haF) || (f.mouth ? [f.mouth[0] - f.ax, f.mouth[1] - f.ay] : null); if (p && !(isFinite(p[0]) && isFinite(p[1]))) p = null; return (f._cst = p || null); };
  C.pt = (u, B) => { const p = u._cp; if (p && B.time >= p.t && B.time - p.t < 0.3) return { x: u.x + p.x, y: u.y, z: Math.max(1, (u.alt || 0) + (u.z || 0) + p.z), drawn: true };
    return { x: u.x + u.face * 6, y: u.y, z: (u.alt || 0) + (u.z || 0) + (u.spr ? u.spr.h * 0.62 : 12), drawn: false }; };
  C.beam = (B, u, x, y, col, w = 2) => { const p = C.pt(u, B); B.FX.beam(p.x, p.y - p.z, x, y, col, w); if (p.drawn) B.beams[B.beams.length - 1].u = u; };
  const air = (B, draw) => (B.airFx || (B.airFx = [])).push({ draw });
  C.flash = (B, u, col, r = 7) => { if (!u._cp) return; const t0 = B.time; air(B, (c, bt) => { const e = (bt - t0) / 0.26; if (e < 0) return true; if (e > 1 || !u.alive) return false; const p = C.pt(u, B), x = p.x, y = p.y - p.z, k = 1 - e, q = r * (0.5 + 0.7 * e); c.save();
      c.globalAlpha = 0.4 * k; c.fillStyle = col; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); c.globalAlpha = k; c.beginPath(); c.arc(x, y, q * 0.45, 0, 7); c.fill(); c.fillStyle = '#ffffff'; const X = Math.round(x), Y = Math.round(y), L = Math.round(q * 0.9); c.fillRect(X - L, Y, L * 2 + 1, 1); c.fillRect(X, Y - L, 1, L * 2 + 1); c.fillRect(X - 1, Y - 1, 3, 3);
      c.restore(); return true; }); };
  // it runs out along a bow in a tenth of a second, and its tail follows it in
  C.to = (B, u, x, y, col, o = {}) => { if (!u._cp) return; if (o.flash !== 0) C.flash(B, u, col, o.r || 6); const t0 = B.time + (o.wait || 0), T1 = o.fast || 0.12, T2 = T1 + 0.2, a0 = C.pt(u, B), lift = o.lift != null ? o.lift : Math.min(26, Math.hypot(x - a0.x, y - (a0.y - a0.z)) * 0.22), seed = Math.random() * 9;
    air(B, (c, bt) => { const e = bt - t0; if (e < 0) return true; if (e > T2 + 0.05) return false; const a = C.pt(u, B), ax = a.x, ay = a.y - a.z, mx = (ax + x) / 2, my = (ay + y) / 2 - lift * 1.6, hd = Math.min(1, e / T1), tl = Math.max(0, Math.min(1, (e - T2 * 0.35) / (T2 * 0.65))); if (tl >= 1) return false;
      const at = (q) => { const r = 1 - q; return [r * r * ax + 2 * r * q * mx + q * q * x, r * r * ay + 2 * r * q * my + q * q * y]; }, n = 14; c.save(); c.lineCap = 'round';
      for (const [w, cc, al] of [[o.w || 3.4, col, 0.3], [1.4, col, 0.85], [0.8, '#ffffff', 0.9]]) { c.strokeStyle = cc; c.lineWidth = w; c.globalAlpha = al * (1 - tl * 0.6); c.beginPath(); for (let i = 0; i <= n; i++) { const [X, Y] = at(tl + (hd - tl) * i / n); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); }
      for (let i = 0; i < 7; i++) { const q = tl + (hd - tl) * ((i * 0.618 + seed) % 1), [X, Y] = at(q), s = Math.sin(i * 5.1 + bt * 9) * 3; c.globalAlpha = 0.9 * (1 - tl); c.fillStyle = i % 2 ? '#ffffff' : col; c.fillRect(Math.round(X + s), Math.round(Y + Math.cos(i * 3.7 + bt * 11) * 3), 1, 1); }
      c.restore(); return true; }); };
})();
