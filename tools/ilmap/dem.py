"""Heights: the four Copernicus GLO-30 tiles -> one grid in the game frame (30 m cells), saved for the pipeline and packed for the game.

Usage: python dem.py <dem folder> <work folder> <assets/il folder>
The game file il_dem.ilp holds unsigned 16-bit heights (decimetres above -50 m) coded row by row as signed 8-bit steps;
the byte -128 says "the next two bytes are the value itself" (a row's first cell, a cliff).
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, tifffile
import geo

CELL = 30.0
EXT = (-27000.0, -52200.0, 14400.0, 47400.0)      # x0, z0, x1, z1 of the whole map in game metres (41.4 km x 99.6 km; chapter 9 took it north to Haifa)

def load_tiles(folder):
    tiles = {}
    for lat in (31, 32):
        for lon in (34, 35):
            p = os.path.join(folder, 'Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM.tif' % (lat, lon))
            tiles[(lat, lon)] = tifffile.imread(p).astype(np.float32)      # [row from the north, column from the west], pixel centres on whole arc seconds
    return tiles

def sample(tiles, lon, lat):
    """bilinear height at lon / lat arrays (the tiles share their edge rows, so each is read on its own)"""
    out = np.zeros(lon.shape, np.float32)
    for (la, lo), a in tiles.items():
        m = (lat >= la) & (lat < la + 1) & (lon >= lo) & (lon < lo + 1)
        if not m.any(): continue
        fx = (lon[m] - lo) * 3600.0; fy = (la + 1 - lat[m]) * 3600.0
        ix = np.clip(np.floor(fx).astype(int), 0, 3598); iy = np.clip(np.floor(fy).astype(int), 0, 3598); tx = np.clip(fx - ix, 0, 1); ty = np.clip(fy - iy, 0, 1)
        out[m] = (a[iy, ix] * (1 - tx) + a[iy, ix + 1] * tx) * (1 - ty) + (a[iy + 1, ix] * (1 - tx) + a[iy + 1, ix + 1] * tx) * ty
    return out

def grid(tiles):
    x0, z0, x1, z1 = EXT; nx = int(round((x1 - x0) / CELL)) + 1; nz = int(round((z1 - z0) / CELL)) + 1
    xs = x0 + np.arange(nx) * CELL; zs = z0 + np.arange(nz) * CELL; X, Z = np.meshgrid(xs, zs)
    lon, lat = geo.to_lonlat(X, Z)
    return sample(tiles, np.asarray(lon), np.asarray(lat)), nx, nz

def pack(h):
    """rows of uint16 decimetres above -50 m -> the delta stream"""
    q = np.clip(np.round((h + 50.0) * 10.0), 0, 65535).astype(np.int32); out = bytearray()
    for row in q:
        prev = None
        for v in row.tolist():
            d = None if prev is None else v - prev
            if d is None or d < -127 or d > 127: out.append(0x80); out.append(v & 255); out.append(v >> 8)
            else: out.append(d & 255)
            prev = v
    return bytes(out)

if __name__ == '__main__':
    src, work, dst = sys.argv[1:4]
    h, nx, nz = grid(load_tiles(src)); os.makedirs(work, exist_ok=True); os.makedirs(dst, exist_ok=True)
    np.save(os.path.join(work, 'dem.npy'), h)
    b = pack(h); open(os.path.join(dst, 'il_dem.ilp'), 'wb').write(b)
    meta = {'x0': EXT[0], 'z0': EXT[1], 'cell': CELL, 'nx': nx, 'nz': nz, 'scale': 0.1, 'off': -50.0, 'bytes': len(b)}
    json.dump(meta, open(os.path.join(work, 'dem.json'), 'w'))
    print('grid %d x %d, min %.1f max %.1f, packed %.2f MB' % (nx, nz, float(h.min()), float(h.max()), len(b) / 1e6))
    for name, (lon, lat) in {'Katzir centre': (35.10169, 32.48863), 'Mitzpe Dor': (35.10888, 32.48761), 'Katzir roundabout': (35.1117, 32.4872), 'Wadi Ara road below Katzir': (35.075, 32.497), 'Hadera centre': (34.919, 32.4365), 'Tel Aviv port': (34.7745, 32.098), 'airport': (34.8854, 32.0055)}.items():
        x, z = geo.to_game(lon, lat); i = int(round((float(x) - EXT[0]) / CELL)); j = int(round((float(z) - EXT[1]) / CELL)); print('   %-28s %6.1f m' % (name, h[j, i]))
