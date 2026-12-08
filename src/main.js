import { TECHS, DILEMMAS, CRISES, GOAL, newGame, buy, endTurn, answer, resolveCrisis, keepGoing, statusOf, costOf, unmet, accidentRate, after, score, yearOf, incoming, crisisPassed, envDrag } from './game.js';
import { WORDS as W } from './words.js';
import { aiAvatar, stageOf } from './avatar.js';
import { drawScene, drawWorld } from './scenes.js';
import { icon, iconG } from './icons.js';
import { runIntro } from './intro.js';
import * as sound from './sound.js';

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const isBlank = (t) => /^\s*\[.*\]\s*$/.test(t);
const text = (t) => `<span class="${isBlank(t) ? 'blank' : ''}">${esc(t)}</span>`;
const hueOf = (c) => (c < 0.5 ? 38 + (185 - 38) * (c / 0.5) : 185 + (275 - 185) * ((c - 0.5) / 0.5));
const tintOf = (cap) => { const c = Math.max(0, Math.min(1, cap / 100)); return `--c:${c.toFixed(3)};--hue:${hueOf(c).toFixed(0)}`; };

const ANGLE = { cap: -90, safety: 152, people: 28 };
const ENDING_ART = { loss: 'loss', revolt: 'engineer', overtaken: 'overtaken', aligned: 'held' };
const ENDING_SFX = { loss: 'loss', revolt: 'loss', overtaken: 'overtaken', aligned: 'held' };
const BAD_WHEN_UP = new Set(['rival', 'rivalStep', 'acc', 'accident', 'env']);
const MONEY = new Set(['compute', 'income']);
const HEX = Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${(Math.cos(a) * 29).toFixed(1)},${(Math.sin(a) * 29).toFixed(1)}`; }).join(' ');

let screen = 'intro'; // intro | play
let seenIntro = false;
let g = null;
let sel = null; // selected ability
let flash = null; // 'accident' | 'blocked' | 'evolve'
let just = null; // ability unlocked a moment ago
let prev = null; // stats at the last draw, for the floating changes
let arriving = false; // true for the first draw after the title sequence
let tut = null; // tutorial step, or null when it is closed
let tutSeen = false;
const TUT_TARGETS = ['.goalbox', '.boardwrap', '.side.left', '#end'];
let best = 0;
try { best = Number(localStorage.getItem('best')) || 0; } catch { /* storage is optional */ }

// ---------- small pieces ----------
const amount = (k, v) => (MONEY.has(k) ? `${v > 0 ? '+' : '-'}$${Math.abs(v)}B` : `${v > 0 ? '+' : ''}${v}`);

function chips(fx, state) {
  const out = [];
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'theft') continue;
    if (k === 'theftProof') { out.push(`<span class="chip good" title="${esc(W.stats[k])}">${icon(k, 14)}</span>`); continue; }
    const good = BAD_WHEN_UP.has(k) ? v < 0 : v > 0;
    const per = k === 'income' || k === 'growth' || k === 'rivalStep' ? '<small>/t</small>' : '';
    out.push(`<span class="chip ${good ? 'good' : 'bad'}" title="${esc(W.stats[k])}">${icon(k, 14)}<em>${esc(W.stats[k])}</em> ${amount(k, v)}${per}</span>`);
  }
  if (state) {
    const now = accidentRate(state);
    const then = accidentRate(after(state, fx));
    if (then !== now) out.push(`<span class="chip ${then < now ? 'good' : 'bad'}">${icon('accident', 14)}<em>${esc(W.stats.accident)}</em> ${now}%→${then}%</span>`);
  }
  return out.join('');
}

const snap = (s = g) => ({ compute: s.compute, cap: Math.round(s.cap), safety: Math.round(s.safety), accident: accidentRate(s), happy: Math.round(s.happy), env: Math.round(s.env), rival: Math.round(s.rival) });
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

function topbar() {
  const you = Math.min(100, (g.cap / GOAL) * 100);
  const riv = Math.min(100, (g.rival / GOAL) * 100);
  return `<header class="objective">
    <div class="turnbox"><small>${esc(W.year)}</small><b>${yearOf(g)}</b><small>${esc(W.turn)} ${g.turn}${g.endless ? ` · ${esc(W.endless)}` : ''}</small></div>
    <div class="goalbox">
      <div class="goaltext">${icon('star', 15)} ${esc(W.objective)}<span class="goalhint">${esc(W.objectiveHint)}</span></div>
      <div class="duel">
        <span class="who you">${esc(W.you)}</span><div class="lane" data-goal="${esc(W.goalMark)} ${GOAL}"><i class="fill you" style="width:${you}%"></i></div><b class="num you">${Math.round(g.cap)}${delta('cap')}</b>
        <span class="who riv">${esc(W.rival)}</span><div class="lane"><i class="fill riv" style="width:${riv}%"></i></div><b class="num riv">${Math.round(g.rival)}${delta('rival')}</b>
      </div>
    </div>
    <button class="iconbtn" id="help" aria-label="${esc(W.help)}" title="${esc(W.help)}">?</button>
    <button class="iconbtn" id="snd" aria-label="${esc(sound.isOn() ? W.soundOn : W.soundOff)}">${icon(sound.isOn() ? 'sound' : 'mute', 20)}</button>
  </header>`;
}

function gauge(key, value, pct, cls, note, pv, pvPct) {
  const now = snap()[key];
  const moved = pv != null && pv !== now;
  const good = moved && (BAD_WHEN_UP.has(key) ? pv < now : pv > now);
  const unit = key === 'accident' ? '%' : '';
  return `<div class="gauge ${cls} ${moved && !good ? 'hit' : ''}"><div class="grow"><span>${icon(key, 16)} ${esc(W.stats[key])}</span><b>${value}${moved ? `<span class="to ${good ? 'good' : 'bad'}">→${pv}${unit}</span>` : ''}${delta(key)}</b></div>
    <div class="lane"><i class="fill" style="width:${Math.max(2, Math.min(100, pct))}%"></i>${moved ? `<i class="ghostfill" style="width:${Math.max(2, Math.min(100, pvPct))}%"></i>` : ''}</div>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
}

