import { SOURCES } from './sources.js';
import { EVIDENCE } from './evidence.js';
import { RELATED, YEAR_SOURCES } from './related.js';
import { TECHS, DILEMMAS, CRISES, GOAL, ROUNDS, TIMELINE, newGame, buy, endTurn, answer, keepGoing, statusOf, costOf, unmet, after, yearOf, yearAt, bankLevel, revenue, METERS, DRAIN, SAFE_LEVEL, levelOf, level, drainOf, rivalSpeed, drainTurns, rivalLevel, rivalNext } from './game.js';
import { WORDS as W } from './words.js';
import { aiAvatar, stageOf } from './avatar.js';
import { drawScene, drawWorld } from './scenes.js';
import { icon, iconG } from './icons.js';
import { runIntro } from './intro.js';
import { getName, layoutName } from './signature.js';
import * as sound from './sound.js';
import { STORY_TIMES } from './storytimes.js';
import { playCutscene } from './cutscene.js';
import { FILMS } from './films/index.js';
import { PHILOSOPHY as PH } from './philosophy.js';
import { loadRuns, saveRun, scoreCard } from './runs.js';
import { replayChart, bindTimeline } from './replay.js';
import { openShare } from './share.js';
import { ROUTES } from './routes.js';

// Open the page with ?fresh to play as a first-time player: wipes this game's saved name, seen cutscenes, settings and runs.
if (new URLSearchParams(location.search).has('fresh')) {
  try { localStorage.clear(); sessionStorage.clear(); } catch { /* storage is optional */ }
  history.replaceState(null, '', location.pathname); // a reload after this keeps the new save
}

