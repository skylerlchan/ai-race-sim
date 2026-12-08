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
  // signing: the nib touches paper, then the last stroke lifts off with a bright little chord
  penDown: () => { noise({ dur: 0.05, gain: 0.12, freq: 2600, q: 1.2 }); tone({ freq: 180, to: 120, dur: 0.06, gain: 0.08 }); },
  // ---- cutscene effects ----
  boom: () => { tone({ freq: 90, to: 22, dur: 1.8, gain: 0.55 }); noise({ dur: 1.4, gain: 0.4, freq: 160, q: 0.3 }); noise({ dur: 0.6, gain: 0.18, freq: 2600, q: 0.4 }); },
  glitch: () => { for (let i = 0; i < 6; i++) tone({ freq: 200 + Math.random() * 1800, dur: 0.04, gain: 0.07, delay: i * 0.035, type: 'square' }); noise({ dur: 0.22, gain: 0.12, freq: 3500, q: 0.4 }); },
  beep: () => tone({ freq: 1320, dur: 0.07, gain: 0.07, type: 'square' }),
  type: () => noise({ dur: 0.025, gain: 0.06, freq: 4200, q: 1.5 }),
  riser: () => { tone({ freq: 110, to: 880, dur: 1.6, gain: 0.08, type: 'sawtooth', attack: 1.2 }); noise({ dur: 1.6, gain: 0.08, freq: 2400, q: 0.5 }); },
  shatter: () => { for (let i = 0; i < 9; i++) tone({ freq: 2200 + Math.random() * 3200, dur: 0.18 + Math.random() * 0.3, gain: 0.05, delay: Math.random() * 0.18, type: 'triangle' }); noise({ dur: 0.5, gain: 0.22, freq: 6000, q: 0.5 }); },
  siren: () => { for (let i = 0; i < 4; i++) tone({ freq: 760, to: 520, dur: 0.38, gain: 0.08, delay: i * 0.4, type: 'square' }); },
  thump: () => { tone({ freq: 62, to: 38, dur: 0.22, gain: 0.4 }); },
  spark: () => noise({ dur: 0.12, gain: 0.12, freq: 6500, q: 0.8 }),
  rumble: () => { tone({ freq: 42, to: 30, dur: 2.6, gain: 0.3, attack: 0.4 }); noise({ dur: 2.6, gain: 0.16, freq: 90, q: 0.3 }); },
  camera: () => { noise({ dur: 0.05, gain: 0.14, freq: 5000, q: 0.6 }); tone({ freq: 2400, to: 1800, dur: 0.08, gain: 0.04, delay: 0.03 }); },
  slam: () => { tone({ freq: 70, to: 30, dur: 1.1, gain: 0.5 }); noise({ dur: 0.5, gain: 0.25, freq: 300, q: 0.4 }); tone({ freq: 196, to: 196, dur: 1.4, gain: 0.06, type: 'sawtooth', delay: 0.02 }); },
  flourish: () => { noise({ dur: 0.22, gain: 0.14, freq: 4200, q: 0.8 }); [659.3, 830.6, 987.8, 1318.5].forEach((f, i) => tone({ freq: f, dur: 0.9, gain: 0.07, delay: 0.08 + i * 0.06, type: 'triangle' })); },
};

// The pen scratching on paper while a signature is held. level 0..1 follows pen speed, pitch 0..1 the stroke's height.
let scratch = null;
export function scribble(level, pitch = 0.5) {
  if (!ensure() || !on) return;
  if (!scratch) {
    if (!level) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0, b = 0; i < len; i++) { b = 0.6 * b + 0.4 * (Math.random() * 2 - 1); d[i] = b * (Math.random() < 0.004 ? 3 : 1); } // paper grain with the odd fibre snag
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 1.1; bp.frequency.value = 3000;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(bp).connect(g).connect(master);
    src.start();
    scratch = { src, bp, g };
  }
  const t = ctx.currentTime;
  scratch.g.gain.setTargetAtTime(level ? 0.05 + 0.2 * level : 0, t, level ? 0.02 : 0.05);
  scratch.bp.frequency.setTargetAtTime(2200 + 2400 * (1 - pitch) + 1200 * level, t, 0.03);
}