// Where the lab sits between intelligence, safety and society. The dot turns red when it leans too far.
function spot(s) {
  const w = [Math.max(0.02, s.cap / 100), Math.max(0.02, s.safety / 70), Math.max(0.02, (s.happy - 30) / 70)];
  const sum = w[0] + w[1] + w[2];
  const sh = w.map((x) => x / sum);
  const V = [[90, 16], [18, 122], [162, 122]];
  return { x: sh[0] * V[0][0] + sh[1] * V[1][0] + sh[2] * V[2][0], y: sh[0] * V[0][1] + sh[1] * V[1][1] + sh[2] * V[2][1], lean: Math.max(...sh) - Math.min(...sh) };
}
function triangle(pv) {
  const a = spot(g);
  const b = pv ? spot({ cap: pv.cap, safety: pv.safety, happy: pv.happy }) : null;
  const cls = a.lean > 0.55 ? 'bad' : a.lean > 0.38 ? 'warn' : 'ok';
  const moved = b && Math.hypot(b.x - a.x, b.y - a.y) > 2;
  return `<svg class="tri" viewBox="0 0 180 140" role="img" aria-label="${esc(W.balance)}">
    <polygon class="shape" points="90,16 18,122 162,122"/>
    <path class="axis" d="M90 16L90 122M18 122L126 69M162 122L54 69"/>
    <text x="90" y="10" fill="var(--cap)">${esc(W.branches.cap)}</text><text x="30" y="136" fill="var(--safety)">${esc(W.branches.safety)}</text><text x="150" y="136" fill="var(--people)">${esc(W.branches.people)}</text>
    ${moved ? `<line class="pull" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/><circle class="ghost" cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="6"/>` : ''}
    <circle class="dot ${cls}" cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="6.5"/>
  </svg>`;
}

