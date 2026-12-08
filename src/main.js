import { SOURCES } from './sources.js';
import { EVIDENCE } from './evidence.js';
import { RELATED, YEAR_SOURCES } from './related.js';
import { TECHS, DILEMMAS, CRISES, GOAL, ROUNDS, newGame, buy, endTurn, answer, keepGoing, statusOf, costOf, unmet, after, score, yearOf, yearAt, bankLevel, revenue, METERS, DRAIN, SAFE_LEVEL, levelOf, level, drainOf, rivalSpeed, drainTurns, rivalLevel, rivalNext } from './game.js';
import { WORDS as W } from './words.js';
import { aiAvatar, stageOf } from './avatar.js';
import { drawScene, drawWorld } from './scenes.js';
import { icon, iconG } from './icons.js';
import { runIntro } from './intro.js';
import * as sound from './sound.js';
import { STORY_TIMES } from './storytimes.js';
import { PHILOSOPHY as PH } from './philosophy.js';
import { loadRuns, saveRun, scoreCard, bindRuns } from './runs.js';
import { replayChart } from './replay.js';

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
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
let flash = null; // 'accident' | 'blocked' | 'evolve' | 'drain'
let drained = 0; // AI XP lost to high risk levels on the last turn
let just = null; // ability unlocked a moment ago
let prev = null; // stats at the last draw, for the floating changes
let arriving = false; // true for the first draw after the title sequence
let tut = null; // tutorial step, or null when it is closed
let tutFollow = 0; // animation frame that keeps the tutorial spotlight on its target
let signOrder = null; // { a, b }: signs a scenario order from the keyboard
let tutSeen = false; // the tutorial runs on the first game after the page opens; later games skip it (? replays it)
// The tutorial makes the player do the three steps once: unlock two abilities, end the turn, answer a scenario.
// Steps: 0 the goal, 1 unlock two abilities, 2 end the turn, 3 sign an order.
// Tutorial steps: 0 timeline, 1 the five indicators, 2 abilities, 3 End the year, 4 the first scenario.
// Step 5 comes after the first scenario: it points at the ? button for help.
const TUT_TARGETS = ['.objective', '.riskbar', '.boardwrap', '#end', '.modal', '#help'];
let paused = false;
let tutHelp = false; // opened from the ? button: the same steps, each with a Next button, and nothing forced
let best = 0;
try { best = Number(localStorage.getItem('best')) || 0; } catch { /* storage is optional */ }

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
      : `<g class="cost" transform="translate(22 -22)"><rect x="-15" y="-10" width="30" height="20" rx="10"/><text y="4">$${costOf(g, id)}</text></g>`;
    const kills = st === 'ready' && shutBy(buy(g, id));
    const warnBadge = kills ? `<g class="doomtag" transform="translate(-22 -22)"><circle r="10"/>${iconG('accident', 0.55)}</g>` : '';
    nodes.push(`<g class="node ${t.branch} ${st} ${kills ? 'doom' : ''} ${g.owned[id] ? 'has' : ''} ${sel === id ? 'sel' : ''} ${just === id ? 'just' : ''}" data-tech="${id}" tabindex="0" role="button" aria-label="${esc(W.techs[id])}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
      <polygon class="ring" points="${HEX}"/><polygon class="disc" points="${HEX}"/>
      ${iconG(t.icon, 1.05)}${badge}${warnBadge}
      ${t.repeat && n ? `<g class="count" transform="translate(-22 -22)"><circle r="10"/><text y="4">×${n}</text></g>` : ''}
      ${want === id && !g.owned[id] ? `<g class="wanted" transform="translate(0 -40)">${iconG('accident', 0.6)}</g>` : ''}
    </g>`);
  }
  // Each branch name sits in open space past the tip of its branch, so no hexagon or price covers it.
  const TAG = { cap: [-67, -372], safety: [-288, 52], people: [288, 38], geo: [0, 306] };
  const labels = Object.entries(TAG).map(([b, [x, y]]) => {
    const w = W.branches[b].length * 10.4 + 26;
    return `<g class="btag ${b}" transform="translate(${x} ${y})"><rect x="${(-w / 2).toFixed(0)}" y="-13" width="${w.toFixed(0)}" height="26" rx="13"/><text class="blabel" y="4.5" text-anchor="middle">${esc(W.branches[b])}</text></g>`;
  }).join('');
  return `<svg class="board" viewBox="-400 -418 800 772" role="group" aria-label="${esc(W.title)}">
    <circle class="halo" r="58"/>
    ${links.join('')}${labels}
    <g class="core tint ${flash === 'evolve' ? 'evolved' : ''}" style="${tintOf(g.cap * 10)}"><g class="pop"><g transform="translate(-70 -70)">${aiAvatar(g.cap * 10, (5 - g.risk) * 25, 140)}</g></g></g>
    ${nodes.join('')}
  </svg>`;
}