// ---------- voice ----------
// Voices that play on top of each other, for the news montage.
let layers = [];
export function layer(key, { rate = 1, volume = 1 } = {}) {
  if (!on) return;
  const a = new Audio(`audio/${key}.mp3?v=12`);
  a.playbackRate = rate;
  a.volume = volume;
  layers.push(a);
  a.addEventListener('ended', () => { layers = layers.filter((x) => x !== a); });
  if (musicBus) musicBus.gain.setTargetAtTime(0.4, ctx.currentTime, 0.1);
  a.play().catch(() => {});
  return a;
}

export function stopVoice() {
  layers.forEach((a) => a.pause()); layers = [];
  if (musicBus && ctx) musicBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.4);
  if (currentVoice) { currentVoice.pause(); currentVoice = null; }
}

export function say(key, text) {
  stopVoice();
  if (!on) return;
  const a = new Audio(`audio/${key}.mp3?v=12`);
  a.volume = 1;
  currentVoice = a;
  // lower the music while someone is speaking
  if (musicBus) {
    musicBus.gain.setTargetAtTime(0.4, ctx.currentTime, 0.1);
    a.addEventListener('ended', () => { if (currentVoice === a || !currentVoice) musicBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.5); });
  }
  a.play().catch(() => { // no recording, no voice: never the browser's built-in one
    if (currentVoice !== a) return;
    currentVoice = null;
    if (musicBus) musicBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.5);
  });
}

// ---------- music ----------
// An original score, synthesized live. An opening theme for the title sequence, then an adaptive
// loop that follows the risks, the AI's alignment and the scene (see setMood below).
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
export const INTRO = { welcome: 0.6, news: 3.4, crisis: 22.0, question: 22.0, title: 26.4, menu: 29.6 };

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

// ---------- the adaptive score ----------
// One loop that follows the game. main.js calls setMood() after every move.
//   intensity 0..1: how close the world is to breaking (the worst risk level, plus AI level). Faster tempo, more layers, drums.
//   alignment 0..1: how safe the AI is (AI risk level). Aligned is major and bright. Misaligned is minor, with a sour half step.
//   scene: build | dilemma (thin, a ticking clock) | crisis (war drums) | good / bad (an ending).
// Everything glides at bar lines, so the music never jumps mid-phrase.
const mood = { intensity: 0.2, alignment: 0.7, scene: 'build' };
const live = { intensity: 0.2, alignment: 0.7 };
let noiseBuf = null;

// Chords as MIDI notes, root first. Three harmonic worlds in D.
const PROG = {
  bright: [[38, 50, 54, 57, 64], [45, 49, 52, 57, 64], [47, 50, 54, 59, 66], [43, 50, 55, 59, 62]], // D  A  Bm  G (I V vi IV)
  minor: [[38, 50, 53, 57, 62], [34, 46, 50, 53, 58], [41, 48, 53, 57, 60], [36, 48, 52, 55, 60]], // Dm Bb F  C (i VI III VII)
  dark: [[38, 50, 53, 57, 62], [39, 51, 55, 58, 63], [38, 50, 53, 56, 62], [45, 49, 52, 55, 58]], // Dm Eb Ddim A7b9 (Phrygian)
};
const BELL = [74, 76, 78, 81, 83, 86];

export function setMood(m) {
  const scene = m.scene ?? mood.scene;
  const sceneChanged = scene !== mood.scene;
  Object.assign(mood, m);
  if (!score && scene !== 'good' && scene !== 'bad') return;
  if (sceneChanged && (scene === 'good' || scene === 'bad')) return playEnding(scene);
  if (sceneChanged && ctx) {
    // pull the volume back on a quiet scene, push it on a crisis
    const v = scene === 'dilemma' ? 0.75 : scene === 'crisis' ? 1.15 : 1;
    if (score) score.gain.setTargetAtTime(v, ctx.currentTime, 0.6);
    if (scene === 'crisis') impact();
  }
}

function hit({ t0, dur = 0.08, gain = 0.1, type = 'highpass', freq = 7000, q = 0.7, rise = false }) {
  if (!score) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  if (rise) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + dur); g.gain.setTargetAtTime(0, t0 + dur, 0.02); }
  else { g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); }
  src.loop = true;
  src.connect(f).connect(g).connect(score);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + dur + 0.05);
}

function kick(t0, gain = 0.5, low = 40) {
  if (!score) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(140, t0);
  o.frequency.exponentialRampToValueAtTime(low, t0 + 0.18);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
  o.connect(g).connect(score);
  o.start(t0);
  o.stop(t0 + 0.5);
}

