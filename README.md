# Saltmere Crossing

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/muherilobak-web/saltmere-crossing-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/muherilobak-web/saltmere-crossing-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

**Saltmere Crossing** is an original open-world courier game in the browser: a hand-drawn
coastal valley (2600 × 1900 world units) you cross on foot or by horse cart, following a
golden route between nine named landmarks — Saltmere Village, Gull Dock, Pell Windmill,
the Ruined Watchtower, Widow's Falls, Lantern Market, Amber Fields, the Cart Stable and
the Saltmere Lighthouse. Five deliveries carry you from morning to a dusk-lit lighthouse,
while a live minimap, a full valley map, wandering villagers, twelve hidden salt stars and
a synthesised soundscape reward every detour. Entered in the
[make.fun "best open world game" bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).

## How to play

Open `game/index.html` through any static server (`node serve.ts`, then
http://localhost:8080) in desktop Chrome. No network, no build step, no libraries —
plain Canvas 2D and WebAudio, all hand-rolled.

- **WASD / arrow keys** — move (weighted acceleration and turning)
- **Shift** — sprint, draining stamina
- **E** — talk, collect and deliver parcels, hitch or leave the horse cart
- **M / Tab** — open the full valley map (landmarks, roads, route)
- **Mouse click** — drop a waypoint (white route); **C** clears it
- **Mouse wheel** — zoom the camera
- **P / Esc** — pause · **U** — mute · **R** — restart

The cart is far faster on dirt roads and bridges than across fields, deep water and
buildings block your path, and the sun slides west with every delivery until the
lighthouse lamp wakes at dusk. Finish all five deliveries for the crossing-complete
scorecard: time, distance, coins, salt stars and landmarks discovered.

## Layout

- `game/` — the static game (`index.html` + one-job modules in `game/src/`)
- `screenshots/` — four real renders of the game (cover, map, cart bridge, dusk)
- `main.ts` — hand-in: copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `serve.ts` — tiny local static server
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
