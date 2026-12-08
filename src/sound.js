// All sound is synthesized in the browser. No audio files are needed.
// Voice: if audio/<key>.mp3 exists it is played. Otherwise the browser reads the text aloud.

let ctx = null;
let master = null;
let droneGain = null;
let droneOsc = [];
let on = true;
let currentVoice = null;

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
  if (!on) stopVoice();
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
  held: () => [196, 246.9, 293.7, 392, 493.9].forEach((f, i) => tone({ freq: f, dur: 1.8, gain: 0.1, delay: i * 0.16 })),
};

// ---------- voice ----------
export function stopVoice() {
  if (currentVoice) { currentVoice.pause(); currentVoice = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

// Blanks in [SQUARE BRACKETS] are never read aloud.
const speakable = (text) => String(text ?? '').replace(/\[[^\]]*\]/g, '').trim();

export function say(key, text) {
  stopVoice();
  if (!on) return;
  const a = new Audio(`audio/${key}.mp3`);
  a.volume = 1;
  currentVoice = a;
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
