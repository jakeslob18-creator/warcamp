// ===== WARCAMP - Plants (2 of 3), alive in eight directions: Flytrap Stalker, Strangler Vine, Prickleback, Mandrake =====
// Their skeletons and pens are in js/units/plants2.js; here each is asked for as it looks from every side, standing (a loop of 24
// pictures), step by step through its stride, and through its blows (13).
(() => {
  const E = G.Eight, P2 = G.PL2; if (!E || !P2) return; const live = (loop) => ({ live: { idle: 24, loop, atk: 13 } });
  E.reg('pl_flytrap', (V, p, T) => P2.flytrap(V, p, T), live(3.6));
  E.reg('pl_strangler', (V, p, T) => P2.strangler(V, p, T), live(4));
  E.reg('pl_prickleback', (V, p, T) => P2.prickle(V, p, T), live(3.4));
  E.reg('pl_mandrake', (V, p, T) => P2.mandrake(V, p, T), live(3.2));
})();
