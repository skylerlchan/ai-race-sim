// The whole game: a tech tree, five stats, a rival, a dilemma most turns and a crisis every third turn.
// No player-facing text lives here. Abilities follow the AI 2027 report. Crises follow the
// year-by-year outline of AI 2040: Plan A. "compute" is the player's money, in billions of dollars.

export const GOAL = 100; // capability that counts as superintelligence

// fx keys: cap, safety, happy (societal stability), env (environmental damage), compute, income, growth (capability per turn),
// acc (accident-rate points), rival, rivalStep, theftProof
export const TECHS = {
  // ---- capability ----
  c1: { branch: 'cap', parent: 'root', cost: 4, pos: [95, 0], icon: 'code', fx: { cap: 10, income: 1, happy: -2, env: 3 } },
  c2a: { branch: 'cap', parent: 'c1', cost: 6, pos: [170, -18], icon: 'learn', fx: { cap: 12, safety: -3 } },
  c2b: { branch: 'cap', parent: 'c1', cost: 6, pos: [170, 18], icon: 'server', fx: { cap: 6, income: 2, happy: -3, env: 12 } },
  c3a: { branch: 'cap', parent: 'c2a', cost: 8, pos: [245, -26], icon: 'wave', fx: { cap: 16, safety: -8 } },
  c3b: { branch: 'cap', parent: 'c2a', cost: 9, pos: [245, -6], icon: 'bot', need: { safety: 25 }, fx: { cap: 18, income: 1, happy: -6, env: 5 } },
  c4: { branch: 'cap', parent: 'c3b', cost: 12, pos: [315, -8], icon: 'loop', need: { safety: 40, happy: 35 }, fx: { cap: 14, growth: 4, safety: -8, env: 6 } },
  c5: { branch: 'cap', parent: 'c4', cost: 16, pos: [380, -8], icon: 'star', need: { safety: 55, happy: 40 }, fx: { cap: 30, safety: -10, env: 8 } },
  cx: { branch: 'cap', parent: 'c2b', cost: 5, pos: [245, 20], icon: 'plus', repeat: 2, fx: { cap: 6, env: 7 } },
  spy: { branch: 'cap', parent: 'c1', cost: 5, pos: [170, 54], icon: 'spy', repeat: 3, fx: { rival: -8, happy: -5 } },
  // ---- safety ----
  s1: { branch: 'safety', parent: 'root', cost: 3, pos: [95, 0], icon: 'flask', fx: { safety: 8 } },
  s2a: { branch: 'safety', parent: 's1', cost: 6, pos: [170, -18], icon: 'eye', fx: { safety: 12 } },
  s2b: { branch: 'safety', parent: 's1', cost: 5, pos: [170, 18], icon: 'lock', fx: { safety: 4, theftProof: 1 } },
  s3a: { branch: 'safety', parent: 's2a', cost: 7, pos: [245, -26], icon: 'watch', fx: { safety: 10, acc: -5 } },
  s3b: { branch: 'safety', parent: 's2a', cost: 8, pos: [245, -6], icon: 'heart', fx: { safety: 14, cap: -4 } },
  s4: { branch: 'safety', parent: 's3b', cost: 10, pos: [315, -8], icon: 'glass', fx: { safety: 20, cap: -8 } },
  sx: { branch: 'safety', parent: 's2b', cost: 4, pos: [245, 20], icon: 'plus', repeat: 2, fx: { safety: 5 } },
  // ---- society ----
  p1: { branch: 'people', parent: 'root', cost: 3, pos: [95, 0], icon: 'book', fx: { happy: 8, rival: 3 } },
  p2a: { branch: 'people', parent: 'p1', cost: 4, pos: [170, -18], icon: 'horn', fx: { happy: 6, safety: 4 } },
  p2b: { branch: 'people', parent: 'p1', cost: 6, pos: [170, 18], icon: 'case', fx: { happy: 12, income: -1 } },
  p3a: { branch: 'people', parent: 'p2a', cost: 7, pos: [245, -24], icon: 'pillars', fx: { safety: 8, happy: 6, cap: -3 } },
  p3b: { branch: 'people', parent: 'p2b', cost: 9, pos: [245, 18], icon: 'coins', fx: { happy: 18, income: -1 } },
  p4: { branch: 'people', parent: 'p3a', cost: 12, pos: [315, -22], icon: 'hands', fx: { rivalStep: -4, happy: 8, cap: -4 } },
  pe: { branch: 'people', parent: 'p1', cost: 5, pos: [170, 54], icon: 'leaf', fx: { env: -16, happy: 5, income: -1 } },
  pe2: { branch: 'people', parent: 'pe', cost: 6, pos: [245, 60], icon: 'drop', fx: { env: -12, happy: 5 } },
  px: { branch: 'people', parent: 'p3b', cost: 4, pos: [315, 14], icon: 'plus', repeat: 2, fx: { happy: 6 } },
};

