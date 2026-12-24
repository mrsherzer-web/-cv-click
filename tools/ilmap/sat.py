"""The Sentinel-2 true-colour picture -> the game frame.

Usage: python sat.py <s2 folder> <work folder> [<assets/il folder>]      run it after land.py (it needs the coast)
With the third argument the pictures the game loads are written too (il_sat_<region>.jpg, il_sat.jpg).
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

def redness(img, polys):
    """How red the roofs are: (red - green) / (red + green) of the light over each footprint, mixed 60:40 with the middle value of the
    dozen footprints round it (a pixel is 10 m, one house is not much more). Over 0.22 it is clay tiles: checked against an aerial
    photograph of Giv'at Olga (WikiAir IL-13-02 133), where the rows of tiled houses and the flat roofs come out apart."""
    from scipy.spatial import cKDTree
    cen = np.array([(g.centroid.x, g.centroid.y) for g in polys]); ar = np.array([g.area for g in polys]); acc = np.zeros((len(polys), 3))
    ring = [np.asarray((max(g.geoms, key=lambda q: q.area) if g.geom_type == 'MultiPolygon' else g).exterior.coords)[:-1] if g.geom_type in ('Polygon', 'MultiPolygon') else np.array([[g.centroid.x, g.centroid.y]]) for g in polys]
    for k in range(5):
        p = np.array([c + (q[(k * len(q)) // 5] - c) * 0.55 if k else c for q, c in zip(ring, cen)]); v, _ = sample(img, p[:, 0], p[:, 1]); acc += (np.clip(v, 0, 255) / 255.0) ** 2.2
    s = (acc[:, 0] - acc[:, 1]) / (acc[:, 0] + acc[:, 1] + 1e-3); big = ar > 45; t = cKDTree(cen[big]); _, i = t.query(cen, k=13, distance_upper_bound=75.0); sb = np.append(s[big], np.nan)
    with np.errstate(all='ignore'): import warnings; warnings.simplefilter('ignore'); nb = np.nanmedian(sb[i], axis=1)
    return 0.6 * s + 0.4 * np.where(np.isnan(nb), s, nb)

def shore(c, sea, sand, mpp):
    """In a 10 m picture the water tints the first two or three pixels of the land. That strip gets the colour of the clean ground
    behind it (sand beside sand); land too narrow to hold a clean pixel is a breakwater or a pier: stone. Only for the pictures the
    game lays on its ground; the comparison sheets use the untouched satellite picture."""
    from scipy import ndimage as nd
    if not sea.any(): return c
    k = 3 if mpp < 20 else 1; keep = 3.0 if mpp < 20 else 2.5; land = ~sea; d = nd.distance_transform_edt(land); good = land & (d >= keep); a = c.astype(np.float32); out = a.copy()
    yy, xx = np.mgrid[-k:k + 1, -k:k + 1]; body = nd.binary_opening(np.pad(land, k + 1, mode='edge'), structure=yy * yy + xx * xx <= k * k + 0.5)[k + 1:-k - 1, k + 1:-k - 1]
    out_d, w = nd.distance_transform_edt(sea, return_indices=True); beach = sand | (sea & sand[w[0], w[1]]); spit = (land & ~body); spit = spit | (sea & spit[w[0], w[1]])
    i = nd.distance_transform_edt(~good, return_distances=False, return_indices=True); fill = a[i[0], i[1]]; gs = good & sand
    if gs.any(): far, j = nd.distance_transform_edt(~gs, return_indices=True); near = beach & (far * mpp < 160); fill[near] = a[j[0], j[1]][near]
    fill[spit] = (134, 128, 118); strip = d < keep; out[strip] = fill[strip]; soft = nd.gaussian_filter(out, (1.2, 1.2, 0)); out[strip] = soft[strip]
    deep = sea & (out_d > 8); out[deep] = a[deep]; return np.clip(out, 0, 255).astype(np.uint8)

def sand_hue(a, need=1):
    """The colour of bright beach sand that the product did not clip (median), or None where there are too few such pixels."""
    a = a.reshape(-1, 3).astype(np.float32); y = a @ np.float32([0.3, 0.55, 0.15]); mx = a.max(1); s = (mx - a.min(1)) / np.maximum(mx, 1.0)
    m = (y >= 200) & (y < 236) & (s > 0.15); return np.median(a[m], 0) if m.sum() >= need else None

def pale(c, sand, hue):
    """The true-colour product clips at a reflectance of about 0.36: a dry, bright beach comes out pure white. Sand that is bright and
    has no colour gets the hue of the bright sand that was not clipped (sand_hue), its brightness kept a little under white. Only for
    the pictures the game lays on its ground; the comparison sheets use the untouched satellite picture."""
    from scipy import ndimage as nd
    if hue is None or not sand.any(): return c
    lum = np.float32([0.3, 0.55, 0.15]); a = c.astype(np.float32); y = a @ lum; mx = a.max(2); s = (mx - a.min(2)) / np.maximum(mx, 1.0)
    w = np.clip((y - 190.0) / 40.0, 0, 1) * np.clip((0.22 - s) / 0.12, 0, 1) * np.clip(nd.gaussian_filter(sand.astype(np.float32), 0.7) * 1.6, 0, 1)
    t = np.float32(hue) / float(np.float32(hue) @ lum) * np.minimum(y, 230.0)[..., None]
    return np.clip(a + (t - a) * w[..., None], 0, 255).astype(np.uint8)

if __name__ == '__main__':
    src, work = sys.argv[1:3]; game = sys.argv[3] if len(sys.argv) > 3 else None; img = load(src); os.makedirs(work, exist_ok=True)
    R = {}
    for name, r in REGIONS.items():
        c, got = raster(img, r['box'], 10.0); L = np.load(os.path.join(work, 'land_%s.npy' % name)); R[name] = (shore(c, L == 9, L == 10, 10.0), L == 10, got)
    coast = sand_hue(np.concatenate([c[sd] for c, sd, g in R.values()])); print('bright unclipped sand along the coast:', None if coast is None else coast.round(0))
    changed = lambda c, c0: int((np.abs(c.astype(int) - c0).max(2) > 6).sum())
    for name, (c0, sd, got) in R.items():
        own = sand_hue(c0[sd], 200); hue = coast if own is None or coast is None else (coast + own) / 2; c = pale(c0, sd, hue); Image.fromarray(c).save(os.path.join(work, 'sat10_%s.png' % name))
        if game: Image.fromarray(c).save(os.path.join(game, 'il_sat_%s.jpg' % name), quality=86, optimize=True)
        print('%-8s %s  covered %.1f%%  clipped sand given its hue: %d px%s' % (name, c.shape[:2], 100.0 * got.mean(), changed(c, c0), '' if own is None else '  (own bright sand %s)' % own.round(0)))
    c, got = raster(img, dem.EXT, 30.0, blur=3); L = np.load(os.path.join(work, 'land_all.npy')); q = lambda k: ((L[:-1, :-1] == k).astype(int) + (L[1:, :-1] == k) + (L[:-1, 1:] == k) + (L[1:, 1:] == k)) >= 2
    c0 = shore(c, q(9), q(10), 30.0); c = pale(c0, q(10), coast); Image.fromarray(c).save(os.path.join(work, 'sat30.png'))
    if game: Image.fromarray(c).save(os.path.join(game, 'il_sat.jpg'), quality=84, optimize=True)
    print('whole map', c.shape[:2], 'covered %.1f%%  clipped sand given its hue: %d px' % (100.0 * got.mean(), changed(c, c0)))
