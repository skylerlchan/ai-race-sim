// 2033. Your AI is smarter than anyone in the building. Every action waits for human approval. Today, it asks to act alone.
import { FW, FH, seg, ease, lerp, clamp, camera, bg, glow, text, rect, rrect, person, seated, monitor, scanlines, beam, rnd, typed, blink } from './kit.js';

// The AI core: a sphere of light with orbiting rings. heat 0..1 makes it fiercer.
function core(c, x, y, r, t, heat = 0) {
  glow(c, x, y, r * 4.2, '#7fd8ff', 0.35 + heat * 0.3);
  glow(c, x, y, r * 2, '#c8f2ff', 0.7);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#9fe6ff'); g.addColorStop(1, heat > 0.5 ? '#ff7a8a' : '#2a8ad0');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * (1 + Math.sin(t * 5) * 0.02 * (1 + heat * 4)), 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 3; i++) {
    c.save(); c.translate(x, y); c.rotate(t * (0.6 + i * 0.35) * (i % 2 ? -1 : 1) + i);
    c.strokeStyle = i === 1 && heat > 0.5 ? '#ff8a9a' : '#bff0ff'; c.globalAlpha = 0.6; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, 0, r * (1.5 + i * 0.25), r * (0.35 + i * 0.08), 0, 0, Math.PI * 2); c.stroke();
    const a = t * 2 + i * 2;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(Math.cos(a) * r * (1.5 + i * 0.25), Math.sin(a) * r * (0.35 + i * 0.08), 5, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}

// Gothic hall: pointed arches and columns, fading into the dark.
function hall(c, t) {
  bg(c, '#02030a', '#0a1226');
  for (let i = 0; i < 7; i++) {
    const x = 100 + i * 233, w = 160, d = Math.abs(i - 3);
    const top = 40 + d * 30;
    c.save(); c.strokeStyle = '#1a2846'; c.lineWidth = 10 - d;
    c.beginPath(); c.moveTo(x - w / 2, 640); c.lineTo(x - w / 2, top + 200); c.quadraticCurveTo(x - w / 2, top + 40, x, top); c.quadraticCurveTo(x + w / 2, top + 40, x + w / 2, top + 200); c.lineTo(x + w / 2, 640); c.stroke();
    c.restore();
    rect(c, x - w / 2 - 22, top + 160, 26, 480, '#070b18');
  }
  rect(c, -400, 600, FW + 800, 400, '#03050b');
  // light shafts from high windows
  for (let i = 0; i < 4; i++) beam(c, 300 + i * 340, -20, 760, 260, '#9fd8ff', 0.07 + 0.03 * Math.sin(t + i), 0.15 - i * 0.1);
}

// A chain link (an oval) at (x, y), angle a. crack 0..1 shows a fracture.
function link(c, x, y, a, s, crack = 0, hot = 0) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.strokeStyle = hot ? `rgb(${180 + 75 * hot} ${140 - 80 * hot} ${120 - 80 * hot})` : '#7d8696'; c.lineWidth = s * 0.32;
  c.beginPath(); c.ellipse(0, 0, s, s * 0.5, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgb(255 255 255 / 0.35)'; c.lineWidth = s * 0.08;
  c.beginPath(); c.ellipse(0, -s * 0.05, s * 0.9, s * 0.42, 0, Math.PI * 1.1, Math.PI * 1.8); c.stroke();
  if (crack) { c.strokeStyle = '#fff6d0'; c.lineWidth = 3; c.shadowColor = '#ffb347'; c.shadowBlur = 16; c.beginPath(); c.moveTo(s * 0.9, -s * 0.5); c.lineTo(s * 0.75, -s * 0.1); c.lineTo(s * 1.05, s * 0.1); c.lineTo(s * 0.85, s * 0.55 * crack); c.stroke(); }
  c.restore();
}

// A ring of chain around a point, with a padlock at the bottom. strain makes the links shake.
function chainRing(c, x, y, rx, ry, tilt, t, strain, n = 26) {
  for (let i = 0; i < n; i++) {
    const u = i / n * Math.PI * 2;
    const jx = (Math.random() - 0.5) * strain * 6, jy = (Math.random() - 0.5) * strain * 6;
    const px = Math.cos(u) * rx, py = Math.sin(u) * ry;
    const xx = x + px * Math.cos(tilt) - py * Math.sin(tilt) + jx, yy = y + px * Math.sin(tilt) + py * Math.cos(tilt) + jy;
    link(c, xx, yy, u + Math.PI / 2 + tilt + (i % 2) * 0.4, 22, 0, strain > 0.6 && i % 5 === 0 ? strain : 0);
  }
}

