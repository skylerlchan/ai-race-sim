"""Builds src/glyphs.js from fonts/signature.woff2: each letter's outline, and the line a pen would follow through it.
The pen line is the letter's skeleton (its centerline), traced into strokes ordered left to right.
Run: ~/.local/py/bin/python tools/build-glyphs.py"""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from skimage.morphology import skeletonize
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parent.parent
font = TTFont(ROOT / 'fonts/signature.woff2')
tmp = Path('/tmp') if len(sys.argv) < 2 else Path(sys.argv[1])
font.flavor = None
ttf = tmp / 'signature-build.ttf'
font.save(ttf)
font = TTFont(ttf)
UPM = font['head'].unitsPerEm
cmap = font.getBestCmap()
gs = font.getGlyphSet()
hmtx = font['hmtx']
PX = 600  # raster em size
S = PX / UPM
pil = ImageFont.truetype(str(ttf), PX)
CHARS = [chr(c) for c in list(range(32, 127)) + list(range(0xC0, 0x100)) if c in cmap]

def outline(gname):
    pen = SVGPathPen(gs, lambda v: f'{round(v)}')
    gs[gname].draw(pen)
    return pen.getCommands()

N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]

def trace(ch):
    W, H = PX * 3, PX * 3
    ox, oy = PX, PX * 2  # baseline origin in the raster
    im = Image.new('L', (W, H), 0)
    ImageDraw.Draw(im).text((ox, oy), ch, font=pil, fill=255, anchor='ls')
    a = np.array(im) > 127
    if not a.any(): return [], 0
    dist = distance_transform_edt(a)
    sk = skeletonize(a)
    pts = set(zip(*np.nonzero(sk)))
    nb = {p: [(p[0] + dy, p[1] + dx) for dy, dx in N8 if (p[0] + dy, p[1] + dx) in pts] for p in pts}
    # walk edges between nodes (pixels whose degree is not 2)
    nodes = {p for p in pts if len(nb[p]) != 2}
    seen_e = set(); edges = []
    def walk(a0, b0):
        path = [a0, b0]; prev, cur = a0, b0
        while cur not in nodes:
            nxt = [q for q in nb[cur] if q != prev and (cur, q) not in seen_e]
            if not nxt: break
            # prefer the 4-neighbour to avoid diagonal shortcuts
            nxt.sort(key=lambda q: abs(q[0] - cur[0]) + abs(q[1] - cur[1]))
            seen_e.add((cur, nxt[0])); seen_e.add((nxt[0], cur))
            prev, cur = cur, nxt[0]; path.append(cur)
            if cur == path[0]: break
        return path
    for n in nodes:
        for q in nb[n]:
            if (n, q) in seen_e: continue
            seen_e.add((n, q)); seen_e.add((q, n))
            edges.append(walk(n, q))
    for p in pts:  # pure loops with no node
        for q in nb[p]:
            if (p, q) not in seen_e:
                seen_e.add((p, q)); seen_e.add((q, p)); edges.append(walk(p, q))
    thick = float(dist[sk].max()) if sk.any() else 2
    # drop short spurs that end in a free end
    deg = {}
    for e in edges:
        for end in (e[0], e[-1]): deg[end] = deg.get(end, 0) + 1
    edges = [e for e in edges if not (len(e) < thick * 1.6 and (deg[e[0]] == 1 or deg[e[-1]] == 1) and len(edges) > 1)]
    edges = [e for e in edges if len(e) > 2 or (deg[e[0]] > 1 and deg[e[-1]] > 1)]  # short links between junctions are real ink
    # order strokes: start at the leftmost free end, keep going through the straightest continuation
    left = list(edges); strokes = []
    def heading(path, at_end=True):
        a0, b0 = (path[-1], path[max(0, len(path) - 8)]) if at_end else (path[0], path[min(len(path) - 1, 7)])
        return math.atan2(a0[0] - b0[0], a0[1] - b0[1])
    while left:
        ends = [(e[0][1], i, False) for i, e in enumerate(left)] + [(e[-1][1], i, True) for i, e in enumerate(left)]
        cur = strokes[-1][-1] if strokes else None
        if cur is not None:
            _, i, rev = min(ends, key=lambda t: (left[t[1]][-1 if t[2] else 0][0] - cur[0]) ** 2 + (t[0] - cur[1]) ** 2)
        else:
            _, i, rev = min(ends)
        e = left.pop(i); e = e[::-1] if rev else e
        stroke = list(e)
        while True:
            tip = stroke[-1]; h = heading(stroke)
            cands = [(i, False) for i, e in enumerate(left) if e[0] == tip] + [(i, True) for i, e in enumerate(left) if e[-1] == tip]
            if not cands: break
            def turn(c):
                e = left[c[0]][::-1] if c[1] else left[c[0]]
                d = math.atan2(e[min(len(e) - 1, 7)][0] - e[0][0], e[min(len(e) - 1, 7)][1] - e[0][1])
                return abs((d - h + math.pi) % (2 * math.pi) - math.pi)
            i, rev = min(cands, key=turn)
            e = left.pop(i); stroke += (e[::-1] if rev else e)[1:]
        strokes.append(stroke)
    out = []
    for st in strokes:
        st = rdp([((p[1] - ox) / S, (oy - p[0]) / S) for p in st], 4)
        out.append([v for xy in st for v in (round(xy[0]), round(xy[1]))])
    return out, thick / S

