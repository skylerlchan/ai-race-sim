// 2032. A rival lab abroad sends a private message. We are both moving too fast. Pause together, with inspectors?
import { FW, FH, seg, ease, lerp, clamp, camera, bg, glow, text, rect, rrect, person, monitor, globe, arc, scanlines, beam, rnd, typed, blink } from './kit.js';

const D = Math.PI / 180;
const HEX = '0123456789ABCDEF';
// Scrambled hex that settles into the real text, left to right, as p goes 0..1.
function decrypt(s, p, seed) {
  const r = rnd(seed + Math.floor(p * 40));
  return [...s].map((ch, i) => (ch === ' ' || i / s.length < p ? ch : HEX[Math.floor(r() * 16)])).join('');
}

// A lab on the globe: a pulsing beacon with a label.
function beacon(c, p, t, color, label) {
  if (!p.front) return;
  glow(c, p.x, p.y, 70 + Math.sin(t * 6) * 10, color, 0.7);
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.8 + i / 3) % 1;
    c.save(); c.strokeStyle = color; c.globalAlpha = 1 - u; c.lineWidth = 2;
    c.beginPath(); c.ellipse(p.x, p.y, 10 + u * 70, (10 + u * 70) * 0.5, 0, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 6, 0, Math.PI * 2); c.fill();
  text(c, label, p.x, p.y - 34, { size: 18, color, align: 'center', glowC: color, spacing: 3 });
}

// A curve that climbs faster and faster, drawn up to progress p.
function curve(c, x0, y0, x1, y1, p, k, color, wob) {
  c.save(); c.strokeStyle = color; c.lineWidth = 6; c.shadowColor = color; c.shadowBlur = 18; c.lineCap = 'round';
  c.beginPath();
  let head = { x: x0, y: y0 };
  for (let u = 0; u <= p; u += 0.01) {
    const x = lerp(x0, x1, u), y = y0 - (y0 - y1) * (Math.exp(k * u) - 1) / (Math.exp(k) - 1) + Math.sin(u * 40 + wob) * 3;
    c.lineTo(x, y); head = { x, y };
  }
  c.stroke(); c.restore();
  glow(c, head.x, head.y, 60, color, 0.9);
  return head;
}

// A hand reaching in from one side; x is the fingertip.
function hand(c, x, y, dir, color, sleeve) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.fillStyle = sleeve; c.fillRect(-900, -46, 760, 92);
  c.fillStyle = '#d9d9df'; c.fillRect(-150, -50, 18, 100); // cuff
  c.fillStyle = color;
  c.beginPath(); c.roundRect(-132, -40, 110, 80, 26); c.fill();
  c.beginPath(); c.roundRect(-40, -36, 52, 22, 11); c.fill(); // fingers
  c.beginPath(); c.roundRect(-40, -12, 56, 22, 11); c.fill();
  c.beginPath(); c.roundRect(-44, 12, 50, 20, 10); c.fill();
  c.beginPath(); c.roundRect(-80, -58, 22, 40, 11); c.fill(); // thumb
  c.restore();
}

