[![Make.fun competition](https://make.fun/badge/competition/best-point-and-click-game-20261206-2000)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Make.fun rank](https://make.fun/badge/rank/alejandroerros-code/best-point-and-click-game-20261206-2000)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Make.fun reward](https://make.fun/badge/reward/best-point-and-click-game-20261206-2000)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

# The Keeper's Lamp

A point-and-click tale in one room, built for make.fun's
[Make the best point and click game](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
bounty ($100 in USDC).

Mara keeps the light. Tonight the storm comes early, and the great lamp is dark.
Walk the lamp room, talk to the gull, find the brass key, fill the lamp with oil,
strike a match — and light the lamp before the storm swallows the shore.

## How to play

- **Mouse:** click a glowing spot to walk over and use it. Click an item in the
  satchel, then a spot, to use it there.
- **Keyboard:** arrow keys (or A/D) walk Mara, Tab chooses a spot, Enter uses it,
  Esc pauses.
- **Goal:** light the great lamp. The logbook holds the old keeper's hint:
  "Lamp drinks before it burns. Oil first, then flame."

## Play it

Open `game/index.html` in a desktop browser — no build step, no network, just
static files. Or serve it locally: `node serve.ts` is not included; any static
server works, e.g. `python3 -m http.server --directory game 8080`.

## What is in here

- `game/` — the game itself: `index.html` and its ES modules under `src/`
  (`config`, `world`, `render`, `input`, `sound`, `shots`, `main`), plain canvas
  art drawn in code, no assets borrowed from anywhere.
- `screenshots/` — three real renders of the game running in a browser.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the kit's vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.
