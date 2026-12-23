"""Shared helpers of the Israel map pipeline: the raw tables, the projection, drawing.

The game's Israel uses the national grid (Israel Transverse Mercator, EPSG:2039) so that a metre in the game is a metre on
the ground and north is up.  Game coordinates:  x = E - E0 (east),  z = -(N - N0) (south),  y = height above sea level.
"""
import math, os
import numpy as np
import pyarrow.parquet as pq
import shapely
from pyproj import Transformer

RAW = os.environ.get('IL_RAW', '/tmp/claude-0/s/361365116959/scratchpad/il/raw')
E0, N0 = 200000.0, 700000.0            # the game's origin on the national grid (a round point between Hadera and Katzir)
_fw = Transformer.from_crs('EPSG:4326', 'EPSG:2039', always_xy=True)
_bw = Transformer.from_crs('EPSG:2039', 'EPSG:4326', always_xy=True)

def to_game(lon, lat):
    e, n = _fw.transform(lon, lat)
    return np.asarray(e) - E0, -(np.asarray(n) - N0)

def to_lonlat(x, z):
    return _bw.transform(np.asarray(x) + E0, N0 - np.asarray(z))

def box_game(lon0, lat0, lon1, lat1):
    xs, zs = to_game([lon0, lon1, lon0, lon1], [lat0, lat0, lat1, lat1])
    return float(min(xs)), float(min(zs)), float(max(xs)), float(max(zs))

def table(name, columns=None, box=None):
    """rows of raw/il.<name>.parquet whose bbox meets box (lon0, lat0, lon1, lat1)"""
    t = pq.read_table(os.path.join(RAW, 'il.%s.parquet' % name), columns=columns)
    if box is not None:
        import pyarrow.compute as pc
        bb = t.column('bbox').combine_chunks()
        m = pc.and_(pc.and_(pc.less_equal(pc.struct_field(bb, 'xmin'), box[2]), pc.greater_equal(pc.struct_field(bb, 'xmax'), box[0])),
                    pc.and_(pc.less_equal(pc.struct_field(bb, 'ymin'), box[3]), pc.greater_equal(pc.struct_field(bb, 'ymax'), box[1])))
        t = t.filter(m)
    return t

def geoms(t):
    return shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))

def project(g):
    """a shapely geometry in lon / lat -> the same in game metres (x, z)"""
    def f(c):
        x, z = to_game(c[:, 0], c[:, 1])
        return np.column_stack([x, z])
    return shapely.transform(g, f)

def name_of(n, lang=None):
    if not n: return None
    if lang:
        for k, v in (n.get('common') or []):
            if k == lang: return v
        return None
    return n.get('primary')

def names3(n):
    """(primary, hebrew, english, arabic) of an Overture names struct"""
    if not n: return (None, None, None, None)
    c = dict(n.get('common') or [])
    return (n.get('primary'), c.get('he'), c.get('en'), c.get('ar'))
