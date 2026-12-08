# AI Race Dilemma

A browser strategy game for the SPI 365 Tech/Ethics final creative assignment. You run an AI lab. Each turn you spend money on a tech tree, then answer one scenario. A rival lab advances every turn.

## Play

Double-click `play.command`. It serves this folder on your own machine and opens the game. Close the Terminal window to stop it.

Or run `python3 -m http.server 8947 --bind 127.0.0.1` and open http://127.0.0.1:8947/index.html.

- A title sequence plays first: a news montage of five real, dated AI events with screenshots and links to each source, then three cards marked "Scenario" with stock footage, then the main question, with music and recorded voices. "Skip" jumps to the menu.
- Voice: ElevenLabs (model Eleven v4, free plan, elevenlabs.io). A calm, deep narrator, "Christopher - Midnight Radio Host", reads the game. Each news headline has its own anchor voice, and the anchors overlap and speed up in the opening. The cast is listed at the top of `tools/voices.py`. The free plan is for non-commercial use.
- `tools/voices.py` is the old recorder (Microsoft Edge voices). Running it overwrites the ElevenLabs audio.
- Each yearly scenario opens with a cutscene: a short animated film, drawn live on a canvas and cut to the narrator. A film plays the first time its scenario comes up. Skip always works. Seen films are skipped after that, because "Skip cutscenes I have seen" in the pause menu is on by default. Turn it off to replay them with a Skip button. The the pause menu's Cutscenes gallery replays any film already seen.
- Glowing hexagons are the abilities you can unlock. Click one, then press "Unlock".
- Press Space or "End turn". Press 1 or 2 to answer a dilemma.

## Rules

- The goal: reach AI level 10 before the rival lab, with AI risk at level 3 or lower.
- AI level runs from 1 to 10. Abilities and choices move it by whole levels. Only the last ability reaches level 10.
- The game opens at the end of 2026. The tutorial makes the player do the three steps once: unlock two abilities, end the turn, answer a scenario.
- Money, in billions of dollars, buys abilities. Reaching AI levels 4, 6 and 8 brings investor money.
- Four branches: intelligence, safety, society, geopolitics. Every ability is a real product, practice or policy proposal as of 2026.
- Three risks, each with five whole levels: AI risk, unrest, geopolitics. Lower is better. There are no partial bars.
- Risk at level 4 or 5 builds strain, and strain costs AI levels. Two turns in a row at level 5 ends the game.
- Intelligence raises the risks. Reaching AI levels 5 and 8 raises them again. The last ability pushes AI risk up three levels, so nobody wins without touching level 4.
- High geopolitical tension makes the rival faster. Spying and cyberattacks set the rival back and raise tension.
- Every turn ends in a scenario or a crisis. The player gets no warning of a crisis.
- A crisis tests one earlier choice and shows the chain: what it tested, what you did, what you gain or pay.
- At level 10 the game shows the world you built.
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
| `src/cutscene.js` | The cutscene player: canvas, particles, shake, flashes, glitches, subtitles, title card |
| `src/films/` | One film per scenario, plus `kit.js` drawing helpers. Preview one at `tools/film.html?id=test` |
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