const app = document.getElementById('app');
const esc =(s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const isBlank = (t) => /^\s*\[.*\]\s*$/.test(t);
const text = (t) => (isBlank(t) ? '' : `<span>${esc(t)}</span>`); // an unfilled [YOUR WORDS] slot shows nothing
const hueOf = (c) => (c < 0.5 ? 38 + (185 - 38) * (c / 0.5) : 185 + (275 - 185) * ((c - 0.5) / 0.5));
const tintOf = (cap) => { const c = Math.max(0, Math.min(1, cap / 100)); return `--c:${c.toFixed(3)};--hue:${hueOf(c).toFixed(0)}`; };

const ANGLE = { cap: -90, safety: 165, people: 15, geo: 90 };
const ENDING_ART = { loss: 'loss', revolt: 'revolt', war: 'war', overtaken: 'overtaken', broke: 'broke', aligned: 'held' };
const ENDING_SFX = { loss: 'loss', revolt: 'loss', war: 'loss', overtaken: 'overtaken', broke: 'overtaken', aligned: 'held' };
const BAD_WHEN_UP = new Set(['rival', 'rivalStep', ...METERS]);
const MONEY = new Set(['compute', 'income']);
const HEX = Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${(Math.cos(a) * 29).toFixed(1)},${(Math.sin(a) * 29).toFixed(1)}`; }).join(' ');

let screen = 'intro'; // intro | play
let seenIntro = false;
let g = null;
let sel = null; // selected ability
let shipped = false; // the incident came from the failed model the tutorial shipped
let trail = []; // the state before each of the player's moves, so a loss can be traced to one decision
let lesson = null; // 'busy' while searching, then { index, fix } or 'none'
let rivaled = false; // a rival lab made a breakthrough at the end of the last year
let luck = false; // the tutorial's last word: a Good luck toast after the first signing
let flash = null; // 'accident' | 'blocked' | 'evolve' | 'drain'
let drained = 0; // AI XP lost to high risk levels on the last turn
let just = null; // ability unlocked a moment ago
let prev = null; // stats at the last draw, for the floating changes
let arriving = false; // true for the first draw after the title sequence
let tut = null; // tutorial step, or null when it is closed
let tutFollow = 0; // animation frame that keeps the tutorial spotlight on its target
let signOrder = null; // { a, b }: signs a scenario order from the keyboard
let holdEnd = null; // runs the End turn hold to the end, from the keyboard
let tutSeen = false; // the tutorial runs on the first game after the page opens; later games skip it (? replays it)
// The tutorial makes the player do the three steps once: unlock two abilities, end the turn, answer a scenario.
// Steps: 0 the goal, 1 unlock two abilities, 2 end the turn, 3 sign an order.
// Tutorial steps: 0 timeline, 1 the five indicators, 2 abilities, 3 End the year, 4 the first scenario.
// Step 5 comes after the first scenario: it points at the ? button for help.
const TUT_TARGETS = ['.objective', '.riskbar', '.boardwrap', '#end', '.modal', '#help'];
let paused = false;
let tutHelp = false; // opened from the ? button: the same steps, each with a Next button, and nothing forced

// ---------- small pieces ----------
const amount = (k, v) => (MONEY.has(k) ? `${v > 0 ? '+' : '-'}$${Math.abs(v)}B` : `${v > 0 ? '+' : ''}${v}`);

// Five segments, one per level. A change shows as a moving stripe: red when the risk grows, green when it falls.
function segs(before, to = before, n = 5, kind = '') {
  const lo = Math.min(before, to);
  const hi = Math.max(before, to);
  const up = to > before;
  let out = '';
  for (let i = 0; i < n; i++) {
    out += `<i class="seg l${i + 1}">${i < lo ? '<u style="width:100%"></u>' : ''}${i >= lo && i < hi ? `<s class="${kind ? (up ? 'gain' : 'down') : (up ? 'up' : 'down')}" style="left:0;width:100%"></s>` : ''}</i>`;
  }
  return `<span class="segs ${kind}" style="grid-template-columns:repeat(${n},1fr)">${out}</span>`;
}

// What a move does, drawn as bars. With no state it lists plain numbers.
// why: the working reason per stat. ev: the key prefix into EVIDENCE, where a real quote replaces the working reason.
// Reasons and sources stay folded under each row until the player clicks it. The open rows are remembered across redraws.
const openRows = new Set();
const rowAttrs = (key, has) => (has ? ` more ${openRows.has(key) ? 'open' : ''}" data-row="${esc(key)}" tabindex="0" role="button` : '');
const toggleRow = (r) => { const k = r.dataset.row; if (openRows.has(k)) openRows.delete(k); else openRows.add(k); r.classList.toggle('open', openRows.has(k)); };
document.addEventListener('click', (e) => { const r = e.target.closest?.('.more[data-row]'); if (r && !e.target.closest('a')) { toggleRow(r); sound.sfx.click(); } });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.more[data-row]')) { e.preventDefault(); toggleRow(e.target); } });

function effects(fx, state, why = {}, ev = '', split = false) {
  const out = [];
  const flat = []; // rows whose bar is already at its end. Shown only when nothing else would be.
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'theft' || k === 'cap' || !v) continue; // the AI level is not shown
    let stuck = false;
    const good = BAD_WHEN_UP.has(k) ? v < 0 : v > 0;
    const per = k === 'income' ? `<small>${esc(W.perYear)}</small>` : '';
    let bar = k === 'theftProof' ? '' : `<b>${amount(k, v)}${per}</b>`;
    if (state && METERS.includes(k)) {
      const to = after(state, { [k]: v })[k];
      const la = levelOf(state[k]);
      const lb = levelOf(to);
      stuck = la === lb;
      bar = segs(state[k], to); // the bar shows the change, so no level number
      if (state[k] + v > 5) { stuck = false; bar = `<span class="brk"><b class="past">${esc(W.past5)}</b>${segs(5, 5, 5, 'breach')}</span>`; } // this row is what shuts the lab down
    } else if (state && k === 'income') {
      const la = bankLevel(state);
      const lb = bankLevel(after(state, { income: v }));
      stuck = la === lb;
      bar = segs(la, lb);
      if (v < 0 && state.income + v < 1) { stuck = false; bar = `<span class="brk"><b class="past">${esc(W.past5)}</b>${segs(5, 5, 5, 'breach')}</span>`; }
    } else if (state && k === 'cap') {
      const to = after(state, { cap: v }).cap;
      bar = `${segs(state.cap, to, GOAL, 'xp')}<b>${to === state.cap ? esc(W.noChange) : `${esc(W.lv)} ${state.cap}→${to}`}</b>`;
    } else if (k === 'rival') {
      bar = `<b>${esc(W.rivalTurns(Math.sign(v) * Math.max(1, Math.round(Math.abs(v) / 4))))}</b>`;
    }
    const reason = why[k === 'income' ? 'income' : k] ?? why[k === 'compute' ? 'income' : k === 'income' ? 'compute' : ''];
    const e = ev && (EVIDENCE[`${ev}.${k}`] ?? EVIDENCE[`${ev}.${k === 'compute' ? 'income' : k}`]);
    // A plain reason, plus a link to the source when research found one. No quotes.
    const r = ev && !e && EVIDENCE[RELATED[`${ev}.${k}`]]; // a related source, link only
    const src = e || r;
    const link = src ? ` <a href="${esc(src.url)}" target="_blank" rel="noopener">${icon('link', 11)} ${esc(src.source)}</a>` : '';
    const said = reason || src ? `<span class="why">${esc(e?.reason ?? reason ?? '')}${link}</span>` : '';
    (stuck ? flat : out).push((good ? '\u0001' : '\u0002') + `<span class="fxrow ${good ? 'good' : 'bad'}${rowAttrs(`${ev}.${k}`, !!said)}">${icon(k, 15)}<em>${esc(W.stats[k])}</em>${bar}${said}</span>`);
  }
  const rows = out.length ? out : flat; // each row starts with a marker: \u0001 a gain, \u0002 a cost
  const of = (mark) => rows.filter((r) => r[0] === mark).map((r) => r.slice(1)).join('');
  if (!split) return rows.map((r) => r.slice(1)).join('');
  const gain = of('\u0001'), cost = of('\u0002'); // the ability card groups its rows, so the trade reads at a glance
  return `${gain ? `<small class="fxgroup good">${esc(W.youGain)}</small>${gain}` : ''}${cost ? `<small class="fxgroup bad">${esc(W.itCosts)}</small>${cost}` : ''}`;
}

// The scenario card's rows, in the order of the top strip: the indicator, a bar from its level now to its level
// at the end of the year (the order plus what the year then brings: a rival breakthrough, an AI incident),
// and under it the reason with the source named as a link. A row that goes past 5 shows a flashing full bar.
const ROW_ORDER = [...METERS, 'income'];
function orderRows(fx, state, why = {}, ev = '', res = null, blown = null) {
  const yfx = {}; const ywhy = {}; const ysrc = {};
  for (const e of res?.events ?? []) {
    if (e.type === 'rival') { yfx.peer = (yfx.peer || 0) + 1; ywhy.peer = W.yearRival; ysrc.peer = EVIDENCE[YEAR_SOURCES.rival]; }
    if (e.type === 'accident') { yfx.unrest = (yfx.unrest || 0) + 1; yfx.income = (yfx.income || 0) - 1; ywhy.unrest = ywhy.income = W.yearIncident; ysrc.unrest = ysrc.income = EVIDENCE[YEAR_SOURCES.incident]; }
  }
  const end = res && !blown ? res.state : null;
  return ROW_ORDER.filter((k) => fx[k] || yfx[k]).map((k) => {
    const v = (fx[k] || 0) + (yfx[k] || 0);
    let la, lb;
    if (k === 'income') { la = bankLevel(state); lb = end ? bankLevel(end) : bankLevel(after(state, { income: v })); }
    else { la = levelOf(state[k]); lb = end ? levelOf(end[k]) : levelOf(after(state, { [k]: v })[k]); }
    const past = blown ? blown === k : (k === 'income' ? v < 0 && state.income + v < 1 : state[k] + v > 5);
    if (!past && la === lb) return ''; // nothing changes on this row, so it is not shown
    const bar = past ? `<b class="d bad">${esc(W.past5)}</b>${segs(5, 5, 5, 'breach')}` // the word sits left, so every bar's right edge lines up
      : segs(la, lb); // the bar shows the change, so no level number
    const e = ev && fx[k] && EVIDENCE[`${ev}.${k}`];
    const src = e || (ev && fx[k] && EVIDENCE[RELATED[`${ev}.${k}`]]);
    const text = [fx[k] ? (e?.reason ?? why[k]) : null, ywhy[k]].filter(Boolean).join(' ');
    const link = [src, ysrc[k]].filter(Boolean).filter((x, i, all) => all.indexOf(x) === i).map((x) => ` <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.source)} ↗</a>`).join('');
    return `<span class="orow${rowAttrs(`${ev}.${k}`, !!(text || link))}">${icon(k, 15)}<em>${esc(W.stats[k])}</em><span class="obar">${bar}</span>${text || link ? `<small class="oreason">${esc(text)}${link}</small>` : ''}</span>`;
  }).join('');
}

const snap = (s = g) => ({ compute: s.compute, income: s.income, cap: s.cap, rival: rivalLevel(s), risk: s.risk, unrest: s.unrest, tension: s.tension, peer: s.peer });
function delta(key) {
  if (!prev) return '';
  const d = snap()[key] - prev[key];
  if (!d) return '';
  const good = BAD_WHEN_UP.has(key) ? d < 0 : d > 0;
  return `<i class="delta ${good ? 'good' : 'bad'}">${d > 0 ? '+' : ''}${d}</i>`;
}

// What the selected ability would do, so the bars can show the pull before the player commits.
function preview() {
  if (!sel || g.phase !== 'build') return null;
  const st = statusOf(g, sel);
  if (st === 'owned' || st === 'locked') return null;
  return snap(after(g, TECHS[sel].fx));
}

// The race is a clock: turns left before someone else gets there first.
const turnsLeft = () => Math.max(1, ROUNDS - g.turn + 1);

// The top bar is one thing: a month-by-month timeline of AI progress.
function timeline() {
  const last = g.endless ? g.turn : ROUNDS; // twelve months, then the game ends
  const first = Math.max(1, last - 23);
  let stops = '';
  for (let t = first; t <= last; t++) {
    const lvl = t < g.turn ? g.hist[t - 1] ?? 0 : t === g.turn ? g.cap : 0;
    const when = t < g.turn ? 'past' : t === g.turn ? 'now' : 'future';
    const crisis = g.log.find((e) => e.k === 'crisis' && e.t === t); // years with a crisis leave a red mark on the rail
    stops += `<span class="stop ${when} ${crisis ? 'bad' : ''}" style="--h:${Math.min(GOAL, lvl)}"><b class="dot"></b><small>${yearAt(t)}</small></span>`;
  }
  const n = last - first + 1;
  return `<div class="timeline" style="--n:${n};--p:${n > 1 ? (g.turn - first) / (n - 1) : 0}"><span class="prog"></span>${stops}</div>`;
}

function topbar() {
  return `<header class="objective">
    <div class="turnbox"><b>${yearOf(g)}</b><small class="left">${esc(g.endless ? W.endless : W.round(Math.min(g.turn, ROUNDS), ROUNDS))}</small></div>
    <div class="goalbox">${timeline()}</div>
    <button class="iconbtn" id="pause" aria-label="${esc(W.pause)}" title="${esc(W.pause)}">${icon('pause', 18)}</button>
    <button class="iconbtn" id="help" aria-label="${esc(W.help)}" title="${esc(W.help)}">?</button>
    <button class="iconbtn" id="snd" aria-label="${esc(sound.isOn() ? W.soundOn : W.soundOff)}">${icon(sound.isOn() ? 'sound' : 'mute', 20)}</button>
  </header>`;
}

// One risk: five segments, the level, and what that level costs.
// The card shown when the pointer rests on an indicator: what it measures, then the ethics behind it.
function meterTip(k) {
  const t = W.meterInfo?.[k];
  if (!t) return '';
  const ph = PH.meters[k];
  const eth = ph ? `<p class="eth"><b>${esc(ph.lens)}.</b> ${esc(ph.line)}</p>` : '';
  return `<div class="mtip" role="tooltip"><b>${icon(k === 'income' ? 'money' : k, 15)} ${esc(W.stats[k])}</b><p>${esc(t.what)}</p>${eth}</div>`;
}

// The moment a lab dies: the indicator that broke shows a sixth, red segment marked BREACHED, so the
// player sees what went past 5 before the ending screen explains why.
let breach = null;
const BREACH_MS = 3400;
function breachSegs() {
  return segs(5, 5, 5, 'breach');
}
function breachBanner() {
  return `<div class="breachveil"><div class="breachcard"><small>${esc(W.breached)}</small><h2>${esc(meterName(breach))}</h2><p>${esc(W.breachWhy)}</p></div></div>`;
}

function meter(m, pv) {
  if (breach === m) return `<div class="meter lv5 isbreach">${meterTip(m)}<div class="grow"><span>${icon(m, 16)} ${esc(W.stats[m])}</span><b class="breachtag">${esc(W.breached)}</b></div>${breachSegs()}</div>`;
  const lv = level(g, m);
  const to = pv ? pv[m] : g[m];
  const moved = to !== g[m];
  const note = ''; // colors only
  return `<div class="meter lv${lv} ${moved && to > g[m] ? 'hit' : ''}" tabindex="0">${meterTip(m)}<div class="grow"><span>${icon(m, 16)} ${esc(W.stats[m])}</span><b>${moved && levelOf(to) !== lv ? `<span class="to ${to < g[m] ? 'good' : 'bad'}">${icon(to < g[m] ? 'check' : 'accident', 13)}</span>` : ''}</b></div>
    ${segs(g[m], to)}${note ? `<small>${esc(note)}</small>` : ''}</div>`;
}

function needText(n) {
  return n.tech ? W.techs[n.tech] : `${W.stats[n.stat]} ${W.levelMax(n.max)}`;
}

// The fourth risk. It rises as yearly profit falls.
function moneyMeter(pv) {
  if (breach === 'income') return `<div class="meter lv5 isbreach">${meterTip('income')}<div class="grow"><span>${icon('money', 16)} ${esc(W.revenue)}</span><b class="breachtag">${esc(W.breached)}</b></div>${breachSegs()}</div>`;
  const lv = bankLevel(g);
  const to = pv ? bankLevel({ income: pv.income ?? g.income }) : lv;
  return `<div class="meter lv${lv} ${to > lv ? 'hit' : ''}" tabindex="0">${meterTip('income')}<div class="grow"><span>${icon('money', 16)} ${esc(W.revenue)}</span><b></b></div>${segs(lv, to)}</div>`;
}

function leftPanel() {
  const pv = preview();
  const drain = drainOf(g);
  return `<section class="riskbar">
    ${METERS.map((m) => meter(m, pv)).join('')}
    ${moneyMeter(pv)}
    <span></span>
  </section>`;
}

function xy(id) {
  if (id === 'root') return [0, 0];
  const t = TECHS[id];
  const a = ((ANGLE[t.branch] + t.pos[1]) * Math.PI) / 180;
  return [Math.cos(a) * t.pos[0], Math.sin(a) * t.pos[0]];
}
const meterName = (m) => (m === 'income' ? W.stats.income : W.stats[m]);
const lensRow = (p) => (p ? `<p class="lens"><b>${esc(p.lens)}</b> ${esc(p.line)}</p>` : '');

function board() {
  const links = [];
  const nodes = [];
  const want = null; // the player gets no warning of the next crisis
  for (const [id, t] of Object.entries(TECHS)) {
    const [x, y] = xy(id);
    let [px, py] = xy(t.parent);
    if (t.parent === 'root') { const d = Math.hypot(x, y); px = (x / d) * 60; py = (y / d) * 60; }
    const st = statusOf(g, id);
    links.push(`<line class="link ${t.branch} ${g.owned[id] ? 'on' : ''}" x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`);
    const n = g.counts[id] || 0;
    const badge = st === 'owned' ? `<g class="tick" transform="translate(21 -21)"><circle r="9"/>${iconG('check', 0.55)}</g>`
      : st === 'locked' ? ''
      : st === 'gated' ? `<g class="gate" transform="translate(22 -22)"><circle r="11"/>${iconG('lock', 0.55)}</g>`
      : `<g class="cost" transform="translate(22 -22)${PHONE.matches ? ' scale(1.3)' : ''}"><rect x="-15" y="-10" width="30" height="20" rx="10"/><text y="4">$${costOf(g, id)}</text></g>`;
    const kills = st === 'ready' && shutBy(buy(g, id));
    const warnBadge = kills ? `<g class="doomtag" transform="translate(-22 -22)"><circle r="10"/>${iconG('accident', 0.55)}</g>` : '';
    nodes.push(`<g class="node ${t.branch} ${st} ${kills ? 'doom' : ''} ${g.owned[id] ? 'has' : ''} ${sel === id ? 'sel' : ''} ${just === id ? 'just' : ''}" data-tech="${id}" tabindex="0" role="button" aria-label="${esc(W.techs[id])}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
      <circle class="hit" r="40"/><polygon class="ring" points="${HEX}"/><polygon class="disc" points="${HEX}"/>
      ${iconG(t.icon, 1.05)}${badge}${warnBadge}
      ${t.repeat && n ? `<g class="count" transform="translate(-22 -22)"><circle r="10"/><text y="4">×${n}</text></g>` : ''}
      ${want === id && !g.owned[id] ? `<g class="wanted" transform="translate(0 -40)">${iconG('accident', 0.6)}</g>` : ''}
    </g>`);
  }
  // Each branch name sits in open space past the tip of its branch, so no hexagon or price covers it.
  const TAG = { cap: [-67, -372], safety: [-288, 52], people: [288, 38], geo: [0, 306] };
  const labels = Object.entries(TAG).map(([b, [x, y]]) => {
    const k = PHONE.matches ? 1.5 : 1; // on a phone the board is drawn at half size: the names grow to stay readable
    const w = W.branches[b].length * 10.4 + 26;
    return `<g class="btag ${b}" transform="translate(${(k > 1 ? (b === 'geo' ? 70 : x * 0.92) : x).toFixed(0)} ${y}) scale(${k})"><rect x="${(-w / 2).toFixed(0)}" y="-13" width="${w.toFixed(0)}" height="26" rx="13"/><text class="blabel" y="4.5" text-anchor="middle">${esc(W.branches[b])}</text></g>`;
  }).join('');
  return `<svg class="board" viewBox="${PHONE.matches ? '-362 -418 724 772' : '-400 -418 800 772'}" role="group" aria-label="${esc(W.title)}">
    <circle class="halo" r="58"/>
    ${links.join('')}${labels}
    <g class="core tint ${flash === 'evolve' ? 'evolved' : ''}" style="${tintOf(g.cap * 10)}"><g class="pop"><g transform="translate(-70 -70)">${aiAvatar(g.cap * 10, (5 - g.risk) * 25, 140)}</g></g></g>
    ${nodes.join('')}
  </svg>`;
}

// The pen stroke drawn when the player holds to sign: an order, or an ability.
const SIG = 'M14 42C4 36 8 2 30 4C46 6 36 24 22 31C14 35 12 40 20 38C28 36 34 22 40 26C44 30 40 36 46 34C52 32 54 22 50 22C46 22 48 34 56 34C64 34 66 6 72 8C76 10 70 34 76 34C82 34 84 24 88 26C92 28 88 36 94 34C100 32 102 24 98 24C94 24 96 36 104 34C112 32 116 4 122 6C128 8 118 36 126 34C132 32 136 26 140 28C144 30 142 36 148 34C156 32 160 14 166 16C170 18 164 36 172 36C180 36 186 26 190 30C196 36 200 44 180 44C150 44 80 42 40 46C30 47 24 44 30 42';
let signAbility = null; // signs the selected ability from the keyboard
// The sign control: a ring button holding the pen, then a SIGN HERE line the signature writes onto.
// Holding fills the ring and writes the name together.
// With a name, the signature is that name in the cursive face. A pen rides the centerline of every letter,
// and the letters show only where it has passed (a mask stroked along that same line). The squiggle stays as the sound's guide.
let clipN = 0;
const signBox = (o, hint, cls = '', id = '') => {
  const L = layoutName(getName());
  const c = `sigink${clipN++}`;
  const ink = L
    ? `<svg class="sig named" viewBox="-30 -830 ${L.width + 60} 1180" preserveAspectRatio="xMinYMid meet"><g transform="scale(1,-1)"><defs><mask id="${c}" maskUnits="userSpaceOnUse" x="-600" y="-1200" width="${L.width + 1200}" height="2600"><g class="inkpath" style="stroke-width:${L.ink}px">${L.strokes.map((d) => `<path d="${d}"/>`).join('')}</g></mask></defs><path class="signame" d="${L.fill}" mask="url(#${c})"/><path class="penline" d="${L.pen}"/></g><path class="guide" pathLength="100" d="${SIG}"/></svg><i class="nibpen">${icon('pen', 22)}</i>`
    : `<svg class="sig" viewBox="0 0 220 50" preserveAspectRatio="none"><path pathLength="100" d="${SIG}"/></svg>`;
  return `<div class="signline ${cls}" ${id ? `id="${id}"` : ''} data-sign="${o}"><span class="sring"><svg class="ringsvg" viewBox="0 0 64 64"><circle class="rtrack" cx="32" cy="32" r="29"/><circle class="rfill" cx="32" cy="32" r="29" pathLength="100"/></svg><i class="pen">${icon('pen', 26)}</i></span><span class="sfield"><span class="sflag">${esc(W.signFlag)}</span><span class="x">✕</span>${ink}<small>${hint}</small></span></div>`;
};
const TOUCH = matchMedia('(pointer: coarse)').matches;
const PHONE = matchMedia('(max-width: 900px)'); // the phone layout: the ability card is a sheet over the board
// Letting go after a hold to sign fires a click on whatever is under the finger by then (End turn, an ability).
// That click is not the player's: swallow it.
let signHeld = false, swallowUntil = 0; // signHeld: set when a signature commits under a finger that is still down
const letGo = () => { if (signHeld) { signHeld = false; swallowUntil = performance.now() + 450; } };
document.addEventListener('pointerup', letGo, true);
document.addEventListener('pointercancel', letGo, true);
document.addEventListener('click', (e) => { if (performance.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
const tap = (s) => (TOUCH && typeof s === 'string' ? s.replace(/\bClick\b/g, 'Tap').replace(/\bclick\b/g, 'tap') : s); // touch screens tap

function info() {
  if (!sel) return '<div class="info empty"></div>';
  const t = TECHS[sel];
  const st = statusOf(g, sel);
  const cost = costOf(g, sel);
  const kills = st === 'ready' && shutBy(buy(g, sel));
  const action = st === 'ready' ? signBox('', `${esc(W.hold)} · <b>$${cost}B</b>`, `unlocksign ${kills ? 'danger' : ''}`, 'unlock')
    : st === 'poor' ? `<span class="cant">${esc(W.need(cost - g.compute))}</span>`
    : st === 'gated' ? `<span class="cant gatedmsg">${icon('lock', 14)} ${esc(W.gated)}. ${unmet(g, sel).map((u) => `${esc(W.needs)} ${esc(W.stats[u.stat])} ${esc(W.levelMax(u.max))}`).join('. ')}</span>`
    : `<span class="cant">${esc(st === 'owned' ? W.legend.owned : W.locked)}</span>`;
  return `<div class="info ${t.branch} ${kills ? 'doomed' : ''}">
    <button class="iclose" id="iclose" aria-label="${esc(W.close ?? 'Close')}">✕</button>
    <div class="ihead"><span class="ibadge">${icon(t.icon, 22)}</span><div><b>${esc(W.techs[sel])}</b><small>${esc(W.branches[t.branch])}</small>${kills ? `<em class="shutnote">${esc(W.willShut)}</em>` : ''}</div></div>
    <div class="ibody"><p class="quote">${esc(W.techInfo[sel] ?? '')}</p><span class="fx">${effects(t.fx, st === 'owned' ? null : g, W.why[sel], sel, true)}</span>${PH.techs[sel] ? `<p class="lensline"><b>${esc(PH.techs[sel].lens)}:</b> ${esc(PH.techs[sel].line)}</p>` : ''}</div>
    ${action}
  </div>`;
}

// The scene art was drawn for a lab with safety and happiness scores.
const sceneState = () => ({ ...g, cap: g.cap * 10, safety: (5 - g.risk) * 25, happy: (5 - g.unrest) * 25 });

// ---------- the cutscene before each scenario ----------
// A short animated film (src/films/<id>.js), cut to the narrator's word timings (src/storytimes.js).
// A film plays the first time its scenario comes up (Skip always works). After that it is skipped,
// because "Skip cutscenes I have seen" (pause menu) is on by default. Turned off, films replay with a Skip button.
// The pause menu's gallery replays any film already seen.
let storyEl = null; // the running film, if any
const seenStories = new Set();
try { JSON.parse(localStorage.getItem('seenStories') || '[]').forEach((x) => seenStories.add(x)); } catch { /* storage is optional */ }
function markSeen(id) {
  seenStories.add(id);
  try { localStorage.setItem('seenStories', JSON.stringify([...seenStories])); } catch { /* storage is optional */ }
}
let skipFilms = true; // the setting: skip cutscenes already seen. On unless the player turns it off.
try { skipFilms = localStorage.getItem('skipFilms') !== '0'; } catch { /* storage is optional */ }
function setSkipFilms(v) {
  skipFilms = v;
  try { localStorage.setItem('skipFilms', v ? '1' : '0'); } catch { /* storage is optional */ }
}
const storyTitle = (id) => scenWords(id).title;
const storyYear = (id) => yearAt(TIMELINE.indexOf(id) + 1);
// gallery: played from the gallery, always skippable, and returns to the gallery when it ends.
function playStory(id, { gallery = false } = {}) {
  endStory();
  const skippable = true; // every film can be skipped, even the first time
  const kicker = `${W.dilemmaKicker} · ${storyYear(id)}`;
  if (!gallery) document.body.classList.add('storying'); // the scenario card stays hidden until the film ends
  storyEl = playCutscene(FILMS[id], {
    ...STORY_TIMES[id], lines: W.stories[id], voiceKey: `story-${id}`, kicker, title: storyTitle(id),
    skippable, skipLabel: W.skipStory, 
    onEnd: () => {
      markSeen(id);
      storyEl = null;
      if (gallery) { openGallery(); return; }
      document.body.classList.remove('storying');
      if (g?.phase === 'dilemma') render(); // the scenario card now enters
    },
  });
}
function endStory() { storyEl?.stop(); }

// The cutscene gallery: every scenario film in story order. Films not yet seen stay locked, so nothing is spoiled.
let galleryEl = null;
function openGallery() {
  closeGallery();
  const el = document.createElement('div');
  el.className = 'filmgallery';
  el.innerHTML = `<div class="gbox enter"><h2>${esc(W.films.heading)}</h2>
    <label class="gtoggle"><input type="checkbox" id="replayfilms" ${skipFilms ? 'checked' : ''}> <span>${esc(W.films.replay)}</span></label>
    <div class="glist">${TIMELINE.map((id) => {
      const open = seenStories.has(id);
      return `<button class="gcard ${open ? '' : 'locked'}" data-film="${id}" ${open ? '' : 'disabled'}><small>${esc(storyYear(id))}</small><b>${esc(open ? storyTitle(id) : W.films.locked)}</b>${open ? `<i>${icon('play', 16)}</i>` : `<i>${icon('lock', 14)}</i>`}</button>`;
    }).join('')}</div>
    <div class="inline center"><button class="btn big" id="gclose">${esc(W.films.close)}</button></div></div>`;
  document.body.appendChild(el);
  galleryEl = el;
  el.querySelector('#gclose').addEventListener('click', () => { sound.sfx.click(); closeGallery(); });
  el.querySelector('#replayfilms').addEventListener('change', (e) => { sound.sfx.click(); setSkipFilms(e.target.checked); render(); });
  el.querySelectorAll('.gcard:not(.locked)').forEach((b) => b.addEventListener('click', () => { sound.unlock(); sound.sfx.click(); closeGallery(); playStory(b.dataset.film, { gallery: true }); }));
}
function closeGallery() { galleryEl?.remove(); galleryEl = null; }

// Words for a scenario. Three of them began as crises, so their words live with the crises.
const scenWords = (id) => W.dilemmas[id] ?? { title: W.crises[id], ...W.crisisOptions[id] };

// A scenario or a crisis: either way the player signs one of two orders.
function dilemma() {
  const isCrisis = g.phase === 'crisis';
  const id = isCrisis ? g.crisis : g.dilemma;
  const d = isCrisis ? CRISES.find((x) => x.id === id) : DILEMMAS[id];
  const w = scenWords(id);
  const why = W.why[id] ?? W.whyCrisis[id];
  const intro = W.dilemmaIntro?.[id] ?? W.crisisIntro?.[id];
  // A made-up signature in fast cursive: a tall looped capital, a run of loops and ascenders, then an underline swept back under it all.
  const shut = tut === 4 ? 'b' : null; // the tutorial forces the risky order, so the player sees what risk costs
  const res = { a: answer(g, 'a'), b: answer(g, 'b') };
  const kill = { a: shutBy(res.a.state), b: shutBy(res.b.state) };
  const card = (o, n) => `<div class="choice order opt-${o} ${o === shut ? 'locked' : ''} ${kill[o] && o !== shut ? 'doomed' : ''}" data-order="${o}"><span class="ktop"><kbd>${n}</kbd>${kill[o] && o !== shut ? `<em class="shutnote">${esc(W.signShut)}</em>` : ''}</span><b>${esc(w[o])}</b><span class="orows">${orderRows(d[o], g, why?.[o], isCrisis ? '' : `${id}.${o}`, res[o], kill[o])}</span>${PH.orders[id]?.[o] ? `<p class="olens"><b>${esc(PH.orders[id][o].lens)}:</b> ${esc(PH.orders[id][o].line)}</p>` : ''}
    ${signBox(o, esc(W.hold))}
    <div class="stampmark">${esc(W.signed)}</div></div>`;
  return `<div class="veil decide"><div class="modal ${isCrisis ? 'crisis' : ''} enter">
    <div class="stage">${drawScene(d.art, sceneState())}<div class="caption"><small class="kicker">${esc(isCrisis ? W.crisisKicker : W.dilemmaKicker)} · ${yearOf(g)}</small><h2>${esc(w.title)}</h2>${intro ? `<p class="intro">${esc(intro)}</p>` : ''}</div></div>
    <div class="choices">${card('a', 1)}${card('b', 2)}</div>
  </div></div>`;
}

// The kind of world the player arrives in, read from how they played.
function worldOf(s) {
  const t = {
    calm: level(s, 'unrest') <= 2, shared: !!s.owned.p3b,
    safe: level(s, 'risk') <= 2, coop: !!s.owned.g4, watched: !!s.owned.p3a,
  };
  const good = Object.values(t).filter(Boolean).length;
  return { t, good, grade: good >= 4 ? 'utopia' : good >= 2 ? 'fragile' : 'cage' };
}

// The ending tells the player's own game back to them, month by month, from the record of what they did.
let shareData = null; // the run as the share pages draw it, set each time the ending is drawn
function story(grade) {
  const lv = (s) => [...METERS.map((m) => (s.blown === m ? 6 : level(s, m))), s.blown === 'income' ? 6 : bankLevel(s)];
  const signs = trail.map((x, i) => ({ ...x, i })).filter((x) => x.act[0] === 'sign');
  const orders = g.log.filter((e) => e.k === 'order' || e.k === 'crisis');
  const byTurn = new Map(); // year number -> what happened that year
  signs.forEach((x, n) => {
    const e = orders[n], after = trail[x.i + 1]?.state ?? g;
    if (!e) return;
    const no = e.opt === 'a' ? 'b' : 'a', sw = scenWords(e.id); // the option the player turned down, shown under the one they signed
    const words = { title: sw.title, choice: sw[e.opt], other: sw[no], lens: PH.orders[e.id]?.[e.opt]?.lens, line: PH.orders[e.id]?.[e.opt]?.line };
    byTurn.set(x.state.turn, { ...words, lv: lv(after) });
  });
  const last = Math.min(g.turn, ROUNDS); // a game can also end on an unlock or at the end of a year, with no order signed
  if (g.phase === 'over') byTurn.set(last, { ...(byTurn.get(last) || {}), lv: lv(g) });
  const first = trail[0]?.state.turn ?? 1;
  const years = Array.from({ length: ROUNDS }, (_, i) => {
    const t = first + i, y = byTurn.get(t);
    return y ? { year: yearAt(t), ...y, buys: g.log.filter((e) => e.k === 'buy' && e.t === t).map((e) => ({ name: W.techs[e.id], icon: TECHS[e.id]?.icon, branch: TECHS[e.id]?.branch, info: W.techInfo?.[e.id], lens: PH.techs[e.id]?.lens, line: PH.techs[e.id]?.line })) } : { year: yearAt(t) };
  });
  const start = lv(trail[0]?.state ?? g);
  // what the share pages need: the same years, plus how the run ended
  const head = g.ending === 'aligned' ? W.world.grades[grade ?? worldOf(g).grade] : W.endings[g.ending]?.head;
  const tone = g.ending === 'aligned' ? ((grade ?? worldOf(g).grade) === 'utopia' ? 'good' : (grade ?? worldOf(g).grade) === 'fragile' ? 'warn' : 'bad') : W.endings[g.ending]?.tone;
  shareData = { years, start, blown: g.blown ?? null, head, tone, key: g.ending === 'aligned' ? (grade ?? worldOf(g).grade) : g.ending, reached: yearOf(g), url: location.origin + location.pathname };
  return `<section class="panel story replay" id="replay"><h2>${esc(W.storyHeading)}</h2>${replayChart({ start, years, blown: g.blown ?? null })}</section>`;
}


// The ? replay ends on a slide: an example scenario, shown flat, so nothing has to be signed.
function helpSlide() {
  const d = DILEMMAS.test, w = W.dilemmas.test;
  const opt = (o, n) => `<div class="hopt"><kbd>${n}</kbd><b>${esc(w[o])}</b><span class="orows">${orderRows(d[o], g, W.why.test?.[o], `test.${o}`)}</span>${PH.orders.test?.[o] ? `<p class="olens"><b>${esc(PH.orders.test[o].lens)}:</b> ${esc(PH.orders.test[o].line)}</p>` : ''}<small>${esc(W.signHere)}</small></div>`;
  return `<div class="tut slidemode"><div class="hslide enter">
    <div class="stage">${drawScene(d.art, sceneState())}<div class="caption"><small class="kicker">${esc(W.example)}</small><h2>${esc(w.title)}</h2></div></div>
    <div class="hopts">${opt('a', 1)}${opt('b', 2)}</div>
    <p class="hline">${esc(tap(W.tutHelp[4]))}</p>
    <div class="inline center"><button class="tnext" id="tutnext">${esc(W.start)}</button></div>
  </div></div>`;
}

// The tutorial looks the same on every step: the screen goes dark except the one thing to press,
// and a gold tag with an arrow points at it. Few words. The first scenario cannot be skipped.
function tutorial() {
  if (tut == null || paused) return '';
  if (tutHelp && tut === 4) return helpSlide();
  const done = Object.keys(g.owned).length - 1;
  const line = tap(tutHelp ? W.tutHelp[tut] : tut === 2 && sel && statusOf(g, sel) === 'ready' ? W.tutUnlock : W.tutorial[tut]);
  const pips = ''; // no progress dashes: they read as clutter next to the words
  const lastHelp = W.tutHelp.length - 1;
  const next = tut <= 1 || tutHelp ? `<button class="tnext" id="tutnext">${esc(tutHelp && tut === lastHelp ? W.start : W.next)}</button>` : '';
  // Step 1 shows what a breach looks like: a full bar flashing red, marked BREACHED.
  const demo = tut === 1 ? `<span class="breachkick" aria-hidden="true">${segs(5, 5, 5, 'breach')}<b class="breachtag">${esc(W.pastFive)}</b></span>` : '';
  const arrow = `<span class="tarrow">${icon('arrow', 40)}</span>`;
  return `<div class="tut s${tut}"><i class="shade"></i><i class="shade"></i><i class="shade"></i><i class="shade"></i><div class="spot"></div>
    <div class="pointer"><div class="bob"><span class="ptag ${tut <= 1 || tut === 4 || tutHelp || line === W.tutUnlock ? 'wide' : ''}">${demo}<span class="pline">${esc(line)}</span>${pips}${next}</span>${arrow}</div></div>${tutHelp ? '' : `<button class="tskip" id="tutskip">${esc(W.skipTutorial)}</button>`}</div>`;
}

// Pause: resume, or wipe the game and start over from year one.
function pauseMenu() {
  return `<div class="veil pausev"><div class="modal enter pausebox"><h2>${esc(W.paused)}</h2>
    <div class="inline center"><button class="btn big" id="resume">${esc(W.resume)}</button><button class="btn ghost big" id="restart">${esc(W.restart)}</button></div>
    <div class="inline center pausefilms"><button class="btn ghost" id="films">${icon('play', 14)} ${esc(W.films.heading)}</button>
    <label class="gtoggle"><input type="checkbox" id="replayfilms" ${skipFilms ? 'checked' : ''}> <span>${esc(W.films.replay)}</span></label></div></div></div>`;
}

function newRun() {
  breach = null;
  g = newGame((Math.random() * 2 ** 31) | 0);
  trail = []; lesson = null;
  sel = null; prev = null; arriving = true; paused = false; drained = 0;
}

// After a loss: replay the game to find the last moment a win was still possible. The move right after it
// lost the game. Then show a path that wins from that moment, so the next game teaches the road to AGI.
function findLesson() {
  lesson = 'busy';
  const moves = trail;
  const done = (res) => { lesson = res || 'none'; const el = document.getElementById('lesson'); if (el) el.innerHTML = lessonHtml(); };
  try {
    const worker = new Worker(new URL('./solver.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => { done(e.data); worker.terminate(); };
    worker.onerror = () => { worker.terminate(); import('./solver.js').then((m) => done(m.turningPoint(moves))); };
    worker.postMessage(moves);
  } catch { import('./solver.js').then((m) => done(m.turningPoint(moves))); }
}

// One of the player's moves, in words.
function actWords(act, state, you) {
  const [k, x] = act;
  if (k === 'buy') return you ? W.lesson.youBuy(W.techs[x]) : W.lesson.buy(W.techs[x]);
  if (k === 'sign') return you ? W.lesson.youSign(scenWords(state.dilemma)[x]) : W.lesson.sign(scenWords(state.dilemma)[x]);
  return you ? W.lesson.youEnd : W.lesson.end;
}

function lessonHtml() {
  if (lesson === 'busy') return `<h2>${esc(W.lesson.head)}</h2><p class="mut">${esc(W.lesson.busy)}</p>`;
  if (!lesson || lesson === 'none') return `<h2>${esc(W.lesson.head)}</h2><p class="mut">${esc(W.lesson.none)}</p>`;
  const at = trail[lesson.index];
  // replay the winning path to know which year each step falls in
  const years = [];
  let s = at.state;
  for (const act of lesson.fix) {
    const y = yearOf(s);
    if (act[0] !== 'end') { if (!years.length || years.at(-1).y !== y) years.push({ y, steps: [] }); years.at(-1).steps.push(actWords(act, s, false)); }
    s = act[0] === 'buy' ? buy(s, act[1]) : act[0] === 'sign' ? answer(s, act[1]).state : endTurn(s).state;
  }
  return `<h2>${esc(W.lesson.head)}</h2>
    <p class="turn">${icon('accident', 18)}<span><b>${yearOf(at.state)}.</b> ${esc(actWords(at.act, at.state, true))} ${esc(W.lesson.after)}</span></p>
    <h3>${esc(W.lesson.path)}</h3>
    <ol class="winpath">${years.map((r) => `<li><time>${r.y}</time><span>${r.steps.map(esc).join(' · ')}</span></li>`).join('')}</ol>`;
}

// Insight lines: **bold** marks an ability or order, and +N / −N are colored.
const fmt = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)([+−]\d)/g, '$1<span class="$2">$2</span>').replace(/class="\+\d"/g, 'class="up"').replace(/class="−\d"/g, 'class="down"');
const ENDS = ['loss', 'revolt', 'war', 'overtaken', 'broke', 'utopia', 'fragile', 'cage'];
const SURVIVED = new Set(['utopia', 'fragile', 'cage']);
const TONE = { good: '#3fe0a8', warn: '#ffc24d', bad: '#ff5468' };
const toneOf = (k) => SURVIVED.has(k) ? (k === 'utopia' ? 'good' : k === 'fragile' ? 'warn' : 'bad') : W.endings[k].tone;
const headOf = (k) => SURVIVED.has(k) ? W.world.grades[k] : W.endings[k].head;
const WORLD_OF = { utopia: { calm: true, shared: true, safe: true }, fragile: { calm: true, shared: false, safe: true }, cage: { calm: false, shared: false, safe: false } };
const artOf = (k) => SURVIVED.has(k) ? drawWorld({ clean: true, ...WORLD_OF[k], cap: 90, safety: k === 'cage' ? 20 : 70 }) : drawScene(ENDING_ART[k], sceneState());
let atlasSel = null; // the ending picked in the atlas
let previewGames = null; // ?games=N in a preview

// One known route, as steps the page can print.
function routeSteps(k) {
  return ROUTES[k].map(([buys, opt], i) => { const id = TIMELINE[i], sw = scenWords(id); const why = W.routeWhy?.[k]?.[i] ?? {}; return { y: yearAt(i + 1), unlock: buys.map((b) => W.techs[b]), title: sw.title, sign: opt ? sw[opt] : null, why: [why.u, why.s].filter(Boolean).join(' ') }; });
}

const mark = (ok) => `<i class="tmark ${ok ? 'ok' : ''}">${icon(ok ? 'check' : 'lock', 13)}</i>`;
const TIER_ICON = ['book', 'glass', 'hands', 'star'];
// Games needed: Insight comes with the first route. Each route to a surviving world unlocks on its own, the best one last.
// Shutdown routes (not listed) are open from the first game.
const INSIGHT_AT = 3, ROUTE_AT = { cage: 3, fragile: 4, utopia: 5 }, MAX_GAMES = 5;
const tierAt = (n) => (n - 1) / (MAX_GAMES - 1) * 100;
function atlasGuide(k, found, games) {
  const A = W.atlas, insight = games >= INSIGHT_AT, at = ROUTE_AT[k] ?? 1, open = games >= at, got = found.has(k);
  const steps = ROUTES[k] ? routeSteps(k) : null;
  const route = steps ? `<div class="eroute">${steps.map((st, i) => `<div class="estep ${i === steps.length - 1 ? 'final' : ''}" style="--k:${i}"><span class="y">${st.y}</span><span class="what">${st.unlock.length ? `<span class="u">Unlock <b>${st.unlock.map(esc).join('</b> + <b>')}</b></span>` : `<span class="u">${esc(A.unlockNothing)}</span>`}${st.sign ? `<span class="sg">${esc(A.sign)} <b>${esc(st.sign)}</b> ${esc(A.on)} "${esc(st.title)}"</span>` : ''}${i === steps.length - 1 && !SURVIVED.has(k) ? `<span class="send">${icon('accident', 14)} ${esc(A.shutHere)}</span>` : ''}${st.why ? `<span class="swhy">${esc(st.why)}</span>` : ''}</span></div>`).join('')}</div>` : '';
  let right;
  if (!steps) right = `<p class="why">${esc(A.noRoute)}</p>`;
  else if (open) right = `${route}<button class="ebtn primary eplay" id="playroute" data-route="${k}">${icon('play', 16)} ${esc(A.play)}</button>`;
  else right = `<div class="routelocked">${route}<div class="rveil"><b>${esc(A.routeLockedHead)}</b><small>${esc(A.routeLocked(at - games))}</small></div></div>`;
  return `<div class="eguide">
    <div>
      <h4 style="color:${TONE[toneOf(k)]}">${esc(headOf(k))}</h4>
      <p class="teaser">${esc(A.teaser[k])}</p>
      <div class="tier"><span>${mark(true)} ${esc(A.tiers[0][1])} · ${esc(A.games(1))}</span><p class="why lit">${esc(got ? A.reached : A.notYet)}</p></div>
      <div class="tier ${insight ? '' : 'locked'}"><span>${mark(insight)} ${esc(A.insightName)} · ${esc(A.games(INSIGHT_AT))}</span>${insight ? `<ul>${A.insight[k].map((x) => `<li>${fmt(x)}</li>`).join('')}</ul>` : `<p class="why">${esc(A.insightLocked(INSIGHT_AT - games))}</p>`}</div>
    </div>
    <div><div class="tier first"><span>${steps ? `${mark(open)} ${esc(A.routeName)} · ${esc(A.games(at))}` : esc(A.routeName)}</span></div>${right}</div>
  </div>`;
}

// The ending: the scene fills the screen and stays behind. Then one document in the founding charter's style:
// the final report (the player's argument) and the atlas of endings.
function endReport() {
  const aligned = g.ending === 'aligned';
  const w = aligned ? worldOf(g) : null;
  const key = aligned ? w.grade : g.ending;
  const P = W.points[key], R = W.report, A = W.atlas, tone = TONE[toneOf(key)];
  story(w?.grade); // fills shareData: the seven years, for the chart and the share card
  const years = shareData.years;
  const head = headOf(key).split(' ');
  const levels = [...METERS.map((m) => ({ k: m, lv: level(g, m), blown: g.blown === m })), { k: 'income', lv: bankLevel(g), blown: g.blown === 'income' }];
  const sub = aligned ? Object.entries(w.t).map(([k, ok]) => W.world.traits[k][ok ? 0 : 1]).join(' ') : (W.endings[key].body || P.scenario);
  const scene = aligned ? drawWorld({ ...w.t, clean: true, cap: g.cap * 10, safety: (5 - g.risk) * 25 }) : drawScene(ENDING_ART[g.ending], sceneState());
  // the atlas: every game saved in this browser, plus this one
  const counted = savedRun === g ? runs : [...runs, { ending: g.ending, grade: w?.grade }];
  const games = previewGames ?? counted.length;
  const found = new Set([key, ...counted.map((r) => (r.ending === 'aligned' ? r.grade : r.ending))]);
  atlasSel ??= key;
  const KEYS = [...METERS, 'income'];
  const CW = 1000, X = (i) => 40 + i * ((CW - 80) / ROUNDS) + (CW - 80) / ROUNDS / 2, Y = (v) => 180 - (v - 1) * 28;
  const played = years.filter((y) => y.lv);
  let chart = `<rect class="band" x="0" y="${Y(6) - 14}" width="${CW}" height="${Y(5) - Y(6) + 2}"/><text class="shut" x="8" y="${Y(6) + 2}">${esc(W.replay.shut)}</text>`;
  for (let v = 1; v <= 5; v++) chart += `<line class="grid" x1="0" x2="${CW}" y1="${Y(v)}" y2="${Y(v)}"/>`;
  const start = shareData.start;
  KEYS.forEach((k, j) => {
    const hot = g.blown === k;
    const pts = [[0, Y(start[j])], ...played.map((y, i) => [X(i), Y(Math.min(6, y.lv[j])) + (j - 2) * 2])];
    chart += `<polyline class="${hot ? 'hot' : ''}" stroke="var(--m-${k})" opacity="${!g.blown || hot ? 1 : 0.5}" points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
  });
  years.forEach((y, i) => { chart += `<text class="lbl" text-anchor="middle" x="${X(i)}" y="198">${y.year}</text>`; });
  const abil = (y) => `<div class="ab"><small>${esc(R.unlocked)}</small>${y.buys?.length ? y.buys.map((b) => `<span>${esc(b.name)}</span>`).join('') : `<em>${esc(R.nothing)}</em>`}</div>`;
  const orders = years.map((y) => y.choice ? `<div class="eorder"><span class="yr">${y.year}</span><span class="t">${esc(y.title)}</span><span class="s">${esc(y.choice)}</span>${abil(y)}</div>`
    : `<div class="eorder none"><span class="yr">${y.year}</span><span class="t">${esc(y.lv ? R.shutYear : R.notReached)}</span>${y.lv ? abil(y) : ''}</div>`).join('');
  return `<div class="veil final endv" style="--tone:${tone}">
    <div class="endsky">${scene}</div><div class="endgrain"></div>
    <div class="endpage">
      <section class="eopen">
        <div class="ekick">${esc(aligned ? W.world.heading : R.shut)} · ${yearOf(g)}</div>
        <h1 class="ehead ${headOf(key).length > 20 ? 'long' : ''}">${head.map((x, i) => (i === head.length - 1 ? `<span class="tone">${esc(x)}</span>` : esc(x))).join(' ')}</h1>
        ${aligned ? `<ul class="esub etraits">${Object.entries(w.t).map(([k, ok]) => `<li class="${ok ? 'ok' : 'no'}">${icon(ok ? 'check' : 'accident', 16)}<span>${esc(W.world.traits[k][ok ? 0 : 1])}</span></li>`).join('')}</ul>` : `<p class="esub">${esc(sub)}</p>`}
        <div class="emeters">${levels.map((l, j) => `<div class="emeter ${l.blown ? 'blown' : ''}" style="--c:var(--m-${l.k})"><span>${esc(W.stats[l.k])}<b>${l.blown ? esc(R.breached) : `${Math.min(5, l.lv)}/5`}</b></span><div class="segs">${[1, 2, 3, 4, 5].map((x) => `<i class="${l.blown || x <= l.lv ? 'on' : ''}" style="--k:${x + j}"></i>`).join('')}</div></div>`).join('')}</div>
        <div class="ecue">${esc(R.cue)} ↓</div>
      </section>
      <article class="edoc ereveal">
        <div class="doctop"><span class="seal">${icon('eye', 18)}${esc(R.game)}</span><span>${esc(R.top)} · ${yearOf(g)}</span></div>
        <h2 class="doctitle">${esc(R.title)}</h2>
        <p class="docsub">${esc(R.sub)}</p>
        <section class="part"><h3><em>01</em>${esc(R.parts[0])}</h3><p class="lede">${esc(P.scenario)}</p></section>
        <section class="part"><h3><em>02</em>${esc(R.parts[1])}</h3><ol class="ledger">${P.theories.map(([who, idea], i) => `<li><span class="n">0${i + 1}</span><span class="who">${esc(who)}</span><span class="idea">${esc(idea)}</span></li>`).join('')}</ol></section>
        <section class="part"><h3><em>03</em>${esc(R.parts[2])}</h3><p class="argtext">${esc(P.text)}</p></section>
        <section class="part"><h3><em>04</em>${esc(R.parts[3])}</h3><div>
          <div class="elegend">${KEYS.map((k) => `<span style="--c:var(--m-${k})"><i></i>${esc(W.stats[k])}</span>`).join('')}</div>
          <div class="echart-scroll"><svg class="echart" viewBox="0 -4 ${CW} 210">${chart}</svg></div>
          <div class="eorders">${orders}</div>
        </div></section>
        <div class="signoff"><div class="line"><span class="cursive">${esc(getName() || '')}</span><small>${esc(R.director)}</small></div><span class="stamp">${esc(aligned ? R.survived : R.shutStamp)}</span></div>
      </article>
      <article class="edoc ereveal" id="atlas">
        <div class="doctop"><span>${esc(A.top)}</span><span>${esc(A.found(found.size))}</span></div>
        <h2 class="doctitle">${esc(A.title)}</h2>
        <p class="docsub">${esc(A.sub)}</p>
        <div class="eunlock">
          <div class="upips" style="--fill:${tierAt(Math.max(1, Math.min(MAX_GAMES, games)))}%">${Array.from({ length: MAX_GAMES }, (_, i) => i + 1).map((n) => `<i class="${games >= n ? 'on' : ''}" style="left:${tierAt(n)}%"><em>${n}</em></i>`).join('')}</div>
          <div class="medals">${A.tiers.map(([n, b, t], i) => { const got = games >= n; return `<div class="medal ${got ? 'got' : ''}" style="--at:${tierAt(n)}%"><span class="disc">${icon(TIER_ICON[i], 26)}<i class="badge">${icon(got ? 'check' : 'lock', 12)}</i></span><b>${esc(b)}</b><small>${esc(got ? t : A.unlockAt(n - games))}</small></div>`; }).join('')}</div>
          <p class="pnote">${esc(A.played(Math.min(games, MAX_GAMES)))}${games < MAX_GAMES ? ` · ${esc(A.nextUnlock(A.tiers.find(([n]) => n > games)))}` : ''}</p>
        </div>
        <div class="etiles">${ENDS.map((k) => { const got = found.has(k); return `<button class="etile ${got ? '' : 'locked'} ${k === atlasSel ? 'sel' : ''}" data-end="${k}">${artOf(k)}${got ? '' : `<span class="lock">${icon('lock', 26)}</span>`}<span class="tag ${k === key ? 'now' : got ? 'found' : ''}">${esc(k === key ? A.thisGame : got ? A.foundTag : A.notFound)}</span><span class="cap"><b>${esc(headOf(k))}</b></span></button>`; }).join('')}</div>
        ${atlasGuide(atlasSel, found, games)}
      </article>
    </div>
    <div class="eacts"><div class="edock"><button class="ebtn primary" id="share">${icon('share', 18)}<span>${esc(W.share.button)}</span></button><button class="ebtn" id="again">${icon('restart', 18)}<span>${esc(W.again)}</span></button></div></div>
  </div>`;
}

