// ===== WARCAMP — a makeshift fight for the encyclopedia: tap a unit's art and watch it fight =====
//   G.Spar(id, tier, vw, vh) -> { step(dt), draw(ctx, x, y, w, h, t), title, vw, vh }   (vw, vh: the window it is shown in)
// Real battles (js/battle.js) on a patch of the unit's own biome, one short round after another: the unit's whole squad
// against a band of its rivals. The band is measured to it (its health to how hard the unit hits, its blows to what the
// unit can take), so a goblin and an adult dragon both get a fight of some seconds that they mostly win, with their skill
// ready early on. Nothing here touches the run: no relics, no spells, no gold, no sound.
G.Spar = (() => {
  // the bands, by who sends them: [those who close in, those who shoot, a strong one for the big units to deal with]
  const FOES = {
    men: [['footmen', 'militia_archers', 'owlbear'], ['farmhands', 'crossbowmen', 'war_elephant'], ['torchbearers', 'militia_archers', 'brown_bear']],
    goblins: [['goblin_stabbers', 'goblin_slingers', 'worg_riders'], ['hobgoblins', 'goblin_slingers', 'forest_troll'], ['goblin_stabbers', 'goblin_shamans', 'goblin_stomper']],
    orcs: [['orc_grunts', 'orc_axethrowers', 'orc_warchief'], ['orc_berserker', 'orc_axethrowers', 'ogre'], ['boar_riders', 'orc_axethrowers', 'hill_giant']],
    dead: [['skeletons', 'skeleton_archers', 'skeleton_minotaur'], ['zombies', 'skeleton_archers', 'draugr'], ['draugr', 'skeleton_archers', 'skeleton_minotaur']],
    elves: [['glade_sentinels', 'elf_scouts', 'ent'], ['sproutlings', 'elf_rangers', 'owlbear'], ['glade_sentinels', 'thistle_darts', 'flytrap']],
    fiends: [['lemure', 'stormhoof', 'gorehowler'], ['dretch', 'horned_devil', 'hound_rider'], ['hellhound', 'stormhoof', 'glabrezu']],
  };
  const RIVALS = { Humans: ['goblins', 'orcs', 'dead'], Elves: ['orcs', 'goblins', 'fiends'], Goblins: ['men', 'elves', 'orcs'], Orcs: ['men', 'elves', 'dead'], Giants: ['men', 'goblins', 'elves'], Dragonkind: ['men', 'orcs', 'elves'],
    Beasts: ['goblins', 'men', 'orcs'], Undead: ['men', 'elves', 'orcs'], Demons: ['men', 'elves', 'orcs'], Angels: ['fiends', 'dead', 'orcs'], Constructs: ['goblins', 'orcs', 'dead'], Plants: ['orcs', 'goblins', 'fiends'], Aberrations: ['men', 'elves', 'goblins'] };
  // a healer or a drummer is nothing without somebody to look after: it brings a few of its own
  const FRIENDS = { Humans: 'footmen', Elves: 'glade_sentinels', Goblins: 'goblin_stabbers', Orcs: 'orc_grunts', Giants: 'footmen', Dragonkind: 'kobolds', Beasts: 'wolves', Undead: 'skeletons', Demons: 'lemure', Angels: 'footmen', Constructs: 'animated_armor', Plants: 'gourd_guards', Aberrations: 'skeletons' };
  const BIOME = { forest: 0, tundra: 1, volcano: 2, caves: 3, grotto: 4, magma: 5, styx: 6, hell: 7, throne: 8 };
  const ROUND = 24, REST = 1.5, FADE = 0.3; // seconds: the longest round, the look round after it, the change to the next
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (l, f) => l.reduce((a, u) => a + f(u), 0);
  const quiet = (f) => { const q = G.Sfx.quiet; G.Sfx.quiet = true; try { return f(); } finally { G.Sfx.quiet = q; } };

  return (id, tier, vw, vh) => {
    const def = G.UNITS[id], spr = G.Art.sprite(def.sprite, tier), bb = G.bboxOf(spr.walk[0].c), bw = bb.x1 - bb.x0, bh = bb.y1 - bb.y0, n = G.tierStats(def, tier).count;
    const far = def.ranged && !def.rooted, reach = far ? Math.min(150, def.range) : 0, gap = far ? Math.max(84, reach * 0.92) : 70 + bw * 0.5, up = def.fly || def.hover ? 30 : 0;
    const z = clamp(Math.floor(Math.min(vh / (bh * 1.12 + up * 0.8 + 16), vw / (bw * 0.8 + gap + 60)) * 4) / 4, 1, 3), W = vw / z, H = vh / z; // the window in field px
    const low = bh + (up ? 68 : 0) + 36, FW = Math.ceil(Math.max(720, W + 330)), FH = Math.ceil(Math.max(260, H + 60, low + 74)), // (low: where it can stand and still have its height, and its flight, on the field)
      biome = BIOME[(def.biomes || [])[0]] || 0, big = bh > 44 || bw > 70, huge = bh > 90;
    const T = quiet(() => G.Battle({ biome, seed: 7, allies: [], enemies: [], relics: [], spar: true, w: FW, h: FH, throne: !!(G.FinalBoss && G.FinalBoss.unit(id)) })).T; // one field for every round (its scars stay)
    // a dry spot for the two sides
    const X = FW / 2, Y = Math.round(Math.max(FH * 0.56, low)); let ox = 0, oy = 0;
    if (T.isWater) { const wet = (dx, dy) => { let k = 0; for (const sx of [-gap / 2, 0, gap / 2]) for (const e of [-16, 0, 16]) if (T.isWater(X + sx + e, Y + dy + e * 0.6) || T.isWater(X + dx + sx + e, Y + dy)) k++; return k; };
      let best = 99; for (const dy of [0, 22, -22, 40]) for (const dx of [0, 30, -30, 60, -60, 90, -90]) { if (Y + dy > FH - 26 || Y + dy < Math.min(Y, low)) continue; const k = wet(dx, dy) + (Math.abs(dx) + Math.abs(dy)) * 0.004; if (k < best) { best = k; ox = dx; oy = dy; } } }
    const cx = X + ox, cy = Y + oy, rivals = RIVALS[def.race] || ['men', 'goblins', 'orcs'];
    let B = null, own = [], round = 0, end = 0, clock = 0, cam = null;
    const card = (i, t, uid) => ({ id: i, kind: 'unit', tier: t, uid });
    const o = { title: '', z, get B() { return B; }, get own() { return own; }, get round() { return round; } };
    function next() {
      const side = FOES[rivals[round % rivals.length]], names = side[(round + (Math.floor(round / 3) % 3)) % 3].filter((i) => G.UNITS[i] && i !== id), ft = huge || (big && tier > 1) ? 2 : 1;
      const band = huge ? names : big || up || n > 2 ? names.slice(0, 2) : [names[round % 2 && !far ? 1 : 0] || names[0]];
      const allies = [{ card: card(id, tier, 'cxp_' + id), x: cx - gap / 2, y: cy }], friend = def.cls === 'support' ? FRIENDS[def.race] || 'footmen' : null;
      if (friend && friend !== id) allies.push({ card: card(friend, 1, 'cxp_f'), x: cx - gap / 2 + 24, y: cy + 14 });
      const enemies = band.map((i, k) => ({ card: card(i, k === 2 ? 1 : ft, 'spar' + k), x: cx + gap / 2 + (k === 1 ? 34 : k === 2 ? 22 : 0), y: cy + (k === 1 ? -14 : k === 2 ? 16 : 4) }));
      B = G.Battle({ biome, seed: 7 + round, allies, enemies, relics: [], spar: true, terrain: T, w: FW, h: FH }); if (G.Easel && G.Easel.on) G.Eight.prewarm(B.units); // (this round's rivals: painted ahead by the second painter)
      own = B.units.filter((u) => u.team === 0 && u.card.id === id); const foes = B.units.filter((u) => u.team === 1), pals = B.units.filter((u) => u.team === 0 && !own.includes(u));
      const hits = Math.max(0.8, sum(own, (u) => u.atk / u.aspd) + sum(pals, (u) => u.atk / u.aspd)), stands = sum(own, (u) => u.hp) + sum(pals, (u) => u.hp);
      const kh = clamp(hits * (own.length > 2 ? 5 : 6.5) / Math.max(1, sum(foes, (u) => u.hp)), 0.5, 14), ka = clamp(stands * 0.05 / Math.max(0.1, sum(foes, (u) => u.atk / u.aspd)), 0.15, 6);
      for (const u of foes) { u.maxhp *= kh; u.hp = u.maxhp; u.atk *= ka; }
      for (const u of pals) u.hp = u.maxhp * 0.6;
      for (const u of own) u.mana = u.manaMax * 0.5; // (its skill comes early in the round)
      B.start(); round++; end = 0; clock = 0; o.title = 'vs ' + band.map((i) => G.unitName(G.UNITS[i], i === band[2] ? 1 : ft)).join(', ');
      const c = look(); cam = cam || c; if (Math.abs(cam[0] - c[0]) > W * 0.4) cam = c;
    }
    // where the window looks: at the unit and whoever is nearest to it
    function look() {
      const mine = own.filter((u) => u.alive), all = B.units.filter((u) => u.alive && !u.gone), me = mine.length ? mine : all.filter((u) => u.team === 0), them = all.filter((u) => u.team === 1);
      if (!me.length && !them.length) return cam || [cx, cy - bh * 0.35];
      const mid = (l) => [sum(l, (u) => u.x) / l.length, sum(l, (u) => u.y - (u.alt || 0) * 0.7) / l.length], a = me.length ? mid(me) : null;
      let b = null; if (them.length) { const p = a || mid(them), q = them.map((u) => [Math.hypot(u.x - p[0], u.y - p[1]), u]).sort((m, k) => m[0] - k[0]).slice(0, 3).map((m) => m[1]); b = mid(q); }
      const lim = (W - bw) * 0.42, vx = a && b ? a[0] + clamp((b[0] - a[0]) * 0.5, -lim, lim) : (a || b)[0], vy = a && b ? a[1] + clamp((b[1] - a[1]) * 0.35, -H * 0.2, H * 0.2) : (a || b)[1];
      const top = mine.length ? Math.min(...mine.map((u) => u.y - (u.alt || 0) - (u.z || 0) * 0.6)) - bh - 14 : 1e9; // (its head, and the bar over it, stay in the window however high it flies)
      return [vx, Math.min(vy - bh * 0.42, top + H / 2)];
    }
    o.step = (dt) => quiet(() => {
      if (!B) next();
      for (let k = Math.max(1, Math.ceil(dt * 30 - 0.01)), i = 0; i < k; i++) B.update(dt / k);
      for (const u of own) if (u.flash > 0.04) u.flash = 0.04; // (it is here to be looked at: the white of a hit only blinks)
      clock += dt; if (B.over || clock > ROUND) end += dt; if (end > (B.over ? REST : 0) + FADE) next();
      const c = look(), f = 1 - Math.exp(-dt * 2.6); cam = [cam[0] + (c[0] - cam[0]) * f, cam[1] + (c[1] - cam[1]) * f];
    });
    o.draw = (c, x, y, w, h, t) => quiet(() => {
      if (!B) next(); const k = w / W, vx = clamp(cam[0] - W / 2, 30, FW - W - 30), vy = clamp(cam[1] - H / 2, 0, FH - H);
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.scale(k, k); c.translate(-Math.round(vx * k) / k, -Math.round(vy * k) / k); const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
      B.viewTop = vy; // (no bar leaves the window at the top)
      try { G.drawBattle(c, B, t); } finally { c.imageSmoothingEnabled = sm; c.restore(); }
      const out = clamp((end - (B.over ? REST : 0)) / FADE, 0, 1), into = clamp(1 - clock / FADE, 0, 1), d = Math.max(out, into); // one round fades into the next
      if (d > 0) { c.fillStyle = `rgba(12,8,14,${d})`; c.fillRect(x, y, w, h); }
    });
    return o;
  };
})();
