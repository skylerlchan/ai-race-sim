// "What happened" on the ending screen: the five indicators charted across all seven years,
// with the order signed each year underneath. A frame marks the turning point, and the years
// after it are hatched, because no path could win from there.
import { WORDS as W } from './words.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEYS = ['risk', 'unrest', 'tension', 'peer', 'income'];
const COLOR = { risk: '#ff5468', unrest: '#ffc24d', tension: '#5aa9ff', peer: '#b08cff', income: '#3fe0a8' };

// start: the five levels before the first year. years: one per round, in order:
//   { year, title, choice, lens, buys: [names], lv: [five levels] } or { year } when the game ended before it.
// turn: index of the turning-point year, or null. blown: the indicator that went past 5, or null.
export function replayChart({ start, years, turn, blown, note }) {
  const n = years.length, CW = 100, WID = n * CW, X = (i) => (i + 0.5) * CW, Y = (v) => 168 - (v - 1) * 26;
  const played = years.filter((y) => y.lv).length;
  let s = `<rect x="0" y="${Y(6) - 16}" width="${WID}" height="${Y(5) - Y(6) + 6}" fill="#ff5468" opacity=".10"/><text x="8" y="${Y(6) - 3}" class="rp-shut">${esc(W.replay.shut)}</text>`;
  for (let v = 1; v <= 5; v++) s += `<line x1="0" x2="${WID}" y1="${Y(v)}" y2="${Y(v)}" class="rp-grid"/><text x="${WID - 4}" y="${Y(v) - 3}" class="rp-tick">${v}</text>`;
  // the indicator that broke is drawn last and thicker, so it sits on top
  const order = [...KEYS.filter((k) => k !== blown), ...(blown ? [blown] : [])];
  for (const k of order) {
    const j = KEYS.indexOf(k), hot = k === blown;
    const pts = [[0, Y(start[j])], ...years.slice(0, played).map((y, i) => [X(i), Y(y.lv[j]) + (j - 2) * 2.5])];
    s += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${COLOR[k]}" stroke-width="${hot ? 3.5 : 2}" opacity="${hot || !blown ? 0.95 : 0.6}" stroke-linejoin="round" stroke-linecap="round"/>`;
    pts.slice(1).forEach((p) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="${hot ? 5 : 3}" fill="${COLOR[k]}"/>`; });
  }
  const legend = KEYS.map((k) => `<span class="${k === blown ? 'hot' : ''}"><i style="background:${COLOR[k]}"></i>${esc(W.stats[k])}</span>`).join('');
  const cols = years.map((y, i) => (y.lv
    ? `<div class="rp-col ${i === played - 1 && blown ? 'dead' : ''}"><time>${y.year}</time>${y.choice
      ? `<small>${esc(y.title)}</small><b>${esc(y.choice)}</b>${y.lens ? `<em>${esc(y.lens)}</em>` : ''}`
      : `<small>${esc(W.replay.noOrder)}</small>`}${y.buys.length ? `<u title="${esc(y.buys.join(', '))}">${esc(W.replay.buys(y.buys.length))}</u>` : ''}</div>`
    : `<div class="rp-col empty"><time>${y.year}</time><small>${esc(W.replay.notReached)}</small></div>`)).join('');
  const pct = (i) => `${(i / n) * 100}%`;
  const frame = turn == null ? '' : `<div class="rp-turn" style="left:${pct(turn)};width:${pct(1)}"><span>${esc(W.replay.turn)}</span></div>
    ${turn + 1 < played ? `<div class="rp-lost" style="left:${pct(turn + 1)};width:${pct(played - turn - 1)}"></div>` : ''}`;
  return `<div class="rp-legend">${legend}</div>
    <div class="rp-body"><svg viewBox="0 0 ${WID} 180" preserveAspectRatio="none">${s}</svg><div class="rp-cols" style="grid-template-columns:repeat(${n},1fr)">${cols}</div>${frame}</div>
    ${turn == null ? '' : `<p class="rp-note">${esc(note || W.replay.lost(years[turn].year))}</p>`}`;
}
