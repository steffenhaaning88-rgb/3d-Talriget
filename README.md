# Tal-Rigets Helte 3D

A Danish 3D math adventure for 2nd–4th grade (2.–4. klasse). It is a 3D remake of the 2D game *Tal-Rigets Helte*, and it uses the same math engine, the same monster stats and the same save format.

## Deploying to GitHub Pages

1. Put the contents of this folder at the root of a GitHub repository (`index.html` must be at the top level).
2. Go to **Settings → Pages**. Choose **Deploy from a branch**, then `main` and `/ (root)`.
3. The game will be live at `https://<username>.github.io/<repo>/` after about a minute.

The game has no build step and no dependencies to install. Three.js r128 loads from cdnjs/jsdelivr. After the first visit, a service worker (`sw.js`) keeps the game working offline.

**Testing locally:** you can open `index.html` directly from disk. You can also run `python3 -m http.server` in this folder and open http://localhost:8000.

## What's in the game

- **30 zones**, each with its own biome, look and props. They run from Grønningen and Dragebjerget through desert, ice, swamp, lagoon, crystal caves, the sky citadel, the star fortress, the sunflower meadow, windmill canals, a viking beach, castle ruins, a bamboo jungle, a carnival, copper mines, moon dunes, Candy Land, a robot factory, the northern lights, the deep sea and the rainbow bridge, up to Tal-Rigets Tinde.
- **91 monsters and 30 bosses.** All of them use the original game's stats. Each boss's math focus decides what kind of problems it asks: tables, minus with missing numbers, decimals, order of operations, equations and so on.
- **Every zone has a camp.** The campfire restores full HP. Købmand Mynte sells gear and does enchanting. A wanderer gives a three-chapter zone quest.
- **Enchanting (Fortryllelse)** works as in the original:
  - Each step gives +12 %.
  - Each step costs gold plus materials dropped in the zones.
  - You must solve a math problem to enchant. A wrong answer costs nothing.
  - The highest enchant level goes up as you unlock new zones.
- **Gear tiers w0–w11 and s0–s11.** Tier 8 and above unlock with zone progress.
- **The story** has three endings:
  - Zone 3: the Tal-Krystaller.
  - Zone 10: Kejser Uendelig.
  - Zone 30: Tal-Titanen Nulpunkt, whose shield needs 3 correct answers in a row.
- **Saves** are kept in the browser automatically. You can also export them to a file. Files from the 2D game can be loaded, including level, gold, gear, enchant levels, materials and statistics.

## Code layout (plain scripts, loaded in order)

| File | What it does |
|---|---|
| `js/mathgen.js` | The original game's problem generator (unchanged) |
| `js/gamedata.js` | Zones, monsters, gear and materials taken from the original game |
| `js/core.js` | Utilities, saves, weekly report, renderer, sky, particles, collision |
| `js/gfx.js` | Post-processing, bloom, wind/water shaders, textures |
| `js/data.js` | Classes, biome presets, zone list, enchanting, zone quests |
| `js/models_ext.js` / `js/models.js` | Hero, NPC and monster models |
| `js/world.js` | Terrain, arena, portals, chests, the three classic zones |
| `js/biomes.js` | Biomes and themed props for zones 4–30, camps, sky effects |
| `js/battle.js` | Battles, quizzes, rewards |
| `js/game.js` | Controls, camera, NPCs, shop, map, Heltebog, HUD, main loop |

If you change any JS file, bump `CACHE` in `sw.js` (for example to `tal-riget-3d-v2`) so that players get the new version.

## More games in this repo

- **Monsterstormen** (`storm/`): a wave-shooter where every correct answer fires at the monsters. Live at `https://<username>.github.io/3d-talriget/storm/`.
- **Tårnforsvaret** (`taarn/`): a tower defense where correct answers earn gold for towers. Live at `https://<username>.github.io/3d-talriget/taarn/`.

Both use the same math engine, zones and monsters as the 3D game, and they can pick up the hero from the 3D save. Each folder has its own README.
