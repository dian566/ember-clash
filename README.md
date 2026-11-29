# Ember Clash — a two-player fighting game

[![Make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=badge&utm_campaign=bounty)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dian566/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dian566/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An entry for the make.fun bounty [Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) ($100 prize pool, 50 paid places).

**Kira the Ember Fox** versus **Bram the Stone Badger** — a two-player duel on the
Lantern Isles. Two fighters on one screen, health bars, a 60-second clock,
best-of-3 rounds, and a round that ends with a winner.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). No network request, no build step — every file the game
loads lives under `game/`, and all sound is synthesized with WebAudio.

| | Player 1 — Kira | Player 2 — Bram |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab | F — Ember Jab, 5 dmg | , — Boulder Jab, 5 dmg |
| Kick | G — Tail Sweep, 8 dmg | . — Heavy Blow, 12 dmg |
| Special (50 meter) | H — Foxfire Bolt, 11 dmg | / — Stone Charge, 12 dmg |

Shared: **P** pause · **R** rematch · **M** music on/off · mouse clicks the menus.

## What makes it a fighting game

- **Moves with distinct reach and recovery** — Kira's sweep outranges her jab but
  recovers slowly; Bram's slam hits hardest and leaves him open longest; the
  foxfire bolt crosses the whole stage while the stone charge lunges through it.
- **Reads and meter** — clean hits build meter, blocked hits build it too; spend
  50 on a special or keep it for the next exchange.
- **Feel** — hitstop freezes the fight on every clean hit, hits throw sparks and
  floating damage numbers, heavy blows shake the screen, and a KO slows the
  round down before the banner.
- **Rounds that end** — KO, or more health when the clock hits zero; first to 2
  round wins takes the match, and the match record is kept between visits.

## Original work

Everything here is original: the fighters, names, stage, art (drawn in code),
sounds and music (synthesized in code). Nothing is copied from a commercial game.

## Files

- `game/` — the static game: `index.html` plus `src/` (config, audio, input,
  fighters, combat, render, shots, main).
- `screenshots/` — 4 real renders of the game's own code, staged with
  `?shot=start|fight|clash|ko&seed=1` (see `shots.json`).
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with `buildDossier` from
  `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `serve.ts` — a tiny static server for local play (`node serve.ts`).

## License

MIT — see `LICENSE`.
