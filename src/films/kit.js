// Drawing helpers shared by every film. All coordinates are film units (1600 x 680).
export const FW = 1600, FH = 680;

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a)); // 0..1 progress of t between a and b
export const ease = {
  out: (x) => 1 - (1 - x) ** 3,
  in: (x) => x * x * x,
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2),
  back: (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
};
export const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
export const typed = (s, t, cps = 28) => s.slice(0, Math.max(0, Math.floor(t * cps)));
export const blink = (t, hz = 2) => Math.sin(t * Math.PI * 2 * hz) > 0;

// Move the camera: zoom about the point (cx, cy) and put it at the frame's center.
export function camera(c, zoom = 1, cx = FW / 2, cy = FH / 2, rot = 0) {
  c.translate(FW / 2, FH / 2); c.rotate(rot); c.scale(zoom, zoom); c.translate(-cx, -cy);
}

export function bg(c, top, bottom, x = -400, y = -400, w = FW + 800, h = FH + 800) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}

export function glow(c, x, y, r, color, a = 1) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = a;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'transparent');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

export function text(c, s, x, y, { size = 32, color = '#fff', font = 'ui-monospace, Menlo, monospace', align = 'left', weight = 600, glowC = null, alpha = 1, baseline = 'alphabetic', spacing = 0 } = {}) {
  c.save();
  c.globalAlpha = alpha;
  c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align; c.textBaseline = baseline;
  if (spacing) c.letterSpacing = `${spacing}px`;
  if (glowC) { c.shadowColor = glowC; c.shadowBlur = size * 0.6; }
  c.fillStyle = color;
  c.fillText(s, x, y);
  c.restore();
}

export function rect(c, x, y, w, h, color, a = 1) { c.save(); c.globalAlpha = a; c.fillStyle = color; c.fillRect(x, y, w, h); c.restore(); }

export function rrect(c, x, y, w, h, r, fill, stroke, lw = 2) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

// A server rack with blinking lights. hot (0..1) turns the lights red and fast.
export function rack(c, x, y, w, h, t, seed, { color = '#38d6ff', hot = 0, body = '#0b1019' } = {}) {
  const r = rnd(seed);
  c.fillStyle = body; c.fillRect(x, y, w, h);
  c.strokeStyle = '#1c2636'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
  const rows = Math.floor(h / 14);
  for (let i = 0; i < rows; i++) {
    const yy = y + 6 + i * 14;
    c.fillStyle = '#121a28'; c.fillRect(x + 5, yy, w - 10, 10);
    for (let j = 0; j < 3; j++) {
      const ph = r() * 10, sp = 1 + r() * 4 + hot * 8;
      const on = Math.sin(t * sp + ph) > 0.2 - hot;
      c.fillStyle = on ? (hot > 0.5 && r() < 0.7 ? '#ff3b4e' : color) : '#18324a';
      c.fillRect(x + w - 14 - j * 8, yy + 3, 4, 4);
    }
  }
}

