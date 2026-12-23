"""Read Overture Maps GeoParquet straight from its public bucket with HTTP range requests.

Nothing but a bounding box ever leaves this machine: the files are public, the requests are anonymous GETs.
Usage:  python ovt.py index <theme> <type>            -> index/<theme>.<type>.json (bbox of every row group of every file)
        python ovt.py fetch <theme> <type> <name> <xmin> <ymin> <xmax> <ymax> [col,col,...]
                                                      -> raw/<name>.<type>.parquet (rows whose bbox meets the box)
"""
import io, json, os, sys, time, threading
from concurrent.futures import ThreadPoolExecutor
import requests
import pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc

BUCKET = 'https://overturemaps-us-west-2.s3.amazonaws.com'
RELEASE = os.environ.get('OVT_RELEASE', '2026-12-16.0')
OUT = os.environ.get('OVT_OUT', '.')
_tl = threading.local()

def sess():
    if not hasattr(_tl, 's'):
        _tl.s = requests.Session()
    return _tl.s

def get(url, rng=None, tries=6):
    h = {'Range': 'bytes=%d-%d' % rng} if rng else {}
    for k in range(tries):
        try:
            r = sess().get(url, headers=h, timeout=300)
            if r.status_code in (200, 206):
                return r.content
            if r.status_code in (403, 404):
                raise SystemExit('refused %s %s' % (r.status_code, url))
        except requests.RequestException as e:
            err = e
        time.sleep(2 + 4 * k)
    raise RuntimeError('gave up on ' + url)

def listing(theme, typ):
    pre = 'release/%s/theme=%s/type=%s/' % (RELEASE, theme, typ)
    keys, tok = [], None
    while True:
        u = BUCKET + '/?list-type=2&prefix=' + pre + ('&continuation-token=' + requests.utils.quote(tok, safe='') if tok else '')
        x = get(u).decode()
        import re
        for m in re.finditer(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>', x, re.S):
            keys.append((m.group(1), int(m.group(2))))
        m = re.search(r'<NextContinuationToken>([^<]+)<', x)
        if not m:
            return keys
        tok = m.group(1)

class Sparse(io.RawIOBase):
    """a remote file of which only some byte ranges are held; anything else is fetched when asked for"""
    def __init__(self, url, size):
        self.url, self.size, self.pos, self.parts = url, size, 0, []
    def hold(self, a, b):
        a, b = max(0, a), min(self.size, b)
        for (o, d) in self.parts:
            if o <= a and a + (b - a) <= o + len(d):
                return
        self.parts.append((a, get(self.url, (a, b - 1))))
    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos
    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else self.pos + off if whence == 1 else self.size + off
        return self.pos
    def read(self, n=-1):
        if n is None or n < 0: n = self.size - self.pos
        a, b = self.pos, min(self.size, self.pos + n)
        if b <= a: return b''
        for (o, d) in self.parts:
            if o <= a and b <= o + len(d):
                self.pos = b
                return d[a - o:b - o]
        self.hold(a, max(b, min(self.size, a + (1 << 16))))
        return self.read(n)
    def readinto(self, buf):
        d = self.read(len(buf)); buf[:len(d)] = d; return len(d)

def open_meta(key, size):
    f = Sparse(BUCKET + '/' + key, size)
    f.hold(size - (1 << 19), size)
    tail = f.parts[0][1]
    flen = int.from_bytes(tail[-8:-4], 'little')
    if flen + 8 > len(tail):
        f.hold(size - flen - 8, size)
    return f, pq.ParquetFile(f)

def rg_boxes(pf):
    md, names = pf.metadata, None
    out = []
    for i in range(md.num_row_groups):
        g = md.row_group(i)
        if names is None:
            names = {g.column(j).path_in_schema: j for j in range(g.num_columns)}
        st = [g.column(names['bbox.' + k]).statistics for k in ('xmin', 'ymin', 'xmax', 'ymax')]
        if any(s is None or not s.has_min_max for s in st):
            out.append([-180, -90, 180, 90, g.num_rows]); continue
        out.append([float(st[0].min), float(st[1].min), float(st[2].max), float(st[3].max), g.num_rows])
    return out

def index(theme, typ):
    p = os.path.join(OUT, 'index', '%s.%s.json' % (theme, typ))
    if os.path.exists(p):
        return json.load(open(p))
    keys = listing(theme, typ)
    def one(ks):
        f, pf = open_meta(*ks)
        return {'key': ks[0], 'size': ks[1], 'rg': rg_boxes(pf)}
    with ThreadPoolExecutor(6) as ex:
        idx = list(ex.map(one, keys))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump({'release': RELEASE, 'files': idx}, open(p, 'w'))
    return json.load(open(p))

def fetch(theme, typ, name, box, cols=None):
    idx = index(theme, typ)
    x0, y0, x1, y1 = box
    tabs, nbytes = [], 0
    for fi in idx['files']:
        hit = [i for i, b in enumerate(fi['rg']) if b[0] <= x1 and b[2] >= x0 and b[1] <= y1 and b[3] >= y0]
        if not hit: continue
        f, pf = open_meta(fi['key'], fi['size'])
        md = pf.metadata
        for i in hit:
            g = md.row_group(i)
            offs = []
            for j in range(g.num_columns):
                c = g.column(j)
                if cols and c.path_in_schema.split('.')[0] not in cols: continue
                a = c.dictionary_page_offset if c.has_dictionary_page and c.dictionary_page_offset else c.data_page_offset
                offs.append((a, a + c.total_compressed_size))
            a, b = min(o[0] for o in offs), max(o[1] for o in offs)
            f.hold(a, b); nbytes += b - a
            t = pf.read_row_group(i, columns=cols)
            bb = t.column('bbox').combine_chunks()
            m = pc.and_(pc.and_(pc.less_equal(pc.struct_field(bb, 'xmin'), x1), pc.greater_equal(pc.struct_field(bb, 'xmax'), x0)),
                        pc.and_(pc.less_equal(pc.struct_field(bb, 'ymin'), y1), pc.greater_equal(pc.struct_field(bb, 'ymax'), y0)))
            t = t.filter(m)
            f.parts = f.parts[:1]
            if t.num_rows: tabs.append(t)
            print('  %s rg %d: %d of %d rows' % (fi['key'].split('/')[-1][:10], i, t.num_rows, g.num_rows), flush=True)
    os.makedirs(os.path.join(OUT, 'raw'), exist_ok=True)
    p = os.path.join(OUT, 'raw', '%s.%s.parquet' % (name, typ))
    if tabs:
        t = pa.concat_tables(tabs, promote_options='default')
        pq.write_table(t, p, compression='zstd')
        print('%s: %d rows, read %.1f MB -> %s (%.1f MB)' % (typ, t.num_rows, nbytes / 1e6, p, os.path.getsize(p) / 1e6))
    else:
        print('%s: nothing in the box' % typ)

if __name__ == '__main__':
    a = sys.argv
    if a[1] == 'index':
        t0 = time.time(); ix = index(a[2], a[3])
        print('%s.%s: %d files, %d row groups, %.0f s' % (a[2], a[3], len(ix['files']), sum(len(f['rg']) for f in ix['files']), time.time() - t0))
    elif a[1] == 'fetch':
        fetch(a[2], a[3], a[4], [float(v) for v in a[5:9]], a[9].split(',') if len(a) > 9 else None)
