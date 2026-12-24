"""Cuts the building footprints clear of the carriageways. The footprints and the roads come from different sources, and the
width of most roads is an estimate, so here and there a wall stands up to a few metres inside a lane. Such a footprint loses
the strip that lies in the road; one that lies on the road almost entirely (a canopy, a passage) is left out.

Usage: python clear.py <assets/il folder> [--dry]        run it after bld.py; it rewrites il_b_*.ilp in place
"""
import sys, os, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, shapely
import pack

GAP = 0.7            # metres kept free beyond the edge of the carriageway
BRIDGE, TUNNEL = 4, 8

def main(out, dry):
    meta, R = pack.read(os.path.join(out, 'il_roads.ilp')); px = R['px'].reshape(-1, 3); lines = []; half = []; cls = []
    fl = R['efl']; w = R['ew']
    for k in range(meta['edges']):
        if R['ecls'][k] > 7 or fl[k] & (BRIDGE | TUNNEL): continue
        p = px[R['ep0'][k]:R['ep0'][k] + R['epn'][k]][:, [0, 2]].astype(np.float64)
        if len(p) > 1: lines.append(shapely.LineString(p)); half.append(w[k] * 0.125 + GAP); cls.append(int(R['ecls'][k]))
    lines = np.array(lines, dtype=object); half = np.array(half); cls = np.array(cls); tree = shapely.STRtree(lines)
    for path in sorted(glob.glob(os.path.join(out, 'il_b_*.ilp'))):
        top = 5 if path.endswith('_airport.ilp') else 7          # the aprons' service roads run under the terminal's roofs
        m, A = pack.read(path); n = m['count']; v0 = np.concatenate([[0], np.cumsum(A['bn'].astype(np.int64))]); bv = A['bv'].reshape(-1, 2); bo = A['bo'].reshape(-1, 2)
        polys = np.array([shapely.Polygon(bo[i] + bv[v0[i]:v0[i + 1]] * m['unit']) for i in range(n)], dtype=object)
        a, b = tree.query(polys, predicate='dwithin', distance=float(half.max())); near = {}
        for i, j in zip(a.tolist(), b.tolist()): near.setdefault(i, []).append(j)
        keep = []; no, nn, nv = [], [], []; cut = gone = 0; lost = 0.0
        for i in range(n):
            g = polys[i]; o = bo[i]; c = bv[v0[i]:v0[i + 1]]
            if i in near:
                js = [j for j in near[i] if cls[j] <= top and shapely.distance(g, lines[j]) < half[j] - 0.05]
                if js:
                    g0 = g if g.is_valid else g.buffer(0); r = g0.difference(shapely.union_all([shapely.buffer(lines[j], half[j] + 0.02, quad_segs=3, cap_style='flat') for j in js]))
                    if r.geom_type in ('MultiPolygon', 'GeometryCollection'): r = max([q for q in r.geoms if q.geom_type == 'Polygon'], key=lambda q: q.area, default=shapely.Polygon())
                    if r.is_empty or r.area < 8 or r.area < 0.3 * g0.area: gone += 1; continue
                    tol = 0.2; s = shapely.Polygon(r.exterior).simplify(tol)
                    while len(s.exterior.coords) > 61: tol *= 1.6; s = shapely.Polygon(r.exterior).simplify(tol)
                    if s.geom_type != 'Polygon' or s.area < 8: gone += 1; continue
                    s = shapely.geometry.polygon.orient(s, 1.0 if shapely.Polygon(g).exterior.is_ccw else -1.0); q = np.asarray(s.exterior.coords)[:-1]; lost += g0.area - s.area; cut += 1
                    o = q[0]; c = np.round((q - q[0]) / m['unit']).astype(np.int32)
            keep.append(i); no.append(o); nn.append(len(c)); nv.append(c)
        v = np.concatenate(nv); assert np.abs(v).max() < 32767 and max(nn) < 256
        keep = np.array(keep); mm = {k: q for k, q in m.items() if k != 'arrays'}; mm['count'] = len(keep); mm['clear'] = 1
        print('%-20s %6d buildings, %4d cut back (%.0f m2), %3d left out' % (os.path.basename(path), n, cut, lost, gone))
        if not dry: pack.write(path, mm, {'bo': ('f32', np.asarray(no).ravel()), 'bn': ('u8', nn), 'bh': ('u16', A['bh'][keep]), 'bk': ('u8', A['bk'][keep]), 'bf': ('u8', A['bf'][keep]), 'bs': ('u8', A['bs'][keep]), 'bv': ('i16', v.ravel())})

if __name__ == '__main__':
    main(sys.argv[1], '--dry' in sys.argv)
