// The player's name, signed in cursive on every order. Asked once, kept in this browser.
const KEY = 'signName';
export const getName = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setName = (n) => { try { localStorage.setItem(KEY, n); } catch { /* storage is optional */ } };
// Load the signature face early, so a name can be measured before the first order appears.
export const fontReady = (document.fonts?.load('40px Signature') ?? Promise.resolve()).catch(() => {});

// Lays a name out in the signature face: the letter shapes to fill, and the pen's path through them.
// Both are in font units with y up. Letters the face lacks are skipped. Returns null when nothing can be drawn.
import { GLYPHS } from './glyphs.js';
const shift = (d, dx) => d.replace(/([MLQCZHV])([^MLQCZHV]*)/g, (_, c, nums) => c + nums.trim().split(/[\s,]+/).filter(Boolean).map((v, i) => (c === 'V' || (c !== 'H' && i % 2) ? v : String(+v + dx))).join(' '));
export function layoutName(name) {
  let x = 0; let fill = ''; let pen = ''; let prev = ''; const strokes = [];
  for (const ch of name) {
    const g = GLYPHS.g[ch];
    if (!g) continue;
    x += GLYPHS.kern[prev + ch] || 0;
    if (g.o) fill += shift(g.o, x);
    for (const s of g.s) {
      let d = '';
      for (let i = 0; i < s.length; i += 2) d += `${i ? 'L' : 'M'}${s[i] + x} ${s[i + 1]}`;
      strokes.push(d); pen += d;
    }
    x += g.a; prev = ch;
  }
  if (!pen) return null;
  return { fill, pen, strokes, width: x, asc: GLYPHS.asc, desc: GLYPHS.desc, ink: GLYPHS.ink };
}
