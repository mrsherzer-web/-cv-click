"""A small modelling kit on Blender's bmesh (run with the bpy module): parts with rounded edges, tubes, turned shapes, cloth; the light
that corners lose is worked out here and stored in the vertex colours. Axes are the game's: x right, y up, +z the front; metres."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

def lin(h):
    if isinstance(h, str): h = int(h.lstrip('#'), 16)
    return [((v / 255) / 12.92 if v / 255 <= 0.04045 else ((v / 255 + 0.055) / 1.055) ** 2.4) for v in ((h >> 16) & 255, (h >> 8) & 255, h & 255)]

class Node:
    """one mesh of the pack: parts are added to it, done() gives arrays"""
    def __init__(s, name, kind='rough', rough=0.85): s.name, s.kind, s.rough, s.parts = name, kind, rough, []
    def add(s, bm, color, M=None, angle=35, vary=0.05, fn=None, flat=False, keep=False):
        """fn(p, n) -> colour factor or a full colour (list of 3) for a point of the part in its own space"""
        if M is not None: bm.transform(M)
        if not keep: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
        if not flat:
            me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angle))
        me.calc_loop_triangles(); nv = len(me.vertices); co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        nl = len(me.loops); li = np.empty(nl, int); me.loops.foreach_get('vertex_index', li); cn = np.empty(nl * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3)
        nt = len(me.loop_triangles); lt = np.empty(nt * 3, int); me.loop_triangles.foreach_get('loops', lt)
        base = lin(color); col = np.empty((nl, 3))
        for k in range(nl):
            p = co[li[k]]; c = base
            if fn is not None:
                f = fn(p, cn[k]); c = f if isinstance(f, (list, tuple)) else [base[0] * f, base[1] * f, base[2] * f]
            if vary: j = 1 + vary * noise.noise(Vector(p) * 2.7) + vary * 0.6 * noise.noise(Vector(p) * 11.0); c = [c[0] * j, c[1] * j, c[2] * j]
            col[k] = c
        s.parts.append((co[li], cn, col, lt, co, [tuple(li[lt[q * 3:q * 3 + 3]]) for q in range(nt)])); bpy.data.meshes.remove(me); return s

def _dirs(n, seed=3):
    r = random.Random(seed); out = []
    for i in range(n):
        u = (i + 0.5) / n; ph = i * 2.399963 + r.random() * 0.3; ct = math.sqrt(1 - u); st = math.sqrt(u); out.append((st * math.cos(ph), st * math.sin(ph), ct))   # cosine-weighted
    return out

def bake(nodes, dist=0.6, rays=40, ground=True, dark=0.72, others=()):
    """ambient light of a group of nodes that stand together; writes into their colours"""
    V, P = [], []
    for nd in list(nodes) + list(others):
        for pt in nd.parts:
            o = len(V); V.extend(map(tuple, pt[4])); P.extend((a + o, b + o, c + o) for a, b, c in pt[5])
    if ground: o = len(V); V += [(-60, -0.01, -60), (60, -0.01, -60), (60, -0.01, 60), (-60, -0.01, 60)]; P += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
    T = BVHTree.FromPolygons(V, P, all_triangles=True, epsilon=0.0); D = _dirs(rays)
    for nd in nodes:
        for k, (co, cn, col, lt, vv, tr) in enumerate(nd.parts):
            seen = {}
            for q in range(len(co)):
                key = (round(co[q][0], 4), round(co[q][1], 4), round(co[q][2], 4), round(cn[q][0], 1), round(cn[q][1], 1), round(cn[q][2], 1)); a = seen.get(key)
                if a is None:
                    n = Vector(cn[q]); n.normalize(); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(co[q]) + n * 0.004; hit = 0.0
                    for dx, dy, dz in D:
                        r = T.ray_cast(o, t * dx + b * dy + n * dz, dist)
                        if r[0] is not None: hit += 1 - (r[3] / dist) * 0.55
                    a = seen[key] = 1 - dark * min(1.0, hit / rays * 1.12)
                col[q] *= a

def arrays(nd):
    co = np.concatenate([p[0] for p in nd.parts]); cn = np.concatenate([p[1] for p in nd.parts]); col = np.concatenate([p[2] for p in nd.parts]); off = 0; tri = []
    for p in nd.parts: tri.append(p[3] + off); off += len(p[0])
    tri = np.concatenate(tri); mn, mx = co.min(0), co.max(0); sc = np.maximum((mx - mn) / 65534, 1e-9)
    q = np.concatenate([np.round((co - mn) / sc).astype(np.int64), np.round(np.clip(cn, -1, 1) * 127).astype(np.int64) + 200, np.round(np.sqrt(np.clip(col, 0, 4) / 4) * 255).astype(np.int64)], 1)
    u, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.reshape(-1)
    t = inv[tri].reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    order = np.full(len(u), -1, int); idx = t.reshape(-1); _, first = np.unique(idx, return_index=True); seq = idx[np.sort(first)]; order[seq] = np.arange(len(seq)); u = u[seq]; t = order[t]   # vertices in the order they are drawn
    return dict(name=nd.name, kind=nd.kind, rough=nd.rough, mn=[float(v) for v in mn], sc=[float(v) for v in sc]), u[:, :3].astype(np.uint16), (u[:, 3:6] - 200).astype(np.int8), u[:, 6:9].astype(np.uint8), t.reshape(-1).astype(np.uint32)

# ------------------------------------------------------------------ shapes
def rbox(w, h, d, r=0.02, seg=2, cuts=0):
    """a box standing on y = 0, centred in x and z, edges rounded"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(w, h, d), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, h / 2, 0), verts=bm.verts)
    if cuts: bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cuts, use_grid_fill=True)
    if r > 0:
        es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.5]; bmesh.ops.bevel(bm, geom=es, offset=min(r, w * 0.49, h * 0.49, d * 0.49), segments=seg, profile=0.5, affect='EDGES')
    return bm

