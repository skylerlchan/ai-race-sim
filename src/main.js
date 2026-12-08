import { newGame, step, viewFor, legalActions, ACTION_IDS, MAX_TURNS, THRESHOLD, DEFAULT_SEATS } from './engine.js';
import { MINDS, decide } from './minds.js';
import { WORDS as W } from './words.js';
import { aiAvatar, mindBadge, stageOf } from './avatar.js';

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const seatName = (id) => W.seats[id];
const CHAIRS = ['human', 'kant', 'mill', 'aristotle'];

// Each lab's colour follows its own capability: amber, then cyan, then violet.
const hueOf = (c) => (c < 0.5 ? 38 + (185 - 38) * (c / 0.5) : 185 + (275 - 185) * ((c - 0.5) / 0.5));
const tintOf = (cap) => {
  const c = Math.max(0, Math.min(1, cap / THRESHOLD));
  return `--c:${c.toFixed(3)};--hue:${hueOf(c).toFixed(0)}`;
};

// ---------- state ----------
let screen = 'intro'; // intro | lab | chair | play | end
let mySeat = null;
let game = null;
let autopilot = false;
let said = {};
let notes = {}; // turn -> the player's own written reason
let evolved = new Set();

function startGame(chair) {
  const minds = Object.fromEntries(DEFAULT_SEATS.map((s) => [s.id, s.id === mySeat ? chair : 'rival']));
  game = newGame({ minds, seed: Math.floor(Math.random() * 1e9) });
  autopilot = false;
  said = {};
  notes = {};
  evolved = new Set();
  screen = 'play';
  render();
}

function advance(humanAction) {
  const before = Object.fromEntries(game.labs.map((l) => [l.id, stageOf(l.cap)]));
  const choices = {};
  said = {};
  for (const lab of game.labs) {
    const isHuman = lab.mind === 'human' && !autopilot;
    if (isHuman) { choices[lab.id] = humanAction; continue; }
    const d = decide(lab.mind === 'human' ? 'rival' : lab.mind, viewFor(game, lab.id));
    choices[lab.id] = d.action;
    if (d.reason) said[lab.id] = d.reason;
  }
  const note = document.getElementById('note')?.value.trim();
  if (note) notes[game.turn] = note;
  game = step(game, choices);
  evolved = new Set(game.labs.filter((l) => stageOf(l.cap) > before[l.id]).map((l) => l.id));
  if (game.over) screen = 'end';
  render();
}

// ---------- pieces ----------
function labCard(lab, { clickable = false } = {}) {
  const isMe = lab.id === mySeat;
  const last = lab.history?.at(-1);
  const tag = clickable ? 'button' : 'article';
  const mind = lab.mind ?? 'rival';
  return `
    <${tag} class="panel tint lab ${isMe ? 'me' : ''} ${evolved.has(lab.id) ? 'evolved' : ''}" style="${tintOf(lab.cap)}" ${clickable ? `data-lab="${lab.id}"` : ''}>
      ${aiAvatar(lab.cap, lab.safety)}
      <div class="name">${esc(seatName(lab.id))}</div>
      <div class="tag">${esc(W.blocs[lab.bloc])}</div>
      ${clickable ? '' : `<div class="by">${mindBadge(mind)}${esc(isMe && mind === 'human' ? (autopilot ? MINDS.rival.label : MINDS.human.label) : MINDS[mind].label)}</div>`}
      <div class="meters">
        <div class="row"><span>${esc(W.capability)}</span><b>${lab.cap.toFixed(0)}</b></div>
        <div class="bar"><i style="width:${Math.min(100, lab.cap)}%"></i></div>
        <div class="row"><span>${esc(W.safety)}</span><b>${lab.safety.toFixed(0)}</b></div>
        <div class="bar safe"><i style="width:${Math.min(100, lab.safety)}%"></i></div>
      </div>
      ${clickable ? '' : `<div class="last">${last ? esc(W.actions[last].label) : '&nbsp;'}</div>`}
      ${said[lab.id] ? `<div class="said"><span class="tag">${esc(W.aiLabel)}</span><br>${esc(said[lab.id])}</div>` : ''}
    </${tag}>`;
}

