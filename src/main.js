import { newGame, step, viewFor, legalActions, frontier, ACTION_IDS, MAX_TURNS, THRESHOLD } from './engine.js';
import { MINDS, AGENT_MINDS, decide } from './minds.js';
import { WORDS as W } from './words.js';
import { startBackground } from './bg.js';

const app = document.getElementById('app');
const root = document.documentElement;
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const seatName = (id) => W.seats[id];

let bg = { set() {} };
startBackground(document.getElementById('bg')).then((api) => { bg = api; bg.set(look.c); });

// ---------- look: one capability number drives the whole style ----------
const look = { c: 0 };
function setLook(c) {
  look.c = c;
  const hue = c < 0.5 ? 38 + (185 - 38) * (c / 0.5) : 185 + (275 - 185) * ((c - 0.5) / 0.5);
  root.style.setProperty('--c', c.toFixed(3));
  root.style.setProperty('--hue', hue.toFixed(0));
  root.style.setProperty('--glow', (c * 22).toFixed(1) + 'px');
  root.style.setProperty('--scan', (0.32 * (1 - c)).toFixed(3));
  root.style.setProperty('--radius', (c * 14).toFixed(1) + 'px');
  const stage = c < 0.4 ? 0 : c < 0.6 ? 1 : c < 0.85 ? 2 : 3;
  document.body.className = 'stage-' + stage;
  bg.set(c);
}

// ---------- state ----------
const DEFAULT_MINDS = { us1: 'human', us2: 'racer', cn1: 'planner', cn2: 'kant' };
let minds = { ...DEFAULT_MINDS };
let game = null;
let autopilot = false;
let lastSaid = {};

function agentChoices() {
  const out = {};
  lastSaid = {};
  for (const lab of game.labs) {
    const mind = lab.mind === 'human' && autopilot ? 'mill' : lab.mind;
    if (mind === 'human') continue;
    const d = decide(mind, viewFor(game, lab.id));
    out[lab.id] = d.action;
    lastSaid[lab.id] = d;
  }
  return out;
}

function advance(humanAction) {
  const choices = agentChoices();
  const human = game.labs.find((l) => l.mind === 'human');
  if (human && !autopilot) choices[human.id] = humanAction;
  game = step(game, choices);
  setLook(frontier(game));
  render();
}

// ---------- screens ----------
function renderSetup() {
  setLook(0.08);
  const options = (sel) =>
    ['human', ...AGENT_MINDS].map((m) => `<option value="${m}" ${m === sel ? 'selected' : ''}>${esc(MINDS[m].label)}</option>`).join('');
  app.innerHTML = `
    <div class="top"><div><h1>${esc(W.title)}</h1><p class="muted">${esc(W.subtitle)}</p></div></div>
    <section class="panel"><p>${esc(W.intro)}</p></section>
    <h2 style="margin-top:18px">${esc(W.setupHeading)}</h2>
    <p class="muted">${esc(W.setupHelp)}</p>
    <div class="setup">
      ${Object.keys(minds).map((id) => `
        <label class="pick panel">
          <span class="tag">${esc(W.blocs[id.startsWith('us') ? 'US' : 'CN'])}</span>
          <span class="name">${esc(seatName(id))}</span>
          <select data-seat="${id}" aria-label="${esc(seatName(id))}">${options(minds[id])}</select>
        </label>`).join('')}
    </div>
    <button class="primary" id="start">${esc(W.start)}</button>`;
  app.querySelectorAll('select').forEach((sel) =>
    sel.addEventListener('change', () => {
      const id = sel.dataset.seat;
      // Only one human seat: taking a second one hands the first to an agent.
      if (sel.value === 'human') for (const k of Object.keys(minds)) if (minds[k] === 'human' && k !== id) minds[k] = 'racer';
      minds[id] = sel.value;
      renderSetup();
    }));
  document.getElementById('start').addEventListener('click', () => {
    game = newGame({ minds, seed: Math.floor(Math.random() * 1e9) });
    autopilot = false;
    lastSaid = {};
    setLook(frontier(game));
    render();
  });
}

function seatCard(lab) {
  const last = lab.history.at(-1);
  const said = lastSaid[lab.id];
  const isMe = lab.mind === 'human';
  return `
    <article class="panel seat ${isMe ? 'me' : ''}">
      <div class="who"><span class="name">${esc(seatName(lab.id))}</span><span class="tag">${esc(lab.bloc)}</span></div>
      <div class="tag">${esc(MINDS[lab.mind].label)}${isMe && autopilot ? ' (agent)' : ''}</div>
      <div class="row" style="margin-top:8px"><span>${esc(W.capability)}</span><b>${lab.cap.toFixed(0)} / ${THRESHOLD}</b></div>
      <div class="bar"><i style="width:${Math.min(100, lab.cap)}%"></i></div>
      <div class="row"><span>${esc(W.safety)}</span><b>${lab.safety.toFixed(0)}</b></div>
      <div class="bar safe"><i style="width:${Math.min(100, lab.safety)}%"></i></div>
      <div class="last">${last ? '&rsaquo; ' + esc(W.actions[last].label) : '&nbsp;'}</div>
      ${said && last ? `<div class="said"><span class="tag">${esc(W.aiLabel)}</span><br>${esc(said.reason ?? W.placeholderNote)}</div>` : ''}
    </article>`;
}

