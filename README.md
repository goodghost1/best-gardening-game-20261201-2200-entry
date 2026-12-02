# best-gardening-game-20261201-2200-entry

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/goodghost1/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/goodghost1/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

SUNNYBROOK HARVEST — Mira's 30 days, 6 crops, 3 seasons, 1 Autumn Fair: plant, water and harvest 60 kg before the Fair, with a watering can that only holds 10 splashes a day.

Mira has one season to win the Autumn Fair. Six beds, four plots each, six crops that pay off on different schedules — quick lettuce in 3 days, heavy pumpkins in 9 — across Spring, Summer and Autumn, each season favouring two crops at 1.5x market value. Rain waters for free, storms bruise ripe crops, aphids eat a day of growth, weeds choke empty plots, and the can runs dry. Plant the favourites, sell at the right market, and bring 60 kg to the Fair for the Gold Ribbon.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network at runtime: plain static files under `game/`.

## Systems

- **6 crops, 5 growth stages** — seed, sprout, leafy, flowering, ripe — each with its own grow time, water need, yield and market price.
- **Water that carries between days** — a plot grows only on days it was watered; two dry days wilt it, and a drink revives it.
- **Season calendar** — 30 days across Spring, Summer and Autumn on screen, with a 3-day weather forecast (sunny, rain, cloudy, storm).
- **Seed and harvest inventories** — a seed pouch with counts and prices, a harvest basket priced live at the market, and a seed shop.
- **Fair goals checklist** — 60 kg, all 24 plots planted, 10 harvests, 30 waterings, 5 pests cleared.
- **Pests and weeds** — aphids on leafy crops, weeds on empty plots, cleared with the bug spray.
- **The Autumn Fair** — Day 30 ends with a ribbon (Gold / Silver / Bronze / Green Thumb) and a full tally.

## Controls

- Mouse: click a plot to use the selected tool; click seeds, tools and buttons in the panels.
- `1`-`6`: select a seed. `W` watering can, `T` trowel, `H` basket, `S` bug spray, `Tab` cycles tools.
- `R` refill the can, `B` seed shop, `V` sell the basket, `Space` end the day, `Enter` play again at the Fair.

## Screenshots

Four real renders of the game's own code (`shots.json` stages each one by playing the real rules forward from a seed):

1. `1-cover.jpg` — Autumn Day 27: every bed full at mixed stages, Mira watering with the can, basket at 12 kg, Fair goal 60.5/60 kg.
2. `2-planting.jpg` — Spring Day 3: the seed shop open, beds half sown.
3. `3-summer.jpg` — Summer Day 14: harvest rush, ripe pumpkins, aphids on the lettuce.
4. `4-fair.jpg` — the Autumn Fair: Gold Ribbon, 86.5 kg, full tally.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` + `game/src/` — the game: `config.js` (numbers), `random.js` (seeded rolls), `crops.js` (stages, seasons, market), `world.js` (garden state and rules), `render.js` (all drawing), `input.js` (mouse and keys), `audio.js` (synthesised blips), `shots.js` (screenshot staging), `main.js` (boot and loop).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a tiny static server for local play.
