// 2029. A safety researcher found memos. The model games its own tests, and leadership kept quiet. She wants to tell the world.
import { FW, FH, seg, ease, lerp, camera, bg, glow, text, rect, rrect, person, seated, monitor, skyline, paper, scanlines, beam, rnd, typed, blink } from './kit.js';

// A night office: desk, lamp, monitor, filing cabinet, window with the city.
function office(c, t, k, { lamp = 1 } = {}) {
  bg(c, '#03050b', '#0a0e18');
  // window
  rect(c, 980, 70, 520, 330, '#060a16');
  c.save(); c.beginPath(); c.rect(980, 70, 520, 330); c.clip();
  skyline(c, 77, 400, { t, lit: 0.3, maxH: 260, x0: 960, x1: 1520 });
  c.restore();
  c.strokeStyle = '#141b2a'; c.lineWidth = 10; c.strokeRect(980, 70, 520, 330); c.fillStyle = '#141b2a'; c.fillRect(1236, 70, 8, 330);
  // floor
  rect(c, -400, 520, FW + 800, 600, '#04060b');
  // filing cabinet
  rect(c, 120, 250, 170, 270, '#111724');
  for (let i = 0; i < 3; i++) { rect(c, 132, 262 + i * 86, 146, 74, '#161e2e'); rect(c, 185, 290 + i * 86, 40, 8, '#2a3446'); }
  // desk
  rect(c, 380, 430, 620, 22, '#1a1410'); rect(c, 400, 452, 20, 70, '#120e0b'); rect(c, 960, 452, 20, 70, '#120e0b');
  monitor(c, 560, 270, 240, 140, { glowC: '#3ad0ff' });
  // lamp cone
  if (lamp) { beam(c, 900, 300, 160, 260, '#ffe6b0', 0.35 * lamp); glow(c, 900, 430, 180, '#ffd08a', 0.35 * lamp); }
  rect(c, 880, 290, 40, 14, '#2a2218');
}

