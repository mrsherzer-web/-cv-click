"""What covers the ground: one class per cell, for the whole map (30 m, the grid of the heights) and for every region (10 m).

Usage: python land.py <work folder> <assets/il folder>     -> il_land.ilp (run-length coded) and work/land_<name>.npy
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, scipy.ndimage as ndi
from PIL import Image, ImageDraw
import geo, dem, pack
from regions import REGIONS

CLASSES = ['open', 'crop', 'grass', 'scrub', 'forest', 'orchard', 'residential', 'industrial', 'water', 'sea', 'sand', 'park', 'construction', 'paved', 'cemetery', 'pitch']
C = {k: i for i, k in enumerate(CLASSES)}
COVER = {'crop': 'crop', 'grass': 'grass', 'shrub': 'scrub', 'forest': 'forest', 'urban': 'residential', 'barren': 'open', 'wetland': 'grass'}
USE = {'farmland': 'crop', 'meadow': 'grass', 'orchard': 'orchard', 'vineyard': 'orchard', 'plant_nursery': 'orchard', 'residential': 'residential', 'industrial': 'industrial', 'commercial': 'industrial', 'retail': 'industrial', 'farmyard': 'industrial',
       'park': 'park', 'garden': 'park', 'village_green': 'park', 'dog_park': 'park', 'construction': 'construction', 'brownfield': 'construction', 'cemetery': 'cemetery', 'pitch': 'pitch', 'track': 'pitch', 'playground': 'park',
       'greenhouse_horticulture': 'crop', 'school': 'residential', 'kindergarten': 'residential', 'grass': 'grass', 'pedestrian': 'paved', 'plaza': 'paved', 'flowerbed': 'park'}
LAND = {'forest': 'forest', 'wood': 'forest', 'scrub': 'scrub', 'heath': 'scrub', 'shrubbery': 'scrub', 'sand': 'sand', 'beach': 'sand', 'grassland': 'grass', 'grass': 'grass', 'meadow': 'grass', 'bare_rock': 'open', 'scree': 'open'}

def layers():
    out = []
    t = geo.table('land_cover', columns=['subtype', 'geometry', 'bbox']); out.append((geo.project(geo.geoms(t)), [COVER.get(s) for s in t.column('subtype').to_pylist()]))
    t = geo.table('land_use', columns=['class', 'geometry', 'bbox']); g = geo.project(geo.geoms(t)); c = [USE.get(s) for s in t.column('class').to_pylist()]
    order = np.argsort([-x.area for x in g]); out.append(([g[i] for i in order], [c[i] for i in order]))            # big first, so a park inside a residential area stays
    t = geo.table('land', columns=['class', 'geometry', 'bbox']); out.append((geo.project(geo.geoms(t)), [LAND.get(s) for s in t.column('class').to_pylist()]))
    # what is dry most of the year is not drawn as water: the concrete bed of the Ayalon (a drain) and the seepage reservoir in the Caesarea dunes
    t = geo.table('water', columns=['class', 'subtype', 'is_intermittent', 'geometry', 'bbox']); dry = t.column('is_intermittent').to_pylist()
    # (a swimming pool is not a pond: the game draws the larger ones as pools of their own, from il_poi.ilp)
    out.append((geo.project(geo.geoms(t)), [None if s == 'swimming_pool' else 'sea' if s in ('sea', 'ocean') else ('paved' if s in ('drain', 'canal', 'ditch') else 'open') if d else 'water' for s, d in zip(t.column('class').to_pylist(), dry)]))
    return out

def raster(L, x0, z0, cell, nx, nz, centre):
    """centre = True: the cells are centred on x0 + i * cell (the grid of the heights)"""
    im = Image.new('L', (nx, nz), 0); d = ImageDraw.Draw(im); off = 0.5 if centre else 0.0
    for gs, cs in L:
        for g, c in zip(gs, cs):
            if c is None or g.geom_type not in ('Polygon', 'MultiPolygon'): continue
            b = g.bounds
            if b[2] < x0 or b[0] > x0 + nx * cell or b[3] < z0 or b[1] > z0 + nz * cell: continue
            for p in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
                d.polygon([((x - x0) / cell + off, (z - z0) / cell + off) for x, z in p.exterior.coords], fill=C[c])
                for h in p.interiors:
                    if len(h.coords) > 3 and c in ('forest', 'residential', 'crop'): pass
    return np.asarray(im, dtype=np.uint8).copy()

def built_up(b, x0, z0, rx, rz, bx, bz):
    """Where houses stand close together the ground is a built-up area, whatever the land polygons say (most of Katzir is drawn as
    'grass' in the source): five buildings or more within 55 m turn open land, fields, scrub, woods and building sites into 'residential'."""
    i = np.floor((bx - x0) / 10.0).astype(np.int64); j = np.floor((bz - z0) / 10.0).astype(np.int64); ok = (i >= 0) & (i < rx) & (j >= 0) & (j < rz)
    cnt = np.zeros((rz, rx), np.float32); np.add.at(cnt, (j[ok], i[ok]), 1.0); dens = ndi.uniform_filter(cnt, size=11, mode='constant') * 121.0
    soft = np.isin(b, [C[k] for k in ('open', 'crop', 'grass', 'scrub', 'forest', 'orchard', 'construction')]); m = soft & (dens >= 4.5); b[m] = C['residential']; return int(m.sum())

def spits(a, cell):
    """Land less than about 60 m across with the sea round it: breakwaters and piers. They are stone, so they take the class of
    bare sand (nothing grows on it)."""
    sea = a == C['sea']
    if not sea.any(): return 0
    r = max(1, int(round(30.0 / cell))); yy, xx = np.mgrid[-r:r + 1, -r:r + 1]; body = ndi.binary_opening(np.pad(~sea, r + 1, mode='edge'), structure=yy * yy + xx * xx <= r * r + 0.5)[r + 1:-r - 1, r + 1:-r - 1]
    m = ~sea & ~body & (ndi.distance_transform_edt(~sea) * cell < 60) & (a != C['water']); a[m] = C['sand']; return int(m.sum())

HARBOURS = ('haifa',)   # (the older regions stay as they were drawn)
def harbour(b, x0, z0, cell, H):
    """The basins of a port are drawn as 'water' in the source, like a pond. What lies at sea level and hangs together with the open
    sea is the sea: it gets the sea's depth and its moving surface."""
    sea = b == C['sea']
    if not sea.any(): return 0
    rz, rx = b.shape; ix = np.clip(np.round((x0 + (np.arange(rx) + 0.5) * cell - dem.EXT[0]) / dem.CELL).astype(int), 0, H.shape[1] - 1); iz = np.clip(np.round((z0 + (np.arange(rz) + 0.5) * cell - dem.EXT[1]) / dem.CELL).astype(int), 0, H.shape[0] - 1)
    wet = sea | ((b == C['water']) & (H[np.ix_(iz, ix)] <= 0.6)); lab, n = ndi.label(wet, structure=np.ones((3, 3))); keep = np.unique(lab[sea]); m = np.isin(lab, keep[keep > 0]) & ~sea; b[m] = C['sea']
    # (along the quays the 30 m heights climb out of the water before the quay begins: the rest of the basin, up to 60 m from it)
    e = (b == C['water']) & (ndi.distance_transform_edt(b != C['sea']) * cell <= 60); b[e] = C['sea']; return int(m.sum() + e.sum())