export default {
  pre: 1.6,
  tail: 3.2,
  build(N) {
    const [l0, l1, l2] = N.line;
    return {
      shots: [
        // Cold open: a private channel lights up. Encrypted noise.
        { start: 0, draw(c, t, k) {
          bg(c, '#000', '#02060a');
          camera(c, lerp(1.3, 1.1, seg(t, 0, 1.6)));
          for (let i = 0; i < 14; i++) text(c, decrypt('A7F3 09B2 E1C4 77D0 5A9E 3BF1 C80D 2E6A', 0, i * 31 + Math.floor(t * 12)), FW / 2, 70 + i * 42, { size: 22, color: '#1d5a3a', align: 'center', alpha: 0.6 });
          rect(c, FW / 2 - 330, FH / 2 - 60, 660, 120, '#020806');
          c.strokeStyle = '#3dff9a'; c.lineWidth = 3; c.strokeRect(FW / 2 - 330, FH / 2 - 60, 660, 120);
          text(c, 'INCOMING · PRIVATE CHANNEL', FW / 2, FH / 2 + 14, { size: 36, color: '#5dffa8', align: 'center', weight: 800, glowC: '#2aff80', alpha: blink(t, 3) ? 1 : 0.35 });
          k.once('open', () => { k.sfx('beep'); k.glitch(0.7, 0.25); });
          if (t > 0.5) k.once('b2', () => k.sfx('beep'));
          if (t > 1.0) k.once('b3', () => { k.sfx('glitch'); k.glitch(1, 0.2); });
        } },
        // The globe turns. A packet leaves the rival lab and crosses the ocean.
        { start: l0 - 0.1, draw(c, t, k) {
          bg(c, '#01030a', '#050b18');
          for (let i = 0; i < 120; i++) { const r = rnd(i + 9); rect(c, r() * FW, r() * FH, 2, 2, '#cfe2ff', 0.2 + 0.6 * Math.abs(Math.sin(t * 0.7 + i))); }
          camera(c, lerp(0.95, 1.15, ease.inOut(seg(t, 0, 3))), FW / 2, FH / 2 + 40);
          const proj = globe(c, FW / 2, FH / 2 + 70, 300, -177 * D + t * 0.07);
          const you = proj(-122 * D, 37 * D), them = proj(116 * D, 40 * D);
          beacon(c, you, t, '#38d6ff', 'YOUR LAB');
          beacon(c, them, t + 0.4, '#ff5a6c', 'RIVAL LAB');
          const p = ease.inOut(seg(t, 0.4, 2.0));
          if (t > 0.4) {
            const head = arc(c, them.x, them.y, you.x, you.y, 260, p, '#5dffa8', 4);
            glow(c, head.x, head.y, 50, '#5dffa8', 1);
            rrect(c, head.x - 14, head.y - 10, 28, 20, 4, '#eafff3');
            k.once('send', () => k.sfx('whoosh'));
            if (p < 1) k.emit({ x: head.x, y: head.y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, kind: 'ember', color: '#5dffa8', size: 14, life: 0.7 });
          }
          if (p >= 1) k.once('land', () => { k.burst(you.x, you.y, 60, { kind: 'spark', speed: 500, color: '#b8ffd8', life: 0.7, size: 2 }); k.flash('#5dffa8', 0.35); k.shake(0.3); k.sfx('thump'); });
        } },
        // The message decrypts on your screen.
        { start: l0 + 2.4, draw(c, t, k) {
          bg(c, '#010604', '#030c08');
          camera(c, lerp(1.0, 1.12, ease.out(seg(t, 0, 3))), FW / 2, FH / 2);
          const s = monitor(c, 230, 70, 1140, 520, { stand: false, glowC: '#2aff80' });
          text(c, 'FROM: ████████ LAB · DIRECT LINE', s.x + 40, s.y + 60, { size: 22, color: '#5dffa8' });
          text(c, 'PRIORITY: EYES ONLY', s.x + s.w - 40, s.y + 60, { size: 22, color: '#ff5a6c', align: 'right', alpha: blink(t, 2) ? 1 : 0.4 });
          const msg = ['WE ARE BOTH MOVING', 'TOO FAST.'];
          msg.forEach((m, i) => text(c, decrypt(m, seg(t, 0.2 + i * 0.5, 1.6 + i * 0.5), i * 7 + 3), s.x + s.w / 2, s.y + 240 + i * 90, { size: 72, color: '#eafff3', align: 'center', weight: 800, glowC: '#2aff80' }));
          if (Math.floor(t * 18) % 2 === 0 && t < 2.1) k.sfx('type');
          if (t > 2.1) k.once('done', () => { k.sfx('hit'); k.glitch(0.5, 0.15); });
          scanlines(c, 0.14);
        } },
        // Two curves race up toward the red line. They hit it. It cracks.
        { start: l1 - 0.2, draw(c, t, k) {
          bg(c, '#04060d', '#0c0a18');
          const z = lerp(1.0, 1.15, ease.in(seg(t, 0, 2.4)));
          camera(c, z, FW / 2, FH / 2 - 40);
          // grid
          c.strokeStyle = '#13203a'; c.lineWidth = 1;
          for (let x = 140; x < FW - 100; x += 80) { c.beginPath(); c.moveTo(x, 80); c.lineTo(x, 600); c.stroke(); }
          for (let y = 80; y <= 600; y += 65) { c.beginPath(); c.moveTo(140, y); c.lineTo(FW - 140, y); c.stroke(); }
          text(c, 'CAPABILITY', 150, 70, { size: 18, color: '#7c8db0', spacing: 4 });
          text(c, '2027', 150, 630, { size: 18, color: '#7c8db0' }); text(c, '2032', FW - 150, 630, { size: 18, color: '#7c8db0', align: 'right' });
          const hitAt = 1.9;
          const broken = seg(t, hitAt, hitAt + 0.3);
          // danger line
          const ly = 150;
          const shakeY = broken ? Math.sin(t * 60) * 4 * (1 - seg(t, hitAt, hitAt + 1.5)) : 0;
          if (!broken) { rect(c, 140, ly - 2, FW - 280, 5, '#ff3b4e'); glow(c, FW / 2, ly, 500, '#ff3b4e', 0.25 + 0.15 * Math.sin(t * 10)); }
          else {
            // two halves splitting apart at the impact point
            const gap = 60 * ease.out(broken);
            c.save(); c.translate(0, shakeY);
            c.fillStyle = '#ff3b4e'; c.save(); c.translate(-gap, gap * 0.4); c.rotate(-0.04 * broken); c.fillRect(140, ly - 2, 1060 - 140, 5); c.restore();
            c.save(); c.translate(gap, gap * 0.6); c.rotate(0.05 * broken); c.fillRect(1240, ly - 2, FW - 140 - 1240, 5); c.restore();
            c.restore();
            glow(c, 1220, ly, 300, '#ff3b4e', 0.6 * (1 - seg(t, hitAt, hitAt + 1)));
          }
          text(c, 'UNSAFE', FW - 150, ly - 14, { size: 22, color: '#ff5a6c', align: 'right', weight: 800, spacing: 5, alpha: blink(t, 4) ? 1 : 0.5 });
          const p = clamp(t / hitAt) * (broken ? 1 : 1);
          curve(c, 150, 590, 1220, ly, ease.in(p) * 0.2 + p * 0.8, 4.2, '#38d6ff', 0);
          curve(c, 150, 600, 1220, ly + (1 - p) * 30, Math.min(1, p * 1.05), 4.6, '#ff5a6c', 2);
          if (t > 0.4) k.once('race', () => k.sfx('riser'));
          if (t > hitAt) k.once('crack', () => { k.explode(1220, ly, 1.2); k.sfx('shatter'); k.sfx('siren'); k.glitch(1, 0.5); k.burst(1220, ly, 60, { kind: 'debris', color: '#ff3b4e', speed: 900, size: 6, g: 1200, life: 1.3 }); });
          scanlines(c, 0.08);
        } },
        // Two doors swing open. Inspectors walk in from both sides.
        { start: l2 - 0.2, draw(c, t, k) {
          bg(c, '#06070c', '#101422');
          camera(c, lerp(1.15, 1.0, ease.out(seg(t, 0, 2.2))), FW / 2, FH / 2);
          rect(c, -400, 560, FW + 800, 400, '#05060a');
          // two doors
          [[330, '#38d6ff', 1], [1270, '#ff5a6c', -1]].forEach(([dx, col, dir], i) => {
            const open = ease.out(seg(t, 0.15 + i * 0.25, 0.9 + i * 0.25));
            rect(c, dx - 110, 170, 220, 390, '#0a0d16');
            glow(c, dx, 360, 260 * open, '#fff3dc', 0.6 * open);
            rect(c, dx - 100, 180, 200, 380, '#fff7e8', 0.85 * open);
            beam(c, dx, 200, 600, 520, '#fff3dc', 0.25 * open, Math.PI * 1.03);
            // door leaf swinging
            c.fillStyle = '#121828'; c.fillRect(dx - 100, 180, 200 * (1 - open * 0.85), 380);
            text(c, i ? 'INSPECTORS · THEIRS' : 'INSPECTORS · YOURS', dx, 150, { size: 18, color: col, align: 'center', glowC: col, spacing: 3 });
            if (open > 0.1) k.once(`door${i}`, () => { k.sfx('thump'); k.shake(0.2); });
            // inspectors walking toward the middle
            for (let j = 0; j < 3; j++) {
              const w = seg(t, 0.5 + j * 0.25 + i * 0.2, 3.2);
              if (w <= 0) continue;
              const px = dx + dir * (w * 330 + j * 10), stepB = Math.abs(Math.sin(t * 8 + j)) * 6;
              person(c, px, 560 - stepB + j * 18, 1.05 + j * 0.08, '#020306');
            }
          });
          if (t > 0.9) k.once('steps', () => { k.sfx('camera'); });
        } },
        // Across the table, two hands reach for each other. Trust flickers.
        { start: l2 + 2.4, draw(c, t, k) {
          const gap = lerp(380, 30, ease.inOut(seg(t, 0, 1.3)));
          const doubt = t > 0.25 && t < 1.2 && Math.floor(t * 9) % 3 === 0;
          bg(c, '#05070d', '#0c1020');
          camera(c, lerp(1.0, 1.2, ease.inOut(seg(t, 0, 3.2))), FW / 2, FH / 2);
          // split frame: your color left, theirs right
          rect(c, -400, -400, FW / 2 + 400, FH + 800, '#06142a', 0.7);
          rect(c, FW / 2, -400, FW / 2 + 400, FH + 800, '#2a0610', 0.7);
          rect(c, FW / 2 - 2, -400, 4, FH + 800, doubt ? '#ff3b4e' : '#fff', 0.5);
          rect(c, -400, 470, FW + 800, 400, '#0a0705');
          hand(c, FW / 2 - gap / 2 + (doubt ? -40 : 0), 380, 1, '#c99a7a', '#14305a');
          hand(c, FW / 2 + gap / 2 + (doubt ? 40 : 0), 380, -1, '#b88866', '#5a1424');
          const col = doubt ? '#ff3b4e' : '#5dffa8';
          glow(c, FW / 2, 380, 200, col, 0.5);
          text(c, doubt ? 'DISTRUST' : 'TRUST?', FW / 2, 200, { size: 54, color: col, align: 'center', weight: 800, glowC: col, spacing: 10 });
          if (doubt) k.once(`d${Math.floor(t * 9)}`, () => { k.sfx('glitch'); k.glitch(0.6, 0.1); });
          if (t > 1.3) k.once('meet', () => { k.flash('#fff', 0.5); k.sfx('hit'); k.shake(0.3); k.burst(FW / 2, 380, 80, { kind: 'ember', speed: 400, color: '#5dffa8', size: 16, life: 1 }); });
        } },
      ],
    };
  },
};
