import { TECHS, DILEMMAS, CRISES, GOAL, newGame, buy, endTurn, answer, resolveCrisis, keepGoing, statusOf, costOf, unmet, after, score, yearOf, incoming, crisisPassed, METERS, DRAIN, SAFE_LEVEL, levelOf, level, drainOf, rivalSpeed } from './game.js';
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

const ANGLE = { cap: -90, safety: 165, people: 15, geo: 90 };
const ENDING_ART = { loss: 'loss', revolt: 'engineer', war: 'overtaken', overtaken: 'overtaken', aligned: 'held' };
const ENDING_SFX = { loss: 'loss', revolt: 'loss', war: 'loss', overtaken: 'overtaken', aligned: 'held' };
const BAD_WHEN_UP = new Set(['rival', 'rivalStep', ...METERS]);
const MONEY = new Set(['compute', 'income']);
const HEX = Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${(Math.cos(a) * 29).toFixed(1)},${(Math.sin(a) * 29).toFixed(1)}`; }).join(' ');

let screen = 'intro'; // intro | play
let seenIntro = false;
let g = null;
let sel = null; // selected ability
let flash = null; // 'accident' | 'blocked' | 'evolve' | 'drain'
let drained = 0; // AI XP lost to high risk levels on the last turn
let just = null; // ability unlocked a moment ago
let prev = null; // stats at the last draw, for the floating changes
let arriving = false; // true for the first draw after the title sequence
let tut = null; // tutorial step, or null when it is closed
let tutSeen = false;
// The tutorial makes the player do the three steps once: unlock two abilities, end the turn, answer a scenario.
const TUT_TARGETS = ['.boardwrap', '#end', '.modal', '.side.left'];
const TUT_LAST = 3;
let best = 0;
try { best = Number(localStorage.getItem('best')) || 0; } catch { /* storage is optional */ }

// ---------- small pieces ----------
const amount = (k, v) => (MONEY.has(k) ? `${v > 0 ? '+' : '-'}$${Math.abs(v)}B` : `${v > 0 ? '+' : ''}${v}`);

// Five segments, one per level. A change shows as a moving stripe: red when the risk grows, green when it falls.
function segs(before, to = before) {
  const lo = Math.min(before, to);
  const hi = Math.max(before, to);
  let out = '';
  for (let i = 0; i < 5; i++) {
    const a = i < lo ? 100 : 0;
    const b = i < hi ? 100 : 0;
    out += `<i class="seg l${i + 1}"><u style="width:${a}%"></u>${b > a ? `<s class="${to > before ? 'up' : 'down'}" style="left:${a}%;width:${b - a}%"></s>` : ''}</i>`;
  }
  return `<span class="segs">${out}</span>`;
}

// What a move does, drawn as bars. With no state it lists plain numbers.
function effects(fx, state) {
  const out = [];
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'theft' || !v) continue;
    const good = BAD_WHEN_UP.has(k) ? v < 0 : v > 0;
    const per = k === 'income' || k === 'growth' || k === 'rivalStep' ? '<small>/turn</small>' : '';
    let bar = k === 'theftProof' ? '' : `<b>${amount(k, v)}${per}</b>`;
    if (state && METERS.includes(k)) {
      const to = after(state, { [k]: v })[k];
      const la = levelOf(state[k]);
      const lb = levelOf(to);
      bar = `${segs(state[k], to)}<b>${la === lb ? esc(W.noChange) : `${esc(W.lv)} ${la}→${lb}`}</b>`;
    } else if (state && k === 'cap') {
      const lo = Math.min(state.cap, state.cap + v);
      bar = `<span class="xpbar"><u style="width:${Math.min(100, lo)}%"></u><s class="${v > 0 ? 'gain' : 'down'}" style="left:${Math.min(100, lo)}%;width:${Math.min(100 - Math.min(100, lo), Math.abs(v))}%"></s></span><b>${amount(k, v)}</b>`;
    }
    out.push(`<span class="fxrow ${good ? 'good' : 'bad'}">${icon(k, 15)}<em>${esc(W.stats[k])}</em>${bar}</span>`);
  }
  return out.join('');
}

const snap = (s = g) => ({ compute: s.compute, cap: Math.round(s.cap), rival: Math.round(s.rival), risk: s.risk, unrest: s.unrest, tension: s.tension });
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
        <span class="who riv">${esc(W.rival)} <small>+${rivalSpeed(g)}</small></span><div class="lane"><i class="fill riv" style="width:${riv}%"></i></div><b class="num riv">${Math.round(g.rival)}${delta('rival')}</b>
      </div>
    </div>
    <button class="iconbtn" id="help" aria-label="${esc(W.help)}" title="${esc(W.help)}">?</button>
    <button class="iconbtn" id="snd" aria-label="${esc(sound.isOn() ? W.soundOn : W.soundOff)}">${icon(sound.isOn() ? 'sound' : 'mute', 20)}</button>
  </header>`;
}

