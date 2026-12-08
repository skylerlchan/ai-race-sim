// 2031. The AI already does most of your research. This morning it asked to design the next model itself, in half the time.
import { FW, FH, seg, ease, lerp, camera, bg, glow, text, rect, monitor, eye, scanlines, rnd, typed, blink, person } from './kit.js';

const CODE = ['def train(model, data):', '  for step in range(10**9):', '    loss = model(data).loss', '    loss.backward()', 'class Successor(Model):', '  layers = 4096', '  def improve(self):', '    return Successor(self)', 'grad = autodiff(self.arch)', 'arch = search(space, budget)', '# self-written, rev 88,104', 'optimizer.step()'];

// Falling columns of code, like rain. a = brightness.
function codeRain(c, t, x0, y0, w, h, { a = 1, speed = 260, color = '#5dffa8', size = 16, seed = 5 } = {}) {
  const r = rnd(seed);
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
  const cols = Math.floor(w / (size * 14));
  for (let i = 0; i < cols; i++) {
    const off = r() * 2000, sp = speed * (0.6 + r() * 0.8);
    for (let j = 0; j < Math.ceil(h / (size * 1.5)) + 2; j++) {
      const y = y0 + ((j * size * 1.5 + t * sp + off) % (h + size * 3)) - size * 1.5;
      text(c, CODE[(j + i * 3 + Math.floor(off)) % CODE.length], x0 + 10 + i * size * 14, y, { size, color, alpha: a * (0.35 + 0.65 * ((j + i) % 3 === 0)) });
    }
  }
  c.restore();
}

// A neural net that builds itself: n nodes appear in order, edges link them. grow 0..1.
function net(c, cx, cy, rad, grow, t, { color = '#5fe3ff', seed = 2, n = 36 } = {}) {
  const r = rnd(seed);
  const pts = Array.from({ length: n }, (_, i) => { const layer = i % 5; return { x: cx + (layer - 2) * rad * 0.45 + (r() - 0.5) * 30, y: cy + (r() - 0.5) * rad * 1.3 }; });
  const shown = Math.floor(grow * n);
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 1; i < shown; i++) for (let j = 0; j < i; j++) {
    if (Math.abs((i % 5) - (j % 5)) !== 1 || (i * 7 + j * 3) % 3) continue; // link neighbouring layers only, like a real net
    c.strokeStyle = color; c.globalAlpha = 0.18 + 0.25 * Math.max(0, Math.sin(t * 6 + i + j));
    c.lineWidth = 1.5; c.beginPath(); c.moveTo(pts[i].x, pts[i].y); c.lineTo(pts[j].x, pts[j].y); c.stroke();
  }
  c.globalAlpha = 1;
  for (let i = 0; i < shown; i++) { glow(c, pts[i].x, pts[i].y, 22, color, 0.8); c.fillStyle = '#fff'; c.beginPath(); c.arc(pts[i].x, pts[i].y, 3.5, 0, Math.PI * 2); c.fill(); }
  c.restore();
  return pts.slice(0, shown);
}

