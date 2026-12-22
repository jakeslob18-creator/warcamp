// ===== WARCAMP - Plants (1 of 3), drawn flat in eight directions: Sproutlings, Thistle Darters, Gourd Guards, Sporecaps, Sunpetal, Bramble Lashers =====
// The painters stand in js/units/plants.js: the same hand draws each of them from the side and in these views.
if (G.Plants && G.Eight) for (const k of G.Plants.keys) G.Eight.reg(k, (V, p, T) => G.Plants.frame(k, V, p, T));
