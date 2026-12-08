// Plays many seeded games with simple strategies and prints how each tends to end.
// Usage: node test/game.mjs
import { TECHS, CRISES, DILEMMAS, METERS, newGame, buy, endTurn, answer, resolveCrisis, statusOf, level } from '../src/game.js';

const REDUCES = (m) => Object.keys(TECHS).filter((id) => (TECHS[id].fx[m] || 0) < 0);
const worst = (s) => METERS.reduce((a, m) => (s[m] > s[a] ? m : a), 'risk');
const total = (fx) => METERS.reduce((sum, m) => sum + (fx[m] || 0), 0);

function path(id) { const out = []; for (let x = id; x && x !== 'root'; x = TECHS[x].parent) out.unshift(x); return out; }
// The next step toward an ability: 'wait' means save up for it.
function toward(s, id) {
  for (const step of path(id)) {
    const st = statusOf(s, step);
    if (st === 'owned') continue;
    return st === 'ready' ? step : st === 'poor' ? 'wait' : null;
  }
  return null;
}
function cheapest(s, ids) {
  let best = null;
  for (const id of ids) {
    const step = toward(s, id);
    if (!step || step === 'wait') continue;
    if (!best || TECHS[step].cost < TECHS[best].cost) best = step;
  }
  return best;
}
const CAP = ['c1', 'c2a', 'c3b', 'c4', 'c5', 'c3a', 'c2b', 'cx'];

const pickTech = {
  // only ever buys intelligence
  racer: (s) => cheapest(s, CAP),
  // never lets any meter past level 2 before buying intelligence
  careful: (s) => { const m = worst(s); return level(s, m) >= 2 ? cheapest(s, REDUCES(m)) ?? 'wait' : cheapest(s, CAP); },
  // lives on the edge: fixes a meter only at level 4, otherwise pushes intelligence
  smart: (s) => {
    const m = worst(s);
    if (level(s, m) >= 4 || (m === 'risk' && s.cap >= 8 && level(s, m) > 3)) { const fix = cheapest(s, REDUCES(m)); if (fix) return fix; if (REDUCES(m).some((id) => toward(s, id) === 'wait')) return 'wait'; }
    // it cannot see crises coming, so it keeps a broad base: one defensive ability for each AI level gained
    const BASE = ['p1', 's1', 'g1', 's2a', 's2b', 'p2b', 's3a', 'p3b'];
    const have = BASE.filter((id) => s.owned[id]).length;
    if (have < s.cap - 2 && have < BASE.length) { const step = toward(s, BASE.find((id) => !s.owned[id])); if (step) return step; }
    for (const id of CAP) { const step = toward(s, id); if (step) return step; }
    return null;
  },
};
const pickOption = {
  racer: () => 'a',
  careful: () => 'b',
  smart: (s) => { const d = DILEMMAS[s.dilemma]; return level(s, worst(s)) >= 3 && total(d.a) > total(d.b) ? 'b' : 'a'; },
};

function play(strategy, seed) {
  let s = newGame(seed);
  for (let guard = 0; guard < 400 && s.phase !== 'over'; guard++) {
    for (let n = 0; n < 20; n++) {
      const pick = pickTech[strategy](s);
      if (!pick || pick === 'wait') break;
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
const results = {};
for (const strategy of ['racer', 'careful', 'smart']) {
  const counts = {};
  let turns = 0;
  let cleanWins = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const s = play(strategy, seed);
    const e = s.ending ?? 'unfinished';
    counts[e] = (counts[e] || 0) + 1;
    seen.add(e);
    turns += s.turn;
    if (e === 'aligned' && s.peak < 4) cleanWins++;
    for (const k of ['cap', 'compute', 'rival', ...METERS]) if (!Number.isFinite(s[k]) || s[k] < 0) bad = true;
    if (seed === 9 && JSON.stringify(play(strategy, 9)) !== JSON.stringify(s)) bad = true;
  }
  results[strategy] = counts;
  console.log(strategy.padEnd(8), 'avg turns', (turns / 300).toFixed(1), JSON.stringify(counts), 'wins that never hit level 4:', cleanWins);
  if (cleanWins) { console.log('a win must cost something: someone won without ever reaching level 4'); bad = true; }
}
for (const c of CRISES) if (c.needs.tech && !TECHS[c.needs.tech]) { console.log('crisis needs a missing ability:', c.id); bad = true; }
for (const [id, t] of Object.entries(TECHS)) if (t.parent !== 'root' && !TECHS[t.parent]) { console.log('missing parent:', id); bad = true; }
for (const e of ['loss', 'overtaken', 'aligned']) if (!seen.has(e)) { console.log('never reached:', e); bad = true; }
if (results.racer.aligned) { console.log('pure racing must not win'); bad = true; }
if (results.careful.aligned) { console.log('pure caution must not win'); bad = true; }
const wins = results.smart.aligned || 0;
if (wins < 75 || wins > 225) { console.log('the balanced player should win between 25% and 75% of games'); bad = true; }
console.log(bad ? 'FAIL' : 'OK');
process.exit(bad ? 1 : 0);
