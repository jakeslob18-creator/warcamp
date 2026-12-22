// ===== WARCAMP - Plants (3 of 3), alive in eight directions: Shambling Mound, the Treant, Gorgebloom =====
// (their painters stand in js/units/plants3.js: built in body space, so one hand draws them from every side)
(() => {
  const E = G.Eight, C = G.Carve; if (!E || !C) return;
  E.reg('ent', (V, p, T) => C.ent(V, p, T), { live: { idle: 24, loop: 4.4, atk: 13 } });
  E.reg('pl_mound', (V, p, T) => C.mound(V, p, T), { live: { idle: 24, loop: 4.2, atk: 13 } });
  E.reg('pl_gorge', (V, p, T) => (p.live ? C.gorge(V, p, T) : null)); // (it keeps its own clock: G.Carve's gorgeLive; it has no walk to paint ahead)
})();
