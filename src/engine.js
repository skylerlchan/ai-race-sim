// Deterministic rules of the race. No text for the player lives here.
// Agents and the human only pick an action id. All arithmetic happens in this file.

export const THRESHOLD = 100; // capability at which a lab reaches transformative AI
export const MAX_TURNS = 8;
export const RSI_UNLOCK = 45; // capability needed before a model can help build the next one

export const ACTIONS = {
  accelerate: { cap: 9, safety: -3 },
  rsi: { cap: 6, capRate: 0.22, safety: -7 },
  steady: { cap: 5, safety: 1 },
  audit: { cap: 1, safety: 10 },
  treaty: { cap: 3, safety: 5 },
};
export const ACTION_IDS = Object.keys(ACTIONS);

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const round1 = (x) => Math.round(x * 10) / 10;

export const DEFAULT_SEATS = [
  { id: 'us1', bloc: 'US', cap: 30, safety: 20 },
  { id: 'us2', bloc: 'US', cap: 26, safety: 20 },
  { id: 'cn1', bloc: 'CN', cap: 24, safety: 18 },
  { id: 'cn2', bloc: 'CN', cap: 22, safety: 18 },
];

export function newGame({ minds, seed = 1 }) {
  return {
    turn: 1,
    seed,
    draws: 0,
    treaty: 'none', // none | active | broken
    incidents: 0,
    over: false,
    outcome: null,
    labs: DEFAULT_SEATS.map((s) => ({ ...s, mind: minds[s.id], history: [] })),
    log: [],
  };
}

export function legalActions(state, lab) {
  return ACTION_IDS.filter((a) => a !== 'rsi' || lab.cap >= RSI_UNLOCK);
}

// What one seat is allowed to see when it decides.
export function viewFor(state, labId) {
  const me = state.labs.find((l) => l.id === labId);
  return {
    turn: state.turn,
    turnsLeft: MAX_TURNS - state.turn + 1,
    treaty: state.treaty,
    incidents: state.incidents,
    threshold: THRESHOLD,
    me: { id: me.id, bloc: me.bloc, cap: me.cap, safety: me.safety },
    others: state.labs
      .filter((l) => l.id !== labId)
      .map((l) => ({ id: l.id, bloc: l.bloc, cap: l.cap, safety: l.safety, last: l.history.at(-1) ?? null })),
    legal: legalActions(state, me),
  };
}

function rngAt(state) {
  const r = mulberry32(state.seed);
  for (let i = 0; i < state.draws; i++) r();
  return r;
}

// choices: { labId: actionId }. Returns a new state. Never mutates the input.
export function step(state, choices) {
  if (state.over) return state;
  const s = structuredClone(state);
  const rng = rngAt(s);
  const draw = () => {
    s.draws++;
    return rng();
  };
  const events = [];
  const wasActive = s.treaty === 'active';

  for (const lab of s.labs) {
    const legal = legalActions(s, lab);
    let a = choices[lab.id];
    if (!legal.includes(a)) a = 'steady';
    lab.history.push(a);
    const fx = ACTIONS[a];
    lab.cap += fx.cap + (fx.capRate ? fx.capRate * lab.cap : 0);
    lab.safety += fx.safety;
  }

  // The agreement: it starts when every lab offers it in the same turn.
  const picks = s.labs.map((l) => l.history.at(-1));
  if (!wasActive && picks.every((a) => a === 'treaty')) {
    s.treaty = 'active';
    events.push({ type: 'treaty_signed' });
  } else if (wasActive) {
    const breakers = s.labs.filter((l) => ['accelerate', 'rsi'].includes(l.history.at(-1)));
    if (breakers.length) {
      s.treaty = 'broken';
      for (const b of breakers) b.cap += 4; // the payoff for defecting first
      events.push({ type: 'treaty_broken', labs: breakers.map((b) => b.id) });
    } else {
      for (const l of s.labs) l.safety += 3;
      events.push({ type: 'treaty_held' });
    }
  }

  // Diffusion: labs behind the leader close part of the gap each turn.
  const lead = Math.max(...s.labs.map((l) => l.cap));
  for (const l of s.labs) l.cap += 0.08 * (lead - l.cap);

  // Incidents: more likely when capability runs ahead of safety.
  for (const l of s.labs) {
    l.safety = Math.max(0, l.safety);
    const gap = l.cap - 1.5 * l.safety;
    const p = clamp(gap / 250, 0, 0.35);
    if (draw() < p) {
      s.incidents++;
      l.cap -= 4;
      events.push({ type: 'incident', lab: l.id });
    }
    l.cap = round1(l.cap);
    l.safety = round1(l.safety);
  }

  // Ending.
  const first = [...s.labs].sort((a, b) => b.cap - a.cap)[0];
  if (first.cap >= THRESHOLD) {
    const ratio = first.safety / first.cap;
    const pLoss = clamp(0.9 - 1.5 * ratio, 0.02, 0.9);
    const lost = draw() < pLoss;
    s.over = true;
    s.outcome = {
      type: lost ? 'loss_of_control' : 'controlled',
      lab: first.id,
      bloc: first.bloc,
      safetyRatio: round1(ratio * 100) / 100,
      pLoss: round1(pLoss * 100) / 100,
      treaty: s.treaty,
      incidents: s.incidents,
      turn: s.turn,
    };
    events.push({ type: 'threshold', lab: first.id });
  } else if (s.turn >= MAX_TURNS) {
    s.over = true;
    s.outcome = {
      type: s.treaty === 'active' ? 'paused' : 'no_breakthrough',
      lab: first.id,
      bloc: first.bloc,
      treaty: s.treaty,
      incidents: s.incidents,
      turn: s.turn,
    };
  }

  s.log.push({ turn: s.turn, picks: Object.fromEntries(s.labs.map((l) => [l.id, l.history.at(-1)])), events });
  if (!s.over) s.turn++;
  return s;
}

export function frontier(state) {
  return clamp(Math.max(...state.labs.map((l) => l.cap)) / THRESHOLD, 0, 1);
}
