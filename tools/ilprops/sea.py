"""Boats, a container ship and a quay crane for chapter 9, modelled here and packed for the game (assets/il/il_sea.ilp). Own work: no outside model, no
real boat, ship or crane was copied. run: <python with bpy> tools/ilprops/sea.py <out.ilp> [preview dir]
Every piece stands with the waterline (boats, ship, buoy) or the ground (crane) at y = 0, its bow / its water side towards +z (crane: towards -x)."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ilmap'))
from kit import *
import pack
from mathutils import Vector, noise
ALL = []
def group(*nodes, **bk): ALL.append((nodes, bk))
def ss(a, b, x): t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def up(x, a, p): return max(0.0, (x - a) / (1 - a)) ** p

def loft(rings):
    """closed rings of the same number of points -> a closed shell"""
    bm = bmesh.new(); R = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rings[0])
    for A, B in zip(R, R[1:]):
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    bm.faces.new(R[0][::-1]); bm.faces.new(R[-1]); return bm

def outboard(S, M, x, z, k=1.0, col='#15171b'):
    S.add(cushion(0.46 * k, 0.66 * k, 0.74 * k, 0.03, 0, 5, 0.05), col, T(x, 0.62, z - 0.16 * k), angle=50, vary=0.02); S.add(rbox(0.475 * k, 0.05, 0.6 * k, 0.012, 1), '#b9bdc4', T(x, 0.86, z - 0.16 * k), vary=0)
    M.add(rbox(0.17 * k, 1.25, 0.3 * k, 0.05, 2), '#24262a', T(x, -0.6, z - 0.1 * k)); M.add(rbox(0.3 * k, 0.24, 0.42 * k, 0.03, 1), '#24262a', T(x, 0.42, z - 0.02)); M.add(rbox(0.26 * k, 0.4, 0.16, 0.02, 1), '#3a3d42', T(x, 0.24, z + 0.24 * k))

def wheel(M, x, y, z, r=0.19, rx=-0.9):
    M.add(tube([(math.sin(a) * r, math.cos(a) * r, 0) for a in [i / 14 * math.tau for i in range(14)]], 0.015, 6, closed=True), '#121316', T(x, y, z, rx=rx)); M.add(rbox(r * 1.9, 0.02, 0.012, 0, 1), '#8f949a', T(x, y, z, rx=rx)); M.add(tube([(0, 0, 0), (0, 0, 0.2)], 0.02, 6), '#2a2c30', T(x, y, z, rx=rx))

def speedboat():
    S, M, G, L = Node('sbH', rough=0.34), Node('sbM', 'metal', 0.38), Node('sbG', 'glass', 0.08), Node('sbL', 'light', 0.6); Z0, Z1 = -4.35, 4.85
    zu = lambda z: (z - Z0) / (Z1 - Z0); bg = lambda u: max(0.04, 1.34 * (1 - up(u, 0.42, 2.3)) - 0.06 * ss(0.2, 0, u)); bc = lambda u: max(0.03, 1.12 * (1 - up(u, 0.36, 1.75))); yg = lambda u: 0.80 + 0.36 * u ** 1.7
    yc = lambda u: -0.02 + 0.92 * up(u, 0.42, 2.1); yk = lambda u: -0.52 + 1.5 * up(u, 0.60, 2.3)
    def ring(u):
        z = Z0 + (Z1 - Z0) * u + 0.32 * up(u, 0.8, 2) * 0; g, c, h, q, k = bg(u), bc(u), yg(u), min(yc(u), yg(u) - 0.12), min(yk(u), yc(u) - 0.03, yg(u) - 0.16); f = 0.18 if u < 0.527 else h + 0.055; bi = max(0.015, g - (0.17 if u < 0.527 else 0.05)); rk = 0.55 * up(u, 0.62, 1.6)   # the raked stem: the lower the point, the further aft
        P = [(-g, h), (-g * 0.99, h + (q - h) * 0.33), (-(g * 0.45 + c * 0.55), h + (q - h) * 0.72), (-(c + 0.075 * (1 - u)), q + 0.05), (-(c + 0.075 * (1 - u)), q), (-c, q - 0.012), (-c * 0.52, q + (k - q) * 0.52), (0, k)]
        P += [(-x, y) for x, y in P[-2::-1]] + [(bi, h + 0.035), (max(0.01, bi - 0.03), f), (0, f + (0.0 if u < 0.527 else 0.05 * (1 - u) * 2)), (-max(0.01, bi - 0.03), f), (-bi, h + 0.035)]
        return [(x, y, z - rk * max(0.0, (h - y))) for x, y in P]
    def paint(p, n):
        u = max(0.0, min(1.0, zu(p[2]))); h = yg(u)
        if p[1] < 0.02 and n[1] < 0.3: return lin('#5b1519')
        if abs(p[0]) > bg(u) * 0.55 and h - 0.33 < p[1] < h - 0.12 and abs(n[1]) < 0.75: return lin('#b01c26')
        if n[1] > 0.8 and p[1] < 0.3: return lin('#8d7452') if int(math.floor(p[0] / 0.09)) % 2 else lin('#7f6748')
        return 1.0
    us = [i / 46 for i in range(47)] + [0.5268, 0.5272]; S.add(loft([ring(u) for u in sorted(us)]), '#e9e9e6', angle=28, vary=0.015, fn=paint)
    # the cockpit: dashboard, two seats, a bench, a sun pad over the engines
    S.add(rbox(2.02, 0.5, 0.42, 0.06, 2), '#2a2d33', T(0, 0.5, 0.34)); S.add(rbox(0.72, 0.16, 0.3, 0.04, 2), '#17191d', T(-0.48, 0.98, 0.26, rx=0.5)); wheel(M, -0.48, 0.96, 0.02)
    M.add(rbox(0.06, 0.2, 0.05, 0.01, 1), '#c8ccd2', T(-1.0, 0.86, -0.1, rx=0.3))
    for x in (-0.48, 0.5): S.add(cushion(0.58, 0.2, 0.55, 0.02, 0.02, 5), '#efe9dc', T(x, 0.44, -0.62)); S.add(cushion(0.58, 0.62, 0.17, 0.02, 0, 5), '#efe9dc', T(x, 0.55, -0.92, rx=-0.16)); S.add(rbox(0.34, 0.28, 0.34, 0.03, 1), '#3a3d44', T(x, 0.17, -0.64)); S.add(rbox(0.6, 0.05, 0.02, 0.005, 1), '#b01c26', T(x, 0.98, -0.93, rx=-0.16))
    S.add(cushion(1.9, 0.26, 0.6, 0.02, 0.02, 6), '#efe9dc', T(0, 0.38, -2.35)); S.add(cushion(1.9, 0.5, 0.16, 0.02, 0, 6), '#efe9dc', T(0, 0.55, -2.66, rx=-0.12)); S.add(rbox(1.9, 0.22, 0.6, 0.02, 1), '#d8d8d4', T(0, 0.17, -2.35))
    S.add(rbox(2.0, 0.62, 1.1, 0.05, 2), '#dcdcd8', T(0, 0.18, -3.3)); S.add(cushion(1.8, 0.12, 0.98, 0.015, 0, 6), '#efe9dc', T(0, 0.79, -3.3)); S.add(rbox(2.1, 0.07, 0.62, 0.02, 1), '#8d7452', T(0, 0.17, -4.5))
    ws = lambda u, v: ((u * 2 - 1) * (1.12 - 0.12 * v), 0.98 + 0.5 * v, 0.95 - 0.62 * (u * 2 - 1) ** 2 - 0.34 * v); G.add(sheet(ws, 14, 2, 0.012), '#5a7480', vary=0); M.add(tube([ws(i / 14, 1) for i in range(15)], 0.018, 6), '#c8ccd2'); M.add(tube([ws(i / 14, 0) for i in range(15)], 0.022, 6), '#2a2d33')
    for sx in (-1, 1): M.add(tube(arc([(sx * bg(u) * 0.86, yg(u) + (0.04 if u in (0.56, 0.95) else 0.34), Z0 + (Z1 - Z0) * u) for u in (0.56, 0.6, 0.7, 0.8, 0.9, 0.95)], 4), 0.016, 6), '#d2d6da'); M.add(tube([(sx * bg(0.78) * 0.86, yg(0.78) + 0.34, Z0 + (Z1 - Z0) * 0.78), (sx * bg(0.78) * 0.86, yg(0.78), Z0 + (Z1 - Z0) * 0.78)], 0.012, 6), '#d2d6da'); outboard(S, M, sx * 0.4, -4.62)
    for sx in (-1, 1):
        for z in (-3.9, 1.6): M.add(rbox(0.05, 0.05, 0.26, 0.015, 1), '#c8ccd2', T(sx * (bg(zu(z)) - 0.08), yg(zu(z)) + 0.035, z))
    L.add(rbox(0.06, 0.05, 0.14, 0, 1), '#ff2a20', T(0.5, 1.13, 3.0), vary=0); L.add(rbox(0.06, 0.05, 0.14, 0, 1), '#20ff60', T(-0.5, 1.13, 3.0), vary=0); M.add(tube([(0.86, 0.85, -3.95), (0.86, 1.75, -3.95)], 0.012, 6), '#c8ccd2'); L.add(rbox(0.07, 0.08, 0.07, 0, 1), '#fff4dc', T(0.86, 1.75, -3.95), vary=0)
    group(S, M, dist=0.7, ground=False, rays=30); group(G, L, dist=0.01, ground=False, rays=2)

def rib():
    S, M, G, L = Node('rbH', rough=0.62), Node('rbM', 'metal', 0.45), Node('rbG', 'glass', 0.08), Node('rbL', 'light', 0.6)
    P = arc([(-1.02, 0.42, -3.55), (-1.04, 0.42, -2.0), (-1.04, 0.44, 0.0), (-1.0, 0.5, 1.5), (-0.78, 0.62, 2.7), (-0.36, 0.76, 3.45), (0, 0.8, 3.62), (0.36, 0.76, 3.45), (0.78, 0.62, 2.7), (1.0, 0.5, 1.5), (1.04, 0.44, 0.0), (1.04, 0.42, -2.0), (1.02, 0.42, -3.55)], 6)
    band = lambda p, n: lin('#8f9399') if abs((p[2] % 1.15) - 0.1) < 0.09 else (lin('#a01a22') if n[0] * (1 if p[0] > 0 else -1) > 0.86 else 1.0)
    S.add(tube(P, 0.27, 14), '#2a2d32', angle=60, fn=band, vary=0.02)
    for sx in (-1, 1): S.add(tube([(sx * 1.02, 0.42, -3.5), (sx * 1.02, 0.42, -3.75), (sx * 1.02, 0.42, -3.98)], [0.27, 0.2, 0.06], 14), '#2a2d32', angle=60)
    def ring(u):
        z = -3.4 + 6.7 * u; b = max(0.03, 0.98 * (1 - up(u, 0.45, 2.0))); k = -0.42 + 1.05 * up(u, 0.55, 2.0); c = min(0.02 + 0.55 * up(u, 0.5, 2.0), 0.5); return [(-b, 0.3 + 0.3 * u * u, z), (-b * 0.96, c, z), (-b * 0.5, (c + k) / 2, z), (0, k, z), (b * 0.5, (c + k) / 2, z), (b * 0.96, c, z), (b, 0.3 + 0.3 * u * u, z), (0, 0.31 + 0.3 * u * u, z)]
    S.add(loft([ring(i / 24) for i in range(25)]), '#c9ccd0', angle=30, vary=0.02, fn=lambda p, n: lin('#54585e') if n[1] > 0.8 else 1.0)
    S.add(rbox(0.8, 0.86, 0.62, 0.05, 2), '#e4e6e8', T(0, 0.33, 0.1)); S.add(rbox(0.7, 0.1, 0.34, 0.03, 1), '#17191d', T(0, 1.12, 0.0, rx=0.5)); wheel(M, 0, 1.1, -0.3); ws = lambda u, v: ((u * 2 - 1) * (0.42 - 0.05 * v), 1.18 + 0.42 * v, 0.42 - 0.2 * (u * 2 - 1) ** 2 - 0.16 * v); G.add(sheet(ws, 8, 2, 0.01), '#5a7480', vary=0); M.add(tube([ws(i / 8, 1) for i in range(9)], 0.014, 6), '#24262a')
    for z in (-0.85, -1.75): S.add(rbox(0.36, 0.46, 0.66, 0.04, 1), '#e4e6e8', T(0, 0.33, z)); S.add(cushion(0.42, 0.16, 0.74, 0.02, 0.01, 5), '#17191d', T(0, 0.78, z)); S.add(cushion(0.4, 0.34, 0.1, 0.02, 0, 4), '#17191d', T(0, 0.9, z - 0.38, rx=-0.1))
    A = arc([(-0.92, 0.6, -2.9), (-0.86, 1.6, -3.0), (-0.6, 1.95, -3.05), (0.6, 1.95, -3.05), (0.86, 1.6, -3.0), (0.92, 0.6, -2.9)], 5); M.add(tube(A, 0.035, 8), '#b6babf'); M.add(tube([(p[0], p[1], p[2] + 0.35) for p in A], 0.03, 8), '#b6babf')
    L.add(rbox(0.8, 0.07, 0.1, 0, 1), '#fff2d2', T(0, 1.98, -2.85), vary=0); L.add(rbox(0.06, 0.05, 0.1, 0, 1), '#ff2a20', T(0.3, 1.02, 3.3), vary=0); L.add(rbox(0.06, 0.05, 0.1, 0, 1), '#20ff60', T(-0.3, 1.02, 3.3), vary=0)
    outboard(S, M, 0.33, -3.62, 0.92); outboard(S, M, -0.33, -3.62, 0.92); group(S, M, dist=0.6, ground=False, rays=30); group(G, L, dist=0.01, ground=False, rays=2)

def ship():
    """a container ship of an invented make, 142 m: x = beam, the bow at +z. The main deck is flat at y = 6.4 between z = -42 and z = 53"""
    H, W, M, G, L = Node('shH', rough=0.72), Node('shW', rough=0.6), Node('shM', 'metal', 0.6), Node('shG', 'glass2', 0.12), Node('shL', 'light', 0.6); Z0, Z1, DK = -71.0, 71.0, 6.4
    bd = lambda u: max(0.25, 11.2 * (1 - up(u, 0.80, 2.4)) * (1 - 0.10 * ss(0.05, 0, u))); bw = lambda u: max(0.1, 11.2 * (1 - up(u, 0.70, 1.8)) * (1 - 0.45 * ss(0.12, 0, u) ** 1.5)); fc = lambda u: 1 if u > 0.874 else 0
    def ring(u):
        z = Z0 + (Z1 - Z0) * u; d, w, y = bd(u), min(bw(u), bd(u)), DK + 2.7 * fc(u); rk = 9.0 * up(u, 0.86, 1.5); dz = lambda q: z - rk * (1 - max(0.0, q) / 9.1) * (1 if u > 0.86 else 0)
        P = [(-d, y), (-(d * 0.72 + w * 0.28), y * 0.66), (-(d * 0.25 + w * 0.75), y * 0.33), (-w, 1.0), (-w, 0.0), (-w * 0.96, -2.4)]; P = P + [(-x, q) for x, q in P[::-1]]; return [(x, q, dz(q)) for x, q in P]
    us = sorted(set([i / 60 for i in range(61)] + [0.8735, 0.8745]))
    def paint(p, n):
        if n[1] > 0.7: return lin('#5d3a30') if p[1] < 8 else lin('#54342b')
        if p[1] < 1.05: return lin('#7a2a22')
        r = 1 - 0.35 * max(0.0, noise.noise(Vector((p[0] * 0.2, p[1] * 0.08, p[2] * 0.9)))) - 0.3 * max(0.0, noise.noise(Vector((3.0, p[1] * 0.3, p[2] * 0.35)))); return r
    H.add(loft([ring(u) for u in us]), '#22304a', angle=30, fn=paint, vary=0.03)
    # a white line along the hull, the deck's flush covers, the bulwark of the forecastle
    for k in range(7): H.add(rbox(17.6, 0.08, 12.6, 0.02, 1), '#6a463a', T(0, DK, -35.4 + k * 13.6), vary=0.05); H.add(rbox(17.9, 0.05, 0.3, 0, 1), '#3b2a26', T(0, DK, -28.6 + k * 13.6), vary=0)
    fcu = [0.876 + (0.999 - 0.876) * i / 16 for i in range(17)]; edge = lambda u, h: Vector((bd(u), DK + 2.7 + h, Z0 + (Z1 - Z0) * u - 9.0 * up(u, 0.86, 1.5) * (1 - (DK + 2.7) / 9.1) * 1.0))
    for sx in (-1, 1): H.add(sheet(lambda a, v: (sx * edge(fcu[0] + (fcu[-1] - fcu[0]) * a, 0)[0], DK + 2.6 + 1.15 * v, edge(fcu[0] + (fcu[-1] - fcu[0]) * a, 0)[2]), 16, 1, 0.12), '#22304a', vary=0.02)
    # rails along both sides of the main deck and across the forecastle's step, with stairs up to it
    for sx in (-1, 1):
        n = 40; zz = [-42 + i * (94.0 / n) for i in range(n + 1)]
        for z in zz: M.add(rbox(0.05, 1.05, 0.05, 0, 1), '#d8dade', T(sx * 10.95, DK, z), vary=0)
        for h in (0.4, 0.72, 1.05): M.add(rbox(0.035, 0.035, 94.0, 0, 1), '#d8dade', T(sx * 10.95, DK + h - 0.02, 5.0), vary=0)
        for i in range(9): M.add(rbox(1.1, 0.05, 0.3, 0, 1), '#8f949a', T(sx * 8.4, DK + 0.3 * (i + 1) - 0.05, 50.6 + i * 0.29), vary=0)
    M.add(rbox(15.0, 0.035, 0.035, 0, 1), '#d8dade', T(0, DK + 3.72, 53.3), vary=0)
    for i in range(-5, 6): M.add(rbox(0.05, 1.05, 0.05, 0, 1), '#d8dade', T(i * 1.5, DK + 2.7, 53.3), vary=0)
    for sx in (-1, 1): M.add(lathe([(0.55, 0), (0.55, 0.12), (0.32, 0.2), (0.32, 0.7), (0.5, 0.78), (0.5, 0.95), (0, 0.95)], 12), '#30343a', T(sx * 3.2, DK + 2.7, 58)); M.add(rbox(1.6, 1.2, 1.4, 0.1, 1), '#3a3f46', T(sx * 3.2, DK + 2.7, 61.5))
    M.add(tube([(0, DK + 2.7, 64), (0, DK + 9.5, 64)], [0.18, 0.08], 8), '#e4e6e8'); L.add(rbox(0.22, 0.22, 0.22, 0, 1), '#fff4dc', T(0, DK + 9.5, 64), vary=0)
    # the house aft: five decks, the bridge with its wings, the funnel, the boats
    for k, (w, d, z) in enumerate(((20.4, 15.0, -52.6), (18.6, 13.6, -52.4), (17.6, 12.6, -52.2), (16.6, 11.6, -52.0), (15.6, 10.4, -51.8))):
        y = DK + k * 2.75; W.add(rbox(w, 2.6, d, 0.06, 1), '#ece9e0', T(0, y, z), vary=0.03, fn=lambda p, n: 0.93 + 0.07 * noise.noise(Vector((p[0] * 0.6, p[1] * 0.25, p[2] * 0.6)))); W.add(rbox(w + 1.6, 0.14, d + 1.5, 0.02, 1), '#c9c6bc', T(0, y + 2.6, z), vary=0.02)
        for i in range(int(w / 2.3)): G.add(rbox(0.72, 0.8, 0.05, 0, 1), '#26343e', T(-w / 2 + 1.5 + i * 2.3, y + 1.15, z + d / 2 + 0.02), vary=0); (L if (i * 7 + k * 3) % 5 == 0 else G).add(rbox(0.72, 0.8, 0.05, 0, 1), '#ffd796' if (i * 7 + k * 3) % 5 == 0 else '#26343e', T(-w / 2 + 1.5 + i * 2.3, y + 1.15, z - d / 2 - 0.02), vary=0)
        for sx in (-1, 1):
            M.add(rbox(0.04, 0.04, d + 1.4, 0, 1), '#d8dade', T(sx * (w / 2 + 0.76), y + 3.74, z), vary=0)
            for i in range(4): G.add(rbox(0.05, 0.8, 0.72, 0, 1), '#26343e', T(sx * (w / 2 + 0.02), y + 1.15, z - d / 2 + 1.8 + i * 3.0), vary=0)
        M.add(rbox(w + 1.5, 0.04, 0.04, 0, 1), '#d8dade', T(0, y + 3.74, z + d / 2 + 0.72), vary=0)
    y = DK + 5 * 2.75; W.add(rbox(22.6, 2.7, 7.0, 0.08, 1), '#ece9e0', T(0, y, -49.6), vary=0.02); W.add(rbox(23.2, 0.2, 7.8, 0.03, 1), '#c9c6bc', T(0, y + 2.7, -49.6)); G.add(rbox(22.0, 1.05, 0.08, 0, 1), '#26343e', T(0, y + 1.2, -46.08), vary=0); G.add(rbox(0.08, 1.05, 5.6, 0, 1), '#26343e', T(11.32, y + 1.2, -49.4), vary=0); G.add(rbox(0.08, 1.05, 5.6, 0, 1), '#26343e', T(-11.32, y + 1.2, -49.4), vary=0)
    for i in range(-6, 7): W.add(rbox(0.12, 1.1, 0.12, 0, 1), '#ece9e0', T(i * 1.8, y + 1.18, -46.05), vary=0)
    H.add(rbox(4.4, 6.6, 5.0, 0.4, 2), '#22304a', T(0, y - 0.3, -57.6)); H.add(rbox(4.5, 1.5, 5.1, 0.4, 2), '#b3202a', T(0, y + 3.2, -57.6)); H.add(lathe([(0.42, 0), (0.42, 1.2), (0, 1.2)], 10), '#17181b', T(-0.8, y + 6.3, -57.6)); H.add(lathe([(0.42, 0), (0.42, 1.2), (0, 1.2)], 10), '#17181b', T(0.8, y + 6.3, -57.6))
    M.add(tube([(0, y + 2.9, -49.2), (0, y + 9.6, -49.2)], [0.22, 0.1], 8), '#e4e6e8'); M.add(rbox(3.6, 0.22, 0.3, 0.02, 1), '#e4e6e8', T(0, y + 6.6, -49.0)); M.add(rbox(5.0, 0.1, 0.1, 0, 1), '#e4e6e8', T(0, y + 8.2, -49.2)); L.add(rbox(0.24, 0.24, 0.24, 0, 1), '#fff4dc', T(0, y + 9.6, -49.2), vary=0)
    L.add(rbox(0.3, 0.3, 0.4, 0, 1), '#ff2a20', T(11.5, y + 1.4, -47.6), vary=0); L.add(rbox(0.3, 0.3, 0.4, 0, 1), '#20ff60', T(-11.5, y + 1.4, -47.6), vary=0)
    for sx in (-1, 1): W.add(cushion(2.5, 2.2, 7.4, 0.25, 0, 6), '#e06a1c', T(sx * 10.4, DK + 5.9, -56.2), angle=60, vary=0.02); M.add(rbox(0.25, 3.0, 0.25, 0, 1), '#e4e6e8', T(sx * 9.6, DK + 5.4, -53.4)); M.add(rbox(0.25, 3.0, 0.25, 0, 1), '#e4e6e8', T(sx * 9.6, DK + 5.4, -59.0))
    for sx in (-1, 1):
        for z in (-40, -6, 28): M.add(tube([(sx * 9.9, DK, z), (sx * 9.9, DK + 6.2, z)], 0.09, 8), '#d8dade'); L.add(rbox(0.5, 0.16, 0.3, 0, 1), '#ffe3b0', T(sx * 9.6, DK + 6.1, z), vary=0)
    group(H, W, M, dist=3.2, ground=False, rays=18, dark=0.6); group(G, L, dist=0.01, ground=False, rays=2)

def crane():
    """a quay crane: the rails 15 m apart (x = -7.5 the water side, +7.5 the yard side), the beam 24 m up, reaching from x = -34 to x = +34"""
    F, D, G, L = Node('crF', rough=0.58), Node('crD', 'metal', 0.6), Node('crG', 'glass2', 0.12), Node('crL', 'light', 0.6); C1, C2 = '#2660a0', '#e8e6de'; HB = 24.0
    worn = lambda p, n: 1 - 0.28 * max(0.0, noise.noise(Vector((p[0] * 0.5, p[1] * 0.2, p[2] * 0.5)))) - (0.25 if p[1] < 1.0 else 0)
    for x in (-7.5, 7.5):
        for z in (-8.0, 8.0):
            F.add(rbox(1.0, HB - 1.6, 1.1, 0.06, 1, 0), C1, T(x, 1.4, z), fn=worn); F.add(rbox(1.5, 0.9, 5.2, 0.08, 1), '#d8a018', T(x, 0.62, z), fn=worn)
            for k in range(-2, 3): D.add(lathe([(0, 0), (0.33, 0), (0.33, 0.3), (0, 0.3)], 14), '#22252a', T(x - 0.15, 0.33, z + k * 0.95, rz=-math.pi / 2))
        F.add(rbox(0.9, 1.3, 17.0, 0.05, 1), C1, T(x, 9.4, 0), fn=worn); F.add(rbox(1.0, 1.5, 17.2, 0.05, 1), C1, T(x, HB - 1.6, 0), fn=worn)
        for s in (-1, 1): D.add(tube([(x, 10.6, s * 7.4), (x, HB - 1.7, s * 0.6)], 0.22, 8), C1)
    for z in (-8.0, 8.0): F.add(rbox(15.0, 1.2, 0.8, 0.05, 1), C1, T(0, 15.4, z), fn=worn); D.add(tube([(-7.2, 2.6, z), (6.9, 15.4, z)], 0.24, 8), C1)
    # two girders with the trolley's rails, the walkway, the tie rods and the mast
    for z in (-2.6, 2.6): F.add(rbox(68.0, 1.9, 0.7, 0.05, 1), C2, T(0, HB, z), fn=worn, vary=0.03); D.add(rbox(68.0, 0.14, 0.12, 0, 1), '#4a4e55', T(0, HB + 1.9, z)); D.add(rbox(68.0, 0.04, 0.04, 0, 1), '#d8dade', T(0, HB + 2.95, z + (0.9 if z > 0 else -0.9)), vary=0)
    for x in [-33.5 + i * 6.7 for i in range(11)]: F.add(rbox(0.5, 0.7, 5.6, 0.03, 1), C2, T(x, HB + 0.1, 0), fn=worn)
    for x in [-34 + i * 2.72 for i in range(26)]:
        for z in (-3.5, 3.5): D.add(rbox(0.04, 1.05, 0.04, 0, 1), '#d8dade', T(x, HB + 1.9, z), vary=0)
    for z in (-3.35, 3.35): F.add(rbox(68.0, 0.06, 0.7, 0, 1), '#8f949a', T(0, HB + 1.86, z), vary=0.03)
    for z in (-2.6, 2.6):
        D.add(tube([(-7.5, HB + 1.5, z), (-3.2, HB + 13.0, z * 0.35)], 0.3, 8), C1); D.add(tube([(7.5, HB + 1.5, z), (-3.2, HB + 13.0, z * 0.35)], 0.26, 8), C1)
        for x in (-32, -19, 24): D.add(tube([(-3.2, HB + 12.8, z * 0.35), (x, HB + 1.9, z)], 0.1, 6), '#c9ccd0')
    F.add(rbox(1.0, 0.9, 2.6, 0.05, 1), C1, T(-3.2, HB + 12.6, 0)); L.add(rbox(0.3, 0.35, 0.3, 0, 1), '#ff2a20', T(-3.2, HB + 13.5, 0), vary=0); L.add(rbox(0.3, 0.35, 0.3, 0, 1), '#ff2a20', T(-33.8, HB + 2.0, 0), vary=0)
    F.add(rbox(7.0, 3.4, 5.4, 0.08, 1), '#dcdad2', T(13.5, HB + 2.0, 0), fn=worn); F.add(rbox(7.4, 0.2, 5.8, 0.03, 1), '#b3202a', T(13.5, HB + 5.4, 0))
    # the ladder tower on one leg, the floodlights
    for i in range(9): F.add(rbox(1.5, 0.05, 2.2, 0, 1), '#8f949a', T(8.8, 2.6 + i * 2.6, 6.0 if i % 2 else 7.6), vary=0); D.add(tube([(9.4, 2.6 + i * 2.6 - 2.6, 5.4 if i % 2 else 8.2), (9.4, 2.6 + i * 2.6, 8.2 if i % 2 else 5.4)], 0.05, 6), '#c9ccd0')
    for x in (-24, -9.5, 9.5, 24):
        for z in (-3.1, 3.1): D.add(rbox(0.7, 0.4, 0.5, 0.03, 1), '#2a2d32', T(x, HB - 0.45, z)); L.add(rbox(0.6, 0.05, 0.4, 0, 1), '#fff0d0', T(x, HB - 0.5, z), vary=0)
    group(F, D, dist=2.4, rays=16, dark=0.55); group(G, L, dist=0.01, ground=False, rays=2)
    # the trolley with the driver's cab under it (its floor 2.9 m under the rails), and the frame that grips a container
    K, KM, KG, KL = Node('ctH', rough=0.55), Node('ctM', 'metal', 0.55), Node('ctG', 'glass', 0.08), Node('ctL', 'light', 0.6)
    K.add(rbox(4.4, 0.7, 5.9, 0.05, 1), '#d8a018', T(0, 0.0, 0)); K.add(rbox(2.0, 1.0, 2.6, 0.05, 1), '#3a3f46', T(0.6, 0.7, 0)); K.add(rbox(2.0, 0.12, 1.9, 0.02, 1), '#dcdad2', T(3.3, -3.0, -1.6)); K.add(rbox(2.1, 0.14, 2.0, 0.02, 1), '#dcdad2', T(3.3, -0.75, -1.6)); K.add(rbox(0.1, 2.2, 1.9, 0.02, 1), '#dcdad2', T(4.26, -2.95, -1.6)); K.add(rbox(0.7, 0.42, 0.6, 0.05, 1), '#22252a', T(3.6, -2.88, -1.6)); K.add(rbox(0.16, 0.7, 0.6, 0.05, 1), '#22252a', T(3.95, -2.6, -1.6))
    for a, b in ((2.32, -0.68), (2.32, -2.52), (4.26, -0.68), (4.26, -2.52)): KM.add(rbox(0.09, 2.3, 0.09, 0, 1), '#d8dade', T(a, -2.95, b), vary=0)
    KG.add(rbox(0.03, 2.1, 1.8, 0, 1), '#5a7480', T(2.32, -2.88, -1.6), vary=0); KG.add(rbox(1.9, 2.1, 0.03, 0, 1), '#5a7480', T(3.3, -2.88, -0.68), vary=0); KG.add(rbox(1.9, 2.1, 0.03, 0, 1), '#5a7480', T(3.3, -2.88, -2.52), vary=0)
    for a in (-1.7, 1.7):
        for b in (-2.7, 2.7): KM.add(lathe([(0, 0), (0.36, 0), (0.36, 0.3), (0, 0.3)], 14), '#22252a', T(a - 0.0, -0.05, b, rx=math.pi / 2))
    for s in (-1, 1): KL.add(rbox(0.5, 0.06, 0.5, 0, 1), '#fff0d0', T(-1.6, -0.08, s * 1.8), vary=0)
    group(K, KM, dist=1.0, ground=False, rays=20); group(KG, KL, dist=0.01, ground=False, rays=2)
    Q, QM = Node('spH', rough=0.55), Node('spM', 'metal', 0.55)   # the gripping frame: 6 m long along z, its lower side at y = 0
    for x in (-1.12, 1.12): Q.add(rbox(0.22, 0.3, 6.0, 0.03, 1), '#e0a818', T(x, 0.12, 0), fn=worn)
    for z in (-2.9, -1.0, 1.0, 2.9): Q.add(rbox(2.3, 0.26, 0.24, 0.03, 1), '#e0a818', T(0, 0.14, z), fn=worn)
    Q.add(rbox(1.5, 0.6, 1.5, 0.05, 1), '#3a3f46', T(0, 0.4, 0))
    for x in (-1.12, 1.12):
        for z in (-2.92, 2.92): QM.add(rbox(0.16, 0.16, 0.16, 0.02, 1), '#22252a', T(x, -0.03, z)); Q.add(rbox(0.05, 0.5, 0.3, 0, 1), '#b3202a', T(x * 1.09, -0.32, z * 0.99))
    for x in (-0.5, 0.5):
        for z in (-0.5, 0.5): QM.add(lathe([(0, 0), (0.16, 0), (0.16, 0.1), (0, 0.1)], 12), '#8f949a', T(x, 1.05, z, rx=math.pi / 2))
    group(Q, QM, dist=0.6, ground=False, rays=20)

def small():
    for nm, col, lc in (('buR', '#b3202a', '#ff2a20'), ('buG', '#1f7a3f', '#20ff60')):
        B, L = Node(nm, rough=0.6), Node(nm + 'L', 'light', 0.6); B.add(lathe([(0.3, -1.0), (1.05, -0.8), (1.1, 0.35), (0.9, 0.5), (0.4, 0.55), (0.34, 2.6), (0.2, 2.65), (0, 2.65)], 16), col, angle=40, vary=0.05)
        for a in range(4): B.add(tube([(math.cos(a * 1.571) * 0.82, 0.5, math.sin(a * 1.571) * 0.82), (math.cos(a * 1.571) * 0.3, 2.5, math.sin(a * 1.571) * 0.3)], 0.04, 6), col)
        L.add(lathe([(0, 0), (0.13, 0), (0.13, 0.26), (0, 0.3)], 10), lc, T(0, 2.66, 0), vary=0); group(B, dist=0.8, ground=False, rays=20); group(L, dist=0.01, ground=False, rays=2)
    B = Node('boll', 'metal', 0.6); B.add(lathe([(0.3, 0), (0.3, 0.06), (0.18, 0.1), (0.16, 0.38), (0.3, 0.46), (0.3, 0.56), (0.16, 0.62), (0, 0.62)], 14), '#23262b', angle=40); group(B, dist=0.4, rays=20)

if __name__ == '__main__':
    import time; t0 = time.time(); out = sys.argv[1]; prev = sys.argv[2] if len(sys.argv) > 2 else None
    for f in (speedboat, rib, ship, crane, small): f()
    meta = []; PO, NO, CO, IX = [], [], [], []; vo = io = 0
    for nodes, bk in ALL:
        bake(nodes, **bk)
        for nd in nodes:
            if not nd.parts: continue
            m, p, n, c, i = arrays(nd); assert len(p) < 65536; m.update(v0=vo, nv=len(p), i0=io, ni=len(i)); vo += len(p); io += len(i); meta.append(m); PO.append(p); NO.append(n); CO.append(c); IX.append(i); print('%-5s %6d verts %6d tris' % (nd.name, len(p), len(i) // 3))
    size = pack.write(out, {'v': 1, 'nodes': meta}, {'p': ('u16', np.concatenate(PO)), 'n': ('i8', np.concatenate(NO)), 'c': ('u8', np.concatenate(CO)), 'i': ('u16', np.concatenate(IX))}); print('pack', size, 'bytes', vo, 'verts', io // 3, 'tris', round(time.time() - t0, 1), 's')
    if prev:
        import look; look.SETS = [('speedboat', ['sbH', 'sbM', 'sbG', 'sbL']), ('rib', ['rbH', 'rbM', 'rbG', 'rbL']), ('ship', ['shH', 'shW', 'shM', 'shG', 'shL']), ('crane', ['crF', 'crD', 'crL']), ('trolley9', ['ctH', 'ctM', 'ctG', 'ctL']), ('spreader', ['spH', 'spM']), ('buoy', ['buR', 'buRL'])]; look.sheet(out, prev)
