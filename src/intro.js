import { icon } from './icons.js';
// The title sequence: stars, a welcome line, a news montage of real events, the title, then the menu.
// The pictures follow the cue times of the opening theme in sound.js.
import { WORDS as W } from './words.js';
import { aiAvatar } from './avatar.js';
import { drawScene } from './scenes.js';
import * as sound from './sound.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function sky(canvas) {
  const c = canvas.getContext('2d');
  let w = 0; let h = 0; let raf = 0; let speed = 0.0006; let target = 0.0006;
  const stars = Array.from({ length: 520 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }));
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = canvas.width = innerWidth * d; h = canvas.height = innerHeight * d; };
  size();
  addEventListener('resize', size);
  const frame = () => {
    speed += (target - speed) * 0.03;
    c.fillStyle = `rgba(3,5,10,${speed > 0.004 ? 0.3 : 1})`;
    c.fillRect(0, 0, w, h);
    const f = 0.28 * Math.max(w, h);
    for (const s of stars) {
      const pz = s.z;
      s.z -= speed;
      if (s.z <= 0.02) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 1; continue; }
      const a = Math.min(1, (1 - s.z) * 1.4);
      c.strokeStyle = `rgba(200,225,255,${a})`;
      c.lineWidth = (1 - s.z) * 2.2 + 0.3;
      c.beginPath();
      c.moveTo((s.x / pz) * f + w / 2, (s.y / pz) * f + h / 2);
      c.lineTo((s.x / s.z) * f + w / 2 + 0.6, (s.y / s.z) * f + h / 2 + 0.6);
      c.stroke();
    }
    raf = requestAnimationFrame(frame);
  };
  frame();
  return { warp: (v) => { target = v; }, stop: () => { cancelAnimationFrame(raf); removeEventListener('resize', size); } };
}

// direct: skip the sequence and show the menu (used after "Play again").
export function runIntro(root, { direct = false, onPlay }) {
  const letters = [...W.title].map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('');
  root.innerHTML = `<div class="cine ${direct ? 'phase-menu' : 'phase-gate'}">
    <canvas class="sky"></canvas><div class="vignette"></div>
    <button class="gate"><i></i><span>${esc(W.begin)}</span><small class="soundnote">${icon('sound', 16)} ${esc(W.withSound)}</small></button>
    <div class="welcome">${esc(W.welcome)}</div>
    <p class="question" aria-label="${esc(W.subtitle)}">${W.subtitle.split(' ').map((w, i, all) => `<span class="${i >= all.length - 2 ? 'hot' : ''}" style="--i:${i}">${esc(w)}</span>`).join(' ')}</p>
    <h1 class="logo" aria-label="${esc(W.title)}">${letters}</h1>
    <div class="news">
      ${W.news.map((n, i) => `<article class="card" data-card="${i}">
        <div class="footage">${drawScene(n.art, { cap: 70, safety: 10 })}</div>
        <div class="win"><div class="bar"><i></i><i></i><i></i><span>${esc(n.url.replace('https://', ''))}</span></div><div class="shot"><img src="img/n${i}.jpg?v=9" alt=""></div></div>
        <div class="third"><span class="tagb">${esc(W.newsTag)}</span><h2>${esc(n.head)}</h2><p><b>${esc(n.date)}</b> · ${esc(n.source)}</p></div>
      </article>`).join('')}
      <div class="bug"><i></i><span class="live">${esc(W.newsLive)} · ${esc(W.newsChannel)}</span><span class="sim">${esc(W.scenarioBug)}</span></div>
      <div class="ticker"><div>${[...W.news, ...W.news].map((n) => `<span>${esc(n.date)}: ${esc(n.head)}</span>`).join('')}</div></div>
      <div class="scan"></div>
    </div>
    <div class="planet"></div>
    <div class="hero">${aiAvatar(100, 100, 220)}</div>
    <div class="menu">
      <p class="tagline">${esc(W.subtitle)}</p>
      <button class="playbtn" id="go">${esc(W.play)}</button>
    </div>
    <button class="skip">${esc(W.skip)}</button>
    <div class="flash"></div>
  </div>`;
  const cine = root.querySelector('.cine');
  const stars = sky(cine.querySelector('.sky'));
  let timers = [];
  let stop = () => {}; // halts the news montage
  const phase = (p) => { cine.className = `cine phase-${p}`; };
  const at = (sec, fn) => timers.push(setTimeout(fn, sec * 1000));
  const menu = (fromSkip) => {
    stop();
    timers.forEach(clearTimeout); timers = [];
    stars.warp(0.0006);
    phase('menu');
    if (fromSkip) { sound.stopVoice(); sound.playAmbient(); }
  };

  cine.querySelector('.gate').addEventListener('click', () => {
    sound.unlock();
    sound.playIntro();
    phase('welcome');
    stars.warp(0.02);
    const cue = sound.INTRO;
    at(cue.welcome, () => sound.say('welcome', W.welcome));
    at(cue.news - 0.5, () => stars.warp(0.0015));
    // One headline at a time, back to back: the next card starts the moment the anchor before it stops talking.
    const paces = [3.05, 3.28, 3.52, 3.77, 4.12, 4.54, 2.86, 4.13, 3.84]; // how long each sped-up read lasts, in seconds. Used when sound is off.
    const RATE = 1.45; // fast reads sound urgent
    let live = true; // false once the player skips or the montage is over
    stop = () => { live = false; };
    const endNews = () => {
      if (!live) return;
      live = false;
      phase('question'); sound.stopVoice(); sound.sfx.hit();
      timers.push(setTimeout(() => sound.say('question', W.subtitle), 600));
      at(cue.title - cue.question, () => { phase('title'); sound.stopVoice(); });
      at(cue.menu - cue.question, () => menu(false));
    };
    const playCard = (i) => {
      if (!live) return;
      if (i >= W.news.length) return endNews();
      phase('news');
      cine.querySelectorAll('.card').forEach((c) => c.classList.toggle('on', Number(c.dataset.card) === i));
      sound.sfx.cut();
      if (i === 0) sound.sfx.sting();
      const read = () => {
        if (!live) return;
        let done = false;
        const next = () => { if (!done) { done = true; playCard(i + 1); } };
        const voice = sound.layer(`news-${i}`, { rate: RATE });
        if (voice) { voice.addEventListener('ended', () => setTimeout(next, 60)); voice.addEventListener('error', next); }
        timers.push(setTimeout(next, (paces[i] + (voice ? 2 : 0.1)) * 1000)); // fallback if the clip never ends or sound is off
      };
      if (i === 0) timers.push(setTimeout(read, 500)); else read(); // the first read waits for the BREAKING NEWS slam
    };
    at(cue.news, () => playCard(0));
  });
  cine.querySelector('.skip').addEventListener('click', () => { sound.unlock(); menu(true); });
  cine.querySelector('#go').addEventListener('click', () => {
    sound.unlock();
    sound.stopVoice();
    sound.sfx.whoosh();
    timers.forEach(clearTimeout);
    stars.warp(0.05);
    cine.classList.add('leaving');
    setTimeout(() => { stars.stop(); sound.sfx.hit(); sound.playAmbient(); onPlay(); }, 950);
  });
  if (direct) sound.playAmbient();
}