// The pen stroke drawn when the player holds to sign: an order, or an ability.
const SIG = 'M14 42C4 36 8 2 30 4C46 6 36 24 22 31C14 35 12 40 20 38C28 36 34 22 40 26C44 30 40 36 46 34C52 32 54 22 50 22C46 22 48 34 56 34C64 34 66 6 72 8C76 10 70 34 76 34C82 34 84 24 88 26C92 28 88 36 94 34C100 32 102 24 98 24C94 24 96 36 104 34C112 32 116 4 122 6C128 8 118 36 126 34C132 32 136 26 140 28C144 30 142 36 148 34C156 32 160 14 166 16C170 18 164 36 172 36C180 36 186 26 190 30C196 36 200 44 180 44C150 44 80 42 40 46C30 47 24 44 30 42';
let signAbility = null; // signs the selected ability from the keyboard

function info() {
  if (!sel) return '<div class="info empty"></div>';
  const t = TECHS[sel];
  const st = statusOf(g, sel);
  const cost = costOf(g, sel);
  const kills = st === 'ready' && shutBy(buy(g, sel));
  const action = st === 'ready' ? `<div class="signline unlocksign ${kills ? 'danger' : ''}" id="unlock" data-sign=""><span class="x">✕</span><svg class="sig" viewBox="0 0 220 50" preserveAspectRatio="none"><path pathLength="100" d="${SIG}"/></svg><i class="pen">${icon('pen', 22)}</i><small>${esc(W.signHere)} · <b>$${cost}B</b></small></div>`
    : st === 'poor' ? `<span class="cant">${esc(W.need(cost - g.compute))}</span>`
    : st === 'gated' ? `<span class="cant gatedmsg">${icon('lock', 14)} ${esc(W.gated)}. ${unmet(g, sel).map((u) => `${esc(W.needs)} ${esc(W.stats[u.stat])} ${esc(W.levelMax(u.max))}`).join('. ')}</span>`
    : `<span class="cant">${esc(st === 'owned' ? W.legend.owned : W.locked)}</span>`;
  return `<div class="info ${t.branch} ${kills ? 'doomed' : ''}">
    <div class="ihead"><span class="ibadge">${icon(t.icon, 22)}</span><div><b>${esc(W.techs[sel])}</b><small>${esc(W.branches[t.branch])}</small>${kills ? `<em class="shutnote">${esc(W.willShut)}</em>` : ''}</div></div>
    <div class="ibody"><p class="quote">${esc(W.techInfo[sel] ?? '')}</p><span class="fx">${effects(t.fx, st === 'owned' ? null : g, W.why[sel], sel, true)}</span>${PH.techs[sel] ? `<p class="lensline"><b>${esc(PH.techs[sel].lens)}:</b> ${esc(PH.techs[sel].line)}</p>` : ''}</div>
    ${action}
  </div>`;
}

// The scene art was drawn for a lab with safety and happiness scores.
const sceneState = () => ({ ...g, cap: g.cap * 10, safety: (5 - g.risk) * 25, happy: (5 - g.unrest) * 25 });