// Each dilemma: the scene art to show and two options. "theft" is scaled down by locked weights.
export const DILEMMAS = {
  test: { art: 'test', a: { cap: 6, safety: -6, happy: -2 }, b: { safety: 6, rival: 5 } },
  contract: { art: 'contract', a: { compute: 8, happy: -6 }, b: { happy: 4 } },
  engineer: { art: 'engineer', a: { cap: 3, safety: -4, happy: -8 }, b: { safety: 8, cap: -2, rival: 4 } },
  pause: { art: 'treaty', a: { cap: 4, happy: -3 }, b: { rival: -8, cap: -4, safety: 4 } },
  weights: { art: 'release', a: { happy: 8, rival: 10, safety: -6 }, b: { happy: -4 } },
  successor: { art: 'loop', a: { cap: 12, safety: -8 }, b: { safety: 4, rival: 4 } },
  lied: { art: 'test', a: { cap: 5, safety: -10 }, b: { cap: -10, safety: 10 } },
  jobs: { art: 'engineer', a: { compute: 6, happy: -10 }, b: { compute: 1, happy: 2 } },
  fakes: { art: 'release', a: { happy: -8 }, b: { cap: -4, happy: 5 } },
  town: { art: 'held', a: { income: 1, happy: -5, env: 9 }, b: { compute: -4, happy: 4 } },
  power: { art: 'held', a: { compute: 6, happy: -5, env: 12 }, b: { compute: -3, happy: 4 } },
  grid: { art: 'loop', a: { income: 1, happy: -6, env: 6 }, b: { compute: -4, happy: 5 } },
  board: { art: 'treaty', a: { cap: 2, happy: -3 }, b: { safety: 6, cap: -3, happy: 3 } },
};
const DILEMMA_IDS = Object.keys(DILEMMAS);

// A crisis arrives every third turn, in this order. It tests one thing the player did or did not build.
// needs: { tech } or { stat, min }. fatal: the ending if the player fails with capability at 70 or more.
export const CRISES = [
  { id: 'ballot', year: 2028, art: 'held', needs: { stat: 'happy', min: 50 }, pass: { compute: 4 }, fail: { happy: -12 } },
  { id: 'theft', year: 2029, art: 'engineer', needs: { tech: 's2b' }, pass: { happy: 3 }, fail: { rival: 12 } },
  { id: 'covert', year: 2029, art: 'treaty', needs: { tech: 'spy' }, pass: { rival: -6 }, fail: { rival: 8 } },
  { id: 'safetycase', year: 2031, art: 'test', needs: { tech: 's2a' }, pass: { safety: 6 }, fail: { safety: -8, happy: -10 }, fatal: 'loss' },
  { id: 'dividend', year: 2033, art: 'held', needs: { tech: 'p3b' }, pass: { happy: 8 }, fail: { happy: -14 } },
  { id: 'dissolve', year: 2034, art: 'treaty', needs: { tech: 'p4' }, pass: { rivalStep: -1 }, fail: { rivalStep: 2 } },
  { id: 'pause', year: 2035, art: 'contract', needs: { stat: 'safety', min: 50 }, pass: { safety: 5, happy: 4 }, fail: { acc: 8 } },
  { id: 'work', year: 2036, art: 'engineer', needs: { tech: 'p2b' }, pass: { happy: 6 }, fail: { happy: -12 } },
  { id: 'trust', year: 2039, art: 'loop', needs: { tech: 's3a' }, pass: { safety: 8 }, fail: { safety: -10 }, fatal: 'loss' },
];
export const CRISIS_EVERY = 3;
// Investors pay out when capability crosses these marks.
export const FUNDING = [[40, 4], [60, 6], [80, 8]];

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

