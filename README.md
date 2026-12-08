# AI Race (working title)

A browser game for the SPI 365 Tech/Ethics final creative assignment. You run an AI lab with a rival one step behind. You make six decisions, each with two choices. Your AI evolves as it grows more capable. One of three endings follows from what you chose.

## Play

Double-click `play.command`. It serves this folder on your own machine and opens the game. Close the Terminal window to stop it.

Or run `python3 -m http.server 8947 --bind 127.0.0.1` and open http://127.0.0.1:8947/index.html.

Sound starts when you press Play. The "Sound on" button turns it off.

## Status

- Working: six decisions, three endings, nine animated scenes, the evolving AI character, sound effects, a rising background hum, and voice.
- Blank: every piece of text marked `[YOUR WORDS]` in `src/words.js`. The game shows blanks in amber and never reads them aloud.
- Voice: the browser's built-in voice reads the text. To use recorded narration, add `audio/<key>.mp3` files. Keys are `test-situation`, `test-fast`, `test-careful` (same pattern for `loop`, `contract`, `engineer`, `treaty`, `release`), and `ending-loss`, `ending-overtaken`, `ending-held`.

## Layout

| Path | What it holds |
|---|---|
| `index.html` | The page |
| `src/story.js` | The rules: six decisions, the numbers, and which ending follows |
| `src/words.js` | Every word the player reads or hears |
| `src/scenes.js` | The nine scenes, drawn as animated SVG |
| `src/avatar.js` | The AI character and its six forms |
| `src/sound.js` | Synthesized sound effects, the hum, and voice |
| `src/main.js` | Screens and input |
| `src/style.css` | Layout and all animation |
| `docs/research.md` | Sources for the real events behind the scenes |
| `test/story.mjs` | Plays all 64 paths: `node test/story.mjs` |

## The rule that decides the ending

It is in `endingFor` in `src/story.js`.

- Fewer than three careful choices: you win the race and lose control.
- Three or more careful choices without signing the agreement: the rival overtakes you.
- Three or more careful choices with the agreement signed: every lab slows down together.

This rule encodes an argument. Change it if your argument is different.

## Who wrote what

- Design direction, argument and all player-facing text: the student.
- Code and drawn scenes: written with Claude (Anthropic). The full AI transcript is submitted with the assignment.
- No LLM runs inside the game. An earlier simulation version with agents is in the git history.
