"""Buildings of the game map: the real footprints, with a form and a height ESTIMATED from what the data gives (floors
where mapped, the use of the land, the size of the footprint, the kind of place). Writes il_b_<region>.ilp and il_b_road.ilp.

Usage: python bld.py <work folder> <assets/il folder>
"""
import sys, os, re, json, collections, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, shapely
import geo, pack
from regions import REGIONS, region_of

KINDS = ['small', 'house_tile', 'house_flat', 'villa', 'apt', 'tower', 'shed', 'shop', 'public', 'agri', 'temple', 'mosque', 'row_tile']      # house_tile, villa and row_tile have roofs of clay tiles
K = {k: i for i, k in enumerate(KINDS)}
ARAB_HE = {'עארה', 'ימה', 'איבתאן', "מרג'ה", 'ביר א-סיכה', 'כפר קרע', 'Dar El Hanun', 'זמר'}
TILE_HE = {'קציר', 'מצפה אילן', 'ברקאי', 'עין שמר', 'מענית', 'מצר', 'מגל', 'להבות חביבה', 'גן שמואל', 'משמרות', 'עין עירון', 'אליכין', 'ריחן', 'חוות אביה'}
TOWER_HE = {'חריש'}
AR = re.compile('[\u0600-\u06ff]'); HE = re.compile('[\u0590-\u05ff]')

def form_of_place(names):
    p = names[0] or ''; he = names[1] or ''
    if p in TILE_HE or he in TILE_HE: return 'tile'
    if p in TOWER_HE or he in TOWER_HE: return 'tower'
    if AR.search(p) or p in ARAB_HE or he in ARAB_HE: return 'arab'
    return 'city'

def hsh(i): return zlib.crc32(('b%d' % i).encode()) & 0xffff

FORMS = ['city', 'tile', 'arab', 'tower']      # the kind of place a building stands in (bs): it picks the look of its walls

# Floors READ FROM PHOTOGRAPHS (x, z of the footprint's middle, floors): two aerial photographs of Hadera's coast of 2013 under a free
# licence (WikiAir IL-13-02 133 and 134 by Oyoyoy, CC BY-SA 3.0, Wikimedia Commons). The camera's place was worked out from map points
# seen in them, boxes of a trial height were drawn over each building; good to about one floor in ten. Everything else is estimated.
MEASURED = [(-10865, -5141, 8), (-10932, -5042, 9), (-10872, -5543, 11), (-10626, -5640, 12), (-10597, -5639, 12), (-10864, -5637, 7), (-10833, -5640, 8),
            (-11074, -5764, 9), (-11023, -5735, 9), (-11026, -5680, 8), (-11131, -5526, 9), (-11055, -5552, 14), (-11225, -5417, 4), (-11212, -5446, 4), (-11205, -5485, 4),
            (-10179, -5125, 10), (-10184, -5092, 10), (-10192, -5059, 10), (-9536, -6477, 8)]

def measured(g):
    c = g.centroid
    for x, z, f in MEASURED:
        if abs(c.x - x) < 5 and abs(c.y - z) < 5: return f
    return None

RED = {'city': 0.22, 'tile': 0.22, 'tower': 0.22, 'arab': 0.32}      # sat.redness from which a roof counts as tiled

