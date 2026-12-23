"""The road graph of the raw data: every drivable segment cut at its connectors, in game metres.

node  = a connector (a point where segments meet)          edge = a piece of one segment between two consecutive connectors
An edge keeps the class, the names, one-way, bridge / tunnel / link flags, the level, the surface, the speed limit.
"""
import sys, os, math, heapq, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import shapely
import geo

DRIVE = {'motorway': 0, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'unclassified': 5, 'residential': 5, 'living_street': 6, 'service': 7, 'track': 8, 'unknown': 7}
FOOT = {'footway': 9, 'path': 9, 'pedestrian': 9, 'cycleway': 9, 'steps': 10}
SPEED = {'motorway': 110, 'trunk': 90, 'primary': 80, 'secondary': 70, 'tertiary': 50, 'unclassified': 50, 'residential': 40, 'living_street': 20, 'service': 20, 'track': 25, 'unknown': 30}

def flag_ranges(rules, key):
    """[(a, b)] the linear ranges of a segment where a road flag holds"""
    out = []
    for f in rules or []:
        if key in (f.get('values') or []):
            b = f.get('between'); out.append((b[0], b[1]) if b else (0.0, 1.0))
    return out

def rule_at(rules, t, default=None):
    for f in rules or []:
        b = f.get('between')
        if not b or (b[0] - 1e-9 <= t <= b[1] + 1e-9): return f.get('value')
    return default

def build(box=None, classes=DRIVE, cache=None, foot=False):
    if foot: classes = dict(classes, **FOOT)
    if cache and os.path.exists(cache):
        return pickle.load(open(cache, 'rb'))
    t = geo.table('segment', columns=['id', 'names', 'class', 'subtype', 'subclass', 'road_flags', 'level_rules', 'access_restrictions', 'speed_limits', 'road_surface', 'width_rules', 'destinations', 'connectors', 'geometry', 'bbox'], box=box)
    rows = t.to_pylist(); gs = geo.project(geo.geoms(t))
    nid = {}; nodes = []; edges = []
    def node(cid, x, z):
        i = nid.get(cid)
        if i is None: i = nid[cid] = len(nodes); nodes.append([x, z])
        return i
    for r, g in zip(rows, gs):
        if r['subtype'] != 'road' or r['class'] not in classes or g.geom_type != 'LineString': continue
        acc = r['access_restrictions'] or []
        # closed to everybody / to motor vehicles along the whole way: not a road to drive
        # (a rule that names a vehicle size or weight, a purpose or a kind of user closes the road to some, not to a car)
        def shut(a):
            w = a.get('when') or {}
            if a['access_type'] != 'denied' or a.get('between') or w.get('heading') or w.get('during') or w.get('vehicle') or w.get('using') or w.get('recognized'): return False
            return not w.get('mode') or 'motor_vehicle' in w['mode'] or 'car' in w['mode']
        closed = any(shut(a) for a in acc)
        oneway = 0
        for a in acc:
            w = a.get('when') or {}
            if a['access_type'] == 'denied' and w.get('heading') and not w.get('mode') and not w.get('during'):
                oneway = 1 if w['heading'] == 'backward' else -1
        co = np.asarray(g.coords); seg = np.hypot(*(co[1:] - co[:-1]).T); cum = np.concatenate([[0], np.cumsum(seg)]); L = float(cum[-1])
        if L < 0.05: continue
        cons = sorted(r['connectors'] or [], key=lambda c: c['at'])
        if len(cons) < 2: continue
        nm = geo.names3(r['names'])
        for a, b in zip(cons, cons[1:]):
            s0, s1 = a['at'] * L, b['at'] * L
            if s1 - s0 < 0.02: continue
            i0 = int(np.searchsorted(cum, s0, 'right')); i1 = int(np.searchsorted(cum, s1, 'left'))
            pa = g.interpolate(s0); pb = g.interpolate(s1)
            pts = [(pa.x, pa.y)] + [tuple(co[k]) for k in range(i0, i1) if cum[k] > s0 + 0.01 and cum[k] < s1 - 0.01] + [(pb.x, pb.y)]
            tm = (a['at'] + b['at']) / 2
            e = {'a': node(a['connector_id'], pa.x, pa.y), 'b': node(b['connector_id'], pb.x, pb.y), 'pts': np.asarray(pts, dtype=np.float64), 'len': s1 - s0, 'cls': r['class'], 'sub': r['subclass'], 'name': nm, 'oneway': oneway, 'closed': closed,
                 'bridge': any(x0 <= tm <= x1 for x0, x1 in flag_ranges(r['road_flags'], 'is_bridge')), 'tunnel': any(x0 <= tm <= x1 for x0, x1 in flag_ranges(r['road_flags'], 'is_tunnel')),
                 'link': any(x0 <= tm <= x1 for x0, x1 in flag_ranges(r['road_flags'], 'is_link')) or r['subclass'] == 'link', 'build': any(x0 <= tm <= x1 for x0, x1 in flag_ranges(r['road_flags'], 'is_under_construction')),
                 'level': rule_at(r['level_rules'], tm, 0) or 0, 'surface': rule_at(r['road_surface'], tm), 'width': rule_at(r['width_rules'], tm), 'sid': r['id'], 't0': a['at'], 't1': b['at'], 'dest': r['destinations'], 'foot': r['class'] in FOOT}
            sp = None
            for q in r['speed_limits'] or []:
                bt = q.get('between')
                if (not bt or bt[0] <= tm <= bt[1]) and q.get('max_speed'): sp = q['max_speed'].get('value')
            e['kmh'] = sp
            if abs(e['level']) > 20: e['level'] = 0
            edges.append(e)
    G = {'nodes': np.asarray(nodes), 'edges': edges}
    if cache: pickle.dump(G, open(cache, 'wb'), protocol=4)
    return G

def adjacency(G, ok=None):
    adj = [[] for _ in range(len(G['nodes']))]
    for i, e in enumerate(G['edges']):
        if ok and not ok(e): continue
        if e['closed'] or e['build'] or e.get('foot'): continue
        if e['oneway'] >= 0: adj[e['a']].append((e['b'], i, 1))
        if e['oneway'] <= 0: adj[e['b']].append((e['a'], i, -1))
    return adj

def nearest(G, x, z, ok=None, adj=None):
    N = G['nodes']; d = np.hypot(N[:, 0] - x, N[:, 1] - z)
    if adj is not None: d = np.where(np.array([len(a) > 0 for a in adj]), d, 1e18)
    return int(np.argmin(d))

def route(G, adj, a, b, cost=None):
    """Dijkstra on travel time; returns (seconds, [edge index, direction])"""
    E = G['edges']; dist = {a: 0.0}; prev = {}; pq = [(0.0, a)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == b: break
        if d > dist.get(u, 1e18): continue
        for v, ei, dr in adj[u]:
            e = E[ei]; w = (cost(e) if cost else e['len'] / ((e['kmh'] or SPEED[e['cls']]) / 3.6))
            nd = d + w
            if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = (u, ei, dr); heapq.heappush(pq, (nd, v))
    if b not in dist: return None, []
    path = []; u = b
    while u != a: p = prev[u]; path.append((p[1], p[2])); u = p[0]
    return dist[b], path[::-1]

def polyline(G, path):
    out = []
    for ei, dr in path:
        p = G['edges'][ei]['pts']; p = p if dr > 0 else p[::-1]
        out.extend(p[(1 if out else 0):].tolist())
    return np.asarray(out)
