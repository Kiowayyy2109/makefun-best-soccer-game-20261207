[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Kiowayyy2109/makefun-best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Kiowayyy2109/makefun-best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Rooftop Derby

A make.fun competition entry: an original five-a-side soccer game that runs
in a desktop browser from static files, with no build step and no network
request. Harbor Reds (yours) against Metro Blues, two minutes on the clock,
winner takes the roof.

The game is complete in its screenshots: a marked pitch with two goals and
nets, two readable kits, a ball that rises when it is struck hard, a
scoreboard and a match clock, throw-ins, corners and goal kicks, keepers who
dive and parry, stamina that fades a tired sprint, a crowd in club colours
that bounces when the ball crosses the line — and a final whistle, after
which the match can be played again.

## Play it

Serve `game/` with any static file server and open `game/index.html` in
desktop Chrome:

```sh
python3 -m http.server --directory game 8080
# open http://localhost:8080
```

- **Move:** WASD or arrow keys · **Pass:** J · **Shoot:** K or mouse click
- **Sprint:** Shift (watch the stamina bar) · **Switch player:** L
- The mouse aims: passes and shots steer toward the pointer.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored builder.
- `game/index.html` + `game/style.css` — the page.
- `game/src/` — the game, one job per file: `config.js` (the numbers),
  `input.js` (keyboard and mouse), `audio.js` (synthesized whistle, kicks
  and crowd), `pitch.js` (grass, markings, goals), `players.js` (movement
  and stamina), `ball.js` (the ball, its loft, goals and restarts),
  `ai.js` (pressing, passing, shooting, the keepers), `match.js` (the
  state machine, the clock, the human's hands), `crowd.js` (the stands and
  the confetti), `render.js` (everything drawn), `shots.js` (the posed
  scenes the screenshots were taken from), `main.js` (the boot and loop).
- `screenshots/` — four renders of the game itself: kickoff, an attack, a
  goal, and the full-time screen.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=8b9bbsfs&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
