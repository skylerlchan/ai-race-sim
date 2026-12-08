# AI Race (working title)

A browser strategy game for the SPI 365 Tech/Ethics final creative assignment. You run an AI lab. Each turn you spend compute on a tech tree, then answer one dilemma. A rival lab advances every turn.

## Play

Double-click `play.command`. It serves this folder on your own machine and opens the game. Close the Terminal window to stop it.

Or run `python3 -m http.server 8947 --bind 127.0.0.1` and open http://127.0.0.1:8947/index.html.

- Click a glowing node to buy it. Hover a node to see what it changes.
- Press Space or "End turn". Press 1 or 2 to answer a dilemma.

## Rules

- Five stats: compute, capability, safety, accident rate, happiness.
- Three branches: capability, safety, society. The abilities follow the milestones in the AI 2027 report.
- Accident rate rises with capability and falls with safety. An accident costs happiness. At capability 70 or more, an accident can end the game.
- Twelve dilemmas come in random order and repeat.
- Four endings: lost control, public shutdown, rival first, superintelligence under control.
- After a win you can keep going. The game then runs until you lose. Score and best score are kept.

All numbers are in `src/game.js`. They encode an argument. Change them if your argument is different.

## Status

- Working: the board, the dilemmas, the endings, the evolving AI character, sound.
- Blank: text marked `[YOUR WORDS]` in `src/words.js` (subtitle, four ending lines, the verdict). Every other label is working text to rewrite.

## Layout

| Path | What it holds |
|---|---|
| `index.html` | The page |
| `src/game.js` | The rules: tech tree, stats, rival, accidents, dilemmas, endings |
| `src/words.js` | Every word the player reads |
| `src/main.js` | The board, the stats bar, input |
| `src/scenes.js` | Drawn scenes for dilemmas and endings |
| `src/avatar.js` | The AI character and its six forms |
| `src/sound.js` | Synthesized sound |
| `src/style.css` | Layout and animation |
| `docs/research.md` | Sources |
| `test/game.mjs` | Plays 900 seeded games: `node test/game.mjs` |

## Who wrote what

- Design direction, argument and all player-facing text: the student.
- Code and drawn scenes: written with Claude (Anthropic). The full AI transcript is submitted with the assignment.
- No LLM runs inside the game. Two earlier versions are in the git history.
