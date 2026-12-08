// Plays many seeded games with simple strategies and prints how each tends to end.
// Usage: node test/game.mjs
import { TECHS, newGame, buy, endTurn, answer, statusOf, accidentRate } from '../src/game.js';

const want = {
  racer: () => 'cap',
  careful: (s) => (s.happy < 40 ? 'people' : 'safety'),
  smart: (s) => (accidentRate(s) > 14 ? 'safety' : s.happy < 35 ? 'people' : 'cap'),
};
const pickOption = { racer: () => 'a', careful: () => 'b', smart: (s) => (accidentRate(s) > 12 || s.happy < 45 ? 'b' : 'a') };

function play(strategy, seed) {
  let s = newGame(seed);
  for (let guard = 0; guard < 400 && s.phase !== 'over'; guard++) {
    for (;;) {
      const branch = want[strategy](s);
      const open = Object.keys(TECHS).filter((id) => id !== 'spy' && TECHS[id].branch === branch && ['ready', 'poor'].includes(statusOf(s, id)));
      const ready = open.filter((id) => statusOf(s, id) === 'ready').sort((a, b) => TECHS[a].cost - TECHS[b].cost);
      if (!ready.length) break;
      s = buy(s, ready[0]);
    }
    s = endTurn(s).state;
    if (s.phase === 'dilemma') s = answer(s, pickOption[strategy](s)).state;
  }
  return s;
}

let bad = false;
const seen = new Set();
for (const strategy of ['racer', 'careful', 'smart']) {
  const counts = {};
  let turns = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const s = play(strategy, seed);
    const e = s.ending ?? 'unfinished';
    counts[e] = (counts[e] || 0) + 1;
    seen.add(e);
    turns += s.turn;
    for (const k of ['cap', 'safety', 'happy', 'compute', 'rival']) if (!Number.isFinite(s[k]) || s[k] < 0) bad = true;
    if (seed === 9 && JSON.stringify(play(strategy, 9)) !== JSON.stringify(s)) bad = true;
  }
  console.log(strategy.padEnd(8), 'avg turns', (turns / 300).toFixed(1), JSON.stringify(counts));
}
for (const e of ['loss', 'overtaken', 'aligned']) if (!seen.has(e)) { console.log('never reached:', e); bad = true; }
console.log(bad ? 'FAIL' : 'OK');
process.exit(bad ? 1 : 0);
