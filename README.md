# AI Race Dilemma

A browser strategy game for the SPI 365 Tech/Ethics final creative assignment. You run an AI lab. Each turn you spend compute on a tech tree, then answer one dilemma. A rival lab advances every turn.

## Play

Double-click `play.command`. It serves this folder on your own machine and opens the game. Close the Terminal window to stop it.

Or run `python3 -m http.server 8947 --bind 127.0.0.1` and open http://127.0.0.1:8947/index.html.

- A title sequence plays first: a news montage of six real, dated AI events with screenshots and links to each source, then the main question, with music and a recorded voice. "Skip" jumps to the menu.
- To re-record the voice after changing words: `~/.local/py/bin/python tools/voices.py` (free Microsoft Edge neural voices).
- Glowing hexagons are the abilities you can unlock. Click one, then press "Unlock".
- Press Space or "End turn". Press 1 or 2 to answer a dilemma.

## Rules

- The goal: reach 100 AI XP safely before the rival lab does.
- Five stats: compute, AI XP, safety, accident rate, happiness.
- Three branches: capability, safety, society. The abilities follow the milestones in the AI 2027 report.
- Accident rate rises with capability and falls with safety. An accident costs happiness. At capability 70 or more, an accident can end the game.
- Twelve dilemmas come in random order and repeat.
- Four endings: lost control, public shutdown, rival first, superintelligence under control.
- After a win you can keep going. The game then runs until you lose. Score and best score are kept.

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
| `test/game.mjs` | Plays 900 seeded games: `node test/game.mjs` |

## Who wrote what

- Design direction, argument and all player-facing text: the student.
- Code and drawn scenes: written with Claude (Anthropic). The full AI transcript is submitted with the assignment.
- No LLM runs inside the game. Two earlier versions are in the git history.
