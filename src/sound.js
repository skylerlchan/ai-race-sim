// All sound is synthesized in the browser. No audio files are needed.
// Voice: if audio/<key>.mp3 exists it is played. Otherwise the browser reads the text aloud.

let ctx = null;
let master = null;
let droneGain = null;
let droneOsc = [];
let on = true;
let currentVoice = null;
let tension = 0;

export const isOn = () => on;

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = on ? 0.8 : 0;
  master.connect(ctx.destination);
  return true;
}

export function unlock() {
  if (!ensure()) return;
  if (ctx.state === 'suspended') ctx.resume();
  startDrone();
}

export function setOn(v) {
  on = v;
  if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05);
  if (!on) { stopVoice(); stopMusic(); }
}

function tone({ freq = 440, to = null, type = 'sine', dur = 0.2, gain = 0.2, delay = 0, attack = 0.01 }) {
  if (!ensure() || !on) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.3, gain = 0.15, delay = 0, freq = 1200, q = 1 }) {
  if (!ensure() || !on) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

// A low room hum that rises in pitch and tension as the AI grows.
function startDrone() {
  if (droneOsc.length) return;
  droneGain = ctx.createGain();
  droneGain.gain.value = 0.0001;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 420;
  droneGain.connect(lp).connect(master);
  for (const [f, type] of [[55, 'sawtooth'], [82.5, 'sine'], [110.6, 'triangle']]) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(droneGain);
    o.start();
    droneOsc.push({ o, base: f });
  }
  droneGain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 2);
}

export function setTension(c) {
  tension = c;
  if (!ctx || !droneOsc.length) return;
  const t = ctx.currentTime;
  for (const { o, base } of droneOsc) o.frequency.setTargetAtTime(base * (1 + 0.5 * c), t, 0.8);
  droneGain.gain.setTargetAtTime(0.04 + 0.07 * c, t, 0.8);
}

export const sfx = {
  hover: () => tone({ freq: 880, dur: 0.05, gain: 0.04, type: 'triangle' }),
  click: () => { tone({ freq: 520, to: 780, dur: 0.09, gain: 0.14, type: 'triangle' }); noise({ dur: 0.04, gain: 0.05, freq: 3000 }); },
  fast: () => { tone({ freq: 180, to: 720, dur: 0.45, gain: 0.16, type: 'sawtooth' }); noise({ dur: 0.5, gain: 0.08, freq: 1800, q: 0.6 }); },
  careful: () => { tone({ freq: 392, dur: 0.5, gain: 0.14 }); tone({ freq: 523.25, dur: 0.6, gain: 0.12, delay: 0.12 }); },
  evolve: () => [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => tone({ freq: f, dur: 0.5, gain: 0.12, delay: i * 0.09, type: 'triangle' })),
  alarm: () => { for (let i = 0; i < 3; i++) tone({ freq: 620, to: 440, dur: 0.22, gain: 0.14, delay: i * 0.28, type: 'square' }); },
  stamp: () => { tone({ freq: 90, to: 40, dur: 0.25, gain: 0.35 }); noise({ dur: 0.12, gain: 0.2, freq: 400, q: 0.5 }); },
  loss: () => { tone({ freq: 220, to: 41, dur: 2.4, gain: 0.25, type: 'sawtooth' }); noise({ dur: 2.2, gain: 0.12, freq: 300, q: 0.4 }); },
  overtaken: () => { tone({ freq: 330, to: 196, dur: 1.2, gain: 0.16, type: 'triangle' }); tone({ freq: 247, to: 147, dur: 1.6, gain: 0.12, delay: 0.4 }); },
  whoosh: () => { noise({ dur: 0.9, gain: 0.16, freq: 700, q: 0.5 }); tone({ freq: 90, to: 320, dur: 0.7, gain: 0.1, type: 'sawtooth' }); },
  sting: () => { [[392, 0], [523, 0.13], [784, 0.26]].forEach(([f, d]) => tone({ freq: f, to: f, dur: d ? 0.14 : 0.14, gain: 0.13, delay: d, type: 'sawtooth' })); tone({ freq: 784, to: 784, dur: 0.5, gain: 0.1, delay: 0.4, type: 'sawtooth' }); },
  cut: () => { noise({ dur: 0.14, gain: 0.22, freq: 5200, q: 0.3 }); tone({ freq: 60, to: 40, dur: 0.18, gain: 0.3 }); },
  hit: () => { tone({ freq: 110, to: 36, dur: 0.9, gain: 0.4 }); noise({ dur: 0.35, gain: 0.18, freq: 260, q: 0.4 }); },
  buy: () => { tone({ freq: 660, to: 990, dur: 0.12, gain: 0.12, type: 'triangle' }); tone({ freq: 1320, dur: 0.25, gain: 0.07, delay: 0.08 }); },
  held: () => [196, 246.9, 293.7, 392, 493.9].forEach((f, i) => tone({ freq: f, dur: 1.8, gain: 0.1, delay: i * 0.16 })),
};

