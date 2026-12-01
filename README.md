[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Kikuk00/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Kikuk00/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Wispkeeper — Ember Harvest

A complete, original HTML5 arcade game. You are a little lantern wisp in a dark violet night. Gather the star embers, dodge the gloom motes — and dash **through** a mote to smash it for +50, if you dare: mistime the dash and the touch costs a life.

## How to play

- **Move:** `W` `A` `S` `D` or arrow keys — or hold the **mouse** and the wisp drifts toward the cursor.
- **Dash:** `Space` or **click** — a short burst that smashes any mote it passes through. 1.1 s cooldown, shown bottom-right.
- **Pause:** `P`, **restart:** `R`, **mute:** `M`.

**Scoring pays for risk.** A shard is worth 10 points times your combo (up to ×5); the combo climbs with every ember gathered inside 3 seconds. A dash-smash is worth 50. Clearing a 30-second wave pays 100 × the wave number. Three lives; a hit costs one and gives 2 seconds of protection.

**The night escalates.** Each wave spawns motes faster and quicker, and mixes in new kinds: **drifters** wander, **chasers** (red eyes) bend toward you from wave 2, **splitters** burst into two small motes when smashed from wave 3. Survive, keep the combo alive, and smash when the field is crowded.

## How to run

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — every file the game loads lives under `game/`, all art is drawn in code and all sound is synthesised with WebAudio.

Screenshots are deterministic scenes of the real game (`?shot=play|dash|start|over&seed=7`, see `shots.json`).

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Files

- `game/index.html` — the page: one canvas, one module script.
- `game/src/config.js` — every tunable number (speeds, dash, scoring, waves, palette).
- `game/src/random.js` — seeded RNG, so the starfield and shot scenes are identical every load.
- `game/src/input.js` — keyboard and mouse, both steering the same wisp.
- `game/src/audio.js` — synthesised collect chime, dash whoosh, hit thud, wave fanfare.
- `game/src/entities.js` — the wisp, gloom motes, star embers and sparks, and their movement.
- `game/src/waves.js` — the wave director: spawn rates, kind mix, escalation, clear bonus.
- `game/src/render.js` — night sky, embers, motes, wisp and particles, all drawn in code.
- `game/src/hud.js` — score top centre, lives top left, wave top right, title / pause / game-over screens.
- `game/src/game.js` — title / playing / paused / over, score and combo, lives, collisions, dash.
- `game/src/shots.js` — deterministic screenshot scenes.
- `game/src/main.js` — boot, resize, fixed-step loop.
