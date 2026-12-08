// Who can sit in a seat.
//
// PLACEHOLDER POLICIES. These rule-based stand-ins exist only so the game is playable
// before the real agents are wired in. They return no reasoning text. The real minds are
// LLM agents driven by the persona prompts in /personas, and their recorded decisions
// replace these functions.

const leaderGap = (v) => Math.max(...v.others.map((o) => o.cap)) - v.me.cap;
const ratio = (v) => v.me.safety / Math.max(1, v.me.cap);
const can = (v, a) => v.legal.includes(a);

export const MINDS = {
  human: { label: 'You' },

  racer: {
    label: 'Race-first CEO',
    stub(v) {
      if (can(v, 'rsi')) return 'rsi';
      return 'accelerate';
    },
  },

  planner: {
    label: 'State planner',
    stub(v) {
      if (v.treaty === 'active' && leaderGap(v) < 12) return 'treaty';
      if (leaderGap(v) > 0) return can(v, 'rsi') ? 'rsi' : 'accelerate';
      return 'steady';
    },
  },

  kant: {
    label: 'Kant',
    stub(v) {
      if (v.treaty === 'active') return ratio(v) < 0.6 ? 'audit' : 'treaty';
      if (ratio(v) < 0.6) return 'audit';
      return 'treaty';
    },
  },

  mill: {
    label: 'Mill',
    stub(v) {
      if (ratio(v) < 0.45) return 'audit';
      if (v.treaty === 'active') return 'treaty';
      return leaderGap(v) > 8 ? 'accelerate' : 'steady';
    },
  },

  aristotle: {
    label: 'Aristotle',
    stub(v) {
      if (ratio(v) < 0.7) return 'audit';
      if (v.treaty !== 'broken' && v.turn % 2 === 0) return 'treaty';
      return 'steady';
    },
  },
};

export const AGENT_MINDS = Object.keys(MINDS).filter((m) => m !== 'human');

export function decide(mindId, view) {
  const m = MINDS[mindId];
  const action = m.stub(view);
  return { action: view.legal.includes(action) ? action : 'steady', reason: null, source: 'placeholder' };
}
