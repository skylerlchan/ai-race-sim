// 2028. Three in the morning. A foreign login inside the cluster. Someone is copying the model's weights.
import { FW, FH, seg, ease, lerp, camera, bg, glow, text, rect, rack, person, monitor, globe, arc, scanlines, beam, rnd, typed, blink } from './kit.js';

// The datacenter aisle in one-point perspective. hot 0..1 turns it red.
function aisle(c, t, k, { hot = 0, streams = 0 } = {}) {
  bg(c, '#020409', '#060b16');
  const vx = FW / 2, vy = FH / 2 - 20;
  // floor and ceiling lines toward the vanishing point
  c.save(); c.strokeStyle = hot ? '#3a0a12' : '#0f1e30'; c.lineWidth = 2;
  for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(vx + i * 4, vy); c.lineTo(vx + i * 260, FH + 40); c.stroke(); c.beginPath(); c.moveTo(vx + i * 4, vy); c.lineTo(vx + i * 260, -40); c.stroke(); }
  c.restore();
  // racks receding on both sides, far ones first
  for (let d = 9; d >= 0; d--) {
    const s = 1 / (1 + d * 0.55), w = 150 * s, h = 560 * s;
    for (const side of [-1, 1]) {
      const x = vx + side * (130 + 560 * s) - w / 2;
      rack(c, x, vy - h / 2, w, h, t + d, 100 + d * 2 + (side > 0 ? 1 : 0), { hot, color: hot > 0.5 ? '#ff3b4e' : '#38d6ff' });
      if (streams > 0) {
        // glowing data pulled out of each rack toward the vanishing point
        const sx = x + w / 2, sy = vy - h * 0.2;
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let j = 0; j < 4; j++) {
          const u = ((t * 1.6 + j * 0.25 + d * 0.13) % 1);
          const px = lerp(sx, vx, u), py = lerp(sy, vy, u);
          c.fillStyle = '#ff6b7d'; c.globalAlpha = streams * (1 - u);
          c.fillRect(px - 3, py - 3, 6 * s + 2, 6 * s + 2);
        }
        c.strokeStyle = '#ff2a40'; c.globalAlpha = 0.25 * streams; c.lineWidth = 2 * s;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(vx, vy); c.stroke();
        c.restore();
      }
    }
  }
  glow(c, vx, vy, 140, hot ? '#ff2a40' : '#2a7aff', 0.4 + streams * 0.6);
}

// A rotating red alarm light: sweeping beams across the frame.
function alarmLight(c, x, y, t, a = 1) {
  const ang = t * 5;
  for (const off of [0, Math.PI]) beam(c, x, y, 1400, 520, '#ff2a40', 0.22 * a, ang + off);
  glow(c, x, y, 80, '#ff3b4e', 0.9 * a * (0.6 + 0.4 * Math.abs(Math.sin(ang))));
}