// ---------- the backstory before each scenario ----------
// A short narrated film: three shots of scene art, each with a slow smooth camera push, and a subtitle.
// Each story plays once per browser: a returning player goes straight to the scenario (see seenStories). It lives on <body>, outside the game's redraws, so nothing restarts it.
// Shots change on the narrator's own word timings (src/storytimes.js). Skip ends it at once.
const STORY_SHOTS = {
  test: [['test', '45% 45%'], ['test', '88% 55%'], ['release', '50% 50%']],
  theft: [['engineer', '46% 30%'], ['loop', '50% 55%'], ['engineer', '62% 70%']],
  engineer: [['test', '20% 40%'], ['test', '88% 55%'], ['release', '55% 45%']],
  work: [['held', '50% 50%'], ['contract', '62% 55%'], ['held', '30% 60%']],
  successor: [['loop', '50% 50%'], ['loop', '58% 42%'], ['test', '80% 50%']],
  pause: [['treaty', '50% 40%'], ['contract', '70% 55%'], ['treaty', '50% 70%']],
  trust: [['loop', '50% 50%'], ['test', '20% 40%'], ['alone', '50% 70%']],
};
let storyEl = null;
// Stories already watched, remembered across games in this browser.
const seenStories = new Set();
try { JSON.parse(localStorage.getItem('seenStories') || '[]').forEach((x) => seenStories.add(x)); } catch { /* storage is optional */ }
function markSeen(id) {
  seenStories.add(id);
  try { localStorage.setItem('seenStories', JSON.stringify([...seenStories])); } catch { /* storage is optional */ }
}
function playStory(id) {
  markSeen(id);
  endStory(false);
  const lines = W.stories[id];
  const { at, dur } = STORY_TIMES[id];
  const shots = STORY_SHOTS[id] || lines.map(() => [DILEMMAS[id]?.art || 'test', '50% 50%']);
  const el = document.createElement('div');
  el.className = 'backstory';
  el.innerHTML = `<div class="frame">${shots.map(([art, origin], i) => `<div class="shot" data-i="${i}"><div class="cam" style="transform-origin:${origin};--d:${((at[i + 1] ?? dur) - at[i]).toFixed(2)}s"><div class="jit">${drawScene(art, sceneState())}</div></div></div>`).join('')}
      <i class="grain"></i><i class="flicker"></i><i class="vignette"></i></div>
    <small class="when">${esc(W.dilemmaKicker)} ${g.turn} / ${ROUNDS}</small>
    <p class="sub"></p>
    <button class="storyskip" id="storyskip">${esc(W.skipStory)} <span aria-hidden="true">&rsaquo;&rsaquo;</span></button>
    <i class="bar" style="--d:${dur}s"></i>`;
  document.body.appendChild(el);
  document.body.classList.add('storying'); // the scenario card stays hidden until the story ends
  storyEl = el;
  const show = (i) => {
    el.querySelectorAll('.shot').forEach((s) => s.classList.toggle('on', Number(s.dataset.i) === i));
    el.querySelector('.sub').textContent = lines[i];
    el.classList.remove('cut'); void el.offsetWidth; el.classList.add('cut'); // a one-frame black cut between shots
  };
  const timers = at.map((t, i) => setTimeout(() => show(i), t * 1000));
  timers.push(setTimeout(() => endStory(true), dur * 1000));
  el.timers = timers;
  sound.say(`story-${id}`, lines.join(' '));
  el.querySelector('#storyskip').addEventListener('click', () => { sound.sfx.click(); endStory(true); });
}
function endStory(stopVoice) {
  if (!storyEl) return;
  storyEl.timers.forEach(clearTimeout);
  if (stopVoice) sound.stopVoice();
  const el = storyEl;
  storyEl = null;
  document.body.classList.remove('storying');
  if (g?.phase === 'dilemma') render(); // the scenario card now enters
  el.classList.add('out');
  setTimeout(() => el.remove(), 450);
}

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
    <div class="signline" data-sign="${o}"><span class="x">✕</span><svg class="sig" viewBox="0 0 220 50" preserveAspectRatio="none"><path pathLength="100" d="${SIG}"/></svg><i class="pen">${icon('pen', 22)}</i><small>${esc(W.signHere)}</small></div>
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
function story(grade) {
  const lv = (s) => [...METERS.map((m) => (s.blown === m ? 6 : level(s, m))), s.blown === 'income' ? 6 : bankLevel(s)];
  const signs = trail.map((x, i) => ({ ...x, i })).filter((x) => x.act[0] === 'sign');
  const orders = g.log.filter((e) => e.k === 'order' || e.k === 'crisis');
  const byTurn = new Map(); // year number -> what happened that year
  signs.forEach((x, n) => {
    const e = orders[n], after = trail[x.i + 1]?.state ?? g;
    if (!e) return;
    const words = e.k === 'order' ? { title: scenWords(e.id).title, choice: scenWords(e.id)[e.opt], lens: PH.orders[e.id]?.[e.opt]?.lens } : { title: W.crises[e.id], choice: W.crisisOptions[e.id][e.opt] };
    byTurn.set(x.state.turn, { ...words, lv: lv(after) });
  });
  const last = Math.min(g.turn, ROUNDS); // a game can also end on an unlock or at the end of a year, with no order signed
  if (g.phase === 'over') byTurn.set(last, { ...(byTurn.get(last) || {}), lv: lv(g) });
  const first = trail[0]?.state.turn ?? 1;
  const years = Array.from({ length: ROUNDS }, (_, i) => {
    const t = first + i, y = byTurn.get(t);
    return y ? { year: yearAt(t), ...y, buys: g.log.filter((e) => e.k === 'buy' && e.t === t).map((e) => W.techs[e.id]) } : { year: yearAt(t) };
  });
  const found = lesson && lesson !== 'busy' && lesson !== 'none' ? trail[lesson.index] : null;
  const turn = found ? found.state.turn - first : null;
  const note = found ? `${yearOf(found.state)}. ${actWords(found.act, found.state, true)} ${W.lesson.after}` : '';
  const m = PH.meters[METER_OF[g.ending]], close = grade ? PH.world[grade] : PH.endings[g.ending]; // the ethics of this ending, under the chart
  const why = m || close ? `<div class="why rp-why">${m ? `<p class="lens big"><b>${esc(m.lens)}</b> ${esc(m.line)}</p>` : ''}${close ? `<p class="close">${esc(close)}</p>` : ''}</div>` : '';
  return `<section class="panel story replay" id="replay"><h2>${esc(W.storyHeading)}</h2>${replayChart({ start: lv(trail[0]?.state ?? g), years, turn: turn != null && years[turn]?.lv ? turn : null, blown: g.blown ?? null, note })}${why}</section>`;
}


