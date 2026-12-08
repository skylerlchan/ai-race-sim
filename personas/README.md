# Personas

Each mind in the game is an LLM agent. Its prompt has two parts.

1. **The persona** (one file per mind in this folder). You write it. It says who the agent is, what it values and how it decides.
2. **The frame** (added by the code). It gives the rules, the current state and the answer format. It contains no opinions.

Every turn the agent gets a fresh call with the persona, the state and a short memory of past turns. It must answer with one action and a two-sentence reason. The game shows that reason labeled "AI-generated".

## How to write a persona

Answer these in your own words, in the mind's file. Short is fine. Six to ten sentences is enough.

- Who is this, and what job do they hold in the race?
- What do they care about most?
- What rule or test do they use to decide? Be concrete enough that it can force a hard choice.
- What will they never do, even if they fall behind?
- What would make them change course?

## Files

- `rival.md`: a real lab's own leadership. Every lab the player does not run uses this.
- `racer.md`: a lab chief who races at any cost. Not used in the game yet.
- `kant.md`, `mill.md`, `aristotle.md`: a philosopher in the chair of the player's lab.

Add a file to add a mind. The filename is the mind's id.
