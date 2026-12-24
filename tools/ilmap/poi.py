"""Points of the game map: localities, named junctions, viewpoints, bus stops, traffic signals, mapped trees, fuel stations.

Usage: python poi.py <work folder> <assets/il folder>     -> il.json (the index of the map) and il_poi.ilp
Names of real businesses are not kept: only what kind of place stands where.
"""
import sys, os, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, shapely
import geo, dem, pack
from regions import REGIONS, region_of

SPOTS = {
    # verified in the source data (a named viewpoint of OpenStreetMap)
    'mitzpe_dor': {'lon': 35.10888, 'lat': 32.48761, 'he': 'מצפה דור', 'en': 'Mitzpe Dor', 'verified': True, 'source': 'OpenStreetMap viewpoint "מצפה דור"'},
    # NOT in any source that could be read: placed for now in the Katzir forest north of the town, to be moved when the real pin is known
    'spot_sapa': {'lon': 35.1064, 'lat': 32.4902, 'he': 'ספוט ספה', 'en': 'The Couch Spot', 'verified': False, 'source': 'none: provisional point in the forest (the "יער מי-עמי" polygon) until the real location is given'},
}
KEEP_INF = {'traffic_signals': 0, 'bus_stop': 1, 'viewpoint': 2, 'artwork': 3, 'street_lamp': 4, 'power_tower': 5, 'crossing': 6, 'bench': 7}
PLACE = {'gas_station': 0, 'fuel_station': 0, 'restaurant': 1, 'casual_eatery': 1, 'cafe': 2, 'coffee_shop': 2, 'food_and_beverage_store': 3, 'convenience_store': 3, 'grocery_store': 3, 'supermarket': 3, 'automotive_service': 4, 'auto_dealer': 4, 'bar': 5, 'music_venue': 5, 'hotel': 6, 'pharmacy_and_drug_store': 7, 'school': 8, 'place_of_learning': 8}