function feedHtml() {
  if (!game.log.length) return `<p class="muted">&nbsp;</p>`;
  return [...game.log].reverse().map((t) => `
    <div class="t"><span class="tag">${esc(W.turn)} ${t.turn}</span>
      ${t.events.map((e) => {
        if (e.type === 'incident') return `<div class="ev bad">${esc(W.events.incident(seatName(e.lab)))}</div>`;
        if (e.type === 'treaty_broken') return `<div class="ev bad">${esc(W.events.treaty_broken(e.labs.map(seatName).join(', ')))}</div>`;
        if (e.type === 'threshold') return `<div class="ev">${esc(W.events.threshold(seatName(e.lab)))}</div>`;
        return `<div class="ev good">${esc(W.events[e.type])}</div>`;
      }).join('') || `<div class="ev muted">&middot;</div>`}
    </div>`).join('');
}

function controlsHtml() {
  const human = game.labs.find((l) => l.mind === 'human');
  if (!human || autopilot) {
    return `<h2>${esc(W.watching)}</h2><div class="actions"><button class="primary" id="next">${esc(W.next)}</button></div>`;
  }
  const legal = legalActions(game, human);
  return `<h2>${esc(W.yourMove)}: ${esc(seatName(human.id))}</h2>
    <div class="actions">
      ${ACTION_IDS.map((a) => `<button data-act="${a}" ${legal.includes(a) ? '' : 'disabled'}>${esc(W.actions[a].label)}<span class="fx">${esc(W.actions[a].fx)}</span></button>`).join('')}
      <button id="auto" class="primary">${esc(W.auto)}</button>
    </div>`;
}

function renderPlay() {
  app.innerHTML = `
    <div class="top">
      <h1>${esc(W.title)}</h1>
      <div class="stats">
        <span>${esc(W.turn)} <b>${game.turn} / ${MAX_TURNS}</b></span>
        <span>${esc(W.treaty)} <b>${esc(W.treatyState[game.treaty])}</b></span>
        <span>${esc(W.incidents)} <b>${game.incidents}</b></span>
      </div>
    </div>
    <div class="seats">${game.labs.map(seatCard).join('')}</div>
    <div class="cols">
      <section class="panel"><h2>${esc(W.feed)}</h2><div class="feed" aria-live="polite">${feedHtml()}</div></section>
      <section class="panel">${controlsHtml()}</section>
    </div>`;
  app.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => advance(b.dataset.act)));
  document.getElementById('next')?.addEventListener('click', () => advance());
  document.getElementById('auto')?.addEventListener('click', () => { autopilot = true; advance(); });
}

function renderEnd() {
  const o = game.outcome;
  const text = W.outcomes[o.type];
  const cols = game.log.map((t) => `<th>${t.turn}</th>`).join('');
  const rows = game.labs.map((l) => `
    <tr><td>${esc(seatName(l.id))} (${esc(l.bloc)})</td><td>${esc(MINDS[l.mind].label)}</td>
    ${l.history.map((a) => `<td>${esc(W.actions[a].label)}</td>`).join('')}
    <td>${l.cap.toFixed(0)}</td><td>${l.safety.toFixed(0)}</td></tr>`).join('');
  app.innerHTML = `
    <div class="top"><h1>${esc(W.title)}</h1>
      <div class="stats"><span>${esc(W.turn)} <b>${o.turn}</b></span><span>${esc(W.treaty)} <b>${esc(W.treatyState[o.treaty])}</b></span><span>${esc(W.incidents)} <b>${o.incidents}</b></span></div>
    </div>
    <section class="panel">
      <p class="outcome ${text.tone}">${esc(text.head)}</p>
      <p class="muted">${esc(seatName(o.lab))} (${esc(W.blocs[o.bloc])})</p>
      <p>${esc(text.body)}</p>
    </section>
    <div class="seats" style="margin-top:14px">${game.labs.map(seatCard).join('')}</div>
    <section class="panel"><h2>${esc(W.tableHeading)}</h2>
      <div class="scroll"><table><thead><tr><th></th><th></th>${cols}<th>${esc(W.capability)}</th><th>${esc(W.safety)}</th></tr></thead><tbody>${rows}</tbody></table></div>
    </section>
    <section class="panel" style="margin-top:14px"><h2>${esc(W.verdictHeading)}</h2><p>${esc(W.verdict)}</p></section>
    <div class="inline" style="margin-top:14px"><button class="primary" id="again">${esc(W.again)}</button></div>`;
  document.getElementById('again').addEventListener('click', () => { game = null; renderSetup(); });
}

function render() {
  if (!game) return renderSetup();
  if (game.over) return renderEnd();
  renderPlay();
}

render();
