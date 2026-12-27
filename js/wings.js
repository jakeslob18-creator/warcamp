// ===== WARCAMP — who flies on wings: what the fight, the flight (js/motion.js) and the codex need to know of a flyer's body =====
// Every unit is painted for each way it faces, wings and all, by its own painter (js/eight.js). This only answers questions:
//   G.Wings.has(S)    does this set of pictures fly on wings of flesh or feather? (not a machine's rotor, nor a leap)
//   G.Wings.up(S)     an upright body with its wings behind the shoulders (an angel, a fiend), not one lying level like a bird's
//   G.Wings.lift(S)   how much higher the trunk is painted on the wing than standing (px): taking off and flying low, that is taken off again
//   G.Wings.leg(S)    how long its legs hang in flight (px)
//   G.Wings.reach(S)  pictures of it at the top, middle and bottom of a beat, side on (how much room it takes)
(() => {
  const LEVEL = new Set(['dragon', 'dragon_red', 'dragon_white', 'dragon_green', 'dragon_blue', 'dragon_black', 'wyvern', 'wyvern_rider', 'wyvern_rider_mount', 'u_skel_dragon', 'beast_chimera', 'elf_roc', 'beast_eagle', 'elf_eagleknight', 'elf_hawkrider', 'cel_phoenix']);
  const UPRIGHT = new Set(['cel_deva', 'cel_planetar', 'cel_solar', 'cel_lightwarden', 'dm_imp', 'dm_horned', 'dm_pitfiend', 'dm_balor', 'wyrmsworn', 'hermit_dk']);
  const src = (S) => { const f = S && S.fly && S.fly[0], q = f && f._src; return q && q.pose.wing ? q : null; };
  const has = (S) => { const q = src(S); return !!q && (LEVEL.has(q.key) || UPRIGHT.has(q.key)); }, up = (S) => { const q = src(S); return !!q && UPRIGHT.has(q.key); };
  // (the painter says where the trunk is: tr: [top, foot] px from the feet, legL: its legs)
  const lift = (S) => { const p = has(S) && S.walk[0].tr, q = p && S.fly[0].tr; return q ? Math.max(0, Math.round((p[0] + p[1] - q[0] - q[1]) / 2)) : 0; };
  const leg = (S) => (has(S) && S.fly[0].legL) || 0;
  const reach = (S) => (!S.fly ? [] : !has(S) ? S.fly : [1, 0, -1].map((W) => G.Eight.frame(src(S).key, src(S).tier, 'e', { fly: 1, W, D: 0, L: 0, unarmed: false })).filter(Boolean));
  G.Wings = { has, up, lift, leg, reach, UPRIGHT, LEVEL };
})();
