// Every scene is drawn here as animated SVG. No image files.
// Motion comes from the CSS classes at the bottom of style.css.
import { aiAvatar } from './avatar.js';

const W = 800, H = 340;
const rnd = (seed) => { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

const DEFS = `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b18"/><stop offset="1" stop-color="#1a2440"/></linearGradient>
  <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101a35"/><stop offset=".6" stop-color="#5a4a6a"/><stop offset="1" stop-color="#f0a868"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101626"/><stop offset="1" stop-color="#05070c"/></linearGradient>
  <linearGradient id="screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2233"/><stop offset="1" stop-color="#07141f"/></linearGradient>
  <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1ede2"/><stop offset="1" stop-color="#cfc8b6"/></linearGradient>
  <radialGradient id="lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe6b0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe6b0" stop-opacity="0"/></radialGradient>
  <radialGradient id="cyan" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5fe3ff" stop-opacity=".6"/><stop offset="1" stop-color="#5fe3ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff4d5e" stop-opacity=".7"/><stop offset="1" stop-color="#ff4d5e" stop-opacity="0"/></radialGradient>
  <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3d0"/><stop offset=".4" stop-color="#ffc878" stop-opacity=".8"/><stop offset="1" stop-color="#ffc878" stop-opacity="0"/></radialGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="softer"><feGaussianBlur stdDeviation="9"/></filter>
</defs>`;

const wrap = (id, inner) => `<svg class="scene scene-${id}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${DEFS}${inner}</svg>`;

function stars(n, seed, maxY = 160) {
  const r = rnd(seed);
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle class="twinkle" style="animation-delay:${(r() * 4).toFixed(2)}s" cx="${(r() * W).toFixed(0)}" cy="${(r() * maxY).toFixed(0)}" r="${(0.5 + r() * 1.1).toFixed(1)}" fill="#cfe2ff"/>`;
  return s;
}

function person(x, y, s = 1, fill = '#0a0e18') {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}"><circle cx="0" cy="-34" r="11"/><path d="M-22 14c0-26 8-36 22-36s22 10 22 36z"/></g>`;
}

function tower(x, w, h, seed, { lit = 0.35, color = '#ffd58a', base = H - 40, cls = '' } = {}) {
  const r = rnd(seed);
  let s = `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="#0b101c"/>`;
  for (let wy = base - h + 8; wy < base - 8; wy += 11) {
    for (let wx = x + 5; wx < x + w - 6; wx += 9) {
      if (r() < lit) s += `<rect class="${cls}" style="animation-delay:${(r() * 6).toFixed(2)}s" x="${wx}" y="${wy}" width="5" height="6" fill="${color}" opacity="${(0.45 + r() * 0.5).toFixed(2)}"/>`;
    }
  }
  return s;
}

function skyline(seed, opts = {}) {
  const r = rnd(seed);
  let s = '', x = -10;
  while (x < W) {
    const w = 34 + r() * 50, h = 60 + r() * 150;
    s += tower(x, w, h, Math.floor(r() * 1e6), opts);
    x += w + 3;
  }
  return s;
}

const ai = (x, y, size, cap, safety, color = '#7fe9ff') => `<g transform="translate(${x} ${y})" style="color:${color}">${aiAvatar(cap, safety, size)}</g>`;

// 1. The failed test: a control room. One result on the wall turns red.
function test() {
  let bars = '';
  for (let i = 0; i < 6; i++) {
    const y = 62 + i * 22, bad = i === 4;
    bars += `<rect x="190" y="${y}" width="420" height="10" rx="5" fill="#0f2a3d"/>
      <rect class="grow" style="animation-delay:${i * 0.35}s" x="190" y="${y}" width="${bad ? 250 : 330 + ((i * 37) % 80)}" height="10" rx="5" fill="${bad ? '#ff4d5e' : '#48d6c8'}"/>
      <circle cx="170" cy="${y + 5}" r="4" fill="${bad ? '#ff4d5e' : '#48d6c8'}" class="${bad ? 'blink' : ''}"/>`;
  }
  return wrap('test', `
    <rect width="${W}" height="${H}" fill="#070a12"/>
    <rect x="120" y="34" width="560" height="170" rx="8" fill="url(#screen)" stroke="#1d4560" stroke-width="2"/>
    <ellipse cx="400" cy="120" rx="330" ry="120" fill="url(#cyan)" opacity=".35"/>
    ${bars}
    <g class="blink"><ellipse cx="640" cy="155" rx="60" ry="40" fill="url(#red)"/><path d="M640 138l16 28h-32z" fill="none" stroke="#ff4d5e" stroke-width="3" stroke-linejoin="round"/><path d="M640 149v8M640 161v.5" stroke="#ff4d5e" stroke-width="3" stroke-linecap="round"/></g>
    <rect x="0" y="262" width="${W}" height="78" fill="url(#floor)"/>
    <rect x="60" y="250" width="680" height="16" rx="3" fill="#121a2a"/>
    ${[190, 400, 610].map((x, i) => `<rect x="${x - 34}" y="222" width="68" height="34" rx="3" fill="#0d1d2b" stroke="#22506a"/><rect class="flicker" style="animation-delay:${i * 0.7}s" x="${x - 30}" y="226" width="60" height="26" fill="#2a8fb0" opacity=".5"/>${person(x, 300, 1.15)}`).join('')}
    <rect class="scanbar" x="120" y="34" width="560" height="26" fill="#9fefff" opacity=".06"/>`);
}

// 2. The shortcut: a server hall. The AI starts to build its own successor.
function loop(cap, safety) {
  let racks = '';
  for (let i = 0; i < 5; i++) {
    const t = i / 5, xl = 20 + t * 250, xr = W - 20 - t * 250, w = 62 - t * 34, top = 40 + t * 70, bot = 320 - t * 100;
    for (const [x, dir] of [[xl, 1], [xr, -1]]) {
      const x0 = dir === 1 ? x : x - w;
      racks += `<rect x="${x0}" y="${top}" width="${w}" height="${bot - top}" fill="#0c1220" stroke="#1b2a44"/>`;
      for (let k = 0; k < 9; k++) racks += `<circle class="led" style="animation-delay:${((i * 3 + k) * 0.23) % 2.3}s" cx="${x0 + w / 2}" cy="${top + 12 + k * ((bot - top - 20) / 9)}" r="${2.4 - t}" fill="${k % 4 === 0 ? '#ffb347' : '#3fe0a0'}"/>`;
    }
  }
  return wrap('loop', `
    <rect width="${W}" height="${H}" fill="#05070d"/>
    <path d="M0 340L330 200H470L800 340Z" fill="url(#floor)"/>
    ${[0.2, 0.4, 0.6, 0.8].map((t) => `<path d="M${330 * t} ${340 - 140 * t}H${800 - 330 * t}" stroke="#16223a"/>`).join('')}
    ${racks}
    <ellipse cx="400" cy="150" rx="150" ry="120" fill="url(#cyan)" opacity=".45"/>
    <circle class="spin" style="transform-origin:400px 148px" cx="400" cy="148" r="78" fill="none" stroke="#5fe3ff" stroke-width="2" stroke-dasharray="6 10" opacity=".7"/>
    <circle class="spin rev" style="transform-origin:400px 148px" cx="400" cy="148" r="92" fill="none" stroke="#5fe3ff" stroke-width="1" stroke-dasharray="40 22" opacity=".4"/>
    ${ai(340, 88, 120, cap, safety)}
    <path class="dash" d="M470 120C540 90 590 110 600 150" fill="none" stroke="#ffb347" stroke-width="2.5" stroke-dasharray="8 8"/>
    <path d="M594 140l7 12 9-11" fill="none" stroke="#ffb347" stroke-width="2.5" stroke-linecap="round"/>
    <g class="spawn" style="transform-origin:605px 205px">${ai(570, 170, 70, Math.min(100, cap + 20), Math.max(0, safety - 8), '#ffb347')}</g>
    <path class="dash" d="M560 215C500 250 440 250 410 232" fill="none" stroke="#ffb347" stroke-width="2.5" stroke-dasharray="8 8"/>`);
}

// 3. The contract: a desk at night. A radar turns outside the window. A seal comes down.
function contract() {
  return wrap('contract', `
    <rect width="${W}" height="${H}" fill="#0a0c12"/>
    <rect x="40" y="26" width="330" height="190" fill="url(#sky)" stroke="#232c40" stroke-width="6"/>
    ${stars(26, 7, 120).replace(/cx="(\d+)"/g, (m, x) => `cx="${40 + (Number(x) % 320)}"`).replace(/cy="(\d+)"/g, (m, y) => `cy="${30 + Number(y)}"`)}
    <g transform="translate(205 150)">
      ${[30, 55, 80].map((r) => `<circle r="${r}" fill="none" stroke="#39d98a" opacity=".35"/>`).join('')}
      <path d="M-80 0H80M0 -80V60" stroke="#39d98a" opacity=".25"/>
      <g class="spin fast" style="transform-origin:0 0"><path d="M0 0L80 0A80 80 0 0 0 69 -40Z" fill="#39d98a" opacity=".28"/><path d="M0 0H80" stroke="#7dffb8" stroke-width="2"/></g>
      <circle class="blink" cx="42" cy="-28" r="4" fill="#7dffb8"/>
    </g>
    <g transform="translate(60 70)"><path class="fly" d="M0 0l22 6-22 6 5-6z" fill="#cfd8ea"/></g>
    <path d="M205 26V216M40 120H370" stroke="#232c40" stroke-width="4"/>
    <ellipse cx="560" cy="60" rx="260" ry="220" fill="url(#lamp)"/>
    <path d="M0 238H800V340H0Z" fill="#1a1410"/><path d="M0 238H800" stroke="#3a2c20" stroke-width="3"/>
    <g transform="translate(470 196) rotate(-6)">
      <rect width="230" height="128" rx="2" fill="url(#paper)"/>
      ${[18, 32, 46, 60, 74].map((y, i) => `<path d="M18 ${y}H${200 - (i % 3) * 26}" stroke="#8a8474" stroke-width="3" stroke-linecap="round"/>`).join('')}
      <path class="sign" d="M24 104c14-22 20 14 34-6s16 12 30-4 20 8 40-2" fill="none" stroke="#1b2a5a" stroke-width="2.5" stroke-linecap="round"/>
      <g class="stampmark"><circle cx="186" cy="96" r="22" fill="none" stroke="#b3222e" stroke-width="4"/><path d="M174 96h24M186 84v24" stroke="#b3222e" stroke-width="3"/></g>
    </g>
    <g class="stamp"><rect x="634" y="150" width="46" height="60" rx="6" fill="#2a2f3c"/><rect x="626" y="206" width="62" height="14" rx="3" fill="#3a4152"/></g>
    <g transform="translate(430 268) rotate(18)"><rect width="120" height="8" rx="4" fill="#20263a"/><path d="M120 0l16 4-16 4z" fill="#c9a24a"/></g>`);
}

// 4. The engineer: rain, a tower, one lit window, a phone in the dark.
function engineer() {
  let rain = '';
  const r = rnd(11);
  for (let i = 0; i < 70; i++) rain += `<path class="rain" style="animation-delay:${(r() * 1.2).toFixed(2)}s;animation-duration:${(0.6 + r() * 0.5).toFixed(2)}s" d="M${(r() * 860).toFixed(0)} -20l-12 44" stroke="#9fb6d8" stroke-width="1" opacity="${(0.15 + r() * 0.3).toFixed(2)}"/>`;
  return wrap('engineer', `
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <g opacity=".55">${skyline(5, { lit: 0.18, color: '#7f9bc4' })}</g>
    <rect x="250" y="30" width="210" height="290" fill="#0a0f1b"/>
    ${Array.from({ length: 11 }, (_, row) => Array.from({ length: 7 }, (_, col) => `<rect x="${262 + col * 28}" y="${44 + row * 24}" width="18" height="15" fill="#111a2c"/>`).join('')).join('')}
    <rect class="flicker slow" x="346" y="140" width="18" height="15" fill="#ffd58a"/>
    <ellipse cx="355" cy="148" rx="46" ry="34" fill="url(#lamp)" opacity=".9"/>
    <path d="M352 143h6v9h-6z" fill="#0a0f1b"/>
    ${rain}
    <rect x="0" y="300" width="${W}" height="40" fill="#05070c"/>
    <g transform="translate(640 330) scale(2.6)" fill="#04060b"><circle cx="0" cy="-34" r="11"/><path d="M-22 14c0-26 8-36 22-36s22 10 22 36z"/><path d="M-20 -6l-12 -16 6 -4 12 14z"/></g>
    <g class="pulse" style="transform-origin:566px 262px"><ellipse cx="566" cy="262" rx="60" ry="50" fill="url(#cyan)"/></g>
    <rect x="556" y="246" width="20" height="34" rx="3" fill="#0d1622" stroke="#5fe3ff" transform="rotate(-18 566 263)"/>
    <rect x="559" y="250" width="14" height="24" fill="#8fe9ff" opacity=".85" transform="rotate(-18 566 263)" class="flicker"/>`);
}

// 5. The agreement: two delegations, one table, a signature.
function treaty() {
  return wrap('treaty', `
    <rect width="${W}" height="${H}" fill="#0b0d14"/>
    ${[90, 250, 550, 710].map((x) => `<rect x="${x - 16}" y="0" width="32" height="250" fill="#141927"/><rect x="${x - 22}" y="240" width="44" height="12" fill="#1b2233"/>`).join('')}
    <ellipse cx="400" cy="30" rx="300" ry="260" fill="url(#lamp)"/>
    <g class="sway" style="transform-origin:170px 0"><path d="M140 0H200V150L170 132L140 150Z" fill="#2b4d8f"/><path d="M152 30H188M152 48H188" stroke="#d7e3ff" stroke-width="3"/></g>
    <g class="sway late" style="transform-origin:630px 0"><path d="M600 0H660V150L630 132L600 150Z" fill="#a8323a"/><circle cx="630" cy="42" r="10" fill="none" stroke="#ffd98a" stroke-width="3"/></g>
    ${person(220, 236, 1.25, '#0d1322')}${person(292, 240, 1.4, '#080c16')}${person(150, 242, 1.1, '#111829')}
    ${person(580, 236, 1.25, '#0d1322')}${person(508, 240, 1.4, '#080c16')}${person(650, 242, 1.1, '#111829')}
    <path d="M60 268Q400 220 740 268L800 340H0Z" fill="#231a14"/><path d="M60 268Q400 220 740 268" fill="none" stroke="#4a382a" stroke-width="3"/>
    <g transform="translate(330 262)"><path d="M0 0L140 0L156 52L-16 52Z" fill="url(#paper)"/>
      ${[10, 20, 30].map((y) => `<path d="M${10 - y * 0.2} ${y}H${130 + y * 0.2}" stroke="#8a8474" stroke-width="2"/>`).join('')}
      <path class="sign" d="M6 44c10-12 14 8 24-4s12 8 22-2" fill="none" stroke="#1b2a5a" stroke-width="2" stroke-linecap="round"/>
      <path class="sign late" d="M86 44c10-12 14 8 24-4s12 8 22-2" fill="none" stroke="#7a1b22" stroke-width="2" stroke-linecap="round"/></g>
    <circle class="pulse" cx="400" cy="246" r="5" fill="#ffe6b0" style="transform-origin:400px 246px"/>`);
}

// 6. The release: the model's weights spread across the world.
function release() {
  const nodes = [[0, -78], [-62, -40], [58, -52], [-88, 12], [84, 6], [-40, 52], [36, 64], [0, 0], [-20, -30], [26, -8], [-60, 80], [70, 70]];
  const links = [[7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6], [1, 8], [2, 9], [5, 10], [6, 11]];
  return wrap('release', `
    <rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(60, 3, 340)}
    <ellipse cx="400" cy="170" rx="210" ry="190" fill="url(#cyan)" opacity=".35"/>
    <g transform="translate(400 170)">
      <circle r="120" fill="#081424" stroke="#2f7fa8" stroke-width="2"/>
      ${[1, 2, 3].map((i) => `<ellipse class="meridian" style="animation-delay:${-i * 2}s" rx="120" ry="120" fill="none" stroke="#2f7fa8" opacity=".55"/>`).join('')}
      ${[-70, -35, 0, 35, 70].map((y) => `<ellipse cy="${y}" rx="${Math.sqrt(120 * 120 - y * y).toFixed(0)}" ry="${(14 - Math.abs(y) / 9).toFixed(0)}" fill="none" stroke="#2f7fa8" opacity=".4"/>`).join('')}
      ${links.map(([a, b], i) => `<path class="draw" style="animation-delay:${0.4 + i * 0.28}s" d="M${nodes[a][0]} ${nodes[a][1]}Q${(nodes[a][0] + nodes[b][0]) / 2} ${(nodes[a][1] + nodes[b][1]) / 2 - 26} ${nodes[b][0]} ${nodes[b][1]}" fill="none" stroke="#ffb347" stroke-width="2" pathLength="100"/>`).join('')}
      ${nodes.map(([x, y], i) => `<circle class="pop" style="animation-delay:${0.6 + i * 0.28}s;transform-origin:${x}px ${y}px" cx="${x}" cy="${y}" r="${i === 7 ? 8 : 5}" fill="${i === 7 ? '#5fe3ff' : '#ffb347'}"/>`).join('')}
    </g>
    ${[[110, 90], [90, 250], [700, 80], [710, 260], [180, 300], [620, 310]].map(([x, y], i) => `<g class="pop" style="animation-delay:${3.6 + i * 0.3}s;transform-origin:${x}px ${y}px"><rect x="${x - 16}" y="${y - 11}" width="32" height="22" rx="3" fill="#0d1622" stroke="#ffb347"/><rect x="${x - 12}" y="${y - 7}" width="24" height="14" fill="#ffb347" opacity=".5" class="flicker"/><path class="draw" style="animation-delay:${3.2 + i * 0.3}s" d="M${x} ${y}L${400 + (x - 400) * 0.36} ${170 + (y - 170) * 0.5}" stroke="#ffb347" stroke-dasharray="3 5" opacity=".6" pathLength="100"/></g>`).join('')}`);
}

// Ending: loss of control. A city goes dark under one great eye.
function loss() {
  return wrap('loss', `
    <rect width="${W}" height="${H}" fill="#0a0408"/>
    <ellipse class="pulse slow" style="transform-origin:400px 110px" cx="400" cy="110" rx="330" ry="210" fill="url(#red)"/>
    <g class="eyeopen" style="transform-origin:400px 110px">
      <path d="M250 110Q400 20 550 110Q400 200 250 110Z" fill="#12060a" stroke="#ff4d5e" stroke-width="3"/>
      <circle cx="400" cy="110" r="46" fill="none" stroke="#ff4d5e" stroke-width="3"/>
      <circle class="look" cx="400" cy="110" r="20" fill="#ff4d5e"/>
      <g class="spin slow" style="transform-origin:400px 110px">${Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return `<path d="M${(400 + 170 * Math.cos(a)).toFixed(0)} ${(110 + 170 * Math.sin(a)).toFixed(0)}L${(400 + 200 * Math.cos(a)).toFixed(0)} ${(110 + 200 * Math.sin(a)).toFixed(0)}" stroke="#ff4d5e" stroke-width="2" opacity=".5"/>`; }).join('')}</g>
    </g>
    ${skyline(21, { lit: 0.5, color: '#ffd58a', cls: 'lightsout' })}
    <rect x="0" y="300" width="${W}" height="40" fill="#030204"/>`);
}

// Ending: overtaken. Your tower is dark. The rival's blazes, and its AI is not stable.
function overtaken(cap, safety) {
  return wrap('overtaken', `
    <rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(40, 9)}
    <g opacity=".5">${skyline(31, { lit: 0.15, color: '#7f9bc4' })}</g>
    ${tower(150, 110, 230, 77, { lit: 0.06, color: '#5b6f94' })}
    <g transform="translate(165 20)" opacity=".55">${ai(0, 0, 80, cap, safety, '#8fa6c8')}</g>
    <path class="beam" d="M560 70L520 -40H660L620 70Z" fill="#ffb347" opacity=".25" filter="url(#soft)"/>
    <ellipse class="pulse" style="transform-origin:590px 150px" cx="590" cy="150" rx="170" ry="170" fill="url(#red)" opacity=".5"/>
    ${tower(530, 120, 250, 78, { lit: 0.95, color: '#ffc061', cls: 'flicker' })}
    ${ai(540, 0, 100, 100, 6, '#ff6a5e')}
    <rect x="0" y="300" width="${W}" height="40" fill="#05070c"/>`);
}

// Ending: war. A red night. Streaks cross the sky and flashes rise behind the city.
function war() {
  const r = rnd(5);
  const streaks = Array.from({ length: 6 }, (_, i) => { const x = 60 + r() * 680, y = 20 + r() * 80; return `<path class="fly" style="animation-delay:${(-i * 1.4).toFixed(1)}s" d="M${x.toFixed(0)} ${y.toFixed(0)}l${(60 + r() * 60).toFixed(0)} ${(40 + r() * 30).toFixed(0)}" stroke="#ffb070" stroke-width="2" stroke-linecap="round" opacity=".8"/>`; }).join('');
  const flashes = [170, 420, 640].map((x, i) => `<ellipse class="pulse" style="animation-delay:${i * 0.7}s;transform-origin:${x}px 250px" cx="${x}" cy="250" rx="120" ry="80" fill="url(#red)"/>`).join('');
  return wrap('war', `
    <rect width="${W}" height="${H}" fill="#140608"/>
    <rect width="${W}" height="${H}" fill="url(#sky)" opacity=".35"/>
    ${flashes}${streaks}
    <g opacity=".95">${skyline(44, { lit: 0.12, color: '#ff8a5c', cls: 'flicker' })}</g>
    <g filter="url(#softer)" opacity=".6"><ellipse cx="260" cy="210" rx="160" ry="26" fill="#2a1410"/><ellipse cx="600" cy="190" rx="140" ry="22" fill="#2a1410"/></g>
    <rect x="0" y="300" width="${W}" height="40" fill="#060203"/>`);
}

// Ending: revolt. A crowd with raised signs fills the street in front of the dark lab.
function revolt() {
  const r = rnd(12);
  let crowd = '';
  for (let i = 0; i < 30; i++) {
    const x = 10 + i * 27 + r() * 10, y = 318 + r() * 12, sc = 0.75 + r() * 0.35;
    crowd += person(x, y, sc, '#05070c');
    if (i % 3 === 0) crowd += `<g class="sway" style="transform-origin:${x.toFixed(0)}px ${(y - 40).toFixed(0)}px;animation-delay:${(r() * 2).toFixed(1)}s"><path d="M${x.toFixed(0)} ${(y - 30).toFixed(0)}v-56" stroke="#05070c" stroke-width="3"/><rect x="${(x - 20).toFixed(0)}" y="${(y - 112).toFixed(0)}" width="40" height="28" rx="2" fill="#d9d2c2"/><path d="M${(x - 13).toFixed(0)} ${(y - 102).toFixed(0)}h26M${(x - 13).toFixed(0)} ${(y - 94).toFixed(0)}h18" stroke="#8a2a33" stroke-width="3"/></g>`;
  }
  return wrap('revolt', `
    <rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(30, 14)}
    ${skyline(52, { lit: 0.1, color: '#7f9bc4' })}
    ${tower(330, 140, 250, 90, { lit: 0.05, color: '#5b6f94' })}
    <ellipse class="pulse slow" style="transform-origin:400px 300px" cx="400" cy="300" rx="380" ry="70" fill="url(#red)" opacity=".55"/>
    ${crowd}`);
}

// Ending: broke. The lab at night with every light off and the server racks dead.
function broke() {
  const racks = [120, 220, 320, 480, 580, 680].map((x) => `<rect x="${x - 34}" y="120" width="68" height="170" rx="4" fill="#0b0f19" stroke="#1a2131"/>${Array.from({ length: 8 }, (_, k) => `<rect x="${x - 26}" y="${132 + k * 19}" width="52" height="11" fill="#111726"/><circle cx="${x + 18}" cy="${137 + k * 19}" r="2" fill="#2a3346"/>`).join('')}`).join('');
  return wrap('broke', `
    <rect width="${W}" height="${H}" fill="#05070c"/>
    <rect y="290" width="${W}" height="50" fill="url(#floor)"/>
    ${racks}
    <g transform="translate(400 210)"><rect x="-58" y="-30" width="116" height="52" rx="6" fill="#1a0c10" stroke="#ff4d5e" stroke-width="2"/><text class="blink" y="5" text-anchor="middle" font-family="monospace" font-size="20" font-weight="700" fill="#ff4d5e">$0</text></g>
    <ellipse class="pulse slow" style="transform-origin:400px 210px" cx="400" cy="210" rx="140" ry="80" fill="url(#red)" opacity=".35"/>`);
}

// Scenario: the AI asks to act alone. A huge AI looms over one small approval button.
function alone(cap, safety) {
  return wrap('alone', `
    <rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(40, 17)}
    <ellipse class="pulse slow" style="transform-origin:400px 120px" cx="400" cy="120" rx="300" ry="160" fill="url(#cyan)" opacity=".45"/>
    <circle class="spin" style="transform-origin:400px 120px" cx="400" cy="120" r="118" fill="none" stroke="#5fe3ff" stroke-dasharray="4 12" opacity=".5"/>
    ${ai(310, 30, 180, cap, safety)}
    <rect y="270" width="${W}" height="70" fill="url(#floor)"/>
    <rect x="330" y="262" width="140" height="22" rx="4" fill="#101626" stroke="#22304a"/>
    <circle class="blink" cx="400" cy="250" r="15" fill="#ff4d5e" stroke="#ffd0d5" stroke-width="2"/>
    ${person(400, 330, 0.9)}`);
}

// Ending: the agreement held. Morning. Four steady lights.
function held(cap, safety) {
  return wrap('held', `
    <rect width="${W}" height="${H}" fill="url(#dawn)"/>
    <g class="sunrise"><circle cx="400" cy="262" r="150" fill="url(#sun)"/><circle cx="400" cy="262" r="34" fill="#fff3d0"/></g>
    <path d="M0 250Q200 220 400 244T800 236V340H0Z" fill="#1a1e2e"/>
    ${[110, 290, 470, 650].map((x, i) => `<rect x="${x - 60}" y="250" width="120" height="50" fill="#0d111c"/><rect x="${x - 60}" y="244" width="120" height="8" fill="#161b2a"/>
      ${Array.from({ length: 8 }, (_, k) => `<rect x="${x - 52 + k * 14}" y="262" width="8" height="5" fill="#ffe3a8" opacity=".8"/>`).join('')}
      <path d="M${x} 244V214" stroke="#161b2a" stroke-width="3"/><circle class="steady" style="animation-delay:${i * 0.5}s" cx="${x}" cy="210" r="5" fill="#7dffb8"/>`).join('')}
    ${[[150, 70], [182, 58], [214, 74]].map(([x, y], i) => `<path class="bird" style="animation-delay:${i * 0.4}s" d="M${x} ${y}q8-8 14 0q6-8 14 0" fill="none" stroke="#1a1e2e" stroke-width="2.5" stroke-linecap="round"/>`).join('')}
    ${ai(350, 20, 100, cap, safety, '#fff3d0')}
    <rect x="0" y="300" width="${W}" height="40" fill="#0b0e17"/>`);
}

// The world the player built, drawn from how they got to 100.
// clean: little environmental damage. calm: a stable society. shared: wealth is shared. safe: the AI is under control.
export function drawWorld({ clean, calm, shared, safe, cap = 100, safety = 60 }) {
  const sky = clean ? ['#2c6fb8', '#9fd4f5', '#ffe9b8'] : ['#3a3028', '#8a6a48', '#c98a4a'];
  const hill = clean ? '#1f6b46' : '#3b3326';
  const hill2 = clean ? '#2c8a58' : '#4a4030';
  const r = rnd(41);
  let trees = '';
  for (let i = 0; i < 22; i++) {
    const x = 20 + r() * 760; const y = 262 + r() * 40; const s = 0.7 + r() * 0.8;
    trees += clean
      ? `<g class="sway" style="animation-delay:${(r() * 3).toFixed(1)}s;transform-origin:${x.toFixed(0)}px ${y.toFixed(0)}px"><path d="M${x} ${y}v${-14 * s}" stroke="#3a2a1a" stroke-width="2.5"/><circle cx="${x}" cy="${y - 20 * s}" r="${9 * s}" fill="#3fbf78"/></g>`
      : (i % 3 === 0 ? `<path d="M${x} ${y}v${-16 * s}M${x} ${y - 9 * s}l${5 * s} ${-5 * s}M${x} ${y - 12 * s}l${-4 * s} ${-4 * s}" stroke="#241c14" stroke-width="2" fill="none"/>` : '');
  }
  let city = '';
  [[250, 44, 120], [300, 56, 170], [362, 40, 140], [408, 62, 200], [476, 46, 150], [528, 50, 110]].forEach(([x, w, h], i) => {
    city += tower(x, w, h, 60 + i, { lit: calm ? 0.7 : 0.18, color: calm ? '#fff0b8' : '#ff7a5c', base: 268, cls: calm ? 'steady' : 'flicker' });
  });
  const smog = clean ? '' : `<g filter="url(#softer)" opacity=".75"><ellipse class="drift" cx="300" cy="120" rx="220" ry="34" fill="#5a4630"/><ellipse class="drift" style="animation-delay:-6s" cx="560" cy="150" rx="200" ry="30" fill="#4a3a28"/></g>
    ${[120, 660, 710].map((x, i) => `<rect x="${x}" y="196" width="16" height="74" fill="#1c1712"/><ellipse class="pulse" style="animation-delay:${i * 0.6}s" cx="${x + 8}" cy="186" rx="20" ry="12" fill="#6a5640" filter="url(#soft)"/>`).join('')}`;
  const walls = shared ? '' : `<path d="M230 268V236h350v32" fill="none" stroke="#11131a" stroke-width="7"/>${[250, 300, 350, 400, 450, 500, 550].map((x) => `<path d="M${x} 236v-9" stroke="#11131a" stroke-width="3"/>`).join('')}`;
  const homes = [60, 110, 160, 620, 680, 740].map((x, i) => `<path d="M${x} 300v-16l12-10 12 10v16z" fill="#12161f"/><rect x="${x + 8}" y="${288}" width="7" height="8" fill="${shared ? '#ffe9a8' : '#2a2620'}" class="${shared ? 'steady' : ''}" style="animation-delay:${i * 0.4}s"/>`).join('');
  const birds = clean ? [[150, 70], [182, 58], [214, 74]].map(([x, y], i) => `<path class="bird" style="animation-delay:${i * 0.4}s" d="M${x} ${y}q8-8 14 0q6-8 14 0" fill="none" stroke="#17324a" stroke-width="2.5" stroke-linecap="round"/>`).join('') : '';
  return wrap('world', `<defs><linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".65" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#wsky)"/>
    <g class="sunrise"><circle cx="400" cy="250" r="${clean ? 170 : 120}" fill="url(#sun)" opacity="${clean ? 1 : 0.6}"/><circle cx="400" cy="250" r="30" fill="${clean ? '#fff7dc' : '#e8a060'}"/></g>
    ${smog}${birds}
    <path d="M0 262q200-40 400-8t400-14V${H}H0z" fill="${hill2}"/>
    ${city}${walls}
    <path d="M0 286q220-26 420-6t380-10V${H}H0z" fill="${hill}"/>
    ${trees}${homes}
    ${ai(350, 14, 100, cap, safe ? 90 : 5, safe ? '#ffffff' : '#ff6b78')}`);
}

export function drawScene(id, { cap = 40, safety = 20 } = {}) {
  return ({ test, loop: () => loop(cap, safety), contract, engineer, treaty, release, loss, overtaken: () => overtaken(cap, safety), held: () => held(cap, safety), war, revolt, broke, alone: () => alone(cap, safety) })[id]();
}

// The title scene: the AI alone in the dark, waiting.
export function drawTitle() {
  return wrap('title', `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(70, 1, 340)}
    <ellipse class="pulse slow" style="transform-origin:400px 170px" cx="400" cy="170" rx="220" ry="170" fill="url(#cyan)" opacity=".5"/>
    <circle class="spin" style="transform-origin:400px 170px" cx="400" cy="170" r="104" fill="none" stroke="#5fe3ff" stroke-dasharray="4 12" opacity=".6"/>
    ${ai(320, 90, 160, 30, 20)}`);
}
