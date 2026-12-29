/* HIL — the Israel map of chapter 8 ("BACK HOME"): the data half. A stand-alone component: nothing here touches the
   LA map (HLA), the home city (HWorld) or localStorage, and nothing runs until HIL.load() is called.

   THE FRAME   Israel Transverse Mercator (EPSG:2039) moved to a near origin: x = E - 200000 (east), z = 700000 - N
   (south, so north is -z and a map drawn x right / z down is north-up), y = metres above sea level. 1 unit = 1 metre,
   everywhere: Katzir, Hadera, Tel Aviv and the airport stand where they stand, at their real distances.

   THE DATA (assets/il, made by tools/ilmap from public map data; sources and licences in tools/ilmap/SOURCES.md)
   il.json           the index: frame, extent, regions, localities, named junctions, the special spots, the credits
   il_dem.ilp        heights, a 30 m grid of the whole map (Copernicus GLO-30)
   il_roads.ilp      the road graph: every street of the regions + the main roads between them, with a height profile
   il_land.ilp       what covers the ground (30 m everywhere, 10 m in the regions)
   il_poi.ilp        signals, bus stops, viewpoints, mapped trees, what kind of shop stands where (no business names)
   il_b_<region>.ilp building footprints of one region with an ESTIMATED form and height; fetched when the player gets near

   API
   HIL.load(prog) -> Promise           the index + heights + roads + land + points (about 9 MB); idempotent
   HIL.region(x, z) -> name | null     HIL.regions() -> the index's table        HIL.needRegion(name) -> Promise (buildings)
   HIL.demH(x, z)                      the bare height model
   HIL.ground(x, z, yRef?)             the surface a wheel or a foot stands on: the road (its own smooth profile, a deck
                                       when yRef is at deck level) or the terrain carved to the roads beside it
   HIL.terrainH(x, z)                  the terrain alone (128 m tiles of 4 m cells, built on demand, the same numbers the
                                       terrain meshes are made of)
   HIL.roadAt(x, z, yRef?, side?) -> one reused { e, p, t, d, hw, y } | null    the road under a point
   HIL.landAt(x, z) -> class index     HIL.LAND = the class names
   HIL.solids(x, z, r, out) -> n       building walls near a point as small axis-aligned boxes (the engine's colliders)
   HIL.ray(o, d, max) -> one reused hit | null
   HIL.nearest(x, z, o) -> { e, p, t, x, y, z, d } | null     the nearest drivable road
   HIL.route(ax, az, bx, bz, o) -> { pts: [[x, y, z] ...], len, sec, edges: [edge, dir ...] } | null     A* on travel time
   HIL.edge(e) -> { cls, name: [he, en], w, lanes, oneway, bridge, tunnel, link, roundabout, unpaved, region, len, kmh }
   HIL.D                               the decoded arrays (for the world builder and the map drawing)
   Test hooks: HIL.T, HIL.stats()                                                                                      */
