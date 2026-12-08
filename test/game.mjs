// Plays many seeded games with simple strategies and prints how each tends to end.
// Usage: node test/game.mjs
import { TECHS, CRISES, newGame, buy, endTurn, answer, resolveCrisis, statusOf, accidentRate, incoming } from '../src/game.js';

const want = {
  racer: () => ['cap'],
  careful: (s) => (s.happy < 40 ? ['people', 'safety'] : ['safety', 'people']),
  // keeps accidents low, keeps the public on side, prepares for the next crisis, then pushes capability
  smart: (s) => (accidentRate(s) > 14 ? ['safety', 'people', 'cap'] : s.happy < 45 ? ['people', 'safety', 'cap'] : ['cap', 'safety', 'people']),
};
const pickOption = { racer: () => 'a', careful: () => 'b', smart: (s) => (accidentRate(s) > 12 || s.happy < 50 ? 'b' : 'a') };

function path(id) { const out = []; for (let x = id; x && x !== 'root'; x = TECHS[x].parent) out.unshift(x); return out; }

function play(strategy, seed) {
  let s = newGame(seed);
  for (let guard = 0; guard < 400 && s.phase !== 'over'; guard++) {
    for (;;) {
      let pick = null;
      if (strategy === 'smart') { // buy toward what the next crisis will test
        const need = incoming(s).crisis.needs.tech;
        if (need && !s.owned[need]) pick = path(need).find((id) => !s.owned[id] && statusOf(s, id) === 'ready') ?? (path(need).some((id) => !s.owned[id] && statusOf(s, id) === 'poor') ? 'wait' : null);
      }
      if (pick === 'wait') break;
      if (!pick) {
        for (const branch of want[strategy](s)) {
          const ready = Object.keys(TECHS).filter((id) => id !== 'spy' && TECHS[id].branch === branch && statusOf(s, id) === 'ready').sort((a, b) => TECHS[a].cost - TECHS[b].cost);
          if (ready.length) { pick = ready[0]; break; }
          if (Object.keys(TECHS).some((id) => id !== 'spy' && TECHS[id].branch === branch && statusOf(s, id) === 'poor')) break; // save up
        }
      }
      if (!pick) break;
      s = buy(s, pick);
    }
    s = endTurn(s).state;
    if (s.phase === 'dilemma') s = answer(s, pickOption[strategy](s)).state;
    if (s.phase === 'crisis') s = resolveCrisis(s).state;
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
for (const c of CRISES) if (c.needs.tech && !TECHS[c.needs.tech]) { console.log('crisis needs a missing ability:', c.id); bad = true; }
for (const e of ['loss', 'overtaken', 'aligned']) if (!seen.has(e)) { console.log('never reached:', e); bad = true; }
console.log(bad ? 'FAIL' : 'OK');
process.exit(bad ? 1 : 0);