def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = np.array(pts[0]), np.array(pts[-1]); ab = b - a; L = np.hypot(*ab)
    if L < 1e-6:  # a closed loop: split at the point farthest from its start
        i = int(np.argmax([np.hypot(p[0] - a[0], p[1] - a[1]) for p in pts]))
        return rdp(pts[:i + 1], eps)[:-1] + rdp(pts[i:], eps) if 0 < i < len(pts) - 1 else pts
    d = [abs(ab[0] * (a[1] - p[1]) - ab[1] * (a[0] - p[0])) / L for p in pts[1:-1]]
    i = int(np.argmax(d)) + 1
    return rdp(pts[:i + 1], eps)[:-1] + rdp(pts[i:], eps) if d[i - 1] > eps else [pts[0], pts[-1]]

def kerning():
    pairs = {}
    want = {cmap[ord(c)]: c for c in CHARS}
    for lk in font['GPOS'].table.LookupList.Lookup:
        for st in lk.SubTable:
            if st.LookupType == 9: st = st.ExtSubTable
            if getattr(st, 'LookupType', 2) != 2: continue
            cov = st.Coverage.glyphs
            if st.Format == 1:
                for g1, ps in zip(cov, st.PairSet):
                    for pv in ps.PairValueRecord:
                        v = getattr(pv.Value1, 'XAdvance', 0) or 0
                        if v and g1 in want and pv.SecondGlyph in want: pairs.setdefault(want[g1] + want[pv.SecondGlyph], v)
            else:
                c1, c2 = st.ClassDef1.classDefs, st.ClassDef2.classDefs
                for g1 in cov:
                    if g1 not in want: continue
                    row = st.Class1Record[c1.get(g1, 0)].Class2Record
                    for g2, c in want.items():
                        v = getattr(row[c2.get(g2, 0)].Value1, 'XAdvance', 0) or 0
                        if v: pairs.setdefault(want[g1] + c, v)
    return pairs

glyphs, thick = {}, 0
for ch in CHARS:
    g = cmap[ord(ch)]
    st, t = trace(ch) if ch != ' ' else ([], 0)
    thick = max(thick, t)
    glyphs[ch] = {'a': hmtx[g][0], 'o': outline(g), 's': st}
data = {'upm': UPM, 'asc': font['hhea'].ascent, 'desc': font['hhea'].descent, 'ink': round(thick * 2 + 14), 'kern': kerning(), 'g': glyphs}
js = '// Generated by tools/build-glyphs.py from fonts/signature.woff2 (Mrs Saint Delafield, SIL Open Font License). Do not edit.\n'
js += '// For each letter: a = advance, o = outline path (font units, y up), s = pen strokes as flat x,y lists.\n'
js += 'export const GLYPHS = ' + json.dumps(data, separators=(',', ':'), ensure_ascii=False) + ';\n'
(ROOT / 'src/glyphs.js').write_text(js)
print(len(glyphs), 'glyphs', len(data['kern']), 'kern pairs', 'ink', data['ink'], round(len(js) / 1024), 'KB')