def run(work, out):
    dv = geo.table('division', columns=['names', 'subtype', 'class', 'population', 'geometry', 'bbox']); places = []
    for r, g in zip(dv.to_pylist(), geo.project(geo.geoms(dv))):
        if r['subtype'] != 'locality' or g.geom_type != 'Point' or r['class'] not in ('city', 'town', 'village'): continue
        n3 = geo.names3(r['names'])
        if not (dem.EXT[0] < g.x < dem.EXT[2] and dem.EXT[1] < g.y < dem.EXT[3]): continue
        places.append([n3[1] or n3[0] or '', n3[2] or '', round(g.x), round(g.y), {'city': 0, 'town': 1, 'village': 2}[r['class']], int(r['population'] or 0)])
    inf = geo.table('infrastructure', columns=['names', 'subtype', 'class', 'geometry', 'bbox']); gi = geo.project(geo.geoms(inf)); kinds = collections.defaultdict(list); names = ['']; junc = []
    for r, g in zip(inf.to_pylist(), gi):
        if g.geom_type != 'Point': continue
        nm = geo.name_of(r['names']) or ''
        if r['class'] == 'motorway_junction':
            if nm: junc.append([nm, round(g.x), round(g.y)])
            continue
        k = KEEP_INF.get(r['class'])
        if k is None or not (dem.EXT[0] < g.x < dem.EXT[2] and dem.EXT[1] < g.y < dem.EXT[3]): continue
        rg = region_of(g.x, g.y)
        if not rg and k != 0: continue
        if k in (4, 6, 7) and REGIONS[rg]['tier'] != 'A': continue
        ni = 0
        if nm and k in (1, 2, 3): ni = len(names); names.append(nm)
        kinds[k].append((g.x, g.y, ni))
    land = geo.table('land', columns=['class', 'geometry', 'bbox']); trees = []
    for c, g in zip(land.column('class').to_pylist(), geo.project(geo.geoms(land))):
        if c == 'tree' and g.geom_type == 'Point' and region_of(g.x, g.y): trees.append((g.x, g.y))
        elif c == 'tree_row' and g.geom_type == 'LineString' and region_of(*g.coords[0]):
            for s in np.arange(0, g.length, 9.0): p = g.interpolate(s); trees.append((p.x, p.y))
    pl = geo.table('place', columns=['basic_category', 'confidence', 'geometry', 'bbox']); shops = []
    for c, cf, g in zip(pl.column('basic_category').to_pylist(), pl.column('confidence').to_pylist(), geo.project(geo.geoms(pl))):
        k = PLACE.get(c)
        if k is None or (cf or 0) < 0.55 or g.geom_type != 'Point': continue
        if region_of(g.x, g.y) or k == 0: shops.append((g.x, g.y, k))
    arrays = {}
    for k, nm in ((0, 'signals'), (1, 'bus'), (2, 'view'), (3, 'art'), (4, 'lamps'), (5, 'pylons'), (6, 'cross'), (7, 'bench')):
        a = np.asarray(kinds[k], dtype=np.float64).reshape(-1, 3); arrays[nm] = ('f32', a[:, :2].ravel()); arrays[nm + '_n'] = ('u16', a[:, 2])
    arrays['trees'] = ('f32', np.asarray(trees, dtype=np.float64).ravel()); sh = np.asarray(shops, dtype=np.float64).reshape(-1, 3); arrays['shops'] = ('f32', sh[:, :2].ravel()); arrays['shops_k'] = ('u8', sh[:, 2])
    # swimming pools of 60 m2 and more inside the regions (the public and hotel pools; private ones are left out): their outlines
    wt = geo.table('water', columns=['class', 'geometry', 'bbox']); pv = []; pn = []; pools = 0
    for c, g in zip(wt.column('class').to_pylist(), geo.project(geo.geoms(wt))):
        if c != 'swimming_pool' or g.geom_type != 'Polygon' or g.area < 60 or not region_of(g.centroid.x, g.centroid.y): continue
        q = shapely.geometry.polygon.orient(g.simplify(0.25), 1.0); c_ = np.asarray(q.exterior.coords)[:-1]
        if 3 <= len(c_) < 250: pn.append(len(c_)); pv.append(c_); pools += 1
    arrays['pool_v'] = ('f32', np.concatenate(pv).ravel()); arrays['pool_n'] = ('u8', pn); print('swimming pools', pools)
    size = pack.write(os.path.join(out, 'il_poi.ilp'), {'v': 1, 'names': names, 'shop_kinds': ['fuel', 'food', 'cafe', 'grocery', 'garage', 'bar', 'hotel', 'pharmacy', 'school']}, arrays)
    print('il_poi.ilp %.2f MB:' % (size / 1e6), {k: v[1].__len__() // (2 if v[0] == 'f32' else 1) for k, v in arrays.items() if not k.endswith('_n') and not k.endswith('_k')})
    spots = {}
    for k, s in SPOTS.items(): x, z = geo.to_game(s['lon'], s['lat']); spots[k] = dict(s, x=round(float(x), 1), z=round(float(z), 1))
    dm = json.load(open(os.path.join(work, 'dem.json')))
    idx = {'v': 1, 'frame': {'epsg': 2039, 'E0': geo.E0, 'N0': geo.N0, 'note': 'x = E - E0 (east), z = N0 - N (south), y = metres above sea level, 1 unit = 1 metre'}, 'ext': list(dem.EXT), 'dem': dm,
           'regions': {k: dict(r, box=list(r['box'])) for k, r in REGIONS.items()}, 'places': places, 'junctions': junc, 'spots': spots,
           'credits': ['Map data © OpenStreetMap contributors (ODbL), Overture Maps Foundation, Microsoft building footprints', 'Heights: Copernicus DEM GLO-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA', 'Aerial picture: contains modified Copernicus Sentinel data 2026']}
    json.dump(idx, open(os.path.join(out, 'il.json'), 'w'), ensure_ascii=False, separators=(',', ':')); print('il.json: %d places, %d named junctions, spots %s' % (len(places), len(junc), {k: (v['x'], v['z']) for k, v in spots.items()}))

if __name__ == '__main__':
    run(sys.argv[1], sys.argv[2])
