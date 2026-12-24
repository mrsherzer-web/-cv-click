"""Draw the raw vector data of a box as a plain map (a look at what the sources hold; also the comparison map's vector half).
Usage: python view.py out.png lon0 lat0 lon1 lat1 [metres per pixel] [labels 0|1]"""
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import shapely
import geo

def font(sz):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/freefont/FreeSans.ttf'):
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()

def bidi(s):
    """Hebrew / Arabic runs are stored in reading order; a plain left-to-right renderer needs them reversed"""
    if not s: return s
    if RAQM: return s
    rtl = sum(1 for ch in s if '\u0590' <= ch <= '\u08ff')
    return s[::-1] if rtl * 2 > len(s) else s

from PIL import features
RAQM = bool(features.check('raqm'))
ROAD = {'motorway': ('#e8743b', 9), 'trunk': ('#f09a4a', 8), 'primary': ('#f5c15a', 7), 'secondary': ('#f3e48a', 6), 'tertiary': ('#ffffff', 5), 'residential': ('#ffffff', 3.5), 'unclassified': ('#ffffff', 3.5),
        'living_street': ('#e9e9e9', 3), 'service': ('#dddddd', 2), 'track': ('#b08a5a', 1.2), 'path': ('#c56a5a', 1), 'footway': ('#d98a7a', 1), 'pedestrian': ('#e0d8e8', 2.5), 'steps': ('#d98a7a', 1), 'cycleway': ('#7a9ad9', 1), 'unknown': ('#cccccc', 1.5)}
LAND = {'forest': '#a9cf9a', 'wood': '#a9cf9a', 'scrub': '#c9dca8', 'grassland': '#d6e8b8', 'farmland': '#ece6c8', 'meadow': '#dcebbd', 'orchard': '#c3e0a4', 'vineyard': '#c3e0a4', 'park': '#c4ecb8', 'pitch': '#9fdcb0', 'residential': '#e4e0da',
        'industrial': '#e2d3e2', 'commercial': '#f0d9d9', 'retail': '#f0d9d9', 'school': '#f2efc2', 'cemetery': '#b8d4b8', 'nature_reserve': None, 'construction': '#d6d0b8', 'military': '#f0c8c8', 'quarry': '#c8c8c8', 'beach': '#f7e9b0', 'sand': '#f7e9b0'}

