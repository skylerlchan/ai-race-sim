// Share your run: two portrait pages (1080 by 1350, the size Instagram and X show in full).
// Page 1 is the journey, an S-curve through the seven years with what the player signed each year.
// Page 2 is how the world moved: the indicator chart, the principles they acted on, the abilities they unlocked.
// The pages are drawn as SVG, painted to a canvas, and saved as a two-page PDF or a PNG, or shared.
import { WORDS as W } from './words.js';
import { icon, iconG } from './icons.js';

const PW = 1080, PH = 1350;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FONT = '"Avenir Next Condensed", "Avenir Next", "DIN Alternate", "Helvetica Neue", Arial, sans-serif';
const TONE = { good: '#3fe0a8', warn: '#ffc24d', bad: '#ff5468' };
const BRANCH = { cap: '#b08cff', safety: '#3fe0a8', people: '#ffc24d', geo: '#5aa9ff' };
const KEYS = ['risk', 'unrest', 'tension', 'peer', 'income'];
const LINE = { risk: '#ff5468', unrest: '#ffc24d', tension: '#5aa9ff', peer: '#b08cff', income: '#3fe0a8' };
const GOLD = '#ffd23f';
// Where each social button posts. paste: the site's composer takes a pasted picture.
const NETS = {
  x: { paste: true, url: (t, u) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}` },
  fb: { paste: false, url: (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  ig: { paste: false, url: () => 'https://www.instagram.com/' },
  li: { paste: true, url: (t, u) => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(`${t} ${u}`)}` },
};

// Splits text into lines that fit a width, measured on a canvas in the page font.
const ctx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
function wrap(text, size, max, weight = 400, lines = 2) {
  if (!ctx) return [text];
  ctx.font = `${weight} ${size}px ${FONT}`;
  const out = [];
  let cur = '';
  for (const w of String(text ?? '').split(/\s+/)) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].replace(/\s*\S*$/, '…'); }
  return out;
}
const textWidth = (t, size, weight = 400) => { if (!ctx) return t.length * size * 0.5; ctx.font = `${weight} ${size}px ${FONT}`; return ctx.measureText(t).width; };
const tspans = (lines, x, lh) => lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('');

const frame = (inner, n) => `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}" font-family='${FONT}'>
  <defs>
    <radialGradient id="glow" cx="80%" cy="8%" r="70%"><stop offset="0" stop-color="#1c2a48"/><stop offset="1" stop-color="#070a0f"/></radialGradient>
    <pattern id="dots" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#ffffff" opacity=".05"/></pattern>
  </defs>
  <rect width="${PW}" height="${PH}" fill="url(#glow)"/><rect width="${PW}" height="${PH}" fill="url(#dots)"/>
  <rect x="28" y="28" width="${PW - 56}" height="${PH - 56}" rx="6" fill="none" stroke="#d9b45a" stroke-opacity=".3" stroke-width="2"/>
  <text x="80" y="100" fill="#d9b45a" font-size="20" font-weight="700" letter-spacing="7">${esc(W.share.brand)}</text>
  <text x="${PW - 80}" y="100" fill="#d9b45a" font-size="20" font-weight="700" text-anchor="end" letter-spacing="5">0${n} / 02</text>
  <line x1="80" x2="${PW - 80}" y1="124" y2="124" stroke="#d9b45a" stroke-opacity=".35" stroke-width="2"/>
  ${inner}
</svg>`;

function footer(url) {
  return `<line x1="80" x2="${PW - 80}" y1="${PH - 130}" y2="${PH - 130}" stroke="#1f2a3a" stroke-width="2"/>
    <text x="80" y="${PH - 76}" fill="#e9eef7" font-size="28" font-weight="800" letter-spacing="2">${esc(W.share.cta.toUpperCase())}</text>
    <text x="${PW - 80}" y="${PH - 76}" fill="${GOLD}" font-size="26" font-weight="600" text-anchor="end">${esc(url)}</text>`;
}

