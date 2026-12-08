import { TECHS, DILEMMAS, GOAL, newGame, buy, endTurn, answer, keepGoing, statusOf, costOf, accidentRate, after, score } from './game.js';
import { WORDS as W } from './words.js';
import { aiAvatar, stageOf } from './avatar.js';
import { drawScene, drawTitle } from './scenes.js';
import * as sound from './sound.js';

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const isBlank = (t) => /^\s*\[.*\]\s*$/.test(t);
const text = (t) => `<span class="${isBlank(t) ? 'blank' : ''}">${esc(t)}</span>`;
const hueOf = (c) => (c < 0.5 ? 38 + (185 - 38) * (c / 0.5) : 185 + (275 - 185) * ((c - 0.5) / 0.5));
const tintOf = (cap) => { const c = Math.max(0, Math.min(1, cap / 100)); return `--c:${c.toFixed(3)};--hue:${hueOf(c).toFixed(0)}`; };

const ICON = {
  compute: '⚡', cap: '🧠', safety: '🛡️', accident: '💥', acc: '💥', happy: '🙂', rival: '🚩', income: '⚡', growth: '🧠', rivalStep: '🚩', theftProof: '🔒',
  code: '⌨️', learn: '📈', server: '🏭', wave: '🌀', bot: '🤖', loop: '♾️', star: '🌟', plus: '➕',
  flask: '🧪', eye: '🔍', lock: '🔒', watch: '👁️', heart: '🧭', glass: '💭',
  book: '📖', horn: '📣', case: '🎓', pillars: '🏛️', coins: '💰', hands: '🤝',
};
const ANGLE = { cap: -90, safety: 152, people: 28 };
const ENDING_ART = { loss: 'loss', revolt: 'engineer', overtaken: 'overtaken', aligned: 'held' };
const ENDING_SFX = { loss: 'loss', revolt: 'loss', overtaken: 'overtaken', aligned: 'held' };
const BAD_WHEN_UP = new Set(['rival', 'rivalStep', 'acc', 'accident']);

let screen = 'intro'; // intro | play
let g = null;
let focus = null; // tech id under the pointer
let flash = null; // 'accident' | 'blocked' | 'evolve'
let best = 0;
try { best = Number(localStorage.getItem('best')) || 0; } catch { /* storage is optional */ }

// ---------- small pieces ----------
function chips(fx, state) {
  const out = [];
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'theft') continue;
    if (k === 'theftProof') { out.push(`<span class="chip good" title="${esc(W.stats[k])}">${ICON[k]}</span>`); continue; }
    const good = BAD_WHEN_UP.has(k) ? v < 0 : v > 0;
    const per = k === 'income' || k === 'growth' || k === 'rivalStep' ? '<small>/t</small>' : '';
    out.push(`<span class="chip ${good ? 'good' : 'bad'}" title="${esc(W.stats[k])}">${ICON[k]} ${v > 0 ? '+' : ''}${v}${per}</span>`);
  }
  if (state) {
    const now = accidentRate(state);
    const then = accidentRate(after(state, fx));
    if (then !== now) out.push(`<span class="chip ${then < now ? 'good' : 'bad'}" title="${esc(W.stats.accident)}">${ICON.accident} ${now}%→${then}%</span>`);
  }
  return out.join('');
}

function stat(key, value, cls = '') {
  return `<div class="stat ${cls}" title="${esc(W.stats[key])}"><span class="ico">${ICON[key]}</span><b>${value}</b><small>${esc(W.stats[key])}</small></div>`;
}

