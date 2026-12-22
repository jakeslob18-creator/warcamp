// ===== WARCAMP - Plants (1 of 3), alive in eight directions: Sproutlings, Thistle Darters, Gourd Guards, Sporecaps, Sunpetal, Bramble Lashers =====
// The painters stand in js/units/plants.js: the same hand draws each of them from the side and in these views, standing (a loop of
// 24 pictures), walking and striking (13).
if (G.Plants && G.Eight) for (const k of G.Plants.keys) G.Eight.reg(k, (V, p, T) => G.Plants.frame(k, V, p, T), G.Plants.alive.includes(k) && { live: { idle: 24, loop: { pl_sprout: 2.6, pl_thistle: 3.4, pl_gourd: 3, pl_spore: 3.8, pl_sun: 4, pl_bramble: 3.2 }[k] || 3, atk: 13 } });