export default {
  pre: 1.7,
  tail: 3.2,
  build(N) {
    const [l0, l1, l2] = N.line;
    return {
      shots: [
        // Cold open: a wall clock in the dark ticks over to 03:00.
        { start: 0, draw(c, t, k) {
          bg(c, '#010205', '#03060c');
          camera(c, lerp(1.5, 1.15, ease.out(seg(t, 0, 1.8))), FW / 2, FH / 2);
          const sec = Math.min(59, 56 + Math.floor(t * 2.2));
          const time = t > 1.4 ? '03:00:00' : `02:59:${String(sec).padStart(2, '0')}`;
          rect(c, FW / 2 - 260, FH / 2 - 80, 520, 160, '#05080f');
          c.strokeStyle = '#1b2a3d'; c.lineWidth = 4; c.strokeRect(FW / 2 - 260, FH / 2 - 80, 520, 160);
          text(c, time, FW / 2, FH / 2 + 34, { size: 96, color: t > 1.4 ? '#ff4d5e' : '#7fe8ff', align: 'center', weight: 800, glowC: t > 1.4 ? '#ff2a40' : '#2ad0ff' });
          text(c, 'DATACENTER 4 · SECURITY', FW / 2, FH / 2 - 110, { size: 20, color: '#55708a', align: 'center', spacing: 6 });
          if (Math.floor(t * 2.2) !== Math.floor((t - k.dt) * 2.2) && t < 1.4) k.sfx('thump');
          if (t > 1.4) k.once('three', () => { k.sfx('glitch'); k.glitch(0.7, 0.2); k.flash('#ff2a40', 0.25); });
        } },
        // The aisle at 3 a.m. A guard's flashlight sweeps the racks. One light ahead goes red.
        { start: l0 - 0.1, draw(c, t, k) {
          camera(c, lerp(1.0, 1.25, ease.inOut(seg(t, 0, k.len))), FW / 2, FH / 2);
          aisle(c, t, k, { hot: seg(t, 2.6, 3.2) * 0.6 });
          // the guard walks in from the left, his torch swinging
          const gx = lerp(260, 560, seg(t, 0, k.len));
          const sw = Math.sin(t * 1.8) * 0.5 - 0.9;
          beam(c, gx + 30, FH - 240, 900, 300, '#fff4c8', 0.3, sw);
          person(c, gx, FH + 20, 2.1, '#010204', { arm: 1.1 + Math.sin(t * 1.8) * 0.3 });
          if (t > 2.7) { k.once('blip', () => { k.sfx('beep'); k.shake(0.15); }); glow(c, FW / 2, FH / 2 - 20, 60, '#ff3b4e', blink(t, 4) ? 1 : 0.3); }
          k.once('steps', () => k.sfx('rumble'));
        } },
        // The security desk: a world map, a red line arcing in from abroad, alerts stacking.
        { start: l1 - 0.2, draw(c, t, k) {
          bg(c, '#030208', '#0a050c');
          camera(c, lerp(1.0, 1.12, ease.out(seg(t, 0, k.len))), FW / 2, FH / 2);
          const s = monitor(c, 90, 60, 900, 520, { stand: false, glowC: '#ff2a40' });
          const proj = globe(c, s.x + 450, s.y + 280, 230, 2.2 + t * 0.12, { color: '#2a90c8', land: '#5fd3ff' });
          const from = proj(110 * Math.PI / 180, 40 * Math.PI / 180), to = proj(-80 * Math.PI / 180, 38 * Math.PI / 180);
          const p = ease.inOut(seg(t, 0.2, 1.6));
          const head = arc(c, from.x, from.y, to.x, to.y, 220, p, '#ff3b4e', 4);
          glow(c, head.x, head.y, 40, '#ff6b7d', 1);
          glow(c, from.x, from.y, 30, '#ff3b4e', 0.8);
          if (p >= 1) { k.once('land', () => { k.sfx('hit'); k.shake(0.5); k.glitch(0.8, 0.3); k.burst(to.x, to.y, 50, { kind: 'spark', speed: 500, color: '#ff8a96', life: 0.7, size: 2 }); }); glow(c, to.x, to.y, 90, '#ff2a40', 0.6 + 0.4 * Math.sin(t * 16)); }
          // alert stack on the right
          const alerts = ['UNKNOWN LOGIN · root@node-117', 'UNKNOWN LOGIN · root@node-204', 'PRIVILEGE ESCALATION', 'BULK READ /weights/', 'UNKNOWN LOGIN · root@node-388', 'FIREWALL RULE DELETED'];
          alerts.forEach((a, i) => {
            const at = 0.5 + i * 0.4;
            if (t < at) return;
            k.once(`al${i}`, () => k.sfx('beep'));
            const slide = ease.back(seg(t, at, at + 0.25));
            const x = lerp(FW + 50, 1030, slide), y = 90 + i * 82;
            rect(c, x, y, 520, 66, '#1a0409'); c.strokeStyle = '#ff3b4e'; c.lineWidth = 2; c.strokeRect(x, y, 520, 66);
            text(c, '⚠ ' + a, x + 20, y + 42, { size: 21, color: blink(t + i * 0.1, 3) ? '#ff6b7d' : '#ffc2c9' });
          });
          alarmLight(c, FW - 60, 20, t, seg(t, 1.2, 1.5));
          if (t > 1.3) k.once('siren', () => k.sfx('siren'));
          scanlines(c, 0.12);
        } },
        // The weights pour out of the racks into the dark. The progress bar climbs.
        { start: l2 - 0.2, draw(c, t, k) {
          camera(c, lerp(1.25, 1.0, ease.out(seg(t, 0, 1.2))), FW / 2, FH / 2, Math.sin(t * 0.7) * 0.02);
          aisle(c, t, k, { hot: 1, streams: seg(t, 0, 0.5) });
          alarmLight(c, FW / 2, 40, t, 1);
          const pct = Math.min(99, Math.floor(lerp(12, 99, seg(t, 0.1, N.end - l2))));
          rect(c, FW / 2 - 330, FH - 150, 660, 90, '#0a0206', 0.85);
          text(c, 'EXFILTRATING  model_v8.weights', FW / 2 - 300, FH - 112, { size: 22, color: '#ffb3bb', spacing: 2 });
          rect(c, FW / 2 - 300, FH - 95, 600, 18, '#2a0a10');
          rect(c, FW / 2 - 300, FH - 95, 6 * pct, 18, '#ff3b4e');
          glow(c, FW / 2 - 300 + 6 * pct, FH - 86, 40, '#ff6b7d', 1);
          text(c, `${pct}%`, FW / 2 + 300, FH - 112, { size: 26, color: '#fff', align: 'right', weight: 800 });
          // racks overload and blow, one side then the other
          if (t > 0.9) k.once('b1', () => { k.explode(290, 300, 0.9); k.glitch(0.6, 0.25); });
          if (t > 1.9) k.once('b2', () => { k.explode(1310, 330, 1.1); });
          if (t > 2.6) k.once('b3', () => { k.explode(520, 360, 0.7, { sound: 'shatter' }); });
          if (Math.random() < 0.25) k.emit({ x: Math.random() * FW, y: 150 + Math.random() * 380, vx: (Math.random() - 0.5) * 300, vy: -200, g: 900, kind: 'spark', color: '#ffd0a0', size: 2, life: 0.5 });
          if (Math.random() < 0.05) k.sfx('spark');
          // a final overload as the tail begins
          if (t > N.end - (l2 - 0.2) + 0.1) k.once('big', () => { k.explode(FW / 2, FH / 2 - 20, 1.6); k.flash('#ff2a40', 0.8); });
        } },
      ],
    };
  },
};