function hud() {
  const rate = accidentRate(g);
  const you = Math.min(100, (g.cap / GOAL) * 100);
  const riv = Math.min(100, (g.rival / GOAL) * 100);
  return `<header class="hudbar">
    <div class="stats5">
      ${stat('compute', `${g.compute}<i>+${g.income}</i>`, 'compute')}
      ${stat('cap', `${Math.round(g.cap)}${g.growth ? `<i>+${g.growth}</i>` : ''}`)}
      ${stat('safety', Math.round(g.safety))}
      ${stat('accident', `${rate}%`, rate > 25 ? 'bad' : rate > 12 ? 'warn' : 'good')}
      ${stat('happy', Math.round(g.happy), g.happy < 25 ? 'bad' : g.happy < 45 ? 'warn' : '')}
    </div>
    <div class="race" aria-label="${esc(W.you)} ${Math.round(g.cap)}, ${esc(W.rival)} ${Math.round(g.rival)}">
      <div class="track"><span class="goal">${GOAL}</span>
        <i class="mark you" style="left:${you}%">${ICON.cap}<em>${esc(W.you)}</em></i>
        <i class="mark riv" style="left:${riv}%">${ICON.rival}<em>${esc(W.rival)} +${g.rivalStep}</em></i>
      </div>
    </div>
    <div class="meta"><span class="tag">${esc(W.turn)} ${g.turn}${g.endless ? ` · ${esc(W.endless)}` : ''}</span>
      <button class="btn quiet" id="snd">${esc(sound.isOn() ? W.soundOn : W.soundOff)}</button></div>
  </header>`;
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
  for (const [id, t] of Object.entries(TECHS)) {
    const [x, y] = xy(id);
    let [px, py] = xy(t.parent);
    if (t.parent === 'root') { const d = Math.hypot(x, y); px = (x / d) * 64; py = (y / d) * 64; } // start at the edge of the AI's halo
    const st = statusOf(g, id);
    links.push(`<line class="link ${t.branch} ${g.owned[id] ? 'on' : ''}" x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`);
    const n = g.counts[id] || 0;
    nodes.push(`<g class="node ${t.branch} ${st} ${g.owned[id] ? 'has' : ''}" data-tech="${id}" tabindex="0" role="button" aria-label="${esc(W.techs[id])}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
      <circle class="ring" r="27"/><circle class="disc" r="23"/>
      <text class="glyph" y="8">${ICON[t.icon]}</text>
      ${st === 'owned' ? '' : `<g class="cost" transform="translate(19 -19)"><circle r="11"/><text y="4">${costOf(g, id)}</text></g>`}
      ${t.repeat && n ? `<g class="count" transform="translate(-19 -19)"><circle r="10"/><text y="4">×${n}</text></g>` : ''}
    </g>`);
  }
  const OFF = { cap: [70, 5], safety: [-8, -38], people: [8, -38] };
  const labels = Object.entries(OFF).map(([b, [dx, dy]]) => {
    const [x, y] = xy({ cap: 'c1', safety: 's1', people: 'p1' }[b]);
    return `<text class="blabel ${b}" x="${(x + dx).toFixed(0)}" y="${(y + dy).toFixed(0)}">${esc(W.branches[b])}</text>`;
  }).join('');
  return `<svg class="board" viewBox="-400 -412 800 690" role="group" aria-label="${esc(W.title)}">
    <circle class="halo" r="62"/>
    ${links.join('')}${labels}
    <g class="core ${flash === 'evolve' ? 'evolved' : ''}"><g class="pop"><g transform="translate(-75 -75)">${aiAvatar(g.cap, g.safety, 150)}</g></g></g>
    ${nodes.join('')}
  </svg>`;
}

function info() {
  if (!focus) return `<div class="info"><span class="muted">${esc(W.hint)}</span></div>`;
  const t = TECHS[focus];
  const st = statusOf(g, focus);
  const state = st === 'owned' ? `<span class="tag">${esc(W.owned)}</span>` : st === 'locked' ? `<span class="tag">${esc(W.locked)}</span>` : `<span class="chip ${st === 'ready' ? 'good' : 'bad'}">${ICON.compute} ${costOf(g, focus)}</span>`;
  return `<div class="info"><b class="${t.branch}">${ICON[t.icon]} ${esc(W.techs[focus])}</b>${state}<span class="fx">${chips(t.fx, st === 'owned' ? null : g)}</span></div>`;
}

function dilemma() {
  const d = DILEMMAS[g.dilemma];
  const w = W.dilemmas[g.dilemma];
  const card = (o, n) => `<button class="choice opt-${o}" data-opt="${o}"><kbd>${n}</kbd><b>${esc(w[o])}</b><span class="fx">${chips(d[o], g)}</span></button>`;
  return `<div class="veil"><div class="modal enter">
    <div class="stage">${drawScene(d.art, g)}<div class="caption"><h2>${esc(w.title)}</h2></div></div>
    <div class="choices">${card('a', 1)}${card('b', 2)}</div>
  </div></div>`;
}

function ending() {
  const e = W.endings[g.ending];
  const sc = score(g);
  return `<div class="veil"><div class="modal enter">
    <div class="stage">${drawScene(ENDING_ART[g.ending], g)}<div class="caption"><h2 class="outcome ${e.tone}">${esc(e.head)}</h2></div></div>
    <div class="endrow"><span class="big">${esc(W.score)} ${sc}</span><span class="tag">${esc(W.best)} ${best}</span><span class="tag">${esc(W.turn)} ${g.turn}</span>
      <span class="fx"><span class="chip">${ICON.cap} ${Math.round(g.cap)}</span><span class="chip">${ICON.safety} ${Math.round(g.safety)}</span><span class="chip">${ICON.accident} ${accidentRate(g)}%</span><span class="chip">${ICON.happy} ${Math.round(g.happy)}</span></span></div>
    <p class="lead">${text(e.body)}</p>
    <section class="panel"><h2>${esc(W.verdictHeading)}</h2><p>${text(W.verdict)}</p></section>
    <div class="inline center">${g.ending === 'aligned' ? `<button class="btn big" id="more">${esc(W.keepGoing)}</button>` : ''}<button class="btn big" id="again">${esc(W.again)}</button></div>
  </div></div>`;
}

