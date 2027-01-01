// ===== ROGUEWAR — somebody else in every land (G.EvFolk): what the four event pictures with a person in the middle share =====
// (User, 31 Dec: "Ensure random event's art and characters also is on-theme for the current environment. I want to see all the new art. For example, in world 3, the healer
//  lady can be a creepier skeleton … Not all of the events have to be bad like that, but just changing them visually is enough.")
// The old goblin (js/eventart_gob.js), the trickster (js/eventart_trick.js), the drunk dwarf (js/eventart_dwarf.js) and the gem trader (js/eventart_trader.js): World 1 keeps the
// people there are, dressed for the weather; World 2 and 3 have counterparts of their own. The land's backdrop is js/eventlands.js. In 1-1 all of them draw what they always drew.
// G.EvFolk.say.<event>: the names and words that change with the world (js/events.js asks for them). Rules, chances and prices are the same everywhere.
(() => {
  const { spr, R, P, E, L, Q } = G.EventArt, V = G.EvLand, T = V.tool, { mix, rim, hash } = T;
  const layer = (key, paint) => spr('folk:' + key, 100, 80, (g) => { g.translate(0, 16); paint(g); }), put = T.stamp; // a whole-picture layer, painted once; stamped: only what there is of it, and (front) what nothing hides (js/eventlands.js cells)
  const breathe = (g, c, cut, b) => { put(g, c); if (b) for (const [x, y, w, h] of T.cells(c)) { const n = Math.min(h, cut + 16 - y); if (n > 0) g.drawImage(c, x, y, w, n, x, y + b - 16, w, n); } }; // the part above `cut` sinks a pixel
  const flat = (g, paint) => { const c = document.createElement('canvas'); c.width = 100; c.height = 80; paint(c.getContext('2d', { willReadFrequently: true })); g.drawImage(c, 0, -16); }; // painted apart (so that light can be laid on its edges), then put down
  const seen = new WeakMap(), since = (res, t) => { if (!res) return 0; if (!seen.has(res)) seen.set(res, t); return Math.max(0, t - seen.get(res)); }; // seconds since the choice was made
  const glow = (c, x, y, r, col, a) => { const gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); };
  // what burns there: [outside, middle, heart, spark], and the colour of its light. Wood; ghost lamps and glowcaps under the earth; the river's own green; red in the waste
  const FIRE = { snow: ['#d8401a', '#ff8a1a', '#ffd84a', '#ffd84a'], ash: ['#c8340f', '#ff7a1a', '#ffd84a', '#ffb050'], cave: ['#147a78', '#36c8a8', '#c0ffe8', '#8affea'], ice: ['#2a66b8', '#62b8f0', '#eafcff', '#c8f4ff'], magma: ['#c8300a', '#ff7a12', '#ffe070', '#ffc04a'],
    styx: ['#14704e', '#42d490', '#e0fff0', '#a8ffd8'], hell: ['#a81410', '#ff4a1e', '#ffc060', '#ffa050'], throne: ['#b0361a', '#ff8a2a', '#ffe08a', '#ffb050'] };
  const LIGHT = { forest: 'rgba(255,150,60,A)', snow: 'rgba(255,160,80,A)', ash: 'rgba(255,120,50,A)', cave: 'rgba(80,235,200,A)', ice: 'rgba(120,200,255,A)', magma: 'rgba(255,130,40,A)', styx: 'rgba(90,255,170,A)', hell: 'rgba(255,90,50,A)', throne: 'rgba(255,150,70,A)' };
  const flames = (g, cx, by, t, w, h, F) => { for (let i = -w; i <= w; i++) { const k = 1 - Math.abs(i) / (w + 0.5), hh = Math.max(1, (h * k + Math.sin(t * 13 + i * 1.9) * 1.6 + Math.sin(t * 7.3 + i * 0.7) * 1.2) | 0), a = h * 0.28, b = h * 0.55; R(g, cx + i, by - hh, 1, hh, F[0]); if (hh > a) R(g, cx + i, by - hh + a, 1, hh - a, F[1]); if (hh > b && Math.abs(i) < w * 0.75) R(g, cx + i, by - hh + b, 1, hh - b, F[2]); } };
  const sparks = (g, cx, by, t, n, F, wide = 3, high = 22) => { for (let i = 0; i < n; i++) { const ph = (t * 0.7 + i * 0.173) % 1; if (ph < 0.85) P(g, cx + Math.sin(i * 2.3 + t * 2.1) * wide * ph, by - ph * high, ph < 0.4 ? F[3] : F[1]); } };
  const lit = (g, col, a = 0.55, dirs = [[-1, 0]], keep) => rim(g, dirs, col, a, keep); // the fire along their edges
  const ink = (g, col = '#0c080e') => { const d = g.getImageData(0, 0, 100, 80); G.EventArt.outline(g, 100, 80, col); return d; };
  // the faces and poses somebody will need next, painted ahead while nothing happens: one picture every third frame, so that no mood begins with a hitch (the user plays at 120 pictures a second)
  const ahead = new Map(), soon = (key, list) => { let q = ahead.get(key); if (!q) { q = { l: list(), n: 0 }; ahead.set(key, q); } if (q.l.length && ++q.n % 3 === 0) { const c = q.l.shift()(); if (c && c.getContext) T.cells(c); } };
  G.EvFolk = { layer, put, breathe, flat, since, glow, FIRE, LIGHT, flames, sparks, lit, ink, soon, land: () => V.of(), say: {} };
})();
