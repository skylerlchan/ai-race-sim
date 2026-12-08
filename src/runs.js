// The score card on the ending screen, and the list of earlier runs kept in this browser.
// Runs are saved in localStorage only. Nothing leaves the machine.
import { WORDS as W } from './words.js';
import { icon } from './icons.js';

const KEY = 'runs';
const KEEP = 30;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function loadRuns() {
  try { const r = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(r) ? r : []; } catch { return []; }
}
// rec: { score, ending, grade, year, blown, lv: { risk, unrest, tension, peer, income }, picks: [{ y, buys, order }] }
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
  const top = Math.max(...shown.map((r) => r.score), 1);
  const cols = shown.map((r, i) => `<li class="${toneOf(r)} ${i === shown.length - 1 ? 'now sel' : ''}"><button data-run="${r.n}" title="${esc(`${W.runLabel} ${r.n}: ${nameOf(r)}, ${r.year}`)}">
    <b>${r.score}</b><i style="height:${Math.max(6, Math.round((Math.max(r.score, 0) / top) * 54))}px"></i><small>${r.year}</small></button></li>`).join('');
  const won = runs.filter((r) => r.ending === 'aligned').length;
  const far = Math.max(...runs.map((r) => r.year));
  return `<ol class="runbars">${cols}</ol><p class="runsum">${esc(W.runSummary(won, runs.length, far))}</p>`;
}

// One year of a run: what was unlocked and what was signed. picks: [{ y, buys: [id], order: [id, opt] }]
const orderName = (id, opt) => W.dilemmas?.[id]?.[opt] ?? W.crisisOptions?.[id]?.[opt] ?? opt;
const yearLine = (p) => [p.buys.length ? `${W.runUnlocked} ${p.buys.map((id) => W.techs[id] || id).join(', ')}` : W.runNoUnlock, p.order ? `${W.runSigned} “${orderName(...p.order)}”` : ''].filter(Boolean).join(' · ');
const sameYear = (a, b) => a && b && a.order?.join() === b.order?.join() && [...a.buys].sort().join() === [...b.buys].sort().join();

// The breakdown of one run, with the first year it took a different path from the run just played.
export function runDetail(r, runs) {
  const now = runs.at(-1);
  const head = `<div class="rd-head"><b>${esc(W.runLabel)} ${r.n}${r === now ? ` <small>${esc(W.runThis)}</small>` : ''}</b><span class="rd-end ${toneOf(r)}">${esc(nameOf(r))}</span><span class="rd-year">${esc(W.runReached(r.year))}</span>${r.blown ? `<span class="rd-blown">${esc(W.stats[r.blown] || r.blown)} <em class="breachtag">${esc(W.pastFive)}</em></span>` : ''}</div>`;
  if (!r.picks) return `<div class="rundetail">${head}<p class="runnote">${esc(W.runNoDetail)}</p></div>`;
  let split = r === now || !now.picks ? -1 : r.picks.findIndex((p, i) => !sameYear(p, now.picks[i]));
  if (split === -1 && r !== now && now.picks && r.picks.length !== now.picks.length) split = Math.min(r.picks.length, now.picks.length);
  const rows = r.picks.map((p, i) => `<li class="${i === split ? 'split' : ''}"><b>${p.y}</b><span>${esc(yearLine(p))}</span>${i === split ? `<em>${esc(W.runSplit)}</em>` : ''}</li>`).join('');
  return `<div class="rundetail">${head}<ol class="rd-years">${rows}</ol></div>`;
}

// Clicking a run's bar shows its breakdown under the score card.
export function bindRuns(root) {
  const runs = loadRuns();
  root.querySelectorAll('.runbars button').forEach((b) => b.addEventListener('click', () => {
    const r = runs.find((x) => x.n === Number(b.dataset.run));
    if (!r) return;
    root.querySelectorAll('.runbars li').forEach((li) => li.classList.toggle('sel', li.contains(b)));
    const box = root.querySelector('.rundetail');
    if (box) box.outerHTML = runDetail(r, runs);
  }));
}

// levels: [{ k, lv, blown }] in display order. runs: the saved list, with this run last.
export function scoreCard({ total, best, year, levels, runs }) {
  const last = runs.at(-2);
  const diff = last ? total - last.score : null;
  const isBest = runs.length > 1 && total >= best;
  return `<section class="scorecard">
    <div class="sc-score"><small>${esc(W.score)}</small><b>${total}</b>
      ${diff == null ? '' : `<span class="sc-diff ${diff >= 0 ? 'good' : 'bad'}">${diff >= 0 ? '+' : ''}${diff} ${esc(W.vsLast)}</span>`}
      <span class="sc-meta">${isBest ? `<em class="sc-best">${esc(W.newBest)}</em>` : `${esc(W.best)} ${best}`} · ${esc(W.year)} ${year}</span></div>
    <ul class="sc-levels">${levels.map((l) => `<li class="lv${l.lv} ${l.blown ? 'blown' : ''}"><span>${icon(l.k === 'income' ? 'money' : l.k, 15)} ${esc(W.stats[l.k])}</span>${bars(l.lv, l.blown)}</li>`).join('')}</ul>
    <div class="sc-runs"><h3>${esc(W.runs)} <small>${runs.length}</small></h3>${history(runs)}</div>
    <div class="rundetail" hidden></div>
  </section>`;
}
