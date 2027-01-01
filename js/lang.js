// ===== ROGUEWAR — languages =====
// (User, 31 Dec: "We need to have more accessible languages for the game.")
// The game is written in English and stays so. What is drawn or measured passes one door, the text functions of js/pixfont.js, and is put into the chosen language there: whole sentences,
// never in the middle of the game's own rules, so nothing that compares, saves or speaks a word knows of it. In English the door is not even there (G.langOn is off).
//   G.LANG                     the language: 'en', 'es' ...   G.setLang(code) -> a promise: kept for the next visit, and at once on the screen
//   G.LANG_LIST                [[code, its own name], ...] of those that can be chosen: READY below, one word more for each file in js/lang/
//   G.tr(s)                    s in the language of the game (s itself where nobody has put it into words yet)
//   G.words(s)                 what to wrap a text by: its words, put into the language first. Japanese and Chinese, which have none to see, break between any two signs but never before a comma
//   G.onLang(f)                f lets go of pictures that have words painted into them; called when the language changes
//   G.langSay(s)               like G.tr, for who counts the letters of a text while he says it (js/guide.js)
// A language is one file, js/lang/<code>.js, fetched when it is chosen (and kept by sw.js from then on):
//   G.LANGS.es = { name: 'Español', font: 'pixel' | 'system', words: { 'English': 'Español' }, pats: [['Your {0} evolves to Tier {1}!', '¡Tu {0} sube al nivel {1}!']], short: { 'Goblin Cannon': 'Cañón' } }
// Every number in an English text is a gap: 'Deals {0} damage', whatever the number is today. {0:moneda|monedas} picks by the number in gap 0, {0:low} begins it with a small letter. How all of it is meant: work/lang/README.md
(() => {
  const G = window.G, KEY = 'roguewar_lang', NAMES = { en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', it: 'Italiano', pl: 'Polski', tr: 'Türkçe', ru: 'Русский', ja: '日本語', ko: '한국어', zh: '简体中文' };
  const READY = []; // (the languages that are COMPLETE: one more code for each, when `node check.js <code>` has nothing to say. js/lang/es.js is begun: ?lang=es shows it)
  const one = (n) => (n === 1 ? 0 : 1), nought = (n) => (n >= 0 && n < 2 ? 0 : 1), none = () => 0, few = (n) => n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14), PLURAL = { fr: nought, pt: nought, tr: one, ja: none, ko: none, zh: none, pl: (n) => (n === 1 ? 0 : few(n) ? 1 : 2), ru: (n) => (n % 10 === 1 && n % 100 !== 11 ? 0 : few(n) ? 1 : 2) };
  G.LANGS = { en: { name: 'English', words: {}, pats: [] } }; G.LANG = 'en'; G.langOn = false; G.rawText = 0;
  G.LANG_LIST = ['en', ...READY].map((k) => [k, NAMES[k] || k]); let L = null, MEMO = new Map(), missed = null; const FORGET = [];
  // ---------- the book of a language, made ready once ----------
  const NUM = /\d+(?:[.,]\d+)*/g, LET = /[A-Za-z]/, lets = (s) => { let n = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i) | 32; if (c > 96 && c < 123) n++; } return n; };
  const gen = (G.langGen = (s) => { const v = []; return [s.replace(NUM, (m) => { v.push(m); return `{${v.length - 1}}`; }), v]; }); // ('12 of 30' -> ['{0} of {1}', ['12', '30']])
  const book = (D, code) => { if (D._b) return D._b; const B = { W: new Map(), N: new Map(), LOW: new Map(), PRE: new Map(), SUF: new Map(), ANY: [], code, cjk: code === 'ja' || code === 'zh', pl: D.plural || PLURAL[code] || one };
    const add = (M, k, v) => { const a = M.get(k); if (a) a.push(v); else M.set(k, [v]); };
    for (const k in D.words) { const v = D.words[k]; if (typeof v !== 'string' || !v) continue; B.W.set(k, v); if (!B.LOW.has(k.toLowerCase())) B.LOW.set(k.toLowerCase(), k); }
    for (const [k, v] of [...(D.pats || []), ['{0} ({1})', '{0} ({1})']]) { if (!v) continue; B.N.set(k, v); B.LOW.set(k.toLowerCase(), k); const f = k.split(/\{\d+\}/), ids = (k.match(/\{\d+\}/g) || []).map((q) => +q.slice(1, -1)), p = { f, ids, v, n: f.join('').length }; if (!ids.length) { B.W.set(k, v); continue; }
      const a = f[0].match(/^\S+(?=\s)/), z = f[f.length - 1].match(/\s(\S+)$/); if (a) add(B.PRE, a[0], p); else if (z) add(B.SUF, z[1], p); else B.ANY.push(p); } // (found again by the first word, else by the last one, where that is whole)
    for (const M of [B.PRE, B.SUF]) for (const a of M.values()) a.sort((p, q) => q.n - p.n); B.ANY.sort((p, q) => q.n - p.n); D._b = B; return B; };
  const fill = (v, ids, g) => v.replace(/\{(\d+)(?::([^{}]*))?\}/g, (m, i, o) => { const k = ids ? ids.indexOf(+i) : +i, t = g[k]; if (t === undefined) return ''; if (o === undefined) return t; if (o === 'low') return t.charAt(0).toLocaleLowerCase(L.code) + t.slice(1); const F = o.split('|'), n = parseFloat(String(t).replace(',', '.')); return F[Math.min(F.length - 1, L.pl(isNaN(n) ? 2 : n))]; });
  // where a word between two gaps stands. Only a blank between them: the ends of sentences first
  const places = (s, w, at, end) => { const r = [], q = []; for (let j = s.indexOf(w, at); j >= 0 && j < end && r.length + q.length < 40; j = s.indexOf(w, j + 1)) (w === ' ' && !'.!?…"'.includes(s[j - 1]) ? q : r).push(j); return r.slice(0, 6).concat(q.slice(0, 4)); };
  // one pattern against a text: the gaps, each put into the language itself, and how many letters of them are still English. Where the word between two gaps stands there more than once, each place is tried
  const match = (p, s, d) => { const f = p.f, n = f.length - 1, z = f[n], end = s.length - z.length; if (end <= f[0].length || (f[0] && !s.startsWith(f[0])) || (z && !s.endsWith(z))) return null; let best = null, tries = 0;
    const go = (i, at, g) => { if (i === n) { if (at >= end) return; const q = [...g, s.slice(at, end)]; if (++tries > 24) return; let miss = 0; const t = q.map((x) => { const r = look(x, d + 1); miss += r[1]; return r[0]; }); if (!best || miss < best[1]) best = [fill(p.v, p.ids, t), miss]; return; } for (const j of places(s, f[i], at + 1, end)) { if (best && !best[1]) return; go(i + 1, j + f[i].length, [...g, s.slice(at, j)]); } };
    go(1, f[0].length, []); return best; };
  const BOUND = [/^(["'“*(]+|✦ )(.+?)(["'”)*]*)$/, /^(["'“*(]*|✦ )(.+?)([)"'”*.!?…,:]+)$/];
  const SEPS = ['\n', ' · ', ' | ', ': ', ' — ', '; ', ', ', ' + ', ' / ', ' → ', ' - ', ' & '];
  const sentences = (s) => { const r = []; let a = 0; for (let i = 0; i < s.length - 1; i++) if ('.!?…'.includes(s[i])) { let j = i + 1; while (j < s.length && '.!?…"\'”’)'.includes(s[j])) j++; if (s[j] === ' ' && j < s.length - 1 && !/[a-z]/.test(s[j + 1])) { r.push(s.slice(a, j)); a = j + 1; i = j; } else i = j - 1; } r.push(s.slice(a)); return r; };
  // -> [the text in the language, how many of its letters are still English]
  const look = (s, d, solo) => { if (!LET.test(s)) return [s, 0]; const B = L; let r = B.W.get(s); if (r !== undefined) return [r, 0];
    const t = s.trim(); if (t !== s) { const q = look(t, d), i = s.indexOf(t); return [s.slice(0, i) + q[0] + s.slice(i + t.length), q[1]]; }
    const [g, v] = gen(s); if (v.length && (r = B.N.get(g)) !== undefined) return [fill(r, null, v), 0];
    if (s.length > 1 && s === s.toUpperCase()) { const k = B.LOW.get(s.toLowerCase()) || B.LOW.get(g.toLowerCase()); if (k) { const w = B.W.get(k); return [(w !== undefined ? w : fill(B.N.get(k), null, v)).toLocaleUpperCase(B.code), 0]; } } // (words the game writes in capitals)
    if (s.length > 2 && s === s.toLowerCase() && !/\s/.test(s[0])) { const k = B.LOW.get(s), w = k !== undefined ? B.W.get(k) : undefined; if (w !== undefined) return [B.code === 'de' ? w : w.toLocaleLowerCase(B.code), 0]; } // (a name within a sentence, in small letters)
    if (d >= 0 && /^[A-Z][a-z]/.test(s)) { const w = B.W.get(s[0].toLowerCase() + s.slice(1)); if (w !== undefined) return [w.charAt(0).toLocaleUpperCase(B.code) + w.slice(1), 0]; } // (the same words at the beginning of a sentence)
    { const m = /^([+×x$−-]?[\d.,]+[%k]? )(\D.*)$/.exec(s), e = m ? null : /^(.*\D)( [×x+−]?\$?[\d.,]+%?(?:\/\d+)?)$/.exec(s); if (m || e) { const y = look(m ? m[2] : e[1], d + 1); if (!y[1]) return [m ? m[1] + y[0] : y[0] + e[2], 0]; } } // ('3 Goblins', 'Units 159': a known text and a number)
    const all = lets(s); let best = null; if (d < 4) { const sp = s.indexOf(' '), a = sp > 0 ? B.PRE.get(s.slice(0, sp)) : null, lp = s.lastIndexOf(' '), z = lp >= 0 ? B.SUF.get(s.slice(lp + 1)) : null;
      for (const Q of [a, z, B.ANY]) { if (Q) for (const p of Q) { const m = match(p, s, d); if (m && (!best || m[1] < best[1])) { best = m; if (!m[1]) return m; } } }
      if (solo) return [s, all];
      // (sentence by sentence, but those that are one text together stay together: the longest that is known first)
      const S = sentences(s); if (S.length > 1) { let miss = 0; const q = []; for (let i = 0; i < S.length;) { let y = null, j = S.length - (i ? 0 : 1); for (; j > i + 1; j--) { y = look(S.slice(i, j).join(' '), d + 1, true); if (!y[1]) break; } if (j <= i + 1) { j = i + 1; y = look(S[i], d + 1); } miss += y[1]; q.push(y[0]); i = j; } if (!best || miss < best[1]) best = [q.join(B.cjk ? '' : ' '), miss]; if (!miss) return best; }
      for (const e of [': ', ' · ']) { const i = s.indexOf(e); if (i > 0 && i < 48) { const a1 = look(s.slice(0, i), d + 1), z1 = look(s.slice(i + e.length), d + 1); if (!a1[1] && !z1[1]) return [a1[0] + e + z1[0], 0]; } } // ('Debt Collector: what he does', '1-1 · Wanted: Cerberus · $17')
      for (const e of SEPS) { if (!s.includes(e)) continue; let miss = 0; const q = s.split(e).map((x) => { const y = look(x, d + 1); miss += y[1]; return y[0]; }); if (!best || miss < best[1]) best = [q.join(e), miss]; if (!miss) return best; }
      for (const R of BOUND) { const b = R.exec(s); if (b && b[2] !== s) { const y = look(b[2], d + 1); if (!y[1]) return [b[1] + y[0] + b[3], 0]; } } } // (a known text within quotation marks or brackets, or with a full stop after it)
    return best && best[1] < all * 0.35 ? best : [s, all]; }; // (more than a third of it still English: then all of it, rather than a mixture)
  const PIECE = '\u2060', JOIN = '\u2062', clean = (s) => (s.includes(PIECE) ? s.replace(/ ?\u2062\u2060/g, '').replace(/\u2060/g, '') : s); // (see G.words)
  const tr = (s) => { if (typeof s !== 'string') s = String(s); if (G.rawText) return clean(s); let r = MEMO.get(s); if (r !== undefined) return r; const q = s; if (s.includes(PIECE)) r = clean(s); else if (L.out.has(q)) r = q; else { const y = look(q, 0); r = y[0]; if (y[1] && missed) missed(q, y); if (r !== q && !L.W.has(r)) L.out.add(r); } if (MEMO.size > 12000) MEMO.clear(); MEMO.set(s, r); return r; }; // (out: what has been put into the language already, so that nothing passes the door twice)
  const same = (s) => s; G.tr = same; G.langSay = same; G.langMissed = (f) => { missed = f; MEMO.clear(); };
  // ---------- wrapping ----------
  // a sign that may not begin a line, and one that may not end it
  const NOHEAD = /[、。，．・：；！？」』）】〕》〉”’ー々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ%％…～!?.,:;)\]}]/, NOTAIL = /[「『（【〔《〈“‘(\[{$＄+−-]/, WIDE = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/;
  const cut = (s) => { const out = []; for (const w of s.split(' ')) { const A = Array.from(w), T = []; let now = ''; A.forEach((ch, i) => { const p = A[i - 1]; if (now && (WIDE.test(ch) || WIDE.test(p)) && !NOHEAD.test(ch) && !NOTAIL.test(p)) { T.push(now); now = ''; } now += ch; }); T.push(now); T.forEach((q, i) => out.push((i ? JOIN + PIECE : PIECE) + q)); } return out; };
  // (PIECE before each of them, a sign without a width: a line made of such pieces is in the language already, and passes the door as it is. JOIN: no blank was there, the one a wrapper puts is taken out again. Both are gone before anything is drawn: clean())
  G.words = (s) => (L ? (L.cjk ? cut(tr(String(s))) : tr(String(s)).split(' ').map((w) => PIECE + w)) : String(s).split(' ')); G.langClean = clean; G.langLine = (l) => PIECE + clean(l); // (langLine: a finished line, marked as one)
  // ---------- choosing one ----------
  G.onLang = (f) => { FORGET.push(f); };
  const use = (code) => { const D = G.LANGS[code]; L = code === 'en' || !D ? null : book(D, code); if (L) { L.out = new Set(); if (G.pixMore) G.pixMore(); } G.LANG = L ? code : 'en'; G.langOn = !!L; G.tr = L ? tr : same; G.langSay = G.tr; MEMO.clear(); if (document.documentElement) document.documentElement.lang = { zh: 'zh-Hans', pt: 'pt-BR' }[G.LANG] || G.LANG; for (const f of FORGET) { try { f(); } catch (e) { /* the next one */ } }
    if (G.scene) { if (G.Mem) G.Mem.purge(); if (G.scene.resize) try { G.scene.resize(); } catch (e) { /* it lays itself out with its next picture */ } } }; // (pictures with words painted into them, faces of cards, packs, notes: painted again as they are wanted, as after every time the device ran out of room)
  const fetchIt = (code) => new Promise((ok, no) => { if (G.LANGS[code]) { ok(); return; } const s = document.createElement('script'), v = window.WARCAMP_BUILD; s.src = `js/lang/${code}.js${v ? '?v=' + v : ''}`; s.onload = () => { s.remove(); if (G.LANGS[code]) ok(); else no(new Error('no words')); };
    s.onerror = () => { s.remove(); if (window.WARCAMP_ERR) window.WARCAMP_ERR = window.WARCAMP_ERR.filter((t) => !/lang\//.test(t)); no(new Error('not there')); }; (document.head || document.body).appendChild(s); }); // (a language that can't be had is no reason to load the game again: index.html)
  G.setLang = (code, keep1) => fetchIt(code).then(() => { use(code); if (!keep1) try { localStorage.setItem(KEY, G.LANG); } catch (e) { /* for this visit */ } return true; }, () => { if (!keep1 && G.toast) G.toast('That language could not be fetched. Are you online?', '#ffb070'); return false; });
  // the one chosen last time is there before the first picture (index.html waits for it, 4 s at most)
  let was = null; try { was = localStorage.getItem(KEY); } catch (e) { /* none kept */ } const ask = typeof location !== 'undefined' && /[?&]lang=([a-z]{2})\b/.exec(location.search || ''); if (ask) was = ask[1]; // (?lang=xx: for the one who tries a language out)
  const first = was && was !== 'en' && (ask || READY.includes(was)) ? G.setLang(was, true) : Promise.resolve(); G.langReady = () => Promise.race([first, new Promise((r) => setTimeout(r, 4000))]);
})();
