// js/lands.js : what each battlefield has of its own beyond what js/terrain.js gives every land. (User, 31 Dec: "Trees shouldn't be in 2-x, as its a cave environment. Also, lets make the 2-1 cave environment look foresty with moss, etc. I want all
// the battle environments to have as much love and detail as 1-1 currently does".) One file a land, js/lands/<style>.js, fills G.Lands[style]; js/terrain.js asks it at every place below. Styles: snow 1-2, ash 1-3, cobble 2-1, ice 2-2, magma 2-3, styx 3-1, hell 3-2, brimstone 3-3, throne the final boss's hall in 3-3 (lush, 1-1, is terrain.js's own)
//   THE GROUND, painted once: every pixel is an index into a list of colours, so that it can be worn, burnt, bled on and blown up
//     pal: { moss: '#..', ... }           colours of the land's own list, changed (js/terrain.js PAL)
//     plants: ['#..'], inks: ['#..']      more colours: plants (E.L.INK + n: trodden flat by feet, burnt off), and what stays (E.L.STONE + n)
//     patches: n                          how many bare patches of earth · pools: [[how many, rx, ry]]
//     floor(E)                            E: { R (the field's own dice), W, H, FORT, gi (the index of every pixel), gv (its shade, -100..100), low, n1, n2, wn (noises 0..1), set(x, y, index), walkCrack, glowPts (pixels that breathe: push x, y), patch(x, y, rx, ry), L: the indices }
//     shore(E)                            the same once the water lies: E.wm (1: water), E.shore, E.wf.pools [[cx, cy, rx, ry]]
//   WHAT STANDS ON IT: a list is [[name, weight]] or [[name, how many]]
//     species, far: [[y, how much that varies, step]], farSpecies, farStill, lone      the rows along the top and the bottom edge; rows further back; who may stand alone in the field
//     under: [names], props: [[name, n]], heavy: [[name, n]]                        small things along the rows; about the field; heavy ones a giant can throw
//     tree: { name(K) {} }, size: { name: [w, h] }       K: { c, gg, P, Rr (its dice), cx, yb (its foot), bw, bh, tint 0..2, sd, burnt, shd, trunk, roots, branch, canopy, fir }; draws, or returns a canvas of its own
//     rooted: { name: 1 } stands stiff, can't be torn up · noburn: { name: 1 } · glow: { name: 'r,g,b' } light round its crown
//     prop: { name({ A, mk, fin, Rr, sd, burnt }) -> canvas } · sway: { name: 0.1 } · burns: { name: 1 } · lift: { name: its weight } · flats: { name: 1 } lies flat
//     near: [names] the bottom row's own kinds · chars: { name: 1 } paints its own burnt look · grown: { name: 1 } rooted, yet it sways · wreck: { name: prop } what a felled one leaves in place of a log
//     trod: { plant: what it is once trodden } · reeds: [3 colours] · wpal: [11 colours of the water] · shade: [top, bottom, vignette] · print: [3 colours of a footprint], where there is snow
//     own: 1 floor(E) lays the whole ground itself · earth: colour of bare earth · bed: 1 under our camp, and under a fortress's foot, lies the land's own floor, only trodden darker (user, 31 Dec: no other ground there after 1-3) · water: { pond, ice, ecto: [11 colours], shore } · wet(x, y): water painted into the ground: spared by fire and feet, slows nobody · dry: 1 small things keep off the pools' shores as well
//     bare(x, y, EARTH): no tree there · row: [step, random] of the front trees · shadow, edge: colours of the shadow under things and of the shade along the edges ('r,g,b' form as in terrain.js FR) · vig: ['r,g,b', alpha]
//   BEHIND, BEFORE AND BETWEEN
//     back({ c, gg, P, Rr, W, H, FR, RIM })        the far edge at the top, painted once · fore({ gg, P, Rr, W, FR }) the near edge at the bottom, 16 high, painted once
//     on(ctx, time, V)  alive on what stands there (flames, birds), under everybody
//     low(ctx, time, V), air(ctx, time, V)          alive: on the ground under everybody; in the air over everybody. V: { W, H, wf, T, glow(ctx, x, y, r, a, 'r,g,b'), flame, kept(key, make) a picture kept, WTYPE, waterPts }. Few and cheap: this is every frame
(() => { G.Lands = G.Lands || {}; })();