function leftPanel() {
  const rate = accidentRate(g);
  const pv = preview();
  const drag = envDrag(g);
  return `<aside class="side left">
    <h3>${esc(W.yourLab)}</h3>
    <div class="wallet"><span>${icon('money', 24)}</span><b>$${g.compute}B${delta('compute')}</b><small>${esc(W.stats.compute)}<br>+$${g.income}B ${esc(W.perTurn)}</small></div>
    <h4>${esc(W.balance)}</h4>
    ${triangle(pv)}
    ${gauge('safety', Math.round(g.safety), g.safety, 'safe', '', pv?.safety, pv?.safety)}
    <h4>${esc(W.risks)}</h4>
    ${gauge('accident', `${rate}%`, rate * 2, rate > 25 ? 'bad' : rate > 15 ? 'warn' : 'ok', W.riskAccident, pv?.accident, (pv?.accident ?? 0) * 2)}
    ${gauge('happy', Math.round(g.happy), g.happy, g.happy < 25 ? 'bad' : g.happy < 45 ? 'warn' : 'ok', W.riskHappy, pv?.happy, pv?.happy)}
    ${gauge('env', Math.round(g.env), g.env, g.env >= 60 ? 'bad' : g.env >= 30 ? 'warn' : 'ok', drag ? W.envDrag(drag) : W.riskEnv, pv?.env, pv?.env)}
  </aside>`;
}

function needText(n) {
  return n.tech ? W.techs[n.tech] : `${W.stats[n.stat]} ${n.min}`;
}

function rightPanel() {
  const eta = Math.max(1, Math.ceil((GOAL - g.rival) / g.rivalStep));
  const lead = Math.round(g.cap - g.rival);
  const inc = incoming(g);
  const ok = crisisPassed(g, inc.crisis);
  return `<aside class="side right">
    <h3>${esc(W.rivalLab)}</h3>
    <div class="portrait rivalface tint" style="${tintOf(g.rival)}">${aiAvatar(g.rival, 5, 78)}</div>
    <div class="wallet riv"><span>${icon('cap', 24)}</span><b>${Math.round(g.rival)}</b><small>${esc(W.stats.cap)}<br>+${g.rivalStep} ${esc(W.perTurn)}</small></div>
    <p class="fact ${lead >= 0 ? 'good' : 'bad'}">${esc(W.lead(lead))}</p>
    ${g.cap < GOAL ? `<p class="fact">${icon('rival', 14)} ${esc(W.rivalEta(eta))}</p>` : ''}
    <h4>${esc(W.incoming)} · ${esc(W.inTurns(inc.turns))}</h4>
    <div class="incoming ${ok ? 'good' : 'bad'}"><small>${inc.crisis.year}</small><b>${esc(W.crises[inc.crisis.id])}</b>
      <span>${esc(W.needs)}: ${esc(needText(inc.crisis.needs))}</span><em>${icon(ok ? 'check' : 'accident', 13)} ${esc(ok ? W.ready : W.notReady)}</em></div>
    <h4>${esc(W.legendHeading)}</h4>
    <ul class="legend">${['ready', 'poor', 'owned', 'locked'].map((k) => `<li><i class="sw ${k}"></i>${esc(W.legend[k])}</li>`).join('')}<li><i class="sw gated"></i>${esc(W.gated)}</li></ul>
  </aside>`;
}

function xy(id) {
  if (id === 'root') return [0, 0];
  const t = TECHS[id];
  const a = ((ANGLE[t.branch] + t.pos[1]) * Math.PI) / 180;
  return [Math.cos(a) * t.pos[0], Math.sin(a) * t.pos[0]];
}

