"""Cuts the outlines of the trailer's letters out of Fraunces (OFL) into film/title/letters.json.
   python film/title/letters.py
Every letter: advance width, and outer lines with their holes, as points in units of the capital height."""
import json, math, os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from shapely.geometry import LineString
from shapely.ops import polygonize, unary_union
from fontTools.pens.recordingPen import DecomposingRecordingPen
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FONT = os.path.join(ROOT, "film/type/Fraunces-variable.woff2")
CUTS = {"w800": (800, "NORTHSTAR"), "w700": (700, "ANOPEN-WORLDEXPERIENCE"), "w600": (600, "AGAMEBYMUTASIMURREHMAN"), "w500": (500, "AGAMEBYMUTASIMURREHMAN"),
        # The lines inside the film: in the sky, and painted on the road.
        "w650": (650, "EVERYCITYHASASTORY.EVERYROADLEADSSOMEWHERE.THEWORLDISYOURSTODISCOVER.")}

def flat(cmds, step):
    loops, here, pts = [], None, []
    def curve(f, n): pts.extend(f((i + 1) / n) for i in range(n))
    for op, a in cmds:
        if op == "moveTo": pts = [a[0]]; here = a[0]
        elif op == "lineTo": pts.append(a[0]); here = a[0]
        elif op == "qCurveTo":
            on = list(a)
            for i in range(len(on) - 1):
                c = on[i]; e = on[-1] if i == len(on) - 2 else ((on[i][0] + on[i + 1][0]) / 2, (on[i][1] + on[i + 1][1]) / 2)
                p = here; bend = math.dist(p, c) + math.dist(c, e); n = max(2, min(14, math.ceil(bend / step)))
                curve(lambda t: tuple((1 - t) ** 2 * p[k] + 2 * t * (1 - t) * c[k] + t * t * e[k] for k in (0, 1)), n); here = e
        elif op == "curveTo":
            p, c, d, e = here, *a; n = max(3, min(16, math.ceil((math.dist(p, c) + math.dist(c, d) + math.dist(d, e)) / step)))
            curve(lambda t: tuple((1 - t) ** 3 * p[k] + 3 * t * (1 - t) ** 2 * c[k] + 3 * t * t * (1 - t) * d[k] + t ** 3 * e[k] for k in (0, 1)), n); here = e
        elif op in ("closePath", "endPath"):
            q = [pts[0]]
            for v in pts[1:]:
                if math.dist(v, q[-1]) > 1: q.append(v)
            if math.dist(q[0], q[-1]) <= 1: q.pop()
            loops.append(q)
    return loops
def wound(p, loops):
    """How often the lines run round a point. The font counts everything that is not zero as ink."""
    n = 0
    for q in loops:
        for i in range(len(q)):
            (x1, y1), (x2, y2) = q[i - 1], q[i]
            if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1: n += 1 if y2 > y1 else -1
    return n
def whole(loops):
    """The strokes of a letter lie over each other. Melt them into one shape."""
    lines = unary_union([LineString(q + [q[0]]) for q in loops])
    ink = unary_union([f for f in polygonize(lines) if wound(f.representative_point().coords[0], loops)]).buffer(0.5, join_style=2).buffer(-0.5, join_style=2).simplify(0.6)
    return list(ink.geoms) if ink.geom_type == "MultiPolygon" else [ink]

out = {}
for name, (weight, text) in CUTS.items():
    f = instantiateVariableFont(TTFont(FONT), {"wght": weight}); cap = f["OS/2"].sCapHeight; glyphs, cmap = f.getGlyphSet(), f.getBestCmap(); cut = {}
    for ch in sorted(set(text)):
        g = glyphs[cmap[ord(ch)]]; pen = DecomposingRecordingPen(glyphs); g.draw(pen)
        r = lambda ring: [[round(x / cap, 4), round(y / cap, 4)] for x, y in list(ring.coords)[:-1]]
        ink = whole(flat(pen.value, 45)); parts = [{"line": r(q.exterior), "holes": [r(h) for h in q.interiors]} for q in ink]
        if len(ink) > 1: print(name, ch, "has", len(ink), "parts")
        xs = [x for q in ink for x in (q.bounds[0], q.bounds[2])]
        cut[ch] = {"wide": round(g.width / cap, 4), "from": round(min(xs) / cap, 4), "to": round(max(xs) / cap, 4), "parts": parts}
    out[name] = cut
path = os.path.join(ROOT, "film/title/letters.json"); json.dump(out, open(path, "w"), separators=(",", ":")); print(path, os.path.getsize(path))