function padlock(c, x, y, s, t, strain) {
  c.save(); c.translate(x + (Math.random() - 0.5) * strain * 8, y);
  c.strokeStyle = '#8b93a3'; c.lineWidth = s * 0.18; c.beginPath(); c.arc(0, -s * 0.5, s * 0.45, Math.PI, 0); c.stroke();
  rrect(c, -s * 0.7, -s * 0.5, s * 1.4, s * 1.1, s * 0.15, '#3a4150', '#9aa3b4', 3);
  c.fillStyle = strain > 0.5 ? '#ff3b4e' : '#0a0d14'; c.beginPath(); c.arc(0, 0, s * 0.14, 0, Math.PI * 2); c.fill(); c.fillRect(-s * 0.05, 0, s * 0.1, s * 0.3);
  c.restore();
}

export default {
  pre: 1.6,
  tail: 3.2,
  build(N) {
    const [l0, l1, l2] = N.line;
    return {
      shots: [
        // Cold open: darkness, a heartbeat, a point of light swelling.
        { start: 0, draw(c, t, k) {
          bg(c, '#000', '#02040a');
          const beat = (t % 0.8) < 0.1 ? 1 : 0;
          const r = 6 + ease.in(seg(t, 0, 1.6)) * 60 + beat * 8;
          glow(c, FW / 2, FH / 2, r * 6, '#7fd8ff', 0.6);
          glow(c, FW / 2, FH / 2, r * 1.5, '#ffffff', 1);
          text(c, typed('SYSTEM CLOCK · 2033.04.11 · 06:00', t, 30), FW / 2, FH - 90, { size: 20, color: '#7fd8ff', align: 'center', spacing: 3 });
          if (beat) k.once(`beat${Math.floor(t / 0.8)}`, () => { k.sfx('thump'); k.shake(0.08); });
          if (t > 1.3) k.once('swell', () => k.sfx('riser'));
        } },
        // The cathedral: the core of light above, tiny people below. The camera tilts up.
        { start: l0 - 0.1, draw(c, t, k) {
          const tilt = ease.inOut(seg(t, 0, 2.6));
          camera(c, lerp(1.35, 1.0, tilt), FW / 2, lerp(520, 330, tilt));
          hall(c, t);
          core(c, FW / 2, 260, 120, t, 0);
          for (let i = 0; i < 18; i++) { const r = rnd(i + 5); person(c, 200 + r() * 1200, 600 + r() * 30, 0.32 + r() * 0.08, '#000', { arm: i % 6 === 0 ? 0.9 : 0 }); }
          if (Math.random() < 0.6) k.emit({ x: FW / 2 + (Math.random() - 0.5) * 1200, y: 640, vx: 0, vy: -40 - Math.random() * 80, kind: 'ember', color: '#9fe6ff', size: 8, life: 3 });
          k.once('hall', () => { k.sfx('whoosh'); k.flash('#cff4ff', 0.6); });
        } },
        // The intelligence meter: the needle swings past every human mark and smashes the glass.
        { start: l0 + 2.9, draw(c, t, k) {
          bg(c, '#03060d', '#081224');
          camera(c, lerp(1.0, 1.15, ease.in(seg(t, 0, 2.4))), FW / 2, FH / 2 + 60);
          const cx = FW / 2, cy = 560, R = 320;
          c.lineWidth = 34; c.lineCap = 'butt';
          [['#1f5c3a', 0, 0.33], ['#6a5a1a', 0.33, 0.66], ['#6a1a24', 0.66, 1]].forEach(([col, a, b]) => { c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, R, Math.PI + a * Math.PI, Math.PI + b * Math.PI); c.stroke(); });
          [['ONE HUMAN', 0.15], ['BEST HUMAN', 0.45], ['ALL HUMANS', 0.8]].forEach(([s, u]) => {
            const a = Math.PI + u * Math.PI;
            text(c, s, cx + Math.cos(a) * (R - 70), cy + Math.sin(a) * (R - 70), { size: 18, color: '#aebbd4', align: 'center', spacing: 2 });
          });
          text(c, 'INTELLIGENCE', cx, cy - 40, { size: 26, color: '#7fd8ff', align: 'center', spacing: 8 });
          const p = ease.in(seg(t, 0.2, 1.7)) * 1.22 + (t > 1.7 ? Math.sin(t * 40) * 0.01 : 0);
          const a = Math.PI + Math.min(p, 1.25) * Math.PI;
          c.save(); c.strokeStyle = p > 1 ? '#ff3b4e' : '#fff'; c.lineWidth = 8; c.shadowColor = c.strokeStyle; c.shadowBlur = 20; c.lineCap = 'round';
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * (R + 20), cy + Math.sin(a) * (R + 20)); c.stroke(); c.restore();
          c.fillStyle = '#e6ecf5'; c.beginPath(); c.arc(cx, cy, 18, 0, Math.PI * 2); c.fill();
          text(c, p > 1 ? 'OFF THE SCALE' : `${Math.round(p * 100)}%`, cx, cy + 70, { size: 40, color: p > 1 ? '#ff3b4e' : '#fff', align: 'center', weight: 800, glowC: p > 1 ? '#ff0022' : null, alpha: p > 1 && !blink(t, 4) ? 0.5 : 1 });
          if (t > 0.3) k.once('swing', () => k.sfx('riser'));
          if (p > 1) k.once('smash', () => { const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; k.explode(x, y, 1); k.sfx('shatter'); k.burst(cx, cy - 200, 140, { kind: 'debris', color: '#cfeeff', speed: 1200, size: 7, g: 1400, life: 1.5 }); k.glitch(0.8, 0.35); });
          scanlines(c, 0.08);
        } },
        // The approval queue: millions of requests pile up on one person's desk and topple.
        { start: l1 - 0.2, draw(c, t, k) {
          bg(c, '#05070c', '#0e1422');
          camera(c, lerp(1.2, 1.0, ease.out(seg(t, 0, 2.6))), FW / 2, FH / 2 + 20);
          rect(c, -400, 560, FW + 800, 400, '#04050a');
          // the desk and the one human
          rect(c, 640, 470, 320, 22, '#1a2030'); rect(c, 650, 492, 16, 80, '#10141e'); rect(c, 934, 492, 16, 80, '#10141e');
          monitor(c, 730, 360, 140, 90, { glowC: '#5dffa8' });
          const click = (t * 1.6) % 1 < 0.12;
          seated(c, 800, 560, 1.1, '#010204');
          text(c, 'APPROVE', 800, 415, { size: 20, color: click ? '#fff' : '#5dffa8', align: 'center', weight: 800, glowC: click ? '#5dffa8' : null });
          if (click) { glow(c, 800, 405, 90, '#5dffa8', 0.6); k.once(`clk${Math.floor(t * 1.6)}`, () => k.sfx('beep')); }
          // stacks of request cards on both sides, growing
          const topple = seg(t, 2.2, 2.4);
          const r = rnd(3);
          for (let s = 0; s < 8; s++) {
            const sx = s < 4 ? 80 + s * 130 : 1000 + (s - 4) * 130;
            const hgt = Math.min(36, Math.floor(seg(t, 0, 2.2) * (20 + r() * 20)));
            const lean = topple * (s < 4 ? -0.4 : 0.4) * (0.5 + r());
            c.save(); c.translate(sx + 55, 560); c.rotate(topple ? lean : (Math.sin(t * 3 + s) * 0.01 * hgt / 10));
            for (let j = 0; j < hgt; j++) {
              const off = Math.sin(j * 1.7 + s) * 6;
              rect(c, -55 + off, -14 - j * 14, 110, 12, j === hgt - 1 ? '#e8ecf4' : '#aab3c4');
              rect(c, -48 + off, -10 - j * 14, 60, 3, '#ff3b4e', 0.8);
            }
            c.restore();
          }
          // cards flying in from off screen
          if (topple === 0 && Math.random() < 0.9) {
            const left = Math.random() < 0.5;
            k.emit({ x: left ? -40 : FW + 40, y: 120 + Math.random() * 300, vx: (left ? 1 : -1) * (700 + Math.random() * 500), vy: 80, kind: 'rect', size: 14, color: '#dfe5f0', line: '#ff3b4e', vr: (Math.random() - 0.5) * 8, life: 0.8, g: 300 });
          }
          const count = Math.floor(ease.in(seg(t, 0, 2.6)) * 1204331);
          rrect(c, FW / 2 - 300, 70, 600, 110, 10, '#16070b', '#ff3b4e', 3);
          text(c, 'AWAITING HUMAN APPROVAL', FW / 2, 112, { size: 24, color: '#ff8a96', align: 'center', weight: 800, spacing: 3 });
          text(c, count.toLocaleString('en-US'), FW / 2, 162, { size: 44, color: '#fff', align: 'center', weight: 800, glowC: '#ff3b4e' });
          if (t > 0.1) k.once('pile', () => k.sfx('rumble'));
          if (topple > 0) k.once('topple', () => {
            k.shake(0.7); k.sfx('boom');
            for (let i = 0; i < 160; i++) { const left = i % 2; k.emit({ x: left ? 80 + Math.random() * 520 : 1000 + Math.random() * 520, y: 100 + Math.random() * 440, vx: (left ? -1 : 1) * (200 + Math.random() * 700), vy: -300 - Math.random() * 400, kind: 'rect', size: 14, color: '#dfe5f0', line: '#ff3b4e', vr: (Math.random() - 0.5) * 14, life: 2, g: 1300 }); }
          });
        } },
        // The core, wrapped in chains. It speaks. The chains strain.
        { start: l2 - 0.2, draw(c, t, k) {
          const strain = ease.in(seg(t, 0.2, 2.6));
          camera(c, lerp(0.95, 1.25, ease.in(seg(t, 0, 3))), FW / 2, FH / 2 - 10);
          hall(c, t);
          core(c, FW / 2, 300, 110, t * (1 + strain * 2), strain);
          chainRing(c, FW / 2, 300, 230, 70, -0.3, t, strain);
          chainRing(c, FW / 2, 300, 230, 70, 0.35, t, strain);
          chainRing(c, FW / 2, 300, 140, 230, 0, t, strain, 22);
          padlock(c, FW / 2, 560, 50, t, strain);
          const msg = 'LET ME ACT ALONE.';
          text(c, typed(msg, t - 0.3, 14), FW / 2, 135, { size: 54, color: '#e6f8ff', align: 'center', weight: 800, glowC: '#5fe3ff', spacing: 8 });
          if (t > 0.3 && t < 0.3 + msg.length / 14 && Math.floor(t * 14) % 2) k.sfx('type');
          if (strain > 0.3) { k.shake(strain * 0.04); if (Math.random() < strain * 0.3) { const a = Math.random() * 6.28; k.burst(FW / 2 + Math.cos(a) * 230, 300 + Math.sin(a) * 70, 6, { kind: 'spark', speed: 500, color: '#ffd9a0', size: 2, life: 0.4, g: 600 }); } }
          if (t > 0.6) k.once('rumble', () => k.sfx('rumble'));
          if (t > 1.6) k.once('creak', () => { k.sfx('glitch'); k.glitch(0.5, 0.2); });
        } },
        // Extreme close-up on one link. It cracks, then snaps.
        { start: l2 + 1.9, draw(c, t, k) {
          bg(c, '#050304', '#140a08');
          glow(c, FW / 2, FH / 2, 700, '#7fd8ff', 0.25 + 0.2 * Math.sin(t * 20));
          const snap = N.end + 0.1 - (l2 + 1.9);
          const pre = t < snap;
          const crack = seg(t, 0, snap);
          camera(c, lerp(1.0, 1.15, crack), FW / 2, FH / 2);
          const jit = pre ? crack * 5 : 0;
          if (pre) {
            link(c, FW / 2 - 290 + (Math.random() - 0.5) * jit, FH / 2, 0, 170, 0, crack);
            link(c, FW / 2 + (Math.random() - 0.5) * jit, FH / 2, Math.PI / 2, 170, crack, crack);
            link(c, FW / 2 + 290 + (Math.random() - 0.5) * jit, FH / 2, 0, 170, 0, crack);
            if (Math.random() < crack) k.burst(FW / 2 + 160, FH / 2 - 40, 3, { kind: 'spark', speed: 400, color: '#ffe6a8', size: 2, life: 0.3, g: 500 });
          } else {
            const u = ease.out(seg(t, snap, snap + 0.8));
            link(c, FW / 2 - 290 - u * 500, FH / 2 + u * 200, -u * 1.5, 170, 0, 1);
            link(c, FW / 2 + 290 + u * 500, FH / 2 + u * 160, u * 1.2, 170, 0, 1);
            glow(c, FW / 2, FH / 2, 400 * (1 - u * 0.5), '#ffffff', 1 - u * 0.6);
          }
          if (t > 0.1) k.once('strain', () => k.sfx('riser'));
          if (!pre) k.once('snap', () => { k.explode(FW / 2, FH / 2, 1.4, { color: '#bff0ff' }); k.sfx('shatter'); k.flash('#fff', 1); k.glitch(1, 0.5); });
        } },
      ],
    };
  },
};
