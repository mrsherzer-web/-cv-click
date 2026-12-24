/* HIL (the street furniture) — what stands beside the roads of the Israel map, chunk by chunk:
     street-name plates at the corners of named streets, direction boards before the junctions of the main roads (their destinations are
     worked out by following the real road onward to the next named place: nothing is invented), a name board where a road enters a
     place, lamps along the paved streets, signal poles, bus shelters and pylons where the map data has them, a bench and a brown board
     at the mapped viewpoints, a canopy where the data says a fuel station stands (the names on those are invented: no real business
     is named). Yellow number plates for the kit's cars while the game is in Israel.
   HIL.kitKinds          the instanced props (pool kinds 8 and up of ilworld.js)
   HIL.kitBuild(V) / HIL.kitStop(V) / HIL.kitChunk(ox, oz) -> { mesh | null, props: [x, y, z, kind, scale, turn, tint, ...] }
   HIL.kitChunk(ox, oz, true) -> { props, signs } (no mesh: for tests)   HIL.kitDrop(mesh)
   HIL.signDest(node, directedEdge) -> [{ he, en, c, len }]      HIL.plates(on) */
(function () {
  'use strict';
  const HIL = window.HIL, D = HIL.D, G = HIL.G, FL = HIL.FL, hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let T = null, K = null;
  const KT = HIL.KT = { nodes: null, poi: null, rbN: null, pg: null, mat: null, dest: new Map(), q: 'high', plate0: null };
  const key = (i, j) => (i + 4096) * 8192 + (j + 4096), ckey = (x, z) => key(Math.floor(x / 128), Math.floor(z / 128));
  const FONT = '"Arial Hebrew", Arial, "Noto Sans Hebrew", "DejaVu Sans", sans-serif';
  const FUEL = [['תחנת הצומת', '#e0641a'], ['תדלוק הגבעה', '#1e7a4a'], ['מנוע ירוק', '#2a8a3a'], ['תדלוק הוואדי', '#c8321e']];

  /* ---------------------------------------------------------------- the instanced props */
  HIL.kitKinds = [
    { name: 'lamp', cap: { high: 1500, med: 800, low: 360 }, geo(K) { const g = K.geo(); g.col('#9a9ea0').rm(0.5, 0.6).cyl(0, -0.3, 0, 0.11, 0.07, 8.0, 6, { caps: '' }); g.box(0, 7.55, 0.72, 0.08, 0.08, 1.5); g.col('#62666a').rm(0.5, 0.4).box(0, 7.5, 1.5, 0.3, 0.1, 0.62); g.col('#fff0cc').rm(0.3, 0, 10, 1).box(0, 7.47, 1.5, 0.24, 0.035, 0.5); return g.build(); } },
    { name: 'signal', cap: { high: 260, med: 160, low: 80 }, geo(K) { const g = K.geo(); g.col('#3a3d40').rm(0.5, 0.5).cyl(0, -0.3, 0, 0.07, 0.06, 3.0, 6, { caps: '' }); g.col('#16181a').rm(0.6, 0.2).box(0, 2.6, 0.02, 0.3, 0.86, 0.24); g.col('#f2f2f2').rm(0.7, 0).box(0, 2.56, -0.11, 0.42, 0.94, 0.02);
        g.col('#4a1410').rm(0.4, 0).box(0, 3.19, 0.15, 0.17, 0.17, 0.02); g.col('#4a3a10').box(0, 2.92, 0.15, 0.17, 0.17, 0.02); g.col('#38e070').rm(0.3, 0, 5, 0).box(0, 2.65, 0.15, 0.17, 0.17, 0.02); return g.build(); } },
    { name: 'shelter', cap: { high: 90, med: 60, low: 30 }, geo(K) { const g = K.geo(); g.col('#8f9498').rm(0.5, 0.5); for (const x of [-1.5, 1.5]) g.cyl(x, 0, -0.55, 0.045, 0.045, 2.3, 5, { caps: '' }); g.col('#c9ced2').rm(0.4, 0.2).box(0, 2.3, -0.1, 3.3, 0.07, 1.4); g.col('#a9c4d2').rm(0.2, 0.1).box(0, 0.5, -0.6, 3.0, 1.6, 0.03);
        g.col('#7a5a3c').rm(0.8, 0).box(0, 0.42, -0.35, 2.2, 0.06, 0.38); g.col('#8f9498').rm(0.5, 0.5).box(-0.9, 0, -0.35, 0.05, 0.42, 0.3).box(0.9, 0, -0.35, 0.05, 0.42, 0.3); g.cyl(1.95, 0, 0.3, 0.035, 0.035, 2.9, 5, { caps: '' }); g.col('#f2c417').rm(0.6, 0).box(1.95, 2.35, 0.3, 0.5, 0.5, 0.03); return g.build(); } },
    { name: 'bench', cap: { high: 60, med: 40, low: 20 }, geo(K) { const g = K.geo(); g.col('#7a5a3c').rm(0.85, 0).box(0, 0.42, 0, 1.7, 0.06, 0.42).box(0, 0.55, -0.22, 1.7, 0.42, 0.05); g.col('#5a5d60').rm(0.5, 0.5).box(-0.7, 0, 0, 0.06, 0.42, 0.4).box(0.7, 0, 0, 0.06, 0.42, 0.4); return g.build(); } },
    { name: 'fuel', cap: { high: 16, med: 12, low: 8 }, geo(K) { const g = K.geo(); g.col('#dfe2e4').rm(0.5, 0.2); for (const x of [-4.5, 4.5]) for (const z of [-2.2, 2.2]) g.cyl(x, 0, z, 0.16, 0.16, 4.8, 6, { caps: '' }); g.col('#f2f3f4').rm(0.5, 0.1).box(0, 4.8, 0, 12.5, 0.5, 7.2); g.col('#e0641a').rm(0.6, 0).box(0, 4.86, 0, 12.6, 0.2, 7.3); g.col('#fff6dd').rm(0.3, 0, 6, 1).box(0, 4.76, 0, 9, 0.04, 4.4);
        for (const x of [-3, 3]) { g.col('#9a9ea0').rm(0.7, 0.1).box(x, 0, 0, 2.6, 0.16, 1.1); g.col('#f2f3f4').rm(0.4, 0.2).box(x, 0.16, 0, 0.5, 1.5, 0.7); g.col('#22262a').rm(0.3, 0.2).box(x, 1.05, 0.36, 0.36, 0.4, 0.02); } return g.build(); } },
    { name: 'pylon', cap: { high: 40, med: 30, low: 16 }, geo(K) { const g = K.geo(); g.col('#8c9296').rm(0.5, 0.7); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.tube([[sx * 2.6, -0.5, sz * 2.6], [sx * 1.1, 14, sz * 1.1], [sx * 0.45, 30, sz * 0.45]], 0.09, 4, {});
        for (const y of [6, 12, 18, 23]) { const r = 2.6 - (2.6 - 0.45) * clamp((y + 0.5) / 30.5, 0, 1); g.box(0, y, r, r * 2, 0.1, 0.1).box(0, y, -r, r * 2, 0.1, 0.1).box(r, y, 0, 0.1, 0.1, r * 2).box(-r, y, 0, 0.1, 0.1, r * 2); } for (const y of [20, 24.5, 29]) g.box(0, y, 0, 11 - (y - 20) * 0.35, 0.16, 0.16); return g.build(); } }];
  const KIND = {}; HIL.kitKinds.forEach((k, i) => { KIND[k.name] = 8 + i; });

  /* ---------------------------------------------------------------- the graph, read the way a driver reads it */
  const nodeXZ = (n, o) => { const nx = D.R.nx; o[0] = nx[n * 3]; o[1] = nx[n * 3 + 1]; o[2] = nx[n * 3 + 2]; return o; };
  // may a car leave node n along the directed edge ed?
  const canGo = ed => { const R = D.R, e = ed >> 1, f = R.fl[e]; if ((f & FL.closed) || R.cls[e] > 7) return false; return !((ed & 1) ? (f & FL.fwd) : (f & FL.back)); };
  // the unit direction of a directed edge where it leaves its start node (at about `d` metres out)
  function leave(ed, d, o) { const R = D.R, e = ed >> 1, rev = ed & 1, p0 = R.p0[e], n = R.pn[e], px = R.px, a = rev ? p0 + n - 1 : p0, st = rev ? -1 : 1; let i = a, acc = 0; for (let k = 0; k < n - 1; k++) { const j = i + st, l = hyp(px[j * 3] - px[i * 3], px[j * 3 + 2] - px[i * 3 + 2]); acc += l; i = j; if (acc >= d) break; }
    const dx = px[i * 3] - px[a * 3], dz = px[i * 3 + 2] - px[a * 3 + 2], l = hyp(dx, dz) || 1; o[0] = dx / l; o[1] = dz / l; o[2] = px[i * 3]; o[3] = px[i * 3 + 2]; return o; }
  // a point `d` metres before the end of a directed edge (the approach to its end node): [x, y, z, dx, dz]
  function before(ed, d, o) { const R = D.R, e = ed >> 1, rev = ed & 1, p0 = R.p0[e], n = R.pn[e], px = R.px, a = rev ? p0 : p0 + n - 1, st = rev ? 1 : -1; let i = a, acc = 0;
    for (let k = 0; k < n - 1; k++) { const j = i + st, l = hyp(px[j * 3] - px[i * 3], px[j * 3 + 2] - px[i * 3 + 2]); if (acc + l >= d || k === n - 2) { const t = l > 1e-6 ? clamp((d - acc) / l, 0, 1) : 0; o[0] = px[i * 3] + (px[j * 3] - px[i * 3]) * t; o[1] = px[i * 3 + 1] + (px[j * 3 + 1] - px[i * 3 + 1]) * t; o[2] = px[i * 3 + 2] + (px[j * 3 + 2] - px[i * 3 + 2]) * t; const dx = px[i * 3] - px[j * 3], dz = px[i * 3 + 2] - px[j * 3 + 2], ll = hyp(dx, dz) || 1; o[3] = dx / ll; o[4] = dz / ll; return o; } acc += l; i = j; } return o; }
  const _l = [0, 0, 0, 0], _l2 = [0, 0, 0, 0], _b = [0, 0, 0, 0, 0], _n = [0, 0, 0];
  // where a road leads: follow it onward (the straightest, best continuation at each node; straight across a roundabout) and name
  // the first places it reaches
  function placeGrid() { const P = D.idx.places, g = KT.pg = new Map(); for (let i = 0; i < P.length; i++) { const k = key(Math.floor(P[i][2] / 3600), Math.floor(P[i][3] / 3600)); let l = g.get(k); if (!l) g.set(k, l = []); l.push(i); } }
  const REACH = [3500, 2000, 800];
  function signDest(n0, ed0) {
    const k = n0 * 131072 + ed0; if (KT.dest.has(k)) return KT.dest.get(k); if (!KT.pg) placeGrid();
    const R = D.R, P = D.idx.places, out = [], here = nodeXZ(n0, [0, 0, 0]).slice(); let ed = ed0, len = 0; const seen = new Set(), went = new Set();
    const look = (x, z) => { const ci = Math.floor(x / 3600), cj = Math.floor(z / 3600); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = KT.pg.get(key(ci + a, cj + b)); if (!l) continue;
        for (const i of l) { if (seen.has(i)) continue; const p = P[i], c = p[4], d = hyp(p[2] - x, p[3] - z); if (d > REACH[c]) continue; const d0 = hyp(p[2] - here[0], p[3] - here[2]); if (d0 < 300) { seen.add(i); continue; } if (d > d0 * 0.65) continue;   // the road must bring us closer: a place we are already beside is no destination of a road that leaves it
          seen.add(i); out.push({ he: p[0], en: p[1] || p[0], c, len }); } } };
    for (let it = 0; it < 400 && len < 26000 && out.length < 6; it++) { const e = ed >> 1, rev = ed & 1, p0 = R.p0[e], n = R.pn[e], px = R.px, stp = Math.max(1, Math.round(n * 160 / (R.len[e] + 1))); if (went.has(e)) break; went.add(e);
      for (let i = 0; i < n; i += stp) { const j = rev ? p0 + n - 1 - i : p0 + i; look(px[j * 3], px[j * 3 + 2]); } len += R.len[e];
      const m = rev ? R.ea[e] : R.eb[e]; before(ed, 0.01, _b); const hx = _b[3], hz = _b[4], ring = ringOf(m); let best = -1, bs = 1e9;
      if (ring) { nodeXZ(m, _n); const mx = _n[0], mz = _n[2]; for (const r of ring) for (let q = R.as[r]; q < R.as[r + 1]; q++) { const e2 = R.ae[q]; if ((e2 >> 1) === e || R.rbi[e2 >> 1] || !canGo(e2) || R.cls[e2 >> 1] > 5) continue; leave(e2, 30, _l2); const vx = _l2[2] - mx, vz = _l2[3] - mz, vl = hyp(vx, vz) || 1, dot = (vx * hx + vz * hz) / vl, sc = (1 - dot) * 2 + Math.max(0, R.cls[e2 >> 1] - R.cls[e]) * 0.6; if (sc < bs) { bs = sc; best = e2; } } len += 40; }
      else for (let q = R.as[m]; q < R.as[m + 1]; q++) { const e2 = R.ae[q]; if ((e2 >> 1) === e || !canGo(e2) || R.cls[e2 >> 1] > 5) continue; leave(e2, 25, _l2); const dot = _l2[0] * hx + _l2[1] * hz; if (dot < -0.2) continue; const sc = (1 - dot) * 2 + Math.max(0, R.cls[e2 >> 1] - R.cls[e]) * 0.6 + (R.nm[e2 >> 1] && R.nm[e2 >> 1] === R.nm[e] ? -0.5 : 0); if (sc < bs) { bs = sc; best = e2; } }
      if (best < 0) break; ed = best; }
    // the nearest place first, then the biggest one farther on
    const res = []; if (out.length) { res.push(out[0]); let big = null; for (let i = 1; i < out.length; i++) if (out[i].c < out[0].c && (!big || out[i].c < big.c)) big = out[i]; if (big) res.push(big); }
    KT.dest.set(k, res); return res;
  }
  HIL.signDest = signDest;

  /* ---------------------------------------------------------------- one chunk */
  function kitChunk(ox, oz, raw) {
    const R = D.R, props = [], signs = [], x1 = ox + 128, z1 = oz + 128, reg = HIL.region(ox + 64, oz + 64), nodes = KT.nodes.get(key(Math.floor(ox / 128), Math.floor(oz / 128))) || [], inC = (x, z) => x >= ox && x < x1 && z >= oz && z < z1;
    const he = (nm) => nm ? nm[0] : '', en = nm => nm && nm[1] && nm[1] !== nm[0] ? nm[1] : '';
    // ---- at the junctions
    let plates = 0, boards = 0; const built = c => c === 6 || c === 7 || c === 11 || c === 13;
    for (const n of nodes) { const a0 = R.as[n], a1 = R.as[n + 1]; if (a1 - a0 < 3) continue; nodeXZ(n, _n); const nx = _n[0], ny = _n[1], nz = _n[2];
      // street-name plates: two different named streets meet
      if (reg && plates < 5) { const names = []; let hwMax = 2.5; for (let q = a0; q < a1; q++) { const ed = R.ae[q], e = ed >> 1, c = R.cls[e]; if (c < 3 || c > 6 || !R.nm[e] || (R.fl[e] & (FL.bridge | FL.tunnel | FL.link)) || R.rbi[e]) continue; hwMax = Math.max(hwMax, R.w[e] * 0.125 + R.sw[e] * 0.1); if (!names.some(v => v.nm === R.nm[e])) { leave(ed, 12, _l); names.push({ nm: R.nm[e], dx: _l[0], dz: _l[1] }); } }
        if (names.length >= 2) { const A = names[0], B = names[1]; let bx = A.dx + B.dx, bz = A.dz + B.dz; const bl = hyp(bx, bz); if (bl > 0.3) { bx /= bl; bz /= bl; const cs = A.dx * B.dx + A.dz * B.dz, off = (hwMax + 0.7) / Math.max(0.42, Math.sqrt(Math.max(0.02, (1 - cs) / 2))), x = nx + bx * Math.min(off, 14), z = nz + bz * Math.min(off, 14);
            if (!HIL.roadAt(x, z, NaN, false, true) && HIL.roofAt(x, z) !== HIL.roofAt(x, z)) { const y = HIL.ground(x, z, ny + 1); plates++; signs.push({ t: 'post', x, y, z, h: 3.05 });
              [A, B].forEach((s, i) => { const nm = R.names[s.nm]; signs.push({ t: 'plate', x: x + s.dx * 0.48, y: y + 2.52 + i * 0.3, z: z + s.dz * 0.48, ang: Math.atan2(-s.dz, s.dx), w: 0.92, h: 0.27, two: true, he: he(nm), en: en(nm) }); }); } } } }
      // direction boards: for every main road that arrives here
      const town = built(HIL.landAt(nx, nz)), maxX = town ? 4 : 5;
      for (let q = a0; q < a1 && boards < 3; q++) { const edOut = R.ae[q], eA = edOut >> 1; if (R.cls[eA] > 3 || R.rbi[eA] || (R.fl[eA] & (FL.tunnel | FL.closed)) || R.len[eA] < 45) continue; const edIn = edOut ^ 1; if (!canGo(edIn)) continue;   // edIn: travelling along eA towards n
        const ring = ringOf(n), exits = []; before(edIn, 0.01, _b); const hx = _b[3], hz = _b[4];
        const consider = (m, ed) => { const e = ed >> 1; if (e === eA || R.rbi[e] || !canGo(ed) || R.cls[e] > maxX || (R.fl[e] & FL.closed)) return; leave(ed, ring ? 30 : 22, _l); let dot = _l[0] * hx + _l[1] * hz, crs = hx * _l[1] - hz * _l[0]; if (ring) { const vx = _l[2] - nx, vz = _l[3] - nz, vl = hyp(vx, vz) || 1; dot = (vx * hx + vz * hz) / vl; crs = (hx * vz - hz * vx) / vl; } if (!ring && dot < -0.5) return;
          exits.push({ ed, e, dot, crs, dir: dot > 0.82 ? 0 : crs > 0 ? 1 : -1 }); };
        if (ring) { for (const m of ring) for (let k = R.as[m]; k < R.as[m + 1]; k++) consider(m, R.ae[k]); } else for (let k = a0; k < a1; k++) consider(n, R.ae[k]);
        if (exits.length < 2) continue;
        { let st = null; for (const x of exits) if (x.dir === 0 && (!st || x.dot > st.dot)) st = x; for (const x of exits) if (x.dir === 0 && x !== st) x.dir = x.crs > st.crs ? 0.5 : -0.5; }
        const rows = [], used = new Set(); exits.sort((p, s) => (p.dir - s.dir) || (s.dot - p.dot));
        for (const x of exits) { const ds = signDest(n, x.ed); let h1 = '', e1 = ''; if (ds.length) { h1 = ds.map(v => v.he).join(' · '); e1 = ds.map(v => v.en).join(' · '); } else if (R.nm[x.e] && R.nm[x.e] !== R.nm[eA]) { const nm = R.names[R.nm[x.e]]; h1 = he(nm); e1 = en(nm); } if (!h1 || used.has(h1)) continue; used.add(h1); rows.push({ dir: x.dir, he: h1, en: e1, x }); if (rows.length >= 3) break; }
        if (rows.length < 2 && !(rows.length === 1 && rows[0].dir !== 0)) continue;
        const backD = Math.min(ring ? 55 : 75, R.len[eA] * 0.6); before(edIn, backD, _b); const hw = R.w[eA] * 0.125 + R.sw[eA] * 0.1, rx = -_b[4], rz = _b[3], bx = _b[0] + rx * (hw + 2.6), bz = _b[2] + rz * (hw + 2.6); if (HIL.roadAt(bx, bz, NaN, 1.2, true) || HIL.roofAt(bx, bz) === HIL.roofAt(bx, bz)) continue;
        const by = Math.min(HIL.ground(bx, bz, _b[1] + 1), _b[1] + 0.4), W = 3.3, Hh = 0.74 * rows.length + 0.16, ang = Math.atan2(-_b[3], -_b[4]);
        boards++; signs.push({ t: 'post', x: bx - rx * 1.2, y: by - 0.6, z: bz - rz * 1.2, h: 2.9 + Hh }, { t: 'post', x: bx + rx * 1.2, y: by - 0.6, z: bz + rz * 1.2, h: 2.9 + Hh }, { t: 'board', x: bx, y: by + 2.2 + Hh / 2, z: bz, ang, w: W, h: Hh, rows, blue: R.cls[eA] === 0 });
        // and the name of a place where its own road begins
        for (const r of rows) { const ds = signDest(n, r.x.ed); if (!ds.length || ds[0].len > 1500 || R.cls[r.x.e] < 3 || R.len[r.x.e] < 50) continue; leave(r.x.ed, 34, _l); const e2 = r.x.e, h2 = R.w[e2] * 0.125 + R.sw[e2] * 0.1 + 1.6, px2 = _l[2] - _l[1] * h2, pz2 = _l[3] + _l[0] * h2; if (HIL.roadAt(px2, pz2, NaN, 1, true) || HIL.roofAt(px2, pz2) === HIL.roofAt(px2, pz2)) continue;
          const py2 = HIL.ground(px2, pz2, ny + 2); signs.push({ t: 'post', x: px2, y: py2 - 0.4, z: pz2, h: 2.75 }, { t: 'name', x: px2, y: py2 + 1.95, z: pz2, ang: Math.atan2(-_l[0], -_l[1]), w: 1.7, h: 0.62, he: ds[0].he, en: ds[0].en }); } } }
    // ---- along the paved streets: a lamp every 34 m, on alternate sides of the wider ones
    { const Gd = R.G, q = ++R.q, i0 = clamp(Math.floor((ox - Gd.x0) / Gd.s), 0, Gd.nx - 1), i1 = clamp(Math.floor((x1 - 0.01 - Gd.x0) / Gd.s), 0, Gd.nx - 1), j0 = clamp(Math.floor((oz - Gd.z0) / Gd.s), 0, Gd.nz - 1), j1 = clamp(Math.floor((z1 - 0.01 - Gd.z0) / Gd.s), 0, Gd.nz - 1), px = R.px;
      for (let cj = j0; cj <= j1; cj++) for (let ci = i0; ci <= i1; ci++) { const c = cj * Gd.nx + ci; for (let s = Gd.st[c]; s < Gd.st[c + 1]; s++) { const p = Gd.it[s]; if (R.stamp[p] === q) continue; R.stamp[p] = q; const e = R.pe[p], cl = R.cls[e]; if (cl > 5 || !R.sw[e] || R.rbi[e] || (R.fl[e] & (FL.bridge | FL.tunnel | FL.link))) continue;
          const P = G.prep(e), i = p - P.a, S0 = P.S[i], S1 = P.S[i + 1], L = R.len[e]; if (S1 - S0 < 0.5) continue; const o = p * 3, dx = px[o + 3] - px[o], dz = px[o + 5] - px[o + 2], l = hyp(dx, dz) || 1, two = !(R.fl[e] & 3) && cl <= 4;
          for (let kk = Math.max(0, Math.ceil((S0 - 17) / 34)); 17 + kk * 34 < S1; kk++) { const sA = 17 + kk * 34; if (sA < 9 || sA > L - 9) continue; const t = (sA - S0) / (S1 - S0), cx = px[o] + dx * t, cz = px[o + 2] + dz * t, side = two && (kk & 1) ? -1 : 1, off = R.w[e] * 0.125 + 0.55, x = cx - dz / l * side * off, z = cz + dx / l * side * off; if (!inC(x, z)) continue;
            props.push(x, px[o + 1] + (px[o + 4] - px[o + 1]) * t + 0.12, z, KIND.lamp, 1, Math.atan2(dz / l * side, -dx / l * side), 1 - side * (px[o + 4] - px[o + 1]) / l); } } } }   // (the last number: 1 + the street's slope across the lamp, for its pool of light)
    // ---- what the map data places
    const pl = KT.poi.get(key(Math.floor(ox / 128), Math.floor(oz / 128)));
    if (pl) for (const p of pl) { const x = p[1], z = p[2];
      if (p[0] === 'sig') { const nr = HIL.nearest(x, z, { drive: true }); if (!nr || nr.d > 22) continue; const e = nr.e, o = nr.p * 3, px = R.px, f = R.fl[e], qx = nr.x, qy = nr.y, qz = nr.z; let dx = px[o + 3] - px[o], dz = px[o + 5] - px[o + 2]; const l = hyp(dx, dz) || 1, off = R.w[e] * 0.125 + 0.45; dx /= l; dz /= l;
        for (const sd of [1, -1]) { if (sd > 0 ? (f & FL.back) : (f & FL.fwd)) continue; let ok = false, sx = 0, sz = 0;       // sd: the direction of travel the pole serves
          for (const bk of [0, 7, 12, 17]) { sx = qx - dz * sd * off - dx * sd * bk; sz = qz + dx * sd * off - dz * sd * bk; const r = HIL.roadAt(sx, sz, NaN, false, true); if (!r || r.e === e && r.d > r.hw - 0.2) { ok = true; break; } }
          if (ok) props.push(sx, qy + 0.12, sz, KIND.signal, 1, Math.atan2(-dx * sd, -dz * sd), 1); } }
      else if (p[0] === 'bus') { const nr = HIL.nearest(x, z, { drive: true }); if (!nr || nr.d > 24) continue; const e = nr.e, o = nr.p * 3, px = R.px, dx = px[o + 3] - px[o], dz = px[o + 5] - px[o + 2], l = hyp(dx, dz) || 1, side = ((x - nr.x) * -dz + (z - nr.z) * dx) >= 0 ? 1 : -1, off = R.w[e] * 0.125 + R.sw[e] * 0.1 + 0.9, sx = nr.x - dz / l * side * off, sz = nr.z + dx / l * side * off;
        if (HIL.roofAt(sx, sz) === HIL.roofAt(sx, sz)) continue; props.push(sx, HIL.ground(sx, sz, nr.y + 1), sz, KIND.shelter, 1, Math.atan2(dz / l * side, -dx / l * side), 1); }
      else if (p[0] === 'view') { const h0 = HIL.terrainH(x, z), gx = HIL.terrainH(x + 8, z) - HIL.terrainH(x - 8, z), gz = HIL.terrainH(x, z + 8) - HIL.terrainH(x, z - 8), gl = hyp(gx, gz) || 1, fx = -gx / gl, fz = -gz / gl, tn = Math.atan2(fx, fz);
        { const bx = x - fz * 6.6 - fx * 1.1, bz = z + fx * 6.6 - fz * 1.1; props.push(bx, HIL.terrainH(bx, bz), bz, KIND.bench, 1, tn, 1); } const nm = D.poi.meta.names[p[3]];
        if (nm) { const sx = x - fx * 1.4 + fz * 5.2, sz = z - fz * 1.4 - fx * 5.2, sy = HIL.terrainH(sx, sz); signs.push({ t: 'post', x: sx, y: sy - 0.3, z: sz, h: 2.2 }, { t: 'brown', x: sx, y: sy + 1.55, z: sz, ang: Math.atan2(-fx, -fz), w: 1.5, h: 0.5, two: true, he: nm, en: '' }); } }
      else if (p[0] === 'fuel') { const nr = HIL.nearest(x, z, { drive: true }), F = FUEL[Math.abs(Math.round(x * 3 + z * 7)) % FUEL.length]; let tn = 0;
        if (nr && nr.d < 90) { const e = nr.e, o = nr.p * 3, px = R.px, qx = nr.x, qz = nr.z; let dx = px[o + 3] - px[o], dz = px[o + 5] - px[o + 2]; const l = hyp(dx, dz) || 1; dx /= l; dz /= l; tn = Math.atan2(dz, -dx) + PI / 2;
          const side = ((x - qx) * -dz + (z - qz) * dx) >= 0 ? 1 : -1, off = R.w[e] * 0.125 + R.sw[e] * 0.1 + 1.7, sx = qx - dz * side * off, sz = qz + dx * side * off;
          if (!HIL.roadAt(sx, sz, NaN, 1, true) && HIL.roofAt(sx, sz) !== HIL.roofAt(sx, sz)) { const sy = HIL.terrainH(sx, sz); signs.push({ t: 'post', x: sx, y: sy - 0.3, z: sz, h: 6.2 }, { t: 'fuel', x: sx, y: sy + 5.1, z: sz, ang: Math.atan2(dx, dz), w: 2.3, h: 1.5, two: true, he: F[0], col: F[1] }); } }
        if (HIL.roofAt(x, z) === HIL.roofAt(x, z) || HIL.roadAt(x, z, NaN, 6, false)) continue; props.push(x, HIL.terrainH(x, z) + 0.05, z, KIND.fuel, 1, tn, 1); }
      else if (p[0] === 'pyl') props.push(x, HIL.terrainH(x, z), z, KIND.pylon, 1, p[3], 1);
      else if (p[0] === 'tree') { if (!HIL.roadAt(x, z, NaN, 1.5, false) && HIL.roofAt(x, z) !== HIL.roofAt(x, z)) props.push(x, HIL.terrainH(x, z) - 0.08, z, 2, 0.8, (x * 1.7) % 6.28, 0.95); } }
    return raw ? { props, signs } : { props, mesh: signs.length ? signMesh(signs, ox, oz) : null };
  }
  HIL.kitChunk = kitChunk;
  // the thin things standing near a point (lamp posts, signals, pylons): the walking camera keeps clear of them -> [[x, z]]
  HIL.posts = function (x, z, r) {
    const V = HIL.V, out = []; if (!V || !V.c0) return out;
    for (const ch of V.c0.values()) { if (!ch.props || x < ch.ox - r || x > ch.ox + 128 + r || z < ch.oz - r || z > ch.oz + 128 + r) continue; const p = ch.props; for (let i = 0; i < p.length; i += 7) if ((p[i + 3] === KIND.lamp || p[i + 3] === KIND.signal) && Math.abs(p[i] - x) < r && Math.abs(p[i + 2] - z) < r) out.push([p[i], p[i + 2]]); }
    return out;
  };
  function ringOf(n) { const R = D.R; for (let q = R.as[n]; q < R.as[n + 1]; q++) { const rb = R.rbi[R.ae[q] >> 1]; if (rb) return KT.rbN.get(rb) || null; } return null; }

  /* ---------------------------------------------------------------- the signs of a chunk: one small picture, one mesh */
  function arrow(c, x, y, s, dir) { c.save(); c.translate(x, y); c.rotate(dir * PI / 2); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.72, -s * 0.1); c.lineTo(s * 0.26, -s * 0.1); c.lineTo(s * 0.26, s); c.lineTo(-s * 0.26, s); c.lineTo(-s * 0.26, -s * 0.1); c.lineTo(-s * 0.72, -s * 0.1); c.closePath(); c.fill(); c.restore(); }
  function fit(c, str, x, y, px, wMax, col, wt, al) { c.font = (wt || 700) + ' ' + px + 'px ' + FONT; let w = c.measureText(str).width; if (w > wMax) { px = Math.max(7, px * wMax / w); c.font = (wt || 700) + ' ' + px + 'px ' + FONT; } c.fillStyle = col; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(str, x, y); }
  function drawSign(c, s, x, y, w, h) {
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); const rr = (x0, y0, ww, hh, r, f, st) => { c.beginPath(); c.moveTo(x0 + r, y0); c.arcTo(x0 + ww, y0, x0 + ww, y0 + hh, r); c.arcTo(x0 + ww, y0 + hh, x0, y0 + hh, r); c.arcTo(x0, y0 + hh, x0, y0, r); c.arcTo(x0, y0, x0 + ww, y0, r); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = Math.max(1.5, h * 0.035); c.stroke(); } };
    if (s.t === 'plate') { rr(0, 0, w, h, 4, '#1c4f9e'); rr(2, 2, w - 4, h - 4, 3, null, '#ffffff'); if (s.en) { fit(c, s.he, w / 2, h * 0.37, h * 0.44, w - 12, '#fff', 800); fit(c, s.en, w / 2, h * 0.76, h * 0.25, w - 12, '#e6eefb', 600); } else fit(c, s.he, w / 2, h * 0.52, h * 0.56, w - 12, '#fff', 800); }
    else if (s.t === 'board') { rr(0, 0, w, h, 7, s.blue ? '#17499c' : '#0c6b45'); rr(3, 3, w - 6, h - 6, 5, null, '#ffffff'); const rh = (h - 10) / s.rows.length; s.rows.forEach((r, i) => { const cy = 5 + rh * (i + 0.5), ax = r.dir < 0 ? 24 : w - 24; arrow(c, ax, cy, rh * 0.3, r.dir); const tx = r.dir < 0 ? 44 + (w - 56) / 2 : 12 + (w - 56) / 2;
        if (r.en) { fit(c, r.he, tx, cy - rh * 0.13, rh * 0.46, w - 62, '#fff', 800); fit(c, r.en, tx, cy + rh * 0.27, rh * 0.25, w - 62, '#e9f3ee', 600); } else fit(c, r.he, tx, cy, rh * 0.5, w - 62, '#fff', 800); if (i) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(10, 5 + rh * i, w - 20, 1); } }); }
    else if (s.t === 'name') { rr(0, 0, w, h, 5, '#f4f4f0'); rr(2, 2, w - 4, h - 4, 4, null, '#16181a'); if (s.en) { fit(c, s.he, w / 2, h * 0.38, h * 0.46, w - 12, '#16181a', 800); fit(c, s.en, w / 2, h * 0.77, h * 0.24, w - 12, '#16181a', 600); } else fit(c, s.he, w / 2, h * 0.52, h * 0.56, w - 12, '#16181a', 800); }
    else if (s.t === 'brown') { rr(0, 0, w, h, 5, '#6b4423'); rr(2, 2, w - 4, h - 4, 4, null, '#ffffff'); fit(c, s.he, w / 2, h * 0.52, h * 0.5, w - 14, '#fff', 800); }
    else if (s.t === 'fuel') { rr(0, 0, w, h, 6, '#f4f4f0'); c.fillStyle = s.col; c.fillRect(0, 0, w, h * 0.5); fit(c, s.he, w / 2, h * 0.26, h * 0.26, w - 10, '#fff', 800); fit(c, '95  ·  סולר', w / 2, h * 0.74, h * 0.2, w - 10, '#16181a', 700); }
    c.restore();
  }
  function signMesh(signs, ox, oz) {
    // lay the panels out on a 512-wide sheet (shelves), 88 pixels a metre
    const lo = KT.q === 'low', PPM = { plate: lo ? 120 : 190, board: lo ? 60 : 92, name: lo ? 70 : 120, brown: lo ? 80 : 130, fuel: lo ? 50 : 80 }, rects = []; let sx = 0, sy = 10, rowH = 0, need = 0;
    for (const s of signs) if (s.t !== 'post') need += Math.ceil(s.w * PPM[s.t]) + 2; const CW = need <= 256 ? 256 : 512;
    for (const s of signs) { if (s.t === 'post') continue; const w = Math.min(CW, Math.ceil(s.w * PPM[s.t])), h = Math.ceil(s.h * PPM[s.t]); if (sx + w > CW) { sx = 0; sy += rowH + 2; rowH = 0; } if (sy + h > 1024) { s.skip = true; continue; } s.r = [sx, sy, w, h]; sx += w + 2; rowH = Math.max(rowH, h); rects.push(s); }
    let CH = 64; while (CH < sy + rowH + 2) CH *= 2; const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d'); c.fillStyle = '#7d8286'; c.fillRect(0, 0, CW, CH); try { c.direction = 'rtl'; } catch (e) {}
    for (const s of rects) drawSign(c, s, s.r[0], s.r[1], s.r[2], s.r[3]);
    const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.anisotropy = Math.min(8, K.aniso || 4); tx.generateMipmaps = true; tx.minFilter = T.LinearMipmapLinearFilter;
    const pos = [], nrm = [], uv = [], idx = [], GU = 4 / CW, GV = 1 - 4 / CH;
    const quad = (a, b, cc, d, n, u0, v0, u1, v1) => { const i = pos.length / 3; pos.push(a[0] - ox, a[1], a[2] - oz, b[0] - ox, b[1], b[2] - oz, cc[0] - ox, cc[1], cc[2] - oz, d[0] - ox, d[1], d[2] - oz); for (let k = 0; k < 4; k++) nrm.push(n[0], n[1], n[2]); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    for (const s of signs) {
      if (s.t === 'post') { const r = 0.045, x = s.x, z = s.z, y0 = s.y, y1 = s.y + s.h; quad([x - r, y0, z + r], [x + r, y0, z + r], [x + r, y1, z + r], [x - r, y1, z + r], [0, 0, 1], GU, GV, GU, GV); quad([x + r, y0, z - r], [x - r, y0, z - r], [x - r, y1, z - r], [x + r, y1, z - r], [0, 0, -1], GU, GV, GU, GV);
        quad([x + r, y0, z + r], [x + r, y0, z - r], [x + r, y1, z - r], [x + r, y1, z + r], [1, 0, 0], GU, GV, GU, GV); quad([x - r, y0, z - r], [x - r, y0, z + r], [x - r, y1, z + r], [x - r, y1, z - r], [-1, 0, 0], GU, GV, GU, GV); continue; }
      if (s.skip) continue; const nx = Math.sin(s.ang), nz = Math.cos(s.ang), tx2 = nz, tz2 = -nx, hw = s.w / 2, hh = s.h / 2, e = 0.056, r = s.r, u0 = r[0] / CW, u1 = (r[0] + r[2]) / CW, v1 = 1 - r[1] / CH, v0 = 1 - (r[1] + r[3]) / CH;
      // seen from the front the picture reads the right way: its left edge is at the viewer's left, which is -t for a panel facing n
      const A = [s.x + tx2 * hw + nx * e, s.y - hh, s.z + tz2 * hw + nz * e], B = [s.x - tx2 * hw + nx * e, s.y - hh, s.z - tz2 * hw + nz * e], C = [B[0], s.y + hh, B[2]], Dd = [A[0], s.y + hh, A[2]];
      quad(B, A, Dd, C, [nx, 0, nz], u0, v0, u1, v1);
      const A2 = [s.x + tx2 * hw - nx * e, s.y - hh, s.z + tz2 * hw - nz * e], B2 = [s.x - tx2 * hw - nx * e, s.y - hh, s.z - tz2 * hw - nz * e]; if (s.two) quad(A2, B2, [B2[0], s.y + hh, B2[2]], [A2[0], s.y + hh, A2[2]], [-nx, 0, -nz], u0, v0, u1, v1); else quad(A2, B2, [B2[0], s.y + hh, B2[2]], [A2[0], s.y + hh, A2[2]], [-nx, 0, -nz], GU, GV, GU, GV); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = KT.mat.clone(); m.map = tx; m.emissiveMap = tx; m.defines = { LK_AP: '' }; const mesh = new T.Mesh(g, m); mesh.position.set(ox, 0, oz); mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.userData.rlSkip = true; mesh.userData.kitTex = tx; return mesh;
  }

  /* ---------------------------------------------------------------- build, stop, plates */
  HIL.kitBuild = function (V) {
    T = V.H.T; K = window.HLAKit; KT.q = V.q; const R = D.R; KT.dest.clear();
    if (T) { KT.mat = new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0, emissive: new T.Color(0.2, 0.2, 0.2) }); KT.mat.defines = { LK_AP: '' }; }
    if (!KT.nodes) { const M = KT.nodes = new Map(); for (let n = 0; n < R.nN; n++) { if (R.as[n + 1] - R.as[n] < 3) continue; const k = ckey(R.nx[n * 3], R.nx[n * 3 + 2]); let l = M.get(k); if (!l) M.set(k, l = []); l.push(n); }
      const rb = KT.rbN = new Map(); for (let e = 0; e < R.nE; e++) { const i = R.rbi[e]; if (!i) continue; let s = rb.get(i); if (!s) rb.set(i, s = new Set()); s.add(R.ea[e]); s.add(R.eb[e]); }
      const P = KT.poi = new Map(), A = D.poi.A, add = (t, x, z, v) => { if (!HIL.region(x, z) && t !== 'fuel' && t !== 'pyl') return; const k = ckey(x, z); let l = P.get(k); if (!l) P.set(k, l = []); l.push([t, x, z, v]); };
      HIL.plates(true);
      for (let i = 0; i < A.signals.length; i += 2) add('sig', A.signals[i], A.signals[i + 1], 0); for (let i = 0; i < A.bus.length; i += 2) add('bus', A.bus[i], A.bus[i + 1], A.bus_n[i >> 1]); for (let i = 0; i < A.view.length; i += 2) add('view', A.view[i], A.view[i + 1], A.view_n[i >> 1]);
      for (let i = 0; i < A.pylons.length; i += 2) { let bd = 1e9, ang = 0; for (let j = 0; j < A.pylons.length; j += 2) { if (j === i) continue; const dx = A.pylons[j] - A.pylons[i], dz = A.pylons[j + 1] - A.pylons[i + 1], d = dx * dx + dz * dz; if (d < bd && d > 400) { bd = d; ang = Math.atan2(dx, dz) + PI / 2; } } add('pyl', A.pylons[i], A.pylons[i + 1], ang); } for (let i = 0; i < A.trees.length; i += 2) add('tree', A.trees[i], A.trees[i + 1], 0); for (let i = 0; i < A.shops.length; i += 2) if (A.shops_k[i >> 1] === 0) add('fuel', A.shops[i], A.shops[i + 1], 0); }
  };
  HIL.kitStop = function () { if (KT.mat) { KT.mat.dispose(); KT.mat = null; } HIL.plates(false); };
  // signs of a chunk that is dropped: their picture and material go with them
  HIL.kitDrop = function (mesh) { if (!mesh) return; try { if (mesh.parent) mesh.parent.remove(mesh); mesh.geometry.dispose(); if (mesh.userData.kitTex) mesh.userData.kitTex.dispose(); mesh.material.dispose(); } catch (e) { console.error(e); } };
  // the kit's two number plates, redrawn in the Israeli way (yellow, black digits, a blue band) while the game is in Israel
  HIL.plates = function (on) {
    try { K = K || window.HLAKit; if (!K || !K.atlas || !K.signUV) return; const tx = K.atlas(), cv = tx.image; if (!cv || !cv.getContext) return; const c = cv.getContext('2d');
      const rect = i => { const u = K.signUV('plate' + i), AW = 122 / (u[2] - u[0]), k = cv.width / AW; return [Math.round(u[0] * cv.width - 3 * k), Math.round((1 - u[3]) * cv.height - 3 * k), Math.round(128 * k), Math.round(64 * k)]; };
      const paint = () => KT.plate0.forEach((p, i) => { const [x, y, w, h] = p.r; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#f5c518'; c.fillRect(x, y, w, h); c.strokeStyle = '#16181a'; c.lineWidth = Math.max(1.5, h * 0.05); c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); c.fillStyle = '#1b3f9c'; c.fillRect(x + 3, y + 3, w * 0.13, h - 6);
        c.fillStyle = '#fff'; c.font = '700 ' + (h * 0.2) + 'px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('IL', x + 3 + w * 0.065, y + h * 0.72); c.fillStyle = '#16181a'; c.font = '900 ' + (h * 0.5) + 'px Arial, sans-serif'; c.fillText(['47-318-62', '81-204-53'][i], x + w * 0.57, y + h * 0.54, w * 0.8); c.restore(); });
      if (on) { if (!KT.plate0) KT.plate0 = [0, 1].map(i => { const r = rect(i); return { r, d: c.getImageData(r[0], r[1], r[2], r[3]) }; });
        const r0 = KT.plate0[0].r, px = c.getImageData(r0[0] + (r0[2] >> 1), r0[1] + 3 + Math.round(r0[3] * 0.08), 1, 1).data; if (!(px[0] > 220 && px[2] < 90)) { paint(); tx.needsUpdate = true; } }   // (the kit draws its sheet again when its pictures arrive)
      else if (KT.plate0) { KT.plate0.forEach(p => c.putImageData(p.d, p.r[0], p.r[1])); KT.plate0 = null; tx.needsUpdate = true; }
    } catch (e) { console.error('HIL.plates', e); }
  };
})();