function board() {
  const links = [];
  const nodes = [];
  const want = incoming(g).crisis.needs.tech;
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
    nodes.push(`<g class="node ${t.branch} ${st} ${g.owned[id] ? 'has' : ''} ${sel === id ? 'sel' : ''} ${just === id ? 'just' : ''}" data-tech="${id}" tabindex="0" role="button" aria-label="${esc(W.techs[id])}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
      <polygon class="ring" points="${HEX}"/><polygon class="disc" points="${HEX}"/>
      ${iconG(t.icon, 1.05)}${badge}
      ${t.repeat && n ? `<g class="count" transform="translate(-22 -22)"><circle r="10"/><text y="4">×${n}</text></g>` : ''}
      ${want === id && !g.owned[id] ? `<g class="wanted" transform="translate(0 -40)">${iconG('accident', 0.6)}</g>` : ''}
    </g>`);
  }
  const OFF = { cap: [-84, 5], safety: [-8, -42], people: [8, -42] };
  const labels = Object.entries(OFF).map(([b, [dx, dy]]) => {
    const [x, y] = xy({ cap: 'c1', safety: 's1', people: 'p1' }[b]);
    return `<text class="blabel ${b}" x="${(x + dx).toFixed(0)}" y="${(y + dy).toFixed(0)}">${esc(W.branches[b])}</text>`;
  }).join('');
  return `<svg class="board" viewBox="-400 -418 800 700" role="group" aria-label="${esc(W.title)}">
    <circle class="halo" r="58"/>
    ${links.join('')}${labels}
    <g class="core tint ${flash === 'evolve' ? 'evolved' : ''}" style="${tintOf(g.cap)}"><g class="pop"><g transform="translate(-70 -70)">${aiAvatar(g.cap, g.safety, 140)}</g></g></g>
    ${nodes.join('')}
  </svg>`;
}

function info() {
  const ready = Object.keys(TECHS).filter((id) => statusOf(g, id) === 'ready').length;
  if (!sel) return `<div class="info empty"><b>${esc(W.canBuy(ready))}</b><span class="muted">${esc(W.hint)}</span></div>`;
  const t = TECHS[sel];
  const st = statusOf(g, sel);
  const kids = Object.keys(TECHS).filter((id) => TECHS[id].parent === sel).map((id) => W.techs[id]);
  const cost = costOf(g, sel);
  const action = st === 'ready' ? `<button class="unlock" id="unlock">${esc(W.unlock)} $${cost}B</button>`
    : st === 'poor' ? `<span class="cant">${esc(W.need(cost - g.compute))}</span>`
    : st === 'gated' ? `<span class="cant gatedmsg">${icon('lock', 14)} ${esc(W.gated)}. ${unmet(g, sel).map((u) => `${esc(W.needs)} ${esc(W.stats[u.stat])} ${u.min} (${esc(W.youHave(Math.round(g[u.stat])))})`).join('. ')}</span>`
    : `<span class="cant">${esc(st === 'owned' ? W.legend.owned : W.locked)}</span>`;
  return `<div class="info ${t.branch}">
    <div class="ihead"><span class="ibadge">${icon(t.icon, 22)}</span><div><b>${esc(W.techs[sel])}</b><small>${esc(W.branches[t.branch])}</small></div></div>
    <div class="ibody"><span class="fx">${chips(t.fx, st === 'owned' ? null : g)}</span>
      <small class="next">${kids.length ? `${esc(W.unlocks)}: ${esc(kids.join(', '))}` : esc(W.lastOne)}</small></div>
    ${action}
  </div>`;
}

function dilemma() {
  const d = DILEMMAS[g.dilemma];
  const w = W.dilemmas[g.dilemma];
  const card = (o, n) => `<button class="choice opt-${o}" data-opt="${o}"><kbd>${n}</kbd><b>${esc(w[o])}</b><span class="fx">${chips(d[o], g)}</span></button>`;
  return `<div class="veil"><div class="modal enter">
    <div class="stage">${drawScene(d.art, g)}<div class="caption"><small class="kicker">${esc(W.dilemmaKicker)} · ${yearOf(g)}</small><h2>${esc(w.title)}</h2></div></div>
    <div class="choices">${card('a', 1)}${card('b', 2)}</div>
  </div></div>`;
}