// A standing person in silhouette; feet at (x, y). s = height scale (1 = 160 units tall).
export function person(c, x, y, s = 1, color = '#05070c', { arm = 0, lean = 0 } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(lean); c.fillStyle = color;
  c.beginPath(); c.arc(0, -142, 17, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(-26, -120); c.quadraticCurveTo(0, -128, 26, -120); c.lineTo(22, -55); c.lineTo(-22, -55); c.closePath(); c.fill();
  c.fillRect(-20, -58, 16, 58); c.fillRect(4, -58, 16, 58);
  c.save(); c.translate(24, -116); c.rotate(-arm); c.fillRect(-6, 0, 12, 62); c.restore();
  c.save(); c.translate(-24, -116); c.rotate(0.05); c.fillRect(-6, 0, 12, 62); c.restore();
  c.restore();
}

// A seated person at a desk, seen from behind-ish; desk top at y.
export function seated(c, x, y, s = 1, color = '#05070c') {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color;
  c.beginPath(); c.arc(0, -98, 16, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(-28, 0); c.quadraticCurveTo(-30, -78, 0, -80); c.quadraticCurveTo(30, -78, 28, 0); c.closePath(); c.fill();
  c.restore();
}

// A monitor with a lit screen. Returns the screen rectangle so content can be drawn into it.
export function monitor(c, x, y, w, h, { glowC = '#3ad0ff', a = 1, stand = true } = {}) {
  if (stand) { c.fillStyle = '#0a0d14'; c.fillRect(x + w / 2 - 8, y + h, 16, 30); c.fillRect(x + w / 2 - 40, y + h + 26, 80, 8); }
  rrect(c, x - 8, y - 8, w + 16, h + 16, 8, '#0a0d14');
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#0d2538'); g.addColorStop(1, '#06121c');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  glow(c, x + w / 2, y + h / 2, Math.max(w, h) * 0.9, glowC, 0.12 * a);
  return { x, y, w, h };
}

// City skyline across the frame, lit windows. base = ground y.
export function skyline(c, seed, base, { n = 26, color = '#070a12', lit = 0.35, win = '#ffd58a', minH = 80, maxH = 360, x0 = -200, x1 = FW + 200, t = 0, dark = 0 } = {}) {
  const r = rnd(seed);
  let x = x0;
  while (x < x1) {
    const w = 50 + r() * 90, h = minH + r() * (maxH - minH);
    c.fillStyle = color; c.fillRect(x, base - h, w, h);
    for (let wy = base - h + 10; wy < base - 10; wy += 16) for (let wx = x + 8; wx < x + w - 10; wx += 14) {
      const k = r();
      if (k < lit && k * 7 + wx * 0.001 > dark * 2.4) { c.fillStyle = win; c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.7 + k * 40) ** 2; c.fillRect(wx, wy, 6, 8); c.globalAlpha = 1; }
    }
    x += w + 4 + r() * 10;
  }
}

// The AI's eye: an iris ring with a pupil. open 0..1, color e.g. '#5fe3ff' or '#ff3b4e'.
export function eye(c, x, y, r, t, color = '#5fe3ff', open = 1, look = 0) {
  c.save(); c.translate(x, y);
  glow(c, 0, 0, r * 2.2, color, 0.22 * open);
  c.beginPath(); c.ellipse(0, 0, r * 1.6, r * open, 0, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#02050a'; c.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  for (let i = 0; i < 4; i++) { c.beginPath(); c.strokeStyle = color; c.globalAlpha = 0.25 + i * 0.2; c.lineWidth = r * 0.06; c.arc(look * r * 0.3, 0, r * (0.95 - i * 0.18), t * (i % 2 ? -1 : 1) * (0.6 + i * 0.3), t * (i % 2 ? -1 : 1) * (0.6 + i * 0.3) + Math.PI * 1.4); c.stroke(); }
  c.globalAlpha = 1;
  c.beginPath(); c.fillStyle = color; c.arc(look * r * 0.3, 0, r * 0.22, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.fillStyle = '#fff'; c.arc(look * r * 0.3 - r * 0.07, -r * 0.07, r * 0.06, 0, Math.PI * 2); c.fill();
  c.restore();
}

// A wireframe globe turning; land shown as dots. Returns a projector (lon, lat) -> {x, y, front}.
export function globe(c, cx, cy, r, rot, { color = '#2a90c8', land = '#5fd3ff', tilt = 0.35 } = {}) {
  const proj = (lon, lat) => {
    const a = lon + rot, cl = Math.cos(lat);
    const x3 = Math.sin(a) * cl, y3 = Math.sin(lat), z3 = Math.cos(a) * cl;
    const y2 = y3 * Math.cos(tilt) - z3 * Math.sin(tilt), z2 = y3 * Math.sin(tilt) + z3 * Math.cos(tilt);
    return { x: cx + x3 * r, y: cy - y2 * r, front: z2 > 0 };
  };
  const g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#0f2a44'); g.addColorStop(1, '#030912');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  glow(c, cx, cy, r * 1.35, color, 0.25);
  c.strokeStyle = color; c.globalAlpha = 0.35; c.lineWidth = 1.2;
  for (let lat = -60; lat <= 60; lat += 30) { c.beginPath(); for (let lon = 0; lon <= 360; lon += 6) { const p = proj(lon * Math.PI / 180, lat * Math.PI / 180); if (p.front) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } c.stroke(); }
  for (let lon = 0; lon < 360; lon += 30) { c.beginPath(); for (let lat = -90; lat <= 90; lat += 6) { const p = proj(lon * Math.PI / 180, lat * Math.PI / 180); if (p.front) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } c.stroke(); }
  c.globalAlpha = 1;
  // rough continents as dot clouds: [lon, lat, spread lon, spread lat, count]
  const r2 = rnd(7);
  for (const [lo, la, sl, sa, n] of [[-100, 45, 30, 15, 90], [-60, -15, 15, 22, 60], [15, 50, 22, 10, 60], [20, 5, 18, 22, 80], [90, 45, 45, 15, 140], [135, -25, 15, 9, 35]]) {
    for (let i = 0; i < n; i++) {
      const p = proj((lo + (r2() - 0.5) * 2 * sl) * Math.PI / 180, (la + (r2() - 0.5) * 2 * sa) * Math.PI / 180);
      if (p.front) { c.fillStyle = land; c.globalAlpha = 0.65; c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
    }
  }
  c.globalAlpha = 1;
  return proj;
}

// A glowing arc from one point to another, drawn up to prog (0..1). Returns the head point.
export function arc(c, x1, y1, x2, y2, lift, prog, color, width = 3) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - lift;
  const at = (u) => ({ x: (1 - u) ** 2 * x1 + 2 * (1 - u) * u * mx + u * u * x2, y: (1 - u) ** 2 * y1 + 2 * (1 - u) * u * my + u * u * y2 });
  c.save(); c.strokeStyle = color; c.lineWidth = width; c.shadowColor = color; c.shadowBlur = 14; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1);
  for (let u = 0; u <= prog; u += 0.02) { const p = at(u); c.lineTo(p.x, p.y); }
  c.stroke(); c.restore();
  return at(prog);
}

// Horizontal scanlines over the frame.
export function scanlines(c, a = 0.12) {
  c.save(); c.globalAlpha = a; c.fillStyle = '#000';
  for (let y = 0; y < FH; y += 4) c.fillRect(-100, y, FW + 200, 2);
  c.restore();
}

// Volumetric light beam from (x, y) pointing down, spreading to width w at distance len.
export function beam(c, x, y, len, w, color, a = 0.25, ang = 0) {
  c.save(); c.translate(x, y); c.rotate(ang); c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(0, 0, 0, len);
  g.addColorStop(0, color); g.addColorStop(1, 'transparent');
  c.globalAlpha = a; c.fillStyle = g;
  c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.lineTo(w / 2, len); c.lineTo(-w / 2, len); c.closePath(); c.fill();
  c.restore();
}

// A sheet of paper with lines of text, optionally a red stamp.
export function paper(c, x, y, w, h, rot = 0, { stamp = '', seed = 1, redact = 0 } = {}) {
  const r = rnd(seed);
  c.save(); c.translate(x, y); c.rotate(rot);
  c.shadowColor = 'rgb(0 0 0 / 0.5)'; c.shadowBlur = 20; c.shadowOffsetY = 8;
  c.fillStyle = '#ece6d6'; c.fillRect(-w / 2, -h / 2, w, h);
  c.shadowColor = 'transparent';
  for (let ly = -h / 2 + 24; ly < h / 2 - 16; ly += 14) {
    const lw = (w - 40) * (0.5 + r() * 0.5);
    c.fillStyle = r() < redact ? '#111' : '#8a8576';
    c.fillRect(-w / 2 + 20, ly, lw, r() < redact ? 9 : 4);
  }
  if (stamp) {
    c.rotate(-0.2); c.strokeStyle = '#d8283c'; c.lineWidth = 4; c.strokeRect(-w * 0.38, -18, w * 0.76, 36);
    text(c, stamp, 0, 9, { size: Math.min(26, w * 0.1), color: '#d8283c', align: 'center', weight: 800 });
  }
  c.restore();
}