const header = (stats = '') => `<div class="top"><h1>${esc(W.title)}</h1>${stats}</div>`;
const statsHtml = () => `<div class="stats">
  <span>${esc(W.turn)} <b>${Math.min(game.turn, MAX_TURNS)} / ${MAX_TURNS}</b></span>
  <span>${esc(W.treaty)} <b>${esc(W.treatyState[game.treaty])}</b></span>
  <span>${esc(W.incidents)} <b>${game.incidents}</b></span></div>`;

function eventLine(e) {
  if (e.type === 'incident') return `<div class="ev bad">${esc(W.events.incident(seatName(e.lab)))}</div>`;
  if (e.type === 'treaty_broken') return `<div class="ev bad">${esc(W.events.treaty_broken(e.labs.map(seatName).join(', ')))}</div>`;
  if (e.type === 'threshold') return `<div class="ev">${esc(W.events.threshold(seatName(e.lab)))}</div>`;
  return `<div class="ev good">${esc(W.events[e.type])}</div>`;
}

// ---------- screens ----------
function renderIntro() {
  app.innerHTML = `
    ${header()}
    <div class="stack">
      <section class="panel"><p><b>${esc(W.subtitle)}</b></p><p>${esc(W.intro)}</p></section>
      <section class="panel">
        <h2>${esc(W.howHeading)}</h2>
        <div class="steps">${W.how.map((h) => `<div class="step"><b>${esc(h.head)}</b><span class="muted small">${esc(h.body)}</span></div>`).join('')}</div>
      </section>
      <div class="inline"><button class="btn big" id="go">${esc(W.play)}</button></div>
    </div>
    <p class="foot">${esc(W.disclaimer)}</p>`;
  document.getElementById('go').addEventListener('click', () => { screen = 'lab'; render(); });
  document.getElementById('go').focus();
}

function renderLab() {
  app.innerHTML = `
    ${header()}
    <h2>${esc(W.chooseHeading)}</h2>
    <p class="muted">${esc(W.chooseHelp)}</p>
    <div class="labs">${DEFAULT_SEATS.map((s) => labCard(s, { clickable: true })).join('')}</div>
    <p class="foot">${esc(W.disclaimer)}</p>`;
  app.querySelectorAll('[data-lab]').forEach((b) => b.addEventListener('click', () => { mySeat = b.dataset.lab; screen = 'chair'; render(); }));
}

function renderChair() {
  app.innerHTML = `
    ${header()}
    <h2>${esc(W.chairHeading(seatName(mySeat)))}</h2>
    <p class="muted">${esc(W.chairHelp)}</p>
    <div class="moves" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">
      ${CHAIRS.map((c) => `<button class="move" data-chair="${c}">${mindBadge(c, 26)}<b>${esc(W.chairs[c].head)}</b><span>${esc(W.chairs[c].body)}</span></button>`).join('')}
    </div>
    <div class="inline" style="margin-top:14px"><button class="btn quiet" id="back">${esc(W.back)}</button></div>`;
  app.querySelectorAll('[data-chair]').forEach((b) => b.addEventListener('click', () => startGame(b.dataset.chair)));
  document.getElementById('back').addEventListener('click', () => { screen = 'lab'; render(); });
}

function turnPanel() {
  const me = game.labs.find((l) => l.id === mySeat);
  const iPlay = me.mind === 'human' && !autopilot;
  const lastLog = game.log.at(-1);
  const lastHtml = lastLog && lastLog.events.length
    ? `<div class="feed" style="margin-bottom:12px"><span class="tag">${esc(W.lastTurn)}</span>${lastLog.events.map(eventLine).join('')}</div>` : '';
  if (!iPlay) {
    const who = me.mind === 'human' ? MINDS.rival.label : MINDS[me.mind].label;
    return `<section class="panel turn">${lastHtml}
      <h2>${esc(W.watchTurn(seatName(mySeat), who, game.turn, MAX_TURNS))}</h2>
      <div class="inline"><button class="btn big" id="next">${esc(W.next)}</button><button class="btn" id="runall">${esc(W.runAll)}</button></div>
    </section>`;
  }
  const legal = legalActions(game, me);
  return `<section class="panel turn">${lastHtml}
    <h2>${esc(W.yourTurn(seatName(mySeat), game.turn, MAX_TURNS))}</h2>
    <div class="moves">
      ${ACTION_IDS.map((a, i) => `<button class="move" data-act="${a}" ${legal.includes(a) ? '' : 'disabled'}><kbd>${i + 1}</kbd><b>${esc(W.actions[a].label)}</b><span>${esc(W.actions[a].fx)}</span></button>`).join('')}
    </div>
    <label class="note"><span class="tag">${esc(W.noteLabel)}</span><input id="note" type="text" maxlength="200" autocomplete="off" placeholder="${esc(W.notePlaceholder)}"></label>
    <div class="inline" style="margin-top:12px"><button class="btn quiet" id="auto">${esc(W.auto)}</button></div>
  </section>`;
}

