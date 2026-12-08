// The whole game: seven yearly rounds, a tech tree, three risk meters plus bankruptcy, a scenario most turns and surprise crises.
// No player-facing text lives here. Abilities follow the AI 2027 report. Crises and the geopolitics
// branch follow AI 2040: Plan A. "compute" is the player's money, in billions of dollars.

export const ROUNDS = 7; // seven rounds, one year each: 2027 to 2033. Where the lab stands after the last one is the ending.
export const GOAL = 10; // the AI level that counts as recursive self-improvement
export const RIVAL_GOAL = 100; // the rival's hidden progress; it shows as a level out of 10
export const STRAIN = 10; // strain points that cost one AI level

// The four risks. Each is a whole level from 1 (safe) to 5 (breaking). Every effect moves a full level. There are no partial bars.
// risk = loss of control over the AI, unrest = society (jobs, datacenters, power bills), tension = geopolitics.
export const METERS = ['risk', 'unrest', 'tension', 'peer']; // peer: how close another lab is to winning the race
export const levelOf = (n) => Math.max(1, Math.min(5, Math.round(n)));
export const DRAIN = [0, 0, 0, 0, 0, 0]; // off: the AI level is no longer shown, so nothing drains it // strain added every turn, by risk level. Ten strain costs one AI level.
export const SAFE_LEVEL = 3; // the highest AI risk level you may win with
const ENDS = { risk: 'loss', unrest: 'revolt', tension: 'war', peer: 'overtaken' }; // two turns at level 5 end the game

// Every ability has a gain and a cost. Its gain always includes lowering its own branch's risk:
// intelligence lowers peer risk, safety AI incidents, society unrest, geopolitics geopolitics.
// fx keys: cap (AI level, whole levels only), compute, income, rival, rivalStep, theftProof, and the three risks
export const TECHS = {
  // ---- intelligence ----
  c1: { branch: 'cap', parent: 'root', cost: 4, pos: [95, 0], icon: 'code', fx: { income: 1, unrest: 1, peer: -1 } },
  c2b: { branch: 'cap', parent: 'c1', cost: 6, pos: [170, 18], icon: 'server', fx: { income: 2, unrest: 1, peer: -1 } },
  c3b: { branch: 'cap', parent: 'c1', cost: 8, pos: [170, -16], icon: 'bot', fx: { income: 2, unrest: 1, risk: 1, peer: -1 } },
  c4: { branch: 'cap', parent: 'c3b', cost: 11, pos: [245, -14], icon: 'loop', fx: { income: 2, risk: 1, tension: 1, peer: -1 } },
  c5: { branch: 'cap', parent: 'c4', cost: 14, pos: [320, -12], icon: 'star', fx: { income: 3, risk: 3, unrest: 1, tension: 1, peer: -2 } },
  // ---- safety ----
  s1: { branch: 'safety', parent: 'root', cost: 3, pos: [95, 0], icon: 'flask', fx: { risk: -1, income: -1 } },
  s2a: { branch: 'safety', parent: 's1', cost: 6, pos: [170, -18], icon: 'eye', fx: { risk: -1, income: -1 } },
  s2b: { branch: 'safety', parent: 's1', cost: 5, pos: [170, 18], icon: 'lock', fx: { risk: -1, tension: -1, income: -1 } },
  s3a: { branch: 'safety', parent: 's2a', cost: 7, pos: [245, -16], icon: 'watch', fx: { risk: -2, income: -1, peer: 1 } },
  // ---- society ----
  p1: { branch: 'people', parent: 'root', cost: 3, pos: [95, 0], icon: 'book', fx: { unrest: -1, income: -1 } },
  p2b: { branch: 'people', parent: 'p1', cost: 6, pos: [170, 14], icon: 'case', fx: { unrest: -1, income: -1 } },
  p3a: { branch: 'people', parent: 'p1', cost: 6, pos: [170, -18], icon: 'pillars', fx: { risk: -1, unrest: -1, income: -1, peer: 1 } },
  p3b: { branch: 'people', parent: 'p2b', cost: 9, pos: [245, 8], icon: 'coins', fx: { unrest: -2, income: -1 } },
  // ---- geopolitics ----
  g1: { branch: 'geo', parent: 'root', cost: 3, pos: [95, 0], icon: 'radar', fx: { tension: -1, income: -1 } },
  g2a: { branch: 'geo', parent: 'g1', cost: 5, pos: [170, 13], icon: 'wall', fx: { tension: -1, income: -1, peer: -1 } },
  g2b: { branch: 'geo', parent: 'g1', cost: 5, pos: [170, -13], icon: 'scan', fx: { tension: -1, income: -1 } },
  spy: { branch: 'geo', parent: 'g2a', cost: 4, pos: [245, 13], icon: 'spy', repeat: 2, fx: { tension: -1, income: -1, peer: -1 } },
  g4: { branch: 'geo', parent: 'g2b', cost: 11, pos: [245, -13], icon: 'hands', fx: { tension: -2, risk: -1, income: -1 } },
};

