# Ember Court — Duel of the Four Courts

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/layerport/best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/layerport/best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

**Ember Court** is an original card duelling game, built for the
[make.fun bounty "Make the best card game"](https://make.fun/bounty/best-card-game-20261218-0000).
Four courts sit at one table — Ember, Tide, Thorn and Stone — and you duel a
rival who tells you what it plans to do next, so every hand is a decision:
answer a big strike with a guard, or race it while it heals.

## Play it

No build step, no network, no downloads. Serve `game/` with any static
server, or run the included one:

```sh
node serve.ts
# open http://localhost:8080
```

## The game

- **24 cards, 4 courts.** Each court is told apart by colour *and* shape:
  Ember is a red triangle, Tide a blue circle, Thorn a green diamond, Stone
  a gold square.
- **Three combos.** Chain the same court twice for +2, strike from behind a
  shield for +2 (Bulwark), and let a Tide card discount the next Tide card
  (Flow).
- **A readable rival.** The AI announces its intent at the start of your
  turn — "Strike 9", "Guard 8", "Heal 5" — scored from the same rules it
  plays by, so the banner never lies about the shape of the coming turn.
- **Score is damage.** Every point of damage you deal is a point; a win
  banks +50. First to 0 life loses.
- **Four rivals**, each with its own taunt, and a title screen, a live duel
  log, damage floaters, and a confetti win screen.

Click a card (or press 1–7) to play it — it costs ◆ energy. Enter ends your
turn: you draw 2, the rival answers one card at a time, and energy grows
from turn 2.

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | The table: top bar, rival row, log, hand, your row |
| `game/src/config.js` | Every tuning number and the four courts |
| `game/src/cards.js` | The 24 card definitions, as plain data |
| `game/src/deck.js` | Build, shuffle, draw, discard; deterministic RNG |
| `game/src/state.js` | The rules: turns, combos, damage, score, win/loss |
| `game/src/ai.js` | The rival: card scoring, intent telegraph, taunts |
| `game/src/render.js` | State in, DOM out: cards, panels, title and end screens |
| `game/src/main.js` | The controller: input, keyboard, the animated rival turn |
| `game/src/shots.js` | The screenshot scenes, played forward from a fixed seed |
| `game/src/style.css` | Every colour, size and animation of the table |
| `main.ts` | The hand-in program: copies game/ + screenshots/, writes dossier.json |
| `serve.ts` | A tiny static server for local play |

## Screenshots

Four real renders of the game's own code, taken in headless Chrome from
`?shot=` scenes (`shots.json` lists them): the title screen, a mid-duel
table, the win screen and the loss screen. Every scene is played forward
from the fixed seed `20261218`, so the same seed always gives the same frame.
