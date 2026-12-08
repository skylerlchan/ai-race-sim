// The whole game: a tech tree, AI XP, four risk meters, a rival, a scenario most turns and a crisis every third turn.
// No player-facing text lives here. Abilities follow the AI 2027 report. Crises and the geopolitics
// branch follow AI 2040: Plan A. "compute" is the player's money, in billions of dollars.

export const GOAL = 100; // AI XP that counts as superintelligence

// The four risks. Each holds 0 to 100 points and shows as a level from 1 (safe) to 5 (breaking).
// risk = loss of control over the AI, unrest = society, env = environment, tension = geopolitics.
export const METERS = ['risk', 'unrest', 'env', 'tension'];
export const levelOf = (points) => Math.min(5, 1 + Math.floor(Math.max(0, points) / 20));
export const DRAIN = [0, 0, 0, 0, 2, 5]; // AI XP lost every turn, by level
export const SAFE_LEVEL = 3; // the highest AI risk level you may win with
const ENDS = { risk: 'loss', unrest: 'revolt', tension: 'war' }; // two turns at level 5 end the game

// fx keys: cap, compute, income, growth (AI XP per turn), rival, rivalStep, theftProof, and the four meters
export const TECHS = {
  // ---- intelligence ----
  c1: { branch: 'cap', parent: 'root', cost: 4, pos: [95, 0], icon: 'code', fx: { cap: 10, income: 1, unrest: 6, env: 4 } },
  c2a: { branch: 'cap', parent: 'c1', cost: 6, pos: [170, -18], icon: 'learn', fx: { cap: 12, risk: 12 } },
  c2b: { branch: 'cap', parent: 'c1', cost: 6, pos: [170, 18], icon: 'server', fx: { cap: 6, income: 2, env: 20, unrest: 4 } },
  c3a: { branch: 'cap', parent: 'c2a', cost: 7, pos: [245, -26], icon: 'wave', fx: { cap: 16, risk: 24 } },
  c3b: { branch: 'cap', parent: 'c2a', cost: 9, pos: [245, -6], icon: 'bot', fx: { cap: 18, income: 1, unrest: 16, risk: 8, tension: 8 } },
  c4: { branch: 'cap', parent: 'c3b', cost: 12, pos: [315, -8], icon: 'loop', fx: { cap: 12, growth: 3, risk: 22, tension: 12 } },
  c5: { branch: 'cap', parent: 'c4', cost: 16, pos: [380, -8], icon: 'star', need: { risk: 4 }, fx: { cap: 26, risk: 26, unrest: 12, tension: 14 } },
  cx: { branch: 'cap', parent: 'c2b', cost: 5, pos: [245, 20], icon: 'plus', repeat: 2, fx: { cap: 6, env: 12, tension: 4 } },
  // ---- safety ----
  s1: { branch: 'safety', parent: 'root', cost: 3, pos: [95, 0], icon: 'flask', fx: { risk: -8 } },
  s2a: { branch: 'safety', parent: 's1', cost: 6, pos: [170, -18], icon: 'eye', fx: { risk: -12 } },
  s2b: { branch: 'safety', parent: 's1', cost: 5, pos: [170, 18], icon: 'lock', fx: { risk: -4, tension: -4, theftProof: 1 } },
  s3a: { branch: 'safety', parent: 's2a', cost: 7, pos: [245, -26], icon: 'watch', fx: { risk: -14 } },
  s3b: { branch: 'safety', parent: 's2a', cost: 8, pos: [245, -6], icon: 'heart', fx: { risk: -16, cap: -4 } },
  s4: { branch: 'safety', parent: 's3b', cost: 10, pos: [315, -8], icon: 'glass', fx: { risk: -24, cap: -8 } },
  sx: { branch: 'safety', parent: 's2b', cost: 4, pos: [245, 20], icon: 'plus', repeat: 2, fx: { risk: -7 } },
  // ---- society ----
  p1: { branch: 'people', parent: 'root', cost: 3, pos: [95, 0], icon: 'book', fx: { unrest: -8, tension: -3 } },
  p2a: { branch: 'people', parent: 'p1', cost: 4, pos: [170, -18], icon: 'horn', fx: { unrest: -6, risk: -5 } },
  p2b: { branch: 'people', parent: 'p1', cost: 6, pos: [170, 14], icon: 'case', fx: { unrest: -14, income: -1 } },
  p3a: { branch: 'people', parent: 'p2a', cost: 7, pos: [245, -22], icon: 'pillars', fx: { risk: -8, unrest: -6, cap: -3 } },
  p3b: { branch: 'people', parent: 'p2b', cost: 9, pos: [245, 8], icon: 'coins', fx: { unrest: -20, income: -1 } },
  px: { branch: 'people', parent: 'p3b', cost: 4, pos: [315, 6], icon: 'plus', repeat: 2, fx: { unrest: -7 } },
  pe: { branch: 'people', parent: 'p1', cost: 5, pos: [170, 44], icon: 'leaf', fx: { env: -16, income: -1 } },
  pe2: { branch: 'people', parent: 'pe', cost: 6, pos: [245, 38], icon: 'drop', fx: { env: -14, unrest: -3 } },
  pex: { branch: 'people', parent: 'pe2', cost: 4, pos: [315, 32], icon: 'plus', repeat: 2, fx: { env: -9 } },
  // ---- geopolitics ----
  g1: { branch: 'geo', parent: 'root', cost: 3, pos: [95, 0], icon: 'radar', fx: { tension: -6, rival: -2 } },
  g2a: { branch: 'geo', parent: 'g1', cost: 5, pos: [170, 13], icon: 'wall', fx: { rivalStep: -1, tension: 14 } },
  g2b: { branch: 'geo', parent: 'g1', cost: 5, pos: [170, -13], icon: 'scan', fx: { tension: -14 } },
  spy: { branch: 'geo', parent: 'g2a', cost: 4, pos: [245, 13], icon: 'spy', repeat: 2, fx: { rival: -5, cap: 4, tension: 10 } },
  sab: { branch: 'geo', parent: 'spy', cost: 7, pos: [315, 11], icon: 'bolt', repeat: 3, fx: { rival: -14, tension: 24 } },
  g4: { branch: 'geo', parent: 'g2b', cost: 11, pos: [245, -13], icon: 'hands', fx: { rivalStep: -2, tension: -18, cap: -4 } },
  g5: { branch: 'geo', parent: 'g4', cost: 7, pos: [315, -11], icon: 'switch', fx: { tension: -12, risk: -10 } },
};

