// The rules of the story game. No player-facing text lives here.
// Six decisions. Each has two choices: "fast" keeps the lead, "careful" protects safety.

export const SCENES = ['test', 'loop', 'contract', 'engineer', 'treaty', 'release'];
export const TREATY_SCENE = 'treaty';

const START = { cap: 30, safety: 20, rival: 28 };
const FAST = { cap: 13, safety: -4 };
const CAREFUL = { cap: 5, safety: 9 };
const RIVAL_STEP = 11; // the rival is set: it advances the same amount every turn
const RIVAL_STEP_UNDER_TREATY = 3;

export function newStory() {
  return { index: 0, ...START, picks: [], treaty: false, over: false, ending: null };
}

export function choose(state, pick) {
  if (state.over) return state;
  const s = { ...state, picks: [...state.picks, pick] };
  const fx = pick === 'fast' ? FAST : CAREFUL;
  s.cap = state.cap + fx.cap;
  s.safety = Math.max(0, state.safety + fx.safety);
  if (SCENES[state.index] === TREATY_SCENE && pick === 'careful') s.treaty = true;
  s.rival = state.rival + (s.treaty ? RIVAL_STEP_UNDER_TREATY : RIVAL_STEP);
  s.index = state.index + 1;
  if (s.index >= SCENES.length) {
    s.over = true;
    s.ending = endingFor(s);
  }
  return s;
}

// THE ARGUMENT IS ENCODED HERE. Change this rule if your argument is different.
//   Mostly fast                      -> you win the race and lose control.
//   Mostly careful, no agreement     -> the rival overtakes you with a careless model.
//   Mostly careful, with agreement   -> every lab slows down together.
export function endingFor(s) {
  const careful = s.picks.filter((p) => p === 'careful').length;
  if (careful < 3) return 'loss';
  return s.treaty ? 'held' : 'overtaken';
}