// The run card: how this run ended, where each indicator ended, and the earlier runs saved in this browser.
let runs = loadRuns();
let savedRun = null; // the game state already written to the list, so one game is saved once
function card() {
  const levels = [...METERS.map((m) => ({ k: m, lv: level(g, m), blown: g.blown === m })), { k: 'income', lv: bankLevel(g), blown: g.blown === 'income' }];
  return scoreCard({ ending: g.ending, grade: g.ending === 'aligned' ? worldOf(g).grade : null, year: yearOf(g), levels, runs });
}

function ending() {
  return endReport();
}

// ---------- screens ----------
function renderIntro() {
  document.body.style.cssText = '';
  runIntro(app, {
    direct: seenIntro,
    onPlay: () => {
      seenIntro = true;
      newRun();
      tut = tutSeen ? null : 0; tutSeen = true; tutHelp = false; drained = 0;
      if (tut === 0) g.firstDilemma = 'test'; // a first-time player always meets the same first scenario
      sound.setTension(0.2);
      screen = 'play';
      render();
    },
  });
}

function unlockSelected() {
  if (!sel || statusOf(g, sel) !== 'ready') return;
  const before = stageOf(g.cap * 10);
  trail.push({ state: g, act: ['buy', sel] });
  g = buy(g, sel);
  just = sel;
  if (PHONE.matches) sel = null; // the sheet closes, so the player sees the ability light up on the board
  sound.sfx.buy();
  if (stageOf(g.cap * 10) > before) { flash = 'evolve'; setTimeout(() => sound.sfx.evolve(), 250); }
  sound.setTension(Math.min(1, g.cap / 10));
  if (tut === 2 && !tutHelp && Object.keys(g.owned).length - 1 >= 2) tut = 3;
  if (g.phase === 'over') { sel = null; settle([{ type: 'ending', ending: g.ending }, { type: 'blowout', meter: g.blown }]); return; } // an unsafe unlock ends the game at once
  render();
}