// One risk: five segments, the level, and what that level costs.
function meter(m, pv) {
  const lv = level(g, m);
  const to = pv ? pv[m] : g[m];
  const moved = to !== g[m];
  const note = lv >= 5 ? W.lastTurn : lv >= 4 ? W.drainNote(DRAIN[lv]) : '';
  return `<div class="meter lv${lv} ${moved && to > g[m] ? 'hit' : ''}"><div class="grow"><span>${icon(m, 16)} ${esc(W.stats[m])}</span><b>${esc(W.lv)} ${lv}${moved && levelOf(to) !== lv ? `<span class="to ${to < g[m] ? 'good' : 'bad'}">→${levelOf(to)}</span>` : ''}</b></div>
    ${segs(g[m], to)}${note ? `<small>${esc(note)}</small>` : ''}</div>`;
}

function needText(n) {
  return n.tech ? W.techs[n.tech] : `${W.stats[n.stat]} ${W.levelMax(n.max)}`;
}

function leftPanel() {
  const pv = preview();
  const drain = drainOf(g);
  const inc = incoming(g);
  const ok = crisisPassed(g, inc.crisis);
  return `<aside class="side left">
    <h3>${esc(W.yourLab)}</h3>
    <div class="wallet"><span>${icon('money', 24)}</span><b>$${g.compute}B${delta('compute')}</b><small>${esc(W.stats.compute)}<br>+$${g.income}B ${esc(W.perTurn)}</small></div>
    <h4>${esc(W.risks)}</h4>
    ${METERS.map((m) => meter(m, pv)).join('')}
    <p class="drainline ${drain ? 'bad' : ''}">${esc(drain ? W.drainNote(drain) : W.riskRule)}</p>
    <h4>${esc(W.incoming)} · ${esc(W.inTurns(inc.turns))}</h4>
    ${inc.known ? `<div class="incoming ${ok ? 'good' : 'bad'}"><small>${inc.crisis.year}</small><b>${esc(W.crises[inc.crisis.id])}</b>
      <span>${esc(W.needs)}: ${esc(needText(inc.crisis.needs))}</span><em>${icon(ok ? 'check' : 'accident', 13)} ${esc(ok ? W.ready : W.notReady)}</em></div>`
    : `<div class="incoming"><b>${esc(W.unknown)}</b></div>`}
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
  const inc = incoming(g);
  const want = inc.known ? inc.crisis.needs.tech : null;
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
  const OFF = { cap: [-84, 5], safety: [-8, -42], people: [8, -42], geo: [-72, 6] };
  const labels = Object.entries(OFF).map(([b, [dx, dy]]) => {
    const [x, y] = xy({ cap: 'c1', safety: 's1', people: 'p1', geo: 'g1' }[b]);
    return `<text class="blabel ${b}" x="${(x + dx).toFixed(0)}" y="${(y + dy).toFixed(0)}">${esc(W.branches[b])}</text>`;
  }).join('');
  return `<svg class="board" viewBox="-400 -418 800 772" role="group" aria-label="${esc(W.title)}">
    <circle class="halo" r="58"/>
    ${links.join('')}${labels}
    <g class="core tint ${flash === 'evolve' ? 'evolved' : ''}" style="${tintOf(g.cap)}"><g class="pop"><g transform="translate(-70 -70)">${aiAvatar(g.cap, (5 - g.risk) * 25, 140)}</g></g></g>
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
    : st === 'gated' ? `<span class="cant gatedmsg">${icon('lock', 14)} ${esc(W.gated)}. ${unmet(g, sel).map((u) => `${esc(W.needs)} ${esc(W.stats[u.stat])} ${esc(W.levelMax(u.max))}`).join('. ')}</span>`
    : `<span class="cant">${esc(st === 'owned' ? W.legend.owned : W.locked)}</span>`;
  return `<div class="info ${t.branch}">
    <div class="ihead"><span class="ibadge">${icon(t.icon, 22)}</span><div><b>${esc(W.techs[sel])}</b><small>${esc(W.branches[t.branch])}</small></div></div>
    <div class="ibody"><span class="fx">${effects(t.fx, st === 'owned' ? null : g)}</span>
      <small class="next">${kids.length ? `${esc(W.unlocks)}: ${esc(kids.join(', '))}` : esc(W.lastOne)}</small></div>
    ${action}
  </div>`;
}

