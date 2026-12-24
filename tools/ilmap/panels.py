"""The comparison panels: for one box the satellite picture (untouched), the source vector map, the game seen straight from
above, and the game with the source's outlines drawn over it; all in exactly the same frame (north up, same metres per pixel),
each with the same scale bar.

Usage: python panels.py <work folder> <s2 folder> <tiles folder> <out folder> [panel ids]
tiles: the game rendered from above by the lab, <set>_<row>_<col>p.jpg; SETS gives each set's frame."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
import geo, sat, view

Image.MAX_IMAGE_PIXELS = None
SETS = {'k': (8700, -11520, 640, 0.5), 'h': (-9050, -7680, 640, 0.5), 'o': (-12250, -6240, 640, 0.5), 'w': (-12250, -9600, 640, 1.0), 'c': (6140, -12160, 640, 1.0)}      # x0, z0, metres per tile, metres per pixel
PANELS = [    # id, set, box (x0, z0, x1, z1), width in pixels
    ('k_climb', 'c', (6140, -12160, 11260, -9600), 1440), ('k_village', 'k', (8960, -10820, 10880, -9860), 1440), ('k_shdema', 'k', (9210, -10410, 9890, -10070), 1440), ('k_gate', 'k', (10260, -10620, 10980, -10260), 1440),
    ('h_all', 'w', (-12250, -9600, -5850, -3840), 1440), ('h_centre', 'h', (-7700, -5220, -6420, -4580), 1440), ('h_ind', 'h', (-8700, -6620, -6700, -5620), 1440), ('h_olga', 'o', (-11490, -5560, -10330, -4980), 1440)]

def game(tiles, st, box, W, H):
    x0, z0, TL, mpp = SETS[st]; N = int(round(TL / mpp)); i0 = int((box[0] - x0) // TL); i1 = int((box[2] - x0 - 0.01) // TL); j0 = int((box[1] - z0) // TL); j1 = int((box[3] - z0 - 0.01) // TL)
    im = Image.new('RGB', ((i1 - i0 + 1) * N, (j1 - j0 + 1) * N))
    for j in range(j0, j1 + 1):
        for i in range(i0, i1 + 1): im.paste(Image.open(os.path.join(tiles, '%s_%d_%dp.jpg' % (st, j, i))).convert('RGB'), ((i - i0) * N, (j - j0) * N))
    c = ((box[0] - x0 - i0 * TL) / mpp, (box[1] - z0 - j0 * TL) / mpp, (box[2] - x0 - i0 * TL) / mpp, (box[3] - z0 - j0 * TL) / mpp)
    return im.crop(tuple(int(round(v)) for v in c)).resize((W, H), Image.LANCZOS)

def outlines(im, box):
    """the source's building outlines (cyan) and road centre lines (yellow) over a picture of that box"""
    W, H = im.size; k = W / (box[2] - box[0]); d = ImageDraw.Draw(im); lo, la = geo.to_lonlat(np.array([box[0], box[2], box[0], box[2]], float), np.array([box[1], box[1], box[3], box[3]], float)); q = (float(min(lo)) - 0.002, float(min(la)) - 0.002, float(max(lo)) + 0.002, float(max(la)) + 0.002)
    P = lambda c: [((x - box[0]) * k, (z - box[1]) * k) for x, z in c]; w = 2 if k > 0.6 else 1
    t = geo.table('segment', columns=['class', 'subtype', 'geometry', 'bbox'], box=q)
    for g, c, s in zip(geo.project(geo.geoms(t)), t.column('class').to_pylist(), t.column('subtype').to_pylist()):
        if s == 'road' and c not in ('footway', 'path', 'steps', 'cycleway') and g.geom_type == 'LineString': d.line(P(g.coords), fill=(255, 226, 0), width=w)
    t = geo.table('building', columns=['geometry', 'bbox'], box=q)
    for g in geo.project(geo.geoms(t)):
        for p in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
            if p.geom_type == 'Polygon' and (p.area > 60 or k > 0.5): d.line(P(p.exterior.coords), fill=(0, 229, 255), width=w)
    return im

def dress(im, box):
    """the same scale bar and north arrow on every panel"""
    W, H = im.size; k = W / (box[2] - box[0]); span = box[2] - box[0]; bar = next(b for b in (1000, 500, 200, 100, 50) if b <= span / 4.5); d = ImageDraw.Draw(im, 'RGBA'); f = view.font(17); L = bar * k
    d.rectangle((12, H - 44, 12 + L + 16, H - 10), fill=(255, 255, 255, 215)); d.rectangle((20, H - 20, 20 + L, H - 16), fill=(0, 0, 0, 255)); d.line((20, H - 24, 20, H - 12), fill=(0, 0, 0, 255), width=2); d.line((20 + L, H - 24, 20 + L, H - 12), fill=(0, 0, 0, 255), width=2)
    d.text((22, H - 42), '%d m' % bar if bar < 1000 else '1 km', fill=(0, 0, 0, 255), font=f)
    d.rectangle((W - 46, 10, W - 12, 64), fill=(255, 255, 255, 215)); d.text((W - 36, 40), 'N', fill=(0, 0, 0, 255), font=f); d.polygon(((W - 29, 14), (W - 36, 34), (W - 29, 29), (W - 22, 34)), fill=(0, 0, 0, 255)); return im

def run(work, s2, tiles, out, only=None):
    os.makedirs(out, exist_ok=True); img = sat.load(s2); meta = {}
    for pid, st, box, W in PANELS:
        if only and pid not in only: continue
        H = int(round(W * (box[3] - box[1]) / (box[2] - box[0]))); mpp = (box[2] - box[0]) / W
        c, _ = sat.raster(img, box, min(5.0, max(mpp, 2.5))); s = Image.fromarray(c).resize((W, H), Image.BICUBIC)
        m = view.draw(None, None, mpp, True, (), gbox=box, bar=False, fs=15).resize((W, H))
        g = game(tiles, st, box, W, H); o = outlines(g.copy(), box)
        for nm, im in (('sat', s), ('map', m), ('game', g), ('over', o)): dress(im.convert('RGB'), box).save(os.path.join(out, '%s_%s.jpg' % (pid, nm)), quality=84, optimize=True)
        meta[pid] = {'box': box, 'w': W, 'h': H, 'mpp': round(mpp, 3), 'set': st}; print(pid, W, H, 'm/px %.2f' % mpp)
    json.dump(meta, open(os.path.join(out, 'panels.json'), 'w'))

if __name__ == '__main__':
    run(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5:] or None)
