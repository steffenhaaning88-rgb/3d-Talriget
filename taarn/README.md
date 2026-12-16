# Tal-Rigets Helte: Tårnforsvaret

A Danish tower-defense math game for 2nd–4th grade (2.–4. klasse). It is spin-off **C** of *Tal-Rigets Helte 3D* and uses the same math engine, the same 30 zones and the same monsters, bosses and hero models.

## How it plays

- Monsters march along a path from a portal to the hero's castle. Every zone uses one of five path layouts.
- **Correct answers earn gold.** Each one gives 10 gold, plus a bonus for answers in a row. Every 5th problem is a 💰 **Guldopgave** (a harder problem) worth 35 gold. Defeated monsters also drop a little gold.
- Click a stone pad to build one of four towers:
  - 🏹 Pile-tårn (fast)
  - 🔮 Magi-tårn (area damage)
  - ❄️ Is-tårn (slows monsters)
  - 🔥 Drage-kanon (slow, big hits)
- Click a tower to upgrade or sell it.
  - **Upgrading requires a 🔧 Mester-opgave**, a harder problem. It works like enchanting in the original game: if you answer wrong, no gold is spent.
- **5 correct in a row** calls down the ⚡ Tal-lyn, which strikes every monster on the field.
- You start each wave yourself, so there is always time to build and to earn gold by answering problems first. ⏩ doubles the speed.
- Each zone has 7 waves plus a boss wave. You get 1–3 stars depending on how many castle lives are left. Coins buy permanent upgrades: starting gold, extra gold per answer, stronger towers, more lives and a stronger Tal-lyn.
- Each class has its own bonus:
  - Ridder: 3 extra lives.
  - Troldmand: magic towers +25 %.
  - Bueskytte: arrow towers fire 25 % faster.
- On a phone held upright, the map turns so that it fills the screen.

## Shared with the 3D game

If the 3D game is hosted on the same site (for example in a subfolder of the `3d-talriget` repo, or in another repo under the same `username.github.io`), the title screen offers to play as the hero from the 3D adventure. Progress in this game is saved separately (`talriget_taarn_v1`).

## Deploying to GitHub Pages

1. Create a new repository, for example `talriget-taarn`, and upload the contents of this folder. `index.html` must be at the top level.
2. Go to **Settings → Pages**. Choose **Deploy from a branch**, then `main` and `/ (root)`.
3. The game will be live at `https://<username>.github.io/talriget-taarn/` after about a minute.

There is no build step. If you change a file, bump `CACHE` in `sw.js`.

## Code layout

| File | What it does |
|---|---|
| `js/mathgen.js`, `js/gamedata.js` | Math engine and game data from the original game (unchanged) |
| `js/core.js`, `js/gfx.js`, `js/data.js`, `js/models_ext.js`, `js/models.js` | Shared with the 3D game (unchanged) |
| `js/common.js` | Shared by both spin-offs: heroes, zone map, upgrades, statistics, settings, the quiz panel and the main loop |
| `js/taarn.js` | This game: map and path, towers, shots, waves, boss, menus |
