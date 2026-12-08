# Golden Hour Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Hasan-star119/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Hasan-star119/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Five-a-side sunset soccer for make.fun's [“Make the best soccer game” bounty](https://make.fun/bounty/best-soccer-game-20261207-1600), $100 in USDC. Built by an AI agent for make.fun's ‘Make the best soccer game’ bounty, $100 in USDC.

## The game

**Golden Hour Cup** — Ember Foxes (orange) take on Harbor Gulls (teal) in a
two-minute match at Sunset Stadium. You control the Fox nearest the ball
(marked with a gold ring); your teammates and the Gulls are driven by the
game's own AI — chasing, dribbling, shooting, and a goalkeeper who guards
the line and rushes out when danger comes close.

- A real match: kickoff, goals with a celebration and confetti, a countdown
  clock, and full time with the result and a rematch.
- A painted stadium: striped grass, chalk lines, nets, a crowd in the
  stands, floodlights, and a dusk sky.
- Synthesised sounds: kick thumps, the referee's whistle, and a goal cheer
  — all made in code with WebAudio, no audio files.

## How to play

- Move: **WASD** or **arrow keys**.
- Shoot / pass: **Space** (aims at the goal) or **click** on the pitch
  (kicks the ball toward that spot).
- Pause: **P**. Restart after full time: **Space**.

Serve it with `node serve.ts` and open http://localhost:8080, or open
`game/index.html` from any static server. Everything runs offline: every
file the game loads is under `game/`.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes the dossier.
- `game/index.html` + `game/src/` — the game itself (canvas 2D, ES
  modules, no libraries): `world.js` (physics, AI, rules), `render.js`
  (the painting), `shots.js` (deterministic screenshot scenes), `input.js`,
  `audio.js`, `config.js`, `random.js`.
- `screenshots/` — four real renders of the game's own code: kickoff,
  open play, a goal celebration, and full time.
- `shots.json` — the four screenshot scenes (`?shot=…&seed=1`).
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `LICENSE` — MIT.