def classify(i, area, cls, sub, floors, height, lu, form, roof, red=None):
    """-> (kind, floors, height in metres); everything not read from the data is an estimate"""
    r = hsh(i) / 65535.0
    if cls == 'mosque' or (sub == 'religious' and form == 'arab'): k = 'mosque'
    elif sub == 'religious' or cls in ('synagogue', 'church', 'chapel'): k = 'temple'
    elif cls in ('greenhouse', 'farm_auxiliary', 'barn', 'cowshed', 'stable', 'sty', 'silo') or sub == 'agricultural' or lu in ('farmyard', 'greenhouse_horticulture'): k = 'agri'
    elif cls in ('industrial', 'warehouse', 'hangar', 'manufacture', 'shed', 'roof', 'parking', 'train_station', 'transportation') or sub in ('industrial', 'transportation') or lu == 'industrial': k = 'shed' if area > 140 else 'small'
    elif cls in ('retail', 'commercial', 'office', 'supermarket', 'hotel') or sub == 'commercial' or lu in ('retail', 'commercial'): k = 'shop' if (floors or 1) <= 3 and area < 2500 and not height else 'apt'
    elif cls in ('school', 'kindergarten', 'university', 'college', 'hospital', 'public', 'library', 'sports_hall', 'civic', 'dormitory') or sub in ('education', 'civic', 'medical', 'entertainment', 'military') or lu in ('school', 'kindergarten', 'military'): k = 'public'
    elif area < 32: k = 'small'
    elif form == 'tile': k = 'house_tile' if area < 460 else 'public'
    elif form == 'arab': k = 'house_flat' if area < 800 else 'shed'
    elif form == 'tower': k = 'tower' if area > 330 else ('apt' if area > 180 else 'villa')
    else:
        if cls in ('apartments', 'residential') or (floors or 0) >= 3: k = 'tower' if (floors or 0) >= 9 else 'apt'
        elif cls in ('house', 'detached', 'semidetached_house') or roof in ('hipped', 'gabled', 'pyramidal'): k = 'house_tile' if (roof in ('hipped', 'gabled', 'pyramidal') or r < 0.55) else 'villa'
        elif area < 105: k = 'house_tile' if r < 0.5 else 'villa'
        elif area < 300: k = ('house_tile' if r < 0.45 else 'villa') if r < 0.72 else 'apt'
        elif area < 1300: k = 'apt'
        else: k = 'apt' if lu == 'residential' else 'shed'
    # what the satellite sees of the roof decides between tiles and a flat roof (houses and blocks of flats only)
    if red is not None and roof not in ('hipped', 'gabled', 'pyramidal', 'flat') and k in ('house_tile', 'villa', 'house_flat', 'apt'):
        if red < RED[form]: k = 'house_flat' if k in ('house_tile', 'villa') else k
        elif k == 'house_flat': k = 'house_tile' if area < 460 else k
        elif k == 'apt' and form == 'city' and (floors or 0) < 5: k = ('house_tile' if r < 0.5 else 'villa') if area < 300 and not floors else 'row_tile'
    if floors: f = int(floors)
    elif height: f = max(1, int(round(height / 3.1)))
    else:
        f = {'small': 1, 'house_tile': 1 if area < 125 else 2, 'row_tile': 2 if area < 700 else 3, 'house_flat': 2 + (1 if r > 0.45 else 0) + (1 if r > 0.82 else 0) if form == 'arab' else (1 if area < 125 else 2), 'villa': 1 if area < 110 else 2, 'apt': 3 + int(r * 3.99) + (2 if form == 'tower' else 0),
             'tower': 8 + int(r * 8.99) if form != 'tower' else 7 + int(r * 5.99), 'shed': 1, 'shop': 1 + (1 if r > 0.6 else 0), 'public': 2 + (1 if area > 1500 and r > 0.5 else 0), 'agri': 1, 'temple': 2, 'mosque': 2}[k]
        if k == 'house_flat' and area < 90: f = min(f, 2)
    if height: h = float(height)
    else: h = {'small': 2.6, 'shed': 5.5 + min(6.5, (area ** 0.5) / 9.0), 'agri': 3.6 + min(3.0, (area ** 0.5) / 22.0), 'shop': 4.4 * f, 'public': 3.7 * f + 0.6, 'temple': 8.5, 'mosque': 9.0}.get(k, 3.05 * f + (0.5 if k != 'house_tile' else 0.2))
    return K[k], min(60, f), min(250.0, h)

