import { SCENES, newStory, choose } from './story.js';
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

let screen = 'intro'; // intro | decide | result | end
let story = null;
let lastPick = null;
let evolved = false;

// ---------- pieces ----------
const soundButton = () => `<button class="btn quiet" id="snd" aria-pressed="${sound.isOn()}">${esc(sound.isOn() ? W.soundOn : W.soundOff)}</button>`;
const header = (right = '') => `<div class="top"><h1>${esc(W.title)}</h1><div class="inline">${right}${soundButton()}</div></div>`;

function meter(label, value, cls = '') {
  return `<div class="row"><span>${esc(label)}</span><b>${Math.round(value)}</b></div><div class="bar ${cls}"><i style="width:${Math.min(100, value)}%"></i></div>`;
}

function hud() {
  const rivalSafety = story.treaty ? 40 : 8;
  return `<div class="hud">
    <div class="panel tint side ${evolved ? 'evolved' : ''}" style="${tintOf(story.cap)}">
      ${aiAvatar(story.cap, story.safety, 76)}
      <div><div class="name">${esc(W.you)}</div>${meter(W.capability, story.cap)}${meter(W.safety, story.safety, 'safe')}</div>
    </div>
    <div class="panel tint side" style="${tintOf(story.rival)}">
      ${aiAvatar(story.rival, rivalSafety, 76)}
      <div><div class="name">${esc(W.rival)}</div>${meter(W.capability, story.rival)}</div>
    </div>
  </div>`;
}

function bindCommon() {
  document.getElementById('snd')?.addEventListener('click', () => { sound.unlock(); sound.setOn(!sound.isOn()); render({ quiet: true }); });
  app.querySelectorAll('button').forEach((b) => b.addEventListener('mouseenter', () => sound.sfx.hover()));
}

// ---------- screens ----------
function renderIntro() {
  app.innerHTML = `
    ${header()}
    <div class="stage">${drawTitle()}</div>
    <div class="stack">
      <section class="panel"><p class="lead">${text(W.subtitle)}</p><p>${text(W.intro)}</p></section>
      <section class="panel">
        <h2>${esc(W.howHeading)}</h2>
        <div class="steps">${W.how.map((h) => `<div class="step"><b>${esc(h.head)}</b><span class="muted small">${esc(h.body)}</span></div>`).join('')}</div>
      </section>
      <div class="inline center"><button class="btn big" id="go">${esc(W.play)}</button></div>
    </div>
    <p class="foot">${esc(W.disclaimer)}</p>`;
  document.getElementById('go').addEventListener('click', () => {
    sound.unlock();
    sound.sfx.click();
    story = newStory();
    screen = 'decide';
    render();
  });
}

function renderDecide() {
  const id = SCENES[story.index];
  const sc = W.scenes[id];
  app.innerHTML = `
    ${header(`<span class="tag">${esc(W.decision(story.index + 1, SCENES.length))}</span>`)}
    <div class="stage enter">${drawScene(id, story)}<div class="caption"><h2>${esc(sc.title)}</h2></div></div>
    <div class="stack">
      ${hud()}
      <section class="panel"><p class="lead">${text(sc.situation)}</p></section>
      <div class="choices">
        <button class="choice fast" data-pick="fast"><kbd>1</kbd><b>${esc(sc.fast.label)}</b><span>${esc(W.capability)} +13 &middot; ${esc(W.safety)} -4</span></button>
        <button class="choice careful" data-pick="careful"><kbd>2</kbd><b>${esc(sc.careful.label)}</b><span>${esc(W.capability)} +5 &middot; ${esc(W.safety)} +9</span></button>
      </div>
    </div>`;
  app.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.pick)));
  if (id === 'test') sound.sfx.alarm();
  if (id === 'contract') setTimeout(() => screen === 'decide' && SCENES[story.index] === 'contract' && sound.sfx.stamp(), 2500);
  sound.say(`${id}-situation`, `${sc.title}. ${sc.situation}`);
}

function pick(p) {
  const before = stageOf(story.cap);
  lastPick = { scene: SCENES[story.index], pick: p };
  story = choose(story, p);
  evolved = stageOf(story.cap) > before;
  sound.sfx[p]();
  if (evolved) setTimeout(() => sound.sfx.evolve(), 350);
  sound.setTension(Math.min(1, story.cap / 100));
  screen = 'result';
  render();
}

function renderResult() {
  const sc = W.scenes[lastPick.scene];
  const res = sc[lastPick.pick];
  app.innerHTML = `
    ${header(`<span class="tag">${esc(W.decision(story.index, SCENES.length))}</span>`)}
    <div class="stage dim">${drawScene(lastPick.scene, story)}<div class="caption"><h2>${esc(res.label)}</h2></div></div>
    <div class="stack">
      ${hud()}
      <section class="panel"><p class="lead">${text(res.result)}</p></section>
      <div class="inline center"><button class="btn big" id="next">${esc(W.continue)}</button></div>
    </div>`;
  document.getElementById('next').addEventListener('click', () => {
    sound.sfx.click();
    evolved = false;
    screen = story.over ? 'end' : 'decide';
    render();
  });
  document.getElementById('next').focus();
  sound.say(`${lastPick.scene}-${lastPick.pick}`, res.result);
}

function renderEnd() {
  const e = W.endings[story.ending];
  const rows = SCENES.map((id, i) => `<tr><td>${i + 1}</td><td>${esc(W.scenes[id].title)}</td><td class="${story.picks[i]}">${esc(W.scenes[id][story.picks[i]].label)}</td></tr>`).join('');
  app.innerHTML = `
    ${header()}
    <div class="stage enter">${drawScene(story.ending, story)}<div class="caption"><h2 class="outcome ${e.tone}">${esc(e.head)}</h2></div></div>
    <div class="stack">
      ${hud()}
      <section class="panel"><p class="lead">${text(e.body)}</p></section>
      <section class="panel"><h2>${esc(W.verdictHeading)}</h2><p>${text(W.verdict)}</p></section>
      <section class="panel"><h2>${esc(W.pathHeading)}</h2><div class="scroll"><table><tbody>${rows}</tbody></table></div></section>
      <div class="inline center"><button class="btn big" id="again">${esc(W.again)}</button></div>
    </div>
    <p class="foot">${esc(W.disclaimer)}</p>`;
  document.getElementById('again').addEventListener('click', () => { sound.sfx.click(); sound.setTension(0); story = null; screen = 'intro'; render(); });
  sound.sfx[story.ending]();
  sound.say(`ending-${story.ending}`, `${e.head}. ${e.body}`);
}

function render({ quiet = false } = {}) {
  if (quiet) { // re-label the sound button without restarting animation or voice
    const b = document.getElementById('snd');
    if (b) { b.textContent = sound.isOn() ? W.soundOn : W.soundOff; b.setAttribute('aria-pressed', sound.isOn()); }
    return;
  }
  ({ intro: renderIntro, decide: renderDecide, result: renderResult, end: renderEnd })[screen]();
  bindCommon();
  window.scrollTo({ top: 0 });
}

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (screen === 'decide' && (e.key === '1' || e.key === '2')) app.querySelector(`[data-pick="${e.key === '1' ? 'fast' : 'careful'}"]`)?.click();
});

render();