// Each scenario: the scene art, the meter it is about, and two options.
export const DILEMMAS = {
  test: { art: 'test', tag: 'risk', a: { income: 1, risk: 1, peer: -1 }, b: { risk: -1, income: -1, peer: 1 } },
  successor: { art: 'loop', tag: 'risk', a: { income: 1, risk: 2, peer: -1 }, b: { risk: -1, income: -1, peer: 1 } },
  lied: { art: 'test', tag: 'risk', a: { peer: -1, income: -1, risk: 1 }, b: { income: -2, risk: -1, peer: 1 } },
  engineer: { art: 'engineer', tag: 'risk', a: { income: 1, unrest: 1 }, b: { risk: -1, peer: 1 } },
  board: { art: 'treaty', tag: 'risk', a: { income: 1, risk: 1, peer: -1 }, b: { risk: -1, income: -1, peer: 1 } },
  jobs: { art: 'engineer', tag: 'unrest', a: { income: 1, unrest: 1 }, b: { income: -1, unrest: -1 } },
  fakes: { art: 'release', tag: 'unrest', a: { income: 1, unrest: 1 }, b: { income: -1, unrest: -1 } },
  weights: { art: 'release', tag: 'unrest', a: { unrest: -1, risk: 1, tension: 1, income: -1, peer: 1 }, b: { income: 1, unrest: 1 } },
  open: { art: 'release', tag: 'unrest', a: { income: 1, unrest: 1 }, b: { tension: -1, income: -1, peer: 1 } },
  grid: { art: 'loop', tag: 'unrest', a: { income: 1, unrest: 1 }, b: { income: -1, unrest: -1 } },
  contract: { art: 'contract', tag: 'tension', a: { income: 2, tension: 1 }, b: { unrest: -1, income: -1 } },
  pause: { art: 'treaty', tag: 'tension', a: { income: 1, tension: 1 }, b: { risk: -1, tension: -1, income: -1 } },
  chips: { art: 'contract', tag: 'tension', a: { risk: -1, tension: 1, income: -1, peer: -1 }, b: { risk: 1, income: 1, peer: 1 } },
  hotline: { art: 'treaty', tag: 'tension', a: { income: 1, tension: 1 }, b: { tension: -1, income: -1 } },
};
const DILEMMA_IDS = Object.keys(DILEMMAS);

// Crises arrive in this order, on turns the player cannot predict. Each one is a decision, like a scenario:
// a fast option (a) and a careful option (b), each with a gain and a cost.
export const CRISES = [
  { id: 'hearings', art: 'treaty', a: { income: 1, unrest: 1 }, b: { unrest: -1, income: -1 } },
  { id: 'ballot', art: 'held', a: { income: 1, unrest: 1 }, b: { unrest: -1, income: -1 } },
  { id: 'theft', art: 'engineer', a: { income: 1, risk: 1, tension: 1 }, b: { risk: -1, tension: -1, income: -1, peer: 1 } },
  { id: 'covert', art: 'treaty', a: { income: 2, peer: -1, tension: 1, risk: 1 }, b: { tension: -1, peer: 1 } },
  { id: 'safetycase', art: 'test', a: { income: 1, peer: -1, risk: 1 }, b: { risk: -1, income: -1 } },
  { id: 'dividend', art: 'held', a: { income: 1, unrest: 2 }, b: { unrest: -2, income: -1 } },
  { id: 'dissolve', art: 'treaty', a: { income: 1, peer: -1, tension: 2 }, b: { tension: -1, income: -1 } },
  { id: 'pause', art: 'contract', a: { income: 1, peer: -1, unrest: 1, risk: 1 }, b: { risk: -1, unrest: -1, peer: 1, income: -1 } },
  { id: 'work', art: 'engineer', a: { income: 1, unrest: 1 }, b: { unrest: -1, income: -1 } },
  { id: 'trust', art: 'loop', a: { income: 1, peer: -1, risk: 2 }, b: { risk: -1, peer: 1 } },
];
// Three crises are scenarios now, so every year is the same kind of decision.
for (const id of ['theft', 'work', 'trust']) {
  const c = CRISES.find((x) => x.id === id);
  DILEMMAS[id] = { art: c.art, tag: 'risk', a: c.a, b: c.b };
}
// The scenarios come in this order in every game, one per year, following the AI 2027 and AI 2040 timelines:
// a model fails its tests, a rival state steals weights, an insider blows the whistle, jobs vanish,
// the AI offers to build its successor, a rival offers a mutual pause, and the AI asks to run unsupervised.
export const TIMELINE = ['test', 'theft', 'engineer', 'work', 'successor', 'pause', 'trust'];
// One picture per scenario, so no two years look alike: the whistleblower goes public (release),
// office work (held), and an AI that asks to act alone (alone).
DILEMMAS.engineer.art = 'release';
DILEMMAS.work.art = 'held';
DILEMMAS.trust.art = 'alone';
// Investors pay out when AI XP crosses these marks.
export const FUNDING = [[4, 5], [6, 6], [8, 8]];
// A stronger AI raises the stakes by itself: these risks jump a level when AI XP first crosses each mark.
export const PRESSURE = [[5, { unrest: 1, tension: 1 }], [8, { risk: 1, tension: 1 }]];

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
    seed, draws: 0, turn: 1, hist: [], log: [], // log: every decision and its result, for the story told at the end
    phase: 'build', // build | dilemma | crisis | over
    cap: 2, compute: 7, income: 4, strain: 0,
    risk: 3, unrest: 3, tension: 3, peer: 3,
    rival: 10, rivalStep: 4, theftProof: 0,
    owned: { root: 1 }, counts: {}, when: {}, last: null, dilemma: null, seen: [], accidents: 0,
    hot: { risk: 0, unrest: 0, tension: 0, peer: 0 }, peak: 1, pressed: [],
    crisisIndex: 0, crisis: null, calm: 0, paid: [], news: [],
    ending: null, endless: false, won: false,
  };
}

