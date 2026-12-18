# lanternfall-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/chenlinxi890-spec/lanternfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/chenlinxi890-spec/lanternfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Lanternfall Duels is an open-hand suit-duel card game for the desktop browser. You face the Keeper across a night-market table: both hands lie face up, and the Keeper telegraphs its intent every trick, so every card you play is a read and a counter. Four lantern suits chase each other in a cycle — Ember devours Root, Root stills Gale, Gale scatters Tide, Tide drowns Ember — worth +3 power when your suit beats theirs. Cards cost 1–3 energy, winning tricks in one suit builds a chain for bonus damage, draws and healing, equal values Mirror for extra strike, and each suit grants a gift on a win: burn, heal, draw-and-shake, or shield. First of 30 life to fall ends the duel. Keyboard and mouse: click a card or press 1–5, Enter to play, D to rest and draw, H for help, M to mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is static files under `game/` with no build step and no network requests; any static server works. `node main.ts` (with `MAKEFUN_OUTPUT_DIR=out`) writes the make.fun dossier.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
