// "What happened" on the ending screen: the five indicators charted across all seven years,
// then a timeline of the player's seven years: each scenario, what they signed, what they turned down,
// the principle behind it and the abilities they unlocked. As the player scrolls, the rail fills and a
// sticky strip of years shows where they are (bindTimeline).
import { WORDS as W } from './words.js';
import { icon } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEYS = ['risk', 'unrest', 'tension', 'peer', 'income'];
const COLOR = { risk: '#ff5468', unrest: '#ffc24d', tension: '#5aa9ff', peer: '#b08cff', income: '#3fe0a8' };

// One unlocked ability: its icon in its branch color. Hover or focus shows what it is and the principle behind it.
const ability = (a) => `<span class="rp-ab" tabindex="0" style="--b:var(--${a.branch || 'cap'})" aria-label="${esc(a.name)}">${icon(a.icon, 16)}<span class="rp-tip" role="tooltip"><b>${esc(a.name)}</b><small>${esc(W.branches[a.branch] || '')}</small>${a.info ? `<p>${esc(a.info)}</p>` : ''}${a.lens ? `<p class="rp-lens"><em>${esc(a.lens)}</em>${a.line ? ` ${esc(a.line)}` : ''}</p>` : ''}</span></span>`;

// start: the five levels before the first year. years: one per round, in order:
//   { year, title, choice, other, lens, line, buys: [{ name, icon, branch, info, lens, line }], lv: [five levels] } or { year } when the game ended before it.
// blown: the indicator that went past 5, or null.
export function replayChart({ start, years, blown }) {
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
  const axis = years.map((y, i) => `<span class="${!y.lv ? 'off' : i === played - 1 && blown ? 'dead' : ''}">${y.year}</span>`).join('');
  // The timeline: one row per year, a rail down the left.
  const T = W.replay;
  const rows = years.map((y, i) => {
    const when = `<div class="tl-when"><time>${y.year}</time><small>${esc(T.yearN(i + 1))}</small></div><div class="tl-rail"><i></i></div>`;
    if (!y.lv) return `<li class="tl-row off" data-year="${y.year}">${when}<p class="tl-skip">${esc(T.notReached)}</p></li>`;
    const dead = i === played - 1 && blown;
    const tags = dead ? `<span class="tl-tag dead">${esc(T.ended)}</span>` : '';
    const head = y.choice
      ? `<header><small>${esc(T.scenario)}</small>${tags}</header><h3>${esc(y.title)}</h3>
        <div class="tl-opts"><div class="tl-opt pick"><small>${esc(T.signed)}</small><b>${icon('check', 16)}${esc(y.choice)}</b></div>${y.other ? `<div class="tl-opt not"><small>${esc(T.declined)}</small><b>${esc(y.other)}</b></div>` : ''}</div>`
      : `<header><small>${esc(T.scenario)}</small>${tags}</header><h3 class="tl-none">${esc(T.noOrder)}</h3>`;
    const lens = y.choice && y.lens ? `<p class="tl-lens"><em>${esc(y.lens)}</em>${y.line ? `<span>${esc(y.line)}</span>` : ''}</p>` : '<p class="tl-lens"></p>';
    const abs = y.buys.length ? `<div class="tl-abs"><small>${esc(T.unlocked)}</small><div class="rp-abs">${y.buys.map(ability).join('')}</div></div>` : '';
    return `<li class="tl-row ${dead ? 'dead' : ''}" data-year="${y.year}">${when}<article class="tl-card">${head}${lens || abs ? `<footer>${lens}${abs}</footer>` : ''}</article></li>`;
  }).join('');

  const strip = years.map((y, i) => `<button type="button" class="${y.lv ? '' : 'off'}" data-i="${i}"><i></i><span>${y.year}</span></button>`).join('');
  return `<div class="rp-legend">${legend}</div>
    <div class="rp-body"><svg viewBox="0 0 ${WID} 180" preserveAspectRatio="none">${s}</svg><div class="rp-axis" style="grid-template-columns:repeat(${n},1fr)">${axis}</div></div>
    <div class="tl-wrap"><h3 class="tl-heading">${esc(T.heading)}</h3><nav class="tl-pos" aria-label="${esc(T.heading)}">${strip}</nav>
    <ol class="tl"><span class="tl-fill"></span>${rows}</ol></div>`;
}

// Makes the timeline live: each year fades in as it scrolls into view, the rail fills down to the
// middle of the screen, and the sticky strip lights the year the player is reading.
export function bindTimeline(root = document) {
  const tl = root.querySelector('.tl');
  if (!tl || tl.dataset.bound) return;
  tl.dataset.bound = '1';
  const rows = [...tl.querySelectorAll('.tl-row')], fill = tl.querySelector('.tl-fill');
  const dots = [...root.querySelectorAll('.tl-pos button')];
  dots.forEach((d) => d.addEventListener('click', () => rows[+d.dataset.i]?.scrollIntoView({ behavior: 'smooth', block: 'center' })));
  let queued = false;
  const update = () => {
    queued = false;
    if (!tl.isConnected) { removeEventListener('scroll', onScroll, true); removeEventListener('resize', onScroll); return; }
    const mid = innerHeight * 0.55, top = tl.getBoundingClientRect().top;
    let cur = -1;
    rows.forEach((r, i) => {
      const t = r.getBoundingClientRect().top;
      if (t < innerHeight * 0.92) r.classList.add('in'); // fades up once it comes into view
      if (t + 22 <= mid) cur = i;
    });
    const last = rows[rows.length - 1].getBoundingClientRect().top - top + 22;
    fill.style.height = `${Math.max(0, Math.min(last - 22, mid - top - 22))}px`;
    rows.forEach((r, i) => { r.classList.toggle('now', i === cur); r.classList.toggle('past', i < cur); });
    dots.forEach((d, i) => { d.classList.toggle('now', i === cur); d.classList.toggle('past', i < cur); });
    tl.closest('.tl-wrap')?.classList.toggle('live', cur >= 0);
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { capture: true, passive: true });
  addEventListener('resize', onScroll);
  update();
}
