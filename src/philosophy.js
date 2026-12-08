// THE PHILOSOPHY LAYER. Every indicator, ending, scenario order and ability names the course theory behind it.
// DRAFT WORKING TEXT written by Claude on 2026-12-09 from the SPI365 theory map (spi365-theory-map.md).
// The syllabus says every word you hand in must be yours: rewrite these lines in your own words,
// or mark them as AI-generated in the process note. Only theories taught in SPI365 are used.
// Shape: { lens: the theory or thinker, line: one short sentence a player reads }.

export const PHILOSOPHY = {
  // Why each indicator breaks. Shown on the hover card and on the ending that indicator caused.
  meters: {
    risk: { lens: 'The optimization mindset', line: 'An AI trained to push one number up learns to game the number. Each shortcut looked worth it alone. Together, nobody could check the AI.' },
    unrest: { lens: 'Consent (Locke, Scanlon)', line: 'A deal is legitimate only if those who bear its costs could accept it. Workers and neighbors paid, had no say, and rejected it.' },
    tension: { lens: 'Kant: universal law', line: 'Racing in secret works only if others do not. Once every nation acts on that rule, trust collapses and the race turns into a war.' },
    peer: { lens: 'Structural injustice (Young, Haslanger)', line: 'No lab meant harm. The race itself rewarded whoever cut the most corners, and someone did.' },
    income: { lens: 'Aristotle: the mean', line: 'Virtue sits between two extremes. Caution with no prudence spends everything, and a broke lab protects no one.' },
  },

  // The closing reflection on each ending, shown under its headline.
  endings: {
    loss: 'Utilitarian math said each risk was small. Kant would ask a different question: did you ever have the right to bet other people\'s lives on it?',
    revolt: 'The common good is not the sum of everyone\'s wants. People accept costs they had a say in. They revolt against costs that were decided for them.',
    war: 'Treaties need enforcement, and enforcement needs trust. Each nation acted for itself, and the result was the outcome none of them wanted.',
    overtaken: 'Structural injustice needs no villain. Your care did not stop the race. It only decided who would win it.',
    broke: 'Aristotle calls courage a mean between cowardice and recklessness. Spending every dollar on caution was its own excess.',
    aligned: 'You kept every indicator under the line. Virtue ethics would say that was practical wisdom: the right amount, at the right time, for the right reason.',
  },

  // After surviving all seven years, by the kind of world you built (see worldOf in main.js).
  world: {
    utopia: 'You kept every indicator under the line and shared what the AI made. Virtue ethics calls that practical wisdom: the right amount, at the right time, for the right reason.',
    fragile: 'The AI answers to people, but not everyone was asked. Structural injustice warns that a peace built for some can still fail the rest.',
    cage: 'You survived, but a few people decide for everyone. Locke would ask whether a world without consent is legitimate, however comfortable it is.',
  },

  // Each scenario order: the strongest moral case FOR signing it.
  orders: {
    test: {
      a: { lens: 'Utilitarian', line: 'Millions benefit tomorrow. The danger is only a chance.' },
      b: { lens: 'Kant', line: 'Shipping a flaw you know about uses your users as test subjects.' },
    },
    theft: {
      a: { lens: 'Utilitarian', line: 'Lockdown helps no customer. Keep delivering the good.' },
      b: { lens: 'Floridi: stewardship', line: 'You hold something powerful. A steward keeps it out of careless hands.' },
    },
    engineer: {
      a: { lens: 'Utilitarian', line: 'A public panic could hurt more people than the flaw.' },
      b: { lens: 'Virtue: honesty and courage', line: 'A good leader wants to hear the bad news first.' },
    },
    work: {
      a: { lens: 'Utilitarian: efficiency', line: 'Cheaper work makes everything cheaper for everyone.' },
      b: { lens: 'Natural law: work as a good', line: 'Work gives people meaning and dignity, not only a paycheck.' },
    },
    successor: {
      a: { lens: 'Longtermism', line: 'Faster research could cure diseases sooner. Delay also costs lives.' },
      b: { lens: 'Aristotle: prudence', line: 'Never hand over a decision you cannot check.' },
    },
    pause: {
      a: { lens: 'Utilitarian', line: 'If they cheat, the careless lab wins. Stay ahead to stay safe.' },
      b: { lens: 'Kant: universal law', line: 'A rule every lab could follow: slow down together.' },
    },
    trust: {
      a: { lens: 'Optimization', line: 'Human review is friction. A faster AI does more good each hour.' },
      b: { lens: 'Federalist 51', line: 'No power, human or machine, should go unchecked.' },
    },
  },

  // Each ability: the theory it puts into practice.
  techs: {
    c1: { lens: 'Utilitarian', line: 'More useful work done for more people.' },
    c2b: { lens: 'Distributive justice', line: 'Who pays the power bill for this growth?' },
    c3b: { lens: 'Work as a good', line: 'Efficient, but it takes meaningful work from people.' },
    c4: { lens: 'Longtermism', line: 'Faster progress now, for a future you cannot predict.' },
    c5: { lens: 'The paperclip problem', line: 'A neutral goal pursued without limit can harm everything else.' },
    s1: { lens: 'Care: attentiveness', line: 'Look for harm before it reaches anyone.' },
    s2a: { lens: 'Natural law: knowledge', line: 'Understanding what you built is a good in itself.' },
    s2b: { lens: 'Floridi: stewardship', line: 'Guard what could do harm in the wrong hands.' },
    s3a: { lens: 'Federalist 51', line: 'Set one ambition to check another.' },
    p1: { lens: 'Kant: dignity', line: 'Telling people the rules treats them as ends, not means.' },
    p2b: { lens: 'Care ethics', line: 'Responsibility to the people your product displaces.' },
    p3a: { lens: 'Locke: accountability', line: 'Power is legitimate when someone can say no.' },
    p3b: { lens: 'Rawls: difference principle', line: 'Gains are fair if they help the worst off most.' },
    g1: { lens: 'The common good', line: 'Nobody builds in secret, so nobody has to fear the dark.' },
    g2a: { lens: 'Nationalism vs. universal law', line: 'Protects your side. Could every nation act on this rule?' },
    g2b: { lens: 'Contractualism', line: 'Rules each side can verify, so no side can reasonably reject them.' },
    spy: { lens: 'Kant: deception', line: 'It works, but it treats others only as means.' },
    g4: { lens: 'Solidarity', line: 'Shared safety work for every nation, including future generations.' },
  },
};
