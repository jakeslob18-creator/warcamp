// ===== WARCAMP — leaving and coming back: the run waits exactly where you left it =====
// A scene that can be left in the middle has mark(): a small plain object that says where it stands ({ k, ... }). It is kept in
// the save as RN.s.at: written when the scene opens, with every save while it is open, and when the page is hidden or closed;
// a scene without a mark (the map, the shop, a chest, the sea: they keep their own place in the save) clears it.
//   event  a '?' event, with what was offered and how it went   (js/events.js, G.EventScene; scene.evState)
//   result the won / lost box of a finished fight               (G.BattleScene keep)
//   fight  a fight that isn't tied to its node (an ambush, a chest's mimic): it starts over instead of being skipped
//   pack   a bought pack whose card isn't chosen yet            (G.PackScene)
//   loot   the mimic's hoard · over  the fallen-camp screen (the run is kept until 'Try again')
// Main Menu -> Continue in the same visit goes further: the very scene you left is set aside (G.park) and simply comes back,
// a fight in mid-swing included (it waits, paused).
(() => {
  const RN = G.Run; let parked = null, track = null;
  const inRun = (sc) => !!(sc && !sc.isTitle && !sc.sandbox && RN.s && RN.s.started);
  const music0 = G.setMusic; G.setMusic = (n) => { track = n; music0(n); };
  const markOf = (sc) => { try { return sc.mark ? sc.mark() || null : null; } catch (e) { console.error('Warcamp: could not note where you are', e); return null; } };

  const save0 = RN.save; RN.save = () => { const sc = G.scene; if (inRun(sc) && sc.mark && !(G.fade && G.fade.next)) RN.s.at = markOf(sc); save0(); };
  const go0 = G.go; G.go = (sc) => { if (inRun(sc)) { RN.s.at = markOf(sc); save0(); } return go0(sc); };
  G.arrived = (sc) => { if (inRun(sc)) { RN.s.at = markOf(sc); save0(); } }; // (a scene that was built only once the screen was black: js/ui.js G.later)

  // back to a marked place after the game was closed; null: nothing to go back to (the usual rules decide)
  const back = (at) => { const s = RN.s;
    if (at.k === 'event') { if (!G.EVENTS.some((e) => e.id === at.id)) return false; G.startEvent(at.id, at.st); return true; }
    const sc = at.k === 'result' ? G.BattleScene(at.kind, at.col, at.st)
      : at.k === 'fight' ? (at.kind === 'ambush' || (at.kind === 'mimic' && !s.treasure) ? G.BattleScene(at.kind, at.col) : null) // (the others: js/ui.js, sea.js, bush.js, treasure.js)
      : at.k === 'pack' ? G.PackScene(at.kind, at.cards, { jumbo: at.jumbo, elite: at.elite, after: () => G.go(G.ShopScene(at.elite ? { special: true, back: 'pack' } : { back: 'pack' })) })
      : at.k === 'loot' ? G.MimicLootScene(at) : at.k === 'over' ? G.GameOverScene(at.why, at.quip) : null;
    if (sc) G.go(sc); return !!sc; };
  const resume0 = G.resume; G.resume = () => { const at = RN.s && RN.s.at; if (at) { try { if (back(at)) return; } catch (e) { console.error('Warcamp: could not go back to', at.k, e); } RN.s.at = null; } resume0(); };

  // the menu's Main Menu button sets the scene aside; Continue picks it up again (as long as it is still the same run)
  G.park = () => { const sc = (G.fade && G.fade.next) || G.scene; parked = null; if (!inRun(sc)) return; RN.save(); if (RN.hasSave()) parked = { sc, s: RN.s, track, slot: RN.slot }; };
  G.continueRun = () => { const p = parked; parked = null;
    if (p && p.s === RN.s && p.slot === RN.slot && RN.hasSave()) { /* (the save it was left in: another one's run is loaded) */ if (p.track) G.setMusic(p.track); if (p.sc.onBack) p.sc.onBack(); if (p.sc.resize) p.sc.resize(); G.go(p.sc); return; }
    if (RN.load()) G.resume(); };

  // the page goes away (another app, a closed tab): note where you are while there is still time
  const now = () => { if (inRun(G.scene) && RN.hasSave()) RN.save(); };
  if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('pagehide', now); document.addEventListener('visibilitychange', () => { if (document.hidden) now(); }); }
})();