def draw(out, box, mpp=4.0, labels=True, marks=(), gbox=None, bar=True, fs=None):
    """box: lon0, lat0, lon1, lat1.  gbox (x0, z0, x1, z1 in the game's frame) draws exactly that frame instead; out None returns the picture"""
    if gbox is not None:
        x0, z0, x1, z1 = gbox; lo, la = geo.to_lonlat(np.array([x0, x1, x0, x1], float), np.array([z0, z0, z1, z1], float)); box = (float(min(lo)) - 0.002, float(min(la)) - 0.002, float(max(lo)) + 0.002, float(max(la)) + 0.002)
    else: x0, z0, x1, z1 = geo.box_game(*box)
    W, H = int((x1 - x0) / mpp), int((z1 - z0) / mpp)
    im = Image.new('RGB', (W, H), '#f4f1ea'); d = ImageDraw.Draw(im, 'RGBA')
    P = lambda c: [((x - x0) / mpp, (z - z0) / mpp) for x, z in c]
    def poly(g, fill, outline=None):
        for p in (g.geoms if g.geom_type.startswith('Multi') else [g]):
            if p.geom_type != 'Polygon' or p.is_empty: continue
            d.polygon(P(p.exterior.coords), fill=fill, outline=outline)
    for nm in ('land_cover', 'land', 'land_use'):
        t = geo.table(nm, box=box); gs = geo.project(geo.geoms(t)); cl = t.column('class').to_pylist() if 'class' in t.schema.names else [None] * len(gs); st = t.column('subtype').to_pylist()
        for g, c, s in zip(gs, cl, st):
            col = LAND.get(c) or LAND.get(s) or ({'forest': '#b7d8a8', 'shrub': '#d0e0b0', 'grass': '#dcebc0', 'crop': '#ece6c8', 'urban': '#e6e2dc', 'barren': '#ece8dc'}.get(s) if nm == 'land_cover' else None)
            if col: poly(g, col)
    t = geo.table('water', box=box); gs = geo.project(geo.geoms(t))
    for g in gs:
        if g.geom_type in ('Polygon', 'MultiPolygon'): poly(g, '#a8cdea')
        elif g.geom_type == 'LineString': d.line(P(g.coords), fill='#8fbfe6', width=1)
    t = geo.table('building', columns=['geometry', 'bbox'], box=box); gs = geo.project(geo.geoms(t))
    for g in gs: poly(g, '#b9a99a', '#8f8072')
    t = geo.table('segment', columns=['names', 'class', 'subtype', 'road_flags', 'geometry', 'bbox'], box=box); gs = geo.project(geo.geoms(t)); rows = t.to_pylist()
    order = sorted(range(len(rows)), key=lambda i: ROAD.get(rows[i]['class'] or 'unknown', ('#ccc', 1))[1])
    for casing in (True, False):
        for i in order:
            r = rows[i]; g = gs[i]
            if r['subtype'] == 'rail':
                if not casing: d.line(P(g.coords), fill='#555555', width=max(1, int(2 / mpp * 2)))
                continue
            col, w = ROAD.get(r['class'] or 'unknown', ('#cccccc', 1.5)); px = max(1, int(round(w * 2.2 / mpp)))
            if casing:
                if w >= 2: d.line(P(g.coords), fill='#8a8a8a', width=px + 2)
            else: d.line(P(g.coords), fill=col, width=px)
    if labels:
        f = font(fs or max(9, int(34 / mpp))); seen = {}
        for i in order:
            r = rows[i]; n = geo.name_of(r['names'])
            if not n or r['class'] in ('footway', 'path', 'steps', 'track'): continue
            g = gs[i]
            if g.length < 60: continue
            m = g.interpolate(0.5, normalized=True); key = n
            if key in seen and math.hypot(seen[key][0] - m.x, seen[key][1] - m.y) < 260: continue
            seen[key] = (m.x, m.y); q = P([(m.x, m.y)])[0]
            d.text((q[0] + 3, q[1] - 5), bidi(n), fill='#1c1c1c', font=f, stroke_width=2, stroke_fill='#ffffff')
        t = geo.table('infrastructure', columns=['names', 'class', 'subtype', 'geometry', 'bbox'], box=box); gs2 = geo.project(geo.geoms(t)); f2 = font(int(fs * 1.15) if fs else max(10, int(40 / mpp)))
        for g, r in zip(gs2, t.to_pylist()):
            if r['class'] in ('viewpoint', 'traffic_signals') and g.geom_type == 'Point':
                q = P([(g.x, g.y)])[0]
                if r['class'] == 'viewpoint':
                    d.ellipse((q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5), fill='#d0301a'); n = geo.name_of(r['names'])
                    if n: d.text((q[0] + 7, q[1] - 7), bidi(n), fill='#a01a0a', font=f2, stroke_width=2, stroke_fill='#ffffff')
                else: d.ellipse((q[0] - 2, q[1] - 2, q[0] + 2, q[1] + 2), fill='#209020')
    for (lon, lat, text, col) in marks:
        x, z = geo.to_game(lon, lat); q = P([(float(x), float(z))])[0]; d.ellipse((q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6), outline=col, width=3); d.text((q[0] + 8, q[1] + 2), bidi(text), fill=col, font=font(max(11, int(44 / mpp))), stroke_width=2, stroke_fill='#ffffff')
    # scale bar, north
    if bar: bar = 500 if (x1 - x0) > 3000 else 100; d.rectangle((20, H - 30, 20 + bar / mpp, H - 24), fill='#000000'); d.text((20, H - 50), '%d m' % bar, fill='#000000', font=font(14)); d.text((W - 40, 12), 'N', fill='#000000', font=font(20)); d.line((W - 33, 60, W - 33, 36), fill='#000000', width=2); d.polygon([(W - 33, 30), (W - 38, 42), (W - 28, 42)], fill='#000000')
    if out is None: return im
    im.save(out); return W, H

if __name__ == '__main__':
    a = sys.argv; box = [float(v) for v in a[2:6]]
    print(draw(a[1], box, float(a[6]) if len(a) > 6 else 4.0, (a[7] != '0') if len(a) > 7 else True))
