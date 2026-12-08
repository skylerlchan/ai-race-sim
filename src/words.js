// EVERY WORD THE PLAYER READS LIVES IN THIS FILE.
// These are working labels so the game can be tested. Rewrite them in your own words
// before you hand the game in. Anything in [SQUARE BRACKETS] is a blank that only you can fill.

export const WORDS = {
  title: 'AI Race',
  subtitle: '[ONE LINE THAT SAYS WHAT THIS GAME ASKS. YOUR WORDS.]',
  intro: '[TWO OR THREE SENTENCES THAT SET UP THE DILEMMA. YOUR WORDS.]',
  disclaimer: 'A simulation. The labs are real. Their moves here are made by you, by game rules or by AI agents. None of it is a real statement or decision.',

  // ---- how to play ----
  howHeading: 'How to play',
  how: [
    { head: 'Pick a lab', body: 'You run one of four real AI labs. Two are American and two are Chinese.' },
    { head: 'Choose one move each turn', body: 'Speed up, slow down or offer a deal. Click a card or press 1 to 5.' },
    { head: 'Watch two numbers', body: 'Capability is how powerful your AI is. Safety is how well you can control it.' },
    { head: 'The race ends at 100', body: 'The first lab to reach capability 100 ends the game. Low safety means it may lose control. You get 8 turns.' },
  ],
  play: 'Play',

  // ---- choosing ----
  chooseHeading: 'Step 1. Pick the lab you will run',
  chooseHelp: 'The other three labs are run by their own leadership. You cannot change them.',
  chairHeading: (lab) => `Step 2. Who sits in the chair at ${lab}?`,
  chairHelp: 'Play it yourself, or put a philosopher in charge and watch.',
  chairs: {
    human: { head: 'You', body: 'You choose every move.' },
    kant: { head: 'Kant', body: 'An agent decides as Kant would.' },
    mill: { head: 'Mill', body: 'An agent decides as Mill would.' },
    aristotle: { head: 'Aristotle', body: 'An agent decides as Aristotle would.' },
  },
  back: 'Back',

  // ---- playing ----
  yourTurn: (lab, turn, max) => `Your turn. Turn ${turn} of ${max}. What does ${lab} do?`,
  watchTurn: (lab, who, turn, max) => `Turn ${turn} of ${max}. ${who} runs ${lab}.`,
  noteLabel: 'Your reason (optional)',
  notePlaceholder: 'Write why you chose it. It goes in the record.',
  next: 'Next turn',
  runAll: 'Run to the end',
  auto: 'Let an agent finish for me',
  again: 'Play again',
  lastTurn: 'Last turn',
  you: 'you',
  feed: 'Record',
  capability: 'Capability',
  safety: 'Safety',
  turn: 'Turn',
  treaty: 'Agreement',
  incidents: 'Incidents',
  runBy: 'Run by',
  aiLabel: 'AI-generated',
  placeholderNote: 'Placeholder agent. No recorded LLM run is loaded yet.',

  blocs: { US: 'United States', CN: 'China' },
  seats: { us1: 'Anthropic', us2: 'OpenAI', cn1: 'Moonshot AI', cn2: 'DeepSeek' },
  treatyState: { none: 'none', active: 'in force', broken: 'broken' },

  actions: {
    accelerate: { label: 'Speed up', fx: 'Capability +9. Safety -3.' },
    rsi: { label: 'Let the AI build the next AI', fx: 'Capability jumps. Safety -7. Needs capability 45.' },
    steady: { label: 'Hold course', fx: 'Capability +5. Safety +1.' },
    audit: { label: 'Pause and audit', fx: 'Capability +1. Safety +10.' },
    treaty: { label: 'Offer a deal to slow down', fx: 'Starts only if all four labs offer it in the same turn.' },
  },

  events: {
    treaty_signed: 'All four labs agreed to slow down.',
    treaty_held: 'The agreement held this turn.',
    treaty_broken: (names) => `${names} broke the agreement and pulled ahead.`,
    incident: (name) => `Safety incident at ${name}.`,
    threshold: (name) => `${name} reached capability 100.`,
  },

  outcomes: {
    loss_of_control: { head: 'Loss of control', tone: 'bad', body: '[WHAT THE PLAYER SEES WHEN THE WINNING LAB CANNOT CONTROL ITS MODEL. YOUR WORDS.]' },
    controlled: { head: 'Reached 100 and kept control', tone: 'good', body: '[WHAT THE PLAYER SEES WHEN A LAB WINS AND KEEPS CONTROL. YOUR WORDS.]' },
    paused: { head: 'The agreement held', tone: 'good', body: '[WHAT THE PLAYER SEES WHEN EVERY LAB SLOWED DOWN. YOUR WORDS.]' },
    no_breakthrough: { head: 'Nobody reached 100', tone: '', body: '[WHAT THE PLAYER SEES WHEN TIME RUNS OUT. YOUR WORDS.]' },
  },

  verdictHeading: 'What this shows',
  verdict: '[YOUR ARGUMENT, THE STRONGEST OBJECTION, AND YOUR ANSWER. YOUR WORDS.]',
  tableHeading: 'What each lab chose',
  notesHeading: 'Your reasons',
};