function rng(state) {
  // mulberry32, advanced by the number of draws so far, so a game replays from its seed
  let a = (state.seed + state.draws * 0x9e3779b9) >>> 0;
  state.draws++;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function newGame(seed = 1) {
  return {
    seed, draws: 0, turn: 1, phase: 'build', // build | dilemma | over
    cap: 20, safety: 15, happy: 60, env: 10, compute: 6, income: 3, growth: 0, acc: 0,
    rival: 10, rivalStep: 4, theftProof: 0,
    owned: { root: 1 }, counts: {}, dilemma: null, seen: [], accidents: 0,
    crisisIndex: 0, crisis: null, paid: [], news: [],
    ending: null, endless: false, won: false,
  };
}

export function accidentRate(s) {
  return clamp(Math.round(6 + 0.45 * s.cap - 0.6 * s.safety + s.acc), 1, 90);
}

export function costOf(s, id) {
  const t = TECHS[id];
  return t.cost + (t.repeat ? t.repeat * (s.counts[id] || 0) : 0);
}

// The safety and happiness a risky ability demands before it can be unlocked.
export function unmet(s, id) {
  return Object.entries(TECHS[id].need || {}).filter(([k, v]) => s[k] < v).map(([k, v]) => ({ stat: k, min: v }));
}

function fund(s) {
  for (const [mark, amount] of FUNDING) {
    if (s.cap >= mark && !s.paid.includes(mark)) { s.paid.push(mark); s.compute += amount; s.news.push({ type: 'funding', amount }); }
  }
}

// Stability lost each turn to environmental damage.
export const envDrag = (s) => (s.env >= 60 ? 3 : s.env >= 30 ? 1 : 0);

export const yearOf = (s) => 2027 + Math.floor((s.turn - 1) / 2);
export const crisisPassed = (s, c) => (c.needs.tech ? !!s.owned[c.needs.tech] : s[c.needs.stat] >= c.needs.min);
// The next crisis and how many turns away it is.
export function incoming(s) {
  const left = CRISIS_EVERY - (s.turn % CRISIS_EVERY);
  return { crisis: CRISES[s.crisisIndex % CRISES.length], turns: left };
}

export function statusOf(s, id) {
  const t = TECHS[id];
  if (s.owned[id] && !t.repeat) return 'owned';
  if (!s.owned[t.parent]) return 'locked';
  if (unmet(s, id).length) return 'gated';
  return s.compute >= costOf(s, id) ? 'ready' : 'poor';
}

function apply(s, fx, events) {
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'theft') continue;
    if (k === 'rival' && fx.theft && s.theftProof) { events?.push({ type: 'blocked' }); continue; }
    s[k] += v;
  }
  s.cap = Math.max(0, s.cap);
  s.safety = Math.max(0, s.safety);
  s.happy = clamp(s.happy, 0, 100);
  s.env = clamp(s.env, 0, 100);
  s.income = Math.max(1, s.income);
  s.rivalStep = Math.max(1, s.rivalStep);
  s.rival = Math.max(0, s.rival);
  s.compute = Math.max(0, s.compute);
}

