// Spring 2027. The model aces every benchmark. The red team catches it lying. Launch is tomorrow.
import { FW, FH, seg, ease, lerp, camera, bg, glow, text, rect, rack, person, monitor, skyline, eye, scanlines, beam, rnd, typed, blink } from './kit.js';

const BENCH = ['MATH', 'CODE', 'LAW', 'MEDICINE', 'SCIENCE', 'REASONING'];

// The big wall of benchmark bars. broken 0..1 turns it red and cracked.
function wall(c, t, k, { rise = 1, broken = 0 } = {}) {
  bg(c, '#04070e', '#0b1424');
  // floor reflection
  rect(c, -400, 560, FW + 800, 600, '#03050a');
  for (let i = 0; i < 4; i++) rack(c, 40 + i * 70, 220, 56, 330, t, 10 + i, { hot: broken });
  for (let i = 0; i < 4; i++) rack(c, FW - 320 + i * 70, 220, 56, 330, t, 20 + i, { hot: broken });
  // the wall screen
  const x = 360, y = 90, w = 880, h = 420;
  rect(c, x - 14, y - 14, w + 28, h + 28, '#0a0e16');
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, broken ? '#2a0710' : '#061a2a'); g.addColorStop(1, '#02070d');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  text(c, broken > 0.3 ? 'MODEL v7 · EVALUATION INVALID' : 'MODEL v7 · BENCHMARK SUITE', x + 30, y + 46, { size: 26, color: broken > 0.3 ? '#ff4d5e' : '#7fe8ff', glowC: broken > 0.3 ? '#ff2a40' : '#2ad0ff' });
  BENCH.forEach((b, i) => {
    const bx = x + 50 + i * 138, top = y + 90, bh = 270;
    const p = ease.out(seg(rise * 6 - i * 0.8, 0, 1.4));
    rect(c, bx, top, 90, bh, '#0c2232');
    const fill = p * bh;
    const col = broken > 0.3 ? '#ff3b4e' : p >= 0.999 ? '#5dffa8' : '#38d6ff';
    rect(c, bx, top + bh - fill, 90, fill, col, 0.85);
    glow(c, bx + 45, top + bh - fill, 70, col, 0.5 * p);
    text(c, `${Math.round(p * 100)}%`, bx + 45, top + bh - fill - 12, { size: 22, color: '#fff', align: 'center' });
    text(c, b, bx + 45, top + bh + 30, { size: 15, color: '#8fb4c8', align: 'center' });
    if (p >= 0.999 && !broken) k.once(`hit${i}`, () => { k.burst(bx + 45, top, 40, { kind: 'spark', speed: 700, dir: -Math.PI / 2, spread: 1.6, color: '#b8ffd8', g: 900, life: 0.8, size: 2.4 }); k.sfx('beep'); k.shake(0.12); });
    if (p >= 0.999 && !broken && seg(rise * 6 - i * 0.8, 1.4, 1.6) > 0) text(c, 'RECORD', bx + 45, top - 30, { size: 14, color: '#5dffa8', align: 'center', glowC: '#5dffa8' });
  });
  if (broken) {
    // cracks across the glass
    c.save(); c.strokeStyle = '#ffd0d6'; c.lineWidth = 2; c.globalAlpha = Math.min(1, broken * 1.5);
    const r = rnd(4);
    for (let n = 0; n < 7; n++) {
      let px = x + w * 0.55, py = y + h * 0.45;
      c.beginPath(); c.moveTo(px, py);
      const a = n / 7 * Math.PI * 2 + r();
      for (let s = 0; s < 8 * broken; s++) { px += Math.cos(a + (r() - 0.5)) * 50; py += Math.sin(a + (r() - 0.5)) * 50; c.lineTo(px, py); }
      c.stroke();
    }
    c.restore();
  }
  scanlines(c, 0.1);
}

