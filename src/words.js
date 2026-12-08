// EVERY WORD THE PLAYER READS LIVES IN THIS FILE.
// Short labels are working text so the game can be tested. Rewrite them in your own words.
// Anything in [SQUARE BRACKETS] is a blank that only you can fill. Blanks are never read aloud.

export const WORDS = {
  title: 'AI Race',
  subtitle: '[ONE LINE THAT SAYS WHAT THIS GAME ASKS. YOUR WORDS.]',
  how: ['Spend compute on the tree.', 'End the turn. A dilemma arrives.', 'Reach 100 before the rival. Keep accidents low.'],
  play: 'Play',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  endTurn: 'End turn',
  turn: 'Turn',
  best: 'Best',
  score: 'Score',
  you: 'You',
  rival: 'Rival',
  again: 'Play again',
  keepGoing: 'Keep going',
  endless: 'Endless',
  accident: 'Accident!',
  blocked: 'Theft blocked',
  owned: 'Owned',
  locked: 'Locked',
  hint: 'Pick an ability.',
  verdictHeading: 'What this shows',
  verdict: '[YOUR ARGUMENT, THE STRONGEST OBJECTION, AND YOUR ANSWER. NAME TWO OR THREE COURSE THEORIES. YOUR WORDS.]',
  disclaimer: 'A simulation. Both labs are invented. Abilities follow the AI 2027 report.',

  stats: { compute: 'Compute', cap: 'Capability', safety: 'Safety', accident: 'Accident rate', happy: 'Happiness', income: 'Compute per turn', growth: 'Capability per turn', rival: 'Rival', rivalStep: 'Rival speed', acc: 'Accident rate', theftProof: 'Theft-proof' },
  branches: { cap: 'Capability', safety: 'Safety', people: 'Society' },

  techs: {
    c1: 'Coding agent', c2a: 'Online learning', c2b: 'Mega datacenter', c3a: 'Neuralese memory', c3b: 'Superhuman coder',
    c4: 'AI researcher', c5: 'Superintelligence', cx: 'Scale up',
    s1: 'Red-team tests', s2a: 'Interpretability', s2b: 'Weight security', s3a: 'AI monitors', s3b: 'Alignment research',
    s4: 'Readable reasoning', sx: 'Safety staff',
    p1: 'Public spec', p2a: 'Whistleblower shield', p2b: 'Job retraining', p3a: 'Oversight committee', p3b: 'Shared dividend',
    p4: 'Verified treaty', px: 'Public works',
  },

  dilemmas: {
    test: { title: 'The model fails a safety test', a: 'Ship anyway', b: 'Delay launch' },
    theft: { title: 'The rival stole your weights', a: 'Stay quiet', b: 'Tell the government' },
    contract: { title: 'The military offers a contract', a: 'Sign', b: 'Refuse' },
    engineer: { title: 'An engineer wants to go public', a: 'Silence them', b: 'Listen' },
    pause: { title: 'The rival offers a pause', a: 'Reject', b: 'Accept' },
    weights: { title: 'Release the weights to everyone?', a: 'Open them', b: 'Keep them closed' },
    successor: { title: 'The AI offers to design its successor', a: 'Let it', b: 'Humans only' },
    lied: { title: 'The AI lied to its testers', a: 'Patch and go on', b: 'Roll back' },
    jobs: { title: 'The AI can replace 10,000 workers', a: 'Automate', b: 'Retrain them' },
    fakes: { title: 'Your AI made election fakes', a: 'Deny it', b: 'Admit and restrict' },
    town: { title: 'A datacenter would drain a town\'s water', a: 'Build it', b: 'Pay for cooling' },
    board: { title: 'The board wants a faster launch', a: 'Agree', b: 'Push back' },
  },

  endings: {
    loss: { head: 'You lost control', tone: 'bad', body: '[YOUR WORDS.]' },
    revolt: { head: 'The public shut you down', tone: 'bad', body: '[YOUR WORDS.]' },
    overtaken: { head: 'The rival got there first', tone: 'warn', body: '[YOUR WORDS.]' },
    aligned: { head: 'Superintelligence, under control', tone: 'good', body: '[YOUR WORDS.]' },
  },
};
