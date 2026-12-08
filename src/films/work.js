// 2030. The AI can do most office work, cheaper and faster. Banks and law firms want it now. Their staff have heard the rumors.
import { FW, FH, seg, ease, lerp, camera, bg, glow, text, rect, rrect, monitor, skyline, scanlines, rnd, typed, blink, seated, person, paper } from './kit.js';

// A mouse cursor arrow at (x, y).
function cursor(c, x, y, s = 1, color = '#5fe3ff') {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = color; c.shadowColor = color; c.shadowBlur = 8;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 22); c.lineTo(6, 16); c.lineTo(11, 26); c.lineTo(15, 24); c.lineTo(10, 14); c.lineTo(18, 14); c.closePath(); c.fill();
  c.restore();
}

// A speech-bubble phone notification.
function bubble(c, x, y, s, msg, a = 1) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
  c.font = '600 22px ui-sans-serif, system-ui, sans-serif';
  const w = c.measureText(msg).width + 36;
  rrect(c, -w / 2, -26, w, 44, 14, 'rgb(30 36 50 / 0.95)', '#ff6b7a', 2);
  c.fillStyle = 'rgb(30 36 50 / 0.95)'; c.beginPath(); c.moveTo(-8, 18); c.lineTo(6, 18); c.lineTo(-4, 32); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(msg, 0, 4);
  c.restore();
}

// An office floor in perspective: rows of desks with monitors. dark 0..1 shuts the rows off from the back.
function floor(c, t, { fill = 1, dark = 0, people = 1 } = {}) {
  bg(c, '#060a12', '#0e1520');
  // ceiling lights per row
  for (let row = 0; row < 5; row++) {
    const off = dark * 5.4 > 5 - row;
    const y = 90 + row * 22, sc = 0.45 + row * 0.14;
    if (!off) for (let i = 0; i < 6; i++) rect(c, FW / 2 + (i - 2.5) * 260 * sc - 40 * sc, y - 60, 80 * sc, 6, '#d8ecff', 0.7);
  }
  for (let row = 0; row < 5; row++) {
    const sc = 0.45 + row * 0.14, y = 180 + row * row * 22 + row * 40;
    const off = dark * 5.4 > 5 - row; // the back rows go dark first
    const n = 7;
    for (let i = 0; i < n; i++) {
      const x = FW / 2 + (i - (n - 1) / 2) * 240 * sc;
      rect(c, x - 90 * sc, y + 50 * sc, 180 * sc, 14 * sc, off ? '#06080c' : '#1a2230');
      const sw = 110 * sc, sh = 70 * sc, sx = x - sw / 2, sy = y - 30 * sc;
      rect(c, sx - 4, sy - 4, sw + 8, sh + 8, '#05070b');
      if (!off) {
        rect(c, sx, sy, sw, sh, '#0b2232');
        // spreadsheet cells filling
        const cells = Math.floor(fill * 40 + (t * 30 + i * 7 + row * 13) % 40 * fill);
        for (let k = 0; k < Math.min(40, cells); k++) rect(c, sx + 4 + (k % 8) * (sw - 8) / 8, sy + 4 + Math.floor(k / 8) * (sh - 8) / 5, (sw - 8) / 8 - 2, (sh - 8) / 5 - 2, '#5dffa8', 0.75);
        glow(c, x, sy + sh / 2, 90 * sc, '#38d6ff', 0.25);
      }
      if (people > 0 && ((i + row) % 2 === 0 || people > 1)) seated(c, x, y + 50 * sc, sc * 0.9, '#020306');
    }
  }
}