function crisis() {
  const c = CRISES.find((x) => x.id === g.crisis);
  const ok = crisisPassed(g, c);
  return `<div class="veil"><div class="modal crisis enter">
    <div class="stage">${drawScene(c.art, g)}<div class="caption"><small class="kicker">${esc(W.crisisKicker)} · ${c.year}</small><h2>${esc(W.crises[c.id])}</h2></div></div>
    <div class="verdictrow ${ok ? 'good' : 'bad'}"><b>${icon(ok ? 'check' : 'accident', 20)} ${esc(ok ? W.crisisPass : W.crisisFail)}</b>
      <span class="req">${esc(W.needs)}: ${esc(needText(c.needs))}</span><span class="fx">${chips(ok ? c.pass : c.fail, g)}</span></div>
    <div class="inline center"><button class="btn big" id="resolve">${esc(W.continue)}</button></div>
  </div></div>`;
}

// The kind of world the player arrives in, read from how they played.
function worldOf(s) {
  const t = {
    clean: s.env < 30, calm: s.happy >= 55, shared: !!s.owned.p3b,
    safe: accidentRate(s) <= 8, coop: !!s.owned.p4, watched: !!s.owned.p3a,
  };
  const good = Object.values(t).filter(Boolean).length;
  return { t, good, grade: good >= 5 ? 'utopia' : good >= 3 ? 'fragile' : 'cage' };
}

function worldEnding() {
  const w = worldOf(g);
  const tone = w.grade === 'utopia' ? 'good' : w.grade === 'fragile' ? 'warn' : 'bad';
  return `<div class="veil final"><div class="modal enter">
    <div class="stage">${drawWorld({ ...w.t, cap: g.cap, safety: g.safety })}<div class="caption"><small class="kicker">${esc(W.world.heading)} · ${yearOf(g)}</small><h2 class="outcome ${tone}">${esc(W.world.grades[w.grade])}</h2></div></div>
    <ul class="traits">${Object.entries(w.t).map(([k, ok]) => `<li class="${ok ? 'good' : 'bad'}">${icon(ok ? 'check' : 'accident', 15)} ${esc(W.world.traits[k][ok ? 0 : 1])}</li>`).join('')}</ul>
    <div class="endrow"><span class="big">${esc(W.score)} ${score(g) + w.good * 20}</span><span class="tag">${esc(W.best)} ${best}</span></div>
    <p class="lead">${text(W.endings.aligned.body)}</p>
    <section class="panel"><h2>${esc(W.verdictHeading)}</h2><p>${text(W.verdict)}</p></section>
    <div class="inline center"><button class="btn big" id="more">${esc(W.keepGoing)}</button><button class="btn big" id="again">${esc(W.again)}</button></div>
  </div></div>`;
}

function tutorial() {
  if (tut == null) return '';
  const last = tut === W.tutorial.length - 1;
  return `<div class="tut"><div class="spot"></div><div class="tipcard"><small>${tut + 1} / ${W.tutorial.length}</small><p>${esc(W.tutorial[tut])}</p>
    <div class="inline"><button class="btn" id="tutnext">${esc(last ? W.start : W.next)}</button>${last ? '' : `<button class="btn quiet" id="tutskip">${esc(W.skip)}</button>`}</div></div></div>`;
}