function worldEnding() {
  const w = worldOf(g);
  const tone = w.grade === 'utopia' ? 'good' : w.grade === 'fragile' ? 'warn' : 'bad';
  return `<div class="veil final"><div class="modal enter">
    <div class="stage">${drawWorld({ ...w.t, clean: true, cap: g.cap * 10, safety: (5 - g.risk) * 25 })}<div class="caption"><small class="kicker">${esc(W.world.heading)} · ${yearOf(g)}</small><h2 class="outcome ${tone}">${esc(W.world.grades[w.grade])}</h2></div></div>
    <ul class="traits">${Object.entries(w.t).map(([k, ok]) => `<li class="${ok ? 'good' : 'bad'}">${icon(ok ? 'check' : 'accident', 15)} ${esc(W.world.traits[k][ok ? 0 : 1])}</li>`).join('')}</ul>
    ${card()}
    <p class="lead">${text(W.endings.aligned.body)}</p>
    ${story(w.grade)}
    <div class="inline center"><button class="btn big" id="again">${esc(W.again)}</button></div>
  </div></div>`;
}

// The ? replay ends on a slide: an example scenario, shown flat, so nothing has to be signed.
function helpSlide() {
  const d = DILEMMAS.test, w = W.dilemmas.test;
  const opt = (o, n) => `<div class="hopt"><kbd>${n}</kbd><b>${esc(w[o])}</b><span class="orows">${orderRows(d[o], g, W.why.test?.[o], `test.${o}`)}</span>${PH.orders.test?.[o] ? `<p class="olens"><b>${esc(PH.orders.test[o].lens)}:</b> ${esc(PH.orders.test[o].line)}</p>` : ''}<small>${esc(W.signHere)}</small></div>`;
  return `<div class="tut slidemode"><div class="hslide enter">
    <div class="stage">${drawScene(d.art, sceneState())}<div class="caption"><small class="kicker">${esc(W.example)}</small><h2>${esc(w.title)}</h2></div></div>
    <div class="hopts">${opt('a', 1)}${opt('b', 2)}</div>
    <p class="hline">${esc(W.tutHelp[4])}</p>
    <div class="inline center"><button class="tnext" id="tutnext">${esc(W.start)}</button></div>
  </div></div>`;
}

