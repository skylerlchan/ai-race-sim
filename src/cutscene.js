// The cutscene player: a short animated film drawn live on a canvas, cut to the narrator's word timings.
// A film (src/films/<id>.js) is a list of shots. Each shot draws itself from its own clock, every frame,
// and can fire explosions, sparks, shake, flashes and glitches through the kit below.
// Timeline: a cold open (film.pre seconds, no narrator), the narration (story times), then a tail
// where the scenario title slams in.
import * as sound from './sound.js';

export const FW = 1600, FH = 680; // the film's own units: a 2.35:1 frame

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// lines: subtitles; at: when each line starts (s, from narrator start); dur: narration length.
// skippable: false on a first viewing. onEnd(skipped) runs once.
export function playCutscene(film, { lines, at, dur, voiceKey, kicker, title, skippable, skipLabel = 'Skip', firstLabel = '', onEnd }) {
  const pre = film.pre ?? 1.5, tail = film.tail ?? 3;
  const N = { pre, line: at.map((x) => x + pre), end: pre + dur, total: pre + dur + tail };
  const { shots, cues = [] } = film.build(N);
  const el = document.createElement('div');
  el.className = 'film';
  el.innerHTML = `<div class="frame"><canvas></canvas><i class="grain"></i><i class="vignette"></i><i class="bars"></i>
      <div class="titlecard"><small>${esc(kicker)}</small><h2>${esc(title)}</h2></div></div>
    <small class="when">${esc(kicker)}</small>
    <p class="sub"></p>
    ${skippable ? `<button class="storyskip">${esc(skipLabel)} <span aria-hidden="true">&rsaquo;&rsaquo;</span></button>` : firstLabel ? `<small class="first">${esc(firstLabel)}</small>` : ''}
    <i class="bar" style="--d:${N.total}s"></i>`;
  document.body.appendChild(el);
  const canvas = el.querySelector('canvas');
  const c = canvas.getContext('2d');
  const sub = el.querySelector('.sub');

  const size = () => {
    const r = canvas.getBoundingClientRect();
    const d = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.max(320, Math.round(r.width * d));
    canvas.height = Math.max(136, Math.round(r.height * d));
  };
  size();
  addEventListener('resize', size);

  // ---------- the kit a shot draws with ----------
  let parts = [], trauma = 0, flashA = 0, flashC = '#fff', glitchT = 0, glitchA = 0, onceSet = new Set();
  const k = {
    W: FW, H: FH, t: 0, lt: 0, dt: 0, N,
    shake: (a) => { trauma = Math.min(1.4, trauma + a); },
    flash: (color = '#fff', a = 1) => { flashC = color; flashA = Math.max(flashA, a); },
    glitch: (a = 1, secs = 0.3) => { glitchA = Math.max(glitchA, a); glitchT = Math.max(glitchT, secs); },
    sfx: (name) => sound.sfx[name]?.(),
    once: (key, fn) => { if (!onceSet.has(key)) { onceSet.add(key); fn(); } },
    // one particle. kind: spark (streak), ember (glow dot), debris (spinning shard), smoke (soft puff), rect (paper, card)
    emit: (p) => { if (parts.length < 1400) parts.push({ vx: 0, vy: 0, g: 0, drag: 0, life: 1, size: 3, color: '#fff', kind: 'ember', rot: 0, vr: 0, age: 0, ...p }); },
    burst: (x, y, n, { speed = 600, spread = Math.PI * 2, dir = 0, ...o } = {}) => {
      for (let i = 0; i < n; i++) {
        const a = dir + (Math.random() - 0.5) * spread, v = speed * (0.25 + Math.random() * 0.75);
        k.emit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, life: 0.6 + Math.random() * (o.life ?? 1.2), ...o, size: (o.size ?? 3) * (0.5 + Math.random()) });
      }
    },
    // an explosion: flash, fireball, sparks, debris and smoke
    explode: (x, y, s = 1, { color = '#ffb347', sound: snd = 'boom' } = {}) => {
      k.burst(x, y, 70 * s, { kind: 'spark', speed: 900 * s, color: '#ffe6a8', life: 0.7, size: 2.2, drag: 1.6, g: 300 });
      k.burst(x, y, 26 * s, { kind: 'debris', speed: 650 * s, color: '#2a2f3a', life: 1.6, size: 10 * s, g: 900, drag: 0.5 });
      k.burst(x, y, 30 * s, { kind: 'smoke', speed: 160 * s, color: '#3a2c28', life: 2.4, size: 60 * s, drag: 1.2, g: -40 });
      k.burst(x, y, 18 * s, { kind: 'ember', speed: 300 * s, color, life: 0.8, size: 26 * s, drag: 2.5 });
      k.shake(0.8 * s); k.flash('#ffd9a0', 0.7 * s);
      if (snd) k.sfx(snd);
    },
  };

  const drawParts = (dt) => {
    for (const p of parts) {
      p.age += dt;
      p.vx *= 1 - Math.min(1, p.drag * dt); p.vy *= 1 - Math.min(1, p.drag * dt);
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    parts = parts.filter((p) => p.age < p.life);
    for (const p of parts) {
      const f = 1 - p.age / p.life;
      c.save();
      if (p.kind === 'spark') {
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = p.color; c.globalAlpha = f; c.lineWidth = p.size; c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke();
      } else if (p.kind === 'ember') {
        c.globalCompositeOperation = 'lighter';
        const r = p.size * (0.4 + f * 0.6);
        const gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, p.color); gr.addColorStop(1, 'transparent');
        c.globalAlpha = f; c.fillStyle = gr; c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      } else if (p.kind === 'smoke') {
        const r = p.size * (1.6 - f * 0.6);
        const gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, p.color); gr.addColorStop(1, 'transparent');
        c.globalAlpha = f * 0.55; c.fillStyle = gr; c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      } else { // debris, rect
        c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, f * 2); c.fillStyle = p.color;
        if (p.kind === 'rect') { c.fillRect(-p.size, -p.size * 0.7, p.size * 2, p.size * 1.4); if (p.line) { c.fillStyle = p.line; for (let i = 0; i < 3; i++) c.fillRect(-p.size * 0.7, -p.size * 0.4 + i * p.size * 0.35, p.size * 1.4, p.size * 0.09); } }
        else { c.beginPath(); c.moveTo(-p.size, -p.size * 0.4); c.lineTo(p.size * 0.7, -p.size * 0.8); c.lineTo(p.size * 0.5, p.size * 0.6); c.closePath(); c.fill(); }
      }
      c.restore();
    }
  };

  const postGlitch = () => {
    const w = canvas.width, h = canvas.height;
    const n = 3 + Math.floor(glitchA * 9);
    for (let i = 0; i < n; i++) {
      const y = Math.random() * h, sh = 4 + Math.random() * h * 0.08, dx = (Math.random() - 0.5) * w * 0.08 * glitchA;
      c.drawImage(canvas, 0, y, w, sh, dx, y, w, sh);
    }
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = 0.35 * glitchA;
    c.fillStyle = Math.random() < 0.5 ? '#ff2a4a' : '#21e6ff';
    c.fillRect(0, Math.random() * h, w, 2 + Math.random() * 30);
    c.restore();
  };

  // ---------- the clock ----------
  let raf = 0, last = performance.now(), start = last, shotI = -1, lineI = -1, cueI = 0, done = false, titled = false;
  const sortedCues = [...cues].sort((a, b) => a[0] - b[0]);
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - start) / 1000;
    k.t = t; k.dt = dt;
    while (cueI < sortedCues.length && sortedCues[cueI][0] <= t) sortedCues[cueI++][1](k);
    let si = 0;
    for (let i = 0; i < shots.length; i++) if (shots[i].start <= t) si = i;
    if (si !== shotI) { shotI = si; parts = []; if (shots[si].cut !== false && si > 0) k.flash('#000', 1); }
    const shot = shots[si];
    k.lt = t - shot.start;
    k.len = (shots[si + 1]?.start ?? N.total) - shot.start;
    // subtitles
    let li = -1;
    N.line.forEach((x, i) => { if (t >= x) li = i; });
    if (t >= N.end + 0.4) li = -2;
    if (li !== lineI) { lineI = li; sub.textContent = li >= 0 ? lines[li] : ''; sub.classList.remove('in'); void sub.offsetWidth; if (li >= 0) sub.classList.add('in'); }
    if (!titled && t >= N.end + 0.35) { titled = true; el.classList.add('titled'); sound.sfx.slam(); }

    // Cover the frame: on a wide screen the frame has the film's own shape; on a phone it is taller, so the film is cropped at the sides, not squashed.
    const sc = Math.max(canvas.width / FW, canvas.height / FH), sx = sc, sy = sc;
    const ox = (canvas.width - FW * sc) / 2, oy = (canvas.height - FH * sc) / 2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height);
    trauma = Math.max(0, trauma - dt * 1.3);
    const sh = trauma * trauma * 26;
    c.setTransform(sx, 0, 0, sy, ox + (Math.random() - 0.5) * sh * sx, oy + (Math.random() - 0.5) * sh * sy);
    c.save();
    shot.draw(c, k.lt, k);
    drawParts(dt);
    c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (glitchT > 0) { glitchT -= dt; postGlitch(); if (glitchT <= 0) glitchA = 0; }
    if (flashA > 0.01) { c.globalAlpha = Math.min(1, flashA); c.fillStyle = flashC; c.fillRect(0, 0, canvas.width, canvas.height); c.globalAlpha = 1; flashA *= Math.pow(0.02, dt * (flashC === '#000' ? 9 : 2.2)); }
    if (t >= N.total) return finish(false);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame((now) => { last = start = now; frame(now); });
  if (voiceKey) setTimeout(() => { if (!done) sound.say(voiceKey, lines.join(' ')); }, pre * 1000);

  function finish(skipped) {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    removeEventListener('resize', size);
    removeEventListener('keydown', key, true);
    if (skipped) sound.stopVoice();
    el.classList.add('out');
    setTimeout(() => el.remove(), 450);
    onEnd?.(skipped);
  }
  // While a film runs it owns the keyboard: a first viewing ignores every key; otherwise Escape, Space or Enter skips.
  function key(e) {
    e.stopPropagation(); e.preventDefault();
    if (skippable && ['Escape', ' ', 'Enter'].includes(e.key)) { sound.sfx.click(); finish(true); }
  }
  addEventListener('keydown', key, true);
  el.querySelector('.storyskip')?.addEventListener('click', () => { sound.sfx.click(); finish(true); });
  return { stop: () => finish(true) };
}
