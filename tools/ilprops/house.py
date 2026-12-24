"""The house of Gefen's parents in Katzir: an invented house (no real one was copied) in the way houses are built there - pale plaster over a stone-faced
ground floor, a hipped roof of red tiles, shutters, a sun boiler, a pergola with a climbing plant, a low stone wall along the garden.
x right, y up, +z the front (the street). The floor is 0.3 above the plot; the foundation goes 1.6 down for a sloping plot."""
import math, random
from kit import *
from mathutils import Vector, noise
PL, ST, TR, FR = '#e9e2d2', '#cdb994', '#f4efe4', '#5a4632'
def N(p): return noise.noise(Vector(p))

def house(group):
    W, M, G, L, V = Node('houseW', rough=0.93), Node('houseM', 'metal', 0.5), Node('houseG', 'glass2', 0.12), Node('houseL', 'light', 0.6), Node('houseV', 'leaf', 0.9); F0 = 0.3
    def plaster(p, n): return 0.95 + 0.07 * N((p[0] * 0.7, p[1] * 0.9, p[2] * 0.7)) - 0.10 * max(0, 0.6 - p[1]) - 0.05 * max(0, N((p[0] * 4, p[1] * 0.35, p[2] * 4)))
    # walls: boxes cut by openings. wall(x0, z0, x1, z1, y0, y1, holes) with holes along the wall [(s0, s1, h0, h1)], the outside on the right of the way
    def wall(x0, z0, x1, z1, y0, y1, holes=(), color=PL, fn=plaster, t=0.22):
        ln = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / ln, (z1 - z0) / ln; nx, nz = -uz, ux   # inside
        ry = math.atan2(-uz, ux); cx = sorted({0.0, ln, *[h[0] for h in holes], *[h[1] for h in holes]}); cy = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
        def pt(s, y, d): return Vector((x0 + ux * s + nx * d, y, z0 + uz * s + nz * d))
        bm = bmesh.new(); quad = lambda *P: bm.faces.new([bm.verts.new(p) for p in P])
        for a, b in zip(cx, cx[1:]):
            n = max(1, int((b - a) / 1.1))
            for c, d in zip(cy, cy[1:]):
                if any(a >= h[0] - 1e-6 and b <= h[1] + 1e-6 and c >= h[2] - 1e-6 and d <= h[3] + 1e-6 for h in holes): continue
                m = max(1, int((d - c) / 1.1))
                for i in range(n):
                    for j in range(m): s0, s1, q0, q1 = a + (b - a) * i / n, a + (b - a) * (i + 1) / n, c + (d - c) * j / m, c + (d - c) * (j + 1) / m; quad(pt(s0, q0, 0), pt(s1, q0, 0), pt(s1, q1, 0), pt(s0, q1, 0))
        for s0, s1, h0, h1 in holes: quad(pt(s0, h0, 0), pt(s0, h1, 0), pt(s0, h1, t), pt(s0, h0, t)); quad(pt(s1, h0, 0), pt(s1, h0, t), pt(s1, h1, t), pt(s1, h1, 0)); quad(pt(s0, h1, 0), pt(s1, h1, 0), pt(s1, h1, t), pt(s0, h1, t)); quad(pt(s0, h0, 0), pt(s0, h0, t), pt(s1, h0, t), pt(s1, h0, 0))
        # turn the faces outward
        bm.normal_update()
        W.add(bm, color, keep=True, flat=True, fn=fn, vary=0.02); return pt, ry
    def window(pt, ry, s0, s1, h0, h1, shut=0.0, light=False, kind='win'):
        w, h, sm = s1 - s0, h1 - h0, (s0 + s1) / 2; at = lambda s, y, d: T(*pt(s, y, d), ry=ry)
        for s in (s0 + 0.03, s1 - 0.03): M.add(rbox(0.06, h, 0.05, 0.004, 1), '#e8e8e6', at(s, h0, 0.1))
        for y in (h0, h1 - 0.06): M.add(rbox(w, 0.06, 0.05, 0.004, 1), '#e8e8e6', at(sm, y, 0.1))
        M.add(rbox(0.05, h, 0.045, 0.004, 1), '#e8e8e6', at(sm, h0, 0.105)); (L if light else G).add(rbox(w - 0.08, h - 0.08, 0.012, 0, 1), '#ffd9a0' if light else '#31424c', at(sm, h0 + 0.04, 0.12), vary=0.02)
        if kind == 'win': W.add(rbox(w + 0.16, 0.06, 0.2, 0.012, 1), TR, at(sm, h0 - 0.06, -0.02))
        if shut > 0:   # a roller shutter part of the way down
            n = max(2, int(h * shut / 0.055)); W.add(sheet(lambda u, v: pt(s0 + w * u, h1 - h * shut * v, 0.06 + 0.008 * (1 if int(v * n * 2 + 0.5) % 2 else 0)), 1, n * 2), '#d8d2c2', keep=True, flat=True, fn=lambda p, n_: 1)
    stone = {}
    def ashlar(p, n):
        s = p[0] if abs(n[2]) > abs(n[0]) else p[2]; r = math.floor(p[1] / 0.26); q = math.floor((s + (r % 2) * 0.27) / 0.55); random.seed(int(r * 31 + q * 17)); return 0.86 + random.random() * 0.22 - 0.12 * max(0, 0.5 - p[1])
    # the ground floor: stone-faced to the front, plaster round the back; main block x -5.5..4, z -4.5..3.5; the entrance wing x 4..7.2, z -3..2
    pt, ry = wall(-5.5, 3.5, 4.0, 3.5, -1.6, 3.05, [(0.9, 3.5, F0 + 0.0, F0 + 2.25), (5.4, 7.2, F0 + 0.9, F0 + 2.2)], ST, ashlar); window(pt, ry, 0.9, 3.5, F0, F0 + 2.25, 0, True, 'door'); window(pt, ry, 5.4, 7.2, F0 + 0.9, F0 + 2.2, 0.35, True)
    pt, ry = wall(4.0, 3.5, 4.0, 2.0, -1.6, 3.05, [], ST, ashlar)
    pt, ry = wall(4.0, 2.0, 7.2, 2.0, -1.6, 2.9, [(0.75, 1.85, F0, F0 + 2.15), (2.2, 2.75, F0 + 1.2, F0 + 2.1)], PL); window(pt, ry, 2.2, 2.75, F0 + 1.2, F0 + 2.1)
    # the door: oak planks, a steel handle, a small case on the right post
    W.add(rbox(1.06, 2.13, 0.06, 0.006, 1), '#6b4428', T(*pt(1.3, F0, 0.12), ry=ry), vary=0.1)
    for i in range(1, 6): W.add(rbox(0.012, 2.1, 0.012, 0, 1), '#3c2413', T(*pt(0.77 + i * 0.177, F0 + 0.01, 0.086), ry=ry))
    M.add(tube([pt(0.92, F0 + 0.92, 0.085), pt(0.92, F0 + 0.92, 0.03), pt(1.04, F0 + 0.92, 0.03)], 0.011, 6), '#c8ccd0'); W.add(rbox(0.022, 0.13, 0.018, 0.004, 1), '#c9b48a', T(*pt(1.9, F0 + 1.45, -0.01), ry=ry, rz=0.2))
    pt, ry = wall(7.2, 2.0, 7.2, -3.0, -1.6, 2.9, [(1.7, 2.9, F0 + 0.95, F0 + 2.05)]); window(pt, ry, 1.7, 2.9, F0 + 0.95, F0 + 2.05, 0.6)
    wall(7.2, -3.0, 4.0, -3.0, -1.6, 2.9); wall(4.0, -3.0, 4.0, -4.5, -1.6, 3.05); pt, ry = wall(4.0, -4.5, -5.5, -4.5, -1.6, 3.05, [(1.2, 2.6, F0 + 0.95, F0 + 2.1), (5.5, 7.3, F0 + 0.95, F0 + 2.1)]); window(pt, ry, 1.2, 2.6, F0 + 0.95, F0 + 2.1, 0.2); window(pt, ry, 5.5, 7.3, F0 + 0.95, F0 + 2.1, 0.8)
    pt, ry = wall(-5.5, -4.5, -5.5, 3.5, -1.6, 3.05, [(1.4, 2.6, F0 + 0.95, F0 + 2.1), (4.6, 6.4, F0 + 0.95, F0 + 2.1)]); window(pt, ry, 1.4, 2.6, F0 + 0.95, F0 + 2.1); window(pt, ry, 4.6, 6.4, F0 + 0.95, F0 + 2.1, 0.4)
    # slabs, the flat roofs and their rims
    W.add(rbox(9.7, 0.2, 8.2, 0.02, 1), TR, T(-0.75, 2.95, -0.5)); W.add(rbox(3.3, 0.16, 5.2, 0.02, 1), TR, T(5.65, 2.86, -0.5))
    for a in ((5.65, 3.0, 2.0, 3.3, 0.32, 0.16), (5.65, 3.0, -3.0, 3.3, 0.32, 0.16), (7.18, 3.0, -0.5, 0.16, 0.32, 5.1)): W.add(rbox(a[3], a[4], a[5], 0.01, 1), PL, T(a[0], a[1], a[2]))
    # the upper floor: x -5.5..2.4, z -4.5..1.7; the balcony in front of it
    y0, y1 = 3.12, 5.95; pt, ry = wall(-5.5, 1.7, 2.4, 1.7, y0, y1, [(1.0, 2.8, y0 + 0.05, y0 + 2.2), (4.7, 6.3, y0 + 0.9, y0 + 2.15)]); window(pt, ry, 1.0, 2.8, y0 + 0.05, y0 + 2.2, 0.25, False, 'door'); window(pt, ry, 4.7, 6.3, y0 + 0.9, y0 + 2.15, 0, True)
    pt, ry = wall(2.4, 1.7, 2.4, -4.5, y0, y1, [(1.4, 2.8, y0 + 0.9, y0 + 2.1), (4.2, 5.0, y0 + 1.2, y0 + 2.0)]); window(pt, ry, 1.4, 2.8, y0 + 0.9, y0 + 2.1, 0.5); window(pt, ry, 4.2, 5.0, y0 + 1.2, y0 + 2.0)
    pt, ry = wall(2.4, -4.5, -5.5, -4.5, y0, y1, [(1.6, 3.0, y0 + 0.9, y0 + 2.1), (4.9, 6.5, y0 + 0.9, y0 + 2.1)]); window(pt, ry, 1.6, 3.0, y0 + 0.9, y0 + 2.1); window(pt, ry, 4.9, 6.5, y0 + 0.9, y0 + 2.1, 0.7)
    pt, ry = wall(-5.5, -4.5, -5.5, 1.7, y0, y1, [(2.2, 3.8, y0 + 0.9, y0 + 2.1)]); window(pt, ry, 2.2, 3.8, y0 + 0.9, y0 + 2.1, 0.3)
    for x in [-5.45 + i * 0.47 for i in range(21)]: M.add(rbox(0.022, 0.92, 0.022, 0, 1), '#2b2d30', T(x, 3.15, 3.42))
    for z in (2.15, 2.6, 3.0): M.add(rbox(0.022, 0.92, 0.022, 0, 1), '#2b2d30', T(-5.45, 3.15, z)); M.add(rbox(0.022, 0.92, 0.022, 0, 1), '#2b2d30', T(3.93, 3.15, z))
    for y in (3.25, 4.05): M.add(rbox(9.42, 0.04, 0.04, 0.006, 1), '#2b2d30', T(-0.75, y, 3.42)); M.add(rbox(0.04, 0.04, 1.75, 0.006, 1), '#2b2d30', T(-5.45, y, 2.57)); M.add(rbox(0.04, 0.04, 1.75, 0.006, 1), '#2b2d30', T(3.93, y, 2.57))
    # the tiled roof: a hip over the upper floor, waves of tiles down the slope, courses across it
    ov = 0.55; X0, X1, Z0, Z1, YE = -5.5 - ov, 2.4 + ov, -4.5 - ov, 1.7 + ov, 5.92; hw = (Z1 - Z0) / 2; rise = hw * 0.52; zc = (Z0 + Z1) / 2
    def tile(p, n): r = math.floor(math.hypot(p[1] - YE, 0) / 0.175); s = math.floor((p[0] + p[2] * 0.7) / 0.24); random.seed(int(r * 57 + s * 13)); return 0.78 + random.random() * 0.34 + 0.05 * N((p[0], p[1], p[2]))
    def slope(a, b, c, d, nu, nv):   # a-b the eave, d-c the ridge
        def f(u, v):
            p = Vector(a).lerp(Vector(b), u).lerp(Vector(d).lerp(Vector(c), u), v); w = (Vector(b) - Vector(a)).length * (1 - v) + (Vector(c) - Vector(d)).length * v; s = (u - 0.5) * w / 0.24 * math.tau
            row = v * nv; k = row - math.floor(row + 1e-6); p.y += 0.035 * math.cos(s) + 0.028 * (1 - k) * (1 if row < nv else 0); return p
        W.add(sheet(f, nu, nv * 2), '#a8492e', keep=True, angle=50, fn=tile, vary=0.06)
    A, B_, C, D_ = (X0, YE, Z1), (X1, YE, Z1), (X1, YE, Z0), (X0, YE, Z0); R0, R1 = (X0 + hw, YE + rise, zc), (X1 - hw, YE + rise, zc)
    slope(A, B_, R1, R0, 140, 9); slope(C, D_, R0, R1, 140, 9); slope(B_, C, R1, R1, 110, 9); slope(D_, A, R0, R0, 110, 9)
    for p, q in ((A, R0), (D_, R0), (B_, R1), (C, R1), (R0, R1)): W.add(tube([Vector(p) + Vector((0, 0.05, 0)), Vector(p).lerp(Vector(q), 0.5) + Vector((0, 0.06, 0)), Vector(q) + Vector((0, 0.05, 0))], 0.085, 7), '#9a4129', fn=tile)
    W.add(rbox(X1 - X0 - 0.06, 0.1, Z1 - Z0 - 0.06, 0.01, 1), TR, T((X0 + X1) / 2, YE - 0.13, zc))
    M.add(tube([(X0, YE - 0.02, Z1 + 0.05), (X1, YE - 0.04, Z1 + 0.05)], 0.06, 7), '#d8d4c8'); M.add(tube([(X1 - 0.1, YE - 0.05, Z1 + 0.05), (2.52, 5.5, 1.83), (2.52, 3.2, 1.83)], 0.04, 6), '#d8d4c8')
    # on the wing's roof: the sun boiler (white tank, two dark collectors facing south), the dish; an air conditioner on the side wall
    M.add(tube([(4.75, 3.95, -1.6), (6.05, 3.95, -1.6)], 0.27, 16), '#f0f0ec')
    for x in (4.95, 5.85):
        W.add(rbox(0.82, 0.07, 1.75, 0.01, 1), '#c4c7c9', T(x, 3.36, -0.55, rx=0.62)); G.add(rbox(0.75, 0.012, 1.66, 0, 1), '#10151c', T(x, 3.43, -0.53, rx=0.62), vary=0)
    for x in (4.8, 6.0): M.add(tube([(x, 3.02, -1.85), (x, 3.72, -1.6), (x, 3.02, 0.1)], 0.02, 5), '#a8abad')
    M.add(lathe([(0, 0), (0.18, 0.02), (0.36, 0.1), (0.36, 0.106), (0.18, 0.028), (0, 0.008)], 18), '#d8d8d4', T(6.6, 3.75, -2.4, rx=1.0)); M.add(tube([(6.6, 3.0, -2.6), (6.6, 3.7, -2.45)], 0.025, 6), '#8a8d90')
    M.add(rbox(0.32, 0.6, 0.85, 0.02, 1), '#e6e6e2', T(7.42, 1.5, -1.9)); M.add(lathe([(0, 0), (0.22, 0), (0.22, 0.01), (0, 0.012)], 18), '#2a2c2e', T(7.585, 1.8, -1.9, rz=-math.pi / 2))
    # porch: three steps, a lamp over the door, pots
    for i in range(3): h = 0.16 if i < 2 else 0.9; W.add(rbox(2.3 + i * 0.5, h, 0.85 + i * 0.34, 0.012, 1), '#c4b496', T(5.3, F0 - i * 0.14 - h, 2.42 + i * 0.17), vary=0.06)
    W.add(rbox(1.9, 0.1, 0.95, 0.02, 1), TR, T(5.3, 2.72, 2.5)); L.add(rbox(0.16, 0.2, 0.12, 0.03, 2), '#ffdc9a', T(6.3, 2.05, 2.1), vary=0)
    rr = random.Random(9)
    def leaves(cx, cy, cz, rx, ry_, rz, n, cols, s=0.13):
        bm = bmesh.new(); cl = {}
        for i in range(n):
            u, v = rr.random() * math.tau, math.acos(2 * rr.random() - 1); k = 0.62 + 0.38 * rr.random(); c = Vector((cx + rx * k * math.sin(v) * math.cos(u), cy + ry_ * k * math.cos(v), cz + rz * k * math.sin(v) * math.sin(u))); a = Vector((rr.random() - 0.5, rr.random() * 0.8 + 0.1, rr.random() - 0.5)).normalized(); t = a.orthogonal().normalized(); b = a.cross(t); q = s * (0.7 + 0.6 * rr.random()); f = bm.faces.new([bm.verts.new(c + t * q), bm.verts.new(c + b * q * 0.55), bm.verts.new(c - t * q), bm.verts.new(c - b * q * 0.55)]); col = lin(cols[int(rr.random() * len(cols)) % len(cols)]); sh = 0.55 + 0.6 * k
            for w in f.verts: cl[(round(w.co.x, 4), round(w.co.y, 4), round(w.co.z, 4))] = [q_ * sh for q_ in col]
        V.add(bm, '#ffffff', keep=True, flat=True, vary=0, fn=lambda p, n_: cl.get((round(float(p[0]), 4), round(float(p[1]), 4), round(float(p[2]), 4)), [0.1, 0.2, 0.05]))
    GR = ['#3f6b2c', '#4f7d33', '#34592a', '#5d8a3e']; BO = ['#b3287a', '#c93a8c', '#a01f68', '#4f7d33', '#d655a0']
    for x, z, h, y in ((3.95, 2.95, 0.42, 0.02), (6.65, 2.95, 0.5, 0.02), (-5.0, 4.2, 0.46, 0.3)):
        W.add(lathe([(0, 0), (0.17, 0), (0.24, h), (0.21, h), (0.2, h - 0.05), (0, h - 0.05)], 16), '#a85a38', T(x, y, z)); leaves(x, y + h + 0.22, z, 0.3, 0.32, 0.3, 90, GR)
    # the terrace and the pergola with a bougainvillea
    W.add(rbox(6.4, 1.3, 4.1, 0.02, 1), '#c9bda2', T(-2.6, -1.0, 5.5), vary=0.05)
    for i in range(7): W.add(rbox(0.014, 0.004, 4.0, 0, 1), '#a89c80', T(-5.6 + i * 0.98, 0.3, 5.5), vary=0)
    for i in range(4): W.add(rbox(6.3, 0.004, 0.014, 0, 1), '#a89c80', T(-2.6, 0.3, 4.1 + i * 0.95), vary=0)
    WD = '#7a5434'
    for x in (-5.55, -2.6, 0.35): W.add(rbox(0.14, 2.45, 0.14, 0.012, 1), WD, T(x, 0.3, 7.3), vary=0.14)
    W.add(rbox(6.4, 0.18, 0.1, 0.01, 1), WD, T(-2.6, 2.72, 7.3), vary=0.14); W.add(rbox(6.4, 0.18, 0.08, 0.01, 1), WD, T(-2.6, 2.72, 3.68), vary=0.14)
    for i in range(11): W.add(rbox(0.06, 0.13, 4.2, 0.008, 1), WD, T(-5.6 + i * 0.6, 2.88, 5.45), vary=0.14)
    W.add(tube(arc([(0.4, 0.1, 7.1), (0.28, 1.1, 7.2), (0.42, 2.0, 7.15), (0.1, 2.9, 6.9), (-0.9, 3.05, 6.4)], 5), 0.035, 6), '#6a5640', vary=0.2); leaves(-0.2, 3.02, 6.4, 1.5, 0.32, 1.15, 520, BO, 0.12); leaves(0.4, 2.2, 7.2, 0.42, 0.75, 0.36, 170, BO, 0.12); leaves(-2.3, 3.04, 6.0, 1.3, 0.2, 1.1, 260, BO, 0.12)
    group(W, M, G, L, V, dist=1.6, rays=36)
    # pieces of the garden wall, set one by one on the plot: a run of 2.4 m, a pillar, one wing of the gate
    S, P, Q = Node('gwall', rough=0.96), Node('gpillar', rough=0.96), Node('ggate', 'metal', 0.5); r2 = random.Random(4)
    for row in range(5):
        x = -1.2 - (row % 2) * 0.17
        while x < 1.2:
            w = 0.3 + r2.random() * 0.26; a, b = max(-1.2, x), min(1.2, x + w)
            if b - a > 0.05: k = 0.82 + r2.random() * 0.34; S.add(rbox(b - a - 0.018, 0.2, 0.3 + r2.random() * 0.035, 0.022, 1), '#c8b48e', T((a + b) / 2, -0.35 + row * 0.215, 0), vary=0.1, fn=lambda p, n, k=k: k)
            x += w
    S.add(rbox(2.38, 0.98, 0.2, 0, 1), '#8a7a5e', T(0, -0.4, 0)); S.add(rbox(2.4, 0.07, 0.42, 0.015, 1), '#ddd0b2', T(0, 0.72, 0), vary=0.05)
    for row in range(7):
        k = 0.84 + r2.random() * 0.28; P.add(rbox(0.46, 0.235, 0.46, 0.022, 1), '#c8b48e', T(0, -0.35 + row * 0.24, 0, ry=(r2.random() - 0.5) * 0.02), vary=0.1, fn=lambda p, n, k=k: k)
    P.add(rbox(0.56, 0.08, 0.56, 0.02, 1), '#ddd0b2', T(0, 1.33, 0))
    for x in (0.03, 1.57): Q.add(rbox(0.05, 1.3, 0.05, 0.004, 1), '#2a3a34', T(x, 0.05, 0))
    for y in (0.12, 0.7, 1.3): Q.add(rbox(1.56, 0.045, 0.035, 0.004, 1), '#2a3a34', T(0.8, y, 0))
    for i in range(1, 12): Q.add(rbox(0.02, 1.2, 0.02, 0, 1), '#2a3a34', T(0.03 + i * 0.128, 0.12, 0))
    group(S, dist=0.3); group(P, dist=0.3); group(Q, dist=0.1, dark=0.3)
