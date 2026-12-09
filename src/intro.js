import { icon } from './icons.js';
// The title sequence: stars, a welcome line, a news montage of real events, the title, then the menu.
// The pictures follow the cue times of the opening theme in sound.js.
import { WORDS as W } from './words.js';
import { aiAvatar } from './avatar.js';
import { drawScene } from './scenes.js';
import * as sound from './sound.js';
import { getName, setName, layoutName } from './signature.js';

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
    <button class="gate"><i></i><span>${esc(matchMedia('(pointer: coarse)').matches ? W.begin.replace(/^Click/, 'Tap') : W.begin)}</span></button>
    <div class="welcome">${esc(W.welcome)}</div>
    <p class="question" aria-label="${esc(W.subtitle)}">${W.subtitle.split(' ').map((w, i, all) => `<span class="${i >= all.length - 2 ? 'hot' : ''}" style="--i:${i}">${esc(w)}</span>`).join(' ')}</p>
    <h1 class="logo" aria-label="${esc(W.title)}">${letters}</h1>
    <div class="news">
      ${W.news.map((n, i) => `<article class="card" data-card="${i}">
        <div class="footage">${drawScene(n.art, { cap: 70, safety: 10 })}</div>
        <div class="win"><div class="bar"><i></i><i></i><i></i><span>${esc(n.url.replace('https://', ''))}</span></div><div class="shot"><img src="img/n${i}.jpg?v=10" alt=""></div></div>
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
      <button class="signedas" id="signedas" type="button" ${getName() ? '' : 'hidden'}>${esc(W.nameAs)} <span class="cursive">${esc(getName())}</span> · <u>${esc(W.nameChange)}</u></button>
    </div>
    <form class="charter" id="namebox" hidden>
      <div class="ch-paper">
        <i class="ch-scan"></i>
        <small class="ch-kick">${esc(W.charterKick)}</small>
        <h2>${esc(W.nameAsk)}</h2>
        <p class="ch-terms">${esc(W.nameWhy)}</p>
        <label class="ch-field"><span>${esc(W.namePrint)}</span><input id="signname" maxlength="24" autocomplete="name" spellcheck="false" placeholder="${esc(W.namePh)}" value="${esc(getName())}"></label>
        <div class="signline ch-sign off" id="namego" tabindex="0" role="button"><span class="sring"><svg class="ringsvg" viewBox="0 0 64 64"><circle class="rtrack" cx="32" cy="32" r="29"/><circle class="rfill" cx="32" cy="32" r="29" pathLength="100"/></svg><i class="pen">${icon('pen', 26)}</i></span><span class="sfield"><span class="sflag">${esc(W.signFlag)}</span><span class="x">✕</span><span class="ch-ink"></span><small>${esc(W.signHere)}</small></span></div>
        <button class="ch-keep" id="namekeep" type="button" hidden>${esc(W.nameKeep ?? 'Keep my name')}</button>
        <div class="ch-stamp">${esc(W.charterSigned)}</div>
      </div>
    </form>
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
    if (!getName()) askName(); // first time: the charter comes right after the opening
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
    const paces = [3.05, 3.28, 3.52, 4.12, 3.84]; // how long each sped-up read lasts, in seconds. Used when sound is off.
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
  // The charter: after the opening, a first-time player prints a name, then holds to sign it.
  // The sign line is the same control as every order in the game (see signBox in main.js): a ring with the pen,
  // and the name written stroke by stroke from src/glyphs.js, with the pen riding the line. Then a SIGNED stamp, and the game starts.
  const box = cine.querySelector('#namebox');
  const paper = box.querySelector('.ch-paper');
  const field = box.querySelector('#signname');
  const goBtn = box.querySelector('#namego');
  const slot = box.querySelector('.ch-ink');
  const sfield = box.querySelector('.sfield');
  let inks = [], inkSum = 0, penLine = null, penLen = 0, nibPen = null;
  let p = 0, held = false, heldFor = 0, raf = 0, last = 0, lastAt = null, sealed = false, named = '';
  const build = () => {
    const L = layoutName(named);
    slot.innerHTML = L ? `<svg class="sig named" viewBox="-30 -830 ${L.width + 60} 1180" preserveAspectRatio="xMinYMid meet"><g transform="scale(1,-1)"><defs><mask id="chink" maskUnits="userSpaceOnUse" x="-600" y="-1200" width="${L.width + 1200}" height="2600"><g class="inkpath" style="stroke-width:${L.ink}px">${L.strokes.map((d) => `<path d="${d}"/>`).join('')}</g></mask></defs><path class="signame" d="${L.fill}" mask="url(#chink)"/><path class="penline" d="${L.pen}"/></g></svg><i class="nibpen">${icon('pen', 22)}</i>` : '';
    penLine = slot.querySelector('.penline'); nibPen = slot.querySelector('.nibpen');
    penLen = penLine?.getTotalLength() ?? 0;
    inks = [...slot.querySelectorAll('.inkpath path')].map((el) => ({ el, l: el.getTotalLength() }));
    inkSum = 0; for (const s of inks) { s.at = inkSum; inkSum += s.l; }
  };
  // The same drawing step as an order: each stroke's dash grows in turn, and the pen icon sits at the tip.
  const draw = (v) => {
    p = Math.max(0, Math.min(1, v));
    if (penLine) {
      const done = inkSum * p;
      for (const s of inks) { const d = Math.max(0, Math.min(s.l, done - s.at)); s.el.style.strokeDasharray = `${d.toFixed(1)}px ${(s.l + 10).toFixed(1)}px`; s.el.style.visibility = d > 0.5 ? 'visible' : 'hidden'; }
      const pt = penLine.getPointAtLength(Math.min(penLen, done)).matrixTransform(penLine.getScreenCTM());
      const r = sfield.getBoundingClientRect();
      const k = sfield.offsetWidth / (r.width || 1);
      nibPen.style.transform = `translate(${((pt.x - r.left) * k - 3).toFixed(1)}px, ${((pt.y - r.top) * k - 19).toFixed(1)}px) rotate(${(held ? -6 + 6 * Math.sin(p * 60) : 0).toFixed(1)}deg)`;
      lastAt = lastAt ?? pt;
      if (held) { sound.scribble(Math.min(1, Math.hypot(pt.x - lastAt.x, pt.y - lastAt.y) / 6), 0.5); }
      lastAt = pt;
    }
    paper.style.setProperty('--sp', p.toFixed(3));
    paper.classList.toggle('signing', p > 0);
  };
  const typed = () => {
    const n = field.value.trim().slice(0, 24);
    if (n === named) return;
    named = n; build(); draw(0);
    goBtn.classList.toggle('off', !n);
    if (n) sound.sfx.type();
  };
  field.addEventListener('input', typed);
  const frame = (now) => {
    const dt = Math.min(50, now - last); last = now;
    if (held) heldFor += dt;
    const rate = (0.25 + 1.1 * (heldFor / 1000)) / 1000; // the same pace as an order: starts slow, then speeds up
    draw(held ? p + dt * rate : p - dt / 260);
    if (!held) sound.scribble(0);
    if (held && p >= 1) return seal();
    if (held || p > 0) raf = requestAnimationFrame(frame);
    else { raf = 0; lastAt = null; paper.classList.remove('holding'); }
  };
  const press = () => {
    if (!named || sealed || held) return;
    sound.unlock();
    held = true; heldFor = 0;
    paper.classList.add('holding');
    sound.sfx.penDown();
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const release = () => { if (!held || sealed) return; held = false; sound.scribble(0); paper.classList.remove('holding'); };
  goBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { goBtn.setPointerCapture?.(e.pointerId); } catch { /* fine without */ } press(); });
  goBtn.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press must not open the phone's menu
  goBtn.addEventListener('pointerup', release);
  goBtn.addEventListener('pointercancel', release);
  // Enter (in the name box) or Space (on the sign line) holds the pen down until the key is let go.
  box.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || (e.key === ' ' && e.target === goBtn)) && !e.repeat) { e.preventDefault(); press(); } });
  box.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') release(); });
  box.addEventListener('submit', (e) => e.preventDefault());
  function seal() {
    sealed = true; held = false; raf = 0;
    const eat = (e) => { e.stopPropagation(); e.preventDefault(); };
    document.addEventListener('click', eat, true);
    setTimeout(() => document.removeEventListener('click', eat, true), 1700);
    sound.scribble(0);
    setName(named);
    paper.classList.remove('holding');
    paper.classList.add('signed');
    box.classList.add('sealed');
    sound.sfx.flourish();
    setTimeout(() => sound.sfx.stamp(), 180);
    setTimeout(() => { box.hidden = true; cine.classList.remove('naming'); start(); }, 1500);
  }
  const keep = box.querySelector('#namekeep');
  const closeName = () => { box.hidden = true; cine.classList.remove('naming'); };
  keep.addEventListener('click', () => { sound.sfx.click(); closeName(); });
  const askName = () => {
    keep.hidden = !getName(); // changing a name can be called off; a first name cannot
    sealed = false; named = ''; box.classList.remove('sealed'); paper.classList.remove('signed', 'signing', 'holding');
    cine.classList.add('naming'); box.hidden = false;
    document.fonts.ready.then(typed); // glyph paths need no font, but the field's value may be prefilled
    setTimeout(() => field.focus(), 350);
  };
  cine.querySelector('#signedas').addEventListener('click', () => { sound.unlock(); sound.sfx.click(); askName(); });
  cine.querySelector('#go').addEventListener('click', () => {
    sound.unlock();
    if (!getName()) { sound.sfx.click(); askName(); return; }
    start();
  });
  let started = false;
  function start() {
    if (started) return; // a second tap (or the click a long sign leaves behind) must not start the game twice
    started = true;
    sound.stopVoice();
    sound.sfx.whoosh();
    timers.forEach(clearTimeout);
    stars.warp(0.05);
    cine.classList.add('leaving');
    setTimeout(() => { stars.stop(); sound.sfx.hit(); sound.playAmbient(); onPlay(); }, 950);
  }
  if (direct) sound.playAmbient();
}
