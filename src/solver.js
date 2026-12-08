// Finds a winning way to finish a game from any state. The game has no dice, so a found path always works.
// Used after a loss to show the player the decision that lost the game and what would have won instead.
// It is a beam search: it keeps the most promising states each step, so it can miss a rare win, never invent one.
import { TECHS, METERS, buy, endTurn, answer, statusOf } from './game.js';

// How promising a state is: a win beats everything, a loss is worst, otherwise keep the worst bar low.
function score(s) {
  if (s.phase === 'over') return s.ending === 'aligned' ? 1e6 : -1e6 + s.turn * 1000;
  const bars = [...METERS.map((m) => s[m]), 6 - Math.max(0, s.income)];
  return -(Math.max(...bars) * 100 + bars.reduce((a, b) => a + b * b, 0)) + s.compute;
}

// Every next step from a state: sign either order, or buy up to two abilities and end the year.
function steps(s) {
  if (s.phase === 'dilemma' || s.phase === 'crisis') return ['a', 'b'].map((o) => ({ s: answer(s, o).state, acts: [['sign', o]] }));
  const out = [{ s: endTurn(s).state, acts: [['end']] }];
  for (const a of Object.keys(TECHS).filter((id) => statusOf(s, id) === 'ready')) {
    const s1 = buy(s, a);
    if (s1.phase === 'over') continue;
    out.push({ s: endTurn(s1).state, acts: [['buy', a], ['end']] });
    for (const b of Object.keys(TECHS).filter((id) => statusOf(s1, id) === 'ready' && id > a)) {
      const s2 = buy(s1, b);
      if (s2.phase !== 'over') out.push({ s: endTurn(s2).state, acts: [['buy', a], ['buy', b], ['end']] });
    }
  }
  return out;
}

// A list of actions that wins from this state, or null if none was found.
export function solve(start, width = 40) {
  if (start.phase === 'over') return start.ending === 'aligned' ? [] : null;
  let beam = [{ s: start, acts: [] }];
  for (let depth = 0; depth < 40; depth++) {
    const next = [];
    for (const b of beam) {
      if (b.s.phase === 'over') { next.push(b); continue; }
      for (const st of steps(b.s)) next.push({ s: st.s, acts: [...b.acts, ...st.acts] });
    }
    next.sort((x, y) => score(y.s) - score(x.s));
    beam = next.slice(0, width);
    const win = beam.find((b) => b.s.phase === 'over' && b.s.ending === 'aligned');
    if (win) return win.acts;
    if (beam.every((b) => b.s.phase === 'over')) return null;
  }
  return null;
}

// Given the states before each of the player's moves, finds the last one from which a win was still possible.
// Winning only gets harder as the game goes on, so a binary search over the moves is enough.
export function turningPoint(trail) {
  let lo = -1, hi = trail.length - 1; // lo: last index known winnable, hi: first index known lost (checked below)
  if (!solve(trail[0].state)) return null; // the game could not be won from the start (the tutorial's lost game)
  lo = 0;
  const lastFix = solve(trail[hi].state);
  if (lastFix) return { index: hi, fix: lastFix }; // still winnable right before the last move, so the last move lost it
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (solve(trail[mid].state)) lo = mid; else hi = mid;
  }
  return { index: lo, fix: solve(trail[lo].state) };
}

// In a worker, answer the page's request without freezing the ending screen.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = (e) => self.postMessage(turningPoint(e.data));
}
