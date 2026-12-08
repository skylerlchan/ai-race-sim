// Each lab's AI is a character. It evolves through six forms as capability grows,
// and its face shows how well the lab can still control it (safety relative to capability).

export function stageOf(cap) {
  return cap >= 100 ? 5 : cap >= 80 ? 4 : cap >= 62 ? 3 : cap >= 45 ? 2 : cap >= 30 ? 1 : 0;
}

export function moodOf(cap, safety) {
  const r = safety / Math.max(1, cap);
  return r >= 0.6 ? 'calm' : r >= 0.3 ? 'uneasy' : 'unstable';
}

function eye(x, y, mood, r = 2.6) {
  if (mood === 'calm') return `<circle class="eye" cx="${x}" cy="${y}" r="${r}"/>`;
  if (mood === 'uneasy') return `<ellipse class="eye" cx="${x}" cy="${y}" rx="${r + 0.6}" ry="${r * 0.45}"/>`;
  const d = r + 0.4;
  return `<path class="eye x" d="M${x - d} ${y - d}L${x + d} ${y + d}M${x + d} ${y - d}L${x - d} ${y + d}"/>`;
}

function mouth(x, y, w, mood) {
  if (mood === 'calm') return `<path d="M${x - w} ${y}Q${x} ${y + w * 0.8} ${x + w} ${y}"/>`;
  if (mood === 'uneasy') return `<path d="M${x - w} ${y + 1}L${x + w} ${y + 1}"/>`;
  const s = w / 2;
  return `<path d="M${x - w} ${y}L${x - s} ${y + 3}L${x} ${y}L${x + s} ${y + 3}L${x + w} ${y}"/>`;
}

function rays(n, r1, r2, cx = 50, cy = 50) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    d += `M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy + r1 * Math.sin(a)).toFixed(1)}L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(cy + r2 * Math.sin(a)).toFixed(1)}`;
  }
  return `<path class="rays" d="${d}"/>`;
}

function poly(n, r, cx, cy, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}"/>`;
}

const FORMS = [
  // 0: a spark
  (m) => `<circle cx="50" cy="58" r="9"/>${eye(50, 58, m, 2.2)}`,
  // 1: a small bot
  (m) => `<rect x="34" y="40" width="32" height="26" rx="6"/>${eye(43, 51, m)}${eye(57, 51, m)}${mouth(50, 58, 4, m)}`,
  // 2: head, antenna, body, arms
  (m) => `<path d="M50 30V20"/><circle cx="50" cy="18" r="2.2"/>
    <rect x="32" y="30" width="36" height="28" rx="7"/>${eye(42, 42, m)}${eye(58, 42, m)}${mouth(50, 50, 5, m)}
    <rect x="37" y="62" width="26" height="18" rx="4"/><path d="M37 67L28 74M63 67L72 74"/>`,
  // 3: three eyes, an orbit
  (m) => `${poly(6, 20, 50, 42)}${eye(42, 40, m)}${eye(50, 36, m)}${eye(58, 40, m)}${mouth(50, 49, 5, m)}
    <ellipse class="orbit" cx="50" cy="42" rx="34" ry="9" transform="rotate(-18 50 42)"/>
    <path d="M38 62L32 84H68L62 62"/>`,
  // 4: many eyes, two orbits, a crown of rays
  (m) => `${rays(10, 30, 37, 50, 44)}${poly(8, 23, 50, 44, -Math.PI / 8)}<circle cx="50" cy="44" r="14"/>
    ${eye(40, 44, m, 2.2)}${eye(45, 38, m, 2.2)}${eye(50, 44, m, 3)}${eye(55, 38, m, 2.2)}${eye(60, 44, m, 2.2)}
    <ellipse class="orbit" cx="50" cy="44" rx="40" ry="9" transform="rotate(-22 50 44)"/>
    <ellipse class="orbit" cx="50" cy="44" rx="40" ry="9" transform="rotate(22 50 44)"/>
    <path d="M36 66L22 90H78L64 66"/>`,
  // 5: one great eye
  (m) => `${rays(20, 34, 47)}<circle cx="50" cy="50" r="31"/><circle cx="50" cy="50" r="25"/>
    <path d="M24 50Q50 26 76 50Q50 74 24 50Z"/><circle cx="50" cy="50" r="9"/>${eye(50, 50, m, 4)}`,
];

export function aiAvatar(cap, safety, size = 84) {
  const stage = stageOf(cap);
  const mood = moodOf(cap, safety);
  return `<svg class="ava form-${stage} mood-${mood}" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="AI form ${stage + 1} of 6, ${mood}">
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${FORMS[stage](mood)}</g></svg>`;
}

// A small badge for whoever runs the lab.
const BADGE = {
  human: `<circle cx="12" cy="9" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>`,
  rival: `<path d="M5 21V8l7-4 7 4v13M9 21v-5h6v5M9 11h.01M15 11h.01"/>`,
  racer: `<path d="M5 6l6 6-6 6M13 6l6 6-6 6"/>`,
  kant: `<path d="M8 4v16M8 12l9-8M8 12l9 8"/>`,
  mill: `<path d="M5 20V5l7 9 7-9v15"/>`,
  aristotle: `<path d="M5 20L12 4l7 16M8 14h8"/>`,
};

export function mindBadge(mind, size = 18) {
  return `<svg class="badge" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${BADGE[mind] ?? BADGE.rival}</g></svg>`;
}
