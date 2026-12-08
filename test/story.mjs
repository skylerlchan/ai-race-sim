// Plays all 64 possible paths and prints how many reach each ending.
// Usage: node test/story.mjs
import { SCENES, newStory, choose } from '../src/story.js';
const counts = {};
let bad = false;
for (let mask = 0; mask < 2 ** SCENES.length; mask++) {
  let s = newStory();
  for (let i = 0; i < SCENES.length; i++) s = choose(s, (mask >> i) & 1 ? 'careful' : 'fast');
  if (!s.over || !s.ending || s.picks.length !== SCENES.length || !Number.isFinite(s.cap)) bad = true;
  counts[s.ending] = (counts[s.ending] || 0) + 1;
}
const allFast = SCENES.reduce((s) => choose(s, 'fast'), newStory());
const allCareful = SCENES.reduce((s) => choose(s, 'careful'), newStory());
console.log(counts, 'all fast:', allFast.ending, allFast.cap, 'all careful:', allCareful.ending, allCareful.cap, 'rival', allCareful.rival);
if (allFast.ending !== 'loss' || allCareful.ending !== 'held' || Object.keys(counts).length !== 3) bad = true;
console.log(bad ? 'FAIL' : 'OK: 64 paths, 3 endings reachable');
process.exit(bad ? 1 : 0);