function renderPlay() {
  app.innerHTML = `
    ${header(statsHtml())}
    <div class="stack">
      <div class="labs">${game.labs.map((l) => labCard(l)).join('')}</div>
      ${turnPanel()}
      ${game.log.length > 1 ? `<details class="panel"><summary>${esc(W.feed)}</summary><div class="feed">${[...game.log].reverse().map((t) => `<div class="t"><span class="tag">${esc(W.turn)} ${t.turn}</span>${t.events.map(eventLine).join('') || ''}</div>`).join('')}</div></details>` : ''}
    </div>`;
  app.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => advance(b.dataset.act)));
  document.getElementById('next')?.addEventListener('click', () => advance());
  document.getElementById('runall')?.addEventListener('click', () => { while (!game.over) advance(); });
  document.getElementById('auto')?.addEventListener('click', () => { autopilot = true; advance(); });
}

function renderEnd() {
  const o = game.outcome;
  const text = W.outcomes[o.type];
  const cols = game.log.map((t) => `<th>${t.turn}</th>`).join('');
  const rows = game.labs.map((l) => `<tr><td><b>${esc(seatName(l.id))}</b><br><span class="muted">${esc(MINDS[l.mind].label)}</span></td>${l.history.map((a) => `<td>${esc(W.actions[a].label)}</td>`).join('')}</tr>`).join('');
  const noteRows = Object.entries(notes).map(([t, n]) => `<tr><td>${esc(W.turn)} ${t}</td><td>${esc(n)}</td></tr>`).join('');
  app.innerHTML = `
    ${header(statsHtml())}
    <div class="stack">
      <section class="panel">
        <p class="outcome ${text.tone}">${esc(text.head)}</p>
        <p class="muted">${esc(seatName(o.lab))}, ${esc(W.blocs[o.bloc])}</p>
        <p>${esc(text.body)}</p>
      </section>
      <div class="labs">${game.labs.map((l) => labCard(l)).join('')}</div>
      <section class="panel"><h2>${esc(W.tableHeading)}</h2><div class="scroll"><table><thead><tr><th></th>${cols}</tr></thead><tbody>${rows}</tbody></table></div></section>
      ${noteRows ? `<section class="panel"><h2>${esc(W.notesHeading)}</h2><table><tbody>${noteRows}</tbody></table></section>` : ''}
      <section class="panel"><h2>${esc(W.verdictHeading)}</h2><p>${esc(W.verdict)}</p></section>
      <div class="inline"><button class="btn big" id="again">${esc(W.again)}</button></div>
    </div>
    <p class="foot">${esc(W.disclaimer)}</p>`;
  document.getElementById('again').addEventListener('click', () => { game = null; mySeat = null; evolved = new Set(); said = {}; screen = 'lab'; render(); });
}

function render() {
  ({ intro: renderIntro, lab: renderLab, chair: renderChair, play: renderPlay, end: renderEnd })[screen]();
  window.scrollTo({ top: 0 });
}

// Keys 1 to 5 pick a move, unless the player is typing a reason.
addEventListener('keydown', (e) => {
  if (screen !== 'play' || e.target.closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const i = Number(e.key) - 1;
  if (i >= 0 && i < ACTION_IDS.length) {
    const b = app.querySelector(`[data-act="${ACTION_IDS[i]}"]`);
    if (b && !b.disabled) b.click();
  }
});

render();