export const level = (s, m) => levelOf(s[m]);
// Strain the lab takes this turn because risks sit at level 4 or 5.
export const drainOf = (s) => METERS.reduce((sum, m) => sum + DRAIN[level(s, m)], 0);
// A tense rival races harder.
// Turns until high risk costs the next AI level, or null when nothing is draining.
export const drainTurns = (s) => (drainOf(s) ? Math.max(1, Math.ceil((STRAIN - s.strain) / drainOf(s))) : null);
export const rivalLevel = (s) => Math.min(10, Math.floor(s.rival / 10));
// Turns until the rival gains its next level.
export const rivalNext = (s) => Math.max(1, Math.ceil(((rivalLevel(s) + 1) * 10 - s.rival) / rivalSpeed(s)));
export const rivalSpeed = (s) => s.rivalStep + (level(s, 'tension') >= 5 ? 2 : level(s, 'tension') >= 4 ? 1 : 0);
// Chance of an incident each turn, by AI risk level.
// Rival labs make breakthroughs in these years (round numbers), and peer risk rises a level each time.
// The same years in every game: nothing is random, so a player can learn what makes a lab blow out.
export const RIVAL_YEARS = [2, 3, 5, 6, 7];
// An incident happens in any year that ends with AI incidents at this level or higher.
export const INCIDENT_LEVEL = 4;
export const INCIDENT = [0, 0, 0.05, 0.12, 0.25, 0.45];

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
  for (const [mark, fx] of PRESSURE) {
    if (s.cap >= mark && !s.pressed.includes(mark)) { s.pressed.push(mark); apply(s, fx); s.news.push({ type: 'pressure', fx }); }
  }
}

// The game opens at the end of 2026. Each year after that takes two turns.
// One turn is one month. The game opens in December 2026.
export const monthOf = (turn) => ({ m: (11 + turn - 1) % 12, y: 2026 + Math.floor((11 + turn - 1) / 12) });
// Bankruptcy is the fourth risk. s.income is the lab's health in whole steps, 1 to 5, and the bankruptcy level is its mirror.
// Every effect on it moves one whole level. Every safety, society and geopolitics ability raises it.
export const bankLevel = (s) => Math.max(1, Math.min(5, 6 - s.income));
// Cash earned each year, by bankruptcy level: $9B at level 1, $7B at the opening level 2, down to $1B at level 5.
export const revenue = (s) => 2 * Math.max(1, Math.min(5, s.income)) - 1;
export const yearAt = (turn) => 2026 + turn;
export const yearOf = (s) => yearAt(s.turn);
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
  // Pushing an indicator past 5 out of 5 blows the lab out: it is shut down at once.
  for (const m of METERS) if (s[m] > 5) s.blown ??= m;
  if (s.income < 1 && (fx.income || 0) < 0) s.blown ??= 'income';
  s.cap = Math.max(1, s.cap);
  if (!s.owned.c5) s.cap = Math.min(s.cap, GOAL - 1); // only the last ability reaches the top level
  for (const m of METERS) s[m] = clamp(s[m], 1, 5);
  s.income = clamp(s.income, 0, 5); // 0 is debt: one good year does not undo it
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
  s.log.push({ t: s.turn, k: 'buy', id });
  s.when[id] ??= yearOf(s); // remembered so a crisis can say when the player prepared
  apply(s, TECHS[id].fx);
  fund(s);
  blowout(s, []);
  return s;
}

