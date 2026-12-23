"""The far horizon: coarse heights of the land around the map (the hills east and north of Katzir, the Carmel, the coast
north and south), so the view from a hill does not end at the edge of the detailed map.

Usage: python far.py <dem folder> <assets/il folder>     -> il_far.ilp (heights in metres, 500 m cells)
The area is what the four height tiles cover around the map; cells outside them are marked -999 and are not drawn.
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import geo, dem, pack

CELL = 500.0
EXT = (-70000.0, -34000.0, 62000.0, 96000.0)       # x0, z0, x1, z1

if __name__ == '__main__':
    src, dst = sys.argv[1:3]
    tiles = dem.load_tiles(src); x0, z0, x1, z1 = EXT; nx = int(round((x1 - x0) / CELL)) + 1; nz = int(round((z1 - z0) / CELL)) + 1
    X, Z = np.meshgrid(x0 + np.arange(nx) * CELL, z0 + np.arange(nz) * CELL); lon, lat = geo.to_lonlat(X, Z); lon = np.asarray(lon); lat = np.asarray(lat)
    # the mean of a 5 x 5 block of samples: a cell stands for its whole 500 m
    h = np.zeros(X.shape, np.float32)
    for dx in (-200, -100, 0, 100, 200):
        for dz in (-200, -100, 0, 100, 200):
            lo, la = geo.to_lonlat(X + dx, Z + dz); h += dem.sample(tiles, np.asarray(lo), np.asarray(la))
    h /= 25.0
    ok = (lat >= 31.0) & (lat < 33.0) & (lon >= 34.0) & (lon < 36.0); h[~ok] = -999.0
    q = np.clip(np.round(h), -999, 32000).astype(np.int16)
    size = pack.write(os.path.join(dst, 'il_far.ilp'), {'v': 1, 'x0': x0, 'z0': z0, 'cell': CELL, 'nx': nx, 'nz': nz, 'none': -999}, {'h': ('i16', q.ravel())})
    print('il_far.ilp %.2f MB: %d x %d cells of %d m, %.0f%% covered, heights %d..%d m' % (size / 1e6, nx, nz, CELL, 100.0 * ok.mean(), int(q[ok].min()), int(q[ok].max())))
