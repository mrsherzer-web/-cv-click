"""Roads of the game map: selection by region, widths, roundabouts, heights (smoothed along the road, bridges kept clear of
what they cross), simplification, and the pack il_roads.ilp.

Usage: python roads.py <work folder> <assets/il folder>
"""
import sys, os, math, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, shapely
import scipy.sparse as sp, scipy.sparse.linalg as spl, scipy.ndimage as ndi
import geo, graph, dem, pack
from regions import REGIONS, region_of

CLS = {'motorway': 0, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'unclassified': 5, 'residential': 5, 'living_street': 6, 'service': 7, 'unknown': 7, 'track': 8, 'footway': 9, 'path': 9, 'pedestrian': 9, 'cycleway': 9, 'steps': 10}
MAJOR = {'motorway', 'trunk', 'primary', 'secondary'}
SMOOTH = [150, 120, 100, 80, 60, 40, 30, 30, 25, 15, 8]          # metres over which a road of that class irons out the ground
KMH = [110, 90, 80, 70, 50, 50, 20, 20, 25, 5, 3]
RNAME = list(REGIONS.keys())
UNPAVED = {'unpaved', 'dirt', 'gravel', 'ground', 'sand', 'grass', 'compacted', 'fine_gravel', 'earth'}
CLEAR = 5.8                                                       # metres between a deck and the road under it
STEP = 10.0

def width_of(e, rb):
    c = CLS[e['cls']]; ow = e['oneway'] != 0
    if e['width'] and 2.0 <= e['width'] <= 40: return float(e['width'])
    if rb: return 7.5 if c <= 4 else 6.5
    if e['link']: return 6.5 if c == 0 else 5.5
    if c == 0: return 11.5 if ow else 22.0
    if c == 1: return 8.5 if ow else 12.0
    if c == 2: return 7.5 if ow else 10.0
    if c == 3: return 6.5 if ow else 8.0
    if c == 4: return 5.5 if ow else 7.5
    if c == 5: return 4.5 if ow else 6.5
    if c == 6: return 5.0
    if c == 7: return 5.0 if e['sub'] == 'parking_aisle' else 3.2 if e['sub'] == 'driveway' else 4.0
    if c == 8: return 3.0
    if c == 9: return 4.0 if e['cls'] == 'pedestrian' else 2.0
    return 2.0

def lanes_of(e, w, rb):
    c = CLS[e['cls']]; ow = e['oneway'] != 0
    if c >= 6 or e['link']: return 1
    if rb: return 2 if w >= 7 else 1
    if ow: return 3 if c == 0 else 2 if (c <= 2 and w >= 7) else 1
    return 4 if w >= 12 else 2

