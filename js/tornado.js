// ===== WARCAMP — tornados (Tempest Mages, the Arch Mage's Tornado, the Air Elemental's Cyclone Form) =====
// G.Tornado.spawn(api, src, x, y, o) puts a wandering funnel on the field for a few seconds. It drifts toward the nearest
// enemies (or rides a unit: o.follow). Every enemy inside it takes rapid damage; small ground units are caught, spun up
// the funnel, helpless, and flung out (api.toss: they land hard — fall damage — and crash into their own friends).
// It lives in the battle's tickers (logic), groundFx (the dust skirt) and sortFx (the funnel, y-sorted with the units).
// o: { r: radius, H: height, life: seconds, dps: damage per second, liftMax: biggest unit radius it can lift,
//      speed, follow: unit, big: draw it heavier, col: tint }
(() => {
  const TOR = (G.Tornado = {});

  TOR.spawn = (api, src, x, y, o = {}) => {
    const B = api.B, T = api.T;
    const tw = {
      x, y, vx: 0, vy: 0, team: src ? (src.charm ? src.charm.team : src.team) : 0, src,
      r: o.r || 14, H: o.H || 40, life: o.life || 3.5, age: 0, dps: o.dps || 6, liftMax: o.liftMax != null ? o.liftMax : 9,
      spd: o.speed || 34, follow: o.follow || null, tick: 0, caught: [], seed: Math.random() * 100, big: !!o.big, col: o.col || null, dead: false,
    };
    tw.X0 = Math.max(6, (T.campX || 0) + 4); tw.X1 = T.wallX ? T.wallX - 6 : T.W - 6; tw.Y0 = T.Y0 != null ? T.Y0 : 26; tw.Y1 = T.Y1 != null ? T.Y1 : T.H - 6;
    (B.tickers || (B.tickers = [])).push((dt) => step(api, tw, dt));
    (B.groundFx || (B.groundFx = [])).push({ draw: (c, bt, t) => (tw.dead ? false : drawBase(c, tw, t)) });
    (B.sortFx || (B.sortFx = [])).push({ get y() { return tw.y + 0.6; }, draw: (c, bt, t) => drawFunnel(c, tw, t), done: () => tw.dead });
    api.S.play('whoosh');
    return tw;
  };

  const alive = (v) => v && v.alive && !v.gone;
  function foesOf(api, tw) { return api.B.units.filter((v) => alive(v) && v.team !== tw.team && !v.swallowed); }

  function release(api, tw, c, fling) {
    const v = c.v; tw.caught.splice(tw.caught.indexOf(c), 1); if (!alive(v)) return;
    const a = c.a, src = alive(tw.src) ? tw.src : null;
    v._tornCD = api.B.time + 2.2;
    if (fling) api.toss(src, v, Math.cos(a) * (110 + Math.random() * 40) + tw.vx, Math.sin(a) * (60 + Math.random() * 30), 125 + Math.random() * 45);
    else { v.vz = 20; v.vx = Math.cos(a) * 30; v.vy = 0; }
  }

  function step(api, tw, dt) {
    const B = api.B;
    if (tw.dead) return false;
    tw.age += dt;
    if (B.over) tw.life = Math.min(tw.life, tw.age + 0.25);
    if (tw.follow && !alive(tw.follow)) tw.life = Math.min(tw.life, tw.age);
    if (tw.age >= tw.life) { for (const c of tw.caught.slice()) release(api, tw, c, true); tw.dead = true; return false; }
    // drift: toward the nearest enemy on the ground (a slow, wobbling wander), or ride a unit
    if (tw.follow) { tw.vx = (tw.follow.x - tw.x) / Math.max(dt, 1e-3); tw.vy = 0; tw.x = tw.follow.x; tw.y = tw.follow.y; }
    else {
      const foes = foesOf(api, tw).filter((v) => !api.flying(v));
      let tx = tw.x, ty = tw.y;
      if (foes.length) { const nv = foes.reduce((b, v) => (Math.hypot(v.x - tw.x, v.y - tw.y) < Math.hypot(b.x - tw.x, b.y - tw.y) ? v : b)); tx = nv.x; ty = nv.y; }
      const dx = tx - tw.x, dy = ty - tw.y, d = Math.hypot(dx, dy) || 1, w = tw.age * 2.3 + tw.seed;
      const gx = (dx / d) * tw.spd + Math.sin(w) * 16, gy = (dy / d) * tw.spd * 0.8 + Math.cos(w * 1.3) * 10;
      const k = Math.min(1, dt * 2.2); tw.vx += (gx - tw.vx) * k; tw.vy += (gy - tw.vy) * k;
      tw.x = Math.max(tw.X0, Math.min(tw.X1, tw.x + tw.vx * dt)); tw.y = Math.max(tw.Y0, Math.min(tw.Y1, tw.y + tw.vy * dt));
    }
    // rapid damage to everyone inside; small ground units get caught up
    tw.tick -= dt; const hit = tw.tick <= 0; if (hit) tw.tick = 0.25;
    const src = alive(tw.src) ? tw.src : null;
    for (const v of foesOf(api, tw)) {
      const d = Math.hypot(v.x - tw.x, (v.y - tw.y) * 1.25);
      if (d > tw.r + (v.rad || 4)) continue;
      if (hit) api.damage(src, v, tw.dps * 0.25, {});
      if (!v.alive) continue;
      const small = (v.rad || 6) <= tw.liftMax && !v.stunImm && !v.big && !v.heavy && !v.held && !v.snatch && !v.fall && !v.pin && !api.flying(v) && (v.z || 0) < 3 && !(v._tornCD > B.time) && !(v.def && v.def.holeFight);
      if (small && !tw.caught.some((c) => c.v === v) && tw.caught.length < (tw.big ? 6 : 4)) {
        tw.caught.push({ v, t: 0, a: Math.atan2(v.y - tw.y, v.x - tw.x), T: 0.8 + Math.random() * 0.45 });
        v.tgt = null; if (v.channel) v.channel = null;
      }
    }
    // the caught: whirled round the funnel, climbing, helpless; then thrown out
    for (const c of tw.caught.slice()) {
      const v = c.v; if (!alive(v)) { tw.caught.splice(tw.caught.indexOf(c), 1); continue; }
      c.t += dt; c.a += dt * (7 + c.t * 5);
      const rr = tw.r * 0.5 + 2 + c.t * 3;
      v.x = Math.max(tw.X0, Math.min(tw.X1, tw.x + Math.cos(c.a) * rr)); v.y = Math.max(tw.Y0, Math.min(tw.Y1, tw.y + Math.sin(c.a) * rr * 0.45));
      v.z = Math.min(tw.H * 0.8, 4 + c.t * (tw.H * 0.9)); v.vz = 0; v.vx = 0; v.vy = 0;
      v.stun = Math.max(v.stun || 0, 0.15); v.face = Math.cos(c.a) > 0 ? -1 : 1;
      if (c.t >= c.T) release(api, tw, c, true);
    }
    // churns the ground: grass torn up, dust kicked out
    if (Math.random() < dt * (tw.big ? 14 : 8)) api.FX.dust(tw.x + (Math.random() - 0.5) * tw.r * 1.6, tw.y + (Math.random() - 0.5) * 3, 1);
    if (api.T.trample && Math.random() < dt * 3) api.T.trample(tw.x, tw.y, tw.r * 0.55, 0.12);
    return true;
  }

  // ---------- drawing ----------
  const fadeOf = (tw) => Math.max(0, Math.min(1, tw.age / 0.3, (tw.life - tw.age) / 0.35));
  function drawBase(c, tw, t) { // the dust skirt round its foot
    const a = fadeOf(tw); if (a <= 0) return;
    c.save(); c.globalAlpha = 0.35 * a; c.fillStyle = '#b8a888';
    c.beginPath(); c.ellipse(tw.x, tw.y, tw.r * 1.1, tw.r * 0.42, 0, 0, 7); c.fill();
    c.globalAlpha = 0.25 * a; c.fillStyle = '#e8e0cc'; c.beginPath(); c.ellipse(tw.x, tw.y - 1, tw.r * 0.7, tw.r * 0.26, 0, 0, 7); c.fill();
    c.restore();
  }
  function drawFunnel(c, tw, t) {
    const a = fadeOf(tw); if (a <= 0) return;
    const L = tw.big ? 16 : 11, H = tw.H * (0.55 + 0.45 * Math.min(1, tw.age / 0.35)), sp = t * (tw.big ? 9 : 11) + tw.seed;
    const light = tw.col || '#f4f8fc', mid = '#a8b6c4', dark = '#5e6a7a', dusty = '#a89878';
    const w0 = tw.r * 0.24, w1 = tw.r * 1.3;
    const cx = (k) => tw.x + Math.sin(t * 2.6 + tw.seed + k * 0.5) * (k / L) * (tw.big ? 6 : 4) + (tw.follow ? 0 : -tw.vx * 0.06 * (k / L)); // it leans away from where it's heading
    c.save();
    // the body of the funnel: stacked, spinning rings, widening upward, pale and see-through
    for (let k = 0; k <= L; k++) {
      const f = k / L, y = tw.y - f * H, w = w0 + (w1 - w0) * Math.pow(f, 1.25), x = cx(k);
      c.globalAlpha = a * (0.3 + 0.14 * (1 - f)); c.fillStyle = f < 0.25 ? dusty : mid; c.beginPath(); c.ellipse(x, y, w, Math.max(1.2, w * 0.26), 0, 0, 7); c.fill();
      // bands of wind streaking round it: the near half bright, the far half dark
      c.lineWidth = tw.big ? 1.8 : 1.3; const ph = sp + k * 0.7;
      c.globalAlpha = a * 0.9; c.strokeStyle = light; c.beginPath(); c.ellipse(x, y, w, Math.max(1.2, w * 0.26), 0, ph % (Math.PI * 2), (ph % (Math.PI * 2)) + 1.7); c.stroke();
      c.globalAlpha = a * 0.6; c.strokeStyle = dark; c.beginPath(); c.ellipse(x, y, w * 0.92, Math.max(1, w * 0.24), 0, (ph + Math.PI) % (Math.PI * 2), ((ph + Math.PI) % (Math.PI * 2)) + 1.3); c.stroke();
    }
    // the dark core twisting up the middle
    c.globalAlpha = a * 0.55; c.strokeStyle = dark; c.lineWidth = tw.big ? 2.4 : 1.7; c.beginPath();
    for (let k = 0; k <= L; k++) { const f = k / L, x = cx(k) + Math.sin(sp * 0.7 + k) * (w0 + (w1 - w0) * f) * 0.25, y = tw.y - f * H; if (k) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
    // debris whirling round: leaves, clods, twigs
    const DEB = ['#6a8a3a', '#8a6a42', '#5a4a3a', '#a8b890', '#4a6a2a'];
    for (let i = 0; i < (tw.big ? 14 : 9); i++) {
      const f = ((i * 0.137 + t * 0.35) % 1), k = f * L, w = (w0 + (w1 - w0) * Math.pow(f, 1.25)) * (0.8 + (i % 3) * 0.12), an = sp * (1.2 + (i % 4) * 0.15) + i * 2.1;
      const x = cx(k) + Math.cos(an) * w, y = tw.y - f * H + Math.sin(an) * w * 0.26;
      c.globalAlpha = a * (Math.sin(an) > 0 ? 0.95 : 0.5); c.fillStyle = DEB[i % DEB.length]; c.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 2 : 1, 1);
    }
    c.restore();
  }
})();