// Each scenario: the scene art, the meter it is about, and two options.
export const DILEMMAS = {
  test: { art: 'test', tag: 'risk', a: { cap: 6, risk: 10, unrest: 2 }, b: { risk: -6, rival: 4 } },
  successor: { art: 'loop', tag: 'risk', a: { cap: 10, risk: 14 }, b: { risk: -4, rival: 4 } },
  lied: { art: 'test', tag: 'risk', a: { cap: 4, risk: 14 }, b: { cap: -8, risk: -10 } },
  engineer: { art: 'engineer', tag: 'risk', a: { cap: 3, risk: 6, unrest: 10 }, b: { risk: -8, cap: -2, rival: 3 } },
  board: { art: 'treaty', tag: 'risk', a: { cap: 4, risk: 6, unrest: 3 }, b: { risk: -6, cap: -3 } },
  jobs: { art: 'engineer', tag: 'unrest', a: { compute: 6, unrest: 14 }, b: { compute: 1, unrest: -3 } },
  fakes: { art: 'release', tag: 'unrest', a: { unrest: 12 }, b: { cap: -4, unrest: -6 } },
  weights: { art: 'release', tag: 'unrest', a: { unrest: -10, rival: 10, risk: 8 }, b: { unrest: 5 } },
  open: { art: 'release', tag: 'unrest', a: { unrest: 8, compute: -2 }, b: { unrest: -6, rival: 6, tension: -6 } },
  town: { art: 'held', tag: 'env', a: { income: 1, unrest: 5, env: 12 }, b: { compute: -4, unrest: -4 } },
  power: { art: 'held', tag: 'env', a: { compute: 6, unrest: 4, env: 16 }, b: { compute: -3, env: -4 } },
  grid: { art: 'loop', tag: 'env', a: { income: 1, unrest: 6, env: 8 }, b: { compute: -4, unrest: -5 } },
  contract: { art: 'contract', tag: 'tension', a: { compute: 8, unrest: 6, tension: 10 }, b: { unrest: -3 } },
  pause: { art: 'treaty', tag: 'tension', a: { cap: 4, tension: 10 }, b: { rival: -8, cap: -4, risk: -4, tension: -8 } },
  chips: { art: 'contract', tag: 'tension', a: { rival: -6, tension: 12 }, b: { rival: 6 } },
  hotline: { art: 'treaty', tag: 'tension', a: { cap: 2, tension: 8 }, b: { tension: -10, compute: -2 } },
};
const DILEMMA_IDS = Object.keys(DILEMMAS);

