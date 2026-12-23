"""The Sentinel-2 true-colour picture -> the game frame.

Usage: python sat.py <s2 folder> <work folder>
Writes work/sat10_<region>.png (10 m a pixel, the native resolution) for every region of regions.py and work/sat30.png
(the whole map at 30 m a pixel, the grid of the heights). North is up in all of them, like the game's map.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, tifffile
from pyproj import Transformer
from PIL import Image
import geo, dem
from regions import REGIONS

T = Transformer.from_crs(2039, 32636, always_xy=True)
TILES = {'XA': (600000.0, 3600000.0), 'XB': (600000.0, 3700020.0)}     # the top-left corner of each tile in UTM 36N

def load(folder, date='20261222'):
    return {k: tifffile.imread(os.path.join(folder, '%s_%s_TCI.tif' % (k, date))) for k in TILES}

def sample(img, X, Z, blur=1):
    """bilinear colour at game positions; blur = the box (in 10 m pixels) averaged first"""
    E, N = T.transform(X + geo.E0, geo.N0 - Z); out = np.zeros(X.shape + (3,), np.float32); got = np.zeros(X.shape, bool)
    for k in ('XA', 'XB'):                                          # XA first: it is the clear one
        e0, n0 = TILES[k]; a = img[k]; fx = (E - e0) / 10.0 - 0.5; fy = (n0 - N) / 10.0 - 0.5
        m = (~got) & (fx >= 0) & (fy >= 0) & (fx < a.shape[1] - 1) & (fy < a.shape[0] - 1)
        if not m.any(): continue
        ix = np.floor(fx[m]).astype(int); iy = np.floor(fy[m]).astype(int); tx = (fx[m] - ix)[:, None]; ty = (fy[m] - iy)[:, None]
        if blur > 1:
            acc = np.zeros((m.sum(), 3), np.float32); r = blur // 2
            for dy in range(-r, r + 1):
                for dx in range(-r, r + 1): acc += a[np.clip(iy + dy, 0, a.shape[0] - 1), np.clip(ix + dx, 0, a.shape[1] - 1)]
            v = acc / float((2 * r + 1) ** 2)
        else:
            v = (a[iy, ix] * (1 - tx) + a[iy, ix + 1] * tx) * (1 - ty) + (a[iy + 1, ix] * (1 - tx) + a[iy + 1, ix + 1] * tx) * ty
        ok = a[iy, ix].sum(axis=1) > 0                              # 0,0,0 = no data in that tile
        mm = np.zeros(X.shape, bool); mm[m] = ok; out[mm] = v[ok]; got |= mm
    return out, got

def raster(img, box, mpp, blur=1):
    x0, z0, x1, z1 = box; nx = int(round((x1 - x0) / mpp)); nz = int(round((z1 - z0) / mpp))
    X, Z = np.meshgrid(x0 + (np.arange(nx) + 0.5) * mpp, z0 + (np.arange(nz) + 0.5) * mpp)
    c, got = sample(img, X, Z, blur); return np.clip(c, 0, 255).astype(np.uint8), got

if __name__ == '__main__':
    src, work = sys.argv[1:3]; img = load(src); os.makedirs(work, exist_ok=True)
    for name, r in REGIONS.items():
        c, got = raster(img, r['box'], 10.0); Image.fromarray(c).save(os.path.join(work, 'sat10_%s.png' % name)); print('%-8s %s  covered %.1f%%' % (name, c.shape[:2], 100.0 * got.mean()))
    c, got = raster(img, dem.EXT, 30.0, blur=3); Image.fromarray(c).save(os.path.join(work, 'sat30.png')); print('whole map', c.shape[:2], 'covered %.1f%%' % (100.0 * got.mean()))