// What would shut the lab down, so an unsafe unlock or order is marked before it is chosen. The game has no dice,
// so trying the move on a copy of the state is exact. Returns the indicator that would go past 5, or null.
const shutBy = (r) => (r.phase !== 'over' ? null : r.blown ?? (r.doom != null && r.ending === 'loss' ? 'risk' : null));

function renderPlay() {
  const ready = Object.keys(TECHS).some((id) => statusOf(g, id) === 'ready');
  const funded = g.news.find((n) => n.type === 'funding');
  const pressed = g.news.find((n) => n.type === 'pressure');
  g.news = [];
  if (funded) sound.sfx.evolve();
  app.innerHTML = `<div class="game ${flash === 'accident' ? 'shake' : ''} ${arriving ? 'arrive' : ''}">
    ${topbar()}
    ${leftPanel()}
    <div class="mid">
      <div class="boardwrap">${board()}<div class="wallet"><b>$${g.compute}B${delta('compute')}</b><small>(${esc(W.nextYear)} +$${revenue(g)}B)</small></div>${flash === 'accident' ? `<div class="toast bad">${icon('accident', 20)} ${esc(shipped ? W.shippedIncident : W.accident)}</div>` : ''}${flash === 'blocked' ? `<div class="toast good">${icon('lock', 20)} ${esc(W.blocked)}</div>` : ''}${flash === 'drain' ? `<div class="toast bad">${icon('accident', 20)} ${esc(W.drained(drained))}</div>` : ''}${pressed ? `<div class="toast bad low">${icon('accident', 20)} ${esc(W.pressure)} <span class="fx">${effects(pressed.fx, null)}</span></div>` : ''}${luck ? `<div class="toast gold${flash ? ' low' : ''}">${esc(W.goodLuck)}</div>` : ''}${funded && !luck && flash !== 'accident' && flash !== 'drain' ? `<div class="toast gold">${icon('money', 20)} ${esc(W.milestone(funded.amount))}</div>` : ''}</div>
      <aside class="rightcol">${info()}<button class="endbtn ${ready ? '' : 'urge'}" id="end"><i class="efill"></i><span class="ering"><svg viewBox="0 0 40 40"><circle class="etrack" cx="20" cy="20" r="17"/><circle class="eprog" cx="20" cy="20" r="17" pathLength="100"/></svg><svg class="earrow" viewBox="0 0 24 24" width="16" height="16"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="elab">${esc(W.endTurn)}</span></button></aside>
    </div>
    ${g.phase === 'dilemma' || g.phase === 'crisis' ? dilemma() : ''}${g.phase === 'over' && !breach ? ending() : ''}${breach ? breachBanner() : ''}${tutorial()}${paused ? pauseMenu() : ''}
  </div>`;
  if (tut != null && !paused && tutHelp && tut === 4) {
    app.appendChild(app.querySelector('.tut'));
    document.getElementById('tutnext').addEventListener('click', () => { sound.sfx.click(); tut = null; tutHelp = false; render(); });
  } else if (tut != null && !paused) {
    // everything is blacked out except the one thing to press, and an arrow points at it
    const unlockBtn = tut === 2 && !tutHelp && document.getElementById('unlock');
    const target = (unlockBtn && app.querySelector('.info')) || app.querySelector(TUT_TARGETS[tut]) || app.querySelector('.boardwrap');
    // On a phone the ability card is a sheet: the tag sits above it, so it covers none of its rows.
    const aims = tut === 4 ? [app.querySelector('.opt-a .signline')] : [(unlockBtn && PHONE.matches ? target : unlockBtn) || (tut === 2 && !tutHelp ? app.querySelector('.node.ready') : target)];
    if (tut === 4 && PHONE.matches) setTimeout(() => { // the scenario scrolls: lift the sign line so the tag under it is on screen
      const t = app.querySelector('.opt-a .signline'), md = t?.closest('.modal');
      if (md) md.scrollTop += t.getBoundingClientRect().top - (md.getBoundingClientRect().top + md.clientHeight * 0.4);
    }, 450);
    const tutEl = app.querySelector('.tut');
    app.appendChild(tutEl); // out of .game: its slide-in transform would shift a fixed overlay sideways
    // The screen slides in when a game starts, so the spotlight follows its target every frame
    // instead of being measured once. Otherwise it sits off to the side, then jumps.
    const spot = tutEl.querySelector('.spot');
    const sh = tutEl.querySelectorAll('.shade');
    const pointers = tutEl.querySelectorAll('.pointer');
    let lastKey = '';
    const sizes = new WeakMap();
    const place = () => {
      if (!tutEl.isConnected) return;
      const r = target.getBoundingClientRect();
      // A pulsing ability grows and shrinks, so its edges move every frame. Its center does not.
      // Anchor on the center and on the size it had when first measured, so the tag holds still.
      const as = aims.map((x) => {
        const b = x.getBoundingClientRect();
        if (!sizes.has(x)) sizes.set(x, [b.width, b.height]);
        const [w, h] = sizes.get(x);
        const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        return { left: cx - w / 2, top: cy - h / 2, width: w, bottom: cy + h / 2 };
      });
      const key = [r.left, r.top, r.width, r.height, ...as.flatMap((a) => [a.left, a.top])].map(Math.round).join();
      if (key !== lastKey) {
        lastKey = key;
        const box = { l: r.left - 6, t: r.top - 6, w: r.width + 12, h: r.height + 12 };
        spot.style.cssText = `left:${box.l}px;top:${box.t}px;width:${box.w}px;height:${box.h}px`;
        sh[0].style.cssText = `left:0;top:0;right:0;height:${box.t}px`;
        sh[1].style.cssText = `left:0;top:${box.t + box.h}px;right:0;bottom:0`;
        sh[2].style.cssText = `left:0;top:${box.t}px;width:${box.l}px;height:${box.h}px`;
        sh[3].style.cssText = `left:${box.l + box.w}px;top:${box.t}px;right:0;height:${box.h}px`;
        as.forEach((a, i) => { // a is reassigned for a big target
          const pt = pointers[i];
          if (!pt) return;
          // A big target (the whole board) has no room above or below it: the tag sits inside its top edge, with no arrow.
          const sheet = unlockBtn && PHONE.matches; // the phone's ability sheet: the tag sits above it
          const inside = !sheet && a.width * (a.bottom - a.top) > innerWidth * innerHeight * 0.3;
          const below = !sheet && (inside || tut === 4 || tut <= 1 || a.top < 170); // under the order cards (so no text is covered), or no room above
          pt.classList.toggle('below', below);
          pt.classList.toggle('inside', inside);
          if (inside) a = { ...a, bottom: a.top + 16 };
          const half = Math.min(innerWidth / 2, (pt.offsetWidth || 280) / 2 + 16); // keep the whole tag on screen, however wide it is
          pt.style.cssText = `left:${Math.min(innerWidth - half, Math.max(half, a.left + a.width / 2))}px;top:${below ? Math.min(a.bottom + 8, innerHeight - (pt.offsetHeight || 120) - 8) : a.top - 6}px`;
        });
      }
      tutFollow = requestAnimationFrame(place);
    };
    cancelAnimationFrame(tutFollow);
    place();
    document.getElementById('tutskip')?.addEventListener('click', () => { sound.sfx.click(); tut = null; g.firstDilemma = null; render(); });
    document.getElementById('tutnext')?.addEventListener('click', () => { sound.sfx.click(); if (tutHelp && tut >= W.tutHelp.length - 1) { tut = null; tutHelp = false; } else tut++; render(); });
  }
  document.body.dataset.tut = tut ?? '';
  const strip = app.querySelector('.riskbar'); // a scenario opens below the indicators, so they stay in view while deciding
  if (strip) document.documentElement.style.setProperty('--stripB', `${Math.round(strip.getBoundingClientRect().bottom)}px`);
  flash = null; luck = false; just = null; arriving = false;
  prev = snap();

  app.querySelectorAll('.node').forEach((n) => {
    const id = n.dataset.tech;
    const pick = () => {
      if (sel === id) return; // an ability is unlocked by signing for it, never by a second click
      sel = id;
      sound.sfx.hover();
      render();
    };
    n.addEventListener('click', pick);
    n.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.stopPropagation(); if (sel === id) signAbility?.(); else pick(); } }); // keyboard: Enter selects, Enter again signs
  });
  // End turn is one click: the button stamps, then the year closes.
  holdEnd = null;
  {
    const btn = document.getElementById('end');
    let done = false;
    const press = (e) => {
      if (done || g?.phase !== 'build') return;
      e?.preventDefault?.();
      done = true;
      btn.style.setProperty('--ep', '1');
      btn.classList.add('charging', 'sealed');
      sound.sfx.stamp();
      if (navigator.vibrate) navigator.vibrate([10, 30, 20]);
      setTimeout(turn, 340);
    };
    btn.addEventListener('click', press);
    holdEnd = () => press();
  }
  document.getElementById('iclose')?.addEventListener('click', () => { sel = null; sound.sfx.click(); render(); });
  // An order is not clicked. The player signs it: press and hold, and the pen writes the signature for you.
  // Let go early and the ink pulls back. The scratch of the pen follows its speed.
  signOrder = null; signAbility = null;
  app.querySelectorAll('.order:not(.locked) .signline, .info .signline').forEach((line) => {
    const opt = line.dataset.sign;
    const order = line.closest('.order, .info');
    const ability = order.classList.contains('info'); // an ability card: the same pen, and signing unlocks it
    const path = line.querySelector('.sig > path'); // the squiggle: drawn when there is no name, and always the sound's guide
    // A typed name: the mask stroke reveals the letters, and the pen icon rides the same line.
    const inkPath = line.querySelector('.inkpath');
    const penLine = line.querySelector('.penline');
    const nibPen = line.querySelector('.nibpen');
    const field = line.querySelector('.sfield');
    const penLen = penLine?.getTotalLength() ?? 0;
    // Chrome restarts a dash at every separate stroke, so each stroke gets its own dash: [start, length] along the whole name.
    const inks = inkPath ? [...inkPath.children].map((el) => { const l = el.getTotalLength(); return { el, l }; }) : [];
    let inkSum = 0; for (const s of inks) { s.at = inkSum; inkSum += s.l; }
    const pen = line.querySelector('.pen');
    const len = path.getTotalLength();
    let heldFor = 0; // ms the pen has been held: the longer you hold, the faster it writes
    let p = 0;
    let busy = false;
    let held = false;
    let raf = 0;
    let last = 0;
    let lastAt = null;
    const draw = (v) => {
      p = Math.max(0, Math.min(1, v));
      path.style.strokeDashoffset = `${100 * (1 - p)}px`;
      if (inkPath) {
        const done = inkSum * p;
        for (const s of inks) { const v = Math.max(0, Math.min(s.l, done - s.at)); s.el.style.strokeDasharray = `${v.toFixed(1)}px ${(s.l + 10).toFixed(1)}px`; s.el.style.visibility = v > 0.5 ? 'visible' : 'hidden'; } // a round cap on an empty dash would leave a dot
        const pt = penLine.getPointAtLength(Math.min(penLen, inkSum * p)).matrixTransform(penLine.getScreenCTM());
        const box = field.getBoundingClientRect();
        const k = field.offsetWidth / (box.width || 1); // the card shrinks a little while held
        nibPen.style.transform = `translate(${((pt.x - box.left) * k - 3).toFixed(1)}px, ${((pt.y - box.top) * k - 19).toFixed(1)}px) rotate(${(held ? -6 + 6 * Math.sin(p * 60) : 0).toFixed(1)}deg)`;
      } // a bare number is ignored by the browser, so the ink never showed
      const at = path.getPointAtLength(len * p);
      if (!inkPath) pen.style.transform = held ? `rotate(${-10 + 20 * Math.sin(p * 40)}deg)` : ''; // no name: the ring's pen scribbles instead
      order.style.setProperty('--sp', p.toFixed(3));
      order.classList.toggle('signing', p > 0);
      return at;
    };
    const commit = () => {
      busy = true; held = false;
      signHeld = true; // the finger is still down: the click its release makes is not the player's
      cancelAnimationFrame(raf);
      sound.scribble(0);
      order.classList.remove('holding');
      order.classList.add('signed');
      if (navigator.vibrate) navigator.vibrate([12, 40, 28]);
      if (ability) { sound.sfx.flourish(); setTimeout(unlockSelected, 380); return; }
      app.querySelectorAll('.order').forEach((o) => { if (o !== order) o.classList.add('discard'); });
      sound.sfx.flourish();
      setTimeout(() => sound.sfx.stamp(), 180);
      setTimeout(() => {
        sound.stopVoice();
        trail.push({ state: g, act: ['sign', opt] });
        sel = null;
        const r = answer(g, opt);
        g = r.state;
        shipped = r.events.some((e) => e.shipped);
        rivaled = r.events.some((e) => e.type === 'rival');
        if (r.events.some((e) => e.type === 'accident')) { flash = 'accident'; sound.sfx.alarm(); } // the year's incident comes after its scenario
        if (tut === 4) { tut = null; luck = true; g.doom = 0; } // the shipped model causes an incident every year: the first game is lost
        sound.sfx[opt === 'a' ? 'fast' : 'careful']();
        settle(r.events);
      }, 1250);
    };
    // One frame: the pen moves forward while held, and slides back when released.
    const frame = (now) => {
      const dt = Math.min(50, now - last); last = now;
      if (held) heldFor += dt;
      const rate = (0.25 + 1.1 * (heldFor / 1000)) / 1000; // starts slow, then speeds up: about 1.1 s for the whole name
      const next = held ? p + dt * rate : p - dt / 260;
      const at = draw(next);
      if (held && lastAt) {
        const speed = Math.hypot(at.x - lastAt.x, at.y - lastAt.y) / Math.max(1, dt); // path units per ms
        sound.scribble(Math.min(1, speed * 2.2), at.y / 50);
        if (navigator.vibrate && Math.random() < 0.08) navigator.vibrate(4);
      } else sound.scribble(0);
      lastAt = at;
      if (held && p >= 1) return commit();
      if (held || p > 0) raf = requestAnimationFrame(frame);
      else { lastAt = null; order.classList.remove('holding'); }
    };
    const press = (e) => {
      if (busy || e.target.closest('a, .more')) return; // a row opens its reason, it does not sign
      e.preventDefault();
      try { order.setPointerCapture?.(e.pointerId); } catch { /* the hold still works without capture */ }
      held = true; heldFor = 0;
      order.classList.add('holding');
      sound.sfx.penDown();
      if (navigator.vibrate) navigator.vibrate(8);
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const release = () => {
      if (!held || busy) return;
      held = false;
      sound.scribble(0);
      order.classList.remove('holding');
    };
    // On a touch screen the card scrolls, so only the signature line takes the pen.
    (ability || TOUCH ? line : order).addEventListener('pointerdown', press);
    line.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press must not open the phone's menu
    order.addEventListener('pointerup', release);
    order.addEventListener('pointercancel', release);
    order.addEventListener('lostpointercapture', release);
    // Keys 1 and 2 hold the pen until the signature is done.
    const auto = () => { if (busy) return; held = true; heldFor = 0; order.classList.add('holding'); sound.sfx.penDown(); last = performance.now(); raf = requestAnimationFrame(frame); };
    if (ability) signAbility = auto; else (signOrder ??= {})[opt] = auto;
    draw(0);
  });
  bindTimeline(app);
  document.getElementById('share')?.addEventListener('click', () => { sound.sfx.click(); if (shareData) openShare(shareData); });
  document.getElementById('again')?.addEventListener('click', () => { sound.stopVoice(); sound.sfx.click(); sound.setTension(0); g = null; sel = null; guide = null; atlasSel = null; screen = 'intro'; render(); });
  bindEnding();
  document.getElementById('more')?.addEventListener('click', () => { sound.sfx.click(); g = keepGoing(g); sound.playAmbient(); render(); });
  document.getElementById('help').addEventListener('click', () => { tut = 0; tutHelp = true; render(); });
  document.getElementById('pause').addEventListener('click', () => { sound.sfx.click(); paused = true; if (PHONE.matches) sel = null; render(); });
  document.getElementById('resume')?.addEventListener('click', () => { sound.sfx.click(); paused = false; render(); });
  document.getElementById('films')?.addEventListener('click', () => { sound.sfx.click(); openGallery(); });
  document.getElementById('replayfilms')?.addEventListener('change', (e) => { sound.sfx.click(); setSkipFilms(e.target.checked); });
  document.getElementById('restart')?.addEventListener('click', () => { sound.stopVoice(); sound.sfx.click(); tut = null; tutHelp = false; newRun(); render(); });
  document.getElementById('snd').addEventListener('click', () => { sound.unlock(); sound.setOn(!sound.isOn()); if (sound.isOn()) sound.playAmbient(); render(); });
  applyGuide();
}