// ---------- voice ----------
// Voices that play on top of each other, for the news montage.
let layers = [];
export function layer(key, { rate = 1, volume = 1 } = {}) {
  if (!on) return;
  const a = new Audio(`audio/${key}.mp3?v=6`);
  a.playbackRate = rate;
  a.volume = volume;
  layers.push(a);
  a.addEventListener('ended', () => { layers = layers.filter((x) => x !== a); });
  if (musicBus) musicBus.gain.setTargetAtTime(0.4, ctx.currentTime, 0.1);
  a.play().catch(() => {});
}

export function stopVoice() {
  layers.forEach((a) => a.pause()); layers = [];
  if (musicBus && ctx) musicBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.4);
  if (currentVoice) { currentVoice.pause(); currentVoice = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

// Blanks in [SQUARE BRACKETS] are never read aloud.
const speakable = (text) => String(text ?? '').replace(/\[[^\]]*\]/g, '').trim();

export function say(key, text) {
  stopVoice();
  if (!on) return;
  const a = new Audio(`audio/${key}.mp3?v=6`);
  a.volume = 1;
  currentVoice = a;
  // lower the music while someone is speaking
  if (musicBus) {
    musicBus.gain.setTargetAtTime(0.4, ctx.currentTime, 0.1);
    a.addEventListener('ended', () => { if (currentVoice === a || !currentVoice) musicBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.5); });
  }
  a.play().catch(() => {
    if (currentVoice !== a) return;
    currentVoice = null;
    const t = speakable(text);
    if (!t || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(t);
    u.rate = 0.98;
    u.pitch = 0.9;
    const voices = speechSynthesis.getVoices();
    const pick = voices.find((v) => /Daniel|Samantha|Google UK English Male|Alex/.test(v.name)) || voices.find((v) => v.lang?.startsWith('en'));
    if (pick) u.voice = pick;
    speechSynthesis.speak(u);
  });
}

// ---------- music ----------
// An original score, synthesized live. An opening theme for the title sequence, then a slow
// ambient loop that speeds up and sours as the AI grows more capable.
let musicBus = null;
let score = null;
let musicTimer = null;
let introTimers = [];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function ensureMusic() {
  if (!ensure()) return false;
  if (musicBus) return true;
  musicBus = ctx.createGain();
  musicBus.gain.value = 0.9;
  musicBus.connect(master);
  const len = Math.floor(ctx.sampleRate * 3.4);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = buf;
  const wet = ctx.createGain();
  wet.gain.value = 0.6;
  musicBus.connect(reverb).connect(wet).connect(master);
  return true;
}

function newScore() {
  stopMusic();
  score = ctx.createGain();
  score.gain.value = 1;
  score.connect(musicBus);
}

export function stopMusic(fade = 0.6) {
  introTimers.forEach(clearTimeout);
  introTimers = [];
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (!score) return;
  const old = score;
  score = null;
  old.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
  setTimeout(() => old.disconnect(), fade * 1000 + 400);
}

function voice({ m, t0, dur, type = 'sawtooth', gain = 0.05, attack = 0.4, release = 1.2, cutoff = 1400, sweep = null, detune = 8 }) {
  if (!score) return;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(cutoff, t0);
  if (sweep) lp.frequency.exponentialRampToValueAtTime(sweep, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + attack);
  g.gain.setValueAtTime(gain, t0 + Math.max(attack, dur));
  g.gain.linearRampToValueAtTime(0, t0 + Math.max(attack, dur) + release);
  lp.connect(g).connect(score);
  for (const d of detune ? [-detune, detune] : [0]) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = hz(m);
    o.detune.value = d;
    o.connect(lp);
    o.start(t0);
    o.stop(t0 + Math.max(attack, dur) + release + 0.1);
  }
}

function drum(t0, gain = 0.5) {
  if (!score) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(120, t0);
  o.frequency.exponentialRampToValueAtTime(34, t0 + 0.7);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
  o.connect(g).connect(score);
  o.start(t0);
  o.stop(t0 + 1.7);
}

// The opening theme. "at" holds the cue times in seconds, so the pictures can follow the music.
export const INTRO = { welcome: 0.6, news: 3.4, crisis: 40.8, question: 41.0, title: 45.4, menu: 48.6 };