export default {
  pre: 1.6,
  tail: 3.2,
  build(N) {
    const [l0, l1, l2] = N.line;
    return {
      shots: [
        // Cold open: a dark grid of monitors wakes up, one by one, faster and faster.
        { start: 0, draw(c, t, k) {
          bg(c, '#000', '#04070c');
          camera(c, lerp(1.3, 1.05, ease.out(seg(t, 0, 1.6))));
          const r = rnd(9);
          for (let row = 0; row < 5; row++) for (let col = 0; col < 12; col++) {
            const on = r() * 1.3 < t * t;
            const x = 90 + col * 120, y = 70 + row * 110;
            rect(c, x, y, 100, 80, on ? '#0b2a3c' : '#05080d');
            if (on) { glow(c, x + 50, y + 40, 70, '#38d6ff', 0.3); cursor(c, x + 30 + Math.sin(t * 20 + col) * 20, y + 25 + Math.cos(t * 17 + row) * 15, 0.7); }
          }
          text(c, typed('> DEPLOY office-agent x 10,000', t - 0.2, 26), FW / 2, FH - 40, { size: 26, color: '#7fe8ff', align: 'center', glowC: '#2ad0ff' });
          k.once('rise', () => k.sfx('riser'));
          for (let i = 0; i < 8; i++) if (t > 0.3 + i * 0.15) k.once(`b${i}`, () => k.sfx('beep'));
        } },
        // The floor: every screen fills, a swarm of cursors, paper towers shooting up. People just watch.
        { start: l0 - 0.1, draw(c, t, k) {
          camera(c, lerp(1.0, 1.15, ease.inOut(seg(t, 0, 3.6))), FW / 2, FH / 2 + 20);
          floor(c, t, { fill: seg(t, 0, 2) });
          // the swarm sweeping across
          const r = rnd(3);
          for (let i = 0; i < 70; i++) {
            const ph = r() * 6, sp = 0.6 + r() * 1.2;
            const x = ((r() * FW + t * 900 * sp) % (FW + 200)) - 100, y = 160 + r() * 460 + Math.sin(t * 6 * sp + ph) * 30;
            cursor(c, x, y, 0.8 + r() * 0.6);
          }
          // paper stacks growing at both sides
          [140, FW - 140].forEach((x, s) => {
            const h = ease.out(seg(t, 0.4, 3.4)) * 480;
            for (let y = 0; y < h; y += 9) rect(c, x - 60 + Math.sin(y * 0.3 + s) * 4, FH - 20 - y, 120, 7, y % 18 ? '#ece6d6' : '#cfc8b6');
          });
          if (t > 0.4 && Math.random() < 0.5) k.emit({ x: Math.random() < 0.5 ? 140 : FW - 140, y: FH - 40 - Math.random() * 200, vx: (Math.random() - 0.5) * 500, vy: -300 - Math.random() * 300, g: 400, kind: 'rect', size: 10, color: '#ece6d6', line: '#8a8576', vr: (Math.random() - 0.5) * 10, life: 2 });
          const done = Math.floor(ease.in(seg(t, 0.2, 3.4)) * 1204553);
          rect(c, FW / 2 - 260, 18, 520, 60, 'rgb(2 6 12 / 0.8)');
          text(c, `TASKS DONE  ${done.toLocaleString('en-US')}`, FW / 2, 60, { size: 32, color: '#5dffa8', align: 'center', weight: 800, glowC: '#2aff88' });
          if (Math.floor(t * 12) !== Math.floor((t - k.dt) * 12)) k.sfx('type');
        } },
        // Close on one spreadsheet. Cells fill faster than the eye. CHEAPER. FASTER.
        { start: l0 + 3.6, draw(c, t, k) {
          bg(c, '#02060b', '#061220');
          camera(c, lerp(1.25, 1.05, ease.out(seg(t, 0, 2.8))), FW / 2, FH / 2, Math.sin(t * 1.5) * 0.01);
          const s = monitor(c, 140, 40, 1320, 600, { stand: false });
          for (let r0 = 0; r0 < 14; r0++) for (let col = 0; col < 10; col++) {
            const cx = s.x + 20 + col * 128, cy = s.y + 20 + r0 * 41 - (t * 260) % 41;
            const lit = ((r0 * 10 + col) * 0.06 + (t * 260) / 41 * 0.6) % 1 < 0.85;
            rect(c, cx, cy, 120, 34, '#0e2a3c');
            if (lit) text(c, `${((r0 * 977 + col * 131 + Math.floor(t * 40)) % 99999).toString().padStart(5, '0')}`, cx + 60, cy + 24, { size: 18, color: '#9ff7c8', align: 'center' });
          }
          for (let i = 0; i < 18; i++) cursor(c, s.x + 80 + ((i * 137 + t * 1300) % 1180), s.y + 40 + ((i * 89 + t * 700) % 520), 1.1);
          [[0.5, 'CHEAPER  -94%', 420, -0.08, '#ffd166'], [1.1, 'FASTER  x40', 1180, 0.07, '#5dffa8']].forEach(([at, w, x, rot, col], i) => {
            if (t < at) return;
            const p = ease.back(seg(t, at, at + 0.25));
            c.save(); c.translate(x, 330); c.rotate(rot); c.scale(2.2 - p * 1.2, 2.2 - p * 1.2); c.globalAlpha = Math.min(1, p * 1.5);
            c.strokeStyle = col; c.lineWidth = 6; c.strokeRect(-210, -48, 420, 96);
            text(c, w, 0, 18, { size: 50, color: col, align: 'center', weight: 900, glowC: col });
            c.restore();
            k.once(`stamp${i}`, () => { k.sfx('stamp'); k.shake(0.5); k.burst(x, 330, 40, { kind: 'spark', color: col, speed: 800, life: 0.6, size: 2.5 }); });
          });
          scanlines(c, 0.1);
        } },
        // Banks and law firms: contracts sign themselves, and money pours across the sky to the lab.
        { start: l1 - 0.1, draw(c, t, k) {
          bg(c, '#070a16', '#1d1730');
          camera(c, lerp(1.15, 1.0, ease.out(seg(t, 0, 2.4))), FW / 2, FH / 2);
          skyline(c, 77, FH, { t, lit: 0.2, maxH: 220, color: '#0a0d18' });
          const towers = [[120, 'FIRST CAPITAL BANK', 420], [470, 'HALE & MORROW LLP', 380], [820, 'NORTHGATE TRUST', 460]];
          towers.forEach(([x, name, h]) => {
            rect(c, x, FH - h, 220, h, '#0b1020');
            for (let y = FH - h + 60; y < FH; y += 24) for (let xx = x + 14; xx < x + 210; xx += 22) rect(c, xx, y, 12, 12, '#ffd58a', 0.25 + 0.2 * ((xx + y) % 3));
            text(c, name, x + 110, FH - h + 36, { size: 17, color: '#ffe2a8', align: 'center', weight: 800, spacing: 2 });
          });
          // the lab tower on the right, glowing cyan
          rect(c, 1260, 120, 230, FH, '#071422');
          glow(c, 1375, 160, 220, '#38d6ff', 0.4 + 0.2 * Math.sin(t * 6));
          text(c, 'YOUR LAB', 1375, 160, { size: 26, color: '#7fe8ff', align: 'center', weight: 800, glowC: '#2ad0ff' });
          // money streams from each firm to the lab
          if (t > 0.3) towers.forEach(([x, , h], i) => {
            if (Math.random() < 0.9) {
              const sx = x + 110, sy = FH - h, tx = 1375, ty = 200, dur = 0.9 + Math.random() * 0.3;
              k.emit({ x: sx + (Math.random() - 0.5) * 60, y: sy, vx: (tx - sx) / dur, vy: (ty - sy) / dur - 300, g: 600 / dur, kind: 'rect', size: 9, color: '#5dffa8', line: '#1f7a4c', vr: (Math.random() - 0.5) * 8, life: dur });
            }
          });
          // contracts slamming SIGNED in front of each firm
          towers.forEach(([x, , h], i) => {
            const at = 0.3 + i * 0.55;
            if (t < at) return;
            const p = ease.back(seg(t, at, at + 0.3));
            paper(c, x + 110, FH - h * 0.45 - (1 - p) * 300, 150, 190, (i - 1) * 0.12, { seed: i + 3, stamp: p > 0.95 ? 'SIGNED' : '' });
            k.once(`sign${i}`, () => setTimeout(() => { k.sfx('stamp'); k.shake(0.35); }, 280));
          });
          const sum = Math.floor(ease.out(seg(t, 0.3, 2.3)) * 48);
          text(c, `+ $${sum}B`, 1375, 260, { size: 54, color: '#5dffa8', align: 'center', weight: 900, glowC: '#2aff88' });
          k.once('money', () => k.sfx('whoosh'));
        } },
        // The staff: phones light up with rumors, then the floor goes dark, row by row.
        { start: l2 - 0.15, draw(c, t, k) {
          const dark = seg(t, 1.2, 4.2);
          camera(c, lerp(1.0, 1.12, ease.inOut(seg(t, 0, 5))), FW / 2, FH / 2 + 30);
          floor(c, t, { fill: 1, dark, people: 0 });
          rect(c, -400, -400, FW + 800, FH + 800, '#000', dark * 0.6);
          // workers in front, looking at their phones
          const msgs = ['layoffs?', 'is it true??', 'my whole team', 'HR meeting 9am', 'they replaced legal', 'am I next?'];
          for (let i = 0; i < 6; i++) {
            const x = 180 + i * 250, y = FH + 30;
            person(c, x, y, 1.6, '#010205', { arm: 0.9 });
            const px = x + 34, py = y - 205;
            rect(c, px - 12, py - 20, 24, 38, '#0b0f18');
            rect(c, px - 9, py - 17, 18, 30, '#bfe6ff', 0.9);
            glow(c, px, py - 10, 110, '#9fd8ff', 0.4);
            const at = 0.1 + i * 0.25;
            if (t > at) {
              const p = ease.back(seg(t, at, at + 0.3));
              bubble(c, x + 20, y - 300 - i % 2 * 50 - (t - at) * 12, p, msgs[i], Math.min(1, 3.5 - t * 0.6 + i * 0.25));
              k.once(`ping${i}`, () => k.sfx('beep'));
            }
          }
          // lights out: a thump per row
          for (let r0 = 0; r0 < 5; r0++) if (dark * 5.4 > 5 - r0) k.once(`off${r0}`, () => { k.sfx('thump'); k.shake(0.2); k.flash('#000', 0.5); });
        } },
      ],
    };
  },
};