// A crisis arrives every third turn, in this order. It tests one thing the player did or did not do.
// needs: { tech } or { stat, max } where max is the highest level allowed.
export const CRISES = [
  { id: 'water', year: 2027, art: 'held', needs: { stat: 'env', max: 2 }, pass: { unrest: -4 }, fail: { unrest: 12 } },
  { id: 'ballot', year: 2028, art: 'held', needs: { stat: 'unrest', max: 2 }, pass: { compute: 4 }, fail: { unrest: 14 } },
  { id: 'theft', year: 2029, art: 'engineer', needs: { tech: 's2b' }, pass: { tension: -4 }, fail: { rival: 12, tension: 6 } },
  { id: 'covert', year: 2029, art: 'treaty', needs: { tech: 'g1' }, pass: { rival: -6 }, fail: { rival: 10, tension: 8 } },
  { id: 'safetycase', year: 2031, art: 'test', needs: { tech: 's2a' }, pass: { risk: -6 }, fail: { risk: 16, unrest: 8 } },
  { id: 'dividend', year: 2033, art: 'held', needs: { tech: 'p3b' }, pass: { unrest: -8 }, fail: { unrest: 16 } },
  { id: 'dissolve', year: 2034, art: 'treaty', needs: { tech: 'g4' }, pass: { tension: -8 }, fail: { tension: 18, rivalStep: 1 } },
  { id: 'pause', year: 2035, art: 'contract', needs: { stat: 'risk', max: 3 }, pass: { risk: -6, unrest: -4 }, fail: { risk: 10, tension: 10 } },
  { id: 'work', year: 2036, art: 'engineer', needs: { tech: 'p2b' }, pass: { unrest: -6 }, fail: { unrest: 14 } },
  { id: 'trust', year: 2039, art: 'loop', needs: { tech: 's3a' }, pass: { risk: -8 }, fail: { risk: 16 } },
];
export const CRISIS_EVERY = 3;
// Investors pay out when AI XP crosses these marks.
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
    seed, draws: 0, turn: 1, phase: 'build', // build | dilemma | crisis | over
    cap: 20, compute: 7, income: 3, growth: 0,
    risk: 10, unrest: 10, env: 10, tension: 10,
    rival: 10, rivalStep: 4, theftProof: 0,
    owned: { root: 1 }, counts: {}, last: null, dilemma: null, seen: [], accidents: 0,
    hot: { risk: 0, unrest: 0, tension: 0 }, peak: 1,
    crisisIndex: 0, crisis: null, paid: [], news: [],
    ending: null, endless: false, won: false,
  };
}

export const level = (s, m) => levelOf(s[m]);
// AI XP the lab loses this turn because meters sit at level 4 or 5.
export const drainOf = (s) => METERS.reduce((sum, m) => sum + DRAIN[level(s, m)], 0);
// A tense rival races harder.
export const rivalSpeed = (s) => s.rivalStep + (level(s, 'tension') >= 5 ? 2 : level(s, 'tension') >= 4 ? 1 : 0);
// Chance of an incident each turn, by AI risk level.
export const INCIDENT = [0, 0.03, 0.08, 0.16, 0.3, 0.5];

export function costOf(s, id) {
  const t = TECHS[id];
  return t.cost + (t.repeat ? t.repeat * (s.counts[id] || 0) : 0);
}

// The meter levels an ability demands before it can be unlocked.
export function unmet(s, id) {
  return Object.entries(TECHS[id].need || {}).filter(([k, v]) => level(s, k) > v).map(([k, v]) => ({ stat: k, max: v }));
}

function fund(s) {
  for (const [mark, amount] of FUNDING) {
    if (s.cap >= mark && !s.paid.includes(mark)) { s.paid.push(mark); s.compute += amount; s.news.push({ type: 'funding', amount }); }
  }
}

// The game opens at the end of 2026. Each year after that takes two turns.
export const yearOf = (s) => 2026 + Math.ceil((s.turn - 1) / 2);
export const crisisPassed = (s, c) => (c.needs.tech ? !!s.owned[c.needs.tech] : level(s, c.needs.stat) <= c.needs.max);
// The next crisis and how many turns away it is. The player sees what it is only one turn ahead,
// unless they track the world's compute.
export function incoming(s) {
  const left = CRISIS_EVERY - (s.turn % CRISIS_EVERY);
  return { crisis: CRISES[s.crisisIndex % CRISES.length], turns: left, known: left <= 1 || !!s.owned.g1 };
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
  for (const m of METERS) s[m] = clamp(s[m], 0, 100);
  s.income = Math.max(1, s.income);
  s.rivalStep = Math.max(1, s.rivalStep);
  s.rival = Math.max(0, s.rival);
  s.compute = Math.max(0, s.compute);
  s.peak = Math.max(s.peak, ...METERS.map((m) => level(s, m)));
}