export function playIntro() {
  if (!ensureMusic() || !on) return;
  newScore();
  const t = ctx.currentTime + 0.05;
  // a slow rise out of nothing
  voice({ m: 26, t0: t, dur: 4.6, type: 'sine', gain: 0.16, attack: 3.5, release: 1.5, detune: 0 });
  voice({ m: 38, t0: t, dur: 4.8, gain: 0.05, attack: 4.4, release: 0.3, cutoff: 120, sweep: 2600 });
  [81, 86, 93].forEach((m, i) => voice({ m, t0: t + 1 + i * 0.9, dur: 0.2, type: 'sine', gain: 0.04, attack: 0.02, release: 2.2, detune: 3 }));
  // four phrases: D minor, B flat, G minor, A
  const bars = [
    { at: 5.0, chord: [26, 38, 45, 50, 53, 57, 62, 65], tune: [[62, 0, 0.6], [69, 0.75, 0.6], [67, 1.5, 0.3], [65, 1.9, 0.3], [64, 2.3, 0.3], [74, 2.7, 1.2]] },
    { at: 10.4, chord: [22, 34, 41, 46, 50, 53, 58, 62], tune: [[65, 0, 0.6], [70, 0.75, 0.6], [69, 1.5, 0.3], [67, 1.9, 0.3], [65, 2.3, 0.3], [77, 2.7, 1.2]] },
    { at: 15.8, chord: [31, 43, 46, 50, 55, 58, 62], tune: [[70, 0, 0.7], [69, 0.75, 0.3], [67, 1.15, 0.3], [74, 1.5, 0.9], [72, 2.6, 0.5], [70, 3.2, 0.6]] },
    { at: 21.2, chord: [33, 45, 49, 52, 57, 61, 64], tune: [[69, 0, 0.5], [73, 0.6, 0.5], [76, 1.2, 0.5], [81, 1.8, 1.7]] },
  ];
  for (const b of bars) {
    drum(t + b.at, 0.55);
    b.chord.forEach((m) => voice({ m, t0: t + b.at, dur: 4.8, gain: m < 40 ? 0.09 : 0.034, attack: 0.05, release: 1.4, cutoff: 500, sweep: 2600 }));
    b.tune.forEach(([m, d, len]) => {
      voice({ m, t0: t + b.at + d, dur: len, gain: 0.07, attack: 0.04, release: 0.5, cutoff: 2400, detune: 5 });
      voice({ m: m - 12, t0: t + b.at + d, dur: len, type: 'triangle', gain: 0.06, attack: 0.04, release: 0.5, detune: 3 });
    });
  }
  for (let i = 0; i < 6; i++) drum(t + 25.4 + i * 0.17, 0.12 + i * 0.05);
  // the last chord, held
  // the crisis section: a pounding pulse under a rising, sour cluster
  for (let i = 0; i < 12; i++) drum(t + 26.6 + i * 0.7, 0.35 + i * 0.03);
  [38, 39, 44, 45, 51].forEach((m) => voice({ m, t0: t + 26.6, dur: 8.2, gain: 0.03, attack: 6, release: 0.15, cutoff: 300, sweep: 3800 }));
  [62, 63, 68].forEach((m) => voice({ m, t0: t + 30.5, dur: 4.3, gain: 0.022, attack: 3.5, release: 0.15, cutoff: 900, sweep: 4200 }));
  drum(t + 35.0, 0.8);
  [26, 38, 45, 50, 53, 57, 62, 65].forEach((m) => voice({ m, t0: t + 35.0, dur: 4.6, gain: m < 40 ? 0.1 : 0.036, attack: 0.04, release: 4.5, cutoff: 700, sweep: 3200 }));
  // the title lands on a brighter chord
  drum(t + 40.6, 0.75);
  [26, 38, 45, 50, 54, 57, 62, 66, 69, 74, 78].forEach((m) => voice({ m, t0: t + 40.6, dur: 3, gain: m < 40 ? 0.1 : 0.034, attack: 0.04, release: 4.5, cutoff: 800, sweep: 3600 }));
  introTimers.push(setTimeout(() => playAmbient(), 47000));
}

const CHORDS = [[38, 45, 53, 57, 64], [34, 41, 50, 53, 57], [31, 43, 50, 58, 62], [33, 45, 52, 55, 60]];

export function playAmbient() {
  if (!ensureMusic() || !on) return;
  newScore();
  let bar = 0;
  let next = ctx.currentTime + 0.1;
  const schedule = () => {
    if (!score || ctx.currentTime < next - 0.6) return;
    const len = 5.2 / (1 + 0.55 * tension);
    const chord = CHORDS[bar % CHORDS.length];
    chord.forEach((m) => voice({ m, t0: next, dur: len - 0.6, type: 'triangle', gain: 0.03, attack: 1.4, release: 1.6, cutoff: 900 + 1400 * tension, detune: 6 }));
    voice({ m: chord[0] - 12, t0: next, dur: len - 0.4, type: 'sine', gain: 0.1, attack: 0.6, release: 1, detune: 0 });
    if (tension > 0.6) voice({ m: chord[0] + 13, t0: next, dur: len - 1, gain: 0.012 + 0.02 * (tension - 0.6), attack: 2, release: 1, cutoff: 1800 });
    for (let i = 0; i < 8; i++) {
      const at = next + (i * len) / 8;
      if (Math.random() < 0.3 + 0.45 * tension) voice({ m: chord[1 + Math.floor(Math.random() * 4)] + (Math.random() < 0.5 ? 12 : 24), t0: at, dur: 0.12, type: 'triangle', gain: 0.035, attack: 0.008, release: 0.9, detune: 4 });
      if (tension > 0.4 && i % 2 === 0) voice({ m: chord[0], t0: at, dur: 0.1, gain: 0.03 + 0.03 * tension, attack: 0.01, release: 0.25, cutoff: 500 });
    }
    next += len;
    bar++;
  };
  schedule();
  musicTimer = setInterval(schedule, 200);
}