function tom(t0, gain = 0.4, f0 = 110) {
  if (!score) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t0 + 0.4);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.7);
  o.connect(g).connect(score);
  o.start(t0);
  o.stop(t0 + 0.75);
  hit({ t0, dur: 0.12, gain: gain * 0.4, type: 'bandpass', freq: 300, q: 0.8 });
}

// A low boom and a reversed swell: the moment a crisis lands.
function impact() {
  if (!score) return;
  const t = ctx.currentTime + 0.02;
  kick(t, 0.9, 30);
  tom(t + 0.01, 0.6, 70);
  [26, 38, 39].forEach((m) => voice({ m, t0: t, dur: 1.2, gain: 0.07, attack: 0.01, release: 3, cutoff: 900, sweep: 200 }));
}

function playEnding(kind) {
  stopMusic(1.5);
  if (!ensureMusic() || !on) return;
  setTimeout(() => {
    if (!on) return;
    newScore();
    const t = ctx.currentTime + 0.1;
    if (kind === 'good') {
      // the slow resolution: IV, then a long, open D major
      [43, 55, 59, 62, 67, 71].forEach((m) => voice({ m, t0: t, dur: 2.6, type: 'triangle', gain: m < 50 ? 0.07 : 0.03, attack: 1.2, release: 2, cutoff: 1600 }));
      [38, 50, 54, 57, 62, 66, 69, 74].forEach((m) => voice({ m, t0: t + 3, dur: 7, type: 'triangle', gain: m < 50 ? 0.08 : 0.03, attack: 1.6, release: 5, cutoff: 1200, sweep: 3200 }));
      [74, 78, 81, 86, 90].forEach((m, i) => voice({ m, t0: t + 3.6 + i * 0.45, dur: 0.2, type: 'sine', gain: 0.04, attack: 0.01, release: 3, detune: 3 }));
    } else {
      // the collapse: a falling minor cluster over a low pulse that slows and stops
      [26, 38, 39, 45, 51].forEach((m) => voice({ m, t0: t, dur: 6, gain: 0.04, attack: 0.3, release: 5, cutoff: 1400, sweep: 120 }));
      for (let i = 0; i < 6; i++) kick(t + i * (0.7 + i * 0.25), 0.55 - i * 0.07, 32);
    }
  }, 900);
}

