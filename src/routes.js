// One known path to each ending you can survive. Each year: [abilities to unlock, in order], then the order to sign ('a' or 'b').
// The game has no dice, so each path reaches its ending with any seed (checked in test/game.mjs).
// Found by a beam search over the real rules on Dec 8 2026. If the rules change, the test fails and these need a new search.
export const ROUTES = {
  utopia: [[['c1', 's1'], 'a'], [['p1'], 'b'], [['c2b', 'g1'], 'a'], [['p3a'], 'a'], [['g2a'], 'a'], [[], 'b'], [['p2b', 'p3b', 'spy'], 'b']],
  fragile: [[['c1', 's1'], 'a'], [['p1'], 'b'], [['p3a'], 'a'], [['c2b'], 'b'], [['p2b'], 'a'], [['p3b'], 'b'], [['s2a'], 'a']],
  cage: [[['s1'], 'a'], [['c1', 's2b'], 'a'], [['p1'], 'b'], [[], 'b'], [['c2b', 'g1'], 'a'], [['s2a'], 'a'], [['g2a', 'spy'], 'b']],
  // One way to each shutdown. Many roads lead to these; this is a short one. null: the game ends before an order is signed.
  loss: [[[], 'a'], [['c1', 'p1'], 'a'], [['c3b'], null]],
  revolt: [[['c1'], 'a'], [[], 'a']],
  war: [[[], 'b'], [[], 'a'], [['c1', 'c3b'], 'b'], [['c4'], 'b'], [['s1', 'p1'], 'a'], [[], 'a']],
  overtaken: [[[], 'b'], [[], 'b']],
  broke: [[['s1', 'p1'], 'b'], [[], 'b']],
};