// The scene art was drawn for a lab with safety and happiness scores.
const sceneState = () => ({ ...g, safety: (5 - g.risk) * 25, happy: (5 - g.unrest) * 25 });

function dilemma() {
  const d = DILEMMAS[g.dilemma];
  const w = W.dilemmas[g.dilemma];
  const card = (o, n) => `<button class="choice opt-${o}" data-opt="${o}"><kbd>${n}</kbd><b>${esc(w[o])}</b><span class="fx">${effects(d[o], g)}</span></button>`;
  return `<div class="veil"><div class="modal enter">
    <div class="stage">${drawScene(d.art, sceneState())}<div class="caption"><small class="kicker">${esc(W.dilemmaKicker)} · ${yearOf(g)}</small><h2>${esc(w.title)}</h2></div></div>
    <div class="choices">${card('a', 1)}${card('b', 2)}</div>
  </div></div>`;
}

// A crisis spells out the chain: what was tested, what the player did about it, and what that earned or cost.
function crisis() {
  const c = CRISES.find((x) => x.id === g.crisis);
  const ok = crisisPassed(g, c);
  const t = c.needs.tech ? TECHS[c.needs.tech] : null;
  const name = t ? W.techs[c.needs.tech] : W.stats[c.needs.stat];
  const did = t ? (ok ? W.crisisHad(name, g.when[c.needs.tech]) : W.crisisMissing(name))
    : W.crisisLevel(name, level(g, c.needs.stat), c.needs.max);
  return `<div class="veil"><div class="modal crisis ${ok ? 'won' : ''} enter">
    <div class="stage">${drawScene(c.art, sceneState())}<div class="caption"><small class="kicker">${esc(W.crisisKicker)} · ${c.year}</small><h2>${esc(W.crises[c.id])}</h2></div></div>
    <div class="chain ${ok ? 'good' : 'bad'}">
      <div class="link1 ${t ? t.branch : ''}"><small>${esc(W.tested)}</small><span class="ibadge">${icon(t ? t.icon : c.needs.stat, 26)}</span><b>${esc(t ? name : `${name} ${W.levelMax(c.needs.max)}`)}</b></div>
      <div class="link2"><small>${esc(W.youDid)}</small><span class="stamp">${icon(ok ? 'check' : 'accident', 30)}</span><b>${esc(did)}</b></div>
      <div class="link3"><small>${esc(ok ? W.soGain : W.soLose)}</small><span class="fx">${effects(ok ? c.pass : c.fail, g)}</span></div>
    </div>
    <div class="inline center"><button class="btn big" id="resolve">${esc(W.continue)}</button></div>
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

function worldEnding() {
  const w = worldOf(g);
  const tone = w.grade === 'utopia' ? 'good' : w.grade === 'fragile' ? 'warn' : 'bad';
  return `<div class="veil final"><div class="modal enter">
    <div class="stage">${drawWorld({ ...w.t, clean: true, cap: g.cap, safety: (5 - g.risk) * 25 })}<div class="caption"><small class="kicker">${esc(W.world.heading)} · ${yearOf(g)}</small><h2 class="outcome ${tone}">${esc(W.world.grades[w.grade])}</h2></div></div>
    <ul class="traits">${Object.entries(w.t).map(([k, ok]) => `<li class="${ok ? 'good' : 'bad'}">${icon(ok ? 'check' : 'accident', 15)} ${esc(W.world.traits[k][ok ? 0 : 1])}</li>`).join('')}</ul>
    <div class="endrow"><span class="big">${esc(W.score)} ${score(g) + w.good * 20}</span><span class="tag">${esc(W.best)} ${best}</span></div>
    <p class="lead">${text(W.endings.aligned.body)}</p>
    <section class="panel"><h2>${esc(W.verdictHeading)}</h2><p>${text(W.verdict)}</p></section>
    <div class="inline center"><button class="btn big" id="more">${esc(W.keepGoing)}</button><button class="btn big" id="again">${esc(W.again)}</button></div>
  </div></div>`;
}

function tutorial() {
  if (tut == null) return '';
  const done = Object.keys(g.owned).length - 1;
  return `<div class="tut s${tut}"><div class="spot"></div><div class="tipcard at${tut}"><small>${esc(tut < TUT_LAST ? W.step(tut + 1) : W.help)}</small><p>${esc(W.tutorial[tut])}</p>
    ${tut === 0 ? `<div class="pips"><i class="${done >= 1 ? 'on' : ''}"></i><i class="${done >= 2 ? 'on' : ''}"></i></div>` : ''}
    ${tut === TUT_LAST ? `<div class="inline"><button class="btn" id="tutnext">${esc(W.start)}</button></div>` : ''}</div></div>`;
}

function ending() {
  if (g.ending === 'aligned') return worldEnding();
  const e = W.endings[g.ending];
  return `<div class="veil final"><div class="modal enter">
    <div class="stage">${drawScene(ENDING_ART[g.ending], sceneState())}<div class="caption"><h2 class="outcome ${e.tone}">${esc(e.head)}</h2></div></div>
    <div class="endrow"><span class="big">${esc(W.score)} ${score(g)}</span><span class="tag">${esc(W.best)} ${best}</span><span class="tag">${esc(W.year)} ${yearOf(g)}</span>
      <span class="fx"><span class="chip">${icon('cap', 14)} ${Math.round(g.cap)}</span>${METERS.map((m) => `<span class="chip lv${level(g, m)}">${icon(m, 14)} ${esc(W.stats[m])} ${esc(W.lv)} ${level(g, m)}</span>`).join('')}</span></div>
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
      tut = tutSeen ? null : 0; tutSeen = true; drained = 0;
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
  if (tut === 0 && Object.keys(g.owned).length - 1 >= 2) tut = 1;
  render();
}