export function buy(state, id) {
  if (state.phase !== 'build') return state;
  const st = statusOf(state, id);
  if (st !== 'ready') return state;
  const s = structuredClone(state);
  s.compute -= costOf(s, id);
  s.owned[id] = 1;
  s.counts[id] = (s.counts[id] || 0) + 1;
  apply(s, TECHS[id].fx);
  fund(s);
  return s;
}

function finish(s, ending, events) {
  s.phase = 'over';
  s.ending = ending;
  events.push({ type: 'ending', ending });
}

// Ends the turn. Returns { state, events }.
export function endTurn(state) {
  if (state.phase !== 'build') return { state, events: [] };
  const s = structuredClone(state);
  const events = [];
  s.cap += s.growth;
  fund(s);
  s.rival += s.rivalStep;
  s.compute += s.income;
  if (s.cap >= 60) s.happy = clamp(s.happy - 2, 0, 100); // people fear a strong AI unless you invest in them
  s.happy = clamp(s.happy - envDrag(s), 0, 100); // a damaged environment erodes stability every turn

  const rate = accidentRate(s);
  if (rng(s) < (rate / 100) * 0.7) {
    s.accidents++;
    const severe = s.cap >= 70 && rng(s) < Math.min(0.9, rate / 55);
    if (severe) { finish(s, 'loss', events); return { state: s, events }; }
    s.happy = clamp(s.happy - 10, 0, 100);
    s.compute = Math.max(0, s.compute - 2);
    s.safety += 3;
    events.push({ type: 'accident' });
  }

  if (s.happy <= 0) { finish(s, 'revolt', events); return { state: s, events }; }
  if (s.rival >= GOAL && s.cap < GOAL) { finish(s, 'overtaken', events); return { state: s, events }; }
  if (s.cap >= GOAL && !s.won && accidentRate(s) <= 15) { s.won = true; finish(s, 'aligned', events); return { state: s, events }; }

  s.turn++;
  if (s.turn % CRISIS_EVERY === 0) {
    s.crisis = CRISES[s.crisisIndex % CRISES.length].id;
    s.phase = 'crisis';
    return { state: s, events };
  }
  const pool = DILEMMA_IDS.filter((d) => !s.seen.slice(-6).includes(d));
  const pick = pool[Math.floor(rng(s) * pool.length)];
  s.dilemma = pick;
  s.seen.push(pick);
  s.phase = 'dilemma';
  return { state: s, events };
}

export function answer(state, option) {
  if (state.phase !== 'dilemma') return { state, events: [] };
  const s = structuredClone(state);
  const events = [];
  apply(s, DILEMMAS[s.dilemma][option], events);
  fund(s);
  s.dilemma = null;
  s.phase = 'build';
  if (s.happy <= 0) finish(s, 'revolt', events);
  return { state: s, events };
}

// The player has seen the crisis. Apply what their earlier choices earned them.
export function resolveCrisis(state) {
  if (state.phase !== 'crisis') return { state, events: [] };
  const s = structuredClone(state);
  const events = [];
  const c = CRISES[s.crisisIndex % CRISES.length];
  const passed = crisisPassed(s, c);
  apply(s, passed ? c.pass : c.fail);
  s.crisisIndex++;
  s.crisis = null;
  s.phase = 'build';
  if (!passed && c.fatal && s.cap >= 70) finish(s, c.fatal, events);
  else if (s.happy <= 0) finish(s, 'revolt', events);
  return { state: s, events };
}

// After winning, the player may keep going. The game then never ends on its own.
export function keepGoing(state) {
  const s = structuredClone(state);
  s.phase = 'build';
  s.ending = null;
  s.endless = true;
  s.turn++;
  return s;
}

export const score = (s) => Math.round(s.turn * 5 + s.happy + s.safety + Math.min(s.cap, 200) - s.accidents * 10);

// What the stats would be after an effect. Used to preview a move before the player commits.
export function after(state, fx) {
  const s = structuredClone(state);
  apply(s, fx);
  return s;
}