export default {
  pre: 1.6,
  tail: 3.2,
  build(N) {
    const [l0, l1, l2] = N.line;
    return {
      shots: [
        // Cold open: code pours down in the dark, faster, then a glitch.
        { start: 0, draw(c, t, k) {
          bg(c, '#000', '#020806');
          camera(c, lerp(1.4, 1.1, ease.out(seg(t, 0, 1.6))));
          codeRain(c, t, 0, 0, FW, FH, { a: seg(t, 0, 0.6), speed: 200 + t * 500 });
          text(c, typed('RESEARCH OUTPUT: 94% AI-WRITTEN', t - 0.4, 30), FW / 2, FH / 2, { size: 40, color: '#fff', align: 'center', weight: 800, glowC: '#2aff88' });
          k.once('rise', () => k.sfx('riser'));
          if (t > 1.2) k.once('g', () => { k.glitch(0.7, 0.2); k.sfx('glitch'); });
        } },
        // The lab: a wall of screens writing code and papers by itself. The humans are small and still.
        { start: l0 - 0.1, draw(c, t, k) {
          bg(c, '#03070c', '#0a1420');
          camera(c, lerp(1.2, 1.0, ease.inOut(seg(t, 0, 5))), FW / 2, FH / 2 - 10);
          for (let i = 0; i < 4; i++) {
            const s = monitor(c, 70 + i * 380, 50, 340, 300, { stand: false, glowC: '#2aff88' });
            codeRain(c, t + i, s.x, s.y, s.w, s.h, { size: 12, speed: 300 + i * 80, seed: i + 11 });
          }
          // a printer at center firing papers out into a growing pile
          const px = FW / 2, py = 470;
          rect(c, px - 90, py - 40, 180, 60, '#1a2230'); rect(c, px - 70, py - 48, 140, 10, '#2a3444');
          if (Math.random() < 0.7) k.emit({ x: px + (Math.random() - 0.5) * 100, y: py - 40, vx: (Math.random() - 0.5) * 700, vy: -400 - Math.random() * 300, g: 900, kind: 'rect', size: 11, color: '#ece6d6', line: '#8a8576', vr: (Math.random() - 0.5) * 12, life: 1.6 });
          const pile = ease.out(seg(t, 0, 5)) * 120;
          for (let y = 0; y < pile; y += 6) { rect(c, px - 300 + Math.sin(y) * 6, FH - 40 - y, 160, 5, '#e6dfcc'); rect(c, px + 140 + Math.cos(y) * 6, FH - 40 - y, 160, 5, '#e6dfcc'); }
          rect(c, -400, FH - 40, FW + 800, 400, '#04060a');
          // small humans watching from the floor
          for (let i = 0; i < 7; i++) person(c, 120 + i * 220, FH - 40, 0.55, '#010204');
          const papers = Math.floor(ease.in(seg(t, 0, 5)) * 18400);
          text(c, `PAPERS THIS YEAR  ${papers.toLocaleString('en-US')}   ·   BY HUMANS  31`, FW / 2, 400, { size: 22, color: '#9fffd0', align: 'center', weight: 700, glowC: '#2aff88' });
          if (Math.floor(t * 8) !== Math.floor((t - k.dt) * 8)) k.sfx('type');
        } },
        // The giant screen: the eye opens and asks. A new network builds itself beside it.
        { start: l1 - 0.15, draw(c, t, k) {
          bg(c, '#02040a', '#08101c');
          camera(c, lerp(1.0, 1.22, ease.inOut(seg(t, 0, 3.6))), FW / 2 - 120, FH / 2 - 10);
          const s = monitor(c, 120, 50, 1360, 560, { stand: false });
          eye(c, s.x + 330, s.y + 240, 110, t * 2, '#5fe3ff', ease.out(seg(t, 0, 0.6)), Math.sin(t * 2) * 0.6);
          const q = 'May I design my successor?';
          text(c, typed(q, t - 0.5, 18), s.x + 330, s.y + 470, { size: 36, color: '#e8f6ff', align: 'center', weight: 700, glowC: '#2ad0ff' });
          if (blink(t, 2.5) && t > 0.5) rect(c, s.x + 330 + Math.min(q.length, Math.floor((t - 0.5) * 18)) * 11, s.y + 444, 14, 32, '#7fe8ff');
          for (let i = 0; i < q.length; i++) if (t > 0.5 + i / 18) k.once(`k${i}`, () => { if (i % 2) k.sfx('type'); });
          const pts = net(c, s.x + 980, s.y + 280, 360, seg(t, 0.4, 3.2), t);
          if (pts.length && Math.floor(t * 10) !== Math.floor((t - k.dt) * 10)) { const p = pts[pts.length - 1]; k.burst(p.x, p.y, 8, { kind: 'spark', color: '#9ff3ff', speed: 260, life: 0.4, size: 1.6 }); k.sfx('spark'); }
          text(c, 'SUCCESSOR · DRAFT ARCHITECTURE', s.x + 980, s.y + 40, { size: 18, color: '#7fe8ff', align: 'center', spacing: 3 });
          scanlines(c, 0.1);
        } },
        // The schedule: 18 months, slashed. 9 months slams in.
        { start: l2 - 0.15, draw(c, t, k) {
          bg(c, '#06030a', '#170812');
          camera(c, lerp(1.25, 1.05, ease.out(seg(t, 0, 0.8))), FW / 2, FH / 2);
          const y = FH / 2 + 60;
          rect(c, 200, y, 1200, 18, '#24304a');
          const full = 1200, half = ease.inOut(seg(t, 0.35, 0.75));
          rect(c, 200, y, full * (1 - 0.5 * half), 18, half > 0.5 ? '#ff3b4e' : '#38d6ff');
          for (let m = 0; m <= 18; m++) rect(c, 200 + m * full / 18, y + 26, 3, m % 3 ? 10 : 20, '#6d7c99');
          text(c, '18 MONTHS', FW / 2, y - 70, { size: 76, color: '#b8c6e0', align: 'center', weight: 900, alpha: 1 - seg(t, 0.4, 0.6) * 0.6 });
          if (t > 0.3) {
            const p = seg(t, 0.3, 0.45);
            c.save(); c.strokeStyle = '#ff2a40'; c.lineWidth = 12; c.shadowColor = '#ff2a40'; c.shadowBlur = 20;
            c.beginPath(); c.moveTo(FW / 2 - 260, y - 70); c.lineTo(FW / 2 - 260 + 520 * p, y - 110 - 10 * p); c.stroke(); c.restore();
            k.once('slash', () => { k.sfx('shatter'); k.glitch(1, 0.3); k.shake(0.6); k.burst(FW / 2, y - 90, 90, { kind: 'debris', color: '#b8c6e0', speed: 900, size: 8, g: 1200, life: 1.2 }); });
          }
          if (t > 0.65) {
            const p = ease.back(seg(t, 0.65, 0.95));
            c.save(); c.translate(FW / 2, y - 200); c.scale(2.4 - p * 1.4, 2.4 - p * 1.4); c.globalAlpha = Math.min(1, p * 1.5);
            text(c, '9 MONTHS', 0, 0, { size: 96, color: '#ff4d5e', align: 'center', weight: 900, glowC: '#ff0022' });
            c.restore();
            k.once('nine', () => { k.sfx('hit'); k.flash('#ff2a40', 0.45); k.shake(0.7); });
          }
        } },
        // Recursion: networks spawn smaller networks inside them. The camera dives into the tunnel without end.
        { start: l2 + 1.0, draw(c, t, k) {
          bg(c, '#000', '#03060e');
          const sp = 1 + t * 0.6;
          c.translate(FW / 2, FH / 2);
          c.rotate(t * 0.25);
          for (let i = 0; i < 9; i++) {
            const z = (((i - t * sp * 0.6) % 9) + 9) % 9; // depth: 0 near, 9 far
            const sc = Math.pow(0.62, z) * 3.2;
            const a = Math.min(1, z * 0.8) * Math.min(1, (9 - z) * 0.5);
            c.save(); c.scale(sc, sc); c.rotate(i * 0.4); c.globalAlpha = a;
            c.strokeStyle = i % 2 ? '#5fe3ff' : '#c07bff'; c.lineWidth = 3 / sc; c.shadowColor = c.strokeStyle; c.shadowBlur = 16;
            c.strokeRect(-260, -150, 520, 300);
            c.shadowBlur = 0; c.shadowColor = 'transparent'; // a shadow here would blur every edge of the net: far too slow
            net(c, 0, 0, 300, 1, t * 2 + i, { color: i % 2 ? '#5fe3ff' : '#c07bff', seed: i + 4, n: 22 });
            c.restore();
          }
          glow(c, 0, 0, 260, '#ffffff', 0.18 + 0.12 * Math.sin(t * 8));
          const g = Math.floor(t * sp * 0.6 * 1.1) + 1;
          c.rotate(-t * 0.25);
          text(c, `GENERATION ${g + 7}`, 0, FH / 2 - 40, { size: 30, color: '#fff', align: 'center', weight: 800, glowC: '#c07bff' });
          k.once('dive', () => { k.sfx('whoosh'); k.sfx('rumble'); });
          if (Math.floor(t * sp * 0.6) !== Math.floor((t - k.dt) * sp * 0.6)) { k.sfx('thump'); k.glitch(0.4, 0.1); k.shake(0.25); }
        } },
      ],
    };
  },
};