def run(work, out, s2=None):
    t = geo.table('building', columns=['subtype', 'class', 'height', 'num_floors', 'roof_shape', 'geometry', 'bbox']); bb = t.column('bbox').to_pylist()
    cx, cz = geo.to_game(np.array([(b['xmin'] + b['xmax']) / 2 for b in bb]), np.array([(b['ymin'] + b['ymax']) / 2 for b in bb]))
    reg = np.array([region_of(x, z) or '' for x, z in zip(cx, cz)])
    # along the main roads between the regions: what stands within 90 m
    meta, R = pack.read(os.path.join(out, 'il_roads.ilp')); px = R['px'].reshape(-1, 3); lines = []; named = []; isheb = []
    for k in range(meta['edges']):
        p = px[R['ep0'][k]:R['ep0'][k] + R['epn'][k]][:, [0, 2]].astype(np.float64)
        if R['ecls'][k] <= 2 and R['erg'][k] == 0: lines.append(shapely.LineString(p))
        nm = meta['names'][R['enm'][k]][0]
        if nm and R['ecls'][k] <= 8 and R['erg'][k] > 0 and (HE.search(nm) or AR.search(nm)) and R['ecls'][k] >= 3: named.append(shapely.LineString(p)); isheb.append(bool(HE.search(nm)))
    tree = shapely.STRtree(np.array(lines, dtype=object)); out_i = np.nonzero(reg == '')[0]
    hit = tree.query(shapely.points(cx[out_i], cz[out_i]), predicate='dwithin', distance=90.0); reg[out_i[np.unique(hit[0])]] = 'road'
    sel = np.nonzero(reg != '')[0]; print('buildings kept %d of %d' % (len(sel), len(reg)), dict(collections.Counter(reg[sel].tolist())))
    gs = geo.project(geo.geoms(t.take(sel))); rows = t.take(sel).select(['subtype', 'class', 'height', 'num_floors', 'roof_shape']).to_pylist()
    red = None
    if s2: import sat; red = sat.redness(sat.load(s2), gs)
    # the kind of place each one stands in: the nearest named street says it best, then the nearest locality
    dv = geo.table('division', columns=['names', 'subtype', 'class', 'geometry', 'bbox']); dg = geo.project(geo.geoms(dv)); locs = []
    for r, g in zip(dv.to_pylist(), dg):
        if r['subtype'] == 'locality' and g.geom_type == 'Point': locs.append((g.x, g.y, form_of_place(geo.names3(r['names'])), r['class']))
    lx = np.array([l[0] for l in locs]); lz = np.array([l[1] for l in locs]); lf = [l[2] for l in locs]; lham = np.array([l[3] == 'hamlet' for l in locs])
    ntree = shapely.STRtree(np.array(named, dtype=object)); isheb = np.array(isheb)
    lu = geo.table('land_use', columns=['class', 'geometry', 'bbox']); lg = geo.project(geo.geoms(lu)); lcls = lu.column('class').to_pylist()
    keepc = {'residential', 'industrial', 'commercial', 'retail', 'farmyard', 'greenhouse_horticulture', 'school', 'kindergarten', 'military'}
    lsel = [i for i, (g, c) in enumerate(zip(lg, lcls)) if c in keepc and g.geom_type in ('Polygon', 'MultiPolygon')]; ltree = shapely.STRtree(np.array([lg[i] for i in lsel], dtype=object))
    cen = shapely.points(cx[sel], cz[sel]); li = ltree.query(cen, predicate='within'); luof = {}
    for a, b in zip(li[0].tolist(), li[1].tolist()):
        c = lcls[lsel[b]]
        if a not in luof or c != 'residential': luof[a] = c
    ni = ntree.query_nearest(cen, max_distance=70.0, all_matches=False); nearh = {a: bool(isheb[b]) for a, b in zip(ni[0].tolist(), ni[1].tolist())}
    # a footprint without a class that lies on a mapped swimming pool is the pool itself, taken for a roof by the footprint detector
    wt = geo.table('water', columns=['class', 'geometry', 'bbox']); pools = [q for q, c in zip(geo.project(geo.geoms(wt)), wt.column('class').to_pylist()) if c == 'swimming_pool' and q.geom_type == 'Polygon' and q.area >= 60]; ptree = shapely.STRtree(np.array(pools, dtype=object)); npool = 0; nmeas = 0
    packs = collections.defaultdict(lambda: {'bo': [], 'bn': [], 'bh': [], 'bk': [], 'bf': [], 'bs': [], 'bv': [], 'n': 0, 'est': 0}); stats = collections.Counter()
    for a, (g, r) in enumerate(zip(gs, rows)):
        if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda q: q.area)
        if g.geom_type != 'Polygon' or g.area < 9: continue
        if r['class'] is None and not (r['num_floors'] or r['height']):
            q = g if g.is_valid else g.buffer(0); on = sum(q.intersection(pools[int(k)] if pools[int(k)].is_valid else pools[int(k)].buffer(0)).area for k in ptree.query(q, predicate='intersects'))
            if on > 0.35 * q.area: npool += 1; continue
            mf = measured(g)
        else: mf = measured(g) if not r['num_floors'] else None
        if mf: r = dict(r, num_floors=mf); nmeas += 1
        x, z = cx[sel[a]], cz[sel[a]]; rg = reg[sel[a]]; d2 = (lx - x) ** 2 + (lz - z) ** 2 + np.where(lham, 1500.0 ** 2, 0.0); form = lf[int(np.argmin(d2))]
        if rg in ('tlv', 'airport', 'road'): form = 'city' if rg != 'road' else form
        if a in nearh and rg in ('katzir', 'iron', 'magal'): form = ('tile' if form != 'tower' else form) if nearh[a] else 'arab'
        tol = 0.35; s = g.simplify(tol)
        while len(s.exterior.coords) > 41 and tol < 6: tol *= 1.7; s = g.simplify(tol)
        if s.geom_type != 'Polygon' or s.is_empty or s.area < 8: continue
        s = shapely.geometry.polygon.orient(s, 1.0); c = np.asarray(s.exterior.coords)[:-1]
        if len(c) < 3: continue
        kind, f, h = classify(int(sel[a]), g.area, r['class'], r['subtype'], r['num_floors'], r['height'], luof.get(a), form, r['roof_shape'], None if red is None else float(red[a]))
        P = packs[rg]; P['bo'].append((c[0, 0], c[0, 1])); P['bn'].append(len(c)); P['bh'].append(int(round(h * 10))); P['bk'].append(kind); P['bf'].append(f); P['bs'].append(FORMS.index(form)); P['bv'].append(np.round((c - c[0]) * 20).astype(np.int32)); P['n'] += 1
        if not (r['num_floors'] or r['height']): P['est'] += 1
        stats[(rg, KINDS[kind])] += 1
    total = 0
    for rg, P in packs.items():
        v = np.concatenate(P['bv']); assert np.abs(v).max() < 32767
        size = pack.write(os.path.join(out, 'il_b_%s.ilp' % rg), {'v': 2, 'kinds': KINDS, 'forms': FORMS, 'count': P['n'], 'unit': 0.05, 'estimated': P['est']},
                          {'bo': ('f32', np.asarray(P['bo']).ravel()), 'bn': ('u8', P['bn']), 'bh': ('u16', P['bh']), 'bk': ('u8', P['bk']), 'bf': ('u8', P['bf']), 'bs': ('u8', P['bs']), 'bv': ('i16', v.ravel())}); total += size
        print('   il_b_%-8s %6d buildings (%d with an estimated height), %.2f MB  %s' % (rg + '.ilp', P['n'], P['est'], size / 1e6, ' '.join('%s %d' % (k, stats[(rg, k)]) for k in KINDS if stats[(rg, k)])))
    print('buildings total %.2f MB; %d with floors read from photographs, %d footprints on swimming pools left out' % (total / 1e6, nmeas, npool))

if __name__ == '__main__':
    run(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)      # the third: the folder of the satellite pictures, for the roofs