export function playAmbient() {
  if (!ensureMusic() || !on) return;
  if (mood.scene === 'good' || mood.scene === 'bad') mood.scene = 'build';
  newScore();
  let step = 0;
  let chord = PROG.minor[0];
  let next = ctx.currentTime + 0.15;
  const schedule = () => {
    if (!score) return;
    while (next < ctx.currentTime + 0.25) {
      const scene = mood.scene;
      const crisis = scene === 'crisis';
      const dilemma = scene === 'dilemma';
      const bar = Math.floor(step / 16);
      const s = step % 16;
      if (s === 0) {
        // glide toward the target mood once per bar
        live.intensity += (mood.intensity - live.intensity) * 0.5;
        live.alignment += (mood.alignment - live.alignment) * 0.5;
        const world = live.alignment > 0.62 ? 'bright' : live.alignment > 0.35 ? 'minor' : 'dark';
        chord = (crisis ? PROG.dark : PROG[world])[bar % 4];
      }
      const I = crisis ? Math.max(0.85, live.intensity) : dilemma ? Math.min(0.35, live.intensity) : live.intensity;
      const A = live.alignment;
      const bpm = dilemma ? 72 : 78 + 50 * I + (crisis ? 14 : 0);
      const sixteenth = 60 / bpm / 4;
      const t = next;
      const barLen = sixteenth * 16;
      const bright = 700 + 2600 * I + 900 * A;

      // 1. pad: the chord, held for the bar, brighter as stakes rise
      if (s === 0) {
        chord.slice(1).forEach((m) => voice({ m, t0: t, dur: barLen * 0.9, type: 'sawtooth', gain: 0.018 + 0.012 * A, attack: barLen * 0.35, release: barLen * 0.6, cutoff: bright * 0.6, sweep: bright, detune: 9 }));
        voice({ m: chord[0] - 12, t0: t, dur: barLen * 0.95, type: 'sine', gain: 0.09, attack: 0.3, release: 0.8, detune: 0 });
      }
      // 2. bass pulse: eighths, then sixteenths in a crisis
      if (!dilemma && I > 0.25 && (crisis ? true : s % 2 === 0)) {
        const oct = crisis && s % 4 === 2 ? 12 : 0;
        voice({ m: chord[0] + oct, t0: t, dur: sixteenth * 0.8, type: 'sawtooth', gain: 0.03 + 0.04 * I, attack: 0.005, release: 0.12, cutoff: 300 + 500 * I, detune: 4 });
      }
      // 3. arpeggio: climbs the chord; denser and higher with intensity
      const arpEvery = I > 0.7 ? 1 : I > 0.4 ? 2 : 4;
      if (!dilemma && I > 0.15 && s % arpEvery === 0) {
        const tones = chord.slice(1);
        const m = tones[(s / arpEvery) % tones.length] + (I > 0.55 ? 12 : 0) + (s >= 8 && I > 0.8 ? 12 : 0);
        voice({ m, t0: t, dur: sixteenth * 0.9, type: A > 0.5 ? 'triangle' : 'square', gain: 0.018 + 0.014 * I, attack: 0.004, release: 0.25 + 0.4 * A, cutoff: bright, detune: 3 });
      }
      // 4. drums: kick, then hats, then a backbeat as the risks climb
      if (!dilemma) {
        if (I > 0.35 && (s === 0 || s === 8 || (I > 0.75 && (s === 6 || s === 14)))) kick(t, 0.32 + 0.3 * I);
        if (I > 0.45 && s % (I > 0.7 ? 1 : 2) === 0) hit({ t0: t, dur: 0.035, gain: (s % 4 === 2 ? 0.05 : 0.025) * (0.6 + I) });
        if (I > 0.6 && (s === 4 || s === 12)) { hit({ t0: t, dur: 0.18, gain: 0.12 + 0.1 * I, type: 'bandpass', freq: 1800, q: 0.6 }); voice({ m: 50, t0: t, dur: 0.05, type: 'triangle', gain: 0.03, attack: 0.002, release: 0.1, detune: 0 }); }
      }
      // 5. crisis: war drums on every beat and a brass stab on the sour half step
      if (crisis) {
        if (s % 4 === 0 || s === 14) tom(t, 0.35, s === 14 ? 140 : 95);
        if (s === 0 && bar % 2 === 1) [51, 55, 58].forEach((m) => voice({ m, t0: t, dur: 0.25, type: 'sawtooth', gain: 0.05, attack: 0.01, release: 0.5, cutoff: 2400, detune: 12 }));
      }
      // 6. misaligned: a high, nervous half-step tremolo that grows as AI risk grows
      if (A < 0.45 && I > 0.3 && !dilemma && s % 2 === 0) {
        const m = chord[1] + 24 + (s % 4 === 0 ? 0 : 1);
        voice({ m, t0: t, dur: sixteenth * 1.6, type: 'sawtooth', gain: 0.006 + 0.016 * (0.45 - A) / 0.45 * I, attack: 0.01, release: 0.08, cutoff: 3600, detune: 14 });
      }
      // 7. aligned: glass bells that answer each other, sparse and warm
      if (A > 0.6 && !crisis && (s === 6 || s === 14) && Math.random() < 0.55) {
        voice({ m: BELL[(bar * 2 + s) % BELL.length] - (chord[0] % 12 === 2 ? 0 : 2), t0: t, dur: 0.15, type: 'sine', gain: 0.03 * A, attack: 0.005, release: 2.4, detune: 2 });
      }
      // 8. dilemma: a clock that ticks while you decide, with a slow heartbeat
      if (dilemma) {
        if (s % 4 === 0) hit({ t0: t, dur: 0.03, gain: 0.07, type: 'bandpass', freq: s % 8 === 0 ? 3200 : 2400, q: 8 });
        if (s === 0 || s === 3) kick(t, s ? 0.18 : 0.28, 36);
      }
      // a rising swell into every fourth bar when the stakes are high
      if (s === 8 && bar % 4 === 3 && I > 0.5) hit({ t0: t, dur: barLen / 2, gain: 0.05, type: 'bandpass', freq: 900 + 2000 * I, q: 0.5, rise: true });

      next += sixteenth;
      step++;
    }
  };
  schedule();
  musicTimer = setInterval(schedule, 40);
}
