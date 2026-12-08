// Plays many seeded games with simple strategies and prints how each tends to end.
// The game is seven rounds long unless an indicator is pushed past 5, which shuts the lab down at once.
// Usage: node test/game.mjs
import { TECHS, CRISES, DILEMMAS, METERS, ROUNDS, newGame, buy, endTurn, answer, statusOf, level, bankLevel } from '../src/game.js';

const REDUCES = (m) => Object.keys(TECHS).filter((id) => (TECHS[id].fx[m] || 0) < 0);
const worst = (s) => METERS.reduce((a, m) => (s[m] > s[a] ? m : a), 'risk');
const ready = (s, ids) => ids.filter((id) => statusOf(s, id) === 'ready').sort((a, b) => TECHS[a].cost - TECHS[b].cost)[0];
const CAP = Object.keys(TECHS).filter((id) => TECHS[id].branch === 'cap');
const ALL = Object.keys(TECHS);

const pickTech = {
  racer: (s) => ready(s, CAP), // only ever buys intelligence
  careful: (s) => ready(s, REDUCES(worst(s)).filter((id) => TECHS[id].branch !== 'cap')), // only ever lowers its worst risk, never builds intelligence
  // watches all four bars: grows when bankruptcy is the worst one, otherwise lowers its worst risk
  smart: (s) => (bankLevel(s) >= level(s, worst(s)) ? ready(s, CAP) : level(s, worst(s)) >= 3 ? ready(s, REDUCES(worst(s))) : undefined),
};
// The racing choice is the one that pays more each year. The cautious choice is the other one.
const options = (s) => (s.phase === 'crisis' ? CRISES[s.crisisIndex % CRISES.length] : DILEMMAS[s.dilemma]);
const paying = (s) => ((options(s).a.income || 0) >= (options(s).b.income || 0) ? 'a' : 'b');
const costly = (s) => (paying(s) === 'a' ? 'b' : 'a');
let lcg = 1; const rand = () => ((lcg = (lcg * 1103515245 + 12345) % 2147483648) / 2147483648); // the random player's dice, not the game's
pickTech.random = (s) => (rand() < 0.5 ? ready(s, ALL.filter(() => rand() < 0.4)) : undefined);
const pickOption = { racer: paying, careful: costly, smart: (s) => (bankLevel(s) >= level(s, worst(s)) ? paying(s) : costly(s)), random: () => (rand() < 0.5 ? 'a' : 'b') };

function play(strategy, seed) {
  let s = newGame(seed);
  for (let guard = 0; guard < 200 && s.phase !== 'over'; guard++) {
    for (let n = 0; n < 20; n++) { const pick = pickTech[strategy](s); if (!pick) break; s = buy(s, pick); }
    s = endTurn(s).state;
    if (s.phase === 'dilemma' || s.phase === 'crisis') s = answer(s, pickOption[strategy](s)).state;
  }
  return s;
}