// The ending page: the scene blurs as the report scrolls over it, tiles pick an ending, and a route can be played.
function bindEnding() {
  const v = app.querySelector('.endv');
  if (!v) return;
  const onScroll = () => v.style.setProperty('--p', Math.min(1, v.scrollTop / innerHeight).toFixed(3));
  v.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { root: v, threshold: 0.06 });
  v.querySelectorAll('.ereveal').forEach((el) => io.observe(el));
  const bindPlay = () => v.querySelector('#playroute')?.addEventListener('click', (e) => {
    sound.stopVoice(); sound.sfx.click();
    guide = e.currentTarget.dataset.route;
    newRun(); tut = null; tutSeen = true; seenIntro = true; atlasSel = null; screen = 'play';
    sound.setTension(0.2); render();
  });
  v.querySelectorAll('.etile').forEach((t) => t.addEventListener('click', () => {
    sound.sfx.click();
    atlasSel = t.dataset.end;
    v.querySelectorAll('.etile').forEach((x) => x.classList.toggle('sel', x === t));
    const found = new Set([...v.querySelectorAll('.etile:not(.locked)')].map((x) => x.dataset.end));
    const games = previewGames ?? (savedRun === g ? runs.length : runs.length + 1);
    v.querySelector('.eguide').outerHTML = atlasGuide(atlasSel, found, games);
    bindPlay();
    if (matchMedia('(max-width: 860px)').matches) v.querySelector('.eguide')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  bindPlay();
}

// The route guide: during a normal game, a bot points at the next thing to click. The player still clicks.
// It reads the game state, so it never falls out of step: the next unowned ability this year, then End turn, then the order.
let guide = null; // 'utopia' | 'fragile' | 'cage' while a route is being played
let guideRaf = 0;
let offAt = null; // the move count when the player left the route: Undo brings them back, one more move ends the guide
function guideStep() {
  if (!guide || !g || g.phase === 'over' || paused || tut != null) return null;
  const R = ROUTES[guide], i = g.turn - 1, step = R[i];
  if (!step) return null;
  const planned = new Set(R.slice(0, i + 1).flatMap((r) => r[0]));
  const signed = g.log.filter((e) => e.k === 'order' || e.k === 'crisis');
  const off = Object.keys(g.owned).some((id) => id !== 'root' && !planned.has(id)) || signed.some((e, n) => R[n] && e.opt !== R[n][1]);
  const yearSteps = step[0].length + 2;
  const why = W.routeWhy?.[guide]?.[i] ?? {};
  const base = { y: yearOf(g), of: yearSteps };
  if (off) return { ...base, off: true };
  if (g.phase === 'build') {
    const next = step[0].find((id) => !g.owned[id]);
    const n = step[0].filter((id) => g.owned[id]).length + 1;
    if (next) return sel === next ? { ...base, n, why: why.u, target: '.info .signline', text: W.guide.unlock(W.techs[next]) } : { ...base, n, why: why.u, target: `.node[data-tech="${next}"]`, text: W.guide.pick(W.techs[next]) };
    return { ...base, n: yearSteps - 1, why: why.u, target: '#end', text: W.guide.end };
  }
  if (g.phase === 'dilemma' || g.phase === 'crisis') return { ...base, n: yearSteps, why: why.s, target: `.order.opt-${step[1]} .signline`, text: W.guide.order(scenWords(g.dilemma)[step[1]]) };
  return null;
}
// With an order card open, the guide takes the empty column beside the card, under the indicators, so it never covers the card.
// It keeps its full size when the column is wide enough, and grows taller instead when the column is narrow.
function placeGuide(box) {
  const m = document.querySelector('.veil.decide .modal')?.getBoundingClientRect();
  const W = innerWidth, H = innerHeight, pad = 16, top = (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--stripB')) || 150) + 10;
  let css = '', cls = '';
  if (PHONE.matches) { css = `left:8px;right:8px;width:auto;top:${top - 4}px;bottom:auto;`; cls = 'mini'; }
  else if (m && m.width) {
    const right = W - m.right - pad * 2, left = m.left - pad * 2, side = Math.max(right, left);
    if (side >= 200) {
      const w = Math.min(360, side), x = right >= left ? m.right + pad : m.left - pad - w;
      css = `left:${x}px;top:${top}px;bottom:auto;width:${w}px;`; cls = w < 360 ? 'tall' : '';
    } else if (H - m.bottom - pad * 2 >= 120) css = `left:${Math.max(pad, m.left)}px;top:${m.bottom + pad}px;bottom:auto;`, cls = 'mini';
    else { // no free space: tuck a short version into the corner of the scenario picture, away from the orders
      const st = document.querySelector('.veil.decide .stage')?.getBoundingClientRect() ?? m, w = Math.min(360, st.width - 24);
      css = `left:${st.right - 12 - w}px;top:${st.top + 12}px;bottom:auto;width:${w}px;`; cls = 'mini';
    }
  }
  if (box.style.cssText !== css) box.style.cssText = css;
  box.classList.toggle('tall', cls === 'tall'); box.classList.toggle('mini', cls === 'mini');
  if (PHONE.matches) document.documentElement.style.setProperty('--gbotH', `${box.offsetHeight}px`);
}
function applyGuide() {
  cancelAnimationFrame(guideRaf);
  document.querySelector('.gbot')?.remove(); document.querySelector('.gpoint')?.remove(); document.documentElement.style.removeProperty('--gbotH');
  document.querySelectorAll('.gtarget').forEach((x) => x.classList.remove('gtarget'));
  const st = guideStep();
  if (!st) { offAt = null; return; }
  if (st.off) {
    offAt ??= trail.length;
    if (trail.length > offAt) { guide = null; offAt = null; return; } // they kept going: the guide steps aside and they find their own ending
  } else offAt = null;
  const box = document.createElement('div');
  box.className = `gbot ${st.off ? 'off' : ''} ${!st.off && st.why ? 'haswhy' : ''}`;
  box.title = W.guide.head(headOf(guide));
  box.innerHTML = `<div class="ghead"><span class="gav">${icon('bot', 16)}</span><b class="gstep">${esc(st.off ? W.guide.head(headOf(guide)) : W.guide.year(st.y, st.n, st.of))}</b><button class="gx" id="gstop" aria-label="${esc(W.guide.stop)}" title="${esc(W.guide.stop)}">${icon('close', 14)}</button></div><p class="gmsg">${esc(tap(st.off ? W.guide.off : st.text))}</p>${!st.off && st.why ? `<p class="gwhy"><b>${esc(W.guide.why)}:</b> ${esc(st.why)}</p>` : ''}${st.off ? `<button class="gundo" id="gundo">${icon('restart', 14)} ${esc(W.guide.undo)}</button>` : ''}`;
  // While building, the guide sits in the top-right corner of the skill map, just under the indicators. An order card covers the map, so then it stays at the bottom.
  const wrap = g.phase === 'build' && document.querySelector('.boardwrap');
  if (wrap && wrap.clientWidth >= 400 && !PHONE.matches) { box.classList.add('inboard'); wrap.append(box); } else { document.body.append(box); placeGuide(box); }
  box.querySelector('#gstop').addEventListener('click', () => { sound.sfx.click(); guide = null; offAt = null; applyGuide(); });
  box.querySelector('#gundo')?.addEventListener('click', () => { sound.sfx.click(); const t = trail.pop(); if (t) { g = t.state; sel = null; } offAt = null; render(); });
  if (st.off) return;
  const pt = document.createElement('div');
  pt.className = 'gpoint'; pt.innerHTML = `<span class="gring"></span><span class="garrow">${icon('arrow', 34)}</span>`;
  document.body.append(pt);
  const follow = () => { // the target can move while a card animates in, so the pointer follows it
    if (!box.classList.contains('inboard')) placeGuide(box);
    const el = document.querySelector(st.target);
    if (el) { el.classList.add('gtarget'); const r = el.getBoundingClientRect(); pt.hidden = !r.width; pt.style.cssText = `left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px`; }
    else pt.hidden = true;
    guideRaf = requestAnimationFrame(follow);
  };
  follow();
}

function settle(events) {
  const end = events.find((e) => e.type === 'ending');
  const blew = events.find((e) => e.type === 'blowout');
  if (end && blew && !breach) { // show the breach first, then the ending
    breach = blew.meter;
    sound.sfx.alarm();
    sound.stopMusic(0.8);
    render();
    const was = g;
    setTimeout(() => { if (g === was) { breach = null; settle([end]); } }, BREACH_MS);
    return;
  }
  if (end) {
    sound.stopMusic(1.2);
    sound.sfx.hit();
    setTimeout(() => sound.sfx[ENDING_SFX[end.ending]](), 300);
    const e = W.endings[end.ending];
    // A win is silent: the world paragraph is read, not narrated. A loss reads its ending line.
    if (end.ending !== 'aligned') setTimeout(() => { if (g?.phase === 'over') sound.say(`ending-${end.ending}`, `${e.head}. ${e.body}`); }, 2200);
    if (end.ending !== 'aligned' && g.doom == null && trail.length) findLesson();
    if (savedRun !== g) {
      savedRun = g;
      const picks = [];
      for (const l of g.log) {
        if (l.k !== 'buy' && l.k !== 'order') continue;
        let p = picks.find((x) => x.t === l.t);
        if (!p) picks.push(p = { t: l.t, y: 2026 + l.t, buys: [], order: null });
        if (l.k === 'buy') p.buys.push(l.id); else p.order = [l.id, l.opt];
      }
      runs = saveRun({ ending: g.ending, grade: g.ending === 'aligned' ? worldOf(g).grade : null, year: yearOf(g), blown: g.blown ?? null, lv: { ...Object.fromEntries(METERS.map((m) => [m, level(g, m)])), income: bankLevel(g) }, picks: picks.map(({ t, ...p }) => p) });
    }
  }
  sound.setTension(Math.min(1, g.cap / 10));
  render();
}

function turn() {
  if (!g || g.phase !== 'build') return;
  const before = stageOf(g.cap * 10);
  trail.push({ state: g, act: ['end'] });
  const r = endTurn(g);
  g = r.state;
  sel = null;
  if (tutHelp) { tut = null; tutHelp = false; } // help never forces a choice
  if (tut != null && tut < 4) tut = g.phase === 'dilemma' ? 4 : null;
  drained = r.events.find((e) => e.type === 'drain')?.amount ?? 0;
  shipped = r.events.some((e) => e.shipped);
  rivaled = r.events.some((e) => e.type === 'rival');
  if (r.events.some((e) => e.type === 'accident')) { flash = 'accident'; sound.sfx.alarm(); }
  else if (drained) { flash = 'drain'; sound.sfx.alarm(); }
  else if (g.phase === 'dilemma') sound.sfx.whoosh();
  if (g.phase === 'dilemma') {
    const id = g.dilemma;
    const film = W.stories?.[id] && STORY_TIMES[id] && FILMS[id];
    if (film && !(skipFilms && seenStories.has(id))) playStory(id); // new films always play; seen ones only if the player turned skipping off
    else if (film) setTimeout(() => { if (g?.dilemma === id) sound.say(`hook-${id}`, W.stories[id].at(-1)); }, 450); // seen it: read only its last line (audio/hook-*.mp3, cut from the story)
    else setTimeout(() => { if (g?.dilemma === id) sound.say(`dilemma-${id}`, W.dilemmaIntro[id] || W.crisisIntro?.[id] || scenWords(id).title); }, 450);
  }
  if (g.phase === 'crisis') {
    const c = CRISES.find((x) => x.id === g.crisis);
    sound.sfx.hit();
    setTimeout(() => { if (g?.crisis === c.id) sound.say(`event-${c.id}`, W.crises[c.id]); }, 500);
  }
  if (stageOf(g.cap * 10) > before && !flash) flash = 'evolve';
  settle(r.events);
}

// The score follows the board: the worst risk and the AI level set the intensity, AI risk sets the alignment.
function musicMood() {
  if (!g || screen !== 'play') return;
  const worst = Math.max(...METERS.map((m) => level(g, m)));
  const intensity = Math.min(1, 0.08 + ((worst - 1) / 4) * 0.65 + (Math.min(g.cap, GOAL) / GOAL) * 0.3 + (rivalLevel(g) > g.cap ? 0.08 : 0));
  const alignment = (5 - level(g, 'risk')) / 4;
  const scene = g.phase === 'over' ? (g.ending === 'aligned' ? 'good' : 'bad') : g.phase;
  sound.setMood({ intensity, alignment, scene });
}

function render() {
  (screen === 'intro' ? renderIntro : renderPlay)();
  musicMood();
}

addEventListener('keydown', (e) => {
  if (storyEl) return; // a running film owns the keyboard (src/cutscene.js)
  if (galleryEl) { if (e.key === 'Escape') closeGallery(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || screen !== 'play') return;
  if (paused) { if (e.key === 'Escape') { paused = false; render(); } return; }
  if (e.key === 'Escape' && g?.phase !== 'over') { paused = true; render(); return; }
  if (tut != null && (tut <= 1 || tutHelp)) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); document.getElementById('tutnext')?.click(); } return; }
  if ((g.phase === 'dilemma' || g.phase === 'crisis') && (e.key === '1' || e.key === '2')) signOrder?.[e.key === '1' ? 'a' : 'b']?.();
  else if (g.phase === 'build' && e.key === ' ') { e.preventDefault(); if (!e.repeat) holdEnd?.(); }
});

// For testing only: open the page with ?debug to change the game state from the console.
if (location.search.includes('debug')) window.debugGame = { patch: (o) => { Object.assign(g, o); render(); }, get: () => g };

// Preview: open with ?ending=loss|revolt|war|overtaken|broke|utopia|fragile|cage to jump straight to that ending screen.
// A bar at the top links all eight. A preview is not a real run, so it is not saved to the run list.
const PREVIEWS = ['loss', 'revolt', 'war', 'overtaken', 'broke', 'utopia', 'fragile', 'cage'];
const jumpTo = new URLSearchParams(location.search).get('ending');
if (new URLSearchParams(location.search).has('games')) previewGames = +new URLSearchParams(location.search).get('games');
if (PREVIEWS.includes(jumpTo)) {
  newRun(); tut = null; tutSeen = true; seenIntro = true; arriving = false;
  Object.assign(g, { phase: 'over', turn: 7, risk: 2, unrest: 2, tension: 2, peer: 2 });
  const traits = { utopia: ['p3a', 'p3b', 'g4'], fragile: ['p3a'], cage: [] }[jumpTo];
  if (traits) {
    g.ending = 'aligned';
    for (const t of traits) g.owned[t] = 1;
    if (jumpTo === 'cage') Object.assign(g, { risk: 4, unrest: 4 });
  } else {
    const meter = { loss: 'risk', revolt: 'unrest', war: 'tension', overtaken: 'peer', broke: 'income' }[jumpTo];
    g.ending = jumpTo; g.blown = meter; g.turn = 3;
    if (meter === 'income') g.income = 0; else g[meter] = 6;
  }
  // a made-up history, one signed order a year, rising toward the final levels, so the chart can draw
  const last = Math.min(g.turn, ROUNDS);
  for (let t = 1; t <= last; t++) {
    const s = structuredClone(g);
    s.turn = t; s.phase = 'dilemma'; s.blown = null;
    for (const m of METERS) s[m] = Math.min(5, 2 + (g[m] - 2) * (t - 1) / last);
    trail.push({ state: s, act: ['sign', 'a'] });
    g.log.push({ k: 'order', id: TIMELINE[t - 1], opt: 'a', t });
  }
  savedRun = g;
  screen = 'play';
  const bar = document.createElement('nav');
  bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:6px;background:rgba(8,12,18,.92);font:13px system-ui';
  for (const id of PREVIEWS) {
    const a = document.createElement('a');
    a.href = `?ending=${id}`; a.textContent = id;
    a.style.cssText = `padding:4px 10px;border-radius:6px;text-decoration:none;color:${id === jumpTo ? '#0b0f14' : '#dfe6f1'};background:${id === jumpTo ? '#d9b45a' : '#1c2531'}`;
    bar.append(a);
  }
  document.body.append(bar);
}

render();
