# Kilnlight Covenant · 青花灯契

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/jacksonlu188/kilnlight-covenant/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/jacksonlu188/kilnlight-covenant/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entered in the make.fun bounty [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

**The great kiln is cooling, and its six wardens hold the lanterns hostage.**
You are the Lantern Keeper. Duel them district by district with a deck of
porcelain, paper, bamboo and ink — their whole hand is face-up, their intent
is printed under their portrait, and yours is the better plan.

## The four suits 四象

- **瓷 Porcelain 青花** — glaze and guard. Block that cracks back; Glaze keeps
  your Block from fading between turns.
- **纸 Paper 宣纸** — fold and flow. Draw, retain, out-cycle them.
- **竹 Bamboo 竹** — sprout and surge. Energy that grows back next turn.
- **墨 Ink 墨** — stroke and mark. Every Mark makes the next hit land deeper.

Play all four suits in one turn to light the **covenant ring** — the Fourfold
Oath and friends pay off hugely.

## Modes

- **Campaign 战役** — six wardens from Lantern Row to the Moon Gate, building
  your deck after every victory (add / rest / upgrade / thin).
- **Endless 无尽** — wardens return stronger each cycle. How deep can you go?
- **Daily 每日** — one seed for everyone today; same shuffle, same wardens.
- **Quick Duel 速决** — straight to the Mother of the Great Kiln.

## Features

- 40 original cards with upgrades, rarities and suit synergies; 6 wardens with
  passives, their own decks, face-up hands and telegraphed intents
- Status system: Burn, Mark, Chill, Weak, Strength, Regen, Glaze, Sprout
- 8 relics, 5 potions, gold, score, seeded runs (type your own seed)
- Card gallery 图鉴 with discovery tracking, records, 12 achievements
- Painted art: a blue-and-white porcelain kiln city and its lantern warden
- Fully synthesised WebAudio SFX + generative pentatonic music — zero audio files
- Particles, floating damage numbers, card-fly animations, screen shake
- Keyboard play (1–9 play, Space end turn, D deck, L log, Esc pause),
  screen-reader status line, settings for sound/music/particles/shake
- Progress saved in localStorage; works fully offline, no network requests

## Tech

- Static files, no build step, no dependencies: `game/index.html` +
  ES modules (`src/data.js`, `src/audio.js`, `src/main.js`)
- Seeded RNG (mulberry-style) → reproducible runs and the Daily
- `?shot=title|battle|win|loss&seed=N` stages deterministic screenshots

## Run

```sh
node serve.ts        # then open http://localhost:8080
```

MIT licensed. Original art, names and code.