// The tutorial looks the same on every step: the screen goes dark except the one thing to press,
// and a gold tag with an arrow points at it. Few words. The first scenario cannot be skipped.
function tutorial() {
  if (tut == null || paused) return '';
  if (tutHelp && tut === 4) return helpSlide();
  const done = Object.keys(g.owned).length - 1;
  const line = tutHelp ? W.tutHelp[tut] : tut === 2 && sel && statusOf(g, sel) === 'ready' ? W.tutUnlock : W.tutorial[tut];
  const pips = ''; // no progress dashes: they read as clutter next to the words
  const lastHelp = W.tutHelp.length - 1;
  const next = tut <= 1 || tutHelp || tut === 5 ? `<button class="tnext" id="tutnext">${esc(tut === 5 ? W.gotIt : tutHelp && tut === lastHelp ? W.start : W.next)}</button>` : '';
  // Step 1 shows what a breach looks like: a full bar flashing red, marked BREACHED.
  const demo = tut === 1 ? `<span class="breachkick" aria-hidden="true">${segs(5, 5, 5, 'breach')}<b class="breachtag">${esc(W.pastFive)}</b></span>` : '';
  const arrow = `<span class="tarrow">${icon('arrow', 40)}</span>`;
  return `<div class="tut s${tut}"><i class="shade"></i><i class="shade"></i><i class="shade"></i><i class="shade"></i><div class="spot"></div>
    <div class="pointer"><div class="bob"><span class="ptag ${tut <= 1 || tut === 4 || tutHelp || tut === 5 || line === W.tutUnlock ? 'wide' : ''}">${demo}<span class="pline">${esc(line)}</span>${pips}${next}</span>${arrow}</div></div>${tutHelp || tut === 5 ? '' : `<button class="tskip" id="tutskip">${esc(W.skipTutorial)}</button>`}</div>`;
}