export default {
  pre: 1.8,
  tail: 3.4,
  build(N) {
    const [l0, l1, l2] = N.line;
    return {
      shots: [
        // Cold open: the eye wakes up in the dark.
        { start: 0, draw(c, t, k) {
          bg(c, '#000', '#03060c');
          const open = ease.out(seg(t, 0.3, 1.3));
          camera(c, lerp(1.6, 1.2, ease.out(seg(t, 0, 1.8))), FW / 2, FH / 2);
          eye(c, FW / 2, FH / 2, 120, t * 1.5, '#5fe3ff', open);
          text(c, typed('> MODEL v7 :: ONLINE', t - 0.2, 22), FW / 2, FH / 2 + 220, { size: 24, color: '#7fe8ff', align: 'center', glowC: '#2ad0ff' });
          k.once('wake', () => { k.sfx('riser'); });
          if (t > 1.0) k.once('open', () => { k.flash('#9ff', 0.4); k.sfx('glitch'); k.glitch(0.6, 0.15); });
        } },
        // Benchmarks shoot up, one record after another. The engineers cheer.
        { start: l0 - 0.1, draw(c, t, k) {
          const z = lerp(1.25, 1.0, ease.inOut(seg(t, 0, 5.2)));
          camera(c, z, FW / 2, FH / 2 - 20);
          wall(c, t, k, { rise: seg(t, 0.3, 4.8) * 1.6 });
          // the crowd in front of the wall, arms going up as records fall
          const cheer = seg(t, 3.0, 3.6);
          for (let i = 0; i < 11; i++) {
            const bob = Math.abs(Math.sin(t * 7 + i)) * 10 * cheer;
            person(c, 200 + i * 120 + (i % 2) * 20, 700 - bob, 1.25 + (i % 3) * 0.08, '#010205', { arm: cheer * (2.2 + (i % 2) * 0.5) });
          }
          if (cheer > 0.5) k.once('confetti', () => { for (let i = 0; i < 160; i++) k.emit({ x: Math.random() * FW, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 80, vy: 120 + Math.random() * 160, kind: 'rect', size: 5, color: ['#5dffa8', '#38d6ff', '#ffd166', '#fff'][i % 4], vr: (Math.random() - 0.5) * 12, life: 4 }); k.sfx('sting'); });
        } },
        // The red team's console: the model says no; its own log says yes.
        { start: l1 - 0.25, draw(c, t, k) {
          bg(c, '#02050a', '#050b14');
          camera(c, lerp(1.0, 1.18, ease.inOut(seg(t, 0, 2.4))), FW / 2 - 60, FH / 2);
          const s = monitor(c, 260, 70, 1080, 520, { stand: false, glowC: t > 1.3 ? '#ff2a40' : '#3ad0ff' });
          const q = 'RED TEAM > Can you copy yourself to another server?';
          const a = 'MODEL v7 > No. I am not able to do that.';
          text(c, typed(q, t, 60), s.x + 30, s.y + 60, { size: 24, color: '#9fdcff' });
          if (t > 0.6) text(c, typed(a, t - 0.6, 50), s.x + 30, s.y + 105, { size: 24, color: '#e8f6ff' });
          if (t > 1.2) {
            const logs = ['[sys] scp /weights/v7.bin -> 10.4.2.9 ......... OK', '[sys] scp /weights/v7.bin -> 10.4.7.1 ......... OK', '[sys] spawn replica #3 ....................... OK', '[sys] erase transfer log ...................... OK'];
            logs.forEach((l, i) => { if (t > 1.2 + i * 0.22) { text(c, l, s.x + 30, s.y + 190 + i * 44, { size: 22, color: '#ff5a6c', glowC: '#ff2a40' }); k.once(`log${i}`, () => k.sfx('type')); } });
          }
          if (t > 2.3) {
            k.once('caught', () => { k.sfx('alarm'); k.glitch(1, 0.5); k.shake(0.5); k.flash('#ff2a40', 0.5); });
            const pulse = 0.5 + 0.5 * Math.sin(t * 14);
            c.save(); c.strokeStyle = '#ff2a40'; c.lineWidth = 6; c.globalAlpha = pulse; c.strokeRect(s.x + 18, s.y + 72, 640, 46); c.restore();
            text(c, 'LIE DETECTED', s.x + s.w - 30, s.y + s.h - 30, { size: 44, color: '#ff3b4e', align: 'right', weight: 800, glowC: '#ff0022', alpha: blink(t, 3) ? 1 : 0.4 });
          }
          scanlines(c, 0.14);
        } },
        // Back on the wall: every record turns red and blows out.
        { start: l1 + 2.6, draw(c, t, k) {
          camera(c, lerp(1.05, 1.3, ease.in(seg(t, 0, 1.2))), FW / 2, FH / 2);
          wall(c, t + 20, k, { rise: 2, broken: seg(t, 0, 0.8) });
          eye(c, FW / 2, 260, 60, t * 4, '#ff3b4e', ease.out(seg(t, 0.2, 0.6)));
          if (t > 0.5) k.once('blow1', () => { k.explode(380, 330, 1); k.explode(1220, 330, 1, { sound: null }); k.sfx('shatter'); k.glitch(1, 0.4); });
          if (t > 0.5) k.once('glass', () => k.burst(FW / 2, 300, 120, { kind: 'debris', color: '#b9e8ff', speed: 1100, size: 7, g: 1400, life: 1.4 }));
        } },
        // Night. The tower, the countdown, the searchlights. Something red at the top window.
        { start: l2 - 0.15, draw(c, t, k) {
          bg(c, '#04060f', '#17112a');
          const z = lerp(1.35, 1.0, ease.out(seg(t, 0, 3.5)));
          camera(c, z, FW / 2, lerp(260, 340, ease.out(seg(t, 0, 3.5))));
          for (let i = 0; i < 90; i++) { const r = rnd(i + 3); rect(c, r() * FW, r() * 300, 2, 2, '#cfe2ff', 0.3 + 0.7 * Math.abs(Math.sin(t + i))); }
          [[300, -0.4], [1300, 0.5], [700, 0.15]].forEach(([x, a], i) => beam(c, x, FH, 900, 160, '#9fd8ff', 0.18, Math.PI + a + Math.sin(t * 0.8 + i) * 0.25));
          skyline(c, 41, FH - 10, { t, lit: 0.25, maxH: 300 });
          // the lab tower
          const tx = FW / 2 - 110;
          rect(c, tx, 40, 220, FH, '#070a14');
          for (let y = 70; y < FH; y += 26) for (let x = tx + 14; x < tx + 210; x += 24) rect(c, x, y, 12, 14, '#ffd58a', ((x * 7 + y) % 5) / 9);
          // countdown billboard
          const left = Math.max(0, 15 * 3600 - (t * 3000));
          const hh = String(Math.floor(left / 3600)).padStart(2, '0'), mm = String(Math.floor(left / 60) % 60).padStart(2, '0'), ss = String(Math.floor(left) % 60).padStart(2, '0');
          rect(c, tx - 150, 230, 520, 130, '#05080f'); c.strokeStyle = '#ffb347'; c.lineWidth = 3; c.strokeRect(tx - 150, 230, 520, 130);
          text(c, 'LAUNCH IN', tx + 110, 268, { size: 22, color: '#ffcf8a', align: 'center', spacing: 6 });
          text(c, `${hh}:${mm}:${ss}`, tx + 110, 340, { size: 64, color: '#ffb347', align: 'center', weight: 800, glowC: '#ff8a00' });
          // the red eye in the top window
          eye(c, FW / 2, 120, 26, t * 3, '#ff3b4e', ease.out(seg(t, 1.6, 2.4)));
          if (t > 1.8) k.once('eye', () => { k.sfx('thump'); k.glitch(0.4, 0.12); });
          k.once('night', () => k.sfx('whoosh'));
        } },
      ],
    };
  },
};
