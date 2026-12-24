/* HIL.G — the Israel map, the geometry half: what a chunk of the world is made of, as plain arrays (no three.js here, so
   it can be checked without a browser). Everything is cut from the data of il.js at its true place and size.

   A mesh builder (MB) holds interleaved vertices  x y z  nx ny nz  u v  r g b  (11 floats; colours are linear and may
   pass 1: road paint) and a triangle index. x and z are LOCAL to the chunk's corner (ox, oz); y is metres above the sea.

   G.terrain(ox, oz, cell, n, lod) -> { pos, nrm, spl (4 weights a vertex: scrub, grass, rock, paved), col, idx }
   G.roads(ox, oz, size, lod)      -> { road: MB, pave: MB | null }     lod 0 = lanes, kerbs, pavements, crossings, decks
   G.buildings(ox, oz, size, lod)  -> { wall: MB }                      lod 0 = fronts by floor, roofs with their plant
   G.trees(ox, oz, size, step)     -> Float32Array of  x y z kind scale turn tint  (7 a tree)
   G.KINDS (trees), G.ROW (the rows of the wall picture)                                                               */
(function () {
  'use strict';
  const HIL = window.HIL, D = HIL.D, FL = HIL.FL, hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const G = HIL.G = {}, STR = G.STRIDE = 11;
  // xn: extra floats a vertex (the far buildings carry their middle, so a whole building can be hidden at once)
  function MB(xn) { this.xn = xn || 0; this.st = STR + this.xn; this.xv = [0, 0]; this.v = new Float32Array(this.st * 1024); this.nv = 0; this.i = new Uint32Array(6144); this.ni = 0; }
  MB.prototype = {
    vert(x, y, z, nx, ny, nz, u, v, r, g, b) { const st = this.st; if ((this.nv + 1) * st > this.v.length) { const a = new Float32Array(this.v.length * 2); a.set(this.v); this.v = a; } const o = this.nv * st, a = this.v; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = nx; a[o + 4] = ny; a[o + 5] = nz; a[o + 6] = u; a[o + 7] = v; a[o + 8] = r; a[o + 9] = g; a[o + 10] = b; if (this.xn) { a[o + 11] = this.xv[0]; a[o + 12] = this.xv[1]; } return this.nv++; },
    tri(a, b, c) { if (this.ni + 3 > this.i.length) { const n = new Uint32Array(this.i.length * 2); n.set(this.i); this.i = n; } this.i[this.ni++] = a; this.i[this.ni++] = b; this.i[this.ni++] = c; },
    done() { return { v: this.v.slice(0, this.nv * this.st), i: this.nv > 65535 ? this.i.slice(0, this.ni) : new Uint16Array(this.i.subarray(0, this.ni)), nv: this.nv, ni: this.ni }; }
  };
  G.MB = MB;
  const rnd = G.rnd = (i, j, k) => { let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(k | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // a flat-ish quad seen from above (corners in order round it; either winding): the front is turned up, uv = map metres
  let UX = 0, UZ = 0;
  function upQuad(mb, x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, r, g, b) {
    let nx = (y1 - y0) * (z2 - z0) - (z1 - z0) * (y2 - y0), ny = (z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0), nz = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0); const flip = ny < 0, l = (flip ? -1 : 1) / (hyp(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    const a = mb.vert(x0, y0, z0, nx, ny, nz, x0 + UX, z0 + UZ, r, g, b), c = mb.vert(x1, y1, z1, nx, ny, nz, x1 + UX, z1 + UZ, r, g, b), d = mb.vert(x2, y2, z2, nx, ny, nz, x2 + UX, z2 + UZ, r, g, b), e = mb.vert(x3, y3, z3, nx, ny, nz, x3 + UX, z3 + UZ, r, g, b);
    if (flip) { mb.tri(a, d, c); mb.tri(a, e, d); } else { mb.tri(a, c, d); mb.tri(a, d, e); }
  }
  // a standing quad from (x0, z0) to (x1, z1) between the heights lo and hi at each end, facing (nx, nz); two = both sides
  function wallQuad(mb, x0, z0, lo0, hi0, x1, z1, lo1, hi1, nx, nz, u0, u1, v0, v1, r, g, b, two) {
    const a = mb.vert(x0, lo0, z0, nx, 0, nz, u0, v0, r, g, b), c = mb.vert(x1, lo1, z1, nx, 0, nz, u1, v0, r, g, b), d = mb.vert(x1, hi1, z1, nx, 0, nz, u1, v1, r, g, b), e = mb.vert(x0, hi0, z0, nx, 0, nz, u0, v1, r, g, b);
    // the front must face (nx, nz): (c - a) x (e - a) = (dx, 0, dz) x (0, 1, 0) = (-dz, 0, dx)
    const f = -(z1 - z0) * nx + (x1 - x0) * nz >= 0; if (f || two) { mb.tri(a, c, d); mb.tri(a, d, e); } if (!f || two) { mb.tri(a, d, c); mb.tri(a, e, d); }
  }
  G.upQuad = upQuad; G.wallQuad = wallQuad; G.uv = (x, z) => { UX = x; UZ = z; };

  /* ---------------------------------------------------------------- terrain */
  const SPL = [[0.5, 0.4, 0.1, 0], [0, 1, 0, 0], [0.2, 0.8, 0, 0], [0.8, 0, 0.2, 0], [0.7, 0.3, 0, 0], [0.15, 0.6, 0.25, 0], [0.1, 0.25, 0, 0.65], [0, 0, 0.2, 0.8], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0.7, 0.3], [0, 0, 0, 1], [0, 0.5, 0.5, 0], [0, 1, 0, 0]];
  const TINT = [1, 1, 1, 1, 0.74, 0.95, 1, 1, 0.9, 0.9, 1.25, 0.95, 1.05, 1, 1, 0.95];
  // lod 0: the 128 m tile of il.js (4 m cells, the very numbers the wheels stand on); lod 1: 16 m cells, the same carving, the woods
  // raised to their crowns. One extra ring is worked out for the normals; a skirt hangs from the rim to hide the seams.
  G.terrain = function (ox, oz, cell, n, lod) {
    const m = n + 2, hh = new Float32Array(m * m), wt = lod ? new Float32Array(m * m) : null;
    if (lod) HIL.carve(ox - cell, oz - cell, cell, m, hh, 8, wt);
    else { const t = HIL.tile(Math.round(ox / HIL.TS), Math.round(oz / HIL.TS)).h; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) hh[j * m + i] = (i > 0 && j > 0 && i <= n && j <= n) ? t[(j - 1) * n + i - 1] : HIL.terrainH(ox + (i - 1) * cell, oz + (j - 1) * cell); }
    const skirt = lod ? 26 : 3.2, nv = n * n + 4 * n, pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), spl = new Uint8Array(nv * 4), col = new Uint8Array(nv * 3), idx = new (nv > 65535 ? Uint32Array : Uint16Array)((n - 1) * (n - 1) * 6 + 4 * (n - 1) * 6);
    const air = HIL.region(ox + (n - 1) * cell / 2, oz + (n - 1) * cell / 2) === 'airport'; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, o = (j + 1) * m + i + 1, x = ox + i * cell, z = oz + j * cell; let lc = HIL.landAt(x, z); const apt = air && lc === 6 && hyp(x + 12000, z - 43800) < 1100; if (apt) lc = 13; let y = hh[o], tint = apt ? 0.42 : TINT[lc];   // (the airport's car parks and yards: asphalt)
      if (lod && (lc === 4 || lc === 5) && wt[o] < 0.02) { y += (lc === 4 ? 5.5 : 2.2) * (0.6 + 0.8 * rnd(Math.round(x / cell), Math.round(z / cell), 7)); tint *= lc === 4 ? 0.8 : 0.9; }
      pos[k * 3] = i * cell; pos[k * 3 + 1] = y; pos[k * 3 + 2] = j * cell;
      const gx = hh[o + 1] - hh[o - 1], gz = hh[o + m] - hh[o - m], l = 1 / hyp(gx, 2 * cell, gz); nrm[k * 3] = -gx * l; nrm[k * 3 + 1] = 2 * cell * l; nrm[k * 3 + 2] = -gz * l;
      const s = SPL[lc], dry = 255 * (1 - HIL.wetK(x, z)); spl[k * 4] = s[0] * dry; spl[k * 4 + 1] = s[1] * dry; spl[k * 4 + 2] = s[2] * dry; spl[k * 4 + 3] = s[3] * dry;   // no weight at all = water
     
      const c = Math.min(255, 200 * tint * (0.94 + 0.12 * rnd(Math.round(x / 4), Math.round(z / 4), 3))); col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = c; }
    let q = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const o = j * n + i; idx[q++] = o; idx[q++] = o + n; idx[q++] = o + 1; idx[q++] = o + n + 1; idx[q++] = o + 1; idx[q++] = o + n; }
    // the skirt: a copy of each rim vertex, lower
    let k = n * n; const rim = (src, a, b, out) => { for (let s = 0; s < n; s++) { const v = src(s), o = (k + s) * 3; pos[o] = pos[v * 3]; pos[o + 1] = pos[v * 3 + 1] - skirt; pos[o + 2] = pos[v * 3 + 2]; nrm[o] = nrm[v * 3]; nrm[o + 1] = nrm[v * 3 + 1]; nrm[o + 2] = nrm[v * 3 + 2]; for (let c = 0; c < 4; c++) spl[(k + s) * 4 + c] = spl[v * 4 + c]; for (let c = 0; c < 3; c++) col[(k + s) * 3 + c] = col[v * 3 + c]; }
      for (let s = 0; s < n - 1; s++) { const v0 = src(s), v1 = src(s + 1), s0 = k + s, s1 = k + s + 1; if (out) { idx[q++] = v0; idx[q++] = v1; idx[q++] = s0; idx[q++] = v1; idx[q++] = s1; idx[q++] = s0; } else { idx[q++] = v0; idx[q++] = s0; idx[q++] = v1; idx[q++] = v1; idx[q++] = s0; idx[q++] = s1; } } k += n; };
    rim(s => s, 0, 0, true); rim(s => (n - 1) * n + s, 0, 0, false); rim(s => s * n, 0, 0, false); rim(s => s * n + n - 1, 0, 0, true);
    return { pos, nrm, spl, col, idx, nv };
  };

  /* ---------------------------------------------------------------- roads */
  const TONE = [0.6, 0.64, 0.68, 0.72, 0.77, 0.83, 0.9, 0.86], WHITE = [2.82, 2.82, 2.78], YELLOW = [2.85, 2.62, 2.08], KERB = [2.6, 2.59, 2.56], RED = [2.72, 2.12, 2.1], BLUE = [2.12, 2.3, 2.78], BLACK = [2.06, 2.06, 2.06], GREEN = [2.078, 2.112, 2.036], PAVE = [1, 0.98, 0.94];
  const preps = new Map(), corners = new Map();
  // the height of edge e at s metres from its start
  function yAt(e, s) { const R = D.R, px = R.px, a = R.p0[e], n = R.pn[e]; let acc = 0; for (let i = 0; i < n - 1; i++) { const o = (a + i) * 3, l = hyp(px[o + 3] - px[o], px[o + 5] - px[o + 2]); if (s <= acc + l || i === n - 2) { const t = l > 1e-6 ? clamp((s - acc) / l, 0, 1) : 0; return px[o + 1] + (px[o + 4] - px[o + 1]) * t; } acc += l; } return px[a * 3 + 1]; }
  // the pavement of edge e on its right (+1) or left (-1) side: none on the island side of a roundabout
  function swSide(e, side) { const R = D.R, sw = R.sw[e] * 0.1; if (!sw || !R.rbi[e]) return sw; const a = R.p0[e] + ((R.pn[e] - 1) >> 1), o = a * 3, px = R.px, dx = px[o + 3] - px[o], dz = px[o + 5] - px[o + 2], c = (R.rbi[e] - 1) * 4, out = (-dz) * (px[o] - R.rb[c]) + dx * (px[o + 2] - R.rb[c + 2]) > 0 ? 1 : -1; return side === out ? sw : 0; }
  // a junction: where each road's pavements end (measured from the node) and the paved corners between neighbours
  function corner(n) {
    let c = corners.get(n); if (c) return c; if (corners.size > 8000) corners.clear();
    const R = D.R, px = R.px, k0 = R.as[n], m = R.as[n + 1] - k0, nx = R.nx[n * 3], nz = R.nx[n * 3 + 2], ends = [];
    c = { tp: new Float32Array(m), tm: new Float32Array(m), patches: [], deg: 0, maxHW: 0, top: 9 }; corners.set(n, c);
    for (let k = 0; k < m; k++) { const ed = R.ae[k0 + k], e = ed >> 1, rev = ed & 1; if (R.cls[e] > 8) continue; const a = R.p0[e], cnt = R.pn[e]; let dx = 0, dz = 0;
      for (let s = 1; s < cnt; s++) { const q = rev ? a + cnt - 1 - s : a + s; dx = px[q * 3] - nx; dz = px[q * 3 + 2] - nz; if (dx * dx + dz * dz > 2.25) break; }
      const l = hyp(dx, dz); if (l < 1e-3) continue; const hw = R.w[e] * 0.125; if (hw > c.maxHW) c.maxHW = hw; if (R.cls[e] < c.top) c.top = R.cls[e];
      ends.push({ k, e, rev, ax: dx / l, az: dz / l, ang: Math.atan2(dz, dx), hw, swP: swSide(e, rev ? -1 : 1), swM: swSide(e, rev ? 1 : -1), len: R.len[e] }); }
    ends.sort((p, q) => p.ang - q.ang); c.deg = ends.length; c.ends = ends;
    if (ends.length >= 2) for (let q = 0; q < ends.length; q++) {
      const A = ends[q], B = ends[(q + 1) % ends.length]; let dA = B.ang - A.ang; if (dA <= 1e-6) dA += 2 * PI; if (dA > 2.97) continue;
      const cr = A.ax * B.az - A.az * B.ax, capA = Math.min(30, A.len * 0.48), capB = Math.min(30, B.len * 0.48);
      if (cr < 0.15) { if (A.swP) c.tp[A.k] = Math.min(capA, 9); if (B.swM) c.tm[B.k] = Math.min(capB, 9); continue; }
      const pAx = -A.az, pAz = A.ax, pBx = -B.az, pBz = B.ax, det = -cr;
      const solve = (oA, oB) => { const rx = -pBx * oB - pAx * oA, rz = -pBz * oB - pAz * oA; return [(rx * -B.az + B.ax * rz) / det, (A.ax * rz - A.az * rx) / det]; };
      const sc = solve(A.hw, B.hw);
      if (A.swP > 0 && B.swM > 0) { const so = solve(A.hw + A.swP, B.hw + B.swM);
        if (so[0] > 0 && so[1] > 0 && so[0] < capA && so[1] < capB) { c.tp[A.k] = so[0]; c.tm[B.k] = so[1];
          const yA = yAt(A.e, A.rev ? A.len - so[0] : so[0]), yB = yAt(B.e, B.rev ? B.len - so[1] : so[1]), yC = (yAt(A.e, A.rev ? A.len - Math.max(0, sc[0]) : Math.max(0, sc[0])) + yAt(B.e, B.rev ? B.len - Math.max(0, sc[1]) : Math.max(0, sc[1]))) / 2;
          c.patches.push([nx + A.ax * sc[0] + pAx * A.hw, yC, nz + A.az * sc[0] + pAz * A.hw, nx + A.ax * so[0] + pAx * A.hw, yA, nz + A.az * so[0] + pAz * A.hw, nx + A.ax * so[0] + pAx * (A.hw + A.swP), (yA + yB) / 2, nz + A.az * so[0] + pAz * (A.hw + A.swP), nx + B.ax * so[1] - pBx * B.hw, yB, nz + B.az * so[1] - pBz * B.hw]); }
        else { c.tp[A.k] = Math.min(capA, B.hw + B.swM + 0.5); c.tm[B.k] = Math.min(capB, A.hw + A.swP + 0.5); } }
      else if (A.swP > 0) c.tp[A.k] = clamp(Math.max(sc[0], solve(A.hw + A.swP, B.hw)[0]) + 0.15, 0, capA);
      else if (B.swM > 0) c.tm[B.k] = clamp(Math.max(sc[1], solve(A.hw, B.hw + B.swM)[1]) + 0.15, 0, capB);
    }
    return c;
  }
  G.corner = corner;
  function prep(e) {
    let P = preps.get(e); if (P) return P; if (preps.size > 5000) preps.clear();
    const R = D.R, a = R.p0[e], n = R.pn[e], px = R.px, S = new Float32Array(n), mx = new Float32Array(n), mz = new Float32Array(n), cls = R.cls[e], fl = R.fl[e], hw = R.w[e] * 0.125;
    for (let i = 1; i < n; i++) S[i] = S[i - 1] + hyp(px[(a + i) * 3] - px[(a + i - 1) * 3], px[(a + i) * 3 + 2] - px[(a + i - 1) * 3 + 2]);
    for (let i = 0; i < n; i++) { let ax = 0, az = 0, bx = 0, bz = 0;
      if (i > 0) { const dx = px[(a + i) * 3] - px[(a + i - 1) * 3], dz = px[(a + i) * 3 + 2] - px[(a + i - 1) * 3 + 2], l = hyp(dx, dz) || 1; ax = -dz / l; az = dx / l; }
      if (i < n - 1) { const dx = px[(a + i + 1) * 3] - px[(a + i) * 3], dz = px[(a + i + 1) * 3 + 2] - px[(a + i) * 3 + 2], l = hyp(dx, dz) || 1; bx = -dz / l; bz = dx / l; }
      if (i === 0) { ax = bx; az = bz; } if (i === n - 1) { bx = ax; bz = az; }
      let sx = ax + bx, sz = az + bz, l = hyp(sx, sz); if (l < 0.3) { sx = ax; sz = az; l = 1; } sx /= l; sz /= l; const k = 1 / Math.max(0.45, sx * ax + sz * az); mx[i] = sx * k; mz[i] = sz * k; }
    const len = S[n - 1], na = R.ea[e], nb = R.eb[e], ca = corner(na), cb = corner(nb), swR = swSide(e, 1), swL = swSide(e, -1);
    P = { e, a, n, S, mx, mz, len, cls, fl, hw, swR, swL, t0p: 0, t0m: 0, t1p: 0, t1m: 0, lines: [], rb: R.rbi[e] > 0, bridge: !!(fl & FL.bridge), tone: cls <= 7 ? TONE[cls] * (0.96 + 0.08 * rnd(e, 3, 1)) : 1, dy: (8 - Math.min(8, cls)) * 0.004 };
    for (let k = R.as[na]; k < R.as[na + 1]; k++) if (R.ae[k] === e * 2) { P.t0p = ca.tp[k - R.as[na]]; P.t0m = ca.tm[k - R.as[na]]; }
    for (let k = R.as[nb]; k < R.as[nb + 1]; k++) if (R.ae[k] === e * 2 + 1) { P.t1m = cb.tp[k - R.as[nb]]; P.t1p = cb.tm[k - R.as[nb]]; }
    // where the paint stops before a junction, and what paint there is
    P.stop0 = ca.deg >= 3 ? Math.min(len * 0.4, ca.maxHW + 1.2) : 0; P.stop1 = cb.deg >= 3 ? Math.min(len * 0.4, cb.maxHW + 1.2) : 0;
    const one = fl & (FL.fwd | FL.back), built = (swR || swL) > 0, L = P.lines, w = hw * 2, ln = R.ln[e];
    if (!P.rb && cls <= 7 && !(fl & FL.unpaved)) {
      if (fl & FL.link) { if (cls <= 2) { L.push([-(hw - 0.3), 0.15, 0, 0, 1], [hw - 0.3, 0.15, 0, 0, 1]); } }
      else if (one) { const lanes = Math.max(1, ln || Math.round(w / 3.5)); for (let k = 1; k < lanes; k++) L.push([-hw + k * w / lanes, 0.13, cls <= 1 ? 6 : 3, cls <= 1 ? 12 : 6, 0]); if (cls <= 2 || (cls === 3 && !built)) L.push([-(hw - 0.3), 0.15, 0, 0, 1], [hw - 0.3, 0.15, 0, 0, 1]); }
      else { const lanes = Math.max(2, ln || Math.round(w / 3.3));
        if (cls <= 2) L.push([-0.14, 0.12, 0, 0, 0], [0.14, 0.12, 0, 0, 0]); else if (cls === 3) L.push([0, 0.13, 0, 0, 0]); else if (cls === 4 || (cls === 5 && w >= 6.4 && built)) L.push([0, 0.12, 3, cls === 4 ? 6 : 9, 0]);
        if (lanes >= 4) L.push([-hw / 2, 0.12, 3, 6, 0], [hw / 2, 0.12, 3, 6, 0]);
        if (cls <= 3 && !built) L.push([-(hw - 0.25), 0.14, 0, 0, 1], [hw - 0.25, 0.14, 0, 0, 1]); } }
    P.zeb0 = built && cls >= 2 && cls <= 5 && ca.deg >= 3 && len > 26 && !P.rb; P.zeb1 = built && cls >= 2 && cls <= 5 && cb.deg >= 3 && len > 26 && !P.rb;
    P.red0 = ca.deg >= 3 && cls <= 5; P.red1 = cb.deg >= 3 && cls <= 5; P.blue = cls === 4 && built && rnd(e, 9, 4) < 0.45;
    P.rail = cls <= 1 && one && !(fl & FL.link); preps.set(e, P); return P;
  }
  G.prep = prep;
  const _a = [0, 0, 0], _b = [0, 0, 0], _c = [0, 0, 0], _d = [0, 0, 0];
  function lat(P, i, t, o, out, ox, oz) { const px = D.R.px, a3 = (P.a + i) * 3, x0 = px[a3] + P.mx[i] * o, z0 = px[a3 + 2] + P.mz[i] * o, x1 = px[a3 + 3] + P.mx[i + 1] * o, z1 = px[a3 + 5] + P.mz[i + 1] * o; out[0] = x0 + (x1 - x0) * t - ox; out[1] = px[a3 + 1] + (px[a3 + 4] - px[a3 + 1]) * t; out[2] = z0 + (z1 - z0) * t - oz; }
  function band(mb, P, i, t0, t1, oA, oB, dy, col, k, ox, oz) { lat(P, i, t0, oA, _a, ox, oz); lat(P, i, t0, oB, _b, ox, oz); lat(P, i, t1, oB, _c, ox, oz); lat(P, i, t1, oA, _d, ox, oz); upQuad(mb, _a[0], _a[1] + dy, _a[2], _b[0], _b[1] + dy, _b[2], _c[0], _c[1] + dy, _c[2], _d[0], _d[1] + dy, _d[2], col[0] * k, col[1] * k, col[2] * k); }
  // a standing strip along the offset o from height dy0 to dy1, facing the side `face` (+1 = towards +o)
  function side(mb, P, i, t0, t1, o, dy0, dy1, face, col, k, ox, oz, two) { lat(P, i, t0, o, _a, ox, oz); lat(P, i, t1, o, _b, ox, oz); const nx = P.mx[i] * face, nz = P.mz[i] * face, l = 1 / (hyp(nx, nz) || 1); wallQuad(mb, _a[0], _a[2], _a[1] + dy0, _a[1] + dy1, _b[0], _b[2], _b[1] + dy0, _b[1] + dy1, nx * l, nz * l, _a[0] + UX, _b[0] + UX, _a[2] + UZ, _b[2] + UZ, col[0] * k, col[1] * k, col[2] * k, two); }
  G.roads = function (ox, oz, size, lod) {
    const R = D.R, Gd = R.G, px = R.px, pe = R.pe, road = new MB(), pave = lod ? null : new MB(), x1 = ox + size, z1 = oz + size, nodes = [];
    G.uv(ox % 20, oz % 20);
    const q = ++R.q, i0 = clamp(Math.floor((ox - Gd.x0) / Gd.s), 0, Gd.nx - 1), i1 = clamp(Math.floor((x1 - Gd.x0) / Gd.s), 0, Gd.nx - 1), j0 = clamp(Math.floor((oz - Gd.z0) / Gd.s), 0, Gd.nz - 1), j1 = clamp(Math.floor((z1 - Gd.z0) / Gd.s), 0, Gd.nz - 1), segs = [];
    for (let cj = j0; cj <= j1; cj++) for (let ci = i0; ci <= i1; ci++) { const c = cj * Gd.nx + ci; for (let s = Gd.st[c]; s < Gd.st[c + 1]; s++) { const p = Gd.it[s]; if (R.stamp[p] === q) continue; R.stamp[p] = q; segs.push(p); } }
    for (const p of segs) { const e = pe[p], cls = R.cls[e]; if (lod && cls > 7) continue; if (cls > 8 && HIL.marks && HIL.marks.hide(e)) continue;
      // the part of the centre line inside this chunk
      const o = p * 3, ax = px[o], az = px[o + 2], dx = px[o + 3] - ax, dz = px[o + 5] - az; let t0 = 0, t1 = 1, ok = true;
      const clip = (pp, qq) => { if (Math.abs(pp) < 1e-9) { if (qq < 0) ok = false; return; } const r = qq / pp; if (pp < 0) { if (r > t1) ok = false; else if (r > t0) t0 = r; } else { if (r < t0) ok = false; else if (r < t1) t1 = r; } };
      clip(-dx, ax - ox); if (ok) clip(dx, x1 - ax); if (ok) clip(-dz, az - oz); if (ok) clip(dz, z1 - az); if (!ok || t1 - t0 < 1e-6) continue;
      const P = prep(e), i = p - P.a, sl = P.S[i + 1] - P.S[i], s0 = P.S[i] + t0 * sl, s1 = P.S[i] + t1 * sl, hw = P.hw, tt = s => clamp((s - P.S[i]) / (sl || 1), -0.5, 1.5);
      if (i === 0 && t0 === 0) nodes.push(R.ea[e]); if (i === P.n - 2 && t1 === 1) nodes.push(R.eb[e]);
      if (cls > 8) { if (!lod) { if (P.pc === undefined) { const lc = HIL.landAt(px[(R.p0[e] + (R.pn[e] >> 1)) * 3], px[(R.p0[e] + (R.pn[e] >> 1)) * 3 + 2]); P.pc = (lc === 6 || lc === 7 || lc === 11 || lc === 13 || lc === 14 || lc === 15) && !(P.fl & FL.unpaved) ? [2.47, 2.46, 2.43] : [2.4, 2.34, 2.24]; } band(road, P, i, t0, t1, -hw, hw, 0.03, P.pc, 1, ox, oz); } continue; }
      const dy = P.dy - (lod ? 0.05 : 0), k = P.tone, tone = (P.fl & FL.unpaved) || cls === 8 ? [2.42, 2.34, 2.22] : [1, 1, 1];
      band(road, P, i, t0, t1, -hw, hw, dy, tone, (P.fl & FL.unpaved) || cls === 8 ? 1 : k, ox, oz);
      const walls = (f, fn, gap) => { const l = sl || 1; let u = t0; for (const w of HIL.wallAlong(p, f)) { const a = Math.max(t0, w[0] / l), b = Math.min(t1, w[1] / l > 0.999 ? 1 : w[1] / l); if (b - a < 1e-4) continue; if (gap && a > u + 1e-4) gap(u, a); fn(a, b); u = b; } if (gap && t1 > u + 1e-4) gap(u, t1); };
      if (P.bridge) { for (const f of [-1, 1]) walls(f, (a, b) => side(road, P, i, a, b, f * (hw + 0.2), -0.9, 0.95, f, [2.55, 2.55, 2.52], 1, ox, oz, true), (a, b) => side(road, P, i, a, b, f * (hw + 0.2), -0.9, -0.03, f, [2.55, 2.55, 2.52], 1, ox, oz, true));
        lat(P, i, t0, -hw - 0.2, _a, ox, oz); lat(P, i, t0, hw + 0.2, _b, ox, oz); lat(P, i, t1, hw + 0.2, _c, ox, oz); lat(P, i, t1, -hw - 0.2, _d, ox, oz);
        upQuad(road, _d[0], _d[1] - 0.9, _d[2], _c[0], _c[1] - 0.9, _c[2], _b[0], _b[1] - 0.9, _b[2], _a[0], _a[1] - 0.9, _a[2], 2.35, 2.35, 2.33); const nn = road.nv - 4; for (let u = 0; u < 4; u++) road.v[(nn + u) * STR + 4] *= -1; const ii = road.ni - 6; for (let u = 0; u < 6; u += 3) { const sw = road.i[ii + u + 1]; road.i[ii + u + 1] = road.i[ii + u + 2]; road.i[ii + u + 2] = sw; }
        // the piers: every 24 m, where the deck is clear of the ground and no road runs under it
        if (!lod) for (let s = Math.ceil(s0 / 24) * 24; s < s1; s += 24) { lat(P, i, tt(s), 0, _a, 0, 0); const gy = HIL.terrainH(_a[0], _a[2]), under = HIL.roadAt(_a[0], _a[2], gy + 1, 3, true); if (_a[1] - gy < 2.6 || under) continue; const r = 0.7;
            for (const f of [[1, 0], [-1, 0], [0, 1], [0, -1]]) wallQuad(road, _a[0] - ox + (f[0] - f[1]) * r, _a[2] - oz + (f[1] + f[0]) * r, gy - 1, _a[1] - 0.9, _a[0] - ox + (f[0] + f[1]) * r, _a[2] - oz + (f[1] - f[0]) * r, gy - 1, _a[1] - 0.9, f[0], f[1], 0, 1.4, gy, _a[1], 2.5, 2.5, 2.47, false); } }
      if (lod) continue;
      // the edge line, the kerb and the pavement stop where another road runs into this one
      const free = (f, a, b, fn) => { const k = sl || 1; for (const w of HIL.wallAlong(p, f, 1)) { const u = Math.max(a, w[0] < 0.01 ? a : P.S[i] + w[0]), v = Math.min(b, w[1] > k - 0.01 ? b : P.S[i] + w[1]); if (v > u + 0.02) fn(u, v); } };
      // the paint
      const m0 = Math.max(s0, P.stop0), m1 = Math.min(s1, P.len - P.stop1);
      if (m1 > m0) for (const L of P.lines) { const col = L[4] ? YELLOW : WHITE; if (!L[2]) { const ln = (u, v) => band(road, P, i, tt(u), tt(v), L[0] - L[1] / 2, L[0] + L[1] / 2, dy + 0.018, col, 1, ox, oz); if (Math.abs(L[0]) > hw - 1.2) free(L[0] > 0 ? 1 : -1, m0, m1, ln); else ln(m0, m1); continue; }
        const per = L[2] + L[3]; for (let d = Math.floor(m0 / per) * per; d < m1; d += per) { const a = Math.max(d, m0), b = Math.min(d + L[2], m1); if (b > a + 0.05) band(road, P, i, tt(a), tt(b), L[0] - L[1] / 2, L[0] + L[1] / 2, dy + 0.018, col, 1, ox, oz); } }
      // a crossing before a junction
      for (const z of [P.zeb0 ? P.stop0 + 0.8 : -1, P.zeb1 ? P.len - P.stop1 - 3.8 : -1]) if (z >= 0 && z >= s0 && z < s1) for (let u = -hw + 0.45; u + 0.5 <= hw - 0.4; u += 1) band(road, P, i, tt(z), tt(z + 3), u, u + 0.5, dy + 0.02, WHITE, 1, ox, oz);
      // the kerb and the pavement of each side
      for (const f of [1, -1]) { const sw = f > 0 ? P.swR : P.swL; if (!sw) continue; const a0 = Math.max(s0, f > 0 ? P.t0p : P.t0m), b0 = Math.min(s1, P.len - (f > 0 ? P.t1p : P.t1m)); if (b0 <= a0 + 0.02) continue; free(f, a0, b0, (a, b) => {
        const kerb = (u0, u1, col) => { side(road, P, i, tt(u0), tt(u1), f * hw, dy - 0.02, 0.15, -f, col, 1, ox, oz, false); band(road, P, i, tt(u0), tt(u1), f * hw, f * (hw + 0.16), 0.15, col, 1, ox, oz); };
        const r0 = P.red0 ? (f > 0 ? P.t0p : P.t0m) + 9 : -1, r1 = P.red1 ? P.len - (f > 0 ? P.t1p : P.t1m) - 9 : 1e9;
        for (let u = a; u < b - 1e-3;) { const painted = u < r0 || u >= r1 || P.blue; if (!painted) { const v = Math.min(b, r1 > u ? r1 : b); kerb(u, v, KERB); u = v; } else { const v = Math.min(b, Math.floor(u + 1 + 1e-6)), odd = Math.floor(u) & 1; kerb(u, v, odd ? KERB : (u < r0 || u >= r1) ? RED : BLUE); u = v; } }
        band(pave, P, i, tt(a), tt(b), f * (hw + 0.16), f * (hw + sw), 0.15, PAVE, 0.94 + 0.1 * rnd(e, f, 2), ox, oz);
        side(pave, P, i, tt(a), tt(b), f * (hw + sw), -0.3, 0.15, f, PAVE, 0.8, ox, oz, false); }); }
      // the steel rail on the median side of a motorway carriageway
      if (P.rail && !P.bridge) walls(-1, (a, b) => side(road, P, i, a, b, -(hw + 0.55), 0.42, 0.78, 1, [2.58, 2.6, 2.63], 1, ox, oz, true));
    }
    // the junctions: a patch of road over the meeting ends, the paved corners
    const seen = new Set(); for (const n of nodes) { if (seen.has(n)) continue; seen.add(n); const c = corner(n); if (!c.deg || c.top > 8) continue; const nx = R.nx[n * 3], ny = R.nx[n * 3 + 1], nz = R.nx[n * 3 + 2], r = c.maxHW, N = 14, k = TONE[Math.min(7, c.top)], dy = (8 - Math.min(8, c.top)) * 0.004 + 0.002 - (lod ? 0.05 : 0);
      if (c.deg !== 2 || lod === 0) { const ctr = road.vert(nx - ox, ny + dy, nz - oz, 0, 1, 0, nx - ox + UX, nz - oz + UZ, k, k, k); let first = -1, prev = -1;
        for (let u = 0; u < N; u++) { const an = u / N * 2 * PI, ux = Math.cos(an), uz = Math.sin(an); let best = -2, sl = 0; for (const E of c.ends) { const d = ux * E.ax + uz * E.az; if (d > best) { best = d; const far = Math.min(E.len, r + 2); sl = (yAt(E.e, E.rev ? E.len - far : far) - ny) / far; } }
          const rr = c.deg === 1 ? r : r * 1.02, v = road.vert(nx + ux * rr - ox, ny + dy + (best > 0.15 ? sl * rr * best : 0), nz + uz * rr - oz, 0, 1, 0, nx + ux * rr - ox + UX, nz + uz * rr - oz + UZ, k, k, k); if (first < 0) first = v; else road.tri(ctr, v, prev); prev = v; }
        road.tri(ctr, first, prev); }
      if (!lod) for (const p of c.patches) upQuad(pave, p[0] - ox, p[1] + 0.15, p[2] - oz, p[3] - ox, p[4] + 0.15, p[5] - oz, p[6] - ox, p[7] + 0.15, p[8] - oz, p[9] - ox, p[10] + 0.15, p[11] - oz, PAVE[0], PAVE[1], PAVE[2]);
    }
    // the islands of the roundabouts whose centre is here
    if (!lod && HIL._rbg) { const l = HIL._rbg.get((Math.floor((ox + size / 2) / 256) + 2048) * 4096 + Math.floor((oz + size / 2) / 256) + 2048); if (l) for (const i of l) { const cx = R.rb[i * 4], cy = R.rb[i * 4 + 1], cz = R.rb[i * 4 + 2]; if (cx < ox || cx >= x1 || cz < oz || cz >= z1) continue; const rr = HIL.rbIsland(i); if (rr < 1.2) continue; const N = 20, ry = u => { const an = u / N * 2 * PI, q = HIL.roadAt(cx + Math.cos(an) * (rr + 1.4), cz + Math.sin(an) * (rr + 1.4), cy + 2, false, true); return q && q.y > cy - 2.5 ? q.y : cy; }, yr = Array.from({ length: N + 1 }, (_, u) => ry(u % N));
          const top = road.vert(cx - ox, cy + 0.15 + Math.min(1.1, rr * 0.14), cz - oz, 0, 1, 0, 0, 0, GREEN[0], GREEN[1], GREEN[2]); let pv = -1, f0 = -1;
          for (let u = 0; u <= N; u++) { const an = u / N * 2 * PI, ux = Math.cos(an), uz = Math.sin(an), odd = u & 1, kc = odd ? WHITE : BLACK, x = cx + ux * rr - ox, z = cz + uz * rr - oz, x2 = cx + Math.cos(an + 2 * PI / N) * rr - ox, z2 = cz + Math.sin(an + 2 * PI / N) * rr - oz;
            if (u < N) { wallQuad(road, x, z, yr[u] - 0.05, yr[u] + 0.2, x2, z2, yr[u + 1] - 0.05, yr[u + 1] + 0.2, ux, uz, 0, 1, 0, 1, kc[0], kc[1], kc[2], false); }
            const v = road.vert(cx + ux * (rr - 0.1) - ox, yr[u] + 0.2, cz + uz * (rr - 0.1) - oz, ux * 0.3, 0.95, uz * 0.3, ux * rr, uz * rr, 2 + 0.1 * (0.7 + 0.5 * rnd(u, Math.round(cx), 5)), 2 + 0.122 * (0.75 + 0.4 * rnd(u, Math.round(cz), 6)), 2.045); if (pv >= 0) road.tri(top, v, pv); else f0 = v; pv = v; } } }
    return { road, pave };
  };

  /* ---------------------------------------------------------------- buildings */
  // the rows of the wall picture (8 rows of 8 tiles; a tile is one bay 4 m wide and one floor high; tile 7 of a row is bare wall)
  const ROW = G.ROW = { HU: 0, HG: 1, AU: 2, AG: 3, AR: 4, TW: 5, SP: 6, SH: 7 };
  const WALLC = { city: [[1, 0.98, 0.93], [0.96, 0.93, 0.86], [0.93, 0.9, 0.82], [0.99, 0.95, 0.84], [0.9, 0.9, 0.9], [0.95, 0.88, 0.8]], tile: [[1, 1, 0.97], [1, 0.97, 0.88], [0.98, 0.93, 0.8], [0.99, 0.9, 0.82], [0.94, 0.95, 0.96]], arab: [[0.93, 0.87, 0.73], [0.8, 0.79, 0.75], [0.98, 0.96, 0.9], [0.9, 0.82, 0.68], [0.86, 0.84, 0.8]], tower: [[0.98, 0.98, 0.97], [0.9, 0.9, 0.9], [0.95, 0.91, 0.82], [0.86, 0.88, 0.9]], shed: [[0.86, 0.88, 0.9], [0.92, 0.9, 0.84], [0.74, 0.8, 0.86], [0.9, 0.9, 0.9], [0.82, 0.86, 0.8]] };
  const BLANK_U = 7.5 / 8, BLANK_V = 1 - 0.5 / 8;
  // ear clipping of a simple polygon given as [x, z, x, z ...] -> triangle indices (any winding)
  function ears(p, n) { const out = [], idx = []; let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; idx.push(i); } const sg = area >= 0 ? 1 : -1; let guard = 0;
    while (idx.length > 3 && guard++ < 400) { let cut = false; for (let k = 0; k < idx.length; k++) { const a = idx[(k + idx.length - 1) % idx.length], b = idx[k], c = idx[(k + 1) % idx.length], ax = p[a * 2], az = p[a * 2 + 1], bx = p[b * 2], bz = p[b * 2 + 1], cx = p[c * 2], cz = p[c * 2 + 1];
        if (((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) * sg <= 1e-9) continue; let inside = false;
        for (let m = 0; m < idx.length && !inside; m++) { const v = idx[m]; if (v === a || v === b || v === c) continue; const x = p[v * 2], z = p[v * 2 + 1], d1 = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) * sg, d2 = ((cx - bx) * (z - bz) - (cz - bz) * (x - bx)) * sg, d3 = ((ax - cx) * (z - cz) - (az - cz) * (x - cx)) * sg; if (d1 >= 0 && d2 >= 0 && d3 >= 0) inside = true; }
        if (inside) continue; out.push(a, b, c); idx.splice(k, 1); cut = true; break; }
      if (!cut) break; }
    if (idx.length === 3) out.push(idx[0], idx[1], idx[2]); return out; }
  G.ears = ears;
  const _poly = new Float32Array(96);
  G.buildings = function (ox, oz, size, lod) {
    const wall = new MB(lod ? 2 : 0), packs = [], x1 = ox + size, z1 = oz + size; let count = 0;
    for (const p of [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]]) { const rn = HIL.region(ox + p[0] * size, oz + p[1] * size), b = rn && D.B[rn]; if (b && b.ok && packs.indexOf(b) < 0) packs.push(b); } if (D.B.road && D.B.road.ok) packs.push(D.B.road);
    const BU = lod ? 0.5 : BLANK_U, BV = lod ? 0.02 : BLANK_V;
    for (const b of packs) { const done = new Set();
      for (let cj = Math.floor(oz / 64); cj <= Math.floor((z1 - 0.01) / 64); cj++) for (let ci = Math.floor(ox / 64); ci <= Math.floor((x1 - 0.01) / 64); ci++) { const l = b.grid.get((ci + 2048) * 4096 + cj + 2048); if (!l) continue;
        for (const i of l) { const mx = (b.bb[i * 4] + b.bb[i * 4 + 2]) / 2, mz = (b.bb[i * 4 + 1] + b.bb[i * 4 + 3]) / 2; if (mx < ox || mx >= x1 || mz < oz || mz >= z1 || done.has(i)) continue; done.add(i); one(b, i, mx, mz); count++; } } }
    function one(b, i, cx, cz) {
      const mk = HIL.marks ? HIL.marks.at(cx, cz) : null; if (mk && mk.skip) return; if (mk && mk.h && b.bf[i] !== 1) { b.bh[i] = mk.h * 10; b.bf[i] = 1; b.bk[i] = 1; }   // a landmark with a form of its own (ilmarks.js)
      if (lod) { wall.xv[0] = cx - ox; wall.xv[1] = cz - oz; }
      const n = b.bn[i], k0 = b.v0[i], bx = b.bo[i * 2], bz = b.bo[i * 2 + 1], kind = b.bk[i], form = b.bs ? b.bs[i] : 0, h = Math.max(2.4, b.bh[i] * 0.1), F = Math.max(1, b.bf[i] || Math.round(h / 3)), fh = h / F, base = HIL.baseOf(b, i), P = _poly, lf = HIL.liftOf(b, i); let area = 0, per = 0; if (lf && lf.gone) return;
      for (let k = 0; k < n; k++) { P[k * 2] = bx + b.bv[(k0 + k) * 2] * 0.05; P[k * 2 + 1] = bz + b.bv[(k0 + k) * 2 + 1] * 0.05; } for (let k = 0; k < n; k++) { const j = (k + 1) % n; area += P[k * 2] * P[j * 2 + 1] - P[j * 2] * P[k * 2 + 1]; }
      const sg = area >= 0 ? 1 : -1, r0 = rnd(Math.round(cx * 2), Math.round(cz * 2), 5), r1 = rnd(Math.round(cx * 2), Math.round(cz * 2), 6); area = Math.abs(area) / 2;
      // which rows of the picture, what colour
      let rU = ROW.HU, rG = ROW.HG, pal = WALLC.city, bare = false;
      if (kind === 0) bare = true; else if (kind === 4) { rU = ROW.AU; rG = ROW.AG; } else if (kind === 5 || kind === 8) { rU = rG = ROW.TW; pal = WALLC.tower; } else if (kind === 6 || kind === 9) { rU = rG = ROW.SH; pal = WALLC.shed; } else if (kind === 7) { rU = ROW.AU; rG = ROW.SP; } else if (kind === 10) bare = true; else if (kind === 11) { rU = rG = ROW.AR; pal = WALLC.arab; }
      if (form === 2 && (kind === 2 || kind === 1 || kind === 3 || kind === 4)) { rU = rG = ROW.AR; pal = WALLC.arab; } else if (form === 1 && kind <= 3) pal = WALLC.tile;
      // a round footprint is a tank: smooth pale walls, a low cone on top
      let tank = 0, tx0 = 0, tz0 = 0; if (n >= 10 && kind !== 11 && kind !== 5 && kind !== 4 && h < 32) { for (let k = 0; k < n; k++) { tx0 += P[k * 2] / n; tz0 += P[k * 2 + 1] / n; } let lo = 1e9, hi = 0; for (let k = 0; k < n; k++) { const d = hyp(P[k * 2] - tx0, P[k * 2 + 1] - tz0); if (d < lo) lo = d; if (d > hi) hi = d; } if (lo > 3.4 && lo > hi * 0.93) { tank = hi; bare = true; } }
      const wc = tank ? [0.95, 0.95, 0.92] : mk && mk.wall ? mk.wall : pal[Math.floor(r0 * pal.length) % pal.length], shed = rU === ROW.SH && !tank, tileRoof = !tank && !(mk && mk.flat) && ((mk && mk.tile) || kind === 12 || (kind === 1 || (kind === 3 && form !== 2)) && area < 470);
      // the walls
      let s = r1 * 8;
      for (let k = 0; k < n; k++) { const j = (k + 1) % n, ax = P[k * 2], az = P[k * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L = hyp(dx, dz); if (L < 0.25) continue; const nx = dz / L * sg, nz = -dx / L * sg, lx0 = ax - ox, lz0 = az - oz, lx1 = lx0 + dx, lz1 = lz0 + dz;
        // over a covered road the building starts above it: a plain edge up to its next whole floor
        if (lf) { const f0 = Math.ceil((lf.y - base) / fh - 0.05), yF = Math.min(base + h, Math.max(lf.y, base + f0 * fh)); wallQuad(wall, lx0, lz0, lf.y, yF, lx1, lz1, lf.y, yF, nx, nz, lod ? 0.5 : BLANK_U, lod ? 0.5 : BLANK_U, lod ? 0.02 : BLANK_V, lod ? 0.02 : BLANK_V, wc[0] * 0.8, wc[1] * 0.8, wc[2] * 0.8, false); if (yF >= base + h - 0.1) { s += L; per += L; continue; } if (lod) { wallQuad(wall, lx0, lz0, yF, base + h, lx1, lz1, yF, base + h, nx, nz, 0.5, 0.5, 0.02, 0.02, wc[0], wc[1], wc[2], false); s += L; continue; } }
        else wallQuad(wall, lx0, lz0, base - 3.2, base, lx1, lz1, base - 3.2, base, nx, nz, BLANK_U, BLANK_U, BLANK_V, BLANK_V, wc[0] * 0.62, wc[1] * 0.62, wc[2] * 0.62, false);
        if (lod) { const u0 = Math.round(s / 4), nb = Math.max(1, Math.round(L / 4)); if (bare || L < 2.6) wallQuad(wall, lx0, lz0, base, base + h, lx1, lz1, base, base + h, nx, nz, 0.5, 0.5, 0.02, 0.02, wc[0], wc[1], wc[2], false); else wallQuad(wall, lx0, lz0, base, base + h, lx1, lz1, base, base + h, nx, nz, u0, u0 + nb, shed ? 0.05 : 0, shed ? 0.05 : F, wc[0], wc[1], wc[2], false); s += L; continue; }
        const nb = Math.max(1, Math.round(L / (shed ? 6 : 4))), blank = bare || L < 2.6, k1 = Math.floor(rnd(k, Math.round(cx), Math.round(cz)) * 7), u0 = blank ? 7.1 / 8 : (nb > 7 ? 0 : Math.min(k1, 7 - nb) / 8), u1 = blank ? 7.9 / 8 : u0 + nb / 8;
        for (let f = lf ? Math.max(0, Math.ceil((lf.y - base) / fh - 0.05)) : 0; f < F; f++) { const row = f === 0 ? rG : rU, shedRow = row === ROW.SH, v0 = 1 - (row + 1) / 8 + (shedRow ? 0.0635 : 0.003), v1 = 1 - row / 8 - 0.003; wallQuad(wall, lx0, lz0, base + f * fh, base + (f + 1) * fh, lx1, lz1, base + f * fh, base + (f + 1) * fh, nx, nz, u0, u1, v0, v1, wc[0], wc[1], wc[2], false); }
        s += L; per += L; }
      // the roof
      const top = base + h; let hip = null;
      if (tileRoof) { // the tightest box round the footprint: a hipped roof when the house nearly fills it
        let best = 1e18, bu = 0, bw = 0, bc = null; for (let k = 0; k < n; k++) { const j = (k + 1) % n, dx = P[j * 2] - P[k * 2], dz = P[j * 2 + 1] - P[k * 2 + 1], L = hyp(dx, dz); if (L < 0.5) continue; const ux = dx / L, uz = dz / L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
          for (let m = 0; m < n; m++) { const pa = P[m * 2] * ux + P[m * 2 + 1] * uz, pb = -P[m * 2] * uz + P[m * 2 + 1] * ux; if (pa < a0) a0 = pa; if (pa > a1) a1 = pa; if (pb < b0) b0 = pb; if (pb > b1) b1 = pb; }
          const ar = (a1 - a0) * (b1 - b0); if (ar < best) { best = ar; bc = [ux, uz, a0, a1, b0, b1]; } }
        if (bc && area / best > 0.7) { let [ux, uz, a0, a1, b0, b1] = bc, ha = (a1 - a0) / 2 + 0.4, hb = (b1 - b0) / 2 + 0.4; const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, mxx = ca * ux - cb * uz, mzz = ca * uz + cb * ux; let wx = -uz, wz = ux; if (hb > ha) { const t = ha; ha = hb; hb = t; const tx = ux, tz = uz; ux = wx; uz = wz; wx = -tx; wz = -tz; }
          if (hb >= 2.4 && hb <= 9) hip = { ux, uz, wx, wz, ha, hb, x: mxx - ox, z: mzz - oz, r: Math.min(2.9, hb * 0.52) }; } }
      if (hip) { const { ux, uz, wx, wz, ha, hb, x, z, r } = hip, rl = Math.max(0, ha - hb), sl = hyp(hb, r), nb = lod ? 1 : Math.max(1, Math.round(sl / 1.7)), tv0 = 1 - 1 + 0.004, tv1 = 1 - 7 / 8 - 0.0655, tc = lod ? [0.74, 0.3, 0.2] : [1, 1, 1], tu = lod ? 0 : 1;
        const pt = (a, b2, y) => [x + ux * a + wx * b2, top + y, z + uz * a + wz * b2];
        const face = (e0, e1, g0, g1, nxx, nzz) => { const ny = hb / sl, hx = nxx * r / sl, hz = nzz * r / sl; for (let q = 0; q < nb; q++) { const ta = q / nb, tb = (q + 1) / nb, A = [e0[0] + (g0[0] - e0[0]) * ta, e0[1] + (g0[1] - e0[1]) * ta, e0[2] + (g0[2] - e0[2]) * ta], B = [e1[0] + (g1[0] - e1[0]) * ta, e1[1] + (g1[1] - e1[1]) * ta, e1[2] + (g1[2] - e1[2]) * ta], C = [e1[0] + (g1[0] - e1[0]) * tb, e1[1] + (g1[1] - e1[1]) * tb, e1[2] + (g1[2] - e1[2]) * tb], Dd = [e0[0] + (g0[0] - e0[0]) * tb, e0[1] + (g0[1] - e0[1]) * tb, e0[2] + (g0[2] - e0[2]) * tb];
            const uA = tu ? hyp(B[0] - A[0], B[2] - A[2]) / 8 : 0, uC = tu ? hyp(C[0] - Dd[0], C[2] - Dd[2]) / 8 : 0, um = uA / 2, va = tu ? tv0 : 0.02, vb = tu ? tv1 : 0.02, ub = tu ? 0 : 0.5;
            const a = wall.vert(A[0], A[1], A[2], hx, ny, hz, ub + (tu ? 0.5 - um : 0), va, tc[0], tc[1], tc[2]), b2 = wall.vert(B[0], B[1], B[2], hx, ny, hz, ub + (tu ? 0.5 + um : 0), va, tc[0], tc[1], tc[2]), c = wall.vert(C[0], C[1], C[2], hx, ny, hz, ub + (tu ? 0.5 + uC / 2 : 0), vb, tc[0], tc[1], tc[2]), d = wall.vert(Dd[0], Dd[1], Dd[2], hx, ny, hz, ub + (tu ? 0.5 - uC / 2 : 0), vb, tc[0], tc[1], tc[2]);
            const up = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) > 0; if (up) { wall.tri(a, b2, c); wall.tri(a, c, d); } else { wall.tri(a, c, b2); wall.tri(a, d, c); } } };
        const c00 = pt(-ha, -hb, 0), c10 = pt(ha, -hb, 0), c11 = pt(ha, hb, 0), c01 = pt(-ha, hb, 0), g0 = pt(-rl, 0, r), g1 = pt(rl, 0, r);
        face(c00, c10, g0, g1, -wx, -wz); face(c11, c01, g1, g0, wx, wz); face(c10, c11, g1, g1, ux, uz); face(c01, c00, g0, g0, -ux, -uz);
      } else if (tank) { const c0 = wall.vert(tx0 - ox, top + tank * 0.13, tz0 - oz, 0, 1, 0, lod ? 0.5 : BLANK_U, lod ? 0.02 : BLANK_V, 0.86, 0.87, 0.86); for (let k = 0; k < n; k++) { const a = k * 2, vx = (P[a] - tx0) / tank, vz = (P[a + 1] - tz0) / tank; wall.vert(P[a] - ox, top, P[a + 1] - oz, vx * 0.16, 0.98, vz * 0.16, lod ? 0.5 : BLANK_U, lod ? 0.02 : BLANK_V, 0.8, 0.81, 0.8); } for (let k = 0; k < n; k++) { const j = (k + 1) % n; if (sg > 0) wall.tri(c0, c0 + 1 + j, c0 + 1 + k); else wall.tri(c0, c0 + 1 + k, c0 + 1 + j); }
      } else { const tri = ears(P, n), rc = tileRoof ? [0.72, 0.3, 0.2] : shed ? [0.74, 0.76, 0.78] : form === 2 ? [0.72, 0.71, 0.68] : [0.84, 0.84, 0.82], base0 = wall.nv, sh = 0.92 + 0.14 * r1;
        for (let k = 0; k < n; k++) wall.vert(P[k * 2] - ox, top, P[k * 2 + 1] - oz, 0, 1, 0, lod ? 0.5 : BLANK_U, lod ? 0.02 : BLANK_V, rc[0] * sh, rc[1] * sh, rc[2] * sh);
        for (let t = 0; t < tri.length; t += 3) { const a = tri[t], b2 = tri[t + 1], c = tri[t + 2], up = (P[b2 * 2 + 1] - P[a * 2 + 1]) * (P[c * 2] - P[a * 2]) - (P[b2 * 2] - P[a * 2]) * (P[c * 2 + 1] - P[a * 2 + 1]) > 0; if (up) wall.tri(base0 + a, base0 + b2, base0 + c); else wall.tri(base0 + a, base0 + c, base0 + b2); }
        if (!lod && !(mk && mk.wall) && kind !== 0 && kind !== 6 && kind !== 9 && kind !== 10) roofPlant(b, i, cx, cz, top, kind, form, F, area, r0, r1); }
      if (kind === 11) mosque(cx - ox, cz - oz, top, base, h, Math.sqrt(area), r0);
      // the underside and the pillars of a building over a covered road
      if (lf && !lod) { const tri = ears(P, n), b0 = wall.nv; for (let k = 0; k < n; k++) wall.vert(P[k * 2] - ox, lf.y, P[k * 2 + 1] - oz, 0, -1, 0, BLANK_U, BLANK_V, 0.42, 0.42, 0.44);
        for (let t = 0; t < tri.length; t += 3) { const a = tri[t], b2 = tri[t + 1], c = tri[t + 2], up = (P[b2 * 2 + 1] - P[a * 2 + 1]) * (P[c * 2] - P[a * 2]) - (P[b2 * 2] - P[a * 2]) * (P[c * 2 + 1] - P[a * 2 + 1]) > 0; if (up) wall.tri(b0 + a, b0 + c, b0 + b2); else wall.tri(b0 + a, b0 + b2, b0 + c); }
        for (const p of lf.cols) { const x = p[0] - ox, z = p[1] - oz, lo = HIL.ground(p[0], p[1]) - 0.6, q = 0.36, c = 0.62; wallQuad(wall, x - q, z - q, lo, lf.y, x + q, z - q, lo, lf.y, 0, -1, BLANK_U, BLANK_U, BLANK_V, BLANK_V, c, c, c, false); wallQuad(wall, x + q, z - q, lo, lf.y, x + q, z + q, lo, lf.y, 1, 0, BLANK_U, BLANK_U, BLANK_V, BLANK_V, c, c, c, false); wallQuad(wall, x + q, z + q, lo, lf.y, x - q, z + q, lo, lf.y, 0, 1, BLANK_U, BLANK_U, BLANK_V, BLANK_V, c, c, c, false); wallQuad(wall, x - q, z + q, lo, lf.y, x - q, z - q, lo, lf.y, -1, 0, BLANK_U, BLANK_U, BLANK_V, BLANK_V, c, c, c, false); } }
    }
    function box(x, y, z, sx, sy, sz, c, ang) { const ca = Math.cos(ang || 0), sa = Math.sin(ang || 0), hx = sx / 2, hz = sz / 2, cs = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(p => [x + p[0] * ca - p[1] * sa, z + p[0] * sa + p[1] * ca]);
      for (let k = 0; k < 4; k++) { const a = cs[k], b2 = cs[(k + 1) % 4], dx = b2[0] - a[0], dz = b2[1] - a[1], L = hyp(dx, dz) || 1; wallQuad(wall, a[0], a[1], y, y + sy, b2[0], b2[1], y, y + sy, dz / L, -dx / L, BU, BU, BV, BV, c[0] * 0.9, c[1] * 0.9, c[2] * 0.9, false); }
      const u = UX, v = UZ; upQuad(wall, cs[0][0], y + sy, cs[0][1], cs[1][0], y + sy, cs[1][1], cs[2][0], y + sy, cs[2][1], cs[3][0], y + sy, cs[3][1], c[0], c[1], c[2]); for (let q = wall.nv - 4; q < wall.nv; q++) { wall.v[q * wall.st + 6] = BU; wall.v[q * wall.st + 7] = BV; } }
    // what stands on a flat roof here: sun boilers (a white tank over a tilted dark collector, facing south), black water tanks, a stair house
    function roofPlant(b, i, cx, cz, top, kind, form, F, area, r0, r1) {
      const cnt = kind === 4 ? Math.min(8, 2 + F) : kind === 5 ? 0 : kind === 8 ? 2 : form === 2 ? 1 + (r1 > 0.5 ? 1 : 0) : 1, R2 = Math.sqrt(area) * 0.32;
      if ((kind === 4 || kind === 5) && area > 120) { const x = cx + (r0 - 0.5) * 2, z = cz + (r1 - 0.5) * 2; if (HIL.roofAt(x, z) === HIL.roofAt(x, z)) box(x - ox, top, z - oz, 3.2, 2.5, 3.6, [0.9, 0.89, 0.86], 0); }
      for (let q = 0; q < cnt; q++) { const an = (q / Math.max(1, cnt)) * 2 * PI + r0 * 6, rr = R2 * (0.55 + 0.4 * rnd(i, q, 8)), x = cx + Math.cos(an) * rr, z = cz + Math.sin(an) * rr; if (HIL.roofAt(x, z) !== HIL.roofAt(x, z) || HIL.roofAt(x + 0.9, z + 1.2) !== HIL.roofAt(x + 0.9, z + 1.2) || HIL.roofAt(x - 0.9, z - 0.4) !== HIL.roofAt(x - 0.9, z - 0.4)) continue; const lx = x - ox, lz = z - oz;
        if (form === 2 && q % 2 === 1) { box(lx, top, lz, 1.15, 1.3, 1.15, [0.09, 0.09, 0.1], 0); continue; }
        box(lx, top + 0.95, lz - 0.5, 1.35, 0.5, 0.52, [1.1, 1.1, 1.1], 0); box(lx - 0.5, top, lz - 0.5, 0.08, 0.95, 0.08, [0.6, 0.6, 0.6], 0); box(lx + 0.5, top, lz - 0.5, 0.08, 0.95, 0.08, [0.6, 0.6, 0.6], 0);
        const a = wall.vert(lx - 0.62, top + 0.9, lz - 0.2, 0, 0.72, 0.69, BU, BV, 0.05, 0.08, 0.16), b2 = wall.vert(lx + 0.62, top + 0.9, lz - 0.2, 0, 0.72, 0.69, BU, BV, 0.05, 0.08, 0.16), c = wall.vert(lx + 0.62, top + 0.12, lz + 1.1, 0, 0.72, 0.69, BU, BV, 0.05, 0.08, 0.16), d = wall.vert(lx - 0.62, top + 0.12, lz + 1.1, 0, 0.72, 0.69, BU, BV, 0.05, 0.08, 0.16); wall.tri(a, c, b2); wall.tri(a, d, c); wall.tri(a, b2, c); wall.tri(a, c, d); } }
    // a mosque: a dome on the roof and a minaret at a corner (both plain forms: nothing here copies a real building)
    function mosque(x, z, top, base, h, side0, r0) { const rd = clamp(side0 * 0.3, 2, 5.5), N = 10, M = 4, dc = r0 > 0.5 ? [0.2, 0.5, 0.3] : [0.85, 0.7, 0.25];
      for (let m = 0; m < M; m++) for (let u = 0; u < N; u++) { const p0 = m / M * PI / 2, p1 = (m + 1) / M * PI / 2, a0 = u / N * 2 * PI, a1 = (u + 1) / N * 2 * PI, pt = (p, a) => [x + Math.cos(a) * Math.cos(p) * rd, top + Math.sin(p) * rd * 1.05, z + Math.sin(a) * Math.cos(p) * rd], A = pt(p0, a0), B = pt(p0, a1), C = pt(p1, a1), Dd = pt(p1, a0), nxx = Math.cos((a0 + a1) / 2) * Math.cos((p0 + p1) / 2), nyy = Math.sin((p0 + p1) / 2), nzz = Math.sin((a0 + a1) / 2) * Math.cos((p0 + p1) / 2);
          const a = wall.vert(A[0], A[1], A[2], nxx, nyy, nzz, BU, BV, dc[0], dc[1], dc[2]), b2 = wall.vert(B[0], B[1], B[2], nxx, nyy, nzz, BU, BV, dc[0], dc[1], dc[2]), c = wall.vert(C[0], C[1], C[2], nxx, nyy, nzz, BU, BV, dc[0], dc[1], dc[2]), d = wall.vert(Dd[0], Dd[1], Dd[2], nxx, nyy, nzz, BU, BV, dc[0], dc[1], dc[2]); wall.tri(a, c, b2); wall.tri(a, d, c); }
      const mxx = x + side0 * 0.42, mzz = z + side0 * 0.42, mh = h + 13 + r0 * 6, mr = 0.95; for (let u = 0; u < 8; u++) { const a0 = u / 8 * 2 * PI, a1 = (u + 1) / 8 * 2 * PI, am = (a0 + a1) / 2; wallQuad(wall, mxx + Math.cos(a0) * mr, mzz + Math.sin(a0) * mr, base - 2, base + mh, mxx + Math.cos(a1) * mr, mzz + Math.sin(a1) * mr, base - 2, base + mh, Math.cos(am), Math.sin(am), BU, BU, BV, BV, 0.95, 0.93, 0.86, false);
        wallQuad(wall, mxx + Math.cos(a0) * 1.45, mzz + Math.sin(a0) * 1.45, base + mh - 3.4, base + mh - 2.6, mxx + Math.cos(a1) * 1.45, mzz + Math.sin(a1) * 1.45, base + mh - 3.4, base + mh - 2.6, Math.cos(am), Math.sin(am), BU, BU, BV, BV, 0.9, 0.88, 0.8, true);
        const a = wall.vert(mxx + Math.cos(a0) * mr * 1.15, base + mh, mzz + Math.sin(a0) * mr * 1.15, Math.cos(am) * 0.8, 0.6, Math.sin(am) * 0.8, BU, BV, dc[0], dc[1], dc[2]), b2 = wall.vert(mxx + Math.cos(a1) * mr * 1.15, base + mh, mzz + Math.sin(a1) * mr * 1.15, Math.cos(am) * 0.8, 0.6, Math.sin(am) * 0.8, BU, BV, dc[0], dc[1], dc[2]), c = wall.vert(mxx, base + mh + 3.2, mzz, Math.cos(am) * 0.8, 0.6, Math.sin(am) * 0.8, BU, BV, dc[0], dc[1], dc[2]); wall.tri(a, c, b2); } }
    return { wall, count };
  };

  /* ---------------------------------------------------------------- trees */
  G.KINDS = ['pine', 'cypress', 'oak', 'olive', 'citrus', 'eucalyptus', 'palm', 'bush'];
  // which trees stand in a square: a jittered grid over what covers the ground (the woods are pine, Hadera's are eucalyptus, the
  // groves round Wadi Ara are olives and those of the plain are citrus), clear of the roads and the houses
  G.trees = function (ox, oz, size, step) {
    step = step || 6; const out = [], reg = HIL.region(ox + size / 2, oz + size / 2), hills = reg === 'katzir' || reg === 'iron', i0 = Math.floor(ox / step), j0 = Math.floor(oz / step), i1 = Math.ceil((ox + size) / step), j1 = Math.ceil((oz + size) / step);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const r = rnd(i, j, 11), lc0 = HIL.landAt((i + 0.5) * step, (j + 0.5) * step); let p = 0, grid = false;
      if (lc0 === 4) p = 0.72; else if (lc0 === 3) p = 0.3; else if (lc0 === 5) { p = 0.92; grid = true; } else if (lc0 === 6) p = reg === 'katzir' ? 0.17 : 0.1; else if (lc0 === 11) p = 0.2; else if (lc0 === 14) p = 0.16; else if (lc0 === 0 || lc0 === 2) p = 0.035; if (r >= p) continue;
      const x = (i + (grid ? 0.5 : 0.15 + 0.7 * rnd(i, j, 12))) * step, z = (j + (grid ? 0.5 : 0.15 + 0.7 * rnd(i, j, 13))) * step; if (x < ox || x >= ox + size || z < oz || z >= oz + size) continue;
      if (HIL.roadAt(x, z, NaN, 2.2, false) || HIL.roofAt(x, z) === HIL.roofAt(x, z) || (HIL.clear.length && HIL.keepOut(x, z))) continue;
      const lc = HIL.landAt(x, z); if (lc !== lc0 && (lc >= 7 && lc !== 11 && lc !== 14)) continue; if (HIL.landAt(x - 20, z) === 9 || HIL.landAt(x + 20, z) === 9 || HIL.landAt(x, z - 20) === 9 || HIL.landAt(x, z + 20) === 9) continue;   // nothing grows on the water's edge
      const t = rnd(i, j, 14); let kind = 2, sc = 1;
      if (lc0 === 4) { kind = reg === 'hadera' || reg === 'olga' || reg === 'pardes' ? (t < 0.75 ? 5 : 0) : (t < 0.68 ? 0 : t < 0.8 ? 1 : 2); sc = 0.8 + 0.5 * rnd(i, j, 15); }
      else if (lc0 === 3) { kind = t < 0.45 ? 7 : t < 0.8 ? 2 : 0; sc = 0.6 + 0.5 * rnd(i, j, 15); }
      else if (lc0 === 5) { kind = hills ? 3 : 4; sc = 0.85 + 0.25 * rnd(i, j, 15); }
      else if (lc0 === 6) { kind = hills ? (t < 0.3 ? 0 : t < 0.48 ? 1 : t < 0.64 ? 3 : t < 0.76 ? 4 : t < 0.9 ? 2 : 6) : (t < 0.24 ? 1 : t < 0.4 ? 4 : t < 0.56 ? 3 : t < 0.7 ? 0 : t < 0.82 ? 6 : 2); sc = 0.75 + 0.4 * rnd(i, j, 15); }
      else if (lc0 === 11) { kind = t < 0.3 ? 0 : t < 0.5 ? 6 : t < 0.8 ? 2 : 5; sc = 0.9 + 0.4 * rnd(i, j, 15); }
      else if (lc0 === 14) { kind = 1; sc = 0.9 + 0.3 * rnd(i, j, 15); }
      else { kind = t < 0.5 ? 7 : 2; sc = 0.6 + 0.6 * rnd(i, j, 15); }
      out.push(x, HIL.terrainH(x, z) - 0.08, z, kind, sc, rnd(i, j, 16) * 6.283, 0.82 + 0.3 * rnd(i, j, 17)); }
    for (const q of HIL.plant) if (q[0] >= ox && q[0] < ox + size && q[1] >= oz && q[1] < oz + size) out.push(q[0], HIL.terrainH(q[0], q[1]) - 0.06, q[1], q[2], q[3], (q[0] * 1.7) % 6.283, 1);
    if (HIL._rbg) { const R = D.R, l = HIL._rbg.get((Math.floor((ox + size / 2) / 256) + 2048) * 4096 + Math.floor((oz + size / 2) / 256) + 2048); if (l) for (const i of l) { const cx = R.rb[i * 4], cy = R.rb[i * 4 + 1], cz = R.rb[i * 4 + 2]; if (cx < ox || cx >= ox + size || cz < oz || cz >= oz + size) continue; const rr = HIL.rbIsland(i); if (rr < 2.6) continue;
        out.push(cx, cy + 0.15 + Math.min(1.1, rr * 0.14), cz, rnd(i, 5, 5) < 0.3 ? 6 : 3, clamp(rr / 3.6, 0.7, 1.5), rnd(i, 6, 6) * 6.283, 1); } }
    return new Float32Array(out);
  };
})();
