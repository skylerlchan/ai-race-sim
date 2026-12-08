// Effects that have no source of their own borrow the link of a related, already-checked effect.
// These pairings were made by topic and have NOT been checked claim by claim. Replace each with a checked source in evidence.js.
// Key: the effect. Value: the evidence.js key whose link it shows.
const RACE = 'pause.a.tension'; // Strategic Insights from Simulation Gaming of AI Race Dynamics
const WAIT = 'pause.b.risk'; // Anthropic CEO says US should pause AI development only if China does too
export const RELATED = {
  'c1.peer': RACE, 'c2b.peer': RACE, 'c3b.peer': RACE, 'c4.peer': RACE, 'c5.peer': RACE,
  's1.income': 's1.risk', 's2a.income': 's2a.risk', 's2b.income': 'theft.fail.risk', 's2b.risk': 'theft.fail.risk', 's3a.income': 's3a.risk', 's3a.peer': WAIT,
  'p1.income': 'p1.unrest', 'p3a.income': 'p3a.risk', 'p3a.peer': 'p3a.risk',
  'g1.income': 'g1.tension', 'g2a.peer': 'chips.a.risk', 'g2b.income': 'g2b.tension',
  'test.a.peer': RACE, 'test.b.peer': WAIT, 'successor.a.peer': RACE, 'successor.b.peer': WAIT,
  'lied.b.income': 'lied.b.risk', 'lied.b.peer': WAIT, 'engineer.b.peer': WAIT, 'board.a.peer': RACE, 'board.b.peer': WAIT,
  'jobs.b.unrest': 'p2b.unrest', 'fakes.a.income': 'fakes.b.income', 'fakes.b.unrest': 'fakes.a.unrest',
  'weights.a.income': 'weights.a.unrest', 'weights.a.peer': 'weights.a.tension', 'weights.b.unrest': 'weights.a.unrest',
  'open.a.income': 'open.b.income', 'open.b.peer': 'open.b.income', 'grid.b.unrest': 'grid.a.unrest',
  'contract.b.income': 'contract.a.income',
  'chips.a.income': 'chips.a.tension', 'chips.a.peer': 'chips.a.risk', 'chips.b.income': 'chips.a.tension', 'chips.b.peer': 'chips.b.risk',
  'hotline.a.income': 'hotline.b.tension', 'hotline.b.income': 'hotline.b.tension',
  // The seven yearly scenarios: every row that moves an indicator shows a link (added 2026-12-09, topic pairings).
  'test.b.risk': 'lied.b.risk', 'successor.b.risk': 'successor.a.risk',
  'theft.a.risk': 'theft.fail.risk', 'theft.a.tension': 'theft.fail.tension', 'theft.a.income': 'board.a.income',
  'theft.b.risk': 'theft.fail.risk', 'theft.b.tension': 's2b.tension', 'theft.b.income': 'theft.pass.income', 'theft.b.peer': 's2b.tension',
  'work.a.unrest': 'work.fail.unrest', 'work.a.income': 'jobs.a.income', 'work.b.unrest': 'work.pass.income', 'work.b.income': 'jobs.b.income',
  'trust.a.risk': 'trust.fail.risk', 'trust.a.income': 'c4.income', 'trust.a.peer': 'c4.income', 'trust.b.risk': 'trust.pass.risk', 'trust.b.peer': WAIT,
};

// What the year brings after a scenario is signed: the source shown on those rows.
export const YEAR_SOURCES = { rival: 'chips.a.risk', incident: 'trust.fail.risk' };