function ending() {
  if (g.ending === 'aligned') return worldEnding();
  const e = W.endings[g.ending];
  return `<div class="veil final"><div class="modal enter">
    <div class="stage">${drawScene(ENDING_ART[g.ending], g)}<div class="caption"><h2 class="outcome ${e.tone}">${esc(e.head)}</h2></div></div>
    <div class="endrow"><span class="big">${esc(W.score)} ${score(g)}</span><span class="tag">${esc(W.best)} ${best}</span><span class="tag">${esc(W.year)} ${yearOf(g)}</span>
      <span class="fx"><span class="chip">${icon('cap', 14)} ${Math.round(g.cap)}</span><span class="chip">${icon('safety', 14)} ${Math.round(g.safety)}</span><span class="chip">${icon('accident', 14)} ${accidentRate(g)}%</span><span class="chip">${icon('happy', 14)} ${Math.round(g.happy)}</span><span class="chip">${icon('env', 14)} ${Math.round(g.env)}</span></span></div>
    <p class="lead">${text(e.body)}</p>
    <section class="panel"><h2>${esc(W.verdictHeading)}</h2><p>${text(W.verdict)}</p></section>
    <div class="inline center">${g.ending === 'aligned' ? `<button class="btn big" id="more">${esc(W.keepGoing)}</button>` : ''}<button class="btn big" id="again">${esc(W.again)}</button></div>
  </div></div>`;
}

// ---------- screens ----------
function renderIntro() {
  document.body.style.cssText = '';
  runIntro(app, {
    direct: seenIntro,
    onPlay: () => {
      seenIntro = true;
      g = newGame((Math.random() * 2 ** 31) | 0);
      sel = null; prev = null; arriving = true;
      tut = tutSeen ? null : 0; tutSeen = true;
      sound.setTension(0.2);
      screen = 'play';
      render();
    },
  });
}

function unlockSelected() {
  if (!sel || statusOf(g, sel) !== 'ready') return;
  const before = stageOf(g.cap);
  g = buy(g, sel);
  just = sel;
  sound.sfx.buy();
  if (stageOf(g.cap) > before) { flash = 'evolve'; setTimeout(() => sound.sfx.evolve(), 250); }
  sound.setTension(Math.min(1, g.cap / 100));
  render();
}

function renderPlay() {
  const ready = Object.keys(TECHS).some((id) => statusOf(g, id) === 'ready');
  const funded = g.news.find((n) => n.type === 'funding');
  g.news = [];
  if (funded) sound.sfx.evolve();
  app.innerHTML = `<div class="game ${flash === 'accident' ? 'shake' : ''} ${arriving ? 'arrive' : ''}">
    ${topbar()}
    <div class="mid">
      ${leftPanel()}
      <div class="boardwrap">${board()}${flash === 'accident' ? `<div class="toast bad">${icon('accident', 20)} ${esc(W.accident)}</div>` : ''}${flash === 'blocked' ? `<div class="toast good">${icon('lock', 20)} ${esc(W.blocked)}</div>` : ''}${funded && flash !== 'accident' ? `<div class="toast gold">${icon('money', 20)} ${esc(W.milestone(funded.amount))}</div>` : ''}</div>
      ${rightPanel()}
    </div>
    <footer class="dock">${info()}<button class="endbtn ${ready ? '' : 'urge'}" id="end">${esc(W.endTurn)}<kbd>Space</kbd></button></footer>
    ${g.phase === 'dilemma' ? dilemma() : ''}${g.phase === 'crisis' ? crisis() : ''}${g.phase === 'over' ? ending() : ''}${tutorial()}
  </div>`;
  if (tut != null) {
    const r = app.querySelector(TUT_TARGETS[tut]).getBoundingClientRect();
    app.querySelector('.spot').style.cssText = `left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px`;
    app.querySelector('.tipcard').classList.add(`at${tut}`);
    document.getElementById('tutnext').addEventListener('click', () => { sound.sfx.click(); tut = tut === W.tutorial.length - 1 ? null : tut + 1; render(); });
    document.getElementById('tutskip')?.addEventListener('click', () => { tut = null; render(); });
  }
  flash = null; just = null; arriving = false;
  prev = snap();

  app.querySelectorAll('.node').forEach((n) => {
    const id = n.dataset.tech;
    const pick = () => {
      if (sel === id) { unlockSelected(); return; } // a second click on the same ability unlocks it
      sel = id;
      sound.sfx.hover();
      render();
    };
    n.addEventListener('click', pick);
    n.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.stopPropagation(); pick(); } });
  });
  document.getElementById('unlock')?.addEventListener('click', unlockSelected);
  document.getElementById('end').addEventListener('click', turn);
  app.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => {
    sound.stopVoice();
    const r = answer(g, b.dataset.opt);
    g = r.state;
    sound.sfx[b.dataset.opt === 'a' ? 'fast' : 'careful']();
    settle(r.events);
  }));
  document.getElementById('resolve')?.addEventListener('click', () => {
    sound.stopVoice();
    const r = resolveCrisis(g);
    g = r.state;
    sound.sfx.click();
    settle(r.events);
  });
  document.getElementById('again')?.addEventListener('click', () => { sound.stopVoice(); sound.sfx.click(); sound.setTension(0); g = null; sel = null; screen = 'intro'; render(); });
  document.getElementById('more')?.addEventListener('click', () => { sound.sfx.click(); g = keepGoing(g); sound.playAmbient(); render(); });
  document.getElementById('help').addEventListener('click', () => { tut = 0; render(); });
  document.getElementById('snd').addEventListener('click', () => { sound.unlock(); sound.setOn(!sound.isOn()); if (sound.isOn()) sound.playAmbient(); render(); });
}

