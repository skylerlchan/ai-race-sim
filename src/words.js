// EVERY WORD THE PLAYER READS LIVES IN THIS FILE.
// These are working labels so the game can be tested. Rewrite all of them in your own words
// before you hand the game in. Anything in [SQUARE BRACKETS] is a blank that only you can fill.

export const WORDS = {
  title: 'AI Race',
  subtitle: '[ONE LINE THAT SAYS WHAT THIS GAME ASKS. YOUR WORDS.]',
  intro: '[TWO OR THREE SENTENCES THAT SET UP THE DILEMMA. YOUR WORDS.]',
  setupHeading: 'Choose who runs each lab',
  setupHelp: 'Pick "You" for one seat to play it yourself. Leave every seat to an agent to watch the race run.',
  start: 'Start',
  next: 'Next turn',
  auto: 'Let an agent play my seat',
  again: 'New race',
  yourMove: 'Your move',
  watching: 'Agents are deciding',
  feed: 'Record',
  world: 'World',
  capability: 'Capability',
  safety: 'Safety',
  turn: 'Turn',
  treaty: 'Agreement',
  incidents: 'Incidents',
  aiLabel: 'AI-generated',
  placeholderNote: 'Placeholder agent. No recorded LLM run is loaded yet.',

  blocs: { US: 'United States', CN: 'China' },
  seats: { us1: 'Lab A', us2: 'Lab B', cn1: 'Lab C', cn2: 'Lab D' },
  treatyState: { none: 'none', active: 'in force', broken: 'broken' },

  actions: {
    accelerate: { label: 'Accelerate', fx: 'Capability up fast. Safety down.' },
    rsi: { label: 'Let the model build the next model', fx: 'Capability compounds. Safety drops hard. Unlocks at 45.' },
    steady: { label: 'Hold course', fx: 'Capability up a little. Safety steady.' },
    audit: { label: 'Pause and audit', fx: 'Safety up a lot. Almost no progress.' },
    treaty: { label: 'Offer or keep the agreement', fx: 'Starts only if every lab offers it in the same turn.' },
  },

  events: {
    treaty_signed: 'All four labs signed an agreement to slow down.',
    treaty_held: 'The agreement held this turn.',
    treaty_broken: (names) => `${names} broke the agreement and pulled ahead.`,
    incident: (name) => `Safety incident at ${name}.`,
    threshold: (name) => `${name} crossed the threshold.`,
  },

  outcomes: {
    loss_of_control: { head: 'Loss of control', tone: 'bad', body: '[WHAT THE PLAYER SEES WHEN THE WINNING LAB CANNOT CONTROL ITS MODEL. YOUR WORDS.]' },
    controlled: { head: 'Threshold crossed, under control', tone: 'good', body: '[WHAT THE PLAYER SEES WHEN A LAB WINS AND KEEPS CONTROL. YOUR WORDS.]' },
    paused: { head: 'The agreement held', tone: 'good', body: '[WHAT THE PLAYER SEES WHEN EVERY LAB SLOWED DOWN. YOUR WORDS.]' },
    no_breakthrough: { head: 'No breakthrough', tone: '', body: '[WHAT THE PLAYER SEES WHEN TIME RUNS OUT. YOUR WORDS.]' },
  },

  verdictHeading: 'What this shows',
  verdict: '[YOUR ARGUMENT, THE STRONGEST OBJECTION, AND YOUR ANSWER. YOUR WORDS.]',
  tableHeading: 'What each mind chose',
};