// Page 1: the journey. Four rows of the S, two stops a row; the path turns at the edges.
function journeyPage(d) {
  const tone = TONE[d.tone] || TONE.bad;
  const head = wrap(String(d.head).toUpperCase(), 72, PW - 160, 800, 2);
  const headY = 214, sub = headY + (head.length - 1) * 74 + 60;
  const top = sub + 130, gap = 228, L = 120, R = PW - 120, XS = [300, 780];
  const rowY = (r) => top + r * gap;
  // the stops, in order along the S
  const stops = d.years.map((y, i) => { const r = Math.floor(i / 2), k = i % 2; return { ...y, i, x: r % 2 ? XS[1 - k] : XS[k], y: rowY(r) }; });
  // the S from the start dot to stop k: across a row, then a half circle down to the next row
  const sPath = (k) => {
    let p = `M${L} ${rowY(0)}`;
    for (let r = 0; ; r++) {
      const y = rowY(r), ltr = r % 2 === 0;
      if (Math.floor(k / 2) === r) return `${p} H${stops[k].x}`;
      p += ` H${ltr ? R : L} A${gap / 2} ${gap / 2} 0 0 ${ltr ? 1 : 0} ${ltr ? R : L} ${y + gap}`;
    }
  };
  const played = d.years.filter((y) => y.lv).length, end = stops[Math.max(0, played - 1)];
  const nodes = stops.map((s) => {
    const reached = !!s.lv, last = reached && s.i === played - 1, col = !reached ? '#2a3850' : last ? tone : GOLD;
    const w = 400;
    const scen = wrap(s.choice ? s.title : W.replay.noOrder, 20, w, 400, 2);
    const pick = s.choice ? wrap(s.choice, 30, w, 700, 2) : [];
    let y = s.y + 46, out = '';
    out += `<text x="${s.x}" y="${s.y - 26}" fill="${reached ? col : '#3a4558'}" font-size="26" font-weight="700" text-anchor="middle">${s.year}</text>`;
    out += `<circle cx="${s.x}" cy="${s.y}" r="${last ? 15 : 11}" fill="${col}" stroke="#070a0f" stroke-width="6"/>`;
    if (last) out += `<circle cx="${s.x}" cy="${s.y}" r="26" fill="none" stroke="${tone}" stroke-width="2" opacity=".6"/>`;
    if (!reached) return out + `<text x="${s.x}" y="${y}" fill="#3a4558" font-size="22" text-anchor="middle">${esc(W.replay.notReached)}</text>`;
    out += `<text x="${s.x}" y="${y}" fill="#8b98ad" font-size="20" text-anchor="middle">${tspans(scen, s.x, 24)}</text>`;
    y += (scen.length - 1) * 24 + 38;
    if (pick.length) {
      out += `<text x="${s.x}" y="${y}" fill="#ffffff" font-size="30" font-weight="700" text-anchor="middle">${tspans(pick.map((l, j) => (j ? l : `✓ ${l}`)), s.x, 33)}</text>`;
      y += (pick.length - 1) * 33 + 16;
    }
    if (s.lens) {
      const lw = Math.min(w, textWidth(s.lens, 18, 600) + 28);
      out += `<rect x="${s.x - lw / 2}" y="${y}" width="${lw}" height="30" rx="15" fill="#241d44"/><text x="${s.x}" y="${y + 21}" fill="#cbbcff" font-size="18" font-weight="600" text-anchor="middle">${esc(s.lens)}</text>`;
    }
    return out;
  }).join('');
  const inner = `
    <text x="80" y="${headY}" fill="${tone}" font-size="72" font-weight="800" letter-spacing="1">${tspans(head, 80, 74)}</text>
    <text x="80" y="${sub}" fill="#a9b5c7" font-size="30">${esc(W.share.sub(d.reached))}</text>
    <path d="${sPath(stops.length - 1)}" fill="none" stroke="#2a3850" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 14"/>
    <defs><linearGradient id="trail" x1="0" y1="${rowY(0)}" x2="0" y2="${end.y}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${GOLD}"/><stop offset="1" stop-color="${tone}"/></linearGradient></defs>
    ${played ? `<path d="${sPath(played - 1)}" fill="none" stroke="${end.y === rowY(0) ? GOLD : 'url(#trail)'}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
    <circle cx="${L}" cy="${rowY(0)}" r="7" fill="${GOLD}"/><text x="${L}" y="${rowY(0) - 22}" fill="#8b98ad" font-size="18" font-weight="600" text-anchor="middle" letter-spacing="2">${esc(W.share.start)}</text>
    ${nodes}
    ${footer(d.url)}`;
  return frame(inner, 1);
}

// Page 2: what the choices did. The chart, the principles, the abilities.
function worldPage(d) {
  const cx = 80, cw = PW - 160, cy = 290, ch = 280, n = d.years.length;
  const X = (i) => cx + (i + 0.5) * (cw / n), Y = (v) => cy + ch - ((v - 0.8) / 5.7) * ch;
  const played = d.years.filter((y) => y.lv).length;
  let chart = `<rect x="${cx}" y="${cy}" width="${cw}" height="${Y(5.5) - cy}" fill="#ff5468" opacity=".1"/><text x="${cx + 14}" y="${cy + 30}" fill="#ff8a98" font-size="18" letter-spacing="4">${esc(W.replay.shut)}</text>`;
  for (let v = 1; v <= 5; v++) chart += `<line x1="${cx}" x2="${cx + cw}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1c2636" stroke-width="2"/>`;
  for (const k of [...KEYS.filter((k) => k !== d.blown), ...(d.blown ? [d.blown] : [])]) {
    const j = KEYS.indexOf(k), hot = k === d.blown;
    const pts = [[cx, Y(d.start[j])], ...d.years.slice(0, played).map((y, i) => [X(i), Y(y.lv[j]) + (j - 2) * 3])];
    chart += `<polyline points="${pts.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${LINE[k]}" stroke-width="${hot ? 7 : 4}" stroke-linejoin="round" stroke-linecap="round" opacity="${hot || !d.blown ? 1 : 0.55}"/>`;
    chart += pts.slice(1).map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="${hot ? 8 : 5}" fill="${LINE[k]}"/>`).join('');
  }
  chart += d.years.map((y, i) => `<text x="${X(i)}" y="${cy + ch + 40}" fill="${y.lv ? GOLD : '#3a4558'}" font-size="22" font-weight="700" text-anchor="middle">${y.year}</text>`).join('');
  let lx = cx;
  const legend = KEYS.map((k) => { const t = W.stats[k], s = `<circle cx="${lx + 8}" cy="${cy - 30}" r="8" fill="${LINE[k]}"/><text x="${lx + 24}" y="${cy - 22}" fill="${k === d.blown ? '#fff' : '#a9b5c7'}" font-size="22" font-weight="${k === d.blown ? 700 : 400}">${esc(t)}</text>`; lx += textWidth(t, 22) + 60; return s; }).join('');

  // principles, most used first
  const tally = new Map();
  d.years.forEach((y) => { if (y.choice && y.lens) tally.set(y.lens, (tally.get(y.lens) || 0) + 1); });
  let px = cx, py = 712;
  const chips = [...tally].sort((a, b) => b[1] - a[1]).map(([lens, c]) => {
    const label = c > 1 ? `${lens}  ×${c}` : lens, w = textWidth(label, 22, 600) + 36;
    if (px + w > PW - 80) { px = cx; py += 54; }
    const s = `<rect x="${px}" y="${py}" width="${w}" height="40" rx="20" fill="#241d44"/><text x="${px + 18}" y="${py + 27}" fill="#cbbcff" font-size="22" font-weight="600">${esc(label)}</text>`;
    px += w + 12;
    return s;
  }).join('');

  // abilities, as icon tiles with names, two columns
  // the moral theories behind this ending, as in the report
  const th = W.points?.[d.key]?.theories || [];
  const ty = py + 120;
  const theories = th.map(([who, idea], i) => {
    const y = ty + 20 + i * 54;
    return `<text x="${cx}" y="${y}" fill="#5d6a80" font-size="20" font-weight="600" letter-spacing="2">0${i + 1}</text>
      <text x="${cx + 52}" y="${y}" fill="${GOLD}" font-size="26" font-weight="800" letter-spacing="1">${esc(wrap(who.toUpperCase(), 26, 330, 800, 1)[0])}</text>
      <text x="${cx + 410}" y="${y}" fill="#c9d3e2" font-size="24">${esc(wrap(idea, 24, cw - 410, 400, 1)[0])}</text>
      ${i < th.length - 1 ? `<line x1="${cx}" x2="${cx + cw}" y1="${y + 22}" y2="${y + 22}" stroke="#1f2a3a" stroke-width="2" stroke-dasharray="4 6"/>` : ''}`;
  }).join('');
  const abs = d.years.flatMap((y) => y.buys || []);
  const ay = (th.length ? ty + 20 + th.length * 54 + 70 : py + 124), colW = (PW - 160) / 2, maxRows = Math.max(1, Math.floor((PH - 170 - ay) / 58));
  const shown = abs.slice(0, maxRows * 2);
  const tiles = shown.map((a, i) => {
    const x = cx + (i % 2) * colW, y = ay + Math.floor(i / 2) * 58, c = BRANCH[a.branch] || GOLD;
    return `<rect x="${x}" y="${y}" width="44" height="44" rx="11" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-opacity=".6" stroke-width="2"/>
      <g transform="translate(${x + 22} ${y + 22})" color="${c}">${iconG(a.icon, 1.05)}</g>
      <text x="${x + 60}" y="${y + 30}" fill="#e9eef7" font-size="24" font-weight="600">${esc(wrap(a.name, 24, colW - 80, 600, 1)[0])}</text>`;
  }).join('') + (abs.length > shown.length ? `<text x="${cx}" y="${ay + Math.ceil(shown.length / 2) * 58 + 26}" fill="#8b98ad" font-size="22">${esc(W.share.more(abs.length - shown.length))}</text>` : '');

  const inner = `
    <text x="80" y="204" fill="#ffffff" font-size="56" font-weight="800" letter-spacing="1">${esc(W.share.page2.toUpperCase())}</text>
    ${legend}${chart}
    <text x="80" y="${692}" fill="#d9b45a" font-size="20" font-weight="700" letter-spacing="5">${esc(W.share.principles)}</text>
    ${chips || `<text x="80" y="742" fill="#5d6a80" font-size="22">${esc(W.replay.noOrder)}</text>`}
    ${th.length ? `<text x="80" y="${ty - 30}" fill="#d9b45a" font-size="20" font-weight="700" letter-spacing="5">${esc(W.share.theories)}</text>${theories}` : ''}
    <text x="80" y="${ay - 22}" fill="#d9b45a" font-size="20" font-weight="700" letter-spacing="5">${esc(W.share.abilities(abs.length))}</text>
    ${tiles || `<text x="80" y="${ay + 26}" fill="#5d6a80" font-size="22">${esc(W.share.none)}</text>`}
    ${footer(d.url)}`;
  return frame(inner, 2);
}

