"""How far is the game from its sources?  Measures the game's own geometry (rendered straight from above, north up) against
the source footprints and against the Sentinel-2 picture, its street lines against the source street lines, and its road
heights against the height model.

Usage: python compare.py <work folder> <s2 folder> <tiles folder> <name> x0 z0 x1 z1 [tile metres] [metres per pixel] [lines.json]
tiles:  <name>_<row>_<col>p.jpg (picture), ...r.png (mask of the roads), ...b.png (mask of the buildings)
lines:  [{ c: class, f: flags, n: names, p: [x, y, z, x, y, z, ...] }, ...] exported from the running game
Prints one JSON object and writes <name>_top.jpg, <name>_road.png, <name>_bld.png (stitched) into the tiles folder.
"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
import shapely
import geo, sat

Image.MAX_IMAGE_PIXELS = None

def stitch(folder, name, nx, nz, N):
    out = []
    for suf, mode in (('p.jpg', 'RGB'), ('r.png', 'L'), ('b.png', 'L')):
        im = Image.new(mode, (nx * N, nz * N))
        for j in range(nz):
            for i in range(nx): im.paste(Image.open(os.path.join(folder, '%s_%d_%d%s' % (name, j, i, suf))).convert(mode), (i * N, j * N))
        out.append(im)
    return out

def shift(a, b, reach):
    """the move (dx, dy in pixels, with fractions) of b that fits a best, within reach pixels; and the correlation there"""
    a = a - a.mean(); b = b - b.mean(); s = [n * 2 for n in a.shape]
    c = np.fft.irfft2(np.fft.rfft2(a, s) * np.conj(np.fft.rfft2(b, s)), s); r = int(reach)
    w = np.empty((2 * r + 1, 2 * r + 1))
    for j in range(-r, r + 1):
        for i in range(-r, r + 1): w[j + r, i + r] = c[j, i]
    j, i = np.unravel_index(w.argmax(), w.shape); k = w[j, i] / math.sqrt((a * a).sum() * (b * b).sum() + 1e-9)
    def sub(m, q, p):
        d = m - 2 * q + p; return 0.0 if abs(d) < 1e-12 else 0.5 * (m - p) / d
    fj = sub(w[j - 1, i], w[j, i], w[j + 1, i]) if 0 < j < 2 * r else 0.0; fi = sub(w[j, i - 1], w[j, i], w[j, i + 1]) if 0 < i < 2 * r else 0.0
    return i - r + fi, j - r + fj, float(k)

def box_mean(a, n):
    h, w = a.shape[0] // n * n, a.shape[1] // n * n; return a[:h, :w].reshape(h // n, n, w // n, n).mean(axis=(1, 3))

def main():
    work, s2, tiles, name = sys.argv[1:5]; x0, z0, x1, z1 = map(float, sys.argv[5:9]); TL = float(sys.argv[9]) if len(sys.argv) > 9 else 640.0; mpp = float(sys.argv[10]) if len(sys.argv) > 10 else 0.5
    N = int(round(TL / mpp)); nx = int(math.ceil((x1 - x0) / TL)); nz = int(math.ceil((z1 - z0) / TL)); W, H = nx * N, nz * N; R = {'box': [x0, z0, x0 + nx * TL, z0 + nz * TL], 'mpp': mpp}
    pic, road, bld = stitch(tiles, name, nx, nz, N); pic.save(os.path.join(tiles, name + '_top.jpg'), quality=92); road.save(os.path.join(tiles, name + '_road.png')); bld.save(os.path.join(tiles, name + '_bld.png'))
    x1, z1 = x0 + nx * TL, z0 + nz * TL; X = lambda x: (x - x0) / mpp; Z = lambda z: (z - z0) / mpp
    # ---- the buildings against the source footprints
    t = geo.table('building', columns=['geometry', 'bbox'], box=None); G = geo.project(geo.geoms(t)); b = shapely.bounds(G); G = G[(b[:, 2] > x0) & (b[:, 0] < x1) & (b[:, 3] > z0) & (b[:, 1] < z1)]
    src = Image.new('L', (W, H)); d = ImageDraw.Draw(src)
    for g in G:
        for p in ([g] if g.geom_type == 'Polygon' else g.geoms):
            if p.is_empty: continue
            d.polygon([(X(x), Z(z)) for x, z in p.exterior.coords], fill=255)
            for q in p.interiors: d.polygon([(X(x), Z(z)) for x, z in q.coords], fill=0)
    A = np.asarray(src) > 127; B = np.asarray(bld) > 127; R['buildings'] = {'source_n': int(len(G)), 'source_m2': float(A.sum() * mpp * mpp), 'game_m2': float(B.sum() * mpp * mpp), 'iou': float((A & B).sum() / max(1, (A | B).sum())), 'source_covered': float((A & B).sum() / max(1, A.sum())), 'game_inside_source': float((A & B).sum() / max(1, B.sum()))}
    dx, dy, k = shift(A.astype(np.float32), B.astype(np.float32), 12); R['buildings'].update({'offset_m': [round(dx * mpp, 2), round(dy * mpp, 2)], 'corr': round(k, 3)})
    # ---- the streets against the source street lines
    if len(sys.argv) > 11:
        J = json.load(open(sys.argv[11])); L = [shapely.LineString(np.array(e['p'], float).reshape(-1, 3)[:, [0, 2]]) for e in J if len(e['p']) >= 6]; tree = shapely.STRtree(L)
        t = geo.table('segment', columns=['class', 'subtype', 'names', 'geometry', 'bbox'], box=None); g = geo.project(geo.geoms(t)); cl = t.column('class').to_pylist(); st = t.column('subtype').to_pylist(); nm = t.column('names').to_pylist(); b = shapely.bounds(g); CAR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street'}
        D, tot = [], 0.0; bad = {}; names = {}
        for i in np.nonzero((b[:, 2] > x0) & (b[:, 0] < x1) & (b[:, 3] > z0) & (b[:, 1] < z1))[0]:
            if st[i] != 'road' or cl[i] not in CAR: continue
            q = np.arange(2.5, g[i].length, 5.0); P = shapely.line_interpolate_point(g[i], q) if len(q) else np.array([g[i].centroid]); xy = shapely.get_coordinates(P); P = P[(xy[:, 0] > x0) & (xy[:, 0] < x1) & (xy[:, 1] > z0) & (xy[:, 1] < z1)]
            if not len(P): continue
            near = tree.query_nearest(P, return_distance=True, all_matches=False)[1]; D.append(near); tot += len(P) * 5; n = (geo.names3(nm[i])[1] or geo.name_of(nm[i])) or '-'; names.setdefault(n, []).append(near)
        D = np.concatenate(D); R['streets'] = {'source_km': round(tot / 1000, 2), 'median_m': round(float(np.median(D)), 2), 'p95_m': round(float(np.percentile(D, 95)), 2), 'p99_m': round(float(np.percentile(D, 99)), 2), 'max_m': round(float(D.max()), 1), 'over_5m_pct': round(100 * float((D > 5).mean()), 2)}
        R['worst_streets'] = sorted([[n, round(float(np.concatenate(v).max()), 1), int(sum(len(q) for q in v) * 5)] for n, v in names.items()], key=lambda r: -r[1])[:8]
        # ---- the heights of those streets against the height model, 30 m a cell
        dem = np.load(os.path.join(work, 'dem.npy')); hd = []
        for e in J:
            if e['c'] > 6 or e['f'] & 12: continue
            p = np.array(e['p'], float).reshape(-1, 3); p = p[(p[:, 0] > x0) & (p[:, 0] < x1) & (p[:, 2] > z0) & (p[:, 2] < z1)]
            if not len(p): continue
            fx = (p[:, 0] + 27000) / 30; fz = (p[:, 2] + 15600) / 30; i = np.floor(fx).astype(int); j = np.floor(fz).astype(int); u = fx - i; v = fz - j; h = (dem[j, i] * (1 - u) + dem[j, i + 1] * u) * (1 - v) + (dem[j + 1, i] * (1 - u) + dem[j + 1, i + 1] * u) * v; hd.append(p[:, 1] - h)
        hd = np.concatenate(hd); R['heights'] = {'n': int(len(hd)), 'median_m': round(float(np.median(hd)), 2), 'rms_m': round(float(np.sqrt((hd ** 2).mean())), 2), 'p95_abs_m': round(float(np.percentile(np.abs(hd), 95)), 2), 'max_abs_m': round(float(np.abs(hd).max()), 1)}
    # ---- the game against the satellite picture: what is built or paved is brighter and less green than what is not
    img = sat.load(s2); c, got = sat.raster(img, (x0, z0, x1, z1), 2.0); c = c.astype(np.float32); f = int(round(2.0 / mpp)); cov = box_mean(((np.asarray(road) > 127) | B).astype(np.float32), f)
    # the game's cover seen through the camera of the satellite: averaged over its 10 m pixel
    ker = np.ones(5) / 5.0; see = np.apply_along_axis(lambda r: np.convolve(r, ker, 'same'), 0, np.apply_along_axis(lambda r: np.convolve(r, ker, 'same'), 1, cov))
    bright = c.mean(axis=2); green = c[..., 1] - 0.5 * (c[..., 0] + c[..., 2]); sig = bright / (bright.std() + 1e-6) - 0.8 * green / (green.std() + 1e-6)
    def hp(a, n=60):                                                            # only the pattern of streets and houses, not the large tones
        k = np.ones(n) / n; lo = np.apply_along_axis(lambda r: np.convolve(np.pad(r, n // 2, mode='edge'), k, 'same')[n // 2:-(n // 2)][:len(r)], 0, a); lo = np.apply_along_axis(lambda r: np.convolve(np.pad(r, n // 2, mode='edge'), k, 'same')[n // 2:-(n // 2)][:len(r)], 1, lo); return a - lo
    h, w = min(sig.shape[0], see.shape[0]), min(sig.shape[1], see.shape[1]); sg, se = hp(sig[:h, :w]), hp(see[:h, :w]); sg = np.clip(sg, -3 * sg.std(), 3 * sg.std()); dx, dy, k = shift(sg, se, 40); blocks = []
    bs = 320
    for j in range(0, h - bs + 1, bs):
        for i in range(0, w - bs + 1, bs):
            p, q = sg[j:j + bs, i:i + bs], se[j:j + bs, i:i + bs]
            if q.std() < 0.05: continue
            u, v, kk = shift(p, q, 20)
            if kk > 0.25 and abs(u) < 19 and abs(v) < 19: blocks.append([u * 2, v * 2, kk])
    bl = np.array(blocks) if blocks else np.zeros((0, 3)); R['satellite'] = {'offset_m': [round(dx * 2, 1), round(dy * 2, 1)], 'corr': round(k, 3), 'blocks': len(bl), 'blocks_median_m': [round(float(np.median(bl[:, 0])), 1), round(float(np.median(bl[:, 1])), 1)] if len(bl) else None, 'blocks_spread_m': [round(float(bl[:, 0].std()), 1), round(float(bl[:, 1].std()), 1)] if len(bl) else None}
    print(json.dumps(R, ensure_ascii=False))

if __name__ == '__main__': main()