function settle(events) {
  const end = events.find((e) => e.type === 'ending');
  if (end) {
    sound.stopMusic(1.2);
    sound.sfx.hit();
    setTimeout(() => sound.sfx[ENDING_SFX[end.ending]](), 300);
    const e = W.endings[end.ending];
    setTimeout(() => { if (g?.phase === 'over') sound.say(`ending-${end.ending}`, `${e.head}. ${e.body}`); }, 2200);
    best = Math.max(best, score(g) + (end.ending === 'aligned' ? worldOf(g).good * 20 : 0));
    try { localStorage.setItem('best', best); } catch { /* storage is optional */ }
  }
  sound.setTension(Math.min(1, g.cap / 100));
  render();
}

function turn() {
  if (!g || g.phase !== 'build') return;
  const before = stageOf(g.cap);
  const r = endTurn(g);
  g = r.state;
  sel = null;
  if (r.events.some((e) => e.type === 'accident')) { flash = 'accident'; sound.sfx.alarm(); }
  else if (g.phase === 'dilemma') sound.sfx.whoosh();
  if (g.phase === 'dilemma') { const id = g.dilemma; setTimeout(() => { if (g?.dilemma === id) sound.say(`dilemma-${id}`, W.dilemmas[id].title); }, 450); }
  if (g.phase === 'crisis') {
    const c = CRISES.find((x) => x.id === g.crisis);
    const ok = crisisPassed(g, c);
    sound.sfx.hit();
    if (!ok) sound.sfx.alarm();
    setTimeout(() => { if (g?.crisis === c.id) sound.say(`event-${c.id}`, W.crises[c.id]); }, 500);
  }
  if (stageOf(g.cap) > before && flash !== 'accident') flash = 'evolve';
  settle(r.events);
}

function render() {
  (screen === 'intro' ? renderIntro : renderPlay)();
}

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || screen !== 'play') return;
  if (tut != null) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); document.getElementById('tutnext')?.click(); } return; }
  if (g.phase === 'dilemma' && (e.key === '1' || e.key === '2')) app.querySelector(`[data-opt="${e.key === '1' ? 'a' : 'b'}"]`)?.click();
  else if (g.phase === 'crisis' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); document.getElementById('resolve')?.click(); }
  else if (g.phase === 'build' && e.key === ' ') { e.preventDefault(); turn(); }
});

// For testing only: open the page with ?debug to change the game state from the console.
if (location.search.includes('debug')) window.debugGame = { patch: (o) => { Object.assign(g, o); render(); }, get: () => g };

render();
