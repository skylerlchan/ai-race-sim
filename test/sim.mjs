// Runs the engine with placeholder minds across many seeds and prints outcome counts.
// Usage: node test/sim.mjs
import { newGame, step, viewFor } from '../src/engine.js';
import { decide } from '../src/minds.js';

function play(minds, seed) {
  let s = newGame({ minds, seed });
  while (!s.over) {
    const choices = {};
    for (const lab of s.labs) choices[lab.id] = decide(lab.mind, viewFor(s, lab.id)).action;
    s = step(s, choices);
  }
  return s;
}

const lineups = {
  'all own leadership': { us1: 'rival', us2: 'rival', cn1: 'rival', cn2: 'rival' },
  'Kant at Anthropic': { us1: 'kant', us2: 'rival', cn1: 'rival', cn2: 'rival' },
  'Mill at DeepSeek': { us1: 'rival', us2: 'rival', cn1: 'rival', cn2: 'mill' },
  'Aristotle at OpenAI': { us1: 'rival', us2: 'aristotle', cn1: 'rival', cn2: 'rival' },
  'all race at any cost': { us1: 'racer', us2: 'racer', cn1: 'racer', cn2: 'racer' },
};

let failed = false;
for (const [name, minds] of Object.entries(lineups)) {
  const counts = {};
  let turns = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const s = play(minds, seed);
    const key = s.outcome.type + (s.outcome.type === 'paused' || s.outcome.type === 'no_breakthrough' ? '' : ':' + s.outcome.lab);
    counts[key] = (counts[key] || 0) + 1;
    turns += s.outcome.turn;
    if (s.labs.some((l) => !Number.isFinite(l.cap) || !Number.isFinite(l.safety) || l.safety < 0)) failed = true;
    // Determinism: same seed and choices must give the same result.
    if (seed === 7 && JSON.stringify(play(minds, 7)) !== JSON.stringify(s)) failed = true;
  }
  console.log(name.padEnd(26), 'avg turns', (turns / 200).toFixed(1), JSON.stringify(counts));
}
console.log(failed ? 'FAIL' : 'OK: finite values, deterministic');
process.exit(failed ? 1 : 0);
