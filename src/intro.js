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
    <button class="gate"><i></i><span>${esc(W.begin)}</span></button>
    <div class="welcome">${esc(W.welcome)}</div>
    <p class="question" aria-label="${esc(W.subtitle)}">${W.subtitle.split(' ').map((w, i, all) => `<span class="${i >= all.length - 2 ? 'hot' : ''}" style="--i:${i}">${esc(w)}</span>`).join(' ')}</p>
    <h1 class="logo" aria-label="${esc(W.title)}">${letters}</h1>
    <div class="news">
      ${W.news.map((n, i) => `<article class="card" data-card="${i}">
        <div class="footage">${drawScene(n.art, { cap: 70, safety: 10 })}</div>
        <div class="win"><div class="bar"><i></i><i></i><i></i><span>${esc(n.url.replace('https://', ''))}</span></div><div class="shot"><img src="img/n${i}.jpg?v=3" alt=""></div></div>
        <div class="third"><span class="tagb">${esc(W.newsTag)}</span><h2>${esc(n.head)}</h2><p><b>${esc(n.date)}</b> · ${esc(n.source)}</p></div>
      </article>`).join('')}
      ${W.crisis.map((c, i) => `<article class="card crisis" data-card="${W.news.length + i}">
        ${c.clips.map((v, j) => `<video class="clip c${j}" src="video/${v}.mp4" muted loop playsinline preload="auto"></video>`).join('')}
        <div class="redwash"></div>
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
  const phase = (p) => { cine.className = `cine phase-${p}`; };
  const at = (sec, fn) => timers.push(setTimeout(fn, sec * 1000));
  const menu = (fromSkip) => {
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
    // The headlines come faster and faster. Each anchor keeps talking over the next one.
    const paces = [1, 0.62, 0.55, 0.5, 0.45, 0.4]; // the first headline plays in full, then they pile up
    const unit = (cue.crisis - cue.news) / paces.reduce((x, y) => x + y, 0);
    let when = cue.news;
    W.news.forEach((n, i) => {
      at(when, () => {
        phase('news');
        cine.querySelectorAll('.card').forEach((c) => c.classList.toggle('on', Number(c.dataset.card) === i));
        sound.sfx.cut();
        sound.layer(`news-${i}`);
      });
      when += paces[i] * unit;
    });
    // Then footage only: the cuts speed up and every anchor talks at once, faster each time.
    const CUTS = 9;
    const lens = Array.from({ length: CUTS }, (_, i) => 1 - i * 0.085);
    const cutUnit = (cue.question - cue.crisis) / lens.reduce((x, y) => x + y, 0);
    let cutAt = cue.crisis;
    lens.forEach((len, i) => {
      at(cutAt, () => {
        const show = W.news.length + (i % W.crisis.length);
        cine.className = 'cine phase-news alarm';
        cine.querySelectorAll('.card').forEach((el) => {
          const on = Number(el.dataset.card) === show;
          el.classList.toggle('on', on);
          if (on) el.querySelectorAll('video').forEach((v) => { v.playbackRate = Math.min(2, 1 + i * 0.12); v.play().catch(() => {}); });
        });
        sound.sfx.cut();
        if (i === 0) sound.sfx.alarm();
        sound.layer(`news-${i % W.news.length}`, { rate: 1.05 + i * 0.07, volume: 0.85 });
        if (i > 3) sound.layer(`news-${(i + 3) % W.news.length}`, { rate: 1.1 + i * 0.07, volume: 0.7 });
      });
      cutAt += len * cutUnit;
    });
    at(cue.question, () => { cine.querySelectorAll('video').forEach((v) => v.pause()); phase('question'); sound.stopVoice(); sound.sfx.hit(); setTimeout(() => sound.say('question', W.subtitle), 600); });
    at(cue.title, () => { phase('title'); sound.stopVoice(); });
    at(cue.menu, () => menu(false));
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