(function () {
  'use strict';
  const HIL = window.HIL = { T: {}, PK: '.ilp', DIR: 'assets/il/', phase: 'off', world: null };
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const D = HIL.D = { idx: null, dem: null, land: null, R: null, poi: null, B: {}, regs: [] };
  const FL = HIL.FL = { fwd: 1, back: 2, bridge: 4, tunnel: 8, link: 16, rb: 32, closed: 64, unpaved: 128 };
  const TS = HIL.TS = 128, TN = 32, TC = TS / TN, SEA = 9;
  let refX = 1e12, refY = NaN, refZ = 1e12;

  /* ---------------------------------------------------------------- loading */
  const get = (f, json) => fetch(HIL.DIR + f).then(r => { if (!r.ok) throw new Error('HIL: ' + f + ' ' + r.status); return json ? r.json() : r.arrayBuffer(); });
  const TA = { f32: Float32Array, u32: Uint32Array, i32: Int32Array, u16: Uint16Array, i16: Int16Array, u8: Uint8Array, i8: Int8Array };
  function unpack(buf) {
    const n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n, A = {};
    for (const k in meta.arrays) { const a = meta.arrays[k]; A[k] = new TA[a[0]](buf, base + a[1], a[2]); }
    return { meta, A };
  }
  HIL.pack = name => get(name + HIL.PK).then(unpack);
  HIL.load = function (prog) {
    if (HIL._load) return HIL._load;
    const P = p => { try { if (prog) prog(p); } catch (e) {} };
    HIL.phase = 'loading';
    HIL._load = get('il.json', true).then(idx => {
      D.idx = idx; D.regs = Object.keys(idx.regions).map(k => Object.assign({ name: k }, idx.regions[k])); P(0.05);
      let got = 0; const tick = p => p.then(v => { got++; P(0.05 + 0.6 * got / 4); return v; });
      return Promise.all([tick(get('il_dem' + HIL.PK)), tick(get('il_roads' + HIL.PK)), tick(get('il_land' + HIL.PK)), tick(get('il_poi' + HIL.PK))]);
    }).then(a => { decodeDem(a[0]); P(0.75); decodeLand(unpack(a[2])); decodeRoads(unpack(a[1])); if (HIL.marks) { try { HIL.marks.fix(); } catch (e) { console.error('HIL marks', e); } } P(0.95); D.poi = unpack(a[3]); HIL.phase = 'data'; P(1); return D; })
      .catch(e => { HIL._load = null; HIL.phase = 'off'; throw e; });
    return HIL._load;
  };
  function decodeDem(buf) {
    const m = D.idx.dem, b = new Uint8Array(buf), h = new Float32Array(m.nx * m.nz); let p = 0;
    for (let j = 0; j < m.nz; j++) { let v = 0; for (let i = 0; i < m.nx; i++) { const c = b[p++]; if (c === 128) { v = b[p] | (b[p + 1] << 8); p += 2; } else v += (c << 24 >> 24); h[j * m.nx + i] = v * m.scale + m.off; } }
    D.dem = { h, nx: m.nx, nz: m.nz, x0: m.x0, z0: m.z0, cell: m.cell };
  }
  const unrle = (a, n) => { const o = new Uint8Array(n); let p = 0; for (let i = 0; i < a.length; i += 2) { o.fill(a[i + 1], p, p + a[i]); p += a[i]; } return o; };
  function decodeLand(pk) {
    const m = pk.meta; HIL.LAND = m.classes; D.land = { all: Object.assign({ g: unrle(pk.A.all, m.all.nx * m.all.nz) }, m.all), reg: {} };
    for (const k in m.regions) D.land.reg[k] = Object.assign({ g: unrle(pk.A[k], m.regions[k].nx * m.regions[k].nz) }, m.regions[k]);
  }
  function decodeRoads(pk) {
    const A = pk.A, m = pk.meta, nE = m.edges, nP = A.px.length / 3, ext = D.idx.ext;
    const R = D.R = { meta: m, names: m.names, nN: m.nodes, nE, nP, nx: A.nx, ea: A.ea, eb: A.eb, cls: A.ecls, fl: A.efl, nm: A.enm, w: A.ew, sp: A.esp, lv: A.elv, p0: A.ep0, pn: A.epn, rbi: A.erb, rg: A.erg, ln: A.eln, px: A.px, rb: A.rb };
    const pe = R.pe = new Uint32Array(nP), len = R.len = new Float32Array(nE), sw = R.sw = new Uint8Array(nE), px = A.px;
    for (let e = 0; e < nE; e++) { const a = A.ep0[e], n = A.epn[e]; pe.fill(e, a, a + n); let L = 0; for (let i = a; i < a + n - 1; i++) L += hyp(px[i * 3 + 3] - px[i * 3], px[i * 3 + 5] - px[i * 3 + 2]); len[e] = L;
      // a pavement beside the streets of a built-up place (not on the main roads, links, tracks and paths)
      const c = A.ecls[e]; if (A.erg[e] && c >= 3 && c <= 6 && !(A.efl[e] & (FL.bridge | FL.link | FL.unpaved))) { const mi = a + (n >> 1), lc = landAt(px[mi * 3], px[mi * 3 + 2]); if (lc === 6 || lc === 7 || lc === 11 || lc === 13) sw[e] = c <= 4 ? 22 : 17; } }
    // the segments in 64 m cells (each segment in every cell it can matter to: its box widened by its half width + 30 m)
    const G = R.G = { s: 64, x0: ext[0], z0: ext[1], nx: Math.ceil((ext[2] - ext[0]) / 64), nz: Math.ceil((ext[3] - ext[1]) / 64) }, cnt = new Uint32Array(G.nx * G.nz + 1);
    const cells = (p, fn) => { const e = pe[p], o = p * 3, m2 = A.ew[e] * 0.125 + 30, i0 = clamp(Math.floor((Math.min(px[o], px[o + 3]) - m2 - G.x0) / 64), 0, G.nx - 1), i1 = clamp(Math.floor((Math.max(px[o], px[o + 3]) + m2 - G.x0) / 64), 0, G.nx - 1),
      j0 = clamp(Math.floor((Math.min(px[o + 2], px[o + 5]) - m2 - G.z0) / 64), 0, G.nz - 1), j1 = clamp(Math.floor((Math.max(px[o + 2], px[o + 5]) + m2 - G.z0) / 64), 0, G.nz - 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * G.nx + i); };
    // pieces of road the story builds over (HIL.cuts: [x0, z0, x1, z1]) are not there: not drawn, not driven, not on the map, and no route uses that road
    const cut = p => { const o = p * 3, x = (px[o] + px[o + 3]) / 2, z = (px[o + 2] + px[o + 5]) / 2; for (const c of HIL.cuts) if (x > c[0] && x < c[2] && z > c[1] && z < c[3]) return true; return false; };
    for (let e = 0; e < nE; e++) for (let p = A.ep0[e]; p < A.ep0[e] + A.epn[e] - 1; p++) { if (cut(p)) { A.efl[e] |= FL.closed; continue; } cells(p, c => { cnt[c + 1]++; }); }
    for (let i = 0; i < G.nx * G.nz; i++) cnt[i + 1] += cnt[i];
    const st = G.st = cnt, it = G.it = new Uint32Array(st[G.nx * G.nz]), fill = new Uint32Array(G.nx * G.nz);
    for (let e = 0; e < nE; e++) for (let p = A.ep0[e]; p < A.ep0[e] + A.epn[e] - 1; p++) if (!cut(p)) cells(p, c => { it[st[c] + fill[c]++] = p; });
    R.stamp = new Uint32Array(nP); R.q = 0;
    // who leaves each node: edge * 2 + (1 = against the edge's direction)
    const deg = new Uint32Array(R.nN + 1);
    for (let e = 0; e < nE; e++) { deg[A.ea[e] + 1]++; deg[A.eb[e] + 1]++; }
    for (let i = 0; i < R.nN; i++) deg[i + 1] += deg[i];
    const as = R.as = deg, ae = R.ae = new Uint32Array(nE * 2), af = new Uint32Array(R.nN);
    for (let e = 0; e < nE; e++) { ae[as[A.ea[e]] + af[A.ea[e]]++] = e * 2; ae[as[A.eb[e]] + af[A.eb[e]]++] = e * 2 + 1; }
    // the main network: the nodes a car can both reach from the longest motorway and drive back from (what a route may start and end on)
    let seed = 0;
    const sweep = back => { const seen = new Uint8Array(R.nN), st = [seed]; seen[seed] = 1; while (st.length) { const n = st.pop(); for (let k = as[n]; k < as[n + 1]; k++) { const ed = ae[k], e = ed >> 1, rev = ed & 1, f = A.efl[e]; if ((f & FL.closed) || A.ecls[e] > 8) continue;
          if (back ? (rev ? (f & FL.back) : (f & FL.fwd)) : (rev ? (f & FL.fwd) : (f & FL.back))) continue; const m = rev ? A.ea[e] : A.eb[e]; if (!seen[m]) { seen[m] = 1; st.push(m); } } } return seen; };
    // (a seed at the edge of the map can be a dead end: take the first motorway node whose network is a real share of the map)
    const main = R.main = new Uint8Array(R.nN); let nm = 0, tries = 0; for (let e = 0; e < nE && tries < 60; e++) { if (A.ecls[e] !== 0 || (A.efl[e] & FL.closed)) continue; tries++; seed = A.ea[e]; const fw = sweep(false), bw = sweep(true); nm = 0; for (let i = 0; i < R.nN; i++) { main[i] = fw[i] & bw[i]; nm += main[i]; } if (nm > R.nN * 0.3) break; }
    R.nMain = nm;
  }

  /* ---------------------------------------------------------------- regions, land, heights */
  HIL.regions = () => D.regs;
  const regionOf = HIL.region = (x, z) => { for (const r of D.regs) { const b = r.box; if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]) return r.name; } return null; };
  function landAt(x, z) {
    for (const r of D.regs) { const b = r.box; if (x >= b[0] && x < b[2] && z >= b[1] && z < b[3]) { const L = D.land.reg[r.name]; return L.g[Math.floor((z - L.z0) / L.cell) * L.nx + Math.floor((x - L.x0) / L.cell)]; } }
    const L = D.land.all; return L.g[clamp(Math.round((z - L.z0) / L.cell), 0, L.nz - 1) * L.nx + clamp(Math.round((x - L.x0) / L.cell), 0, L.nx - 1)];
  }
  HIL.landAt = landAt;
  const landFar = HIL.landFar = (x, z) => { const L = D.land.all; return L.g[clamp(Math.round((z - L.z0) / L.cell), 0, L.nz - 1) * L.nx + clamp(Math.round((x - L.x0) / L.cell), 0, L.nx - 1)]; };
  // Catmull-Rom over the 30 m grid
  function demH(x, z) {
    const d = D.dem, fx = (x - d.x0) / d.cell, fz = (z - d.z0) / d.cell, ix = clamp(Math.floor(fx), 1, d.nx - 3), iz = clamp(Math.floor(fz), 1, d.nz - 3), tx = clamp(fx - ix, 0, 1), tz = clamp(fz - iz, 0, 1), h = d.h, nx = d.nx;
    const a0 = ((-tx + 2) * tx - 1) * tx * 0.5, a1 = ((3 * tx - 5) * tx * tx + 2) * 0.5, a2 = ((-3 * tx + 4) * tx + 1) * tx * 0.5, a3 = (tx - 1) * tx * tx * 0.5;
    const b0 = ((-tz + 2) * tz - 1) * tz * 0.5, b1 = ((3 * tz - 5) * tz * tz + 2) * 0.5, b2 = ((-3 * tz + 4) * tz + 1) * tz * 0.5, b3 = (tz - 1) * tz * tz * 0.5;
    let o = (iz - 1) * nx + ix - 1, s = (h[o] * a0 + h[o + 1] * a1 + h[o + 2] * a2 + h[o + 3] * a3) * b0; o += nx; s += (h[o] * a0 + h[o + 1] * a1 + h[o + 2] * a2 + h[o + 3] * a3) * b1;
    o += nx; s += (h[o] * a0 + h[o + 1] * a1 + h[o + 2] * a2 + h[o + 3] * a3) * b2; o += nx; s += (h[o] * a0 + h[o + 1] * a1 + h[o + 2] * a2 + h[o + 3] * a3) * b3; return s;
  }
  HIL.demH = demH;

  /* ---------------------------------------------------------------- the road under a point */
  const _ra = { e: -1, p: 0, t: 0, d: 0, hw: 0, y: 0 };
  // yRef: the height of whoever asks (a car on a deck gets the deck, one under it the road below; a surface above the asker is
  // not ground at all); NaN / undefined = at ground level. side: true = the pavements count, a number = pavements + that many metres.
  function roadAt(x, z, yRef, side, drive) {
    const R = D.R, G = R.G, ci = Math.floor((x - G.x0) / G.s), cj = Math.floor((z - G.z0) / G.s); if (ci < 0 || cj < 0 || ci >= G.nx || cj >= G.nz) return null;
    const c = cj * G.nx + ci, px = R.px, pe = R.pe, it = G.it, has = yRef === yRef; let be = -1, bp = 0, bt = 0, bd = 0, by = 0, bh = 0, bq = -1;
    for (let k = G.st[c], k1 = G.st[c + 1]; k < k1; k++) {
      const p = it[k], e = pe[p]; if (drive && R.cls[e] > 8) continue;
      const o = p * 3, ax = px[o], az = px[o + 2], dx = px[o + 3] - ax, dz = px[o + 5] - az, L2 = dx * dx + dz * dz; let t = L2 > 1e-6 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + dx * t - x, qz = az + dz * t - z, d2 = qx * qx + qz * qz, hw = R.w[e] * 0.125, lim = hw + (side ? R.sw[e] * 0.1 : 0) + (side > 1 ? side : 0); if (d2 > lim * lim) continue;
      const y = px[o + 1] + (px[o + 4] - px[o + 1]) * t, deck = (R.fl[e] & FL.bridge) ? 1 : 0;
      if (has && y > yRef + 1.6) continue;
      // rank: a carriageway before a pavement; with a height the highest surface under the asker, without one the ground before a deck
      const q = (has || !deck ? 2 : 0) + (d2 <= hw * hw ? 1 : 0);
      if (q > bq || (q === bq && (has ? y > by : y < by))) { bq = q; be = e; bp = p; bt = t; bd = Math.sqrt(d2); by = y; bh = hw; }
    }
    if (be < 0) return null; _ra.e = be; _ra.p = bp; _ra.t = bt; _ra.d = bd; _ra.hw = bh; _ra.y = by; return _ra;
  }
  HIL.roadAt = roadAt;
  // where the wall along side f (+1 right of the drawn direction) of road piece p stands: it leaves the mouth open wherever another road of the same height runs into it -> [[m0, m1] ...] metres along the piece (kept)
  // with `own` the road's own bends do not count, nor the street that simply goes on behind an end node (for the painted edge and the pavement)
  const _walls = new Map(), deg2 = n => { const R = D.R; let c = 0; for (let k = R.as[n]; k < R.as[n + 1]; k++) if (R.cls[R.ae[k] >> 1] <= 8) c++; return c === 2; };
  const wallAlong = HIL.wallAlong = (p, f, own) => {
    const key = p * 4 + (f > 0 ? 1 : 0) + (own ? 2 : 0); let w = _walls.get(key); if (w) return w; w = []; _walls.set(key, w);
    const R = D.R, G = R.G, px = R.px, e = R.pe[p], o = p * 3, ax = px[o], ay = px[o + 1], az = px[o + 2], dx = px[o + 3] - ax, dy = px[o + 4] - ay, dz = px[o + 5] - az, L = hyp(dx, dz); if (_walls.size > 60000) _walls.clear(); if (L < 0.1) { if (own) w.push([0, L]); return w; }
    const hw = R.w[e] * 0.125 + 0.3, nx = -dz / L * f * hw, nz = dx / L * f * hw, n = Math.max(1, Math.ceil(L)), na = own && deg2(R.ea[e]) ? R.ea[e] : -1, nb = own && deg2(R.eb[e]) ? R.eb[e] : -1; let from = -1;
    for (let i = 0; i <= n; i++) { const u = L * i / n, x = ax + dx / L * u + nx, z = az + dz / L * u + nz, y = ay + dy * u / L, ci = Math.floor((x - G.x0) / G.s), cj = Math.floor((z - G.z0) / G.s); let open = false, yy = 0;
      if (ci >= 0 && cj >= 0 && ci < G.nx && cj < G.nz) { const c = cj * G.nx + ci; for (let k = G.st[c]; k < G.st[c + 1] && !open; k++) { const p2 = G.it[k], e2 = R.pe[p2]; if (p2 === p || R.cls[e2] > 8 || (own && (e2 === e || (na >= 0 && (R.ea[e2] === na || R.eb[e2] === na)) || (nb >= 0 && (R.ea[e2] === nb || R.eb[e2] === nb))))) continue; const q = p2 * 3, bx = px[q], bz = px[q + 2], ex = px[q + 3] - bx, ez = px[q + 5] - bz, l2 = ex * ex + ez * ez, t = l2 > 1e-6 ? clamp(((x - bx) * ex + (z - bz) * ez) / l2, 0, 1) : 0; if (hyp(bx + ex * t - x, bz + ez * t - z) < R.w[e2] * 0.125 + 0.15 && (yy = px[q + 1] + (px[q + 4] - px[q + 1]) * t - y) < 1.4 && yy > -2.4) open = true; } }
      if (!open && from < 0) from = i === 0 ? 0 : u; if ((open || i === n) && from >= 0) { const to = open ? L * (i - 1) / n : L; if (to - from > 0.3) w.push([from, to]); from = -1; } }
    return w;
  };

  /* ---------------------------------------------------------------- the shore: where the open sea of the class cells passes one half, smoothed between the cells
     (10 m cells of the source's coast line inside a region, 30 m cells outside); ground the height model has at the level of the sea belongs to it too */
  const seaIn = (L, u, v) => { const i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, w = (a, c) => L.g[clamp(c, 0, L.nz - 1) * L.nx + clamp(a, 0, L.nx - 1)] === SEA ? 1 : 0; return (w(i, j) * (1 - fx) + w(i + 1, j) * fx) * (1 - fz) + (w(i, j + 1) * (1 - fx) + w(i + 1, j + 1) * fx) * fz; };
  const shoreY = HIL.shoreY = (x, z, y) => {
    // (in the port of Haifa the quays stand straight up from the water, the 30 m heights make slopes of them)
    for (const d of HIL.dry) if (x >= d[0] && x <= d[2] && z >= d[1] && z <= d[3]) return y;   // a quay the story builds out to its own straight edge
    const port = z < -46000 && z > -49000 && x > -900 && x < 4600; if (y >= (port ? 7 : 0.6)) return y; const A = D.land.all; let k = 0, reg = false;
    for (const r of D.regs) { const b = r.box; if (x < b[0] || x >= b[2] || z < b[1] || z >= b[3]) continue; const L = D.land.reg[r.name]; k = seaIn(L, (x - L.x0) / L.cell - 0.5, (z - L.z0) / L.cell - 0.5); reg = true; break; }
    if (!reg) k = seaIn(A, (x - A.x0) / A.cell, (z - A.z0) / A.cell); else if (k < 1 && y < 0.35) k = Math.max(k, seaIn(A, (x - A.x0) / A.cell, (z - A.z0) / A.cell) * (1 - Math.max(0, y) / 0.35));
    return k <= 0.4 ? y : y + (Math.min(y, 0) - 2.5 - y) * sstep(0.4, 0.95, k);
  };
  /* ---------------------------------------------------------------- terrain tiles: the height model carved to the roads */
  const tiles = new Map(); let tileTick = 0; const _tw = new Float32Array((TN + 1) * (TN + 1)), _tt = new Float32Array((TN + 1) * (TN + 1));
  const tkey = (i, j) => (i + 2048) * 4096 + (j + 2048);
  // heights of a grid of n x n points from (x0, z0) every `cell` metres, carved to every road of class <= maxCls near it
  // wOut (optional, n * n): how much each point was pulled to a road (0 = untouched ground)
  const _br = [];
  function carve(x0, z0, cell, n, h, maxCls, wOut) {
    const R = D.R, G = R.G, px = R.px, pe = R.pe, W = wOut || (n * n <= _tw.length ? _tw : new Float32Array(n * n)), T = n * n <= _tt.length ? _tt : new Float32Array(n * n), span = (n - 1) * cell;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const x = x0 + i * cell, z = z0 + j * cell; let y = demH(x, z); if (HIL.marks) y = HIL.marks.land(x, z, y); if (y < 0.6 || (y < 7 && z < -46000)) y = shoreY(x, z, y); h[k] = wetH(x, z, y); W[k] = 0; }
    let nb = _br.length = 0; const q = ++R.q, i0 = clamp(Math.floor((x0 - G.x0) / G.s), 0, G.nx - 1), i1 = clamp(Math.floor((x0 + span - G.x0) / G.s), 0, G.nx - 1), j0 = clamp(Math.floor((z0 - G.z0) / G.s), 0, G.nz - 1), j1 = clamp(Math.floor((z0 + span - G.z0) / G.s), 0, G.nz - 1);
    for (let cj = j0; cj <= j1; cj++) for (let ci = i0; ci <= i1; ci++) { const c = cj * G.nx + ci;
      for (let s = G.st[c], s1 = G.st[c + 1]; s < s1; s++) { const p = G.it[s]; if (R.stamp[p] === q) continue; R.stamp[p] = q; const e = pe[p], cl = R.cls[e]; if (cl > maxCls) continue; if (R.fl[e] & FL.bridge) { nb = _br.push(p); continue; }
        const hw = R.w[e] * 0.125 + R.sw[e] * 0.1, road = cl <= 8, bench = hw + (road ? Math.max(5, cell * 1.25) : Math.max(0.6, cell * 0.8)), blend = bench + (road ? 8 + hw * 1.5 + cell : 2.5 + cell), drop = road ? 0.14 + (cell > 4 ? cell * 0.04 : 0) : 0.04;
        const o = p * 3, ax = px[o], ay = px[o + 1], az = px[o + 2], dx = px[o + 3] - ax, dy = px[o + 4] - ay, dz = px[o + 5] - az, L2 = dx * dx + dz * dz;
        const a0 = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - blend - x0) / cell)), a1 = Math.min(n - 1, Math.floor((Math.max(ax, ax + dx) + blend - x0) / cell)), b0 = Math.max(0, Math.ceil((Math.min(az, az + dz) - blend - z0) / cell)), b1 = Math.min(n - 1, Math.floor((Math.max(az, az + dz) + blend - z0) / cell));
        for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const x = x0 + i * cell, z = z0 + j * cell; let t = L2 > 1e-6 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const d = hyp(ax + dx * t - x, az + dz * t - z); if (d >= blend) continue; const w = d <= bench ? 1 : 1 - sstep(bench, blend, d), tg = ay + dy * t - drop, k = j * n + i;
          if (w > W[k] + 1e-3 || (w > 0.999 && W[k] > 0.999 && tg < T[k])) { W[k] = w; T[k] = tg; } } } }
    for (let k = 0; k < n * n; k++) if (W[k] > 0) h[k] += (T[k] - h[k]) * W[k];
    // the height model has the tops of ramps and crossings in it: under a bridge the ground stays below the deck
    for (let b = 0; b < nb; b++) { const p = _br[b], e = pe[p], hw = R.w[e] * 0.125 + R.sw[e] * 0.1 + Math.max(1.6, cell * 1.1), blend = hw + 10, o = p * 3, ax = px[o], ay = px[o + 1], az = px[o + 2], dx = px[o + 3] - ax, dy = px[o + 4] - ay, dz = px[o + 5] - az, L2 = dx * dx + dz * dz;
      const a0 = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - blend - x0) / cell)), a1 = Math.min(n - 1, Math.floor((Math.max(ax, ax + dx) + blend - x0) / cell)), b0 = Math.max(0, Math.ceil((Math.min(az, az + dz) - blend - z0) / cell)), b1 = Math.min(n - 1, Math.floor((Math.max(az, az + dz) + blend - z0) / cell));
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const x = x0 + i * cell, z = z0 + j * cell; let t = L2 > 1e-6 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = hyp(ax + dx * t - x, az + dz * t - z); if (d >= blend) continue; const top = ay + dy * t - 0.45 + Math.max(0, d - hw) * 0.7, k = j * n + i; if (h[k] > top) { h[k] = top; if (W[k] < 0.05) W[k] = 0.05; } } }
    // what the story digs out of a slope after the roads have shaped it (HIL.digs: { x0, z0, x1, z1, at(x, z, y) -> y }): a house built into a hill below its street
    for (const d of HIL.digs) { if (d.x0 > x0 + span || d.x1 < x0 || d.z0 > z0 + span || d.z1 < z0) continue; for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) h[k] = d.at(x0 + i * cell, z0 + j * cell, h[k]); }
    return h;
  }
  HIL.carve = carve;
  function tile(ti, tj) {
    const k = tkey(ti, tj); let t = tiles.get(k); if (t) { t.q = ++tileTick; return t; }
    t = { h: carve(ti * TS, tj * TS, TC, TN + 1, new Float32Array((TN + 1) * (TN + 1)), 10), q: ++tileTick, i: ti, j: tj }; tiles.set(k, t);
    if (tiles.size > 1500) { const a = Array.from(tiles.entries()).sort((p, q) => p[1].q - q[1].q); for (let i = 0; i < 400; i++) tiles.delete(a[i][0]); }
    return t;
  }
  HIL.tile = tile;
  function terrainH(x, z) {
    const ti = Math.floor(x / TS), tj = Math.floor(z / TS), h = tile(ti, tj).h, fx = (x - ti * TS) / TC, fz = (z - tj * TS) / TC, i = Math.min(TN - 1, Math.floor(fx)), j = Math.min(TN - 1, Math.floor(fz)), u = fx - i, v = fz - j, n = TN + 1, o = j * n + i;
    return u + v <= 1 ? h[o] + (h[o + 1] - h[o]) * u + (h[o + n] - h[o]) * v : h[o + n + 1] + (h[o + n] - h[o + n + 1]) * (1 - u) + (h[o + 1] - h[o + n + 1]) * (1 - v);
  }
  HIL.terrainH = terrainH;
  HIL.ref = (x, y, z) => { refX = x; refY = y; refZ = z; };
  function ground(x, z, yRef) {
    if (yRef === undefined) yRef = Math.abs(x - refX) < 80 && Math.abs(z - refZ) < 80 ? refY : NaN;
    const r = roadAt(x, z, yRef, true, true); if (HIL.marks) { const y = HIL.marks.deck(x, z, yRef); if (y === y && !(r && !(Math.abs(y - yRef) < Math.abs(r.y - yRef)))) return y; } if (r) return r.y + (r.d > r.hw ? 0.15 : 0);
    return terrainH(x, z);
  }
  HIL.ground = ground;
  // how much of the ground here is a pond or a river (0..1, from the 10 m class cells, smoothed): the drawn bank is where it passes one half
  HIL.wetK = (x, z) => { for (const r of D.regs) { const b = r.box; if (x < b[0] || x >= b[2] || z < b[1] || z >= b[3]) continue; const L = D.land.reg[r.name], u = (x - L.x0) / L.cell - 0.5, v = (z - L.z0) / L.cell - 0.5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, w = (a, c) => a >= 0 && c >= 0 && a < L.nx && c < L.nz && L.g[c * L.nx + a] === 8 ? 1 : 0;
      const a = w(i, j), b1 = w(i + 1, j), c = w(i, j + 1), d = w(i + 1, j + 1); return a + b1 + c + d === 0 ? 0 : (a * (1 - fx) + b1 * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz; } return landAt(x, z) === 8 ? 1 : 0; };
  // the level a pond or a river lies at: the lowest ground of its own cells within 40 m, smoothed (the height model has the trees of the banks in it)
  function wetLev(L) { const g = L.g, nx = L.nx, nz = L.nz, W = L.wl = new Map(), raw = new Map(), pick = (M, i, j, r, f) => { for (let b = Math.max(0, j - r); b <= Math.min(nz - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(nx - 1, i + r); a++) { const v = M.get(b * nx + a); if (v !== undefined) f(v); } };
    for (let k = 0; k < g.length; k++) if (g[k] === 8) raw.set(k, demH(L.x0 + (k % nx + 0.5) * L.cell, L.z0 + (Math.floor(k / nx) + 0.5) * L.cell));
    const low = new Map(); for (const k of raw.keys()) { let m = 1e9; pick(raw, k % nx, Math.floor(k / nx), 4, v => { if (v < m) m = v; }); low.set(k, m); }
    for (const k of low.keys()) { let s = 0, n = 0; pick(low, k % nx, Math.floor(k / nx), 3, v => { s += v; n++; }); W.set(k, Math.max(-0.3, s / n - 0.35)); } return W; }
  function wetH(x, z, y) { const w = HIL.wetK(x, z); if (w <= 0.02) return y; for (const r of D.regs) { const b = r.box; if (x < b[0] || x >= b[2] || z < b[1] || z >= b[3]) continue; const L = D.land.reg[r.name], W = L.wl || wetLev(L), i = Math.floor((x - L.x0) / L.cell - 0.5), j = Math.floor((z - L.z0) / L.cell - 0.5); let s = 0, n = 0; for (let b2 = 0; b2 < 2; b2++) for (let a = 0; a < 2; a++) { const v = W.get((j + b2) * L.nx + i + a); if (v !== undefined) { s += v; n++; } } if (n) return y + (s / n - y) * sstep(0.06, 0.52, w); } return y; }
  // is this too deep to walk or drive: the sea past the knees, a pond, a river. A road or a bridge over it (y = the height of whoever asks) is dry
  HIL.wet = (x, z, y) => { if (HIL.marks && HIL.marks.pool(x, z)) return true; const lc = landAt(x, z); if (lc !== 8 && lc !== 9 && lc !== 10 && HIL.wetK(x, z) < 0.5) return false; if (roadAt(x, z, y === undefined ? NaN : y, 2.5)) return false; return (lc >= 8 && lc <= 10 && terrainH(x, z) < -0.95) || HIL.wetK(x, z) >= 0.5; };

  /* ---------------------------------------------------------------- buildings: fetched by region, indexed in 64 m cells */
  HIL.needRegion = function (name) {
    const B = D.B; if (B[name]) return B[name].ready;
    const b = B[name] = { name, ok: false, n: 0 };
    b.ready = get('il_b_' + name + HIL.PK).then(buf => { const pk = unpack(buf), A = pk.A, n = pk.meta.count, v0 = new Uint32Array(n + 1), bb = new Float32Array(n * 4), grid = new Map();
      for (let i = 0; i < n; i++) v0[i + 1] = v0[i] + A.bn[i];
      for (let i = 0; i < n; i++) { const ox = A.bo[i * 2], oz = A.bo[i * 2 + 1]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = v0[i]; k < v0[i + 1]; k++) { const x = ox + A.bv[k * 2] * 0.05, z = oz + A.bv[k * 2 + 1] * 0.05; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        bb[i * 4] = x0; bb[i * 4 + 1] = z0; bb[i * 4 + 2] = x1; bb[i * 4 + 3] = z1;
        for (let cj = Math.floor(z0 / 64); cj <= Math.floor(z1 / 64); cj++) for (let ci = Math.floor(x0 / 64); ci <= Math.floor(x1 / 64); ci++) { const key = tkey(ci, cj); let l = grid.get(key); if (!l) grid.set(key, l = []); l.push(i); } }
      Object.assign(b, { ok: true, n, kinds: pk.meta.kinds, forms: pk.meta.forms || null, bo: A.bo, bn: A.bn, bh: A.bh, bk: A.bk, bf: A.bf, bs: A.bs || null, bv: A.bv, v0, bb, grid, base: new Float32Array(n).fill(NaN), est: pk.meta.estimated }); b.lift = liftsOf(b); return b; })
      .catch(e => { console.error(e); b.failed = true; return b; });
    return b.ready;
  };
  // the building packs that can hold something at a point
  const packsAt = HIL.packsAt = (x, z, out) => { out.length = 0; const r = regionOf(x, z); if (r && D.B[r] && D.B[r].ok) out.push(D.B[r]); if (D.B.road && D.B.road.ok) out.push(D.B.road); return out; };
  // where a building stands: its floor a little above the highest ground under its corners, its walls down to the lowest
  function baseOf(b, i) {
    let y = b.base[i]; if (y === y) return y; let lo = 1e9, hi = -1e9; const ox = b.bo[i * 2], oz = b.bo[i * 2 + 1];
    for (let k = b.v0[i]; k < b.v0[i + 1]; k++) { const g = terrainH(ox + b.bv[k * 2] * 0.05, oz + b.bv[k * 2 + 1] * 0.05); if (g < lo) lo = g; if (g > hi) hi = g; }
    y = b.base[i] = Math.min(hi, lo + 2.4) + 0.15; return y;
  }
  HIL.baseOf = baseOf;
  // point in the footprint of building i
  function inFoot(b, i, x, z) {
    if (x < b.bb[i * 4] || x > b.bb[i * 4 + 2] || z < b.bb[i * 4 + 1] || z > b.bb[i * 4 + 3]) return false; const ox = b.bo[i * 2], oz = b.bo[i * 2 + 1], k0 = b.v0[i], k1 = b.v0[i + 1]; let inside = false;
    for (let k = k0, j = k1 - 1; k < k1; j = k++) { const xi = ox + b.bv[k * 2] * 0.05, zi = oz + b.bv[k * 2 + 1] * 0.05, xj = ox + b.bv[j * 2] * 0.05, zj = oz + b.bv[j * 2 + 1] * 0.05; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; } return inside;
  }
  // buildings over a covered road (a square on pillars, a passage under a tower): they begin above the road, on pillars -> Map(i -> { y the underside, ux, uz the road's direction })
  function liftsOf(b) {
    const R = D.R, out = new Map(); if (!R || !R.fl) return out;
    for (let e = 0; e < R.nE; e++) { if (!(R.fl[e] & FL.tunnel) || R.cls[e] > 7) continue; const hw = R.w[e] * 0.125 + 0.4;
      for (let k = R.p0[e]; k < R.p0[e] + R.pn[e] - 1; k++) { const px = R.px, ax = px[k * 3], ay = px[k * 3 + 1], az = px[k * 3 + 2], dx = px[k * 3 + 3] - ax, dy = px[k * 3 + 4] - ay, dz = px[k * 3 + 5] - az, L = hyp(dx, dz); if (L < 0.2) continue;
        for (let s = 0; s <= L; s += 3) for (const f of [-1, 0, 1]) { const x = ax + dx * s / L - dz / L * hw * f, z = az + dz * s / L + dx / L * hw * f, l = b.grid.get(tkey(Math.floor(x / 64), Math.floor(z / 64))); if (!l) continue;
          for (const i of l) { if (!inFoot(b, i, x, z)) continue; const y = ay + dy * s / L + 5.1, q = out.get(i); if (!q) out.set(i, { y, ux: dx / L, uz: dz / L, cols: null, gone: undefined }); else if (y > q.y) q.y = y; } } } }
    return out;
  }
  // -> null, or the lift of building i ({ y, gone: nothing of it is left above the road, cols: [[x, z] ...] its pillars })
  const liftOf = HIL.liftOf = (b, i) => {
    const q = b.lift && b.lift.size ? b.lift.get(i) : null; if (!q) return null; if (q.gone !== undefined) return q;
    q.gone = baseOf(b, i) + b.bh[i] * 0.1 < q.y + 1.2; q.cols = []; if (q.gone) return q;
    const x0 = b.bb[i * 4], z0 = b.bb[i * 4 + 1], x1 = b.bb[i * 4 + 2], z1 = b.bb[i * 4 + 3], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = hyp(x1 - x0, z1 - z0) / 2, n = Math.ceil(r / 8.5);
    for (let a = -n; a <= n; a++) for (let c = -n; c <= n; c++) { const x = cx + (q.ux * a - q.uz * c) * 8.5, z = cz + (q.uz * a + q.ux * c) * 8.5; let ok = !roadAt(x, z, NaN, 1.1, false); for (let u = 0; u < 4 && ok; u++) ok = inFoot(b, i, x + [0.9, -0.9, 0, 0][u], z + [0, 0, 0.9, -0.9][u]); if (ok && q.cols.length < 60) q.cols.push([x, z]); }
    return q;
  };
  const _pk = [], _pool = []; let _bq = 0;
  function solids(x, z, r, out) {
    out.length = 0; let n = 0; const R2 = r + 0.7;
    for (const b of packsAt(x, z, _pk)) { if (!b.seen) b.seen = new Uint32Array(b.n); const q = ++_bq;
      for (let cj = Math.floor((z - R2) / 64); cj <= Math.floor((z + R2) / 64); cj++) for (let ci = Math.floor((x - R2) / 64); ci <= Math.floor((x + R2) / 64); ci++) { const l = b.grid.get(tkey(ci, cj)); if (!l) continue;
        for (let a = 0; a < l.length; a++) { const i = l[a]; if (b.seen[i] === q) continue; b.seen[i] = q; if (x + R2 < b.bb[i * 4] || x - R2 > b.bb[i * 4 + 2] || z + R2 < b.bb[i * 4 + 1] || z - R2 > b.bb[i * 4 + 3]) continue;
          const lf = liftOf(b, i); if (lf) { if (lf.gone) continue; for (const p of lf.cols) { if (Math.abs(p[0] - x) > R2 + 0.5 || Math.abs(p[1] - z) > R2 + 0.5 || n > 390) continue; let c = _pool[n]; if (!c) c = _pool[n] = { minX: 0, minZ: 0, maxX: 0, maxZ: 0, y0: 0, y1: 0, flat: false, kind: 'building' }; c.minX = p[0] - 0.4; c.maxX = p[0] + 0.4; c.minZ = p[1] - 0.4; c.maxZ = p[1] + 0.4; c.y0 = lf.y - 14; c.y1 = lf.y; c.kind = 'building'; out.push(c); n++; } }
          const ox = b.bo[i * 2], oz = b.bo[i * 2 + 1], k0 = b.v0[i], k1 = b.v0[i + 1], y0 = lf ? lf.y - 0.2 : baseOf(b, i) - 3, y1 = baseOf(b, i) + b.bh[i] * 0.1;
          for (let k = k0; k < k1; k++) { const k2 = k + 1 < k1 ? k + 1 : k0, ax = ox + b.bv[k * 2] * 0.05, az = oz + b.bv[k * 2 + 1] * 0.05, dx = ox + b.bv[k2 * 2] * 0.05 - ax, dz = oz + b.bv[k2 * 2 + 1] * 0.05 - az, L = hyp(dx, dz); if (L < 0.05) continue;
            const s = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, L), d = hyp(ax + dx / L * s - x, az + dz / L * s - z); if (d > R2) continue;
            // the stretch of this wall within reach, as boxes of 0.9 m
            const half = Math.sqrt(R2 * R2 - d * d) + 0.5, s0 = Math.max(0, s - half), s1 = Math.min(L, s + half), m = Math.max(1, Math.ceil((s1 - s0) / 0.9));
            for (let u = 0; u <= m; u++) { const ss = s0 + (s1 - s0) * u / m, cx = ax + dx / L * ss, cz = az + dz / L * ss; let c = _pool[n]; if (!c) c = _pool[n] = { minX: 0, minZ: 0, maxX: 0, maxZ: 0, y0: 0, y1: 0, flat: false, kind: 'building' };
              c.minX = cx - 0.5; c.maxX = cx + 0.5; c.minZ = cz - 0.5; c.maxZ = cz + 0.5; c.y0 = y0; c.y1 = y1; c.kind = 'building'; out.push(c); n++; if (n > 400) return n; } } } } }
    for (const e of HIL.extra) if (x + R2 > e.x0 && x - R2 < e.x1 && z + R2 > e.z0 && z - R2 < e.z1) { let c = _pool[n]; if (!c) c = _pool[n] = { minX: 0, minZ: 0, maxX: 0, maxZ: 0, y0: 0, y1: 0, flat: false, kind: 'building' }; c.minX = e.x0; c.maxX = e.x1; c.minZ = e.z0; c.maxZ = e.z1; c.y0 = e.y0; c.y1 = e.y1; c.kind = 'building'; out.push(c); n++; }
    // the parapets of a bridge: a row of small boxes along both edges of a deck near the asker's own height
    { const R = D.R, G = R.G, px = R.px, ci = Math.floor((x - G.x0) / G.s), cj = Math.floor((z - G.z0) / G.s); if (ci >= 0 && cj >= 0 && ci < G.nx && cj < G.nz) { const c = cj * G.nx + ci;
        for (let k = G.st[c]; k < G.st[c + 1] && n < 380; k++) { const p = G.it[k], e = R.pe[p]; if (!(R.fl[e] & FL.bridge) || R.cls[e] > 8) continue; const o = p * 3, ax = px[o], az = px[o + 2], dx = px[o + 3] - ax, dz = px[o + 5] - az, L = hyp(dx, dz); if (L < 0.1) continue;
          const hw = R.w[e] * 0.125 + 0.35, s = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, L), d = hyp(ax + dx / L * s - x, az + dz / L * s - z); if (d > hw + R2 + 0.6) continue; const yy = px[o + 1] + (px[o + 4] - px[o + 1]) * s / L, nx = -dz / L, nz = dx / L;
          for (const f of [-1, 1]) for (const wl of wallAlong(p, f)) for (let u = Math.max(wl[0], s - R2 - 1); u <= Math.min(wl[1], s + R2 + 1); u += 0.9) { let c2 = _pool[n]; if (!c2) c2 = _pool[n] = { minX: 0, minZ: 0, maxX: 0, maxZ: 0, y0: 0, y1: 0, flat: false, kind: 'building' }; const cx = ax + dx / L * u + nx * hw * f, cz = az + dz / L * u + nz * hw * f;
            c2.minX = cx - 0.5; c2.maxX = cx + 0.5; c2.minZ = cz - 0.5; c2.maxZ = cz + 0.5; c2.y0 = yy - 0.6; c2.y1 = yy + 1.1; c2.kind = 'parapet'; out.push(c2); n++; } } } }
    // the middle of a roundabout
    const RB = D.R.rb; if (RB.length && HIL._rbg) { const l = HIL._rbg.get(tkey(Math.floor(x / 256), Math.floor(z / 256))); if (l) for (const i of l) { const cx = RB[i * 4], cy = RB[i * 4 + 1], cz = RB[i * 4 + 2], rr = HIL.rbIsland(i); if (rr < 1.2 || hyp(cx - x, cz - z) > rr + R2) continue;
        for (let u = 0; u < 3; u++) { let c = _pool[n]; if (!c) c = _pool[n] = { minX: 0, minZ: 0, maxX: 0, maxZ: 0, y0: 0, y1: 0, flat: false, kind: 'building' }; const hx = u === 0 ? rr * 0.71 : u === 1 ? rr * 0.96 : rr * 0.3, hz = u === 0 ? rr * 0.71 : u === 1 ? rr * 0.3 : rr * 0.96;
          c.minX = cx - hx; c.maxX = cx + hx; c.minZ = cz - hz; c.maxZ = cz + hz; c.y0 = cy - 2; c.y1 = cy + 0.9; c.kind = 'island'; out.push(c); n++; } } }
    return n;
  }
  HIL.solids = solids;
  // the island in the middle of roundabout i: its radius (the ring's centre line radius less half the ring and a gutter)
  // the island's radius: inside the nearest stretch of the ring. A one-way loop round a block is marked as a roundabout in some places: no circle, so no island (0)
  HIL.rbIsland = i => { const R = D.R; if (!R.rbw) { const n = R.rb.length / 4, px = R.px; R.rbw = new Float32Array(n).fill(7); R.rbd = new Float32Array(n).fill(1e9);
      for (let e = 0; e < R.nE; e++) { const k = R.rbi[e] - 1; if (k < 0) continue; R.rbw[k] = R.w[e] * 0.25; const cx = R.rb[k * 4], cz = R.rb[k * 4 + 2]; for (let q = R.p0[e]; q < R.p0[e] + R.pn[e] - 1; q++) { const ax = px[q * 3] - cx, az = px[q * 3 + 2] - cz, dx = px[q * 3 + 3] - cx - ax, dz = px[q * 3 + 5] - cz - az, L2 = dx * dx + dz * dz, u = L2 > 0 ? clamp(-(ax * dx + az * dz) / L2, 0, 1) : 0, d = hyp(ax + dx * u, az + dz * u); if (d < R.rbd[k]) R.rbd[k] = d; } } }
    const rr = R.rb[i * 4 + 3], d = R.rbd[i]; if (d < 1e8 && rr > 10 && d < rr * 0.8) {   // out of round: an oval roundabout, or a loop round a block? houses inside tell
      if (!R.rbh) R.rbh = new Int8Array(R.rb.length / 4); if (!R.rbh[i]) { const cx = R.rb[i * 4], cz = R.rb[i * 4 + 2], pk = packsAt(cx, cz, []); const rn = regionOf(cx, cz); if (!pk.length || (rn && !(D.B[rn] && D.B[rn].ok))) return 0; let h = rr > 28 ? 1 : 0; for (let u = 0; u < 17 && !h; u++) { const q = u ? d * (u > 8 ? 0.8 : 0.45) : 0, an = u * 0.785, y = roofAt(cx + Math.cos(an) * q, cz + Math.sin(an) * q); if (y === y) h = 1; } R.rbh[i] = h ? 2 : 1; } if (R.rbh[i] === 2) return 0; }
    return Math.min(rr, d * 1.03) - R.rbw[i] / 2 - 0.3; };
  function rbGrid() { const RB = D.R.rb, g = HIL._rbg = new Map(); for (let i = 0; i < RB.length / 4; i++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = tkey(Math.floor(RB[i * 4] / 256) + a, Math.floor(RB[i * 4 + 2] / 256) + b); let l = g.get(k); if (!l) g.set(k, l = []); l.push(i); } }
  // is a point inside a building? -> the height of its roof, or NaN
  /* what the story itself puts on the map - a fictional house on an open plot, the opening of a lookout. extra: boxes that stop cars and walkers
     ({ x0, z0, x1, z1, y0, y1, roof }: roof = nobody walks in, the camera stays out); clear: ground kept free of the generated trees
     ([x0, z0, x1, z1], or { x, z, r } and { x, z, fx, fz, len, w } = a strip that opens from a point along f) */
  HIL.extra = []; HIL.clear = []; HIL.plant = []; HIL.cuts = []; HIL.dry = []; HIL.digs = [];   // plant: [x, z, kind (ilgeo's list), scale] - trees of the story's own gardens
  HIL.keepOut = (x, z) => { for (const c of HIL.clear) { if (c.length) { if (x > c[0] && x < c[2] && z > c[1] && z < c[3]) return true; continue; } const dx = x - c.x, dz = z - c.z; if (c.r) { if (dx * dx + dz * dz < c.r * c.r) return true; continue; } const a = dx * c.fx + dz * c.fz, b = Math.abs(dx * c.fz - dz * c.fx); if (a > 0 && a < c.len && b < 2 + a * c.w) return true; } return false; };
  HIL.blockAt = (x, z, r) => { for (const e of HIL.extra) if (x > e.x0 - r && x < e.x1 + r && z > e.z0 - r && z < e.z1 + r) return true; return false; };
  function roofAt(x, z) {
    for (const e of HIL.extra) if (e.roof && x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1) return e.y1;
    for (const b of packsAt(x, z, _pk)) { const l = b.grid.get(tkey(Math.floor(x / 64), Math.floor(z / 64))); if (!l) continue;
      for (let a = 0; a < l.length; a++) { const i = l[a]; if (x < b.bb[i * 4] || x > b.bb[i * 4 + 2] || z < b.bb[i * 4 + 1] || z > b.bb[i * 4 + 3]) continue;
        const ox = b.bo[i * 2], oz = b.bo[i * 2 + 1], k0 = b.v0[i], k1 = b.v0[i + 1]; let inside = false;
        for (let k = k0, j = k1 - 1; k < k1; j = k++) { const xi = ox + b.bv[k * 2] * 0.05, zi = oz + b.bv[k * 2 + 1] * 0.05, xj = ox + b.bv[j * 2] * 0.05, zj = oz + b.bv[j * 2 + 1] * 0.05; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; }
        if (inside && !(b.lift.size && b.lift.has(i))) return baseOf(b, i) + b.bh[i] * 0.1; } }
    return NaN;
  }
  HIL.roofAt = roofAt;
  // the buildings within r of a point: [{ poly: [[x, z] ...], y0, y1 }] (for a scene that needs their shapes, e.g. a fight in a real yard)
  HIL.buildingsNear = (x, z, r) => { const out = [], seen = new Set(); for (const b of packsAt(x, z, _pk)) for (let i = 0; i < b.bb.length / 4; i++) { if (b.bb[i * 4] > x + r || b.bb[i * 4 + 2] < x - r || b.bb[i * 4 + 1] > z + r || b.bb[i * 4 + 3] < z - r) continue; const key = b.bb[i * 4].toFixed(1) + '|' + b.bb[i * 4 + 1].toFixed(1); if (seen.has(key)) continue; seen.add(key);
      const poly = []; for (let k = b.v0[i]; k < b.v0[i + 1]; k++) poly.push([b.bo[i * 2] + b.bv[k * 2] * 0.05, b.bo[i * 2 + 1] + b.bv[k * 2 + 1] * 0.05]); const y0 = baseOf(b, i); out.push({ poly, y0, y1: y0 + b.bh[i] * 0.1 }); } return out; };
  const _hit = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, mat: 'concrete', col: null };
  function ray(o, d, max) {
    let best = max === undefined ? 600 : max, hit = false, nx = 0, ny = 1, nz = 0, mat = 'dirt'; const ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z;
    // the ground: march the height field, then refine
    let t = 0, prev = 0; for (let k = 0; k < 200 && t < best; k++) { const px = ox + dx * t, pz = oz + dz * t, gh = ground(px, pz, oy + dy * t + 0.5), dh = oy + dy * t - gh;
      if (dh < 0.04) { let a = prev, b = t; for (let r = 0; r < 6; r++) { const m = (a + b) / 2; if (oy + dy * m - ground(ox + dx * m, oz + dz * m, oy + dy * m + 0.5) < 0.04) b = m; else a = m; } best = b; hit = true;
        const hx = ox + dx * b, hz = oz + dz * b, e = 1.5, gx = terrainH(hx + e, hz) - terrainH(hx - e, hz), gz = terrainH(hx, hz + e) - terrainH(hx, hz - e), ln = hyp(gx, 2 * e, gz); nx = -gx / ln; ny = 2 * e / ln; nz = -gz / ln;
        mat = roadAt(hx, hz, NaN, false, true) ? 'concrete' : landAt(hx, hz) === SEA ? 'water' : 'dirt'; break; }
      if (dy >= 0 && dh > 500) break; prev = t; t += Math.max(0.6, dh * 0.7); }
    // the buildings: step along the ray inside their boxes
    const lxz = hyp(dx, dz); if (lxz > 1e-4) for (let s = 1.0; s < best; s += 1.25) { const px = ox + dx * s, pz = oz + dz * s, top = roofAt(px, pz); if (top === top && oy + dy * s < top) { let a = s - 1.25, b = s; for (let r = 0; r < 5; r++) { const m = (a + b) / 2, tp = roofAt(ox + dx * m, oz + dz * m); if (tp === tp && oy + dy * m < tp) b = m; else a = m; }
        best = b; hit = true; nx = -dx / lxz; ny = 0; nz = -dz / lxz; mat = 'concrete'; break; } }
    if (!hit) return null; _hit.t = best; _hit.x = ox + dx * best; _hit.y = oy + dy * best; _hit.z = oz + dz * best; _hit.nx = nx; _hit.ny = ny; _hit.nz = nz; _hit.mat = mat; return _hit;
  }
  HIL.ray = ray;

  /* ---------------------------------------------------------------- the road graph: nearest road, A* */
  HIL.edge = e => { const R = D.R, f = R.fl[e]; return { cls: R.cls[e], name: R.names[R.nm[e]], w: R.w[e] * 0.25, lanes: R.ln[e], oneway: (f & 1) ? 1 : (f & 2) ? -1 : 0, bridge: !!(f & 4), tunnel: !!(f & 8), link: !!(f & 16), roundabout: R.rbi[e], closed: !!(f & 64), unpaved: !!(f & 128), region: R.rg[e] ? R.meta.regions[R.rg[e] - 1] : null, len: R.len[e], kmh: R.sp[e], a: R.ea[e], b: R.eb[e] }; };
  const _nr = { e: -1, p: 0, t: 0, x: 0, y: 0, z: 0, d: 0 };
  // o: { maxCls = 8 (tracks included), minCls = 0, r = 400, main: true = only the connected main network }
  function nearest(x, z, o) {
    const R = D.R, G = R.G, px = R.px, pe = R.pe, maxC = o && o.maxCls !== undefined ? o.maxCls : 8, minC = o && o.minCls || 0, rad = o && o.r || 400, mn = o && o.main ? R.main : null; let bd = 1e18, be = -1, bp = 0, bt = 0;
    const ci = Math.floor((x - G.x0) / G.s), cj = Math.floor((z - G.z0) / G.s), rings = Math.ceil(rad / G.s);
    for (let ring = 0; ring <= rings; ring++) { if (be >= 0 && bd < (ring - 1) * G.s * ((ring - 1) * G.s)) break;
      for (let j = cj - ring; j <= cj + ring; j++) { if (j < 0 || j >= G.nz) continue; for (let i = ci - ring; i <= ci + ring; i++) { if (i < 0 || i >= G.nx || (Math.abs(i - ci) !== ring && Math.abs(j - cj) !== ring)) continue; const c = j * G.nx + i;
          for (let k = G.st[c], k1 = G.st[c + 1]; k < k1; k++) { const p = G.it[k], e = pe[p], cl = R.cls[e]; if (cl > maxC || cl < minC || (R.fl[e] & FL.closed) || (mn && !(mn[R.ea[e]] && mn[R.eb[e]]))) continue; const q = p * 3, ax = px[q], az = px[q + 2], dx = px[q + 3] - ax, dz = px[q + 5] - az, L2 = dx * dx + dz * dz; let t = L2 > 1e-6 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const d2 = (ax + dx * t - x) * (ax + dx * t - x) + (az + dz * t - z) * (az + dz * t - z); if (d2 < bd) { bd = d2; be = e; bp = p; bt = t; } } } } }
    if (be < 0 || bd > rad * rad) return null; const q = bp * 3; _nr.e = be; _nr.p = bp; _nr.t = bt; _nr.x = px[q] + (px[q + 3] - px[q]) * bt; _nr.y = px[q + 1] + (px[q + 4] - px[q + 1]) * bt; _nr.z = px[q + 2] + (px[q + 5] - px[q + 2]) * bt; _nr.d = Math.sqrt(bd); return _nr;
  }
  HIL.nearest = nearest;
  // metres from the start of edge e to the point (p, t) on it
  const along = (e, p, t) => { const R = D.R, px = R.px; let s = 0; for (let i = R.p0[e]; i < p; i++) s += hyp(px[i * 3 + 3] - px[i * 3], px[i * 3 + 5] - px[i * 3 + 2]); return s + hyp(px[p * 3 + 3] - px[p * 3], px[p * 3 + 5] - px[p * 3 + 2]) * t; };
  let _g = null, _f = null, _from = null, _mark = null, _mq = 0;
  // o: { maxCls = 8, foot: true = one-way streets both ways (a walker), avoid: fn(e) -> extra seconds }
  function route(ax, az, bx, bz, o) {
    o = o || {}; const R = D.R, A = nearest(ax, az, { maxCls: o.maxCls, r: 1500, main: !o.foot }); if (!A) return null; const a = { e: A.e, p: A.p, t: A.t, x: A.x, y: A.y, z: A.z }, Bn = nearest(bx, bz, { maxCls: o.maxCls, r: 1500, main: !o.foot }); if (!Bn) return null; const b = { e: Bn.e, p: Bn.p, t: Bn.t, x: Bn.x, y: Bn.y, z: Bn.z };
    if (!_g) { _g = new Float32Array(R.nN); _f = new Float32Array(R.nN); _from = new Int32Array(R.nN); _mark = new Uint32Array(R.nN); }
    const q = ++_mq, sp = e => Math.max(4, R.sp[e]) / 3.6, sa = along(a.e, a.p, a.t), sb = along(b.e, b.p, b.t), fwd = e => o.foot || !(R.fl[e] & FL.back), back = e => o.foot || !(R.fl[e] & FL.fwd);
    const tx = R.nx, hx = b.x, hz = b.z, heur = n => hyp(tx[n * 3] - hx, tx[n * 3 + 2] - hz) / 33.4;
    // the same edge, the goal ahead: no graph needed
    if (a.e === b.e && ((sb >= sa && fwd(a.e)) || (sb <= sa && back(a.e)))) return polyline(a, b, [], 0);
    const heap = [], push = (n, g, from) => { if (_mark[n] === q && _g[n] <= g) return; _mark[n] = q; _g[n] = g; _from[n] = from; _f[n] = g + heur(n); let i = heap.length; heap.push(n); while (i > 0) { const p = (i - 1) >> 1; if (_f[heap[p]] <= _f[n]) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; const n = heap.length; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && _f[heap[c + 1]] < _f[heap[c]]) c++; if (_f[heap[c]] >= _f[last]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
    if (fwd(a.e)) push(R.eb[a.e], (R.len[a.e] - sa) / sp(a.e), -1); if (back(a.e)) push(R.ea[a.e], sa / sp(a.e), -2);
    let endN = -1, endG = 1e18; const tb = R.eb[b.e], ta = R.ea[b.e];
    for (let it = 0; heap.length && it < 400000; it++) { const n = pop(), g = _g[n]; if (g >= endG) break; if (_f[n] < g) continue;      // (stale entries carry an older f)
      if (n === ta && fwd(b.e)) { const c = g + sb / sp(b.e); if (c < endG) { endG = c; endN = n; } } if (n === tb && back(b.e)) { const c = g + (R.len[b.e] - sb) / sp(b.e); if (c < endG) { endG = c; endN = n; } }
      for (let k = R.as[n]; k < R.as[n + 1]; k++) { const ed = R.ae[k], e = ed >> 1, rev = ed & 1, f = R.fl[e]; if ((f & FL.closed) || R.cls[e] > (o.maxCls === undefined ? 8 : o.maxCls)) continue; if (!o.foot && (rev ? (f & FL.fwd) : (f & FL.back))) continue;
        const m = rev ? R.ea[e] : R.eb[e]; push(m, g + R.len[e] / sp(e) + (o.avoid ? o.avoid(e) : 0), ed); } }
    if (endN < 0) return null;
    const path = []; let n = endN; for (let guard = 0; guard < 200000; guard++) { const ed = _from[n]; if (ed < 0) break; path.push(ed); n = (ed & 1) ? R.eb[ed >> 1] : R.ea[ed >> 1]; } path.reverse();
    return polyline(a, b, path, endG, _from[n], endN);
  }
  function polyline(a, b, path, sec, first, endN) {
    const R = D.R, px = R.px, pts = [], edges = []; let len = 0; const add = (x, y, z) => { const n = pts.length; if (n) { const l = hyp(x - pts[n - 1][0], z - pts[n - 1][2]); if (l < 0.05) return; len += l; } pts.push([x, y, z]); };
    const span = (e, i0, i1) => { if (i0 <= i1) for (let i = i0; i <= i1; i++) add(px[i * 3], px[i * 3 + 1], px[i * 3 + 2]); else for (let i = i0; i >= i1; i--) add(px[i * 3], px[i * 3 + 1], px[i * 3 + 2]); };
    add(a.x, a.y, a.z);
    if (!path.length && first === undefined) { edges.push(a.e, along(b.e, b.p, b.t) >= along(a.e, a.p, a.t) ? 0 : 1); if (b.p > a.p) span(a.e, a.p + 1, b.p); else if (b.p < a.p) span(a.e, a.p, b.p + 1); add(b.x, b.y, b.z); return { pts, len, sec: len / (Math.max(4, R.sp[a.e]) / 3.6), edges }; }
    const e0 = a.e, p00 = R.p0[e0], p01 = p00 + R.pn[e0] - 1; if (first === -1) { edges.push(e0, 0); span(e0, a.p + 1, p01); } else { edges.push(e0, 1); span(e0, a.p, p00); }
    for (const ed of path) { const e = ed >> 1, s = R.p0[e], t = s + R.pn[e] - 1; edges.push(e, ed & 1); if (ed & 1) span(e, t, s); else span(e, s, t); }
    const e1 = b.e, s1 = R.p0[e1], t1 = s1 + R.pn[e1] - 1; if (endN === R.ea[e1]) { edges.push(e1, 0); span(e1, s1, b.p); } else { edges.push(e1, 1); span(e1, t1, b.p + 1); } add(b.x, b.y, b.z);
    return { pts, len, sec, edges };
  }
  HIL.route = route;
  HIL.ready = () => { if (!HIL._rbg) rbGrid(); return HIL; };
  HIL.stats = () => ({ phase: HIL.phase, tiles: tiles.size, nodes: D.R ? D.R.nN : 0, edges: D.R ? D.R.nE : 0, points: D.R ? D.R.nP : 0, regions: Object.keys(D.B).filter(k => D.B[k].ok), buildings: Object.keys(D.B).reduce((s, k) => s + (D.B[k].n || 0), 0) });
  HIL.dropTiles = () => { tiles.clear(); };
})();