// Pause: resume, or wipe the game and start over from year one.
function pauseMenu() {
  return `<div class="veil pausev"><div class="modal enter pausebox"><h2>${esc(W.paused)}</h2>
    <div class="inline center"><button class="btn big" id="resume">${esc(W.resume)}</button><button class="btn ghost big" id="restart">${esc(W.restart)}</button></div></div></div>`;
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
  const done = (res) => { lesson = res || 'none'; const el = document.getElementById('lesson'); if (el) el.innerHTML = lessonHtml(); const rp = document.getElementById('replay'); if (rp) rp.outerHTML = story(g.ending === 'aligned' ? worldOf(g).grade : undefined); };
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

// Why the lab broke, in the course's terms: the theory behind the indicator that broke, then a closing reflection.
const METER_OF = { loss: 'risk', revolt: 'unrest', war: 'tension', overtaken: 'peer', broke: 'income' };
function whyPanel(ending, grade) {
  const m = PH.meters[METER_OF[ending]];
  const close = grade ? PH.world[grade] : PH.endings[ending];
  if (!m && !close) return '';
  return `<section class="panel why"><h2>${esc(ending === 'aligned' ? W.whyHeld : W.whyBroke)}</h2>
    ${m ? `<p class="lens big"><b>${esc(m.lens)}</b> ${esc(m.line)}</p>` : ''}${close ? `<p class="close">${esc(close)}</p>` : ''}</section>`;
}

// The score card: this run's score, where each indicator ended, and the earlier runs saved in this browser.
const totalOf = (s) => score(s) + (s.ending === 'aligned' ? worldOf(s).good * 20 : 0);
let runs = loadRuns();
let savedRun = null; // the game state already written to the list, so one game is saved once
function card() {
  const levels = [...METERS.map((m) => ({ k: m, lv: level(g, m), blown: g.blown === m })), { k: 'income', lv: bankLevel(g), blown: g.blown === 'income' }];
  return scoreCard({ total: totalOf(g), best, year: yearOf(g), levels, runs });
}

function ending() {
  if (g.ending === 'aligned') return worldEnding();
  const e = W.endings[g.ending];
  return `<div class="veil final"><div class="modal enter">
    <div class="stage">${drawScene(ENDING_ART[g.ending], sceneState())}<div class="caption"><h2 class="outcome ${e.tone}">${esc(e.head)}</h2></div></div>
    ${card()}
    <p class="lead">${text(e.body)}</p>
    ${story()}
    <div class="inline center"><button class="btn big" id="again">${esc(W.again)}</button></div>
  </div></div>`;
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
      <div class="boardwrap">${board()}<div class="wallet"><b>$${g.compute}B${delta('compute')}</b><small>(${esc(W.nextYear)} +$${revenue(g)}B)</small></div>${flash === 'accident' ? `<div class="toast bad">${icon('accident', 20)} ${esc(shipped ? W.shippedIncident : W.accident)}</div>` : ''}${flash === 'blocked' ? `<div class="toast good">${icon('lock', 20)} ${esc(W.blocked)}</div>` : ''}${flash === 'drain' ? `<div class="toast bad">${icon('accident', 20)} ${esc(W.drained(drained))}</div>` : ''}${pressed ? `<div class="toast bad low">${icon('accident', 20)} ${esc(W.pressure)} <span class="fx">${effects(pressed.fx, null)}</span></div>` : ''}${funded && flash !== 'accident' && flash !== 'drain' ? `<div class="toast gold">${icon('money', 20)} ${esc(W.milestone(funded.amount))}</div>` : ''}</div>
      <aside class="rightcol">${info()}<button class="endbtn ${ready ? '' : 'urge'}" id="end">${esc(W.endTurn)}</button></aside>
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
    const aims = tut === 4 ? [app.querySelector('.opt-a .signline')] : [unlockBtn || (tut === 2 && !tutHelp ? app.querySelector('.node.ready') : target)];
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
          const inside = a.width * (a.bottom - a.top) > innerWidth * innerHeight * 0.3;
          const below = inside || tut === 4 || tut <= 1 || a.top < 170; // under the order cards (so no text is covered), or no room above
          pt.classList.toggle('below', below);
          pt.classList.toggle('inside', inside);
          if (inside) a = { ...a, bottom: a.top + 16 };
          const half = Math.min(innerWidth / 2, (pt.offsetWidth || 280) / 2 + 16); // keep the whole tag on screen, however wide it is
          pt.style.cssText = `left:${Math.min(innerWidth - half, Math.max(half, a.left + a.width / 2))}px;top:${below ? a.bottom + 8 : a.top - 6}px`;
        });
      }
      tutFollow = requestAnimationFrame(place);
    };
    cancelAnimationFrame(tutFollow);
    place();
    document.getElementById('tutskip')?.addEventListener('click', () => { sound.sfx.click(); tut = null; g.firstDilemma = null; render(); });
    document.getElementById('tutnext')?.addEventListener('click', () => { sound.sfx.click(); if (tut === 5 || (tutHelp && tut >= W.tutHelp.length - 1)) { tut = null; tutHelp = false; } else tut++; render(); });
  }
  document.body.dataset.tut = tut ?? '';
  const strip = app.querySelector('.riskbar'); // a scenario opens below the indicators, so they stay in view while deciding
  if (strip) document.documentElement.style.setProperty('--stripB', `${Math.round(strip.getBoundingClientRect().bottom)}px`);
  flash = null; just = null; arriving = false;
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
  document.getElementById('end').addEventListener('click', turn);
  // An order is not clicked. The player signs it: press and hold, and the pen writes the signature for you.
  // Let go early and the ink pulls back. The scratch of the pen follows its speed.
  signOrder = null; signAbility = null;
  app.querySelectorAll('.order:not(.locked) .signline, .info .signline').forEach((line) => {
    const opt = line.dataset.sign;
    const order = line.closest('.order, .info');
    const ability = order.classList.contains('info'); // an ability card: the same pen, and signing unlocks it
    const path = line.querySelector('path');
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
      path.style.strokeDashoffset = 100 * (1 - p);
      const at = path.getPointAtLength(len * p);
      pen.style.transform = `translate(${(at.x / 220) * line.clientWidth}px, ${(at.y / 50) * line.clientHeight - 22}px) rotate(${held ? -8 + 16 * Math.sin(p * 40) : 0}deg)`;
      order.style.setProperty('--sp', p.toFixed(3));
      order.classList.toggle('signing', p > 0);
      return at;
    };
    const commit = () => {
      busy = true; held = false;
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
        const r = answer(g, opt);
        g = r.state;
        shipped = r.events.some((e) => e.shipped);
        rivaled = r.events.some((e) => e.type === 'rival');
        if (r.events.some((e) => e.type === 'accident')) { flash = 'accident'; sound.sfx.alarm(); } // the year's incident comes after its scenario
        if (tut === 4) { tut = 5; g.doom = 0; } // the shipped model causes an incident every year: the first game is lost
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
      order.setPointerCapture?.(e.pointerId);
      held = true; heldFor = 0;
      order.classList.add('holding');
      sound.sfx.penDown();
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
    (ability ? line : order).addEventListener('pointerdown', press);
    order.addEventListener('pointerup', release);
    order.addEventListener('pointercancel', release);
    order.addEventListener('lostpointercapture', release);
    // Keys 1 and 2 hold the pen until the signature is done.
    const auto = () => { if (busy) return; held = true; heldFor = 0; order.classList.add('holding'); sound.sfx.penDown(); last = performance.now(); raf = requestAnimationFrame(frame); };
    if (ability) signAbility = auto; else (signOrder ??= {})[opt] = auto;
    draw(0);
  });
  bindRuns(app);
  document.getElementById('again')?.addEventListener('click', () => { sound.stopVoice(); sound.sfx.click(); sound.setTension(0); g = null; sel = null; screen = 'intro'; render(); });
  document.getElementById('more')?.addEventListener('click', () => { sound.sfx.click(); g = keepGoing(g); sound.playAmbient(); render(); });
  document.getElementById('help').addEventListener('click', () => { tut = 0; tutHelp = true; render(); });
  document.getElementById('pause').addEventListener('click', () => { sound.sfx.click(); paused = true; render(); });
  document.getElementById('resume')?.addEventListener('click', () => { sound.sfx.click(); paused = false; render(); });
  document.getElementById('restart')?.addEventListener('click', () => { sound.stopVoice(); sound.sfx.click(); tut = null; tutHelp = false; newRun(); render(); });
  document.getElementById('snd').addEventListener('click', () => { sound.unlock(); sound.setOn(!sound.isOn()); if (sound.isOn()) sound.playAmbient(); render(); });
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
    setTimeout(() => { if (g?.phase === 'over') sound.say(`ending-${end.ending}`, `${e.head}. ${e.body}`); }, 2200);
    if (end.ending !== 'aligned' && g.doom == null && trail.length) findLesson();
    best = Math.max(best, totalOf(g));
    if (savedRun !== g) {
      savedRun = g;
      const picks = [];
      for (const l of g.log) {
        if (l.k !== 'buy' && l.k !== 'order') continue;
        let p = picks.find((x) => x.t === l.t);
        if (!p) picks.push(p = { t: l.t, y: 2026 + l.t, buys: [], order: null });
        if (l.k === 'buy') p.buys.push(l.id); else p.order = [l.id, l.opt];
      }
      runs = saveRun({ score: totalOf(g), ending: g.ending, grade: g.ending === 'aligned' ? worldOf(g).grade : null, year: yearOf(g), blown: g.blown ?? null, lv: { ...Object.fromEntries(METERS.map((m) => [m, level(g, m)])), income: bankLevel(g) }, picks: picks.map(({ t, ...p }) => p) });
    }
    try { localStorage.setItem('best', best); } catch { /* storage is optional */ }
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
  if (tut === 5) tut = null;
  if (tut != null && tut < 4) tut = g.phase === 'dilemma' ? 4 : null;
  drained = r.events.find((e) => e.type === 'drain')?.amount ?? 0;
  shipped = r.events.some((e) => e.shipped);
  rivaled = r.events.some((e) => e.type === 'rival');
  if (r.events.some((e) => e.type === 'accident')) { flash = 'accident'; sound.sfx.alarm(); }
  else if (drained) { flash = 'drain'; sound.sfx.alarm(); }
  else if (g.phase === 'dilemma') sound.sfx.whoosh();
  if (g.phase === 'dilemma') {
    const id = g.dilemma;
    const film = W.stories?.[id] && STORY_TIMES[id];
    if (film && !seenStories.has(id)) playStory(id); // the narrated backstory, first time only, before the scenario card is shown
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
  if (storyEl && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); endStory(true); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || screen !== 'play') return;
  if (paused) { if (e.key === 'Escape') { paused = false; render(); } return; }
  if (e.key === 'Escape' && g?.phase !== 'over') { paused = true; render(); return; }
  if (tut != null && (tut <= 1 || tut === 5 || tutHelp)) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); document.getElementById('tutnext')?.click(); } return; }
  if ((g.phase === 'dilemma' || g.phase === 'crisis') && (e.key === '1' || e.key === '2')) signOrder?.[e.key === '1' ? 'a' : 'b']?.();
  else if (g.phase === 'build' && e.key === ' ') { e.preventDefault(); turn(); }
});

// For testing only: open the page with ?debug to change the game state from the console.
if (location.search.includes('debug')) window.debugGame = { patch: (o) => { Object.assign(g, o); render(); }, get: () => g };

render();
