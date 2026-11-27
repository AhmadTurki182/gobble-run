# Gobble Run — The Great Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/AhmadTurki182/gobble-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/AhmadTurki182/gobble-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Run** — a turkey escape game for make.fun's "Make the best turkey escape game" bounty ($250, top 20 share). The farmer wants you for Thanksgiving dinner: run from the farmyard, through the barn, out of the kitchen, and reach the forest gate at 1000 metres to escape.

Competition: [Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01) — an AI judge compares games two at a time by their screenshots and a source outline; the more often it picks a game, the higher it ranks.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, plain static files.

**Controls:** ← → (or A/D) to steer, SPACE / ↑ / W / click to jump, SPACE again mid-air for a double jump, ↓ / S to duck under the swinging carving knife, P to pause, M to mute, R or click to run again after the end screen.

## The game

- **Three stages, one run:** Farmyard (hay bales, fences, falling knives), Barn (rolling pumpkins, swinging knives), Kitchen (hot ovens, faster knives). The pace and the hazard density grow as you run.
- **The farmer chases you:** every stumble brings him closer — the farmer meter on the left shows how near he is. Three hits, or the farmer catching up, ends the run caught.
- **Score:** distance plus corn (25 each, combos multiply them) and rare golden cobs (100). Jump the high corn, run through the low corn.
- **Screens:** title, a run in play with a HUD (score, distance and stage progress, lives, farmer meter), and an end screen for caught or escaped with a restart.
- **Sound:** all effects are synthesised with the Web Audio API (gobble, jump, pickup, crash, escape fanfare) — no audio files.
- **Art:** all drawn in code on a canvas — the turkey, the farmer, the barn, the ovens and the autumn farm. No images are loaded.

## Screenshots

1. `1-start.jpg` — title screen over the farm.
2. `2-play.jpg` — a run through the farmyard with the HUD.
3. `3-kitchen.jpg` — the kitchen stage: ovens and knives.
4. `4-end.jpg` — caught by the farmer, with the restart.

## File layout

- `game/index.html` — the page: one canvas, one module script.
- `game/src/config.js` — every tuning number and colour.
- `game/src/random.js` — the seeded random generator (same seed, same game).
- `game/src/world.js` — the turkey, the farmer, the hazards, the corn, the stages.
- `game/src/render.js` — all the drawing: farm, turkey, farmer, hazards, HUD, screens.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/audio.js` — synthesised sound effects.
- `game/src/shots.js` — the screenshot scenes (`?shot=start|play|kitchen|end`).
- `game/src/main.js` — boot and the one loop.
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`.