function renderPlay() {
  const ready = Object.keys(TECHS).some((id) => statusOf(g, id) === 'ready');
  const funded = g.news.find((n) => n.type === 'funding');
  const pressed = g.news.find((n) => n.type === 'pressure');
  g.news = [];
  if (funded) sound.sfx.evolve();
  app.innerHTML = `<div class="game ${flash === 'accident' ? 'shake' : ''} ${arriving ? 'arrive' : ''}">
    ${topbar()}
    <div class="mid">
      ${leftPanel()}
      <div class="boardwrap">${board()}${flash === 'accident' ? `<div class="toast bad">${icon('accident', 20)} ${esc(W.accident)}</div>` : ''}${flash === 'blocked' ? `<div class="toast good">${icon('lock', 20)} ${esc(W.blocked)}</div>` : ''}${flash === 'drain' ? `<div class="toast bad">${icon('accident', 20)} ${esc(W.drained(drained))}</div>` : ''}${pressed ? `<div class="toast bad low">${icon('accident', 20)} ${esc(W.pressure)} <span class="fx">${effects(pressed.fx, null)}</span></div>` : ''}${funded && flash !== 'accident' && flash !== 'drain' ? `<div class="toast gold">${icon('money', 20)} ${esc(W.milestone(funded.amount))}</div>` : ''}</div>
    </div>
    <footer class="dock">${info()}<button class="endbtn ${ready ? '' : 'urge'}" id="end">${esc(W.endTurn)}<kbd>Space</kbd></button></footer>
    ${g.phase === 'dilemma' ? dilemma() : ''}${g.phase === 'crisis' ? crisis() : ''}${g.phase === 'over' ? ending() : ''}${tutorial()}
  </div>`;
  if (tut != null) {
    // in step 1 the light follows the player: the board first, then the Unlock button
    const target = (tut === 0 && document.getElementById('unlock')) || app.querySelector(TUT_TARGETS[tut]) || app.querySelector('.boardwrap');
    const r = target.getBoundingClientRect();
    app.querySelector('.spot').style.cssText = `left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px`;
    document.getElementById('tutnext')?.addEventListener('click', () => { sound.sfx.click(); tut = null; render(); });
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
    if (tut === 2) tut = TUT_LAST;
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
  document.getElementById('help').addEventListener('click', () => { tut = TUT_LAST; render(); });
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
  if (tut != null && tut < 2) tut = g.phase === 'dilemma' ? 2 : null;
  drained = r.events.find((e) => e.type === 'drain')?.amount ?? 0;
  if (r.events.some((e) => e.type === 'accident')) { flash = 'accident'; sound.sfx.alarm(); }
  else if (drained) { flash = 'drain'; sound.sfx.alarm(); }
  else if (g.phase === 'dilemma') sound.sfx.whoosh();
  if (g.phase === 'dilemma') { const id = g.dilemma; setTimeout(() => { if (g?.dilemma === id) sound.say(`dilemma-${id}`, W.dilemmas[id].title); }, 450); }
  if (g.phase === 'crisis') {
    const c = CRISES.find((x) => x.id === g.crisis);
    const ok = crisisPassed(g, c);
    sound.sfx.hit();
    if (!ok) sound.sfx.alarm();
    setTimeout(() => { if (g?.crisis === c.id) sound.say(`event-${c.id}`, W.crises[c.id]); }, 500);
  }
  if (stageOf(g.cap) > before && !flash) flash = 'evolve';
  settle(r.events);
}

function render() {
  (screen === 'intro' ? renderIntro : renderPlay)();
}

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || screen !== 'play') return;
  if (tut === TUT_LAST) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); document.getElementById('tutnext')?.click(); } return; }
  if (g.phase === 'dilemma' && (e.key === '1' || e.key === '2')) app.querySelector(`[data-opt="${e.key === '1' ? 'a' : 'b'}"]`)?.click();
  else if (g.phase === 'crisis' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); document.getElementById('resolve')?.click(); }
  else if (g.phase === 'build' && e.key === ' ') { e.preventDefault(); turn(); }
});

// For testing only: open the page with ?debug to change the game state from the console.
if (location.search.includes('debug')) window.debugGame = { patch: (o) => { Object.assign(g, o); render(); }, get: () => g };

render();