export const sharePages = (d) => [journeyPage(d), worldPage(d)];

// One SVG page painted on a canvas at full size.
async function paint(svg) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = PW; c.height = PH;
  c.getContext('2d').drawImage(img, 0, 0);
  return c;
}
const blobOf = (c, type, q) => new Promise((ok) => c.toBlob(ok, type, q));

// A PDF with one JPEG per page. PDF points: 1080 by 1350 px becomes 576 by 720 pt (8 by 10 inches).
async function pdfOf(canvases) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
  const jpgs = await Promise.all(canvases.map(async (c) => new Uint8Array(await (await blobOf(c, 'image/jpeg', 0.92)).arrayBuffer())));
  const n = canvases.length, kids = canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  jpgs.forEach((jpg, i) => {
    const p = 3 + i * 3, draw = 'q 576 0 0 720 0 0 cm /Im0 Do Q';
    obj(p, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 576 720] /Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`));
    obj(p + 1, () => put(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
    obj(p + 2, () => { put(`<< /Type /XObject /Subtype /Image /Width ${PW} /Height ${PH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); put(jpg); put('\nendstream'); });
  });
  const xref = len, count = 3 + n * 3;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${offs.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// The PDF and the first page as a PNG, without the sheet (used by tools/timeline-mock.html checks).
export async function shareFiles(d) { const cs = await Promise.all(sharePages(d).map(paint)); return { pdf: await pdfOf(cs), png: await blobOf(cs[0], 'image/png') }; }

// The share sheet: both pages as a preview, then every way out.
export function openShare(d) {
  const S = W.share, pages = sharePages(d);
  const text = S.post(d.head, d.reached);
  const veil = document.createElement('div');
  veil.className = 'share-veil';
  const NETICON = { x: 'netx', fb: 'netfb', ig: 'netig', li: 'netli' };
  veil.innerHTML = `<div class="share-sheet" role="dialog" aria-label="${esc(S.title)}">
    <div class="sh-top"><span class="seal">${icon('share', 14)} ${esc(S.kick)}</span><span>${esc(S.size)}</span></div>
    <button class="share-x" aria-label="${esc(S.close)}">${icon('close', 16)}</button>
    <h2 class="sh-title">${esc(S.title)}</h2><p class="share-lead">${esc(S.lead)}</p>
    <div class="share-pages">${pages.map((p, i) => `<figure style="--i:${i}"><img alt="${esc(S.pageAlt(i + 1))}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(p)}"><figcaption><b>0${i + 1}</b>${esc(S.pageName(i + 1))}</figcaption></figure>`).join('')}</div>
    <div class="share-acts">
      <div class="sh-group"><span class="sh-label">${esc(S.save)}</span>
        <button class="sbtn primary" data-act="pdf">${icon('download', 17)}<span>${esc(S.pdf)}</span></button>
        <button class="sbtn" data-act="png">${icon('image', 17)}<span>${esc(S.png)}</span></button>
        <button class="sbtn" data-act="copy">${icon('link', 17)}<span>${esc(S.copy)}</span></button>
        ${navigator.share ? `<button class="sbtn" data-act="native">${icon('share', 17)}<span>${esc(S.native)}</span></button>` : ''}
      </div>
      <div class="sh-group"><span class="sh-label">${esc(S.postTo)}</span>
        ${Object.keys(NETS).map((k) => `<button class="snet ${k}" data-net="${k}" aria-label="${esc(S[k])}" title="${esc(S[k])}">${icon(NETICON[k], 20)}</button>`).join('')}
      </div>
    </div>
    <p class="share-note" role="status"></p>
  </div>`;
  document.body.append(veil);
  const close = () => { veil.remove(); removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  veil.addEventListener('click', (e) => { if (e.target === veil) close(); });
  veil.querySelector('.share-x').addEventListener('click', close);
  let canv = null;
  let painting = null;
  const ready = () => (painting ??= Promise.all(pages.map(paint)).then((cs) => (canv = cs)));
  ready(); // start painting now, so the picture is ready when a button is clicked
  const pngs = () => ready().then((cs) => Promise.all(cs.map((c) => blobOf(c, 'image/png'))));
  const note = veil.querySelector('.share-note');
  const say = (t) => { note.textContent = t; note.classList.add('lit'); };
  // A social button: the post always carries the picture of the run.
  // Phones (and Safari) share the image files straight into the app. Elsewhere the picture is copied
  // (X, LinkedIn: paste it into the post) or saved (Facebook, Instagram: attach it), and the site opens.
  veil.querySelectorAll('[data-net]').forEach((b) => b.addEventListener('click', async () => {
    const net = NETS[b.dataset.net], files = canv && (await pngs()).map((blob, i) => new File([blob], S.file('png', i + 1), { type: 'image/png' }));
    if (files && navigator.canShare?.({ files }) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files, text: `${text} ${d.url}` }); } catch { /* closed */ }
      return;
    }
    const tab = window.open('about:blank', '_blank'); // opened inside the click, so it is not blocked
    const first = ready().then((cs) => blobOf(cs[0], 'image/png'));
    let copied = false;
    if (net.paste && navigator.clipboard?.write && window.ClipboardItem) {
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': first })]); copied = true; } catch { /* falls back to saving */ }
    }
    if (!copied) save(await first, S.file('png'));
    if (tab) tab.location.href = net.url(text, d.url); else window.open(net.url(text, d.url), '_blank');
    say(copied ? S.pasteIt(S.site[b.dataset.net]) : S.attachIt(S.site[b.dataset.net]));
  }));
  const busy = async (b, fn) => { const sp = b.querySelector('span') || b, t = sp.textContent; b.disabled = true; sp.textContent = S.working; let done = null; try { done = await fn(); } finally { b.disabled = false; sp.textContent = done || t; } };
  veil.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => busy(b, async () => {
    const act = b.dataset.act;
    if (act === 'copy') { await navigator.clipboard?.writeText(`${text} ${d.url}`); return S.copied; }
    const cs = await ready();
    if (act === 'pdf') save(await pdfOf(cs), S.file('pdf'));
    if (act === 'png') save(await blobOf(cs[0], 'image/png'), S.file('png'));
    if (act === 'native') {
      const files = (await pngs()).map((blob, i) => new File([blob], S.file('png', i + 1), { type: 'image/png' }));
      const data = navigator.canShare?.({ files }) ? { files, text, url: d.url } : { text, url: d.url };
      try { await navigator.share(data); } catch { /* the player closed the sheet */ }
    }
  })));
}
