"""The chapter's own props, modelled here and packed for the game (assets/il/il_props.ilp). Own work, no outside model.
run: <python with bpy> tools/ilprops/props.py <out.ilp> [preview dir] [only,these,nodes]"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ilmap'))
from kit import *
import pack
from mathutils import Vector, noise
ALL = []   # groups of nodes whose light is worked out together
def N(p): return noise.noise(Vector(p))
def group(*nodes, **bk): ALL.append((nodes, bk)); return nodes

# ------------------------------------------------------------------ the old couch of the Couch Spot (seats at x = -0.58, 0, 0.58; the seat 0.43 up)
def couch():
    A = Node('couch', rough=0.95); RED, DK, FOAM = '#8a3b33', '#5e2822', '#d9c38c'
    def wear(p, n):
        k = 0.92 + 0.16 * N((p[0] * 3, p[1] * 3, p[2] * 3)); edge = 0.10 * max(0, n[1]) * max(0, N((p[0] * 9, 2, p[2] * 9))); low = min(1, 0.62 + p[1] * 0.9); return (k + edge) * low
    A.add(rbox(2.02, 0.2, 0.84, 0.03, 2), DK, T(0, 0.12, 0), fn=wear)
    for i, x in enumerate((-0.585, 0.0, 0.585)):
        tear = i == 2
        def fn(p, n, tear=tear, x=x):
            q = (p[0] - x) ** 2 * 26 + (p[2] - 0.2) ** 2 * 60 + 0.35 * N((p[0] * 14, 1, p[2] * 14))
            if tear and n[1] > 0.4 and q < 0.3: c = lin(FOAM); k = 0.75 + 0.5 * N((p[0] * 30, 5, p[2] * 30)); return [v * k for v in c]
            return wear(p, n)
        A.add(cushion(0.575, 0.17, 0.66, 0.022, [0.035, 0.05, 0.028][i], 9, seed=i), RED, T(x, 0.3, 0.09, ry=[0.02, -0.015, 0.03][i], rx=0.02), fn=fn, angle=60)
        A.add(cushion(0.565, 0.47, 0.19, 0.035, 0, 8, seed=i + 7), RED, T(x, 0.42, -0.27, ry=[-0.02, 0.02, -0.03][i], rx=-0.2, rz=[0.03, 0, -0.05][i]), fn=wear, angle=60)
    A.add(rbox(2.0, 0.62, 0.13, 0.05, 3), DK, T(0, 0.22, -0.42, rx=-0.06), fn=wear)
    for s in (-1, 1):
        A.add(rbox(0.2, 0.42, 0.86, 0.04, 2), RED, T(s * 0.98, 0.12, 0.0), fn=wear); A.add(tube([(s * 0.985, 0.55, -0.44), (s * 0.985, 0.56, 0.0), (s * 0.985, 0.55, 0.44)], [0.115, 0.125, 0.115], 14), RED, fn=wear, angle=50)
        A.add(lathe([(0, 0), (0.075, 0.0), (0.08, 0.012), (0, 0.02)], 14), DK, T(s * 0.985, 0.55, 0.44, rx=math.pi / 2), fn=lambda p, n: 0.9)
    for x, z in ((0.9, 0.34), (0.9, -0.34), (-0.9, -0.34)): A.add(lathe([(0.025, 0), (0.035, 0.12)], 8), '#4a3322', T(x, 0, z))
    A.add(rbox(0.2, 0.12, 0.2, 0.012, 1), '#9a968c', T(-0.88, 0, 0.32, ry=0.2), vary=0.2)   # the fourth leg is a building block
    # a striped blanket over one arm
    def bl(u, v):
        x = 0.985 + (0.30 if v > 0.5 else -0.30) * 0; a = (v - 0.5) * 3.6; z = -0.05 + (u - 0.5) * 0.62 + 0.02 * math.sin(v * 9)
        if abs(a) < 1.571: px = 0.985 + 0.14 * math.sin(a); py = 0.55 + 0.14 * math.cos(a)
        else: s = 1 if a > 0 else -1; px = 0.985 + s * 0.145 + s * 0.012 * math.sin(u * 14); py = 0.55 - (abs(a) - 1.571) * (0.75 if s > 0 else 0.4)
        return Vector((px, py + 0.006 * math.sin(u * 20 + v * 5), z))
    ST = ['#d8cbb0', '#2f5a6e', '#d8cbb0', '#b5642f', '#d8cbb0', '#2f5a6e']
    A.add(sheet(bl, 24, 30), '#ffffff', fn=lambda p, n: lin(ST[int((p[2] + 0.4) / 0.11) % 6]), keep=True, angle=80, vary=0.12)
    group(A, dist=0.45)

# ------------------------------------------------------------------ a folding camp chair (seat 0.41 up)
def campchair():
    F, M = Node('chairF', rough=0.92), Node('chairM', 'metal', 0.45); W, D = 0.29, 0.25; r = 0.0105; C = '#3a3d42'
    for s in (-1, 1):
        M.add(tube([(s * W, 0.02, D), (s * W, 0.42, -D)], r, 7), C); M.add(tube([(s * W, 0.02, -D), (s * W, 0.42, D), (s * W, 0.62, D)], r, 7), C); M.add(tube([(s * W, 0.42, -D), (s * (W + 0.01), 0.92, -D - 0.1)], r, 7), C)
        F.add(rbox(0.055, 0.014, 0.54, 0.006, 1), '#e8e8e8', T(s * W, 0.622, -0.01))
        for z in (-D, D): M.add(lathe([(0, 0), (0.024, 0.0), (0.022, 0.02), (0, 0.024)], 10), '#141416', T(s * W, 0, z))
    M.add(tube([(-W, 0.03, D), (W, 0.40, D)], r, 7), C); M.add(tube([(W, 0.03, D + 0.012), (-W, 0.40, D + 0.012)], r, 7), C); M.add(tube([(-W, 0.03, -D), (W, 0.40, -D)], r, 7), C); M.add(tube([(W, 0.03, -D - 0.012), (-W, 0.40, -D - 0.012)], r, 7), C)
    F.add(sheet(lambda u, v: Vector(((u - 0.5) * 2 * W, 0.425 - 0.055 * math.sin(math.pi * u) * (0.5 + 0.5 * math.sin(math.pi * v)), (v - 0.5) * 2 * D)), 12, 8, 0.006), '#e8e8e8', angle=70)
    F.add(sheet(lambda u, v: Vector(((u - 0.5) * 2 * (W + 0.008), 0.45 + v * 0.46, -D - 0.008 - v * 0.095 - 0.045 * math.sin(math.pi * u))), 12, 8, 0.006), '#e8e8e8', angle=70, fn=lambda p, n: 0.35 if 0.60 < p[1] < 0.64 or 0.80 < p[1] < 0.84 else 1)
    group(F, M, dist=0.3)

# ------------------------------------------------------------------ the coffee kit: gas burner, finjan, glasses, bag, the jar that turns out to be salt
def coffee():
    B, K, J = Node('burner', 'metal', 0.4), Node('finjan', 'metal', 0.32), Node('jar', rough=0.35)
    B.add(lathe([(0, 0), (0.05, 0), (0.054, 0.008), (0.054, 0.075), (0.044, 0.095), (0.016, 0.1), (0.014, 0.12), (0, 0.12)], 20), '#2458a8', fn=lambda p, n: [0.75, 0.75, 0.75] if 0.03 < p[1] < 0.05 else 1.0)
    B.add(lathe([(0.012, 0.12), (0.013, 0.14), (0.034, 0.15), (0.034, 0.158), (0.022, 0.162), (0, 0.162)], 18), '#c9ccd0')
    for k in range(3): a = k * math.tau / 3; B.add(tube([(0.015 * math.cos(a), 0.135, 0.015 * math.sin(a)), (0.06 * math.cos(a), 0.15, 0.06 * math.sin(a)), (0.066 * math.cos(a), 0.176, 0.066 * math.sin(a)), (0.03 * math.cos(a), 0.178, 0.03 * math.sin(a))], 0.0028, 5), '#b8bcc0')
    B.add(tube([(0.013, 0.13, 0), (0.06, 0.128, 0.012)], 0.004, 6), '#20242a'); B.add(rbox(0.02, 0.012, 0.008, 0.002, 1), '#c22a22', T(0.066, 0.122, 0.013))
    K.add(lathe([(0, 0.002), (0.05, 0), (0.054, 0.006), (0.052, 0.03), (0.041, 0.072), (0.037, 0.092), (0.044, 0.108), (0.046, 0.11), (0.043, 0.109), (0.034, 0.092), (0.034, 0.09), (0, 0.09)], 26), '#c79a55', fn=lambda p, n: [0.02, 0.011, 0.006] if p[1] > 0.0895 and p[0] ** 2 + p[2] ** 2 < 0.036 ** 2 and n[1] > 0.5 else 0.8 + 0.25 * min(1, p[1] * 12))
    K.add(tube(arc([(0.04, 0.086, 0), (0.08, 0.098, 0), (0.14, 0.118, 0), (0.21, 0.135, 0)], 4), [0.0045] * 5 + [0.006] * 4 + [0.0075] * 4, 8), '#17130f')
    J.add(lathe([(0, 0), (0.034, 0), (0.037, 0.006), (0.037, 0.066), (0.032, 0.076)], 18), '#efefe9', vary=0.1); J.add(lathe([(0.035, 0.074), (0.036, 0.076), (0.036, 0.094), (0.033, 0.098), (0, 0.098)], 18), '#c23a2c')
    group(B, dist=0.12); group(K, dist=0.12); group(J, dist=0.12)
    G, C = Node('glass', 'glass', 0.08), Node('coffee', rough=0.3)
    G.add(lathe([(0, 0.001), (0.0235, 0), (0.0245, 0.004), (0.0285, 0.07), (0.0272, 0.0705), (0.0232, 0.008), (0, 0.007)], 18), '#dfeef2', vary=0); C.add(lathe([(0, 0.0085), (0.0228, 0.0085), (0.0262, 0.056), (0, 0.056)], 18), '#2a150a', fn=lambda p, n: [0.16, 0.085, 0.04] if n[1] > 0.5 and p[0] ** 2 + p[2] ** 2 > 0.021 ** 2 else 1, vary=0)
    group(G, dark=0); group(C, dark=0, ground=False)
    P = Node('pkal', rough=0.95); O = '#5a5f3c'
    P.add(rbox(0.36, 0.25, 0.21, 0.035, 3, 3), O, angle=50, vary=0.12); P.add(rbox(0.36, 0.05, 0.22, 0.02, 2), '#4c5232', T(0, 0.215, 0.004), vary=0.12); P.add(rbox(0.15, 0.15, 0.05, 0.018, 2), '#525838', T(-0.085, 0.03, 0.12), vary=0.12); P.add(rbox(0.15, 0.15, 0.05, 0.018, 2), '#525838', T(0.085, 0.03, 0.12), vary=0.12)
    for x in (-0.085, 0.085): P.add(rbox(0.03, 0.05, 0.008, 0.003, 1), '#2a2c20', T(x, 0.12, 0.147))
    P.add(tube(arc([(-0.16, 0.25, 0), (-0.12, 0.36, 0.0), (0, 0.41, 0.01), (0.12, 0.36, 0), (0.16, 0.25, 0)], 6), 0.012, 6), '#3c4028'); P.add(lathe([(0, 0), (0.036, 0), (0.036, 0.17), (0.016, 0.2), (0.016, 0.22), (0, 0.22)], 14), '#9fc4d8', T(0.215, 0.02, 0.02)); P.add(lathe([(0.017, 0.215), (0.017, 0.235), (0, 0.236)], 12), '#2a5fa8', T(0.215, 0.02, 0.02))
    group(P, dist=0.2)

# ------------------------------------------------------------------ the suitcase of the story: an aluminium case, its lid, the foam, the diamonds, the drive
def case():
    B, L, F, G, D = Node('caseB', 'metal', 0.38), Node('caseL', 'metal', 0.38), Node('caseF', rough=0.98), Node('gems', 'gem', 0.04), Node('drive', 'metal', 0.35); W, Dp, H = 0.5, 0.36, 0.1; AL, ED = '#a9adb2', '#74787d'
    def tray(X, up):
        X.add(rbox(W, 0.012, Dp, 0.004, 1), AL, T(0, 0 if up else H * 0.55, 0 if up else Dp / 2))
        z0 = 0 if up else Dp / 2; h = H if up else H * 0.55
        for s in (-1, 1): X.add(rbox(0.012, h, Dp, 0.004, 1), AL, T(s * (W / 2 - 0.006), 0, z0)); X.add(rbox(W, h, 0.012, 0.004, 1), AL, T(0, 0, z0 + s * (Dp / 2 - 0.006)))
        for i in range(-5, 6): X.add(rbox(0.007, h * 0.8, 0.005, 0, 1), ED, T(i * 0.042, h * 0.1, z0 + Dp / 2 + 0.001)); X.add(rbox(0.007, h * 0.8, 0.005, 0, 1), ED, T(i * 0.042, h * 0.1, z0 - Dp / 2 - 0.001)); X.add(rbox(0.007, 0.004, Dp * 0.9, 0, 1), ED, T(i * 0.042, -0.002 if up else H * 0.55 + 0.011, z0))
        for a in (-1, 1):
            for b in (-1, 1): X.add(rbox(0.045, h + 0.006, 0.045, 0.012, 2), '#3c3f44', T(a * (W / 2 - 0.016), -0.003, z0 + b * (Dp / 2 - 0.016)))
    tray(B, True); tray(L, False)
    for x in (-0.15, 0.15): B.add(rbox(0.045, 0.04, 0.014, 0.004, 1), '#d6d8da', T(x, H - 0.035, Dp / 2 + 0.006))
    B.add(tube(arc([(-0.07, 0.05, Dp / 2 + 0.008), (-0.06, 0.05, Dp / 2 + 0.045), (0.06, 0.05, Dp / 2 + 0.045), (0.07, 0.05, Dp / 2 + 0.008)], 4), 0.009, 8), '#1a1b1e')
    F.add(rbox(W - 0.03, 0.07, Dp - 0.03, 0.004, 1), '#1c1d20', T(0, 0.012, 0)); F.add(rbox(0.15, 0.004, 0.1, 0.002, 1), '#070708', T(0.145, 0.0815, 0.09), vary=0); F.add(rbox(W - 0.04, 0.03, Dp - 0.04, 0.012, 2), '#26272b', T(0, 0.12, 0), vary=0) if False else None
    F.add(rbox(0.27, 0.006, 0.24, 0.002, 1), '#0b0b10', T(-0.085, 0.081, 0.0), vary=0)
    rr = random.Random(5)
    for j in range(5):
        for i in range(6):
            r = 0.0115 + rr.random() * 0.006; x, z = -0.193 + i * 0.043, -0.092 + j * 0.046; bm = lathe([(0, 0), (r, r * 0.86), (r, r * 0.93), (r * 0.58, r * 1.3), (0, r * 1.3)], 8); G.add(bm, '#f4faff', T(x, 0.079, z, ry=rr.random() * 3), flat=True, fn=lambda p, n: 0.55 + 0.75 * abs(math.sin(n[0] * 7 + n[2] * 5 + n[1] * 3)), vary=0)
    D.add(rbox(0.115, 0.013, 0.07, 0.006, 3), '#2b2f36', vary=0.02); D.add(rbox(0.115, 0.0136, 0.012, 0.0, 1), '#c8a24a', T(0, -0.0003, 0.012), vary=0); D.add(rbox(0.012, 0.005, 0.003, 0, 1), '#0a0a0a', T(0, 0.004, 0.035), vary=0)
    group(B, F, dist=0.12); group(L, dist=0.12); group(G, dark=0); group(D, dark=0.2, dist=0.03)

# ------------------------------------------------------------------ a cabin suitcase on wheels (the shell takes a colour in the game)
def trolley():
    S, M = Node('trolS', rough=0.5), Node('trolM', 'metal', 0.5)
    S.add(rbox(0.4, 0.55, 0.23, 0.055, 4, 0), '#e8e8e8', T(0, 0.06, 0), angle=50, vary=0.02)
    for i in range(-3, 4): S.add(rbox(0.022, 0.46, 0.012, 0.005, 1), '#dcdcdc', T(i * 0.047, 0.105, 0.115), vary=0); S.add(rbox(0.022, 0.46, 0.012, 0.005, 1), '#dcdcdc', T(i * 0.047, 0.105, -0.115), vary=0)
    M.add(rbox(0.405, 0.012, 0.012, 0.003, 1), '#1c1d20', T(0, 0.33, 0.116)); M.add(rbox(0.012, 0.52, 0.02, 0.004, 1), '#1c1d20', T(0.198, 0.075, 0)); M.add(rbox(0.012, 0.52, 0.02, 0.004, 1), '#1c1d20', T(-0.198, 0.075, 0))
    for x in (-0.15, 0.15):
        for z in (-0.075, 0.075): M.add(rbox(0.03, 0.03, 0.03, 0.006, 1), '#1c1d20', T(x, 0.035, z)); M.add(lathe([(0, 0), (0.024, 0), (0.024, 0.02), (0, 0.02)], 12), '#101012', T(x - 0.01, 0.024, z, rz=-math.pi / 2))
    for x in (-0.09, 0.09): M.add(tube([(x, 0.6, -0.085), (x, 1.0, -0.085)], 0.008, 7), '#b6babd')
    M.add(rbox(0.22, 0.028, 0.03, 0.01, 2), '#17181a', T(0, 0.99, -0.085)); M.add(tube(arc([(-0.06, 0.612, 0.02), (-0.05, 0.635, 0.02), (0.05, 0.635, 0.02), (0.06, 0.612, 0.02)], 4), 0.008, 6), '#17181a')
    group(S, M, dist=0.2)

if __name__ == '__main__':
    from house import house
    out = sys.argv[1]; prev = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '-' else None; only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
    PARTS = dict(couch=couch, campchair=campchair, coffee=coffee, case=case, trolley=trolley, house=lambda: house(group))
    for k, f in PARTS.items():
        if not only or k in only: f()
    import time; t0 = time.time(); meta = []; PO, NO, CO, IX = [], [], [], []; vo = io = 0
    for nodes, bk in ALL:
        bake(nodes, **bk)
        for nd in nodes:
            m, p, n, c, i = arrays(nd); m.update(v0=vo, nv=len(p), i0=io, ni=len(i)); vo += len(p); io += len(i); meta.append(m); PO.append(p); NO.append(n); CO.append(c); IX.append(i); print('%-9s %6d verts %6d tris  %s' % (nd.name, len(p), len(i) // 3, ' '.join('%.2f' % (m['sc'][k] * 65534) for k in range(3))))
    size = pack.write(out, {'v': 1, 'nodes': meta}, {'p': ('u16', np.concatenate(PO)), 'n': ('i8', np.concatenate(NO)), 'c': ('u8', np.concatenate(CO)), 'i': ('u32' if False else 'u16', np.concatenate(IX))}); print('pack', size, 'bytes', vo, 'verts', io // 3, 'tris', round(time.time() - t0, 1), 's')
    if prev:
        import look; look.sheet(out, prev)
