# AI Race Dilemma

A browser strategy game for the SPI 365 Tech/Ethics final creative assignment. You run an AI lab. Each turn you spend money on a tech tree, then answer one scenario. A rival lab advances every turn.

## Play

Double-click `play.command`. It serves this folder on your own machine and opens the game. Close the Terminal window to stop it.

Or run `python3 -m http.server 8947 --bind 127.0.0.1` and open http://127.0.0.1:8947/index.html.

- A title sequence plays first: a news montage of six real, dated AI events with screenshots and links to each source, then three cards marked "Scenario" with stock footage, then the main question, with music and recorded voices. "Skip" jumps to the menu.
- To re-record the voice after changing words: `~/.local/py/bin/python tools/voices.py` (free Microsoft Edge neural voices).
- Glowing hexagons are the abilities you can unlock. Click one, then press "Unlock".
- Press Space or "End turn". Press 1 or 2 to answer a dilemma.

## Rules

- The goal: release superintelligence safely. Reach 100 AI XP before the rival lab, with AI risk at level 3 or lower.
- The game opens at the end of 2026. The tutorial makes the player do the three steps once: unlock two abilities, end the turn, answer a scenario.
- Money, in billions of dollars, buys abilities. Crossing 40, 60 and 80 AI XP brings investor money.
- Four branches: intelligence, safety, society, geopolitics. Abilities follow the AI 2027 report and the Plan A recommendations in AI 2040 (compute tracking, export controls, verification, an international deal, datacenter kill switches).
- Three risks, each with five levels: AI risk, unrest, geopolitics. Lower is better. Every effect moves a whole level. There are no partial bars.
- There is no environment meter. Datacenters and power bills raise unrest.
- Level 4 costs 2 AI XP every turn. Level 5 costs 5. Two turns in a row at level 5 ends the game.
- Intelligence raises the risks. Crossing 50 and 75 AI XP raises them again. The test checks that nobody wins without touching level 4.
- High geopolitical tension makes the rival faster. Spying and sabotage slow the rival and raise tension.
- Most turns end in a scenario with two choices. The scenario leans toward what you just built and your worst risk.
- Every third turn a crisis arrives, in the order of AI 2040: Plan A. You see it one turn ahead, or always with compute tracking.
- At 100 the game shows the world you built. Six traits grade it as a utopia, a fragile peace, or a gilded cage.
- After a win you can keep going.

All numbers are in `src/game.js`. They encode an argument. Change them if your argument is different.

## Status

- Working: the title sequence, the board, the dilemmas, the endings, the evolving AI character, music and sound.
- Text: the subtitle, intro lines, ending lines and verdict are the student's dictated words with grammar fixed. Other labels in `src/words.js` are working text to rewrite.

## Layout

| Path | What it holds |
|---|---|
| `index.html` | The page |
| `src/game.js` | The rules: tech tree, stats, rival, accidents, dilemmas, endings |
| `src/words.js` | Every word the player reads |
| `src/main.js` | The board, the side panels, input |
| `src/intro.js` | The title sequence and menu |
| `src/icons.js` | Hand-drawn line icons |
| `src/scenes.js` | Drawn scenes for dilemmas and endings |
| `src/avatar.js` | The AI character and its six forms |
| `src/sound.js` | Synthesized sound effects and the original score |
| `src/style.css` | Layout and animation |
| `docs/research.md` | Sources |
| `img/` | Screenshots of the six source pages, taken Dec 8, 2026 |
| `audio/` | Recorded narration |
| `video/` | Four-second stock clips from Pexels (free license) for the scenario cards |
| `test/game.mjs` | Plays 900 seeded games: `node test/game.mjs` |

## Who wrote what

- Design direction, argument and all player-facing text: the student.
- Code and drawn scenes: written with Claude (Anthropic). The full AI transcript is submitted with the assignment.
- No LLM runs inside the game. Two earlier versions are in the git history.
