// Offline support for the installed app. Bump VERSION whenever game files change.
const VERSION = 'warcamp-v0.9.259';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/eyes.js', 'js/data.js', 'js/art.js', 'js/lands.js', 'js/lands/snow.js', 'js/lands/ash.js', 'js/lands/cobble.js', 'js/lands/ice.js', 'js/lands/magma.js', 'js/lands/styx.js', 'js/lands/hell.js', 'js/lands/throne.js', 'js/terrain.js', 'js/scenery.js', 'js/scenery_castle.js', 'js/lairs.js', 'js/lairs_mire.js', 'js/lairs_sky.js', 'js/lairs_wild.js', 'js/lairs_ruin.js', 'js/lairs_basilisk.js', 'js/lairs_den.js', 'js/fx.js', 'js/ragdoll.js', 'js/deaths.js', 'js/rising.js', 'js/wings.js', 'js/motion.js', 'js/moves.js', 'js/gait.js', 'js/castfx.js', 'js/battle.js', 'js/props.js', 'js/tornado.js', 'js/sound.js', 'js/core.js', 'js/pixfont.js', 'js/teamsize.js', 'js/pixframe.js', 'js/cards.js', 'js/emblem.js', 'js/skin.js', 'js/title.js', 'js/music.js', 'js/backs.js', 'js/titleart.js', 'js/packart.js', 'js/mapart_lands.js', 'js/mapart.js', 'js/units/goblins.js', 'js/units/humans.js', 'js/units/dragons.js', 'js/units/hydracoil.js', 'js/units/beasts.js', 'js/units/giants.js', 'js/units/undead.js', 'js/units/demons.js', 'js/watcher.js', 'js/units/celestial.js', 'js/units/orcs.js', 'js/units/elves2.js', 'js/units/elfhorse.js', 'js/units/rangerhawk.js', 'js/units/casters.js', 'js/units/sea.js', 'js/units/styx_pirates.js', 'js/units/siren.js', 'js/units/styx_turtle.js', 'js/finalboss.js', 'js/winbreak.js', 'js/winscenes.js', 'js/units/miasmar.js', 'js/units/wyrmfiend.js', 'js/units/wyrmsworn.js', 'js/units/hermit.js', 'js/units/facetaker.js', 'js/units/soulmonger.js', 'js/units/basilisk.js', 'js/units/moonstag.js', 'js/units/thornmother.js', 'js/units/undefeated.js', 'js/units/bonecolossus.js', 'js/units/dawnwyrm.js', 'js/units/primordial.js', 'js/units/fourarm.js', 'js/units/drakebrute.js', 'js/units/finalboss2.js', 'js/units/finalboss3.js', 'js/units/omvara.js', 'js/units/spiderqueen.js', 'js/units/econ.js', 'js/units/plants.js', 'js/units/plants2.js', 'js/units/plants3.js', 'js/reach.js', 'js/balance.js', 'js/spells.js', 'js/spellfx.js', 'js/spells_venom.js', 'js/spells_storm.js', 'js/run.js', 'js/traitor.js', 'js/bosswaves.js', 'js/ui.js', 'js/voice.js', 'js/flavor.js', 'js/relics.js', 'js/runend.js', 'js/meld.js', 'js/story.js', 'js/guide.js', 'js/pet.js', 'js/spar.js', 'js/menu.js', 'js/records.js', 'js/slowlog.js', 'js/sandbox.js', 'js/scenes.js', 'js/eventart.js', 'js/eventlands.js', 'js/eventart_folk.js', 'js/eventart_gob.js', 'js/eventart_trick.js', 'js/eventart_dwarf.js', 'js/eventart_trader.js', 'js/eventart_b.js', 'js/events.js', 'js/eventart_a.js', 'js/eventart_healer.js', 'js/eventart_holy.js', 'js/eventart_roads.js', 'js/eventart_plague.js', 'js/eventart_wilds.js', 'js/eventart_cache.js', 'js/eventwords.js', 'js/bush.js', 'js/orcdice.js', 'js/mimic.js', 'js/treasure.js', 'js/critters.js', 'js/eight/styx_pirates.js', 'js/colorsafe.js', 'js/bossnode.js', 'js/replay.js', 'js/resume.js', 'js/hyart.js', 'js/eight.js', 'js/wounds.js', 'js/eight/folk3.js', 'js/eight/folk2.js', 'js/eight/beasts.js', 'js/eight/demons.js', 'js/eight/graves.js', 'js/eight/winged.js', 'js/eight/plumage8.js', 'js/eight/drakes.js', 'js/eight/brutes.js', 'js/eight/constructs.js', 'js/eight/siegemech.js', 'js/eight/bosses.js', 'js/eight/miasmar.js', 'js/eight/wyrmfiend.js', 'js/eight/wyrmsworn.js', 'js/eight/hermit.js', 'js/eight/dawnwyrm.js', 'js/eight/primordial.js', 'js/eight/omvara.js', 'js/eight/fourarm.js', 'js/eight/drakebrute.js', 'js/eight/plants.js', 'js/eight/plants2.js', 'js/eight/plants3.js', 'js/eight/oddities.js', 'js/eight/styx_turtle.js', 'js/eight/gallowsquid.js', 'js/eight/mindspinner.js', 'js/eight/skullhermits.js', 'js/eight/pallbearer.js', 'js/eight/facetaker.js', 'js/eight/hellfarrier.js', 'js/eight/soulmonger.js', 'js/eight/basilisk.js', 'js/eight/broodwyrm.js', 'js/eight/moonstag.js', 'js/eight/thornmother.js', 'js/eight/undefeated.js', 'js/eight/bonecolossus.js', 'js/eight/siren.js', 'js/moves/humans.js', 'js/moves/elves.js', 'js/moves/goblins.js', 'js/moves/orcs.js', 'js/moves/undead.js', 'js/moves/giants.js', 'js/moves/constructs.js', 'js/moves/beasts.js', 'js/moves/demons.js', 'js/moves/angels.js', 'js/sea_styxship.js', 'js/moves/aberrations.js', 'js/moves/plants.js', 'js/moves/dragons.js', 'js/moves/finals.js', 'js/moves/foes.js', 'js/moves/summons.js', 'js/ambush.js', 'js/sea.js', 'js/sirens.js', 'js/sea_styxfish.js', 'js/fortchest.js', 'js/bounty.js', 'js/easel.js'];