def select(G):
    E = G['edges']; keep = []; reg = []
    for i, e in enumerate(E):
        p = e['pts']; r = region_of(*p[len(p) // 2]) or region_of(*p[0]) or region_of(*p[-1])
        if r or (e['cls'] in MAJOR): keep.append(i); reg.append(RNAME.index(r) + 1 if r else 0)
    return keep, reg

def roundabouts(E, nn):
    """small closed loops of one-way streets -> [(edge indices, cx, cz, r)]"""
    out_ = collections.defaultdict(list)
    for i, e in enumerate(E):
        if e['oneway'] == 0 or e['foot'] or e['len'] > 160 or CLS[e['cls']] == 0: continue
        a, b = (e['a'], e['b']) if e['oneway'] > 0 else (e['b'], e['a']); out_[a].append((b, i))
    found = {}; used = set()
    for i, e in enumerate(E):
        if i in used or e['oneway'] == 0 or e['foot'] or e['len'] > 160 or CLS[e['cls']] == 0: continue
        a, b = (e['a'], e['b']) if e['oneway'] > 0 else (e['b'], e['a'])
        stack = [(b, [i], e['len'])]; best = None
        while stack:
            u, path, L = stack.pop()
            if u == a: best = path; break
            if len(path) >= 14 or L > 420: continue
            for v, j in out_[u]:
                if j not in path: stack.append((v, path + [j], L + E[j]['len']))
        if not best or len(best) < 2: continue
        pts = []
        for j in best:
            p = E[j]['pts'] if E[j]['oneway'] > 0 else E[j]['pts'][::-1]; pts.extend(p[:-1].tolist())
        pts = np.asarray(pts)
        if len(pts) < 5: continue
        poly = shapely.Polygon(pts)
        if not poly.is_valid or poly.area < 40: continue
        per = poly.length; circ = 4 * math.pi * poly.area / (per * per); c = poly.centroid; rr = np.hypot(pts[:, 0] - c.x, pts[:, 1] - c.y)
        if circ < 0.72 or rr.std() / rr.mean() > 0.22 or rr.mean() > 60 or rr.mean() < 4: continue
        k = len(found); found[k] = (best, c.x, c.y, float(rr.mean())); used.update(best)
    return list(found.values())

def resample(p):
    """the vertices of the line plus a point every STEP metres at most -> (points, distance along)"""
    seg = np.hypot(*(p[1:] - p[:-1]).T); out = [p[0]]
    for k in range(len(seg)):
        n = int(math.ceil(seg[k] / STEP))
        for j in range(1, n + 1): out.append(p[k] + (p[k + 1] - p[k]) * (j / n))
    q = np.asarray(out); s = np.concatenate([[0], np.cumsum(np.hypot(*(q[1:] - q[:-1]).T))]); return q, s

def dp3(q, y, tol_h, tol_v):
    """Douglas-Peucker in (x, z, y) with separate tolerances -> indices kept"""
    P = np.column_stack([q[:, 0], q[:, 1], y * (tol_h / tol_v)]); n = len(P); keep = np.zeros(n, bool); keep[0] = keep[-1] = True; st = [(0, n - 1)]
    while st:
        a, b = st.pop()
        if b <= a + 1: continue
        ab = P[b] - P[a]; L2 = float(ab @ ab); v = P[a + 1:b] - P[a]
        if L2 < 1e-9: d = np.sqrt((v * v).sum(1))
        else:
            t = np.clip((v @ ab) / L2, 0, 1); w = v - t[:, None] * ab; d = np.sqrt((w * w).sum(1))
        k = int(np.argmax(d))
        if d[k] > tol_h: keep[a + 1 + k] = True; st.append((a, a + 1 + k)); st.append((a + 1 + k, b))
    return np.nonzero(keep)[0]

def level(E, chains, P, y, ii, jj, fixed, rbof, nN, limit):
    """Roads of one level whose surfaces overlap (a ramp leaving a motorway, two carriageways side by side, a side street
    that runs into a main road) get the same height where they overlap. Side by side both give way; at a junction the
    lesser road meets the profile of the greater one. The correction runs out along the roads within about 50 m.
    -> (new heights, which points lie on an overlap)"""
    cnt = len(y); sa = []; sb = []; sk = []; hw = np.array([width_of(e, rbof.get(k, 0)) / 2 for k, e in enumerate(E)]); cl = np.array([CLS[e['cls']] for e in E])
    for k, (idx, q, s) in enumerate(chains):
        if cl[k] > 8 or E[k]['tunnel']: continue
        sa.extend(idx[:-1].tolist()); sb.extend(idx[1:].tolist()); sk.extend([k] * (len(idx) - 1))
    sa = np.asarray(sa); sb = np.asarray(sb); sk = np.asarray(sk); A = P[sa]; D = P[sb] - A; ln = np.maximum(np.hypot(D[:, 0], D[:, 1]), 1e-6); U = D / ln[:, None]
    # does a road go on through its end node in the same class (and so keep its profile there)?
    atn = collections.defaultdict(list)
    for k, (idx, q, s) in enumerate(chains):
        if cl[k] > 8 or len(q) < 2: continue
        a = q[1] - q[0]; b = q[-2] - q[-1]; atn[idx[0]].append((k, a / max(np.hypot(*a), 1e-6))); atn[idx[-1]].append((k, b / max(np.hypot(*b), 1e-6)))
    thru = set()
    for n, L in atn.items():
        for k, u in L:
            if any(j != k and cl[j] <= cl[k] and u @ v < -0.8 for j, v in L): thru.add((k, int(n)))
    tree = shapely.STRtree(shapely.linestrings(np.stack([A, P[sb]], axis=1))); pi = []; pk = []; pd = []
    for k, (idx, q, s) in enumerate(chains):
        if cl[k] > 8 or E[k]['tunnel']: continue
        n = len(idx); dq = np.gradient(q, axis=0) if n > 1 else np.zeros_like(q); dq = dq / np.maximum(np.hypot(dq[:, 0], dq[:, 1]), 1e-6)[:, None]; pi.append(idx); pk.append(np.full(n, k)); pd.append(dq)
    pi = np.concatenate(pi); pk = np.concatenate(pk); pd = np.concatenate(pd); pt = shapely.points(P[pi]); a, b = tree.query(shapely.buffer(pt, hw[pk] + hw.max() * 0 + 8.0), predicate='intersects')
    ok = sk[b] != pk[a]; a = a[ok]; b = b[ok]; v = P[pi[a]] - A[b]; t = np.clip((v * U[b]).sum(1) / ln[b], 0, 1); f = A[b] + D[b] * t[:, None]; d = np.hypot(*(P[pi[a]] - f).T)
    ok = d < hw[pk[a]] + hw[sk[b]] - 0.3; a = a[ok]; b = b[ok]; t = t[ok]; d = d[ok]
    key = pi[a].astype(np.int64) * len(E) * 1 + sk[b]; o = np.lexsort((d, key)); first = np.ones(len(o), bool); first[1:] = key[o][1:] != key[o][:-1]; o = o[first]; a = a[o]; b = b[o]; t = t[o]
    p = pi[a]; k1 = pk[a]; k2 = sk[b]; same = ((t < 1e-6) & (sa[b] == p)) | ((t > 1 - 1e-6) & (sb[b] == p)); ok = ~same & (np.abs(y[p] - ((1 - t) * y[sa[b]] + t * y[sb[b]])) < 1.4); a = a[ok]; b = b[ok]; t = t[ok]; p = p[ok]; k1 = k1[ok]; k2 = k2[ok]
    par = np.abs((pd[a] * U[b]).sum(1)) > 0.8; na = np.array([c[0][0] for c in chains]); nb = np.array([c[0][-1] for c in chains])
    def goes(k, k_o):                                                 # the shared node of two crossing roads, and whether k goes on through it
        for n in (na[k], nb[k]):
            if n == na[k_o] or n == nb[k_o]: return (k, int(n)) in thru
        return True
    one = np.zeros(len(p), bool)
    for i in np.nonzero(~par)[0]:
        k, j = int(k1[i]), int(k2[i])
        if cl[k] != cl[j]: one[i] = cl[k] > cl[j]
        else: gk, gj = goes(k, j), goes(j, k); one[i] = (gj and not gk) or (gk == gj and k > j)
    use = par | one; p = p[use]; b = b[use]; t = t[use]; par = par[use]; res = lambda z: z[p] - ((1 - t) * z[sa[b]] + t * z[sb[b]])
    r0 = res(y); A_ = sp.coo_matrix((STEP / np.maximum(np.hypot(P[ii, 0] - P[jj, 0], P[ii, 1] - P[jj, 1]), 1.0), (ii, jj)), shape=(cnt, cnt)); A_ = (A_ + A_.T).tocsr(); L = sp.diags(np.asarray(A_.sum(1)).ravel()) - A_; mu = np.where(fixed, 20.0, (STEP / 50.0) ** 2); W = 3.0; m = int(par.sum())
    B = sp.coo_matrix((np.concatenate([np.ones(m), -(1 - t[par]), -t[par]]), (np.concatenate([np.arange(m)] * 3), np.concatenate([p[par], sa[b[par]], sb[b[par]]]))), shape=(m, cnt)).tocsr(); q1 = ~par; z = y.copy(); d1 = np.zeros(cnt); np.add.at(d1, p[q1], W); H = L + sp.diags(mu + d1) + W * (B.T @ B)
    for it in range(6):                                               # (the correction is always counted from the first heights; the lesser road follows the greater one from round to round)
        tg = (1 - t[q1]) * z[sa[b[q1]]] + t[q1] * z[sb[b[q1]]] - y[p[q1]]; rhs = -W * (B.T @ (B @ y)); np.add.at(rhs, p[q1], W * tg); c, info = spl.cg(H, rhs, x0=z - y, rtol=1e-7, maxiter=3000); z = y + c
    z = limit(z)
    r1 = res(z); h = lambda r: ' '.join('%d' % int((np.abs(r) > q_).sum()) for q_ in (0.1, 0.25, 0.5, 1.0)); print('level: %d overlaps, apart by more than 0.1 / 0.25 / 0.5 / 1 m: %s -> %s; largest correction %.2f m' % (len(p), h(r0), h(r1), float(np.abs(z - y).max())))
    on = np.zeros(cnt, bool); on[p] = True; on[sa[b]] = True; on[sb[b]] = True; return z, on

def run(work, out):
    G = graph.build(cache=os.path.join(work, 'graph_foot.pkl'), foot=True); E0 = G['edges']; N0 = G['nodes']
    keep, reg = select(G); E = [E0[i] for i in keep]
    used = sorted({e['a'] for e in E} | {e['b'] for e in E}); remap = {n: i for i, n in enumerate(used)}; N = N0[used]
    for e in E: e['a'] = remap[e['a']]; e['b'] = remap[e['b']]
    print('edges kept %d of %d, nodes %d' % (len(E), len(E0), len(N)))
    rbs = roundabouts(E, len(N)); rbof = {}
    for k, (es, cx, cz, r) in enumerate(rbs):
        for j in es: rbof[j] = k + 1
    print('roundabouts found:', len(rbs))
    # --- heights: every edge resampled, one smooth solve over the whole network
    H = ndi.gaussian_filter(np.load(os.path.join(work, 'dem.npy')), 0.5)
    def Hs(x, z):
        fx = (x - dem.EXT[0]) / dem.CELL; fz = (z - dem.EXT[1]) / dem.CELL; ix = np.clip(np.floor(fx).astype(int), 0, H.shape[1] - 2); iz = np.clip(np.floor(fz).astype(int), 0, H.shape[0] - 2); tx = np.clip(fx - ix, 0, 1); tz = np.clip(fz - iz, 0, 1)
        return (H[iz, ix] * (1 - tx) + H[iz, ix + 1] * tx) * (1 - tz) + (H[iz + 1, ix] * (1 - tx) + H[iz + 1, ix + 1] * tx) * tz
    nN = len(N); P = [N]; cnt = nN; chains = []; ii = []; jj = []; m = np.full(nN, 9.0); pe = []
    for k, e in enumerate(E):
        q, s = resample(e['pts']); n = len(q); idx = np.empty(n, np.int64); idx[0] = e['a']; idx[-1] = e['b']
        if n > 2: idx[1:-1] = np.arange(cnt, cnt + n - 2); P.append(q[1:-1]); cnt += n - 2
        chains.append((idx, q, s)); ii.extend(idx[:-1].tolist()); jj.extend(idx[1:].tolist())
        c = CLS[e['cls']]; br = e['bridge'] or e['level'] > 0; mm = 0.0 if br else (STEP / SMOOTH[c]) ** 2
        pe.append((idx, mm)); m[e['a']] = min(m[e['a']], mm if not br else 9.0); m[e['b']] = min(m[e['b']], mm if not br else 9.0)
    P = np.concatenate(P); mu = np.zeros(cnt); mu[:nN] = np.where(m > 8.0, 1e-4, m)
    for idx, mm in pe:
        if len(idx) > 2: mu[idx[1:-1]] = mm
    d = Hs(P[:, 0], P[:, 1]).astype(np.float64)
    ii = np.asarray(ii); jj = np.asarray(jj); A = sp.coo_matrix((np.ones(len(ii)), (ii, jj)), shape=(cnt, cnt)); A = (A + A.T).tocsr(); L = sp.diags(np.asarray(A.sum(1)).ravel()) - A
    # the hill villages (the region of Katzir): a street may be as steep as its hill (the slope of the ground through a window of 50 m to both
    # sides, up to CAP), the ground keeps its full weight there, and a dead end goes on at the slope of its last metres instead of levelling out.
    # (not in the towns: what rises beside a dead end there is a building in the surface model)
    LIM = [0.06, 0.07, 0.09, 0.10, 0.12, 0.16, 0.16, 0.18, 0.25, 9, 9]; CAP = [0.06, 0.07, 0.09, 0.13, 0.17, 0.27, 0.27, 0.27, 0.34, 9, 9]
    hb = REGIONS['katzir']['box']; hill = (P[:, 0] > hb[0]) & (P[:, 0] < hb[2]) & (P[:, 1] > hb[1]) & (P[:, 1] < hb[3])
    deg = np.asarray(A.sum(1)).ravel(); plim = np.zeros(len(ii)); flux = np.zeros(cnt); o = 0; dead = 0
    for k, e in enumerate(E):
        idx, q, s = chains[k]; n = len(idx); z = d[idx]; c = CLS[e['cls']]; plim[o:o + n - 1] = LIM[c]
        if c < 9 and hill[idx].all() and not (e['bridge'] or e['tunnel'] or e['level']):
            mid = (s[1:] + s[:-1]) / 2; hi = np.minimum(np.maximum(np.searchsorted(s, mid + 50, side='right'), 2), n); lo = np.minimum(np.searchsorted(s, mid - 50), hi - 2)
            C = lambda v: np.concatenate([[0.0], np.cumsum(v)]); S0 = hi - lo; Ss = C(s)[hi] - C(s)[lo]; Sz = C(z)[hi] - C(z)[lo]; Sss = C(s * s)[hi] - C(s * s)[lo]; Ssz = C(s * z)[hi] - C(s * z)[lo]; g = (S0 * Ssz - Ss * Sz) / np.maximum(S0 * Sss - Ss * Ss, 1e-6)
            plim[o:o + n - 1] = np.clip(1.15 * np.abs(g) + 0.01, LIM[c], CAP[c])
            for end, sg in ((0, -1.0), (n - 1, 1.0)):
                if deg[idx[end]] == 1 and s[-1] > 25: flux[idx[end]] = np.clip(sg * g[0 if end == 0 else -1], -CAP[c], CAP[c]) * STEP; dead += 1
        o += n - 1
    print('dead ends on the hills that keep their slope:', dead)
    def solve(mu, d):
        M = sp.diags(mu + 1e-7); y, info = spl.cg(L + M, M @ d + flux, x0=d, rtol=1e-7, maxiter=4000); return y
    y = solve(mu, d)
    # --- crossings of roads on different levels
    lines = np.array([shapely.LineString(c[1]) for c in chains], dtype=object); tree = shapely.STRtree(lines)
    spec = [k for k, e in enumerate(E) if e['bridge'] or e['tunnel'] or e['level'] != 0]; pins = []; rel = []
    def lev(e): return e['level'] + (0.5 if e['bridge'] and e['level'] == 0 else 0) - (0.5 if e['tunnel'] and e['level'] == 0 else 0)
    for k in spec:
        for j in tree.query(lines[k], predicate='intersects').tolist():
            if j == k: continue
            a, b = E[k], E[j]
            if len({a['a'], a['b']} & {b['a'], b['b']}): continue
            if lev(a) <= lev(b): continue                         # k is the upper one of the pair
            x = lines[k].intersection(lines[j]); x = x if x.geom_type == 'Point' else x.representative_point()
            pins.append((k, j, x.x, x.y))
    print('level crossings:', len(pins))
    def near(k, x, z): idx, q, s = chains[k]; i = int(np.argmin(np.hypot(q[:, 0] - x, q[:, 1] - z))); return idx[i], i
    mu2 = mu.copy()
    for k, j, x, z in pins:                                           # the lower road forgets the deck that the surface model saw above it
        idx, q, s = chains[j]; w = np.hypot(q[:, 0] - x, q[:, 1] - z) < 45
        if w.sum() < len(idx) - 1: mu2[idx[w]] = np.where(idx[w] < nN, mu2[idx[w]] * 0.05, 0.0)
    nb = [[] for _ in range(cnt)]
    for a_, b_ in zip(ii.tolist(), jj.tolist()):
        dd = float(np.hypot(P[a_, 0] - P[b_, 0], P[a_, 1] - P[b_, 1])); nb[a_].append((b_, dd)); nb[b_].append((a_, dd))
    pcls = np.full(cnt, 10, np.int8)
    for k, e in enumerate(E): idx = chains[k][0]; pcls[idx] = np.minimum(pcls[idx], CLS[e['cls']])
    def reach(seeds, R):
        """graph distance from the seeds, up to R metres -> {point: distance}"""
        import heapq
        seen = {s_: 0.0 for s_ in seeds}; pq = [(0.0, s_) for s_ in seeds]; heapq.heapify(pq)
        while pq:
            du, u = heapq.heappop(pq)
            if du > seen.get(u, 1e9): continue
            for v, dd in nb[u]:
                dv = du + dd
                if dv < R and dv < seen.get(v, 1e9): seen[v] = dv; heapq.heappush(pq, (dv, v))
        return seen
    y = solve(mu2, d)
    for it in range(2):                                               # where the ground is rougher than a road of that class can be, the road irons out more of it
        g = np.abs(y[ii] - y[jj]) / np.maximum(np.hypot(P[ii, 0] - P[jj, 0], P[ii, 1] - P[jj, 1]), 0.5); over = (g > plim) & ~(hill[ii] & hill[jj])
        print('   pass %d: pieces steeper than their class allows: %d' % (it, int(over.sum())))
        if not over.any(): break
        for v, dv in reach(sorted(set(ii[over].tolist()) | set(jj[over].tolist())), 120.0).items(): mu2[v] = min(mu2[v], mu[v] * (0.04 + 0.96 * (dv / 120.0) ** 2))
        y = solve(mu2, d)
    # decks: the upper road of every crossing is lifted until it clears the lower one, and the lift runs out along the
    # roads that lead to it as a smooth ramp no steeper than the class allows (a lowered tunnel works the same way)
    GMAX = [0.05, 0.05, 0.06, 0.07, 0.08, 0.09, 0.09, 0.10, 0.12, 0.2, 0.3]
    for rnd in range(4):
        lift = np.zeros(cnt); n_ = 0
        for k, j, x, z in pins:
            pu, _ = near(k, x, z); pl, _ = near(j, x, z); df = CLEAR + 0.3 - (y[pu] - y[pl])
            if df <= 0.05: continue
            n_ += 1; down = E[j]['tunnel'] and not E[k]['bridge']; seed = pl if down else pu; R = 1.5 * df / GMAX[pcls[seed]]
            for v, dv in reach([seed], R).items():
                t = 1 - dv / R; v_ = df * t * t * (3 - 2 * t) * (-1 if down else 1)
                if abs(v_) > abs(lift[v]): lift[v] = v_
        if not n_: break
        y = y + lift
    # the last word: no piece of road steeper than 1.25 x what its class allows (a cliff or a flaw of the surface model
    # is spread over its neighbours); the points that hold a clearance stay where they are
    fixed = np.zeros(cnt, bool)
    for k, j, x, z in pins: fixed[near(k, x, z)[0]] = True; fixed[near(j, x, z)[0]] = True
    dij = np.maximum(np.hypot(P[ii, 0] - P[jj, 0], P[ii, 1] - P[jj, 1]), 0.5); lim = np.where(hill[ii] & hill[jj], plim, np.asarray(LIM)[np.maximum(pcls[ii], pcls[jj])]) * 1.25 * dij; wi = np.where(fixed[ii], 0.0, 1.0); wj = np.where(fixed[jj], 0.0, 1.0); ws = np.maximum(wi + wj, 1e-9)
    def limit(y, lim=lim):
        for it in range(120):
            dy = y[jj] - y[ii]; ex = np.sign(dy) * np.maximum(np.abs(dy) - lim, 0.0)
            if it % 40 == 0: print('   limiter %d: %d pieces over' % (it, int((np.abs(ex) > 0.02).sum())))
            corr = np.zeros(cnt); np.add.at(corr, ii, ex * wi / ws * 0.5); np.add.at(corr, jj, -ex * wj / ws * 0.5); y = y + corr
        return y
    y = limit(y)
    y, onlap = level(E, chains, P, y, ii, jj, fixed, rbof, nN, lambda z: limit(z, np.maximum(lim, np.abs(y[jj] - y[ii]))))
    left = sum(1 for k, j, x, z in pins if y[near(k, x, z)[0]] - y[near(j, x, z)[0]] < CLEAR - 0.3); print('crossings still lower than %.1f m: %d of %d' % (CLEAR, left, len(pins)))
    # --- simplify and write
    names = [['', '']]; nid = {('', ''): 0}; px = []; ea = []; eb = []; ecls = []; efl = []; enm = []; ew = []; esp = []; elv = []; ep0 = []; epn = []; erb = []; erg = []; eln = []; grades = collections.defaultdict(list); npt = 0
    for k, e in enumerate(E):
        idx, q, s = chains[k]; yy = y[idx]; inreg = reg[k] > 0; kp = dp3(q, yy, 0.25 if inreg else 0.6, 0.12 if inreg else 0.25); rb = rbof.get(k, 0); lap = onlap[idx]
        for _ in range(40):                                           # where roads overlap their heights are kept to 6 cm
            er = np.where(lap, np.abs(np.interp(s, s[kp], yy[kp]) - yy), 0.0); w_ = int(np.argmax(er))
            if er[w_] < 0.06: break
            kp = np.sort(np.append(kp, w_))
        w = width_of(e, rb); c = CLS[e['cls']]
        nm = (e['name'][0] or e['name'][2] or '', e['name'][1] or '')
        if nm not in nid: nid[nm] = len(names); names.append(list(nm))
        unp = (e['surface'] in UNPAVED) or (c == 8 and e['surface'] not in ('paved', 'asphalt', 'concrete', 'paving_stones'))
        fl = (1 if e['oneway'] > 0 else 0) | (2 if e['oneway'] < 0 else 0) | (4 if (e['bridge'] or e['level'] > 0) else 0) | (8 if e['tunnel'] else 0) | (16 if e['link'] else 0) | (32 if rb else 0) | (64 if (e['closed'] or e['build']) else 0) | (128 if unp else 0)
        ea.append(e['a']); eb.append(e['b']); ecls.append(c); efl.append(fl); enm.append(nid[nm]); ew.append(int(round(min(63.0, w) * 4))); esp.append(int(e['kmh'] or KMH[c])); elv.append(int(max(-3, min(4, e['level'])))); ep0.append(npt); epn.append(len(kp)); erb.append(rb); erg.append(reg[k]); eln.append(lanes_of(e, w, rb))
        px.append(np.column_stack([q[kp, 0], yy[kp], q[kp, 1]])); npt += len(kp)
        if s[-1] > 30 and c <= 8: grades[c].append(float(np.max(np.abs(np.diff(yy)) / np.maximum(np.diff(s), 1e-3))))
    px = np.concatenate(px); ny = y[:nN]
    meta = {'v': 1, 'names': names, 'classes': ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'living', 'service', 'track', 'foot', 'steps'], 'regions': RNAME,
            'flags': {'fwd': 1, 'back': 2, 'bridge': 4, 'tunnel': 8, 'link': 16, 'roundabout': 32, 'closed': 64, 'unpaved': 128}, 'nodes': int(nN), 'edges': len(E), 'points': int(npt)}
    arrays = {'nx': ('f32', np.column_stack([N[:, 0], ny, N[:, 1]]).ravel()), 'ea': ('u32', ea), 'eb': ('u32', eb), 'ecls': ('u8', ecls), 'efl': ('u8', efl), 'enm': ('u16', enm), 'ew': ('u8', ew), 'esp': ('u8', esp), 'elv': ('i8', elv),
              'ep0': ('u32', ep0), 'epn': ('u16', epn), 'erb': ('u16', erb), 'erg': ('u8', erg), 'eln': ('u8', eln), 'px': ('f32', px.ravel()), 'rb': ('f32', np.asarray([[cx, float(np.mean(np.concatenate([y[chains[j][0]] for j in es]))), cz, r] for es, cx, cz, r in rbs], dtype=np.float32).ravel())}
    size = pack.write(os.path.join(out, 'il_roads.ilp'), meta, arrays)
    print('il_roads.ilp %.2f MB: %d edges, %d points (%.1f a road), %d names' % (size / 1e6, len(E), npt, npt / len(E), len(names)))
    for c in sorted(grades): g = np.asarray(grades[c]); print('   %-11s steepest piece: median %4.1f%%  95%% of roads under %4.1f%%  max %4.1f%%' % (meta['classes'][c], 100 * np.median(g), 100 * np.percentile(g, 95), 100 * g.max()))
    worst = []
    for k, e in enumerate(E):
        idx, q, s = chains[k]; c = CLS[e['cls']]
        if c > 8 or s[-1] < 12: continue
        g = np.abs(np.diff(y[idx])) / np.maximum(np.diff(s), 0.5); worst.append((float(g.max()), k))
    worst.sort(reverse=True)
    for g, k in worst[:8]: e = E[k]; q = chains[k][1]; print('   steep %3.0f%%  %-11s len %4.0f  at (%.0f, %.0f)  bridge %s level %d  %s' % (100 * g, e['cls'], e['len'], q[0, 0], q[0, 1], e['bridge'], e['level'], RNAME[reg[k] - 1] if reg[k] else '-'))
    json.dump({'rb': [[cx, cz, r] for es, cx, cz, r in rbs]}, open(os.path.join(work, 'roads_dbg.json'), 'w'))

if __name__ == '__main__':
    run(sys.argv[1], sys.argv[2])