def cushion(w, h, d, puff=0.03, sag=0.0, n=6, r=0.045, seed=0):
    """a soft block: rounded, swollen in the middle of its faces, pressed in from above by `sag`"""
    bm = rbox(w, h, d, 0, 1, n); q = 4.0
    for v in bm.verts:
        x, y, z = v.co.x / (w / 2), (v.co.y - h / 2) / (h / 2), v.co.z / (d / 2); m = max(abs(x), abs(y), abs(z), 1e-6); l = (abs(x) ** 8 + abs(y) ** 8 + abs(z) ** 8) ** (1 / 8); k = m / l if l > 0 else 1
        x, y, z = x * k, y * k, z * k; px = puff * (1 - y * y) * (1 - z * z) * x; py = puff * (1 - x * x) * (1 - z * z) * y; pz = puff * (1 - x * x) * (1 - y * y) * z
        s = sag * max(0, 1 - x * x) * max(0, 1 - z * z) if y > 0 else 0; w0 = noise.noise(Vector((x * 1.6 + seed, y * 1.6, z * 1.6))) * 0.008
        v.co = Vector((x * w / 2 + px, h / 2 + y * h / 2 + py - s + w0, z * d / 2 + pz))
    return bm

def tube(P, r, seg=8, caps=True, closed=False):
    """a round bar along the points P (r: number or one per point)"""
    bm = bmesh.new(); P = [Vector(p) for p in P]; n = len(P); rs = r if isinstance(r, (list, tuple)) else [r] * n; rings = []; up = None
    for i in range(n):
        a = P[(i - 1) % n] if (i > 0 or closed) else P[i]; b = P[(i + 1) % n] if (i < n - 1 or closed) else P[i]; d = (b - a).normalized()
        if up is None: up = d.orthogonal().normalized()
        else: up = (up - d * up.dot(d)); up = up.normalized() if up.length > 1e-6 else d.orthogonal().normalized()
        s = d.cross(up); rings.append([bm.verts.new(P[i] + (up * math.cos(t) + s * math.sin(t)) * rs[i]) for t in [k / seg * math.tau for k in range(seg)]])
    for i in range(n if closed else n - 1):
        A, B = rings[i], rings[(i + 1) % n]
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    if caps and not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    return bm

def arc(P, k=5):
    """a polyline with rounded corners (Catmull-Rom)"""
    P = [Vector(p) for p in P]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for j in range(k): t = j / k; out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]

def lathe(prof, seg=16, a0=0.0, a1=math.tau):
    """a turned shape around y; prof = [(radius, y), ...] from the bottom up"""
    bm = bmesh.new(); full = abs(a1 - a0 - math.tau) < 1e-6; n = seg if full else seg + 1; R = []
    for r, y in prof: R.append([bm.verts.new((0, y, 0))] if r < 1e-6 else [bm.verts.new((r * math.cos(a0 + (a1 - a0) * k / seg), y, r * math.sin(a0 + (a1 - a0) * k / seg))) for k in range(n)])
    for A, B in zip(R, R[1:]):
        for k in range(seg):
            k2 = (k + 1) % n if full else k + 1
            f = [A[0], B[k2], B[k]] if len(A) == 1 and len(B) > 1 else [A[k], A[k2], B[0]] if len(B) == 1 and len(A) > 1 else [A[k], A[k2], B[k2], B[k]] if len(A) > 1 else None
            if f: bm.faces.new(f)
    return bm

def sheet(fn, nu, nv, two=0.0):
    """a cloth or a roof: fn(u, v) -> point, u and v from 0 to 1; two = thickness of a second skin below it"""
    bm = bmesh.new(); G = [[bm.verts.new(fn(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
    for j in range(nv):
        for i in range(nu): bm.faces.new((G[j][i], G[j + 1][i], G[j + 1][i + 1], G[j][i + 1]))
    if two:
        bm.normal_update(); H = [[bm.verts.new(v.co - v.normal * two) for v in row] for row in G]
        for j in range(nv):
            for i in range(nu): bm.faces.new((H[j][i], H[j][i + 1], H[j + 1][i + 1], H[j + 1][i]))
        rim = [G[0][i] for i in range(nu + 1)] + [G[j][nu] for j in range(1, nv + 1)] + [G[nv][i] for i in range(nu - 1, -1, -1)] + [G[j][0] for j in range(nv - 1, 0, -1)]; rh = [H[0][i] for i in range(nu + 1)] + [H[j][nu] for j in range(1, nv + 1)] + [H[nv][i] for i in range(nu - 1, -1, -1)] + [H[j][0] for j in range(nv - 1, 0, -1)]
        for a in range(len(rim)): b = (a + 1) % len(rim); bm.faces.new((rim[a], rim[b], rh[b], rh[a]))
    return bm

def T(x=0, y=0, z=0, ry=0, rx=0, rz=0, s=None):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')
    return M @ Matrix.Diagonal((s, s, s, 1)) if s else M