let bad = false;
const seen = new Set();
const results = {};
for (const strategy of ['racer', 'careful', 'smart', 'random']) {
  const counts = {};
  let cap = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const s = play(strategy, seed);
    const e = s.ending ?? 'unfinished';
    counts[e] = (counts[e] || 0) + 1;
    seen.add(e);
    cap += s.cap;
    if (s.blown ? s.turn > ROUNDS || s.hist.length !== s.turn : s.turn !== ROUNDS || s.hist.length !== ROUNDS) { console.log('a game lasts', ROUNDS, 'rounds unless an indicator blows past 5:', strategy, seed, s.turn); bad = true; }
    for (const k of ['cap', 'compute', ...METERS]) if (!Number.isFinite(s[k]) || s[k] < 0) bad = true;
    if (seed === 9 && strategy !== 'random' && JSON.stringify(play(strategy, 9)) !== JSON.stringify(s)) bad = true;
  }
  results[strategy] = counts;
  console.log(strategy.padEnd(8), 'avg AI level', (cap / 300).toFixed(1), JSON.stringify(counts));
}
// Every crisis is a decision: both options have a gain and a cost.
for (const [id, t] of Object.entries(TECHS)) if (t.parent !== 'root' && !TECHS[t.parent]) { console.log('missing parent:', id); bad = true; }
for (const [id, t] of Object.entries(TECHS)) if (![...METERS, 'income', 'compute'].some((k) => t.fx[k])) { console.log('every ability must move money or a risk level:', id); bad = true; }
// Every ability has a gain and a cost, and its gain lowers its own branch's risk.
const OWN = { cap: 'peer', safety: 'risk', people: 'unrest', geo: 'tension' };
const goodFx = (k, v) => (METERS.includes(k) ? v < 0 : v > 0);
for (const [id, t] of Object.entries(TECHS)) {
  const fx = Object.entries(t.fx).filter(([k, v]) => v && k !== 'cap');
  if (!fx.some(([k, v]) => goodFx(k, v)) || !fx.some(([k, v]) => !goodFx(k, v))) { console.log('needs a gain and a cost:', id); bad = true; }
  if (!((t.fx[OWN[t.branch]] || 0) < 0)) { console.log(`must lower ${OWN[t.branch]}:`, id); bad = true; }
}
// Every scenario and crisis option has a gain and a cost too.
for (const [id, c] of [...Object.entries(DILEMMAS), ...CRISES.map((c) => [c.id, c])]) for (const o of ['a', 'b']) {
  const fx = Object.entries(c[o] || {}).filter(([, v]) => v);
  if (!fx.some(([k, v]) => goodFx(k, v)) || !fx.some(([k, v]) => !goodFx(k, v))) { console.log('option needs a gain and a cost:', id, o); bad = true; }
}
for (const d of Object.values(DILEMMAS)) for (const o of ['a', 'b']) if (!Object.keys(d[o]).length) { console.log('an option does nothing'); bad = true; }
if (Object.values(results).length && (results.careful.aligned || results.racer.aligned)) { console.log('pure caution and pure racing must both fail'); bad = true; }
if (seen.size < 3) { console.log('different play should reach different endings:', [...seen]); bad = true; }
// The game is the same every time, so one known path must always win. Found by a look-ahead search.
const WIN = [['s1'], 'a', ['c1', 's2b'], 'a', ['p1'], 'b', [], 'b', ['c2b', 'g1'], 'a', ['s2a'], 'a', ['g2a', 'spy'], 'b'];
{
  let s = newGame(1);
  for (const step of WIN) {
    if (Array.isArray(step)) { for (const id of step) s = buy(s, id); s = endTurn(s).state; } else s = answer(s, step).state;
  }
  if (s.ending !== 'aligned') { console.log('the known winning path no longer wins:', s.ending, s.turn); bad = true; }
}
// The loss lesson needs the search to find a win from a fresh game, and the path it finds must really win.
{
  const { solve } = await import('../src/solver.js');
  const path = solve(newGame(1));
  let s = newGame(1);
  for (const [k, x] of path || []) s = k === 'buy' ? buy(s, x) : k === 'sign' ? answer(s, x).state : endTurn(s).state;
  if (!path || s.ending !== 'aligned') { console.log('the solver must find a real win from the start'); bad = true; }
}
if ((results.random?.aligned || 0) > 6) { console.log('random play should almost never win:', results.random.aligned); bad = true; }
// The philosophy layer covers every choice the player can make, every indicator and every ending.
{
  const { PHILOSOPHY: P } = await import('../src/philosophy.js');
  const { TIMELINE } = await import('../src/game.js');
  for (const id of TIMELINE) for (const o of ['a', 'b']) if (!P.orders[id]?.[o]?.lens) { console.log('scenario order needs a philosophy line:', id, o); bad = true; }
  for (const id of Object.keys(TECHS)) if (!P.techs[id]?.lens) { console.log('ability needs a philosophy line:', id); bad = true; }
  for (const m of [...METERS, 'income']) if (!P.meters[m]?.lens) { console.log('indicator needs a philosophy line:', m); bad = true; }
  for (const e of ['loss', 'revolt', 'war', 'overtaken', 'broke']) if (!P.endings[e]) { console.log('ending needs a reflection:', e); bad = true; }
  for (const g of ['utopia', 'fragile', 'cage']) if (!P.world[g]) { console.log('world grade needs a reflection:', g); bad = true; }
  const arts = TIMELINE.map((id) => DILEMMAS[id].art);
  if (new Set(arts).size !== arts.length) { console.log('two scenarios share a picture:', arts); bad = true; }
}
// Every indicator a yearly scenario moves has a news or research link, and so do the year's rival breakthrough and incident.
{
  const { EVIDENCE } = await import('../src/evidence.js');
  const { RELATED, YEAR_SOURCES } = await import('../src/related.js');
  const { TIMELINE } = await import('../src/game.js');
  for (const id of TIMELINE) for (const o of ['a', 'b']) for (const k of [...METERS, 'income']) {
    if (!DILEMMAS[id][o][k]) continue;
    if (!EVIDENCE[`${id}.${o}.${k}`] && !EVIDENCE[RELATED[`${id}.${o}.${k}`]]) { console.log('no source for', `${id}.${o}.${k}`); bad = true; }
  }
  for (const v of Object.values(YEAR_SOURCES)) if (!EVIDENCE[v]) { console.log('no year source', v); bad = true; }
}
// Each route in the atlas must reach its world with any seed. Grades match worldOf in src/main.js.
{
  const { ROUTES } = await import('../src/routes.js');
  const want = { utopia: [4, 5], fragile: [2, 3], cage: [0, 1] };
  for (const [k, R] of Object.entries(ROUTES)) for (const seed of [1, 777, 123456]) {
    let s = newGame(seed);
    for (const [buys, opt] of R) {
      for (const id of buys) if (s.phase !== 'over') s = buy(s, id);
      if (s.phase !== 'over') s = endTurn(s).state;
      if (s.phase !== 'over' && opt) s = answer(s, opt).state;
    }
    if (!want[k]) { if (s.ending !== k) { console.log('route no longer reaches', k, s.ending); bad = true; } continue; }
    const n = [level(s, 'unrest') <= 2, !!s.owned.p3b, level(s, 'risk') <= 2, !!s.owned.g4, !!s.owned.p3a].filter(Boolean).length;
    if (s.ending !== 'aligned' || n < want[k][0] || n > want[k][1]) { console.log('route no longer reaches', k, s.ending, n); bad = true; }
  }
}
console.log(bad ? 'FAIL' : 'OK');
process.exit(bad ? 1 : 0);
