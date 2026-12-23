// ===== WARCAMP — the game's own pixel letters, for buttons and price tags =====
// Hand-set on a grid: capitals and figures 7 rows tall with 2-wide stems, small letters 5 rows (tails hang 2 rows lower).
//   G.pixTxt(c, s, cx, cy, size, col, o)   s centred on (cx, cy); size: like a font size, the letters come out as tall as that font's
//                                          capitals; o.max: the width it must keep to (it steps down until it fits), o.outline
//   G.pixWidth(s)                          its width in letter pixels
//   G.pixNum(c, s, x, y, col, size, align, outline)   a bare number (or $, %, ×, a / b ...) in place of the old font: G.txt hands them all
//                                          here. It never takes more room than the old figures did: first the 5-wide figures, then slim
//                                          ones, then a step smaller
// Every letter pixel is a whole number of screen pixels, so the edges are always hard. A label is painted once per colour and kept.
(() => {
  const T = (o) => { const r = {}; for (const k in o) r[k] = o[k].split(' '); return r; };
  const GL = T({
    A: '.####. ##..## ##..## ###### ##..## ##..## ##..##', B: '#####. ##..## ##..## #####. ##..## ##..## #####.', C: '.####. ##..## ##.... ##.... ##.... ##..## .####.', D: '#####. ##..## ##..## ##..## ##..## ##..## #####.',
    E: '###### ##.... ##.... #####. ##.... ##.... ######', F: '###### ##.... ##.... #####. ##.... ##.... ##....', G: '.####. ##..## ##.... ##.### ##..## ##..## .#####', H: '##..## ##..## ##..## ###### ##..## ##..## ##..##',
    I: '#### .##. .##. .##. .##. .##. ####', J: '..#### ...##. ...##. ...##. ##.##. ##.##. .###..', K: '##..## ##.##. ####.. ###... ####.. ##.##. ##..##', L: '##.... ##.... ##.... ##.... ##.... ##.... ######',
    M: '##...## ###.### ####### ##.#.## ##...## ##...## ##...##', N: '##..## ###.## ###### ##.### ##..## ##..## ##..##', O: '.####. ##..## ##..## ##..## ##..## ##..## .####.', P: '#####. ##..## ##..## #####. ##.... ##.... ##....',
    Q: '.####. ##..## ##..## ##..## ##.### ##.##. .###.#', R: '#####. ##..## ##..## #####. ####.. ##.##. ##..##', S: '.##### ##.... ##.... .####. ....## ....## #####.', T: '###### ..##.. ..##.. ..##.. ..##.. ..##.. ..##..',
    U: '##..## ##..## ##..## ##..## ##..## ##..## .####.', V: '##..## ##..## ##..## ##..## ##..## .####. ..##..', W: '##...## ##...## ##...## ##.#.## ####### ###.### ##...##', X: '##..## ##..## .####. ..##.. .####. ##..## ##..##',
    Y: '##..## ##..## ##..## .####. ..##.. ..##.. ..##..', Z: '###### ....## ...##. ..##.. .##... ##.... ######',
    a: '...... ...... .####. ....## .##### ##..## .#####', b: '##.... ##.... #####. ##..## ##..## ##..## #####.', c: '..... ..... .#### ##... ##... ##... .####', d: '....## ....## .##### ##..## ##..## ##..## .#####',
    e: '...... ...... .####. ##..## ###### ##.... .####.', f: '..### .##.. ##### .##.. .##.. .##.. .##..', g: '...... ...... .##### ##..## ##..## ##..## .##### ....## .####.', h: '##.... ##.... #####. ##..## ##..## ##..## ##..##',
    i: '## .. ## ## ## ## ##', j: '..## .... ..## ..## ..## ..## ..## ..## ###.', k: '##.... ##.... ##..## ##.##. ####.. ##.##. ##..##', l: '## ## ## ## ## ## ##', m: '........ ........ #######. ##.##.## ##.##.## ##.##.## ##.##.##',
    n: '...... ...... #####. ##..## ##..## ##..## ##..##', o: '...... ...... .####. ##..## ##..## ##..## .####.', p: '...... ...... #####. ##..## ##..## ##..## #####. ##.... ##....', q: '...... ...... .##### ##..## ##..## ##..## .##### ....## ....##',
    r: '..... ..... ##.## ####. ##... ##... ##...', s: '...... ...... .##### ##.... .####. ....## #####.', t: '.##.. .##.. ##### .##.. .##.. .##.. ..###', u: '...... ...... ##..## ##..## ##..## ##..## .#####', v: '...... ...... ##..## ##..## ##..## .####. ..##..',
    w: '........ ........ ##.##.## ##.##.## ##.##.## ##.##.## .######.', x: '...... ...... ##..## .####. ..##.. .####. ##..##', y: '...... ...... ##..## ##..## ##..## ##..## .##### ....## .####.', z: '...... ...... ###### ...##. ..##.. .##... ######',
    0: '.####. ##..## ##.### ###### ###.## ##..## .####.', 1: '..##.. .###.. ..##.. ..##.. ..##.. ..##.. ######', 2: '.####. ##..## ....## ...##. ..##.. .##... ######', 3: '.####. ##..## ....## ..###. ....## ##..## .####.', 4: '...### ..#### .##.## ##..## ###### ....## ....##',
    5: '###### ##.... #####. ....## ....## ##..## .####.', 6: '.####. ##.... ##.... #####. ##..## ##..## .####.', 7: '###### ....## ...##. ...##. ..##.. ..##.. ..##..', 8: '.####. ##..## ##..## .####. ##..## ##..## .####.', 9: '.####. ##..## ##..## .##### ....## ....## .####.',
    $: '..##.. .##### ##.... .####. ....## #####. ..##..', '!': '## ## ## ## ## .. ##', '?': '.####. ##..## ....## ...##. ..##.. ...... ..##..', '+': '...... ..##.. ..##.. ###### ..##.. ..##.. ......', '-': '..... ..... ..... ##### ..... ..... .....', '−': '...... ...... ...... ###### ...... ...... ......',
    '×': '..... ..... ##.## .###. ..#.. .###. ##.##', '½': '.#..... ##..#.. .#.#... ..#.##. .#...## #...#.. ....###', '.': '.. .. .. .. .. .. ##', ',': '.. .. .. .. .. .. ## .# #.', ':': '.. .. ## .. .. ## ..', "'": '## ## #. .. .. .. ..', '"': '##.## ##.## #..#. ..... ..... ..... .....',
    '/': '....## ....## ...##. ..##.. .##... ##.... ##....', '(': '.## ##. ##. ##. ##. ##. .##', ')': '##. .## .## .## .## .## ##.', '%': '##...# ##..#. ...#.. ..#... .#.... #..##. ...##.', '&': '.###.. ##.##. ##.##. .###.. ##.### ##.##. .###.#', '#': '.#.#. ##### .#.#. .#.#. ##### .#.#. .....',
    '·': '.. .. .. ## ## .. ..', '…': '........ ........ ........ ........ ........ ........ ##.##.##', '‹': '...## ..##. .##.. ##... .##.. ..##. ...##', '›': '##... .##.. ..##. ...## ..##. .##.. ##...', '◂': '...# ..## .### #### .### ..## ...#', '▸': '#... ##.. ###. #### ###. ##.. #...', '=': '..... ..... ##### ..... ##### ..... .....', ' ': '... ... ... ... ... ... ...',
  });
  const SL = T({ // the slim cut of the same letters, single stems, for sentences, descriptions and small labels
    A: '.##. #..# #..# #### #..# #..# #..#', B: '###. #..# #..# ###. #..# #..# ###.', C: '.##. #..# #... #... #... #..# .##.', D: '###. #..# #..# #..# #..# #..# ###.', E: '#### #... #... ###. #... #... ####', F: '#### #... #... ###. #... #... #...', G: '.### #... #... #.## #..# #..# .###',
    H: '#..# #..# #..# #### #..# #..# #..#', I: '### .#. .#. .#. .#. .#. ###', J: '..## ...# ...# ...# ...# #..# .##.', K: '#..# #..# #.#. ##.. #.#. #..# #..#', L: '#... #... #... #... #... #... ####', M: '#...# ##.## #.#.# #.#.# #...# #...# #...#', N: '#..# ##.# ##.# #.## #.## #..# #..#',
    O: '.##. #..# #..# #..# #..# #..# .##.', P: '###. #..# #..# ###. #... #... #...', Q: '.##.. #..#. #..#. #..#. #.##. #..#. .##.#', R: '###. #..# #..# ###. #.#. #..# #..#', S: '.### #... #... .##. ...# ...# ###.', T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..', U: '#..# #..# #..# #..# #..# #..# .##.',
    V: '#...# #...# #...# .#.#. .#.#. ..#.. ..#..', W: '#...# #...# #...# #.#.# #.#.# ##.## #...#', X: '#..# #..# .##. .##. .##. #..# #..#', Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', Z: '#### ...# ..#. ..#. .#.. #... ####',
    a: '.... .... .##. ...# .### #..# .###', b: '#... #... ###. #..# #..# #..# ###.', c: '... ... .## #.. #.. #.. .##', d: '...# ...# .### #..# #..# #..# .###', e: '.... .... .##. #..# #### #... .###', f: '.## .#. ### .#. .#. .#. .#.', g: '.... .... .### #..# #..# #..# .### ...# .##.', h: '#... #... ###. #..# #..# #..# #..#',
    i: '# . # # # # #', j: '.# .. .# .# .# .# .# .# #.', k: '#... #... #..# #.#. ##.. #.#. #..#', l: '#. #. #. #. #. #. .#', m: '..... ..... ####. #.#.# #.#.# #.#.# #.#.#', n: '.... .... ###. #..# #..# #..# #..#', o: '.... .... .##. #..# #..# #..# .##.', p: '.... .... ###. #..# #..# #..# ###. #... #...', q: '.... .... .### #..# #..# #..# .### ...# ...#',
    r: '... ... #.# ##. #.. #.. #..', s: '... ... .## #.. .#. ..# ##.', t: '.#. .#. ### .#. .#. .#. .##', u: '.... .... #..# #..# #..# #..# .###', v: '..... ..... #...# #...# .#.#. .#.#. ..#..', w: '..... ..... #...# #.#.# #.#.# #.#.# .#.#.', x: '.... .... #..# #..# .##. #..# #..#', y: '.... .... #..# #..# #..# #..# .### ...# .##.', z: '.... .... #### ..#. .#.. #... ####',
    0: '.##. #..# #..# #..# #..# #..# .##.', 1: '.#. ##. .#. .#. .#. .#. ###', 2: '.##. #..# ...# ..#. .#.. #... ####', 3: '###. ...# ...# .##. ...# ...# ###.', 4: '#..# #..# #..# #### ...# ...# ...#', 5: '#### #... ###. ...# ...# #..# .##.', 6: '.##. #... #... ###. #..# #..# .##.', 7: '#### ...# ...# ..#. ..#. .#.. .#..', 8: '.##. #..# #..# .##. #..# #..# .##.', 9: '.##. #..# #..# .### ...# ...# .##.',
    ' ': '.. .. .. .. .. .. ..', '.': '. . . . . . #', ',': '.. .. .. .. .. .# .# #.', ':': '. . # . . # .', ';': '.. .. .# .. .. .# .# #.', '!': '# # # # # . #', '?': '.##. #..# ...# ..#. .#.. .... .#..', "'": '# # . . . . .', '"': '#.# #.# ... ... ... ... ...', '(': '.# #. #. #. #. #. .#', ')': '#. .# .# .# .# .# #.', '[': '## #. #. #. #. #. ##', ']': '## .# .# .# .# .# ##',
    '/': '..# ..# .#. .#. .#. #.. #..', '+': '... ... .#. ### .#. ... ...', '-': '... ... ... ### ... ... ...', '−': '... ... ... ### ... ... ...', '–': '.... .... .... #### .... .... ....', '—': '..... ..... ..... ##### ..... ..... .....', '×': '... ... ... #.# .#. #.# ...', '=': '... ... ### ... ### ... ...', '±': '... .#. ### .#. ... ### ...', '<': '... ..# .#. #.. .#. ..# ...', '>': '... #.. .#. ..# .#. #.. ...',
    '%': '##..# ##.#. ..#.. ..#.. .#... .#.## #..##', '&': '.#.. #.#. #.#. .#.. #.## #.#. .#.#', '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.', $: '..#. .### #... .##. ...# ###. .#..', '*': '... #.# .#. #.# ... ... ...', _: '.... .... .... .... .... .... ####', '~': '.... .... .#.# #.#. .... .... ....', '|': '# # # # # # #',
    '½': '.#..... ##..#.. .#.#... ..#.##. .#...## #...#.. ....###', '·': '. . . # . . .', '…': '..... ..... ..... ..... ..... ..... #.#.#', '•': '.. .. .. ## ## .. ..', '→': '..... ..#.. ...#. ##### ...#. ..#.. .....', '➜': '..... ..#.. ...#. ##### ...#. ..#.. .....', '←': '..... ..#.. .#... ##### .#... ..#.. .....', '‹': '... ..# .#. #.. .#. ..# ...', '›': '... #.. .#. ..# .#. #.. ...',
    '◂': '...# ..## .### #### .### ..## ...#', '▸': '#... ##.. ###. #### ###. ##.. #...', '▶': '#... ##.. ###. #### ###. ##.. #...', '✦': '..... ..#.. .###. ##### .###. ..#.. .....', '★': '..#.. ..#.. ##### .###. .###. #...# .....', é: '..#. .#.. .##. #..# #### #... .###' });
  const NUMS = [T({ // figures for tight places: 5 wide with 2-wide stems ...
    0: '.###. ##.## ##.## ##.## ##.## ##.## .###.', 1: '.##. ###. .##. .##. .##. .##. ####', 2: '####. ...## ...## .###. ##... ##... #####', 3: '####. ...## ...## .###. ...## ...## ####.', 4: '##.## ##.## ##.## ##### ...## ...## ...##',
    5: '##### ##... ####. ...## ...## ##.## .###.', 6: '.###. ##... ##... ####. ##.## ##.## .###.', 7: '##### ...## ...## ..##. ..##. .##.. .##..', 8: '.###. ##.## ##.## .###. ##.## ##.## .###.', 9: '.###. ##.## ##.## .#### ...## ...## .###.',
    $: '..#.. .#### ##... .###. ...## ####. ..#..', k: '##... ##... ##.## ####. ###.. ####. ##.##', '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....', '-': '.... .... .... #### .... .... ....', '−': '.... .... .... #### .... .... ....', '×': '..... ..... ##.## .###. ..#.. .###. ##.##', x: '..... ..... ##.## .###. ..#.. .###. ##.##',
    '/': '...# ...# ..#. .##. .#.. #... #...', '%': '##..# ##.#. ...#. ..#.. .#... .#.## #..##', '(': '.## ##. ##. ##. ##. ##. .##', ')': '##. .## .## .## .## .## ##.', '.': '.. .. .. .. .. .. ##', ',': '.. .. .. .. .. .. ## .#', ':': '.. .. ## .. .. ## ..', '→': '...... ...#.. ...##. ###### ...##. ...#.. ......', s: '..... ..... .#### ##... .###. ...## ####.', M: '##.## ##### ##### ##.## ##.## ##.## ##.##', ' ': '.. .. .. .. .. .. ..' }),
  T({ // ... and slim ones, 4 wide with single stems
    0: '.##. #..# #..# #..# #..# #..# .##.', 1: '.#. ##. .#. .#. .#. .#. ###', 2: '.##. #..# ...# ..#. .#.. #... ####', 3: '###. ...# ...# .##. ...# ...# ###.', 4: '#..# #..# #..# #### ...# ...# ...#', 5: '#### #... ###. ...# ...# #..# .##.', 6: '.##. #... #... ###. #..# #..# .##.', 7: '#### ...# ...# ..#. ..#. .#.. .#..', 8: '.##. #..# #..# .##. #..# #..# .##.', 9: '.##. #..# #..# .### ...# ...# .##.',
    $: '..#. .### #... .##. ...# ###. .#..', k: '#... #... #..# #.#. ##.. #.#. #..#', '+': '... ... .#. ### .#. ... ...', '-': '... ... ... ### ... ... ...', '−': '... ... ... ### ... ... ...', '×': '... ... ... #.# .#. #.# ...', x: '... ... ... #.# .#. #.# ...', '/': '..# ..# .#. .#. .#. #.. #..', '%': '##..# ##.#. ..#.. ..#.. .#... .#.## #..##', '(': '.# #. #. #. #. #. .#', ')': '#. .# .# .# .# .# #.', '.': '. . . . . . #', ',': '. . . . . . # #', ':': '. . # . . # .', '→': '..... ..#.. ...#. ##### ...#. ..#.. .....', s: '.... .... .### #... .##. ...# ###.', M: '#...# ##.## #.#.# #...# #...# #...# #...#', ' ': '.. .. .. .. .. .. ..' })];
  for (const ch in SL) if (!GL[ch]) GL[ch] = SL[ch];
  const has = (s, F = GL) => { for (const ch of s) if (!F[ch]) return false; return true; }, width = (s, F = GL) => { let w = 0; for (const ch of s) w += F[ch][0].length + 1; return w - 1; };
  const CACHE = new Map();
  // the scale a size is chosen by: a card that is lifted, picked or hovered is drawn a few percent larger, but its lettering keeps the size (and the cut) it has at rest
  const calm = (a) => (G.S && Math.abs(a / G.S - 1) < 0.12 ? G.S : a);
  // one letter pixel = one canvas pixel, with a margin of one round it for the outline (and one more below: its lower lip)
  const label = (s, col, outline, F = GL, fk = '') => { const key = `${fk}${col}|${outline || ''}|${s}`; let cv = CACHE.get(key); if (cv) return cv; if (CACHE.size > 3000) CACHE.clear();
    const w = width(s, F); cv = document.createElement('canvas'); cv.width = w + 2; cv.height = 12; const g = cv.getContext('2d'), cells = []; let x = 1;
    for (const ch of s) { const q = F[ch]; q.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') cells.push([x + i, y + 1]); }); x += q[0].length + 1; }
    if (outline) { g.fillStyle = outline; for (const [a, b] of cells) g.fillRect(a - 1, b - 1, 3, 4 - (b > 8 ? 1 : 0)); } g.fillStyle = col; for (const [a, b] of cells) g.fillRect(a, b, 1, 1);
    CACHE.set(key, cv); return cv; };
  // the numbers on cards are cut finer than a letter pixel: drawn at their size on the screen (px), their thick stems lose one screen pixel, and the outline is a little thinner than a pixel of theirs
  const fine = (s, col, outline, F, fk, px) => { const key = `f${px}${fk}${col}|${outline}|${s}`; let cv = CACHE.get(key); if (cv) return cv; if (CACHE.size > 3000) CACHE.clear(); const w = width(s, F), o = px > 2 ? px - 1 : px, R = [], IN = []; let x = 1; // (IN: the holes inside a figure, filled dark)
    for (const ch of s) { const q = F[ch]; q.forEach((r, y) => { const f0 = r.indexOf('#'), f1 = r.lastIndexOf('#'); if (f1 > f0) IN.push([(x + f0) * px, (y + 1) * px, (f1 - f0) * px, px]); for (let i = 0; i < r.length; i++) if (r[i] === '#') { let n = 1; while (r[i + n] === '#') n++; R.push([(x + i) * px, (y + 1) * px, n * px - (n > 1 && px > 1 && !fk.includes('s') ? 1 : 0), px]); i += n - 1; } }); x += q[0].length + 1; }
    cv = document.createElement('canvas'); cv.width = (w + 2) * px; cv.height = 12 * px; const g = cv.getContext('2d'); g.fillStyle = outline; for (const [a, b, n, h] of R) g.fillRect(a - o, b - o, n + o * 2, h + o + px); for (const q of IN) g.fillRect(...q); g.fillStyle = col; for (const [a, b, n, h] of R) g.fillRect(a, b, n, h); CACHE.set(key, cv); return cv; };
  const putFine = (c, cv, m, a, x, y, w, px) => { const sm = c.imageSmoothingEnabled; c.save(); c.imageSmoothingEnabled = false; if (Math.abs(m.b) < 1e-3 && Math.abs(m.c) < 1e-3 && m.a > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, Math.round(m.a * x + m.e - w * px / 2) - px, Math.round(m.d * y + m.f - 3.5 * px) - px); } else c.drawImage(cv, x - (w / 2 + 1) * px / a, y - 4.5 * px / a, cv.width / a, cv.height / a); c.restore(); c.imageSmoothingEnabled = sm; };
  G.pixWidth = (s) => (has(String(s)) ? width(String(s)) : 0);
  const put = (c, cv, m, a, x, y, w, px, al, up = 3.5) => { const sm = c.imageSmoothingEnabled; c.save(); c.imageSmoothingEnabled = false; const off = al === 'left' ? 0 : al === 'right' ? w * px : (w * px) / 2; // (x, y): the left end, middle or right end of the figures, half-way up
    if (Math.abs(m.b) < 1e-3 && Math.abs(m.c) < 1e-3 && m.a > 0) { const X = m.a * x + m.e, Y = m.d * y + m.f; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, Math.round(X - off) - px, Math.round(Y - up * px) - px, cv.width * px, cv.height * px); }
    else { const k = px / a; c.drawImage(cv, x - off / a - k, y - (up + 1) * k, cv.width * k, cv.height * k); }
    c.restore(); c.imageSmoothingEnabled = sm; };
  const NUM = /^[+\-−$×x(]*\d[\d.,:/kM%×x+\-−$()→s ]*$/, WID = new Map();
  G.isNum = (s) => NUM.test(s);
  const OLDW = { '.': 0.24, ',': 0.24, ':': 0.24, ' ': 0.22, '(': 0.32, ')': 0.32, '/': 0.4, '%': 0.8, M: 0.8, '→': 0.9, s: 0.4 };
  const numFit = (s, size, a) => { let w0 = 0; for (const ch of s) w0 += OLDW[ch] || 0.52; const lim = w0 * size * a * 1.17, top = Math.max(1, Math.round(size * a * 0.098)); let px = top; for (;;) { if (width(s, NUMS[0]) * px <= lim) return [px, 0]; if (width(s, NUMS[1]) * px <= lim) return [px, 1]; if (px === 1) return [1, 1]; px--; } };
  const isN = (s) => NUM.test(s) && has(s, NUMS[0]);
  G.pixNum = (c, s, x, y, col, size, align, outline) => { if (!has(s, NUMS[0])) return false; const m = c.getTransform(), a = Math.hypot(m.a, m.b) || 1, [px, F] = numFit(s, size, calm(a));
    put(c, label(s, col, outline ? '#140c10' : null, NUMS[F], F ? 's' : 'n'), m, a, x, y + size * 0.02, width(s, NUMS[F]), px, align); return true; };
  // Light graphics draw two screen pixels to a unit, and a small letter rounds up to a whole unit there. On a sharper screen it used to round
  // down (two pixels of three): now a letter is at least as large as light graphics make it, so both settings look alike
  const asLight = (px, px2, a) => (a > 2 ? Math.max(px, Math.floor(px2 / 2 * a + 0.25)) : px); // px2: its size at two pixels to a unit
  G.pixTxt = (c, s, cx, cy, size, col, o = {}) => { s = String(s).replace(/  +/g, ' ').replace(/[’‘]/g, "'"); if (!s) return true; if (!has(s)) return false; // (a letter it doesn't have: the caller falls back on the old text)
    const m = c.getTransform(), a = Math.hypot(m.a, m.b) || 1, a1 = calm(a), w = width(s); let px = asLight(Math.max(1, Math.round(size * a1 * 0.1)), Math.max(1, Math.round(size * 0.2)), a1); if (o.max) while (px > 1 && (w + 2) * px > o.max * a1) px--;
    if (o.max && (w + 2) * px > o.max * a) return false;
    put(c, label(s, col, o.outline), m, a, cx, cy, w, px, 'center'); return true; };
  // a button's words: in pixel letters, a step smaller where the button is narrow; words that fit no other way keep the old font, squeezed
  G.btnTxt = (c, label, cx, cy, col, size, w) => { if (label === '' || label == null) return; if (G.pixTxt(c, label, cx, cy, size, col, { outline: '#140c10', max: w - (w > 40 ? 12 : 3) })) return;
    let fs = size; c.font = `700 ${fs}px ${G.FONT}`; while (fs > 6 && c.measureText(label).width > w - 6) { fs -= 0.5; c.font = `700 ${fs}px ${G.FONT}`; } G.txt(c, label, cx, cy, col, fs, 'center'); };

  // ---------- one size for all: the lines on cards ----------
  // The narrow cut: the slim letters with their two middle columns laid over each other, for a long name at the same height as the rest
  const NR = {}; for (const ch in SL) { const q = SL[ch]; NR[ch] = q[0].length === 4 && !/[-–—_~◂▸▶]/.test(ch) ? q.map((r) => r[0] + (r[1] === '#' || r[2] === '#' ? '#' : '.') + r[3]) : q; }
  Object.assign(NR, T({ N: '##. #.# #.# #.# #.# #.# #.#', T: '### .#. .#. .#. .#. .#. .#.', V: '#.# #.# #.# #.# #.# .#. .#.', Y: '#.# #.# #.# .#. .#. .#. .#.', X: '#.# #.# .#. .#. .#. #.# #.#', K: '#.# #.# ##. ##. ##. #.# #.#', k: '#.. #.. #.# ##. ##. ##. #.#', v: '... ... #.# #.# #.# #.# .#.', x: '... ... #.# #.# .#. #.# #.#', S: '.## #.. #.. .#. ..# ..# ##.', g: '... ... .## #.# #.# #.# .## ..# ##.', y: '... ... #.# #.# #.# #.# .## ..# ##.' }));
  // what a card this wide (room: px for one of its three numbers, line: for its name) prints in: { fig: [size, cut], name: size }, in screen px.
  // Every number on every card of that width has the one size, and so has every name
  const KIT = new Map();
  G.cardType = (c, w, room, line, num, nm) => { const m = c.getTransform(), a = calm(Math.hypot(m.a, m.b) || 1), key = `${w}|${a.toFixed(2)}|${room.toFixed(1)}|${num}|${nm}`; let r = KIT.get(key); if (r) return r;
    const top = Math.max(1, Math.round(num * a * 0.105)), best = (wide, over) => { let px = top; while (px > 1 && (wide + 1) * px > room * a * over) px--; return px; }, B = best(17, 1), S = best(14, 1.08); // (three figures wide: 17 of its pixels in the heavy cut, 14 in the slim one)
    const nameAt = (q) => { let n = Math.max(1, Math.round(nm * q * 0.1)); while (n > 1 && 54 * n > line * q) n--; return n < 2 && nm * q * 0.1 >= 1.3 ? 2 : n; }, n = asLight(nameAt(a), nameAt(2), a); // (54: a name of 13 or 14 letters in the narrow cut)
    r = { a, fig: B >= S * 0.7 ? [B, 0] : [S, 1], name: n }; if (KIT.size > 200) KIT.clear(); KIT.set(key, r); return r; };
  G.pixFig = (c, s, x, y, K) => { s = String(s); if (!has(s, NUMS[0])) return G.txt(c, s, x, y, '#ffffff', 9, 'center', true); let [px, F] = K.fig; const lim = K.room ? K.room * K.a : 1e9; if ((width(s, NUMS[F]) + 1) * px > lim) F = 1; if (/^\d\.\dk$/.test(s) && (width(s, NUMS[F]) + 1) * px > lim * 1.08) s = Math.round(parseFloat(s)) + 'k'; while (px > 1 && (width(s, NUMS[F]) + 1) * px > lim * 1.08) px--; const m = c.getTransform(); putFine(c, fine(s, '#ffffff', '#140c10', NUMS[F], F ? 's' : 'n', px), m, Math.hypot(m.a, m.b) || 1, x, y, width(s, NUMS[F]), px); };
  // a line at just this size (px: screen pixels in one of its own), the slim cut or, where that is too wide, the narrow one; false when neither fits (nothing drawn)
  G.pixCalm = (a) => calm(a);
  G.pixSlim = (s) => width(norm(s), NR); // (how wide a line is in the narrow cut, in letter pixels)
  G.pixLine = (c, s, cx, cy, col, px, maxW) => { s = norm(s); if (!s || !has(s, SL)) return false; const m = c.getTransform(), a = Math.hypot(m.a, m.b) || 1, F = [SL, NR].find((f) => (width(s, f) + 1) * px <= maxW * calm(a)); if (!F) return false; put(c, label(s, col, '#140c10', F, F === NR ? 'w' : 'l'), m, a, cx, cy, width(s, F), px, 'center'); return true; };

  // a short name in one line or two, centred on (cx, cy), never wider than maxW: at size px if it fits so, else a step smaller. -> its height
  G.pixBlock = (c, s, cx, cy, col, px, maxW) => { s = norm(s); const m = c.getTransform(), a = calm(Math.hypot(m.a, m.b) || 1), W = s.split(' '), fits = (q, p) => (width(q, NR) + 1) * p <= maxW * a; if (!has(s, SL)) { G.txt(c, s, cx, cy, col, 7, 'center'); return 9; }
    for (let p = px; p >= 1; p--) { if (fits(s, p)) { G.pixLine(c, s, cx, cy, col, p, maxW); return 9 * p / a; } let best = null; for (let i = 1; i < W.length; i++) { const L = [W.slice(0, i).join(' '), W.slice(i).join(' ')], w = Math.max(width(L[0], NR), width(L[1], NR)); if (L.every((q) => fits(q, p)) && (!best || w < best[0])) best = [w, L]; }
      if (best) { const h = 9 * p / a; best[1].forEach((q, i) => G.pixLine(c, q, cx, cy + (i - 0.5) * h, col, p, maxW)); return h * 2; } } return 0; };

  // ---------- every other word of the game ----------
  // G.FONT ("Camp Pixel": the slim cut) and G.FONT_H ("Camp Pixel Bold") are these letters, too: measureText, fillText and strokeText
  // know them, so whatever wraps, fits or shrinks a text goes by the room it really takes. A text with a letter that isn't here keeps
  // the font named after them. Sizes step by whole screen pixels.
  const C2 = CanvasRenderingContext2D.prototype, mt = C2.measureText, ft = C2.fillText, st = C2.strokeText, FI = new Map();
  const face = (f) => { let r = FI.get(f); if (r === undefined) { if (FI.size > 600) FI.clear(); const z = /([\d.]+)px/.exec(f); r = z && f.includes('Camp Pixel') ? { z: +z[1], b: f.includes('Camp Pixel Bold') } : null; FI.set(f, r); } return r; };
  const norm = (s) => String(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"'), step1 = (z, a) => { const v = z * a * 0.1; return v < 2 ? (v >= 1.3 ? 2 : 1) : Math.round(v - 0.05); }, step = (z, a) => asLight(step1(z, a), step1(z, 2), a) /* (small print rather a little large than unreadable) */, UP = { top: -0.5, hanging: -0.5, middle: 3.5, alphabetic: 7, ideographic: 8, bottom: 8.5 };
  const plan = (c, s0, q) => { const s = norm(s0), m = c.getTransform(), a = Math.hypot(m.a, m.b) || 1; if (isN(s)) { const [px, F] = numFit(s, q.z, calm(a)); return { s, m, a, px, F: NUMS[F], k: F ? 's' : 'n', w: width(s, NUMS[F]) }; } const F = q.b ? GL : SL; return has(s, F) ? { s, m, a, px: step(q.z, calm(a)), F, k: q.b ? '' : 'l', w: s ? width(s, F) : 0 } : null; };
  C2.measureText = function (s) { const q = face(this.font), p = q && plan(this, s, q); if (!p) return mt.call(this, s); const u = p.px / p.a, v = UP[this.textBaseline] == null ? 7 : UP[this.textBaseline]; return { width: Math.max(0, p.w) * u, actualBoundingBoxLeft: 0, actualBoundingBoxRight: Math.max(0, p.w) * u, actualBoundingBoxAscent: v * u, actualBoundingBoxDescent: (7 - v) * u, fontBoundingBoxAscent: (v + 1) * u, fontBoundingBoxDescent: (9 - v) * u }; };
  const paint = (c, s, x, y, col, out, orig, mw) => { const q = face(c.font), p = q && typeof col === 'string' ? plan(c, s, q) : null; if (!p) return mw === undefined ? orig.call(c, s, x, y) : orig.call(c, s, x, y, mw); if (!p.s) return; if (mw) while (p.px > 1 && p.w * p.px > mw * p.a) p.px--;
    const al = c.textAlign; put(c, label(p.s, col, out ? col : null, p.F, p.k), p.m, p.a, x, y, p.w, p.px, al === 'center' ? 'center' : al === 'right' || al === 'end' ? 'right' : 'left', UP[c.textBaseline]); };
  C2.fillText = function (s, x, y, mw) { paint(this, s, x, y, this.fillStyle, false, ft, mw); };
  C2.strokeText = function (s, x, y, mw) { paint(this, s, x, y, this.strokeStyle, true, st, mw); };
  G.pixFits = (s, b) => has(norm(s), b ? GL : SL);

  // ---------- how large a sentence is ----------
  // Every description, flavour line and hint takes its size from here, so the same kind of text is the same size on every screen
  // and panel: 'body' (what a thing does, what someone says, a quip), 'note' (small print beside it), 'head' (a panel's title).
  // The letters step by whole screen pixels: of the steps this screen has, the one nearest AIM (in the game's units, 360 to a
  // screen's height), never under the size the text once had (was), and as large in full graphics as in light ones (asLight, above).
  const AIM = { body: 13.3, note: 10.8, head: 15 }, WAS = { body: 11, note: 9, head: 13 }, scr = () => G.S || 2;
  const fix = (z, S = scr()) => { for (let i = 0; i < 5; i++) { const e = step(z, S) * 10 / S; if (Math.abs(e - z) < 0.01) return e; z = e; } return z; }; // (the size a text of so many units really comes out at)
  const best = (role, was, S) => { const off = (z) => Math.abs(Math.log(z / AIM[role])), cap = role === 'head' ? 17.6 : 15.6; let z = fix(was, S); for (let p = Math.round(z * S / 10) + 1; ; p++) { const e = fix(p * 10 / S, S); if (e > cap) return z; if (off(e) < off(z)) z = e; } };
  G.bodyMin = (was) => fix(was);
  G.bodyPx = (role = 'body', was = WAS[role]) => { const S = scr(), z = best(role, was, S); return S > 2 ? Math.max(z, fix(asLight(1, Math.round(best(role, was, 2) / 5), S) * 10 / S, S)) : z; };
  G.bodyDown = (z) => { const S = scr(); for (let p = Math.round(z * S / 10) - 1; p > 0; p--) { const e = fix(p * 10 / S); if (e < z - 0.01) return e; } return 0; }; // (the next step down; 0: there is none)
  // a line no wider than w: at size z if it fits, else a step (or more) smaller, down to what lo was
  G.fitPx = (c, s, w, z, head, lo = 8) => { const m = fix(lo) - 0.01; for (; ;) { c.font = `700 ${z}px ${head ? G.FONT_H : G.FONT}`; const d = G.bodyDown(z); if (d < m || !d || c.measureText(s).width <= w) return z; z = d; } };
  G.proseLines = (c, s, w, z) => { c.font = `700 ${z}px ${G.FONT}`; const L = []; let line = ''; for (const wd of String(s).split(' ')) { const t = line ? line + ' ' + wd : wd; if (line && c.measureText(t).width > w) { L.push(line); line = wd; } else line = t; } if (line) L.push(line); const n = L.length; if (n > 1 && G.isNum && G.isNum(L[n - 1])) { const k = L[n - 2].lastIndexOf(' '); if (k > 0) { L[n - 1] = L[n - 2].slice(k + 1) + ' ' + L[n - 1]; L[n - 2] = L[n - 2].slice(0, k); } } return L; }; // (a sum never stands on the last line alone: it would be set in figures)
  // a paragraph w wide: o { role, was, h: the room it has (it steps back toward its old size only if it wouldn't fit), lines: at most so many, lh } -> { z, L, lh, h }
  G.proseFit = (c, s, w, o = {}) => { const role = o.role || 'body', was = o.was || WAS[role], m = fix(was) - 0.01, k = o.lh || 1.22; let z = o.size || G.bodyPx(role, was), L; for (; ; z = G.bodyDown(z)) { L = G.proseLines(c, s, w, z); const d = G.bodyDown(z); if (!d || d < m || ((!o.h || L.length * z * k <= o.h) && (!o.lines || L.length <= o.lines))) return { z, L, lh: z * k, h: L.length * z * k }; } };
  // ...and painted: y is the middle of its first line (o.mid: of the whole paragraph; o.up: of its last line). -> the y below it
  G.prose = (c, s, x, y, w, o = {}) => { const f = o.fit || G.proseFit(c, s, w, o), n = f.L.length, y0 = o.mid ? y - (n - 1) * f.lh / 2 : o.up ? y - (n - 1) * f.lh : y; f.L.forEach((l, i) => G.txt(c, l, x, y0 + i * f.lh, o.col || '#e8dcc0', f.z, o.align || 'left', o.outline !== false)); return y0 + n * f.lh; };
})();