// (scripts are cached under the exact ?v= URLs index.html asks for, so even the first launch after an update is served
// from the cache; the offline fallback below matches them without the query too)
const V = VERSION.replace('warcamp-v', '');
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => (/^js\//.test(f) ? f + '?v=' + V : f)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Game files: network first (so updates arrive), cache as fallback when offline. Fonts: cache first.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname.includes('fonts.g')) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, cp)); return r; })));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('/version.txt')) return; // always straight from the network
  // Versioned game files (js/...?v=0.9.x): a given ?v= URL never changes, so once fetched it is served straight from the
  // cache, with no network round trip at launch (index.html, which names the versions, is still revalidated below)
  if (url.searchParams.has('v')) {
    // (one that fails is asked for twice more. Never a file of another version in its place: old and new parts don't fit together)
    const ask = (n) => fetch(e.request).then((r) => { if (r.status >= 500 && n) throw new Error('again'); return r; }).catch((err) => { if (!n) throw err; return new Promise((q) => setTimeout(q, 1500 / n)).then(() => ask(n - 1)); });
    e.respondWith(caches.open(VERSION).then((c) => c.match(e.request).then((hit) => hit || ask(2).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })))
      .catch(() => caches.match(e.request).then((hit) => hit || Response.error())));
    return;
  }
  // revalidate with the server every time (GitHub Pages lets browsers cache files for 10 minutes otherwise)
  const fresh = new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' });
  e.respondWith(fetch(fresh).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
