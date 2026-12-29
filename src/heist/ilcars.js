/* Chapter 8: the cars of Israel. Bodies of our own (no maker's badge, grille or name), made by one small generator out of a row of numbers:
   a lower body lofted through stations, a greenhouse of ruled surfaces with real pillars and glass, and lamps, grilles, plates, door
   lines and trims draped on the skin. They are registered with the kit (HLAKit.addVehicle), so paint, damage, lamps, wheels, seats
   and shadows work as on every kit car.
   Kinds: il_sedan  il_cross  il_hatch  il_sport  il_pickup  il_jeep  il_van  il_truck  il_hauler (a box lorry open at the back)  il_tractor (a tractor unit without its trailer)  il_bike
   HLAKit.ilStrip(THREE, kind, z0, z1, y0, y1, e, sx) -> BufferGeometry   a decal lying on a flank (u along it, v up)
   HLAKit.ilShape(kind) -> { xAt(z, y), yTop(z, x) }               the skin, for whoever wants to put something on it              */
(function () {
  'use strict';
  const K = window.HLAKit; if (!K || !K.addVehicle) return;
  K.ilRow = {}; const addV = K.addVehicle, add = (kind, d) => { K.ilRow[kind] = d; return addV(kind, d); };
  const V = K.vehTools, { cls, seatsGeo, lens, pool, mul3, HEADC, TAILC } = V, hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
  const BLK = '#0a0a0b', PLAS = '#1b1c1e', CHR = '#c4c8cc', HOUS = '#aeb6bd', RED = '#8a0c0a', ACR = [-1, -0.92, -0.55, 0, 0.55, 0.92, 1];

  /* ------------------------------------------------------------------------------------------ the skin of a body as functions
     d.st = [[z, half width, underside, belt, middle of the deck]] from the tail to the nose */
  function shape(d) {
    if (d._sh) return d._sh; const st = d.st, n = st.length, z0 = st[0][0], z1 = st[n - 1][0], CR = d.crease || 0.62, S = { z0, z1 };
    // smooth monotone curves through the stations, so that the corners are round and never overshoot
    const zz = st.map(q => q[0]), CH = [1, 2, 3, 4].map(c => { const v = st.map(q => c === 4 ? (q[4] === undefined ? q[3] + 0.03 : q[4]) : q[c]), D = [], M = []; for (let i = 0; i < n - 1; i++) D.push((v[i + 1] - v[i]) / (zz[i + 1] - zz[i]));
      for (let i = 1; i < n - 1; i++) { const h0 = zz[i] - zz[i - 1], h1 = zz[i + 1] - zz[i], a = 2 * h1 + h0, b = h1 + 2 * h0; M[i] = D[i - 1] * D[i] <= 0 ? 0 : (a + b) / (a / D[i - 1] + b / D[i]); }
      const end = (h0, h1, d0, d1) => { const m = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1); return m * d0 <= 0 ? 0 : Math.abs(m) > 3 * Math.abs(d0) ? 3 * d0 : m; }; M[0] = end(zz[1] - zz[0], zz[2] - zz[1], D[0], D[1]); M[n - 1] = end(zz[n - 1] - zz[n - 2], zz[n - 2] - zz[n - 3], D[n - 2], D[n - 3]); return [v, M]; });
    S.at = z => { z = clamp(z, z0, z1); let i = 0; while (i < n - 2 && z > zz[i + 1]) i++; const h = zz[i + 1] - zz[i], k = (z - zz[i]) / h, k2 = k * k, k3 = k2 * k, a = 2 * k3 - 3 * k2 + 1, b = (k3 - 2 * k2 + k) * h, c = 3 * k2 - 2 * k3, e = (k3 - k2) * h; return CH.map(([v, M]) => a * v[i] + b * M[i] + c * v[i + 1] + e * M[i + 1]); };
    // half a section, from the middle of the underside round the flank to the middle of the deck
    S.half = z => { const [w, yb, ys, yd] = S.at(z), h = ys - yb; return [[0, yb], [w - 0.15, yb], [w - 0.04, yb + 0.04], [w - 0.008, yb + h * 0.26], [w, yb + h * CR], [w - 0.012, ys - h * 0.14], [w - 0.042, ys - 0.008], [w - 0.085, ys + (yd - ys) * 0.35 + 0.004], [w * 0.52, yd - 0.014], [0, yd]]; };
    S.xAt = (z, y) => { const h = S.half(z); if (y <= h[2][1]) return h[2][0]; for (let j = 2; j < 9; j++) { const a = h[j], b = h[j + 1]; if (y <= b[1]) return lerp(a[0], b[0], (y - a[1]) / ((b[1] - a[1]) || 1e-6)); } return 0; };
    S.yTop = (z, x) => { const h = S.half(z); x = Math.abs(x); for (let j = 9; j > 5; j--) if (x <= h[j - 1][0]) return lerp(h[j][1], h[j - 1][1], (x - h[j][0]) / ((h[j - 1][0] - h[j][0]) || 1e-6)); return h[6][1]; };
    // the outline seen from above at a height, from the middle of the nose (dir 1) or of the tail (-1) round the corner and along the flank
    const paths = {};
    S.path = (dir, y) => { const key = dir * Math.round(y * 200 + 10); if (paths[key]) return paths[key]; const p = [], e = dir > 0 ? z1 : z0; let len = 0, px = 0, pz = 0;
      for (let i = 0; i <= 130; i++) { const z = e - dir * (i < 30 ? i * 0.01 : 0.3 + (i - 30) * 0.03), q = S.at(z); if (y > q[3] - 0.0005) continue; const x = S.xAt(z, y); if (!p.length) { p.push([0, 0, z]); px = 0; pz = z; } len += hyp(x - px, z - pz); if (len > p[p.length - 1][0] + 1e-5) p.push([len, x, z]); px = x; pz = z; }
      if (p.length < 2) p.push([0, 0, e], [0.01, 0.01, e]); return (paths[key] = p); };
    S.edge = (dir, y) => S.path(dir, y)[1][0];   // where the flat of the nose (tail) ends and the corner begins
    S.end = dir => (s, y) => { const p = S.path(dir, y), L = p[p.length - 1][0]; s = clamp(s, 0, L); let i = 0; while (i < p.length - 2 && s > p[i + 1][0]) i++; const a = p[i], b = p[i + 1], k = (s - a[0]) / ((b[0] - a[0]) || 1e-6); return [lerp(a[1], b[1], k), y, lerp(a[2], b[2], k)]; };
    for (const d2 of [1, -1]) { const f = S.end(d2), m = y => S.edge(d2, y); f.end = m; S[d2 > 0 ? 'nose' : 'tail'] = f; }
    S.flank = (z, y) => [S.xAt(z, y), y, z]; S.deck = (x, z) => [x, S.yTop(z, x), z];
    // the greenhouse: roof edge height and half width along it
    const G = d.gh; if (G) { const zf = G.ft[0], zr = G.rt[0], zp = G.zp === undefined ? lerp(zr, zf, 0.62) : G.zp; S.yE = z => z > zp ? G.y[1] - (G.y[1] - G.y[0]) * Math.pow((z - zp) / (zf - zp), 2) : G.y[1] - (G.y[1] - G.y[2]) * Math.pow((z - zp) / (zr - zp), 2); const zm = (zf + zr) / 2; S.xt = z => G.wt * (1 - (G.taper === undefined ? 0.05 : G.taper) * Math.pow((z - zm) / (zf - zm), 2)); }
    return (d._sh = S);
  }

  // a patch lying on a surface F(a, b): four corners in its two parameters, na x nb cells, e metres off the skin; sx = -1: the other side
  function drape(g, F, c, na, nb, e, sx, up, edge) {
    const id = [], P = [], N = [];
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) {
      const a = i / na, b = j / nb, y = (1 - b) * lerp(c[0][1], c[1][1], a) + b * lerp(c[3][1], c[2][1], a), sa = lerp(c[0][0], c[3][0], b), sb = lerp(c[1][0], c[2][0], b); let s = lerp(sa, sb, a);
      if (edge && i > 0 && i < na) { const q = edge(y); if (q > sa && q < sb && clamp(Math.round((q - sa) / (sb - sa) * na), 1, na - 1) === i) s = q; }
      const p = F(s, y), q = F(s + 0.012, y), q0 = F(s - 0.012, y), r = F(s, y + 0.012), r0 = F(s, y - 0.012);
      const ux = q[0] - q0[0], uy = q[1] - q0[1], uz = q[2] - q0[2], vx = r[0] - r0[0], vy = r[1] - r0[1], vz = r[2] - r0[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let l = hyp(nx, ny, nz); if (l < 1e-9) { nx = p[0]; ny = 0; nz = p[2]; l = hyp(nx, nz) || 1; } nx /= l; ny /= l; nz /= l;
      if (up ? ny < 0 : nx * p[0] + ny * (p[1] - 0.6) + nz * p[2] * 0.6 < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const v = [(p[0] + nx * e) * sx, p[1] + ny * e, p[2] + nz * e]; P.push(v); N.push([nx * sx, ny, nz]); id.push(g.v(v[0], v[1], v[2], nx * sx, ny, nz, i / na, j / nb)); }
    const W = na + 1; for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const A = j * W + i, B = A + 1, C = A + W + 1, D = A + W, a = P[A], b = P[B], c2 = P[C], d = P[D], ux = c2[0] - a[0], uy = c2[1] - a[1], uz = c2[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2], n = N[A];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0) g.i.push(id[A], id[B], id[C], id[A], id[C], id[D]); else g.i.push(id[B], id[A], id[D], id[B], id[D], id[C]); }
  }
  // the kinds of stuff a patch is made of
  const MT = { black: [BLK, 0.35, 0.2], mat: [PLAS, 0.85, 0], chrome: [CHR, 0.18, 0.95], silver: ['#8d9297', 0.4, 0.8], house: [HOUS, 0.07, 0.75, 'h'], dark: ['#1a1d21', 0.1, 0.6], drl: ['#f4f7fa', 0.12, 0.1, 'd'], red: [RED, 0.14, 0.25, 't'], redlit: ['#b01410', 0.14, 0.2, 't'], amber: ['#b0560c', 0.2, 0.2], white: ['#d4d8da', 0.2, 0.2], line: ['#0b0b0c', 0.8, 0], paint: null };
  const use = (B, m) => { const g = B.g; if (m === 'paint') { g._c = B.PAINT.c; g._m = B.PAINT.m; g._g = B.PAINT.g; return g; } const q = MT[m] || MT.black; g._g = 0; g.col(q[0]).rm(q[1], q[2], q[3] === 'h' ? (B.flat ? 2 : 0.05) : q[3] === 'd' ? 0.35 : q[3] === 't' && B.flat ? 2 : 0, q[3] ? 1 : 0); return g; };
  const both = f => { f(1); f(-1); };

  /* ------------------------------------------------------------------------------------------ the body of a car */
  function body(B) {
    const { d, g, gl, flat, PAINT, GLASS, UNDER, TRIM } = B, S = shape(d), G = d.gh, zc = G ? G.fb[0] : -99, zr = G ? G.rb[0] : -99, wr = d.wr;
    const CLAD = cls(PLAS, [0.85, 0, 0, 0]), DARK = cls(BLK, [0.3, 0.25, 0, 0]), GLS = flat ? cls('#05070a', [0.05, 0.6, 0, 0]) : GLASS;
    // stations: the row's own, the ends of the cabin, round the wheel arches
    const zs = d.st.map(s => s[0]), add = z => { if (z > S.z0 + 0.008 && z < S.z1 - 0.008 && !zs.some(q => Math.abs(q - z) < 0.011)) zs.push(z); }; if (G) { add(zc); add(zr); }
    for (const a of d.arch) for (const f of (flat ? [-1.03, -1, -0.62, 0, 0.62, 1, 1.03] : [-1.03, -1, -0.9, -0.66, -0.34, 0, 0.34, 0.66, 0.9, 1, 1.03])) add(a[0] + a[1] * f);
    if (!flat) for (const e of [S.z0, S.z1]) { const dir = e === S.z0 ? 1 : -1; for (let i = 0; i < 9; i++) add(e + dir * (0.02 + i * 0.022 + i * i * 0.0028)); }
    zs.sort((p, q) => p - q); const R = [], YC = [];
    for (const z of zs) { const h = S.half(z); let ya = 0; for (const a of d.arch) { const dz = z - a[0]; if (Math.abs(dz) <= a[1] + 1e-4) ya = Math.max(ya, wr + Math.sqrt(Math.max(0, a[1] * a[1] - dz * dz))); }
      if (ya > h[0][1]) { const w = h[4][0]; h[0][1] = h[1][1] = ya; h[1][0] = Math.min(h[1][0], w - 0.24); for (let j = 2; j < 6; j++) if (h[j][1] < ya + (j - 2) * 0.006) { h[j][1] = Math.min(ya + (j - 2) * 0.006, h[6][1] - 0.02); if (j === 2) h[2][0] = S.xAt(z, ya); } }
      const ring = []; for (let j = 0; j < 10; j++) ring.push([-h[j][0], h[j][1], z]); for (let j = 8; j >= 0; j--) ring.push([h[j][0], h[j][1], z]); R.push(ring); YC.push((h[0][1] + h[9][1]) / 2); }
    const SG = [0, 1, 2, 2, 3, 3, 3, 3, 3], sk = []; for (let k = 0; k < 18; k++) sk.push(k < 9 ? SG[k] : SG[17 - k]);
    g.grid(R, (i, k) => { const h = k < 9 ? k : 17 - k; if (h === 0) return UNDER; if (h === 1) return TRIM; if (h === 2) return d.clad ? CLAD : PAINT; if (h > 6 && G && zs[i] >= zr - 0.001 && zs[i + 1] <= zc + 0.001) return null; if (h > 6 && d.open && zs[i + 1] <= d.open + 0.001) return null; return PAINT; }, sk, zs.map(() => 0), i => [0, YC[i], R[i][0][2] * 0.8]);
    for (const e of [0, R.length - 1]) { const rg = R[e], z = rg[0][2], sg = e ? 1 : -1; use(B, 'paint'); const c0 = g.v(0, YC[e], z, 0, 0, sg, 0, 0), i0 = g.p.length / 3; for (const q of rg) g.v(q[0], q[1], z, q[0] * 0.5, 0, sg, q[0], q[1]);
      for (let k = 0; k < rg.length - 1; k++) { if (sg > 0) g.i.push(c0, i0 + k + 1, i0 + k); else g.i.push(c0, i0 + k, i0 + k + 1); } g._g = 0; }
    if (!flat) for (const a of d.arch) both(sx => { const w = S.xAt(a[0], wr + a[1] * 0.9); g.col('#070708').rm(0.95, 0); const y0 = S.at(a[0])[1]; g.box(sx * (w - 0.33), y0, a[0], 0.02, wr + a[1] - y0, a[1] * 2.05); });
    if (d.flare) flares(B, S);
    if (G) house(B, S, G, { GLS, DARK, CLAD });
    if (d.lines && !flat) { // the cuts of the doors, the bonnet and the lids: thin dark lines on the skin
      use(B, 'line'); for (const q of d.lines) both(sx => { const [a, b] = q, dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy) || 1, w = 0.0045, ox = -dy / l * w, oy = dx / l * w; drape(g, q[2] ? S.deck : S.flank, [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]], Math.max(1, Math.round(l / 0.16)), 1, 0.0025, sx, !!q[2]); }); }
    for (const q of d.front || []) patch(B, S.nose, q); for (const q of d.rear || []) patch(B, S.tail, q); for (const q of d.side || []) patch(B, S.flank, q); for (const q of d.top || []) patch(B, S.deck, q, true);
    // plates on the nose and the tail
    if (d.plates) for (const [dir, y, off] of d.plates) { const z = S.path(dir, y + 0.055)[0][2] + dir * (off || 0.018), c = d.L > 5 || d.pl ? 1 : 0; g.col('#1a1b1d').rm(0.6, 0.2).box(0, y - 0.008, z - dir * 0.008, 0.55, 0.128, 0.012); const e = z + dir * 0.002; if (dir > 0) g.sign('plate' + c, [-0.262, y, e], [0.262, y, e], [0.262, y + 0.112, e], [-0.262, y + 0.112, e]); else g.sign('plate' + c, [0.262, y, e], [-0.262, y, e], [-0.262, y + 0.112, e], [0.262, y + 0.112, e]); }
    if (B.L) { const on = (list, m) => (list || []).some(q => q[1] === m), lamp = (ch, col, F, dir, x, y, z, w, h, sx) => { if (!F || flat) return lens(B.L, ch, col, sx * x, y, z, w, h, dir); const L = B.L; L.col(col).rm(ch, 0); drape(L, F, [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], 5, 2, 0.013, sx, false, F.end); L.rm(ch, 1); const c = F(x, y), s = Math.max(w, h) * 2.6, z2 = c[2] + dir * 0.035; L.quad([sx * c[0] - s, y - s, z2], [sx * c[0] + s, y - s, z2], [sx * c[0] + s, y + s, z2], [sx * c[0] - s, y + s, z2], [-1, -1, 1, 1]); };
      for (const q of d.hl || []) both(sx => lamp(0, HEADC, on(d.front, 'house') && S.nose, 1, ...q, sx)); for (const q of d.tl || []) both(sx => lamp(1, TAILC, on(d.rear, 'red') && S.tail, -1, ...q, sx)); pool(B.L, mul3(HEADC, 0.13), S.z1 + 0.35, 13, 1.5); }
    if (!flat) { // mirrors, handles, a steering wheel with its seats
      if (d.mirror) both(sx => { const [x, y, z] = d.mirror; g.col(BLK).rm(0.5, 0.2).box(sx * (x - 0.04), y - 0.035, z + 0.02, 0.14, 0.03, 0.05); use(B, d.mirrorC || 'paint'); g.sph(sx * (x + 0.075), y + 0.045, z + 0.01, 0.095, 0.066, 0.06, 8, 5); g._g = 0; g.col('#30363c').rm(0.05, 0.9).box(sx * (x + 0.075), y + 0.0, z - 0.052, 0.15, 0.09, 0.006); });
      for (const [z, y] of d.handles || []) both(sx => { const x = S.xAt(z, y); g.col('#08080a').rm(0.7, 0).box(sx * (x + 0.001), y - 0.012, z, 0.008, 0.036, 0.15); use(B, d.handleC || 'paint'); g.box(sx * (x + 0.02), y + 0.002, z, 0.02, 0.022, 0.17); g._g = 0; });
      seatsGeo(g, d.seats, { dash: d.dash, floor: d.floor, seatC: d.seatC }); for (const k in d.seats) { const s = d.seats[k]; if (d.bike) break; g.col(d.seatC || '#1b1c20').rm(0.85, 0).box(s[0], s[1] + 0.635, s[2] - 0.3, 0.24, 0.17, 0.09); } }
    g._g = 0;
  }
  function patch(B, F, q, up) { const [c, m, o] = q, p = o || {}; if (B.flat && p.fine) return; use(B, m); const E = F.end, na = E && !B.flat ? clamp(Math.ceil(Math.max(c[1][0] - c[0][0], c[2][0] - c[3][0]) / 0.05), 1, 22) : p.n || 4, nb = E && !B.flat ? Math.max(p.m || 1, Math.ceil(Math.max(c[3][1] - c[0][1], c[2][1] - c[1][1]) / 0.055)) : p.m || 1; for (const sx of p.one ? [1] : [1, -1]) drape(B.g, F, c, B.flat ? Math.max(1, na >> 1) : na, B.flat ? 1 : nb, p.e === undefined ? (E ? 0.006 : 0.004) : p.e, sx, up, B.flat ? null : E); B.g._g = 0; }
  // plastic lips round the wheel arches
  function flares(B, S) {
    const { d, g } = B, [w, e, m] = d.flare, c = m === 'paint' ? B.PAINT : cls(PLAS, [0.8, 0.05, 0, 0]);
    for (const a of d.arch) both(sx => { const P = [], n = B.flat ? 8 : 16; for (let i = 0; i <= n; i++) { const t = -0.3 + (PI + 0.6) * i / n, row = []; for (const [r, off] of [[a[1] - 0.012, -0.06], [a[1] - 0.012, e], [a[1] + w * 0.6, e], [a[1] + w, 0.001]]) { const z = a[0] + Math.cos(t) * r, y = Math.max(S.at(z)[1] + 0.02, d.wr + Math.sin(t) * r); row.push([sx * (S.xAt(z, y) + off), y, z]); } P.push(row); }
      g.grid(P, () => c, [0, 1, 1], P.map(() => 0), () => [0, d.wr, a[0]]); });
  }
  // the greenhouse: both flanks with their pillars and panes, the windscreen, the rear window and the roof
  function house(B, S, G, M) {
    const { g, gl, flat, PAINT, d } = B, { GLS, DARK } = M, n = G.side.length, vs = flat ? [0, 1] : [0, 0.045, 0.5, 0.95, 1], bul = G.bulge === undefined ? 0.016 : G.bulge;
    both(sx => { const P = G.side.map(s => { const h = S.half(s[0]), x0 = h[7][0], y0 = h[7][1], x1 = S.xt(s[1]), y1 = S.yE(s[1]); return vs.map(v => [sx * (lerp(x0, x1, v) + bul * 4 * v * (1 - v)), lerp(y0, y1, v), lerp(s[0], s[1], v)]); });
      const nk = vs.length - 1; g.grid(P, (i, k) => { const t = G.side[i][2]; if (t === 'p') return PAINT; if (t === 'b') return DARK; if (!flat && (k === 0 || k === nk - 1)) return DARK; return GLS; }, vs.slice(1).map(() => 0), G.side.map((s, i) => i), () => [0, 1.1, 0]); });
    const crown = f => G.crown * Math.pow(1 - Math.pow(Math.abs(f), 3), 0.8), arc = (zc, zm, yOf, xOf) => ACR.map(f => [xOf * f, yOf(f), zc + (zm - zc) * (1 - f * f)]);
    // the roof, from the back to the front
    const rows = [], m = flat ? 2 : 6, zf = G.ft[0], zb = G.rt[0]; for (let i = 0; i <= m; i++) { const k = i / m, z = lerp(zb, zf, k), bow = lerp(G.rt[1] - zb, G.ft[1] - zf, k); rows.push(arc(z, z + bow, f => S.yE(z) + crown(f), S.xt(z))); }
    const RF = d.roofC ? cls(d.roofC, [0.18, 0.3, 0, 0]) : PAINT; g.grid(rows, () => RF, [0, 0, 0, 0, 0, 0], rows.map(() => 0), () => [0, 1, 0]);
    // the two end panes: from an arc on the deck to the end of the roof
    for (const [b, top, dir] of [[G.fb, rows[rows.length - 1], 1], [G.rb, rows[0], -1]]) { const [zc, zm] = b, h = S.half(zc), xb = h[7][0], glass = dir > 0 || G.back !== 'p', base = ACR.map(f => { const x = xb * f, z = zc + (zm - zc) * (1 - f * f); return [x, (Math.abs(f) === 1 ? h[7][1] : Math.max(S.yTop(clamp(z, S.z0, S.z1), x), h[7][1] - 0.02)) + 0.003, z]; });
      const vv = flat ? [0, 1] : dir > 0 ? [0, 0.05, 0.35, 0.68, 0.965, 1] : [0, 0.08, 0.36, 0.68, 0.94, 1], P = vv.map(v => base.map((q, k) => { const t = top[k], bl = 0.028 * 4 * v * (1 - v) * (1 - ACR[k] * ACR[k] * 0.6); return [lerp(q[0], t[0], v), lerp(q[1], t[1], v) + bl * 0.55, lerp(q[2], t[2], v) + dir * bl]; })), nr = vv.length - 1;
      g.grid(P, (i, k) => { if (!glass) return PAINT; if (!flat && (i === 0 || i === nr - 1 || k === 0 || k === 5)) return dir < 0 && (k === 0 || k === 5) ? PAINT : DARK; return GLS; }, [0, 0, 0, 0, 0, 0], vv.map(() => 0), () => [0, 0.9, 0]); }
    if (flat) return;
    if (G.fin) { const z = lerp(zb, zf, 0.12); use(B, 'paint'); g.box(0, S.yE(z) + G.crown - 0.004, z, 0.045, 0.06, 0.16, { t: [0.4, 0.35], tz: -0.035 }); g._g = 0; }
    if (G.rails) { g.col(G.rails).rm(0.35, 0.7); both(sx => { const P = []; for (let i = 0; i <= 5; i++) { const z = lerp(zb + 0.1, zf - 0.12, i / 5); P.push([sx * (S.xt(z) - 0.035), S.yE(z) + 0.03 + (i && i < 5 ? 0.045 : 0), z]); } g.tube(P, 0.014, 5, { cap0: true, cap1: true }); }); }
    if (G.spoiler) { use(B, 'paint'); const P = [0, 1].map(j => rows[0].slice(1, 6).map(q => [q[0], q[1] - (j ? 0.012 : -0.004), q[2] - (j ? G.spoiler : -0.02)])); g.grid(P, () => PAINT, [0, 0, 0, 0], [0], () => [0, 0, 0]); g.grid(P.map(r => r.map(q => [q[0], q[1] - 0.014, q[2]])), () => cls(BLK, [0.6, 0, 0, 0]), [0, 0, 0, 0], [0], () => [0, 3, 0]); g._g = 0; }
    { const w = S.half(G.fb[0])[7][0]; g.col('#050506').rm(0.8, 0); for (const [x0, x1] of [[0.05, 0.62], [-0.66, -0.08]]) { const p = x => { const f = x / w, z = G.fb[0] + (G.fb[1] - G.fb[0]) * (1 - f * f); return [x, S.yTop(z, x) + 0.035, z + 0.012]; }; g.tube([p(x0), p((x0 + x1) / 2), p(x1)], 0.007, 4, {}); } }   // the wipers
  }

  /* ------------------------------------------------------------------------------------------ the rows */
  const RIM = { spokes: 10, rim: '#b9bec4' }, dk = { fine: true };
  // a compact family saloon, about 2011
  add('il_sedan', { build: body, L: 4.54, W: 1.76, H: 1.47, wb: 2.6, wr: 0.316, ww: 0.2, tr: 1.53, cols: ['#b9bdc2', '#e8eaec', '#1d1f24', '#6a7078', '#2a4a7a', '#8e1420', '#d8d2c0', '#3a3d42'], pr: [0.24, 0.5], grime: 0.14, whl: { spokes: 7, rim: '#b4b9be' },
    st: [[-2.29, 0.6, 0.45, 0.85, 0.985], [-2.25, 0.735, 0.35, 0.94, 1.035], [-2.14, 0.815, 0.27, 0.97, 1.062], [-1.95, 0.852, 0.225, 0.98, 1.075], [-1.55, 0.875, 0.19, 0.98, 1.075], [-0.9, 0.88, 0.18, 0.97], [0, 0.88, 0.18, 0.95], [0.92, 0.878, 0.18, 0.925, 0.985], [1.5, 0.868, 0.19, 0.885, 0.95], [1.85, 0.848, 0.21, 0.835, 0.9], [2.06, 0.8, 0.24, 0.775, 0.84], [2.18, 0.715, 0.285, 0.705, 0.77], [2.25, 0.56, 0.36, 0.61, 0.68]],
    arch: [[-1.3, 0.366], [1.3, 0.366]],
    gh: { fb: [0.95, 1.16], ft: [0.26, 0.37], rt: [-0.93, -1.0], rb: [-1.52, -1.68], y: [1.385, 1.415, 1.365], zp: -0.25, wt: 0.57, crown: 0.05, fin: true, side: [[0.95, 0.26, 'p'], [0.83, 0.185, 'g'], [0.05, 0.05, 'b'], [-0.045, -0.035, 'g'], [-0.86, -0.72, 'b'], [-0.91, -0.75, 'g'], [-1.17, -0.85, 'p'], [-1.52, -0.93]] },
    seats: { driver: [0.37, 0.37, -0.12], passenger: [-0.37, 0.37, -0.12], rearL: [0.36, 0.38, -0.92], rearR: [-0.36, 0.38, -0.92] }, dash: [1.42, 0.95, 0.95], floor: [0.21, -1.5, 0.95, 1.5], engine: [0, 0.52, 1.6, 1.3, 0.45, 0.85],
    lines: [[[0.93, 0.36], [0.86, 0.92]], [[0.0, 0.24], [0.0, 0.95]], [[-0.98, 0.62], [-1.12, 0.97]], [[-0.98, 0.62], [-0.87, 0.3]], [[0.0, 0.235], [0.93, 0.24]], [[-0.87, 0.245], [0.0, 0.235]], [[0.66, 0.98], [0.62, 1.98], 1], [[0.62, -1.72], [0.64, -2.2], 1]],
    handles: [[0.2, 0.83], [-0.76, 0.85]], mirror: [0.86, 0.96, 0.72],
    front: [[[[0, 0.3], [0.6, 0.31], [0.56, 0.42], [0, 0.42]], 'black', { m: 2 }], [[[0, 0.575], [0.4, 0.585], [0.44, 0.655], [0, 0.655]], 'black', { m: 2 }], [[[0, 0.61], [0.41, 0.618], [0.41, 0.63], [0, 0.622]], 'chrome', dk], [[[0, 0.655], [0.45, 0.655], [0.45, 0.668], [0, 0.668]], 'chrome', dk],
      [[[0.5, 0.585], [1.02, 0.635], [1.13, 0.765], [0.53, 0.715]], 'house', { n: 7, m: 3, e: 0.006 }], [[[0.56, 0.61], [0.7, 0.62], [0.71, 0.7], [0.57, 0.69]], 'dark', { fine: true, e: 0.009 }], [[[0.74, 0.625], [0.86, 0.64], [0.87, 0.72], [0.75, 0.705]], 'dark', { fine: true, e: 0.009 }], [[[0.98, 0.65], [1.03, 0.655], [1.08, 0.745], [1.0, 0.735]], 'amber', { fine: true, e: 0.009 }], [[[0.68, 0.34], [0.82, 0.345], [0.82, 0.42], [0.68, 0.415]], 'black', dk], [[[0.0, 0.5], [1.05, 0.52], [1.05, 0.526], [0, 0.506]], 'line', { n: 8, fine: true }]],
    rear: [[[[0, 0.3], [0.7, 0.31], [0.68, 0.4], [0, 0.39]], 'mat', { m: 1 }], [[[0.56, 0.78], [0.98, 0.76], [1.0, 0.95], [0.5, 0.945]], 'red', { n: 6, m: 3, e: 0.006 }], [[[0.6, 0.83], [0.82, 0.825], [0.82, 0.865], [0.6, 0.87]], 'white', { fine: true, e: 0.009 }], [[[0, 0.865], [0.46, 0.865], [0.46, 0.895], [0, 0.895]], 'chrome', { fine: true, e: 0.006 }], [[[0, 0.63], [0.98, 0.63], [0.98, 0.636], [0, 0.636]], 'line', { n: 7, fine: true }], [[[0.62, 0.45], [0.8, 0.45], [0.8, 0.48], [0.62, 0.48]], 'red', dk]],
    side: [[[[-0.93, 0.215], [0.93, 0.215], [0.93, 0.27], [-0.93, 0.27]], 'mat', { n: 5, fine: true, e: 0.003 }]],
    plates: [[1, 0.45, 0.02], [-1, 0.715, 0.02]], hl: [[0.63, 0.665, 2.2, 0.2, 0.09]], tl: [[0.68, 0.86, -2.26, 0.24, 0.12]] });

  // a tall compact crossover with black sills and arches
  add('il_cross', { build: body, pl: 1, L: 4.36, W: 1.81, H: 1.56, wb: 2.7, wr: 0.336, ww: 0.215, tr: 1.57, cols: ['#e4e7ea', '#23262b', '#5d6a72', '#9aa0a6', '#7a2a24', '#31506e'], pr: [0.22, 0.45], grime: 0.12, whl: { spokes: 5, rim: '#8d9298' }, clad: true, flare: [0.058, 0.012],
    st: [[-2.14, 0.64, 0.5, 0.95, 1.06], [-2.1, 0.775, 0.38, 1.03, 1.095], [-2.0, 0.858, 0.3, 1.045, 1.11], [-1.7, 0.892, 0.245, 1.045], [-1, 0.9025, 0.225, 1.03], [0, 0.9025, 0.22, 1.0], [0.98, 0.9, 0.22, 0.975, 1.035], [1.5, 0.892, 0.23, 0.945, 1.01], [1.84, 0.872, 0.25, 0.9, 0.965], [2.04, 0.825, 0.285, 0.84, 0.905], [2.15, 0.745, 0.335, 0.765, 0.83], [2.22, 0.6, 0.41, 0.67, 0.735]],
    arch: [[-1.35, 0.392], [1.35, 0.392]],
    gh: { fb: [0.97, 1.2], ft: [0.27, 0.39], rt: [-1.58, -1.67], rb: [-1.92, -2.04], y: [1.455, 1.485, 1.425], zp: -0.3, wt: 0.6, crown: 0.048, fin: true, rails: '#1c1e21', spoiler: 0.13, side: [[0.97, 0.27, 'p'], [0.86, 0.2, 'g'], [0.07, 0.07, 'b'], [-0.03, -0.02, 'g'], [-0.93, -0.88, 'b'], [-1.0, -0.94, 'g'], [-1.42, -1.24, 'p'], [-1.92, -1.58]] },
    seats: { driver: [0.38, 0.47, -0.08], passenger: [-0.38, 0.47, -0.08], rearL: [0.37, 0.48, -0.92], rearR: [-0.37, 0.48, -0.92] }, dash: [1.46, 1.0, 0.98], floor: [0.25, -1.8, 0.98, 1.55], engine: [0, 0.55, 1.6, 1.3, 0.45, 0.8],
    lines: [[[0.96, 0.4], [0.9, 0.97]], [[0.0, 0.3], [0.0, 1.0]], [[-1.0, 0.68], [-1.12, 1.03]], [[-1.0, 0.68], [-0.9, 0.36]], [[0.7, 1.02], [0.66, 1.98], 1]],
    handles: [[0.2, 0.88], [-0.78, 0.9]], mirror: [0.885, 1.01, 0.74],
    front: [[[[0, 0.34], [0.62, 0.35], [0.7, 0.47], [0, 0.47]], 'black', { m: 2 }], [[[0, 0.585], [0.5, 0.6], [0.52, 0.665], [0, 0.65]], 'black', { m: 2 }], [[[0, 0.612], [0.5, 0.627], [0.5, 0.638], [0, 0.623]], 'chrome', dk],
      [[[0.55, 0.68], [1.06, 0.73], [1.18, 0.835], [0.56, 0.775]], 'house', { n: 7, m: 3, e: 0.006 }], [[[0.6, 0.7], [0.74, 0.712], [0.75, 0.77], [0.61, 0.758]], 'dark', { fine: true, e: 0.009 }], [[[0.78, 0.715], [0.9, 0.728], [0.92, 0.785], [0.79, 0.77]], 'dark', { fine: true, e: 0.009 }], [[[0.7, 0.42], [0.92, 0.5], [0.94, 0.53], [0.7, 0.45]], 'drl', { e: 0.007 }], [[[0.7, 0.5], [0.94, 0.55], [0.94, 0.575], [0.7, 0.525]], 'drl', { e: 0.007 }]],
    rear: [[[[0, 0.34], [0.8, 0.36], [0.8, 0.52], [0, 0.5]], 'mat', { m: 2 }], [[[0, 0.39], [0.42, 0.39], [0.38, 0.44], [0, 0.44]], 'silver', { fine: true, e: 0.007 }], [[[0.6, 0.86], [0.98, 0.83], [1.06, 0.99], [0.52, 0.985]], 'red', { n: 6, m: 3, e: 0.006 }], [[[0.62, 0.885], [0.86, 0.87], [0.86, 0.905], [0.62, 0.92]], 'white', { fine: true, e: 0.009 }], [[[0, 0.945], [0.5, 0.95], [0.5, 0.968], [0, 0.963]], 'dark', { fine: true, e: 0.006 }], [[[0, 0.62], [1.0, 0.63], [1.0, 0.636], [0, 0.626]], 'line', { n: 7, fine: true }]],
    side: [[[[-0.92, 0.24], [0.92, 0.24], [0.92, 0.42], [-0.92, 0.42]], 'mat', { n: 6, m: 2, e: 0.006 }]],
    plates: [[1, 0.51, 0.02], [-1, 0.735, 0.022]], hl: [[0.68, 0.755, 2.17, 0.2, 0.08]], tl: [[0.7, 0.92, -2.11, 0.24, 0.12]] });

  // a low hatchback with a fast tail
  add('il_hatch', { build: body, pl: 1, L: 4.46, W: 1.795, H: 1.45, wb: 2.72, wr: 0.33, ww: 0.22, tr: 1.57, cols: ['#8e1420', '#1d1f24', '#e8eaec', '#3f4a58', '#2b5f93'], pr: [0.17, 0.55], grime: 0.08, whl: { spokes: 9, rim: '#4a4e54' }, crease: 0.56,
    st: [[-2.22, 0.6, 0.46, 0.92, 1.03], [-2.17, 0.755, 0.355, 1.0, 1.062], [-2.05, 0.845, 0.275, 1.01, 1.075], [-1.7, 0.885, 0.21, 1.0], [-0.9, 0.896, 0.185, 0.975], [0, 0.896, 0.18, 0.94], [0.9, 0.892, 0.18, 0.905, 0.965], [1.5, 0.88, 0.19, 0.86, 0.925], [1.88, 0.855, 0.21, 0.8, 0.868], [2.07, 0.8, 0.25, 0.73, 0.8], [2.18, 0.715, 0.3, 0.66, 0.73], [2.24, 0.56, 0.37, 0.57, 0.64]],
    arch: [[-1.36, 0.38], [1.36, 0.38]],
    gh: { fb: [0.9, 1.13], ft: [0.13, 0.25], rt: [-1.46, -1.56], rb: [-1.93, -2.08], y: [1.36, 1.39, 1.315], zp: -0.36, wt: 0.57, crown: 0.045, fin: true, spoiler: 0.15, side: [[0.9, 0.13, 'p'], [0.79, 0.06, 'g'], [0.02, 0.0, 'b'], [-0.08, -0.08, 'g'], [-0.88, -0.76, 'b'], [-0.94, -0.8, 'g'], [-1.2, -0.95, 'p'], [-1.93, -1.46]] },
    seats: { driver: [0.37, 0.34, -0.14], passenger: [-0.37, 0.34, -0.14], rearL: [0.35, 0.35, -0.9], rearR: [-0.35, 0.35, -0.9] }, dash: [1.44, 0.93, 0.9], floor: [0.2, -1.7, 0.9, 1.5], engine: [0, 0.5, 1.6, 1.3, 0.42, 0.85],
    lines: [[[0.92, 0.36], [0.84, 0.9]], [[-0.03, 0.24], [-0.03, 0.945]], [[-1.0, 0.62], [-1.14, 0.98]], [[-1.0, 0.62], [-0.9, 0.3]], [[0.68, 0.96], [0.6, 2.0], 1]],
    handles: [[0.17, 0.82], [-0.78, 0.85]], mirror: [0.875, 0.945, 0.67],
    front: [[[[0, 0.36], [0.46, 0.4], [0.5, 0.6], [0, 0.63]], 'black', { m: 3 }], [[[0, 0.345], [0.47, 0.385], [0.54, 0.6], [0.5, 0.605]], 'dark', { fine: true, e: 0.008 }], [[[0.56, 0.575], [1.08, 0.64], [1.16, 0.725], [0.58, 0.66]], 'house', { n: 7, m: 2, e: 0.006 }], [[[0.62, 0.59], [0.76, 0.608], [0.77, 0.665], [0.63, 0.648]], 'dark', { fine: true, e: 0.009 }], [[[0.8, 0.612], [0.94, 0.63], [0.96, 0.69], [0.81, 0.67]], 'dark', { fine: true, e: 0.009 }], [[[0.56, 0.565], [1.06, 0.632], [1.07, 0.642], [0.56, 0.577]], 'drl', { e: 0.009 }], [[[0.7, 0.32], [1.0, 0.36], [0.98, 0.43], [0.72, 0.4]], 'black', dk], [[[0, 0.29], [0.8, 0.31], [0.8, 0.33], [0, 0.31]], 'mat', dk]],
    rear: [[[[0, 0.31], [0.78, 0.33], [0.72, 0.45], [0, 0.44]], 'black', { m: 2 }], [[[0.44, 0.845], [1.06, 0.83], [1.12, 0.955], [0.4, 0.94]], 'red', { n: 7, m: 3, e: 0.006 }], [[[0.5, 0.865], [0.74, 0.86], [0.74, 0.885], [0.5, 0.89]], 'white', { fine: true, e: 0.009 }], [[[0, 0.63], [1.02, 0.64], [1.02, 0.646], [0, 0.636]], 'line', { n: 7, fine: true }]],
    side: [[[[-0.95, 0.205], [0.95, 0.205], [0.95, 0.25], [-0.95, 0.25]], 'mat', { n: 5, fine: true, e: 0.003 }]],
    plates: [[1, 0.44, 0.024], [-1, 0.7, 0.022]], hl: [[0.66, 0.655, 2.18, 0.22, 0.07]], tl: [[0.68, 0.885, -2.19, 0.26, 0.1]] });

  // a double-cab work pickup; the bed is a tub behind the cab
  add('il_pickup', { build: pickup, L: 5.36, W: 1.86, H: 1.82, wb: 3.22, wr: 0.385, ww: 0.265, tr: 1.58, cols: ['#1f3a5c', '#e8eaec', '#23262b', '#8a8f95', '#7a2a24'], pr: [0.26, 0.45], grime: 0.32, whl: { spokes: 6, rim: '#5c6066' }, clad: true, flare: [0.075, 0.035], crease: 0.6, open: -0.93,
    st: [[-2.8, 0.895, 0.5, 1.12, 1.13], [-2.77, 0.918, 0.45, 1.13, 1.14], [-1, 0.925, 0.41, 1.12], [0, 0.925, 0.4, 1.11], [1.02, 0.922, 0.4, 1.09, 1.155], [1.6, 0.915, 0.41, 1.075, 1.145], [2.12, 0.9, 0.43, 1.045, 1.115], [2.36, 0.855, 0.47, 0.99, 1.06], [2.47, 0.775, 0.53, 0.92, 0.99], [2.53, 0.64, 0.6, 0.82, 0.9]],
    arch: [[-1.61, 0.455], [1.61, 0.455]],
    gh: { fb: [1.03, 1.24], ft: [0.44, 0.54], rt: [-0.86, -0.88], rb: [-0.95, -0.96], y: [1.72, 1.74, 1.705], zp: -0.1, wt: 0.665, taper: 0.03, crown: 0.045, side: [[1.03, 0.44, 'p'], [0.93, 0.37, 'g'], [0.17, 0.155, 'b'], [0.07, 0.06, 'g'], [-0.72, -0.69, 'p'], [-0.95, -0.86]] },
    seats: { driver: [0.4, 0.62, 0.16], passenger: [-0.4, 0.62, 0.16], rearL: [0.4, 0.64, -0.6], rearR: [-0.4, 0.64, -0.6] }, dash: [1.5, 1.09, 1.1], floor: [0.43, -0.92, 1.05, 1.6], engine: [0, 0.72, 1.9, 1.4, 0.5, 1.0],
    lines: [[[1.04, 0.52], [1.0, 1.08]], [[0.115, 0.46], [0.115, 1.1]], [[-0.84, 0.66], [-0.86, 1.11]], [[-0.955, 0.46], [-0.955, 1.12]], [[0.72, 1.06], [0.68, 2.3], 1]],
    handles: [[0.3, 0.98], [-0.6, 0.99]], handleC: 'mat', mirror: [0.915, 1.17, 0.82], mirrorC: 'mat',
    front: [[[[0, 0.5], [0.9, 0.52], [0.9, 0.67], [0, 0.65]], 'mat', { n: 6, m: 2, e: 0.02 }], [[[0, 0.52], [0.42, 0.52], [0.42, 0.6], [0, 0.6]], 'black', { e: 0.024 }], [[[0, 0.7], [0.52, 0.71], [0.55, 0.92], [0, 0.93]], 'black', { m: 2 }], [[[0, 0.775], [0.53, 0.78], [0.53, 0.812], [0, 0.807]], 'silver', { fine: true, e: 0.012 }], [[[0, 0.845], [0.54, 0.85], [0.54, 0.876], [0, 0.871]], 'silver', { fine: true, e: 0.012 }],
      [[[0.6, 0.72], [1.02, 0.76], [1.08, 0.93], [0.62, 0.92]], 'house', { n: 6, m: 3, e: 0.006 }], [[[0.65, 0.76], [0.8, 0.77], [0.81, 0.88], [0.66, 0.875]], 'dark', { fine: true, e: 0.01 }], [[[0.94, 0.77], [1.0, 0.775], [1.04, 0.91], [0.96, 0.905]], 'amber', { fine: true, e: 0.01 }]],
    rear: [], side: [[[[-0.98, 0.42], [1.0, 0.42], [1.0, 0.5], [-0.98, 0.5]], 'mat', { n: 5, fine: true, e: 0.004 }]],
    plates: [[1, 0.535, 0.045]], hl: [[0.73, 0.82, 2.49, 0.2, 0.13]], tl: [[0.83, 0.96, -2.83, 0.12, 0.26]] });
  function pickup(B) {
    body(B); const { d, g, flat, PAINT } = B, S = shape(d), z0 = -2.79, z1 = -0.99, w = 0.835, yF = 0.74, yT = 1.135;
    g.col('#1a1b1d').rm(0.85, 0.1).box(0, yF - 0.03, (z0 + z1) / 2, w * 2, 0.03, z1 - z0);   // the liner: floor, walls
    both(sx => { g.quad(sx > 0 ? [w, yF, z1] : [-w, yF, z0], sx > 0 ? [w, yF, z0] : [-w, yF, z1], sx > 0 ? [w, yT, z0] : [-w, yT, z1], sx > 0 ? [w, yT, z1] : [-w, yT, z0]); g.box(sx * 0.6, yF, -1.61, 0.44, 0.2, 0.9); g.col('#202225').box(sx * (w + 0.028), yT - 0.012, (z0 + z1) / 2, 0.09, 0.03, z1 - z0).col('#1a1b1d'); });
    g.quad([-w, yF, z1], [w, yF, z1], [w, yT, z1], [-w, yT, z1]); g.quad([w, yF, z0 + 0.05], [-w, yF, z0 + 0.05], [-w, yT, z0 + 0.05], [w, yT, z0 + 0.05]); g.col('#202225').box(0, yT - 0.012, z0 + 0.025, w * 2, 0.03, 0.06);
    if (!flat) for (let i = 0; i < 9; i++) g.col('#141517').box(-0.72 + i * 0.18, yF, (z0 + z1) / 2, 0.05, 0.012, z1 - z0 - 0.1);
    // the tailgate's dress, upright lamps, the step bumper, the plate
    both(sx => { g.col(RED).rm(0.14, 0.25, flat ? 2 : 0, 1).box(sx * 0.845, 0.8, z0 - 0.008, 0.13, 0.3, 0.035); g.col('#d4d8da').rm(0.2, 0.2).box(sx * 0.845, 0.73, z0 - 0.008, 0.13, 0.065, 0.035); });
    g.col('#0b0b0c').rm(0.8, 0).box(0, 1.0, z0 - 0.012, 0.3, 0.07, 0.012); both(sx => g.box(sx * 0.765, 0.62, z0 - 0.006, 0.008, 0.5, 0.006)); g.box(0, 0.615, z0 - 0.006, 1.53, 0.008, 0.006);
    g.col(PLAS).rm(0.7, 0.2).box(0, 0.42, z0 - 0.09, 1.7, 0.15, 0.16); if (B.flat) return;
    g.sign('plate1', [0.262, 0.44, z0 - 0.174], [-0.262, 0.44, z0 - 0.174], [-0.262, 0.552, z0 - 0.174], [0.262, 0.552, z0 - 0.174]);
    both(sx => { g.col('#1c1e20').rm(0.6, 0.4).tube([[sx * 0.94, 0.4, 0.95], [sx * 1.0, 0.36, 0.8], [sx * 1.0, 0.36, -0.7], [sx * 0.94, 0.4, -0.85]], 0.035, 6, { cap0: true, cap1: true }); });
    void PAINT; void S;
  }

  // a square off-roader: loose wheel arches, a rack, the spare wheel on its back
  add('il_jeep', { build: jeep, L: 4.34, W: 1.88, H: 1.86, wb: 2.62, wr: 0.415, ww: 0.29, tr: 1.58, cols: ['#5b6b3a', '#c8b487', '#23262b', '#e8eaec', '#7a3a1c'], pr: [0.42, 0.25], grime: 0.55, whl: { spokes: 8, rim: '#2a2c30' }, clad: false, flare: [0.11, 0.085], crease: 0.5,
    st: [[-1.98, 0.79, 0.56, 1.1, 1.13], [-1.95, 0.815, 0.52, 1.12], [0, 0.825, 0.5, 1.12], [0.82, 0.822, 0.5, 1.115, 1.165], [1.35, 0.8, 0.52, 1.11, 1.165], [1.82, 0.775, 0.55, 1.09, 1.145], [1.9, 0.755, 0.58, 1.06, 1.12]],
    arch: [[-1.31, 0.49], [1.31, 0.49]],
    gh: { fb: [0.84, 0.88], ft: [0.56, 0.6], rt: [-1.9, -1.91], rb: [-1.95, -1.96], y: [1.79, 1.8, 1.79], zp: -0.6, wt: 0.72, taper: 0.01, crown: 0.022, bulge: 0.004, side: [[0.84, 0.56, 'p'], [0.76, 0.49, 'g'], [0.03, 0.02, 'p'], [-0.09, -0.09, 'g'], [-0.84, -0.83, 'p'], [-0.96, -0.95, 'g'], [-1.83, -1.79, 'p'], [-1.95, -1.9]] },
    seats: { driver: [0.38, 0.66, -0.08], passenger: [-0.38, 0.66, -0.08], rearL: [0.37, 0.68, -0.92], rearR: [-0.37, 0.68, -0.92] }, dash: [1.4, 1.12, 0.84], floor: [0.52, -1.9, 0.84, 1.4], engine: [0, 0.75, 1.4, 1.2, 0.45, 0.8],
    lines: [[[0.8, 0.56], [0.8, 1.1]], [[-0.03, 0.55], [-0.03, 1.11]], [[-0.9, 0.86], [-0.9, 1.11]], [[0.7, 0.9], [0.68, 1.8], 1]], handles: [[0.12, 1.0], [-0.76, 1.0]], handleC: 'mat', mirror: [0.82, 1.2, 0.66], mirrorC: 'mat',
    front: [], rear: [], side: [], plates: [], hl: [[0.53, 0.945, 1.96, 0.2, 0.2]], tl: [[0.7, 0.92, -2.02, 0.12, 0.2]] });
  function jeep(B) {
    body(B); const { d, g, L, flat } = B, zf = 1.905, zb = -1.985;
    // the face: a flat grille of level bars, round lamps, a steel bumper with a winch
    g.col('#0c0d0e').rm(0.6, 0.2).box(0, 0.8, zf, 1.36, 0.29, 0.025); if (!flat) { g.col('#3a3d41').rm(0.5, 0.5); for (let i = 0; i < 4; i++) g.box(0, 0.83 + i * 0.062, zf + 0.018, 0.68, 0.022, 0.02); }
    both(sx => { g.push().tr(sx * 0.53, 0.945, zf + 0.012).rx(PI / 2); g.col('#2a2c30').rm(0.4, 0.6).cyl(0, 0, 0, 0.125, 0.125, 0.03, 18, { caps: 't' }); g.col(HOUS).rm(0.07, 0.75, flat ? 2 : 0.05, 1).cyl(0, 0.031, 0, 0.105, 0.1, 0.012, 18, { caps: 't' }); g.pop(); g.col('#b0560c').rm(0.2, 0.2).box(sx * 0.68, 0.9, zf + 0.012, 0.05, 0.09, 0.02); });
    g.col('#1b1c1e').rm(0.55, 0.5).box(0, 0.5, zf + 0.13, 1.7, 0.17, 0.2, { t: [0.94, 0.9] }).box(0, 0.67, zf + 0.1, 0.46, 0.13, 0.16); g.col('#8a8f94').rm(0.4, 0.8).push().tr(-0.14, 0.735, zf + 0.12).rz(-PI / 2).cyl(0, 0, 0, 0.05, 0.05, 0.28, 10, { caps: 'bt' }).pop(); g.col('#b01410').rm(0.5, 0.2); both(sx => g.box(sx * 0.5, 0.67, zf + 0.15, 0.03, 0.07, 0.07));
    g.sign('plate0', [-0.262, 0.52, zf + 0.236], [0.262, 0.52, zf + 0.236], [0.262, 0.632, zf + 0.232], [-0.262, 0.632, zf + 0.232]);
    // the back: the spare wheel on its carrier, small square lamps, the bumper
    g.col('#1b1c1e').rm(0.55, 0.5).box(0, 0.5, zb - 0.09, 1.66, 0.16, 0.17); both(sx => { g.col(RED).rm(0.14, 0.25, flat ? 2 : 0, 1).box(sx * 0.7, 0.83, zb - 0.012, 0.12, 0.19, 0.045); });
    g.push().tr(-0.1, 1.06, zb - 0.16).ry(PI / 2); g.add(V.wheelGeo(d.wr * 0.93, 0.25, { spokes: 8, rim: '#2a2c30', lod: flat }).userData.src).pop();
    g.sign('plate0', [0.72, 0.52, zb - 0.178], [0.2, 0.52, zb - 0.178], [0.2, 0.632, zb - 0.178], [0.72, 0.632, zb - 0.178]);
    if (flat) return;
    // roof rack with a bag and two jerrycans, lamps on its front, an air pipe up the pillar, side steps
    g.col('#17181a').rm(0.55, 0.5); both(sx => { g.tube([[sx * 0.66, 1.9, -1.75], [sx * 0.66, 1.9, 0.42]], 0.02, 5, { cap0: true, cap1: true }); for (const z of [-1.6, -0.65, 0.3]) g.box(sx * 0.68, 1.79, z, 0.035, 0.12, 0.04); g.tube([[sx * 0.86, 0.5, 0.72], [sx * 0.98, 0.42, 0.62], [sx * 0.98, 0.42, -0.62], [sx * 0.86, 0.5, -0.72]], 0.032, 6, {}); });
    for (let i = 0; i < 8; i++) g.box(0, 1.885, -1.7 + i * 0.3, 1.3, 0.02, 0.035); g.col('#4a5236').rm(0.8, 0).box(-0.28, 1.905, -1.28, 0.62, 0.22, 0.72, { t: [0.9, 0.92] }); g.col('#3d4a2c').rm(0.6, 0.1).box(0.36, 1.905, -1.48, 0.17, 0.42, 0.34).box(0.56, 1.905, -1.48, 0.17, 0.42, 0.34);
    for (let i = 0; i < 4; i++) { const x = -0.45 + i * 0.3; g.push().tr(x, 1.955, 0.42).rx(PI / 2).col('#101113').rm(0.5, 0.4).cyl(0, 0, 0, 0.075, 0.075, 0.07, 12, { caps: 'bt' }).col(HOUS).rm(0.07, 0.75).cyl(0, 0.071, 0, 0.062, 0.06, 0.006, 12, { caps: 't' }).pop(); }
    g.col('#0e0f10').rm(0.75, 0.1).tube([[-0.8, 0.98, 1.02], [-0.9, 1.1, 0.96], [-0.84, 1.3, 0.8], [-0.77, 1.8, 0.56], [-0.77, 1.94, 0.58]], 0.035, 7, { cap1: true }).box(-0.77, 1.92, 0.6, 0.1, 0.1, 0.13); void L;
  }

  // a plain white goods van
  add('il_van', { build: body, L: 4.98, W: 1.93, H: 1.98, wb: 3.1, wr: 0.34, ww: 0.215, tr: 1.63, cols: ['#eef0f1', '#e4e6e8', '#c9ccd0', '#2a4a7a'], pr: [0.34, 0.25], grime: 0.4, whl: { spokes: 7, rim: '#7d8287' }, crease: 0.55,
    st: [[-2.5, 0.88, 0.42, 1.1, 1.13], [-2.46, 0.945, 0.34, 1.13], [-1, 0.962, 0.27, 1.13], [0.4, 0.962, 0.26, 1.12], [1.42, 0.955, 0.26, 1.08, 1.14], [1.86, 0.93, 0.27, 1.0, 1.07], [2.2, 0.875, 0.3, 0.9, 0.98], [2.36, 0.79, 0.34, 0.81, 0.89], [2.44, 0.64, 0.41, 0.7, 0.78]],
    arch: [[-1.55, 0.39], [1.55, 0.39]],
    gh: { fb: [1.45, 1.72], ft: [0.72, 0.84], rt: [-2.38, -2.4], rb: [-2.46, -2.48], y: [1.88, 1.905, 1.88], zp: -0.8, wt: 0.79, taper: 0.02, crown: 0.055, back: 'p', side: [[1.45, 0.72, 'p'], [1.33, 0.65, 'g'], [0.42, 0.4, 'p'], [0.3, 0.3, 'p'], [-0.9, -0.9, 'p'], [-2.46, -2.38]] },
    seats: { driver: [0.42, 0.72, 0.52], passenger: [-0.42, 0.72, 0.52] }, dash: [1.6, 1.12, 1.5], floor: [0.33, -2.4, 1.45, 1.6], engine: [0, 0.62, 1.95, 1.4, 0.5, 0.75],
    lines: [[[1.42, 0.4], [1.36, 1.07]], [[0.36, 0.32], [0.36, 1.11]], [[-0.92, 0.32], [-0.92, 1.12]], [[-0.9, 1.0], [-2.3, 1.0]], [[0.74, 1.5], [0.66, 2.2], 1]], handles: [[0.52, 0.96], [0.18, 0.96]], handleC: 'mat', mirror: [0.95, 1.2, 1.2], mirrorC: 'mat',
    front: [[[[0, 0.36], [0.85, 0.38], [0.85, 0.56], [0, 0.54]], 'mat', { n: 6, m: 2 }], [[[0, 0.66], [0.44, 0.67], [0.46, 0.76], [0, 0.76]], 'black', { m: 2 }], [[[0.52, 0.66], [0.94, 0.72], [1.12, 0.92], [0.58, 0.84]], 'house', { n: 6, m: 3, e: 0.006 }], [[[0.6, 0.7], [0.74, 0.715], [0.76, 0.81], [0.62, 0.8]], 'dark', { fine: true, e: 0.01 }]],
    rear: [[[[0, 0.4], [0.95, 0.42], [0.95, 0.54], [0, 0.52]], 'mat', { n: 6, m: 1, e: 0.012 }], [[[0.86, 0.72], [0.96, 0.72], [0.96, 1.1], [0.86, 1.1]], 'red', { m: 3, e: 0.01 }], [[[0, 0.56], [0.004, 0.56], [0.004, 1.12], [0, 1.12]], 'line', { n: 1, m: 3, fine: true }]],
    side: [], plates: [[1, 0.49, 0.024], [-1, 0.6, 0.03]], hl: [[0.68, 0.76, 2.38, 0.2, 0.12]], tl: [[0.88, 0.9, -2.52, 0.1, 0.3]] });

  // a low sports coupe
  add('il_sport', { build: body, pl: 1, L: 4.44, W: 1.93, H: 1.2, wb: 2.62, wr: 0.335, ww: 0.26, tr: 1.66, cols: ['#c8a020', '#8e1420', '#e8eaec', '#101114', '#1a4a9a', '#c85a10', '#3f4a58'], pr: [0.1, 0.6], grime: 0.02, whl: { spokes: 10, rim: '#2b2e33' }, crease: 0.6,
    st: [[-2.2, 0.68, 0.44, 0.83, 0.88], [-2.14, 0.82, 0.33, 0.915, 0.945], [-2.0, 0.9, 0.24, 0.94, 0.965], [-1.6, 0.955, 0.17, 0.935, 0.965], [-1.1, 0.96, 0.14, 0.895], [-0.4, 0.925, 0.13, 0.835], [0.3, 0.92, 0.13, 0.795], [0.95, 0.94, 0.13, 0.785, 0.83], [1.45, 0.945, 0.14, 0.75, 0.795], [1.85, 0.91, 0.16, 0.655, 0.705], [2.06, 0.84, 0.19, 0.57, 0.62], [2.18, 0.735, 0.225, 0.505, 0.55], [2.24, 0.58, 0.28, 0.44, 0.485]],
    arch: [[-1.31, 0.388], [1.31, 0.388]],
    gh: { fb: [0.84, 1.02], ft: [0.0, 0.11], rt: [-0.74, -0.82], rb: [-1.64, -1.78], y: [1.125, 1.155, 1.1], zp: -0.3, wt: 0.52, crown: 0.04, spoiler: 0.0, side: [[0.84, 0.0, 'p'], [0.72, -0.07, 'g'], [-0.52, -0.46, 'b'], [-0.62, -0.53, 'g'], [-0.98, -0.7, 'p'], [-1.64, -0.74]] },
    seats: { driver: [0.37, 0.2, -0.28], passenger: [-0.37, 0.2, -0.28] }, dash: [1.4, 0.8, 0.72], floor: [0.16, -0.9, 0.8, 1.5], engine: [0, 0.55, -1.3, 1.2, 0.4, 0.8],
    lines: [[[0.8, 0.3], [0.74, 0.78]], [[-0.62, 0.62], [-0.56, 0.835]], [[-0.62, 0.62], [-0.5, 0.26]], [[-0.5, 0.2], [0.8, 0.2]], [[0.62, 0.86], [0.5, 1.9], 1]],
    handles: [[-0.36, 0.72]], mirror: [0.9, 0.86, 0.6],
    front: [[[[0, 0.235], [0.36, 0.24], [0.4, 0.34], [0, 0.34]], 'black', { m: 2 }], [[[0.46, 0.25], [1.02, 0.285], [0.96, 0.41], [0.54, 0.375]], 'black', { n: 5, m: 2 }], [[[0.52, 0.5], [1.1, 0.565], [1.26, 0.635], [0.56, 0.548]], 'house', { n: 8, m: 2, e: 0.006 }], [[[0.62, 0.516], [0.78, 0.534], [0.79, 0.563], [0.63, 0.546]], 'dark', { fine: true, e: 0.009 }], [[[0.52, 0.494], [1.08, 0.556], [1.09, 0.566], [0.52, 0.504]], 'drl', { e: 0.009 }], [[[0, 0.2], [1.0, 0.22], [1.0, 0.236], [0, 0.216]], 'mat', dk]],
    rear: [[[[0, 0.27], [0.86, 0.29], [0.8, 0.44], [0, 0.44]], 'black', { m: 2 }], [[[0.24, 0.745], [1.02, 0.735], [1.1, 0.79], [0.22, 0.795]], 'red', { n: 8, m: 2, e: 0.006 }], [[[0, 0.7], [1.02, 0.69], [1.02, 0.7], [0, 0.71]], 'line', { n: 7, fine: true }], [[[0.44, 0.31], [0.62, 0.31], [0.62, 0.39], [0.44, 0.39]], 'silver', { fine: true, e: 0.012 }], [[[0.66, 0.31], [0.78, 0.315], [0.78, 0.385], [0.66, 0.38]], 'dark', { fine: true, e: 0.01 }]],
    side: [[[[-0.92, 0.165], [0.92, 0.165], [0.92, 0.215], [-0.92, 0.215]], 'mat', { n: 5, fine: true, e: 0.004 }]],
    plates: [[1, 0.355, 0.024], [-1, 0.555, 0.022]], hl: [[0.74, 0.56, 2.05, 0.24, 0.05]], tl: [[0.68, 0.765, -2.13, 0.36, 0.05]] });

  // a box lorry
  add('il_truck', { build: lorry, L: 7.2, W: 2.36, H: 3.24, wb: 4.05, wr: 0.44, ww: 0.28, wwR: 0.5, tr: 1.94, cols: ['#e8eaec', '#dfe2e4', '#2a4a7a', '#8e1420'], pr: [0.4, 0.2], grime: 0.5, whl: { spokes: 8, rim: '#8b9095' }, arch: [], seats: { driver: [0.55, 1.18, 2.2], passenger: [-0.55, 1.18, 2.2] }, dash: [1.9, 1.62, 2.98], floor: [0.95, 1.6, 2.98, 2.0], engine: [0, 0.8, 2.6, 1.6, 0.6, 0.9] });
  // the same lorry with a longer box, open at the back: a car goes in (the floor is 1 m up; the ramp is the scene's)
  add('il_hauler', { build: lorry, open: 5.35, L: 9.0, W: 2.5, H: 3.5, wb: 5.2, wr: 0.44, ww: 0.28, wwR: 0.5, tr: 1.94, cols: ['#e8eaec'], pr: [0.4, 0.2], grime: 0.5, whl: { spokes: 8, rim: '#8b9095' }, arch: [], seats: { driver: [0.55, 1.18, 2.2], passenger: [-0.55, 1.18, 2.2] }, dash: [1.9, 1.62, 2.98], floor: [0.95, 1.6, 2.98, 2.0], engine: [0, 0.8, 2.6, 1.6, 0.6, 0.9] });
  // a tractor unit: the lorry's cab on a short frame with the plate a trailer rides on (the trailer is the scene's own)
  add('il_tractor', { build: lorry, unit: -2.75, L: 6.3, W: 2.4, H: 2.9, wb: 3.7, wr: 0.48, ww: 0.3, wwR: 0.56, tr: 1.96, cols: ['#e8eaec', '#8e1420', '#23364a', '#2a4a7a'], pr: [0.4, 0.2], grime: 0.45, whl: { spokes: 8, rim: '#9aa0a6' }, arch: [], seats: { driver: [0.55, 1.18, 2.2], passenger: [-0.55, 1.18, 2.2] }, dash: [1.9, 1.62, 2.98], floor: [0.95, 1.6, 2.98, 2.0], engine: [0, 0.8, 2.6, 1.6, 0.6, 0.9] });
  function lorry(B) {
    const { d, g, gl, L, flat, PAINT, GLASS } = B, GLS = flat ? cls('#05070a', [0.05, 0.6, 0, 0]) : GLASS, zf = 3.42, zb = 1.72, w = 1.08; const paint = () => use(B, 'paint');
    // the cab: a box with a raked face
    const pr = [[0.62, zf - 0.04], [1.5, zf], [2.42, zf - 0.32], [2.52, zf - 0.46], [2.54, zb + 0.1], [2.5, zb], [0.62, zb]], xs = [w - 0.02, w, w - 0.05, w - 0.1, w - 0.1, w - 0.08, w - 0.02];
    paint(); for (let i = 0; i < 6; i++) { const a = pr[i], b = pr[i + 1]; if (i === 1) continue; g.quad([-xs[i], a[0], a[1]], [xs[i], a[0], a[1]], [xs[i + 1], b[0], b[1]], [-xs[i + 1], b[0], b[1]]); }
    { const a = pr[1], b = pr[2], m = 0.09; const q = (x0, x1, k0, k1, c) => { const f = (x, k) => [x * lerp(xs[1], xs[2], k), lerp(a[0], b[0], k), lerp(a[1], b[1], k)], G2 = c === GLS && gl && !flat ? gl : g; G2._c = c.c; G2._m = c.m; G2._g = c.g || 0; G2.quad(f(x0, k0), f(x1, k0), f(x1, k1), f(x0, k1)); }; q(-1 + m, 1 - m, 0.04, 0.94, GLS); const D = cls(BLK, [0.3, 0.2, 0, 0]); q(-1, 1, 0, 0.04, D); q(-1, 1, 0.94, 1, PAINT); q(-1, -1 + m, 0.04, 0.94, PAINT); q(1 - m, 1, 0.04, 0.94, PAINT); }
    both(sx => { const P = (y, z, i) => [sx * i, y, z], Q = (a, b, c, e) => { if (sx > 0) g.quad(b, a, e, c); else g.quad(a, b, c, e); }; paint(); Q(P(0.62, zb, w - 0.02), P(0.62, zf - 0.04, w - 0.02), P(1.5, zf, w), P(1.5, zb, w)); const z1 = zf - 0.32, y1 = 2.42; Q(P(1.5, zf - 0.02, w), P(1.5, zf - 0.02, w), P(y1, z1, w - 0.05), P(y1, z1, w - 0.05));
      const W = (za, zc, c, G2) => { G2._c = c.c; G2._m = c.m; G2._g = c.g || 0; const A = [sx * w, 1.5, za], C = [sx * w, 1.5, zc], t = z => Math.min(z, z1), E = [sx * (w - 0.05), y1, t(zc)], F = [sx * (w - 0.05), y1, t(za)]; if (sx > 0) G2.quad(C, A, F, E); else G2.quad(A, C, E, F); }; W(zf - 0.1, zf, PAINT, g); W(zb + 0.55, zf - 0.1, GLS, gl && !flat ? gl : g); W(zb, zb + 0.55, PAINT, g);
      paint(); g.quad(...(sx > 0 ? [[w - 0.05, y1, zb], [w - 0.1, 2.53, zb + 0.05], [w - 0.1, 2.52, zf - 0.46], [w - 0.05, y1, z1]].reverse() : [[-(w - 0.05), y1, zb], [-(w - 0.1), 2.53, zb + 0.05], [-(w - 0.1), 2.52, zf - 0.46], [-(w - 0.05), y1, z1]])); g._g = 0;
      g.col(BLK).rm(0.6, 0.2).box(sx * (w + 0.17), 1.62, zf - 0.16, 0.16, 0.46, 0.09).tube([[sx * w, 1.75, zf - 0.2], [sx * (w + 0.17), 1.8, zf - 0.16]], 0.018, 4, {}); g.col(HOUS).rm(0.07, 0.75, flat ? 2 : 0.05, 1).box(sx * 0.82, 0.78, zf - 0.02, 0.36, 0.17, 0.04); if (L) lens(L, 0, HEADC, sx * 0.82, 0.865, zf + 0.02, 0.3, 0.14, 1); });
    g.col(PLAS).rm(0.75, 0.1).box(0, 0.42, zf - 0.06, 2.2, 0.3, 0.22).col('#0c0d0e').box(0, 1.12, zf + 0.0, 1.5, 0.24, 0.02); if (L) pool(L, mul3(HEADC, 0.13), zf + 0.4, 13, 1.6);
    g.sign('plate1', [-0.262, 0.5, zf + 0.054], [0.262, 0.5, zf + 0.054], [0.262, 0.612, zf + 0.054], [-0.262, 0.612, zf + 0.054]);
    // a tractor unit: frame, coupling plate, tanks, mudguards, stacks and the wind plate on the roof (d.unit: how far back it reaches)
    if (d.unit) { const zr = d.unit, zc = (1.72 + zr) / 2, Lb = 1.72 - zr, ax = -d.wb / 2; g.col('#141517').rm(0.7, 0.4); both(sx => { g.box(sx * 0.42, 0.66, zc, 0.12, 0.26, Lb); g.box(sx * 0.92, 1.02, ax, 0.58, 0.035, 0.9); g.box(sx * 0.92, 0.74, ax - 0.62, 0.58, 0.26, 0.03, { tz: 0.12 }).box(sx * 0.92, 0.74, ax + 0.62, 0.58, 0.26, 0.03); g.box(sx * 0.92, 0.3, ax - 0.72, 0.56, 0.5, 0.02); });
      g.col('#26282b').rm(0.55, 0.5).box(0, 0.9, ax + 0.1, 1.0, 0.14, 1.0).col('#0c0d0e').rm(0.35, 0.6).box(0, 1.04, ax + 0.1, 0.86, 0.05, 0.9).col('#3a3d41').rm(0.6, 0.4).box(0, 0.93, 0.75, 1.5, 0.05, 1.3);
      g.col('#b9bec4').rm(0.28, 0.85); both(sx => { g.push().tr(sx * 0.86, 0.68, 0.98).rx(-PI / 2).cyl(0, 0, 0, 0.3, 0.3, 0.98, 16, { caps: 'tb' }).pop(); g.tube([[sx * 0.98, 0.9, 1.6], [sx * 0.98, 2.7, 1.6], [sx * 0.98, 2.92, 1.52]], 0.065, 8, {}); });
      use(B, 'paint'); g.quad([-0.92, 2.52, 2.7], [0.92, 2.52, 2.7], [0.86, 3.12, 1.86], [-0.86, 3.12, 1.86]); g.quad([-0.86, 3.12, 1.86], [0.86, 3.12, 1.86], [0.86, 3.08, 1.8], [-0.86, 3.08, 1.8]); both(sx => { const A = [sx * 0.92, 2.52, 2.7], C = [sx * 0.86, 3.12, 1.86], E = [sx * 0.92, 2.52, 1.8]; if (sx > 0) g.quad(A, E, C, C); else g.quad(E, A, C, C); }); g._g = 0;
      g.col('#1b1c1e').rm(0.6, 0.4).box(0, 0.5, zr + 0.08, 2.1, 0.12, 0.1); both(sx => { g.col(RED).rm(0.14, 0.25, flat ? 2 : 0, 1).box(sx * 0.9, 0.62, zr, 0.34, 0.12, 0.05); if (L) lens(L, 1, TAILC, sx * 0.9, 0.68, zr - 0.03, 0.3, 0.1, -1); }); g.col('#ffb040').rm(0.3, 0, 1.5); for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) g.box(x, 2.54, 2.72, 0.1, 0.045, 0.05); if (!flat) seatsGeo(g, d.seats, { dash: d.dash, floor: d.floor }); return; }
    // an open box: floor, walls, roof, a light on its ceiling (d.open: how far back it reaches)
    if (d.open) { const zr = -d.open, zc = (1.5 + zr) / 2, Lb = 1.5 - zr; g.col('#141517').rm(0.7, 0.4); both(sx => { g.box(sx * 0.42, 0.62, zc, 0.12, 0.24, Lb); g.box(sx * 1.0, 0.5, 0.2, 0.08, 0.42, 2.4); }); g.col('#4a4d50').rm(0.8, 0.2).box(0, 0.9, zc, 2.46, 0.1, Lb); g.col('#e9ebec').rm(0.5, 0.1); both(sx => g.box(sx * 1.215, 1.0, zc, 0.05, 2.42, Lb)); g.box(0, 3.4, zc, 2.48, 0.06, Lb).box(0, 1.0, 1.47, 2.4, 2.4, 0.05); g.col('#b9bdc1').rm(0.4, 0.6); both(sx => { g.box(sx * 1.24, 0.9, zr + 0.03, 0.05, 2.56, 0.08); g.box(sx * 1.24, 0.92, zc, 0.03, 0.09, Lb).box(sx * 1.24, 3.38, zc, 0.03, 0.05, Lb); }); g.box(0, 3.4, zr + 0.03, 2.5, 0.08, 0.08);
      g.col('#fff2d8').rm(0.3, 0, 2); for (const z of [0.2, -2.0, -4.2]) g.box(0, 3.33, z, 0.9, 0.03, 0.14); g.col('#1b1c1e').rm(0.6, 0.4).box(0, 0.5, zr + 0.1, 2.2, 0.12, 0.1); both(sx => { g.col(RED).rm(0.14, 0.25, flat ? 2 : 0, 1).box(sx * 1.0, 0.66, zr - 0.01, 0.34, 0.12, 0.05); if (L) lens(L, 1, TAILC, sx * 1.0, 0.72, zr - 0.04, 0.3, 0.1, -1); }); if (!flat) seatsGeo(g, d.seats, { dash: d.dash, floor: d.floor }); return; }
    // the frame and the box behind it
    g.col('#141517').rm(0.7, 0.4); both(sx => { g.box(sx * 0.42, 0.62, -0.6, 0.12, 0.24, 5.4); g.box(sx * 0.98, 0.5, 0.35, 0.08, 0.42, 2.2); g.box(sx * 0.9, 0.95, -2.02, 0.5, 0.03, 1.15); g.box(sx * 0.9, 0.36, -2.62, 0.5, 0.5, 0.02); });
    g.col('#e9ebec').rm(0.5, 0.1).box(0, 0.98, -1.08, 2.34, 2.24, 5.1); g.col('#b9bdc1').rm(0.4, 0.6); both(sx => { for (const z of [-3.63, 1.47]) g.box(sx * 1.17, 0.96, z, 0.04, 2.28, 0.05); g.box(sx * 1.17, 0.94, -1.08, 0.03, 0.09, 5.12).box(sx * 1.17, 3.18, -1.08, 0.03, 0.05, 5.12); });
    if (!flat) { g.col('#6d7276').rm(0.5, 0.6); for (const x of [-0.55, -0.08, 0.08, 0.55]) g.tube([[x, 1.05, -3.65], [x, 3.12, -3.65]], 0.014, 4, {}); g.col('#101112').rm(0.8, 0).box(0, 0.99, -3.637, 0.012, 2.2, 0.01); }
    g.col('#1b1c1e').rm(0.6, 0.4).box(0, 0.46, -3.6, 2.2, 0.12, 0.1); both(sx => { g.col(RED).rm(0.14, 0.25, flat ? 2 : 0, 1).box(sx * 0.92, 0.66, -3.66, 0.34, 0.12, 0.05); if (L) lens(L, 1, TAILC, sx * 0.92, 0.72, -3.69, 0.3, 0.1, -1); });
    g.sign('plate1', [0.262, 0.6, -3.67], [-0.262, 0.6, -3.67], [-0.262, 0.712, -3.67], [0.262, 0.712, -3.67]); if (!flat) seatsGeo(g, d.seats, { dash: d.dash, floor: d.floor });
  }

  // a road motorcycle: slick wheels, a half fairing, clip-on bars (the seat and the bars where the rider's hands and hips already are)
  add('il_bike', { build: moto, bike: true, L: 2.1, W: 0.78, H: 1.2, wb: 1.42, wr: 0.318, ww: 0.13, tr: 0, cols: ['#16181c', '#8a1c1c', '#1a4a9a', '#e8eaec', '#c85a10'], pr: [0.18, 0.45], grime: 0.06, whl: { spokes: 6, rim: '#2c2f34' }, seats: { rider: [0, 0.92, -0.16], driver: [0, 0.92, -0.16] }, engine: [0, 0.28, 0.05, 0.36, 0.4, 0.5] });
  function moto(B) {
    const { d, g, L, out, flat } = B, head = [0, 0.98, 0.42], ax = [0, d.wr, d.wb / 2], rake = Math.atan2(ax[2] - head[2], head[1] - ax[1]), f = flat ? g : K.geo(), P = b => { b._c = B.PAINT.c; b._m = B.PAINT.m; b._g = B.PAINT.g; return b; }, N = b => { b._g = 0; return b; };
    // frame, swing arm, engine, radiator
    g.col('#26282c').rm(0.4, 0.8); both(sx => { g.tube([[sx * 0.05, 0.96, 0.4], [sx * 0.15, 0.8, 0.16], [sx * 0.15, 0.6, -0.16], [sx * 0.12, 0.42, -0.26]], [0.035, 0.045, 0.04, 0.035], 6, {}); g.tube([[sx * 0.11, 0.42, -0.22], [sx * 0.11, d.wr, -d.wb / 2]], [0.04, 0.028], 6, { cap1: true }); g.tube([[sx * 0.09, 0.72, -0.2], [sx * 0.08, 0.86, -0.72]], 0.018, 5, {}); });
    g.col('#3a3d42').rm(0.4, 0.8).box(0, 0.27, 0.04, 0.34, 0.24, 0.42).box(0, 0.5, 0.14, 0.27, 0.2, 0.26).col('#6b7076').rm(0.35, 0.85); both(sx => { g.push().tr(sx * 0.17, 0.4, 0.02).rz(-sx * PI / 2).cyl(0, 0, 0, 0.1, 0.09, 0.04, 14, { caps: 't' }).pop(); }); g.col('#101113').rm(0.6, 0.4).box(0, 0.4, 0.34, 0.32, 0.3, 0.05, { tz: 0.05 });
    // exhaust: four pipes in one silencer
    g.col('#8a7a66').rm(0.3, 0.9); for (const x of [-0.09, -0.03, 0.03, 0.09]) g.tube([[x, 0.6, 0.27], [x, 0.42, 0.36], [x * 0.7, 0.24, 0.2], [0.02, 0.22, -0.05]], 0.02, 5, {}); g.col('#2a2c30').rm(0.35, 0.85).tube([[0.04, 0.22, -0.1], [0.15, 0.28, -0.32], [0.18, 0.46, -0.72]], [0.035, 0.055, 0.058], 10, { cap1: true });
    // tank, seat, tail
    P(g).push().tr(0, 0.88, 0.14).sph(0, 0, 0, 0.155, 0.125, 0.29, 12, 7).pop(); g.box(0, 0.74, 0.12, 0.28, 0.14, 0.44, { t: [0.96, 0.9] }); g.push().tr(0, 0.9, -0.74).sph(0, 0, 0, 0.115, 0.07, 0.22, 10, 6).pop(); both(sx => g.quad(...(sx > 0 ? [[0.15, 0.72, -0.05], [0.11, 0.76, -0.62], [0.1, 0.9, -0.66], [0.15, 0.86, -0.08]] : [[-0.15, 0.72, -0.05], [-0.15, 0.86, -0.08], [-0.1, 0.9, -0.66], [-0.11, 0.76, -0.62]])));
    N(g).col('#101012').rm(0.9, 0).box(0, 0.845, -0.24, 0.27, 0.065, 0.5, { t: [0.8, 0.96] }).box(0, 0.93, -0.58, 0.2, 0.035, 0.24, { t: [0.8, 0.9] }); g.col('#1a1b1e').rm(0.6, 0.3); both(sx => g.tube([[sx * 0.13, 0.42, -0.24], [sx * 0.25, 0.36, -0.08]], 0.013, 5, { cap1: true })); both(sx => g.tube([[sx * 0.05, 0.86, -0.86], [sx * 0.045, 0.74, -0.95], [sx * 0.04, 0.6, -0.97]], 0.012, 5, {})); g.box(0, 0.6, -0.98, 0.2, 0.17, 0.012);
    g.col('#c8a81c').rm(0.6, 0).box(0, 0.62, -0.99, 0.18, 0.13, 0.008);
    // the fairing: two flanks and the nose with its screen and a pair of lamps
    const FP = [[[0.16, 0.86, 0.2], [0.2, 0.62, 0.16], [0.18, 0.4, 0.1], [0.09, 0.28, 0.06]], [[0.17, 0.96, 0.42], [0.22, 0.7, 0.4], [0.19, 0.44, 0.34], [0.08, 0.29, 0.26]], [[0.15, 1.02, 0.6], [0.18, 0.8, 0.62], [0.13, 0.58, 0.5], [0.06, 0.42, 0.4]], [[0.055, 0.98, 0.78], [0.065, 0.86, 0.8], [0.05, 0.76, 0.74], [0.03, 0.66, 0.62]]]; P(g);
    both(sx => g.grid(FP.map(r => r.map(q => [q[0] * sx, q[1], q[2]])), () => B.PAINT, [0, 0, 0], [0, 0, 0], () => [0, 0.7, 0.3])); g.grid([[[-0.055, 0.98, 0.78], [-0.065, 0.86, 0.8], [-0.05, 0.76, 0.74], [-0.03, 0.66, 0.62]], [[0.055, 0.98, 0.78], [0.065, 0.86, 0.8], [0.05, 0.76, 0.74], [0.03, 0.66, 0.62]]], () => B.PAINT, [0, 0, 0], [0], () => [0, 0.7, 0.2]); N(g);
    const SC = [[[0.15, 1.02, 0.6], [0, 1.05, 0.62], [-0.15, 1.02, 0.6]], [[0.13, 1.14, 0.5], [0, 1.2, 0.5], [-0.13, 1.14, 0.5]]], GLS = flat ? cls('#05070a', [0.05, 0.6, 0, 0]) : cls('#0a0c10', [0.06, 0.5, 0, 0]); g.grid(SC, () => GLS, [0, 0], [0], () => [0, 0.9, 0.2]); g.grid([[[0.15, 1.02, 0.6], [0, 1.05, 0.62], [-0.15, 1.02, 0.6]], [[0.055, 0.98, 0.78], [0, 0.985, 0.79], [-0.055, 0.98, 0.78]]], () => B.PAINT, [0, 0], [0], () => [0, 0.7, 0.4]);
    g.col(HOUS).rm(0.07, 0.75, flat ? 2 : 0.05, 1); both(sx => g.quad(...(sx > 0 ? [[0.066, 0.83, 0.792], [0.155, 0.84, 0.645], [0.14, 0.93, 0.655], [0.064, 0.92, 0.795]] : [[-0.155, 0.84, 0.645], [-0.066, 0.83, 0.792], [-0.064, 0.92, 0.795], [-0.14, 0.93, 0.655]])));
    g.col(RED).rm(0.14, 0.25, flat ? 2 : 0, 1).box(0, 0.86, -0.945, 0.16, 0.05, 0.03);
    if (L) { lens(L, 1, TAILC, 0, 0.885, -0.965, 0.14, 0.045, -1); }
    // the fork, turned with the bars
    if (!flat) f.push().rx(rake).tr(-head[0], -head[1], -head[2]);
    f.col('#c9a23a').rm(0.3, 0.9); both(sx => f.tube([[sx * 0.095, d.wr + 0.02, d.wb / 2], [sx * 0.095, 0.72, 0.53]], 0.027, 8, { cap0: true })); f.col('#1c1d20').rm(0.45, 0.8); both(sx => { f.tube([[sx * 0.095, 0.7, 0.54], [sx * 0.095, head[1] + 0.05, head[2] - 0.02]], 0.022, 6, { cap1: true }); f.tube([[sx * 0.09, 1.04, 0.42], [sx * 0.2, 1.09, 0.42], [sx * 0.35, 1.13, 0.36]], 0.013, 5, {}); f.push().tr(sx * 0.055, d.wr, d.wb / 2).rz(-sx * PI / 2).col('#8d9297').cyl(0, 0, 0, 0.14, 0.14, 0.008, 16, { caps: 'bt' }).pop().col('#1c1d20').rm(0.45, 0.8); });
    f.box(0, 0.98, 0.42, 0.24, 0.03, 0.08); f.col('#0c0c0d').rm(0.9, 0); both(sx => { f.tube([[sx * 0.24, 1.103, 0.404], [sx * 0.36, 1.135, 0.352]], 0.019, 6, { cap1: true }); f.col('#1a1b1e').rm(0.5, 0.3); f.tube([[sx * 0.2, 1.1, 0.44], [sx * 0.3, 1.24, 0.5]], 0.008, 4, {}); f.sph(sx * 0.33, 1.26, 0.5, 0.055, 0.035, 0.02, 7, 4); f.col('#0c0c0d').rm(0.9, 0); });
    P(f); f.push().tr(0, d.wr, d.wb / 2); { const Q = []; for (let i = 0; i <= 6; i++) { const t = 0.35 + i * 0.32, r = d.wr + 0.025; Q.push([-0.07, -0.045, 0, 0.045, 0.07].map((x, k) => [x, Math.sin(t) * (r - (k === 0 || k === 4 ? 0.05 : 0)), Math.cos(t) * (r - (k === 0 || k === 4 ? 0.05 : 0))])); } f.grid(Q, () => B.PAINT, [0, 0, 0, 0], Q.map(() => 0), () => [0, 0, 0]); } f.pop(); N(f);
    if (L) { const LL = flat ? L : K.geo(); if (!flat) LL.push().rx(rake).tr(-head[0], -head[1], -head[2]); both(sx => lens(LL, 0, HEADC, sx * 0.1, 0.88, 0.77, 0.09, 0.08, 1)); pool(LL, mul3(HEADC, 0.11), 1.2, 11, 0.8); if (!flat) { LL.pop(); out.forkLamps = LL.build(); } }
    if (!flat) { f.pop(); out.fork = f.build(); out.tris += f.tris; out.head = head; out.rake = rake; out.axle = ax; }
  }

  K.ilShape = kind => { const d = K.ilRow[kind]; return d && d.st ? shape(d) : null; };
  K.ilStrip = function (T, kind, za, zb, y0, y1, e, sx) {
    const S = K.ilShape(kind); if (!S) return null; const n = 14, m = 3, p = [], u = [], nn = [], ix = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const z = lerp(za, zb, i / n), y = lerp(y0, y1, j / m), x = S.xAt(z, y), dz = (S.xAt(z + 0.02, y) - S.xAt(z - 0.02, y)) / 0.04, dy = (S.xAt(z, y + 0.02) - S.xAt(z, y - 0.02)) / 0.04, l = hyp(1, dy, dz); p.push(sx * (x + e / l), y - dy / l * e, z - dz / l * e); nn.push(sx / l, -dy / l, -dz / l); u.push(sx > 0 ? 1 - i / n : i / n, j / m); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 2, q = a + n + 1; if (sx > 0) ix.push(b, a, q, b, q, c); else ix.push(a, b, c, a, c, q); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
  };
})();