def rle(a):
    f = a.ravel(); ch = np.nonzero(np.diff(f))[0] + 1; st = np.concatenate([[0], ch]); ln = np.diff(np.concatenate([st, [len(f)]])); out = bytearray()
    for s, n in zip(st.tolist(), ln.tolist()):
        v = int(f[s])
        while n > 0: k = min(n, 255); out.append(k); out.append(v); n -= k
    return np.frombuffer(bytes(out), np.uint8)

def run(work, out):
    L = layers(); H = np.load(os.path.join(work, 'dem.npy')); nz, nx = H.shape
    a = raster(L, dem.EXT[0], dem.EXT[1], dem.CELL, nx, nz, True)
    sea = (H <= 0.02); lab, n = ndi.label(sea); west = set(np.unique(lab[:, 0]).tolist()) - {0}; seam = np.isin(lab, list(west)) & (a != C['sand'])
    a[seam] = C['sea']; print('whole map: sea %.1f%%' % (100.0 * (a == C['sea']).mean()), {CLASSES[i]: round(100.0 * float((a == i).mean()), 1) for i in range(len(CLASSES)) if (a == i).any()})
    print('breakwaters: %d cells of 30 m' % spits(a, dem.CELL)); np.save(os.path.join(work, 'land_all.npy'), a); arrays = {'all': ('u8', rle(a))}; meta = {'v': 2, 'classes': CLASSES, 'all': {'x0': dem.EXT[0], 'z0': dem.EXT[1], 'cell': dem.CELL, 'nx': nx, 'nz': nz}, 'regions': {}}
    t = geo.table('building', columns=['bbox']); bb = t.column('bbox').to_pylist()
    bx, bz = geo.to_game(np.array([(q['xmin'] + q['xmax']) / 2 for q in bb]), np.array([(q['ymin'] + q['ymax']) / 2 for q in bb]))
    for name, r in REGIONS.items():
        x0, z0, x1, z1 = r['box']; rx = int(round((x1 - x0) / 10)); rz = int(round((z1 - z0) / 10)); b = raster(L, x0, z0, 10.0, rx, rz, False)
        n = built_up(b, x0, z0, rx, rz, bx, bz); print('%s: %d cells (%.2f km2) turned built-up by the density of buildings' % (name, n, n / 1e4))
        n = harbour(b, x0, z0, 10.0, H) if name in HARBOURS else 0; print('   harbour basins: %d cells of 10 m' % n) if n else None
        n = spits(b, 10.0); print('   breakwaters: %d cells of 10 m' % n) if n else None
        np.save(os.path.join(work, 'land_%s.npy' % name), b); arrays[name] = ('u8', rle(b)); meta['regions'][name] = {'x0': x0, 'z0': z0, 'cell': 10.0, 'nx': rx, 'nz': rz}
    size = pack.write(os.path.join(out, 'il_land.ilp'), meta, arrays); print('il_land.ilp %.2f MB' % (size / 1e6))

if __name__ == '__main__':
    run(sys.argv[1], sys.argv[2])