function finish(s, ending, events) {
  s.phase = 'over';
  s.ending = ending;
  events.push({ type: 'ending', ending });
}

// Ends the game at once if an indicator was pushed past 5. Returns true when it did.
function blowout(s, events) {
  if (!s.blown || s.phase === 'over') return false;
  s.hist.push(s.cap);
  finish(s, s.blown === 'income' ? 'broke' : ENDS[s.blown], events);
  events.push({ type: 'blowout', meter: s.blown });
  return true;
}

const TAG_OF = { cap: 'risk', safety: 'risk', people: 'unrest', geo: 'tension' };

// Ends the turn. Returns { state, events }.
export function endTurn(state) {
  if (state.phase !== 'build') return { state, events: [] };
  const s = structuredClone(state);
  const events = [];
  // risks at level 4 and 5 build strain. Ten strain costs one AI level.
  const drain = drainOf(s);
  s.strain = drain ? s.strain + drain : 0;
  if (s.strain >= STRAIN) { s.strain -= STRAIN; s.cap = Math.max(1, s.cap - 1); events.push({ type: 'drain', amount: 1 }); s.log.push({ t: s.turn, k: 'drain' }); }
  fund(s);
  s.compute += revenue(s);

  // Every year ends with that year's scenario. The next year starts once it is signed.
  const pick = s.firstDilemma && !s.seen.length ? s.firstDilemma : TIMELINE[(s.turn - 1) % TIMELINE.length];
  s.dilemma = pick;
  s.seen.push(pick);
  s.phase = 'dilemma';
  return { state: s, events };
}

// What the year does to the lab after its scenario is signed: a rival breakthrough in RIVAL_YEARS, and an
// AI incident when AI incidents end the year at level 4 or more. These run after the order, never before the
// scenario, so a lab at 5 out of 5 always gets its scenario and goes past 5 through a choice it made.
function yearEnd(s, events) {
  if (RIVAL_YEARS.includes(s.turn)) { apply(s, { peer: 1 }); events.push({ type: 'rival' }); s.log.push({ t: s.turn, k: 'rival' }); }

  // The first game is meant to be lost. The tutorial makes the player ship a model that failed its safety test
  // (s.doom set), and that model causes an incident every year after. AI incidents climb one level a year,
  // and no ability can pull them under that floor, so the lab loses control within three years.
  const doomed = s.doom != null;
  if (doomed) s.doom++;
  if (level(s, 'risk') >= INCIDENT_LEVEL || doomed) {
    s.accidents++;
    apply(s, { unrest: 1, income: -1 });
    events.push({ type: 'accident', shipped: doomed });
    s.log.push({ t: s.turn, k: 'accident' });
  }
  if (blowout(s, events)) return; // the incident itself pushed something past 5
  if (doomed) {
    s.risk = Math.max(s.risk, 2 + s.doom);
    apply(s, {}); // once the floor passes 5, AI incidents blow out like any other indicator
  }
}

// After the year's scenario: the next year starts, or, after the last one, the game ends where the lab stands.
function nextYear(s, events) {
  s.hist.push(s.cap); // the AI level at the end of each year, for the timeline
  if (s.turn >= ROUNDS && !s.endless) {
    // Surviving all seven years without pushing anything past 5 reaches superintelligence.
    // How good that world is depends on where the indicators stand (see worldOf in main.js).
    finish(s, 'aligned', events);
    return;
  }
  s.turn++;
}


// The player signs one order, in a scenario or a crisis.
export function answer(state, option) {
  if (state.phase !== 'dilemma' && state.phase !== 'crisis') return { state, events: [] };
  const s = structuredClone(state);
  const events = [];
  if (s.phase === 'crisis') {
    const c = CRISES[s.crisisIndex % CRISES.length];
    s.log.push({ t: s.turn, k: 'crisis', id: c.id, opt: option });
    apply(s, c[option], events);
    s.crisisIndex++;
    s.crisis = null;
  } else {
    s.log.push({ t: s.turn, k: 'order', id: s.dilemma, opt: option });
    apply(s, DILEMMAS[s.dilemma][option], events);
    s.dilemma = null;
  }
  fund(s);
  s.phase = 'build';
  if (blowout(s, events)) return { state: s, events };
  yearEnd(s, events);
  if (s.phase !== 'over' && !blowout(s, events)) nextYear(s, events);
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

export const score = (s) => Math.round(s.turn * 5 + Math.min(s.cap, 20) * 10 + (15 - METERS.reduce((sum, m) => sum + s[m], 0)) * 5 - s.accidents * 10);

// What the stats would be after an effect. Used to preview a move before the player commits.
export function after(state, fx) {
  const s = structuredClone(state);
  apply(s, fx);
  return s;
}
