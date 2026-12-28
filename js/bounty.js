// ---------- bounties: tame it or claim the price on its head (v0.9.154) ----------
// User, 27 Dec: "Tame or slay is a cool idea, like a bounty system". Every beast's den on the map has a price on its head, pinned to it as a
// small note. Beat the beast and you choose: try to tame it (75%, a legendary one 50%; Loaded Dice help, and with the Tamer's Whistle or a druid it never fails), or turn it in
// for the bounty, which is certain: gold, and for the rarer ones a gem as well. One or the other, never both.
//   G.Bounty.of(n)            -> { gold, gem: rarity | null } of a den's node (the one you are at without n); fixed by the run's seed and kept on the node
//   G.Bounty.gold(id, tier)   -> what is paid for this beast at this tier
//   G.Bounty.chance(id, druid) -> how likely this beast is tamed just now (0..1); druid: one fought with you
//   G.Bounty.says(b)          -> '$8' or '$8 + gem'
//   G.Bounty.note(c, x, y, b, dim) the note on the map, its top left corner at x, y; noteW(c, b): how wide it is (NOTE_H high)
//   G.Bounty.row(...)         the lines about it in the details of a den's beast (js/ui.js G.unitInfo)
//   G.Bounty.poster(c, x, y, w, h, o) the WANTED poster: { card, b, t, paid: seconds since it was claimed | null }
(() => {
  const RN = G.Run;
  // User, 27 Dec: "Bounty gold should be based on the rarity and strength of the unit we are facing. High amounts like legendary creatures can be higher than your normal boss payout, with rates being about a
  // fortress lv" (a fortress pays $8 for the win, a boss $10: js/run.js G.WIN_GOLD). gold: a beast of middling strength, by rarity and by the tier it is fought at; strong ones of their rarity up to a quarter more,
  // weak ones up to a fifth less (might: health with armor times what it deals; more: what its numbers don't show, a phoenix that rises again, the many heads of a hydra). gem: how often one comes with it, and which (js/run.js G.GEM_ODDS)
  G.BOUNTY = { gold: { rare: [8, 9, 10], epic: [11, 13, 15], legendary: [15, 18, 22] }, lean: 0.6, low: 0.8, high: 1.25, more: { phoenix: 1.8, hydra: 1.5, wyvern: 1.3, forest_troll: 1.3, spider_queen: 1.3, basilisk: 1.1, cerberus: 1.1 }, gem: { rare: 0.15, epic: 0.4, legendary: 1 }, from: { rare: 'fort', epic: 'fort', legendary: 'boss' } };
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const might = (id, t) => { const d = G.UNITS[id], q = G.tierStats(d, t), n = q.count || 1; return Math.sqrt(q.hp * n / (1 - G.armorPct(q.armor) / 100) * q.atk * n / (d.aspd || 1) * (d.ranged ? 1.15 : 1)) * (G.BOUNTY.more[id] || 1); }, MID = {};
  const mid = (r, t) => { const k = r + t; if (MID[k]) return MID[k]; const L = G.tameables().filter((d) => d.rarity === r); let a = 0; for (const d of L) a += Math.log(might(d.id, t)); return (MID[k] = L.length ? Math.exp(a / L.length) : 1); };
  const gold = (id, t) => { const T = G.BOUNTY, r = G.UNITS[id].rarity, g = T.gold[r] || T.gold.rare; return Math.max(1, Math.round(g[Math.min(g.length, Math.max(1, t)) - 1] * Math.min(T.high, Math.max(T.low, Math.pow(might(id, t) / mid(r, t), T.lean))))); };
  const nodeNow = () => RN.s && RN.s.map && RN.s.map.nodes.find((n) => n.id === RN.s.node);
  const of = (n = nodeNow()) => { if (!n || n.type !== 'tame' || !n.beast || !G.UNITS[n.beast]) return null; if (n.bounty) return n.bounty;
    const s = RN.s, st = s.stage | 0, T = G.BOUNTY, r = G.UNITS[n.beast].rarity, R = G.Art.rng((((s.seed | 0) >>> 0) ^ Math.imul(st + 1, 6607) ^ hash('bounty:' + n.id)) | 0); R(); R();
    return (n.bounty = { gold: gold(n.beast, G.tameTier ? G.tameTier(st, n.beast) : 1), gem: R() < (T.gem[r] == null ? T.gem.rare : T.gem[r]) ? G.rollGem(T.from[r] || 'fort', R) : null }); };
  // how likely it is tamed (user, 27 Dec: "Up taming chance to 75% ... Legendary tames should still be 50%"; until v0.9.153 50% for all of them): x1.25 for Loaded Dice, at most 95%; and certain with the Tamer's Whistle or a druid in the fight (user, 27 Dec: "Affected druid and whistle tame rate should be 100% if theyre active"; before that they gave 25% each)
  G.TAME_CHANCE = { rare: 0.75, epic: 0.75, legendary: 0.5 };
  const chance = (id, druid) => { if (druid || RN.has('whistle')) return 1; const T = G.TAME_CHANCE, d = G.UNITS[id], k = (d && T[d.rarity]) || T.rare; return RN.luck ? RN.luck(k) : k; };
  const says = (b) => `$${b.gold}${b.gem ? ' + gem' : ''}`;

  // ---- the note on the map: a scrap of parchment on a nail, the price in ink, a little gem beside it if there is one ----
  const NH = 15, INK = '#3a1c0c', PAPER = '#ecd9a8', PAPER2 = '#d3b77c', EDGE = '#3a2412';
  const nw = (c, b) => { c.font = `700 10px ${G.FONT}`; return Math.ceil(c.measureText('$' + b.gold).width) + 8 + (b.gem ? 10 : 0); };
  function note(c, x, y, b, dim) { const w = nw(c, b); x = Math.round(x); y = Math.round(y); c.save(); if (dim) c.globalAlpha = 0.8;
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 1, y + 2, w, NH); c.fillStyle = EDGE; c.fillRect(x - 1, y, w + 2, NH - 1); c.fillRect(x, y - 1, w, NH + 1);
    c.fillStyle = PAPER; c.fillRect(x, y, w, NH - 1); c.fillStyle = PAPER2; c.fillRect(x, y + NH - 3, w, 2); c.fillRect(x + w - 1, y, 1, NH - 1); c.fillStyle = '#fbf0cc'; c.fillRect(x, y, w - 1, 1);
    c.fillStyle = EDGE; c.fillRect(x + 3, y + NH - 2, 2, 1); c.fillRect(x + w - 6, y + NH - 2, 3, 1); // (a torn edge)
    G.txt(c, '$' + b.gold, x + 4, y + NH / 2 - 0.5, INK, 10, 'left', false); if (b.gem) G.drawGem(c, b.gem, x + w - 13, y + 1.5, 11, 0);
    c.fillStyle = '#1c1216'; c.fillRect(x + (w >> 1) - 1, y - 2, 3, 3); c.fillStyle = '#c8ccd4'; c.fillRect(x + (w >> 1) - 1, y - 2, 2, 1); c.restore(); }

  // ---- in the beast's details, before you go there: what it pays, and what taming it takes, each on a scrap of parchment torn off just around the words ----
  // A scrap w x h (words and all), torn by hand on every side: each edge wanders in and out, the fibres show pale where it tore, browned a little within. Painted once for each width
  function scrap(w, h, seed) { const k = 's' + w + 'x' + h + '|' + seed; if (paper.has(k)) return paper.get(k); if (paper.size > 60) paper.clear(); const W = w + 6, H = h + 4, [cv, g] = G.Art.canvas(W, H), R = G.Art.rng(977 + seed * 131 + w * 7);
    const walk = (n, m, p) => { let v = R() * m; const a = []; for (let i = 0; i < n; i++) { if (R() < p) v += R() < 0.5 ? -1 : 1; if (R() < 0.05) v += R() < 0.5 ? -1.6 : 1.6; v = Math.max(0, Math.min(m, v)); a.push(Math.round(v)); } return a; };
    const T = walk(W, 2, 0.34), B = walk(W, 2, 0.34), L = walk(H, 3, 0.5), Q = walk(H, 3, 0.5), on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && y >= T[x] && y < H - 1 - B[x] && x >= L[y] && x < W - 1 - Q[y], px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x - 1, y - 1) && !on(x, y)) px(x, y, 'rgba(0,0,0,0.5)'); // (it lies on the page)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!on(x, y)) continue; let d = 3; for (let r = 1; r < 3 && d === 3; r++) if (!on(x - r, y) || !on(x + r, y) || !on(x, y - r) || !on(x, y + r)) d = r;
      const low = !on(x, y + 1) || !on(x + 1, y); px(x, y, d === 1 ? (low ? '#b8935a' : '#fbf2d4') : d === 2 ? (R() < 0.6 ? '#dfc48c' : '#e6cf9a') : PAPER); }
    for (let i = 0; i < w * h / 22; i++) { const x = 3 + Math.floor(R() * w), y = 3 + Math.floor(R() * (h - 3)), n = 1 + Math.floor(R() * 3); if (!on(x - 2, y) || !on(x + n + 1, y) || !on(x, y - 2) || !on(x, y + 2)) continue; g.fillStyle = R() < 0.55 ? 'rgba(150,104,48,0.2)' : 'rgba(255,248,220,0.45)'; g.fillRect(x, y, n, 1); }
    paper.set(k, cv); return cv; }
  function row(c, x, y, w, b, z, id) { const h = 20, f = `700 ${z}px ${G.FONT}`, wide = (s) => { c.font = f; return Math.ceil(c.measureText(s).width); }, P = 9, gap = 9, t = `Bounty $${b.gold}`, g = b.gem ? G.gemInfo(b.gem) : null;
    const dr = id && chance(id) < 1 && RN.s.hand.some((q) => G.UNITS[q.id] && G.UNITS[q.id].druid), pc = id ? Math.round(chance(id) * 100) : 0;
    // (narrow pages: first the gem's name goes, then the longer words; the chance itself always stands there)
    const tame = id ? [dr ? '100% with a druid' : `${pc}% to tame`, `${dr ? 100 : pc}% tame`] : [''], gem = g ? [`${g.name} gem`, 'gem', ''] : [''], w1 = (s) => P * 2 + wide(t) + (g ? 5 + 14 + (s ? 3 + wide(s) : 0) : 0), w2 = (s) => (s ? P * 2 + wide(s) : -gap); let S = null;
    for (const m of tame) for (const n of gem) if (!S && w1(n) + gap + w2(m) <= w) S = [n, m]; if (!S) S = [gem[gem.length - 1], tame[tame.length - 1]];
    const put = (X, ww, seed) => c.drawImage(scrap(ww, h, seed), X - 3, y - 1); x = Math.round(x) + 1; y = Math.round(y); const a = w1(S[0]); put(x, a, b.gold); let q = x + P; G.txt(c, t, q, y + h / 2, INK, z, 'left', false); q += wide(t) + 5; if (g) { G.drawGem(c, b.gem, q, y + 3, 14, 0); if (S[0]) G.txt(c, S[0], q + 17, y + h / 2, INK, z, 'left', false); }
    if (S[1]) { const X = x + a + gap; put(X, w2(S[1]), b.gold + 40); G.txt(c, S[1], X + P, y + h / 2, '#2f6a2c', z, 'left', false); } }

  // ---- the poster: WANTED, the beast drawn in brown ink, the reward; PAID stamped across it once it is claimed ----
  const ART = new Map(), LOOK = { beast_croc: { z: 2.1, x: 8, y: 1 }, beast_scorpion: { z: 1.9, x: 9, y: 0 }, beast_spiderqueen: { z: [2.2, 2, 1.9], x: 1, y: 3, way: 'se' }, beast_spider: { z: 2.4, x: 0, y: 0, way: 's' }, fourarm: { z: 1.85, x: -2, y: -3 }, troll: { z: 2.6, x: 3, y: 0 } }; // (whose card shows more than the face, or less of it)
  // its face close up, as on its card (js/cards.js drawArt: the same portrait, focus and exceptions), a little closer still (user, 27 Dec: "Ensure wanted posters are a closer up of the units face"); at the screen's own pixels, every pixel of it the same size
  function sketch(card, w, h) { const T = card.tier || 1, S = Math.max(1, G.S || 2), k = [card.id, T, w, h, S.toFixed(3)].join('|'); if (ART.has(k)) return ART.get(k); if (ART.size > 24) ART.clear(); let cv = null;
    try { const key = G.UNITS[card.id].sprite, lk = LOOK[key], L8 = lk && lk.way && G.Eight && G.Eight.lives(key), f = (L8 && G.Eight.frame(key, T, lk.way, { idle: 1, in: L8.idle, ii: 0, unarmed: false })) || (G.Art.portrait ? G.Art.portrait(key, T) : G.Art.sprite(key, T).walk[0]), F = f.face && f.face.r ? f.face : { x: f.ax, y: f.ay * 0.3, r: Math.max(3, (f.h || f.c.height) * 0.15) }, wide = !L8 && f.c.width > f.c.height * 1.25, of = (v) => (Array.isArray(v) ? v[T - 1] : v), ov = LOOK[key] || (G.CARD_ZOOM || {})[key] || {};
      const z0 = of(ov.z) || Math.max(2, Math.min(3, 12.6 / F.r + (wide ? 0.4 : 0))), z = Math.max(1, Math.round(z0 * w / 74 * 1.16 * S)), W = Math.round(w * S), H = Math.round(h * S), [cc, g] = G.Art.canvas(W, H); g.imageSmoothingEnabled = false;
      g.drawImage(f.c, Math.round(W * (wide ? 0.38 : 0.48) - (F.x + (of(ov.x) || 0)) * z), Math.round(H * 0.42 - (F.y + (of(ov.y) || 0)) * z), f.c.width * z, f.c.height * z); const im = g.getImageData(0, 0, W, H), D = im.data, a = [58, 28, 12], b = [236, 217, 168];
      const lum = (i) => (D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11) / 255, HG = new Float32Array(64); let n = 0; for (let i = 0; i < D.length; i += 4) if (D[i + 3]) { HG[Math.min(63, lum(i) * 64 | 0)]++; n++; } const pc = (q) => { let a1 = 0; for (let i = 0; i < 64; i++) { a1 += HG[i]; if (a1 >= n * q) return i / 63; } return 1; }, lo = pc(0.04), hi = Math.max(lo + 0.2, pc(0.965)); // (its darkest and its lightest reach from the ink to the paper, whatever it looks like: a black spider has a face, too)
      for (let i = 0; i < D.length; i += 4) if (D[i + 3]) { const l0 = lum(i); let l = l0 * 0.35 + 0.65 * Math.min(1, Math.max(0, (l0 - lo) / (hi - lo))); l = Math.min(1, Math.max(0, (Math.round(Math.pow(l, 0.8) * 6) / 6) * 0.92)); for (let j = 0; j < 3; j++) D[i + j] = a[j] + (b[j] - a[j]) * l; } // (a few shades of ink on the paper)
      g.putImageData(im, 0, 0); cv = cc; } catch (e) { cv = null; }
    ART.set(k, cv); return cv; }
  const paper = new Map();
  function sheet(w, h) { const k = w + 'x' + h; if (paper.has(k)) return paper.get(k); const [cv, g] = G.Art.canvas(w + 2, h + 2), R = G.Art.rng(4711);
    g.fillStyle = EDGE; g.fillRect(0, 1, w + 2, h); g.fillRect(1, 0, w, h + 2); g.fillStyle = PAPER; g.fillRect(1, 1, w, h); for (let i = 0; i < w * h / 26; i++) { g.fillStyle = R() < 0.5 ? 'rgba(150,104,48,0.16)' : 'rgba(255,248,220,0.3)'; g.fillRect(1 + Math.floor(R() * w), 1 + Math.floor(R() * h), 1 + Math.floor(R() * 3), 1); }
    g.fillStyle = 'rgba(140,92,40,0.28)'; g.fillRect(1, 1, 2, h); g.fillRect(w - 1, 1, 2, h); g.fillRect(1, h - 1, w, 2); g.fillStyle = '#fbf0cc'; g.fillRect(2, 1, w - 2, 1); for (let i = 0; i < 9; i++) { g.clearRect(w + 2 - (9 - i), h + 1 - i, 9 - i, 1); g.fillStyle = EDGE; g.fillRect(w + 1 - (9 - i), h + 1 - i, 1, 1); g.fillStyle = PAPER2; if (i) g.fillRect(w + 2 - (9 - i), h + 1 - i - 0, Math.max(0, 0), 1); } g.fillStyle = PAPER2; for (let i = 0; i < 8; i++) g.fillRect(w - 7 + 0, h - 7 + i, 8 - i, 1); g.fillStyle = EDGE; g.fillRect(w - 8, h - 8, 9, 1); g.fillRect(w - 8, h - 8, 1, 9); // (one corner folded over)
    paper.set(k, cv); return cv; }
  function poster(c, x, y, w, h, o) { const { card, b, paid } = o; x = Math.round(x); y = Math.round(y); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 2, y + 3, w, h); c.drawImage(sheet(w, h), x - 1, y - 1);
    G.txt(c, 'WANTED', x + w / 2, y + 12, '#6a1f12', 14, 'center', false, true); c.fillStyle = INK; c.fillRect(x + 8, y + 21, w - 16, 1);
    const ph = h - 50, pw = w - 16, px = x + 8, py = y + 24; c.fillStyle = 'rgba(120,76,32,0.18)'; c.fillRect(px, py, pw, ph); c.strokeStyle = 'rgba(58,28,12,0.7)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1); const sk = sketch(card, pw, ph); if (sk) c.drawImage(sk, px, py, pw, ph);
    const t = '$' + b.gold, my = y + h - 13; c.font = `700 16px ${G.FONT_H}`; const tw = c.measureText(t).width, gw = b.gem ? 23 : 0, x0 = x + (w - tw - gw) / 2; G.txt(c, t, x0, my, INK, 16, 'left', false, true); if (b.gem) G.drawGem(c, b.gem, x0 + tw + 5, my - 9, 18, o.t || 0);
    c.fillStyle = '#1c1216'; c.fillRect(x + (w >> 1) - 2, y - 2, 4, 4); c.fillStyle = '#d8dce4'; c.fillRect(x + (w >> 1) - 2, y - 2, 2, 2); // (the nail)
    if (paid != null) { const k = Math.min(1, paid / 0.16), z = 1 + (1 - k) * 1.1; c.save(); c.globalAlpha *= 0.35 + 0.55 * k; c.translate(x + w / 2, y + 24 + ph / 2); c.rotate(-0.24); c.scale(z, z); c.strokeStyle = '#b01818'; c.lineWidth = 3; c.strokeRect(-34, -14, 68, 28); c.lineWidth = 1; c.strokeRect(-30.5, -10.5, 61, 21); G.txt(c, 'PAID', 0, 1, '#b01818', 18, 'center', false, true); c.restore(); } }

  G.Bounty = { of, gold, chance, says, note, noteW: nw, NOTE_H: NH, row, poster };
})();