// ---------- screens ----------
function renderIntro() {
  document.body.style.cssText = tintOf(20);
  app.innerHTML = `<div class="intro">
    <div class="stage">${drawTitle()}<div class="caption"><h1>${esc(W.title)}</h1></div></div>
    <p class="lead center">${text(W.subtitle)}</p>
    <ol class="how">${W.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>
    <div class="inline center"><button class="btn big" id="go">${esc(W.play)}</button></div>
    <p class="foot center">${esc(W.disclaimer)}</p>
  </div>`;
  document.getElementById('go').addEventListener('click', () => {
    sound.unlock(); sound.sfx.click();
    g = newGame((Math.random() * 2 ** 31) | 0);
    screen = 'play';
    render();
  });
}

function renderPlay() {
  document.body.style.cssText = tintOf(g.cap);
  app.innerHTML = `<div class="game ${flash === 'accident' ? 'shake' : ''}">
    ${hud()}
    <div class="boardwrap">${board()}${flash === 'accident' ? `<div class="toast bad">${ICON.accident} ${esc(W.accident)}</div>` : ''}${flash === 'blocked' ? `<div class="toast good">${ICON.lock} ${esc(W.blocked)}</div>` : ''}</div>
    <footer class="dock">${info()}<button class="btn big" id="end">${esc(W.endTurn)} <kbd>␣</kbd></button></footer>
    ${g.phase === 'dilemma' ? dilemma() : ''}${g.phase === 'over' ? ending() : ''}
  </div>`;
  flash = null;

  app.querySelectorAll('[data-tech]').forEach((n) => {
    const id = n.dataset.tech;
    const show = () => { if (focus !== id) { focus = id; app.querySelector('.info').outerHTML = info(); } };
    n.addEventListener('mouseenter', show);
    n.addEventListener('focus', show);
    const go = () => {
      focus = id;
      if (statusOf(g, id) !== 'ready') { sound.sfx.hover(); render(); return; }
      const before = stageOf(g.cap);
      g = buy(g, id);
      sound.sfx[TECHS[id].branch === 'cap' ? 'fast' : 'careful']();
      if (stageOf(g.cap) > before) { flash = 'evolve'; setTimeout(() => sound.sfx.evolve(), 300); }
      sound.setTension(Math.min(1, g.cap / 100));
      render();
    };
    n.addEventListener('click', go);
    n.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.stopPropagation(); go(); } });
  });
  document.getElementById('end').addEventListener('click', turn);
  app.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => {
    const r = answer(g, b.dataset.opt);
    g = r.state;
    sound.sfx[b.dataset.opt === 'a' ? 'fast' : 'careful']();
    if (r.events.some((e) => e.type === 'blocked')) flash = 'blocked';
    after_(r.events);
  }));
  document.getElementById('again')?.addEventListener('click', () => { sound.sfx.click(); sound.setTension(0); g = null; focus = null; screen = 'intro'; render(); });
  document.getElementById('more')?.addEventListener('click', () => { sound.sfx.click(); g = keepGoing(g); render(); });
  document.getElementById('snd').addEventListener('click', () => { sound.unlock(); sound.setOn(!sound.isOn()); document.getElementById('snd').textContent = sound.isOn() ? W.soundOn : W.soundOff; });
}

function after_(events) {
  const end = events.find((e) => e.type === 'ending');
  if (end) {
    sound.sfx[ENDING_SFX[end.ending]]();
    best = Math.max(best, score(g));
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
  if (r.events.some((e) => e.type === 'accident')) { flash = 'accident'; sound.sfx.alarm(); } else sound.sfx.click();
  if (stageOf(g.cap) > before && flash !== 'accident') flash = 'evolve';
  after_(r.events);
}

function render() {
  (screen === 'intro' ? renderIntro : renderPlay)();
}

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || screen !== 'play') return;
  if (g.phase === 'dilemma' && (e.key === '1' || e.key === '2')) app.querySelector(`[data-opt="${e.key === '1' ? 'a' : 'b'}"]`)?.click();
  else if (g.phase === 'build' && e.key === ' ') { e.preventDefault(); turn(); }
});

render();
