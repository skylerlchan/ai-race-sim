// The run card on the ending screen, and the list of earlier runs kept in this browser.
// Runs are saved in localStorage only. Nothing leaves the machine.
import { WORDS as W } from './words.js';
import { icon } from './icons.js';

const KEY = 'runs';
const KEEP = 30;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function loadRuns() {
  try { const r = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(r) ? r : []; } catch { return []; }
}
// rec: { ending, grade, year, blown, lv: { risk, unrest, tension, peer, income }, picks: [{ y, buys, order }] }
export function saveRun(rec) {
  const runs = [...loadRuns(), { ...rec, n: (loadRuns().at(-1)?.n || 0) + 1, at: Date.now() }].slice(-KEEP);
  try { localStorage.setItem(KEY, JSON.stringify(runs)); } catch { /* storage is optional */ }
  return runs;
}

const toneOf = (r) => (r.ending === 'aligned' ? (r.grade === 'utopia' ? 'good' : r.grade === 'fragile' ? 'warn' : 'bad') : W.endings[r.ending]?.tone || 'bad');
const nameOf = (r) => (r.ending === 'aligned' ? W.world.grades[r.grade] || W.endings.aligned.head : W.endings[r.ending]?.head || r.ending);

function bars(lv, blown) {
  const seg = (i) => `<i class="seg l${i}">${i <= lv || blown ? '<u style="width:100%"></u>' : ''}</i>`;
  return `<span class="segs ${blown ? 'breach' : ''}">${[1, 2, 3, 4, 5].map(seg).join('')}</span>${blown ? `<em class="past">${esc(W.pastFive)}</em>` : `<em>${lv}/5</em>`}`;
}

function history(runs) {
  if (runs.length < 2) return `<p class="runnote">${esc(W.firstRun)}</p>`;
  const shown = runs.slice(-10);
  const far = (r) => Math.max(1, Math.min(7, r.year - 2026)); // years survived, 1 to 7
  const cols = shown.map((r, i) => `<li class="${toneOf(r)} ${i === shown.length - 1 ? 'now' : ''}"><span class="rb" title="${esc(`${W.runLabel} ${r.n}: ${nameOf(r)}, ${r.year}`)}">
    <i style="height:${Math.round((far(r) / 7) * 54)}px"></i><small>${r.year}</small></span></li>`).join('');
  const won = runs.filter((r) => r.ending === 'aligned').length;
  const latest = Math.max(...runs.map((r) => r.year));
  return `<ol class="runbars">${cols}</ol><p class="runsum">${esc(W.runSummary(won, runs.length, latest))}</p>`;
}

// levels: [{ k, lv, blown }] in display order. runs: the saved list, with this run last.
export function scoreCard({ ending, grade, year, levels, runs }) {
  const r = { ending, grade };
  return `<section class="scorecard">
    <ul class="sc-levels">${levels.map((l) => `<li class="lv${l.lv} ${l.blown ? 'blown' : ''}"><span>${icon(l.k === 'income' ? 'money' : l.k, 15)} ${esc(W.stats[l.k])}</span>${bars(l.lv, l.blown)}</li>`).join('')}</ul>
    <div class="sc-runs"><h3>${esc(W.runs)} <small>${runs.length}</small></h3>${history(runs)}</div>
  </section>`;
}
