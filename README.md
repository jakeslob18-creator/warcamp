# Warcamp prototype
 
Open `index.html` in a browser, or serve this folder (`python3 -m http.server`) and visit it.
There's no build step and no dependencies. It runs on desktop and mobile (touch), and landscape is recommended.

- `js/data.js`: units, spells, relics, rarities, biomes. **Tune balance here.**
- `js/art.js`: procedural pixel-art sprites (shapes → hard alpha → rim light/shade → outline)
- `js/terrain.js`: destructible ground (trampling, fire spread, blood, craters, trees)
- `js/battle.js`: combat AI (kiting, flyers, thrown weapons, rogues, abilities)
- `js/fx.js`: particles, gore physics and battle rendering
- `js/core.js`: screen scaling, mouse/touch input, text, buttons, card drawing, synth sound
- `js/run.js`: run state, economy, shop, map and enemy generation, saving
- `js/ui.js`, `js/scenes.js`: screens (title, packs, map, events, deploy/battle, shop)

Runs save to the browser's localStorage, so **Continue** resumes a run.

## Install on Android as an app (PWA)
The game is a Progressive Web App: `manifest.webmanifest`, offline support in `sw.js`, and icons in `icons/`.
Chrome can only install it from an **https** web address, so host this folder somewhere first:
1. **GitHub Pages:** new repo → upload everything in this folder → Settings → Pages → deploy from `main`, root folder.
2. Open `https://<you>.github.io/<repo>/` in Chrome on Android → tap **Install app** on the title screen (or **⋮ → Install app**).
3. It opens fullscreen in landscape with its own icon, and plays offline after the first launch.

To update, re-upload the files and bump `VERSION` in `sw.js`. The installed app updates the next time it opens online.
 
