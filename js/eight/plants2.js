// ===== WARCAMP - Plants (2 of 3), drawn flat in eight directions: Flytrap Stalker, Strangler Vine, Prickleback, Mandrake =====
// Their skeletons and pens are in js/units/plants2.js (the side sprite is painted with them, too); here each is drawn as it looks
// toward you, away from you and on the diagonals, step by step through its stride and its blows.
(() => {
  const E = G.Eight, P2 = G.PL2; if (!E || !P2) return;
  E.reg('pl_flytrap', (V, p, T) => P2.flytrap(V, p, T));
  E.reg('pl_strangler', (V, p, T) => P2.strangler(V, p, T));
  E.reg('pl_prickleback', (V, p, T) => P2.prickle(V, p, T));
  E.reg('pl_mandrake', (V, p, T) => P2.mandrake(V, p, T));
})();
