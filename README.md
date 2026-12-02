# Garden Bloom 🌷

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js 22](https://img.shields.io/badge/Node.js-22-green.svg)](https://nodejs.org)
[![No dependencies](https://img.shields.io/badge/dependencies-none-blue.svg)](package.json)
[![make.fun entry](https://img.shields.io/badge/make.fun-best--gardening--game-orange.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete gardening game that plays offline in a desktop browser from its
own files — no libraries, no network requests, no build step.

## The game

Grow a garden through **four seasons and 20 days**. Plant seeds, water the
beds, and harvest at the right moment — while the weather, pests and the
season's star crop keep changing the best move.

- **6 crops on different schedules** — Radish (1 day) to Pumpkin (4 days),
  each with its own look at every growth stage
- **Water and soil carry between days** — crops only grow at dawn if their
  bed is wet; rain waters for free, sun dries the soil out
- **A real choice every day** — the season's star crop pays double, so what
  you plant now depends on what the season rewards
- **Combos** — harvest the same crop in a row to build a multiplier, up to 2×
- **Pests, withering and golden seeds** — aphids stop growth until hoed,
  ripe crops wither if left too long, golden seeds pay 3×
- **Shop upgrades** — a big watering can, a sprinkler, fertilizer
- **Day summary with shop, season changes, pause, and a graded finale**
  (S/A/B/C/D) after day 20 — press R for an instant restart
- **Juice** — particles, floating coin text, and synthesized WebAudio
  sound effects plus a gentle music loop (M to mute)

## Controls

| Input | Action |
| --- | --- |
| Mouse | Click a seed or tool, then click a bed |
| `1`–`6` | Select a seed |
| `Q` / `E` / `X` / `F` | Watering can / harvest glove / hoe / fertilizer |
| `Space` | End the day |
| `P` / `Esc` | Pause |
| `M` | Mute |
| `R` | Restart (on the finale screen) |

## Play it

```sh
# serve game/ with any static server, then open it in a desktop browser
python3 -m http.server --directory game 8080
# -> http://localhost:8080/
```

Screenshots are staged renders of the game's own code:

```sh
# ?shot=cover|plant|harvest|season&seed=1 stages a fixed scene
http://localhost:8080/?shot=cover&seed=1
```

## Layout

```
main.ts            the make.fun entry program (Node 22, stdlib only)
vendor/            makefun-game.ts, the kit's dossier library (unchanged)
game/
  index.html       the page: one canvas, no external files
  src/
    config.js      crops, seasons, weather, tuning, layout geometry
    state.js       every rule: planting, watering, harvest, days, shop, score
    weather.js     the 20-day forecast and season calendar
    render.js      all drawing: garden, HUD, sidebar, overlays, cursor
    input.js       mouse + keyboard -> game actions
    audio.js       synthesized WebAudio SFX and music (no audio files)
    particles.js   particles and floating score text
    shots.js       staged scenes for the screenshots
    main.js        bootstrap, frame loop, test hook
screenshots/      1-cover.jpg, 2-plant.jpg, 3-harvest.jpg, 4-season.jpg
```

## Entry

Built for make.fun's **best-gardening-game-20261201-2200** bounty
("Make the best gardening game"). `main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
kit's `buildDossier`.

## License

MIT — see [LICENSE](LICENSE).
