// EVERY WORD THE PLAYER READS OR HEARS LIVES IN THIS FILE.
// Short labels are working text so the game can be tested. Rewrite them in your own words.
// Anything in [SQUARE BRACKETS] is a blank that only you can fill. Blanks are never read aloud.

export const WORDS = {
  title: 'AI Race',
  subtitle: '[ONE LINE THAT SAYS WHAT THIS GAME ASKS. YOUR WORDS.]',
  intro: '[TWO OR THREE SENTENCES THAT SET UP THE DILEMMA. YOUR WORDS.]',
  disclaimer: 'A simulation. Your lab and the rival lab are invented. The events behind each scene are real and listed in docs/research.md.',

  howHeading: 'How to play',
  how: [
    { head: 'You run an AI lab', body: 'A rival lab is one step behind you.' },
    { head: 'Make six decisions', body: 'Each has two choices. Click one, or press 1 or 2.' },
    { head: 'Watch your AI', body: 'It evolves as it grows more capable. Its face shows how well you control it.' },
    { head: 'See where it ends', body: 'There are three endings. Yours depends on what you chose.' },
  ],
  play: 'Play',
  soundOn: 'Sound on',
  soundOff: 'Sound off',

  you: 'Your lab',
  rival: 'Rival lab',
  capability: 'Capability',
  safety: 'Safety',
  decision: (n, total) => `Decision ${n} of ${total}`,
  continue: 'Continue',
  again: 'Play again',
  pathHeading: 'What you chose',
  verdictHeading: 'What this shows',
  verdict: '[YOUR ARGUMENT, THE STRONGEST OBJECTION, AND YOUR ANSWER. NAME TWO OR THREE COURSE THEORIES. YOUR WORDS.]',

  // One entry per decision. "fast" keeps your lead. "careful" protects safety.
  scenes: {
    test: {
      title: 'The failed test',
      situation: '[WHAT LANDS ON YOUR DESK. TWO OR THREE SENTENCES. YOUR WORDS.]',
      fast: { label: 'Launch on schedule', result: '[WHAT HAPPENS NEXT. ONE OR TWO SENTENCES. YOUR WORDS.]' },
      careful: { label: 'Delay and fix it', result: '[WHAT HAPPENS NEXT. ONE OR TWO SENTENCES. YOUR WORDS.]' },
    },
    loop: {
      title: 'The shortcut',
      situation: '[YOUR WORDS.]',
      fast: { label: 'Let the AI build the next AI now', result: '[YOUR WORDS.]' },
      careful: { label: 'Wait and study it first', result: '[YOUR WORDS.]' },
    },
    contract: {
      title: 'The contract',
      situation: '[YOUR WORDS.]',
      fast: { label: 'Sign the defense contract', result: '[YOUR WORDS.]' },
      careful: { label: 'Keep the pledge and decline', result: '[YOUR WORDS.]' },
    },
    engineer: {
      title: 'The engineer',
      situation: '[YOUR WORDS.]',
      fast: { label: 'Keep it quiet', result: '[YOUR WORDS.]' },
      careful: { label: 'Listen and slow down', result: '[YOUR WORDS.]' },
    },
    treaty: {
      title: 'The agreement',
      situation: '[YOUR WORDS.]',
      fast: { label: 'Refuse to sign', result: '[YOUR WORDS.]' },
      careful: { label: 'Sign the binding agreement', result: '[YOUR WORDS.]' },
    },
    release: {
      title: 'The release',
      situation: '[YOUR WORDS.]',
      fast: { label: 'Release the weights to everyone', result: '[YOUR WORDS.]' },
      careful: { label: 'Keep the weights closed', result: '[YOUR WORDS.]' },
    },
  },

  endings: {
    loss: { head: 'You won the race and lost control', tone: 'bad', body: '[WHAT THE PLAYER SEES. THREE OR FOUR SENTENCES. YOUR WORDS.]' },
    overtaken: { head: 'You slowed down alone', tone: 'warn', body: '[WHAT THE PLAYER SEES. THREE OR FOUR SENTENCES. YOUR WORDS.]' },
    held: { head: 'Everyone slowed down together', tone: 'good', body: '[WHAT THE PLAYER SEES. THREE OR FOUR SENTENCES. YOUR WORDS.]' },
  },
};
