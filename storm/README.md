# Tal-Rigets Helte: Monsterstormen

A Danish wave-shooter math game for 2nd–4th grade (2.–4. klasse). It is spin-off **B** of *Tal-Rigets Helte 3D* and uses the same math engine, the same 30 zones and the same monsters, bosses and hero models.

## How it plays

- The hero stands in the middle of the arena and guards Regnestavens magic barrier. Monsters walk in from four portals.
- **Every correct answer fires an attack** at the monster that is closest to the barrier.
  - 3 correct in a row gives an extra shot, and 6 in a row gives another one.
  - Every 4th problem is a ⭐ **Kraftopgave** (a harder problem). If you get it right, a super attack hits **all** monsters.
- If you answer when no monsters are on the field, the shot is saved as a 💎 crystal and fires automatically later.
- A wrong answer shows the correct answer, the column layout and a tip. The game slows down while you read it.
- Each zone has 6 waves plus a boss wave with the zone's boss. Every boss asks problems from its own math focus, just like in the 3D game.
- You get 1–3 stars depending on how much of the barrier is left. Coins buy permanent upgrades: damage, extra shots, more hearts, crystals and more frequent super attacks.
- Each class has its own bonus:
  - Ridder: 2 extra hearts.
  - Troldmand: double super-attack damage.
  - Bueskytte: one extra arrow on every shot.
- The settings include a monster speed option (*Roligt / Normalt / Hurtigt*) for younger children.

## Shared with the 3D game

If the 3D game is hosted on the same site (for example in a subfolder of the `3d-talriget` repo, or in another repo under the same `username.github.io`), the title screen offers to play as the hero from the 3D adventure. That hero keeps their name, class, grade and answer mode. Progress in this game is saved separately (`talriget_storm_v1`), so the 3D save is never changed.

## Deploying to GitHub Pages

1. Create a new repository, for example `talriget-storm`, and upload the contents of this folder. `index.html` must be at the top level.
2. Go to **Settings → Pages**. Choose **Deploy from a branch**, then `main` and `/ (root)`.
3. The game will be live at `https://<username>.github.io/talriget-storm/` after about a minute.

There is no build step. Three.js r128 loads from cdnjs/jsdelivr, and `sw.js` makes the game work offline after the first visit. If you change a file, bump `CACHE` in `sw.js`.

## Code layout

| File | What it does |
|---|---|
| `js/mathgen.js`, `js/gamedata.js` | Math engine and game data from the original game (unchanged) |
| `js/core.js`, `js/gfx.js`, `js/data.js`, `js/models_ext.js`, `js/models.js` | Shared with the 3D game: renderer, sound, effects, zones and models (unchanged) |
| `js/common.js` | Shared by both spin-offs: heroes, zone map, upgrades, statistics, settings, the quiz panel and the main loop |
| `js/storm.js` | This game: arena, waves, shots, boss, HUD |