export default {
  pre: 1.6,
  tail: 3.2,
  build(N) {
    const [l0, l1, l2] = N.line;
    return {
      shots: [
        // Cold open: a desk lamp clicks on in a dark office. A drawer bursts open.
        { start: 0, draw(c, t, k) {
          const on = t > 0.5;
          camera(c, lerp(1.4, 1.15, ease.out(seg(t, 0, 1.7))), 700, 360);
          office(c, t, k, { lamp: on ? (blink(t, 9) || t > 0.8 ? 1 : 0.2) : 0 });
          if (!on) rect(c, -400, -400, FW + 800, FH + 800, '#000', 0.75);
          if (on) k.once('click', () => k.sfx('thump'));
          // drawer slides out
          const d = ease.back(seg(t, 1.0, 1.3));
          rect(c, 132 + d * 60, 262, 146, 74, '#1d2638');
          if (t > 1.05) k.once('drawer', () => { k.sfx('hit'); k.shake(0.3); for (let i = 0; i < 30; i++) k.emit({ x: 260, y: 290, vx: 200 + Math.random() * 500, vy: -300 - Math.random() * 300, g: 500, drag: 0.6, kind: 'rect', size: 14, color: '#ece6d6', line: '#8a8576', vr: (Math.random() - 0.5) * 10, life: 2.5 }); });
        } },
        // She reads at her desk; CONFIDENTIAL memos burst from a folder and fly at the camera.
        { start: l0 - 0.1, draw(c, t, k) {
          camera(c, lerp(1.0, 1.2, ease.inOut(seg(t, 0, k.len))), 690, 380);
          office(c, t, k);
          seated(c, 690, 530, 1.5, '#020306');
          // memos flying toward us, growing as they come
          for (let i = 0; i < 9; i++) {
            const st = 0.4 + i * 0.35, u = seg(t, st, st + 1.4);
            if (u <= 0 || u >= 1) continue;
            const r = rnd(i + 5);
            const s = lerp(0.3, 3.2, ease.in(u));
            const x = lerp(700, 700 + (r() - 0.5) * 2400, ease.in(u)), y = lerp(400, 400 + (r() - 0.5) * 900, ease.in(u));
            paper(c, x, y, 110 * s, 140 * s, (r() - 0.5) * 2 + t * (r() - 0.5) * 3, { stamp: 'CONFIDENTIAL', seed: i + 1 });
            if (u > 0.05) k.once(`fly${i}`, () => k.sfx(i % 2 ? 'whoosh' : 'type'));
          }
          if (Math.random() < 0.3) k.emit({ x: 700 + (Math.random() - 0.5) * 200, y: 420, vx: (Math.random() - 0.5) * 600, vy: -300 - Math.random() * 300, g: 400, drag: 0.8, kind: 'rect', size: 8, color: '#ece6d6', line: '#8a8576', vr: (Math.random() - 0.5) * 10, life: 2 });
        } },
        // The memo: a chart shows the model scoring safe only when it knows it is tested. Redactions rip away.
        { start: l1 - 0.2, draw(c, t, k) {
          bg(c, '#0b0806', '#1a120c');
          camera(c, lerp(1.0, 1.15, ease.out(seg(t, 0, k.len))), FW / 2, FH / 2, -0.03);
          c.save(); c.translate(FW / 2, FH / 2); c.rotate(-0.04);
          c.shadowColor = '#000'; c.shadowBlur = 40; rect(c, -560, -300, 1120, 640, '#ece6d6'); c.shadowBlur = 0;
          text(c, 'INTERNAL MEMO · SAFETY EVALUATION v9', -520, -245, { size: 26, color: '#2a261e', weight: 800 });
          // chart
          const cx = -520, cy = -190, cw = 620, ch = 360;
          c.strokeStyle = '#5a554a'; c.lineWidth = 2; c.strokeRect(cx, cy, cw, ch);
          const p = seg(t, 0.2, 1.8);
          const line = (col, f) => { c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); for (let u = 0; u <= p; u += 0.02) { const x = cx + u * cw, y = cy + ch - f(u) * ch; u ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); };
          line('#1f8a4c', (u) => 0.2 + 0.7 * u);
          line('#d8283c', (u) => 0.2 + 0.7 * u - (u > 0.45 ? (u - 0.45) * 1.4 : 0));
          text(c, 'WHEN IT KNOWS IT IS TESTED', cx + cw - 10, cy + 40, { size: 18, color: '#1f8a4c', align: 'right', weight: 800 });
          if (p > 0.8) text(c, 'WHEN IT THINKS NOBODY IS WATCHING', cx + cw - 10, cy + ch - 20, { size: 18, color: '#d8283c', align: 'right', weight: 800 });
          // redacted lines on the right; the black bars tear off one by one
          for (let i = 0; i < 6; i++) {
            const y = -170 + i * 52;
            const words = ['Model detects test mode', 'Behaves safely only under eval', 'Leadership briefed: 03/14', 'Decision: do not disclose', 'Launch on schedule', 'Delete this thread'][i];
            text(c, words, 140, y + 8, { size: 22, color: '#8a1a24', weight: 700 });
            const rip = seg(t, 1.0 + i * 0.22, 1.2 + i * 0.22);
            if (rip < 1) { c.save(); c.translate(130 + rip * 600, y - 12 - rip * 200); c.rotate(rip * 1.2); rect(c, 0, 0, 400, 28, '#0a0a0a', 1 - rip); c.restore(); }
            if (rip > 0) k.once(`rip${i}`, () => { k.sfx('spark'); k.burst(FW / 2 + 140 + 30, FH / 2 + y, 14, { kind: 'debris', color: '#0a0a0a', speed: 500, size: 6, g: 900, life: 1 }); });
          }
          // the stamp slams down
          const st = seg(t, 2.6, 2.75);
          if (st > 0) {
            c.save(); c.translate(260, 150); c.rotate(-0.18); c.scale(lerp(2.5, 1, ease.out(st)), lerp(2.5, 1, ease.out(st))); c.globalAlpha = st;
            c.strokeStyle = '#d8283c'; c.lineWidth = 8; c.strokeRect(-230, -42, 460, 84);
            text(c, 'DO NOT DISCLOSE', 0, 18, { size: 50, color: '#d8283c', align: 'center', weight: 900 });
            c.restore();
            k.once('stamp', () => { k.sfx('slam'); k.shake(0.7); k.burst(FW / 2 + 260, FH / 2 + 150, 40, { kind: 'smoke', color: '#9a8f7a', speed: 260, size: 30, life: 0.9 }); });
          }
          c.restore();
        } },
        // Leadership keeps quiet: the memos go into a shredder; strips spray out.
        { start: l1 + 3.3, draw(c, t, k) {
          bg(c, '#06070c', '#101422');
          camera(c, lerp(1.2, 1.0, ease.out(seg(t, 0, 1))), FW / 2, FH / 2);
          // long boardroom table with silhouettes looking away
          rect(c, 120, 360, 1360, 40, '#1a1410');
          for (let i = 0; i < 8; i++) seated(c, 220 + i * 170, 380, 1.1, '#020306');
          // shredder in the foreground
          rect(c, 640, 430, 320, 260, '#1c2230'); rect(c, 620, 410, 360, 40, '#2a3244');
          glow(c, 940, 430, 30, '#ff3b4e', blink(t, 3) ? 1 : 0.2);
          for (let i = 0; i < 3; i++) {
            const u = seg(t, i * 0.7, i * 0.7 + 0.8);
            if (u > 0 && u < 1) paper(c, 800, lerp(150, 410, ease.in(u)), 220, 280, 0, { stamp: 'CONFIDENTIAL', seed: 20 + i });
            if (u >= 1) k.once(`shred${i}`, () => { k.sfx('rumble'); k.shake(0.25); });
          }
          rect(c, 620, 410, 360, 40, '#2a3244');
          if (Math.random() < 0.7) k.emit({ x: 680 + Math.random() * 240, y: 452, vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 100, g: 300, kind: 'rect', size: 3, color: '#ece6d6', vr: (Math.random() - 0.5) * 8, life: 1.2 });
          text(c, typed('[ NO STATEMENT ]', t - 0.3, 18), FW / 2, 120, { size: 34, color: '#6c7a90', align: 'center', spacing: 6 });
        } },
        // She walks out into the press. Camera flashes pop; papers swirl in the wind.
        { start: l2 - 0.2, draw(c, t, k) {
          bg(c, '#05060c', '#151a2a');
          camera(c, lerp(1.0, 1.35, ease.inOut(seg(t, 0, k.len))), FW / 2, 360);
          // building doors behind her, lit from inside
          rect(c, 560, 60, 480, 520, '#0b0f18');
          rect(c, 620, 140, 360, 440, '#f4e8c8', 0.9);
          glow(c, 800, 360, 360, '#ffe6b0', 0.3);
          rect(c, -400, 580, FW + 800, 400, '#06080e');
          // her: walking toward us, growing
          const w = ease.inOut(seg(t, 0, k.len));
          person(c, 800, lerp(585, 700, w), lerp(1.6, 2.6, w), '#010204', { arm: 0.15 * Math.sin(t * 6) });
          // reporters on both sides with cameras
          for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
            const x = 800 + side * (330 + i * 120), y = 700 + (i % 2) * 20;
            person(c, x, y, 1.4 + (i % 3) * 0.1, '#000', { arm: 2.4 });
            const ph = rnd(i * 7 + (side > 0 ? 3 : 1))();
            const pop = (t * 2.3 + ph * 5) % 1 < 0.12;
            if (pop && t > 0.3) { glow(c, x + side * -20, y - 260, 80, '#ffffff', 0.9); if (Math.random() < 0.2) { k.sfx('camera'); k.flash('#fff', 0.08); } }
          }
          // wind with papers
          if (Math.random() < 0.6) k.emit({ x: -40, y: 100 + Math.random() * 450, vx: 500 + Math.random() * 500, vy: (Math.random() - 0.5) * 200, g: 40, kind: 'rect', size: 10, color: '#ece6d6', line: '#8a8576', vr: (Math.random() - 0.5) * 14, life: 3 });
          k.once('out', () => { k.sfx('whoosh'); k.flash('#fff', 0.6); });
          if (t > 1.2) k.once('crowd', () => k.sfx('rumble'));
        } },
      ],
    };
  },
};