export function buy(state, id) {
  if (state.phase !== 'build') return state;
  const st = statusOf(state, id);
  if (st !== 'ready') return state;
  const s = structuredClone(state);
  s.compute -= costOf(s, id);
  s.owned[id] = 1;
  s.counts[id] = (s.counts[id] || 0) + 1;
  s.last = TECHS[id].branch;
  apply(s, TECHS[id].fx);
  fund(s);
  return s;
}

function finish(s, ending, events) {
  s.phase = 'over';
  s.ending = ending;
  events.push({ type: 'ending', ending });
}

const TAG_OF = { cap: 'risk', safety: 'risk', people: 'unrest', geo: 'tension' };

// Ends the turn. Returns { state, events }.
export function endTurn(state) {
  if (state.phase !== 'build') return { state, events: [] };
  const s = structuredClone(state);
  const events = [];
  // a stronger AI pushes every risk up on its own
  const drift = { risk: Math.floor(s.cap / 30), unrest: s.cap >= 60 ? 2 : 0, env: s.cap >= 40 ? 1 : 0, tension: s.cap >= 50 || s.rival >= 50 ? 2 : 0 };
  if (level(s, 'env') >= 4) drift.unrest += level(s, 'env') >= 5 ? 6 : 3; // a damaged environment turns people against you
  apply(s, drift);
  const drain = drainOf(s);
  s.cap = Math.max(0, s.cap + s.growth - drain);
  if (drain) events.push({ type: 'drain', amount: drain });
  fund(s);
  s.rival += rivalSpeed(s);
  s.compute += s.income;

  if (rng(s) < INCIDENT[level(s, 'risk')]) {
    s.accidents++;
    apply(s, { unrest: 10, compute: -2, risk: -4 });
    events.push({ type: 'accident' });
  }

  // two turns in a row at level 5 ends the game
  for (const m of Object.keys(ENDS)) {
    s.hot[m] = level(s, m) >= 5 ? s.hot[m] + 1 : 0;
    if (s.hot[m] >= 2 && !s.endless) { finish(s, ENDS[m], events); return { state: s, events }; }
  }
  if (s.rival >= GOAL && s.cap < GOAL && !s.endless) { finish(s, 'overtaken', events); return { state: s, events }; }
  if (s.cap >= GOAL && !s.won && level(s, 'risk') <= SAFE_LEVEL) { s.won = true; finish(s, 'aligned', events); return { state: s, events }; }

  s.turn++;
  if (s.turn % CRISIS_EVERY === 0) {
    s.crisis = CRISES[s.crisisIndex % CRISES.length].id;
    s.phase = 'crisis';
    return { state: s, events };
  }
  // the scenario depends on what the lab just built and on its worst risk
  const worst = METERS.reduce((a, m) => (s[m] > s[a] ? m : a), 'risk');
  const pool = [];
  for (const d of DILEMMA_IDS) {
    if (s.seen.slice(-7).includes(d)) continue;
    const tag = DILEMMAS[d].tag;
    const weight = 1 + (tag === TAG_OF[s.last] ? 3 : 0) + (tag === worst ? 2 : 0);
    for (let i = 0; i < weight; i++) pool.push(d);
  }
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
  return { state: s, events };
}

// The player has seen the crisis. Apply what their earlier choices earned them.
export function resolveCrisis(state) {
  if (state.phase !== 'crisis') return { state, events: [] };
  const s = structuredClone(state);
  const events = [];
  const c = CRISES[s.crisisIndex % CRISES.length];
  apply(s, crisisPassed(s, c) ? c.pass : c.fail);
  s.crisisIndex++;
  s.crisis = null;
  s.phase = 'build';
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

export const score = (s) => Math.round(s.turn * 5 + Math.min(s.cap, 200) + (400 - METERS.reduce((sum, m) => sum + s[m], 0)) / 4 - s.accidents * 10);

// What the stats would be after an effect. Used to preview a move before the player commits.
export function after(state, fx) {
  const s = structuredClone(state);
  apply(s, fx);
  return s;
}
