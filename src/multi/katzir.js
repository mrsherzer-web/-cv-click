/* Chapter 4 "THE BATTLE OF KATZIR": the world — a hilltop village in the Galilee / Wadi Ara hills.
   MKatzir.build(ctx, { set, quality }) -> world (also ctx.world). See MULTI_SPEC.md section B.

   Map (metres; +x east, -z north, y up; heading h: forward = (sin h, cos h)):
     - the HILLTOP: a dirt plateau (84 x 66 m, y = 18.5) centred (0, 64) with boulders and the ruin of a stone
       watchman's hut; behind it (south) the ridge climbs on; its north rim drops to the olive groves
     - KATZIR: 15 red-roofed houses on two streets (Main street through the olive-tree roundabout at (0, -60),
       Gefen street north of it), bus stop, playground, water tower, the entrance sign on the west approach
     - the HILL ROAD winds from the roundabout up the north-east spur to the plateau (the intro walk)
     - wadis east and west, layered far hills, haze, a sky dome with sun and clouds
   Everything static is merged per material or instanced; the heightfield is baked on a 2 m grid, so height()
   is a few array reads and matches the mesh exactly (same triangulation).

   world = { group, size (150: the playable half-extent), quality, points, houses[], env, lamps[],
     height(x, z), normal(x, z, out?), slope(x, z), inside(x, z, margin?),
     solid(x, z, r, feetY?) -> SHARED { x, z, hit },            rayGround(ox, oy, oz, dx, dy, dz, maxD) -> t | -1 (unit dir),
     rayBlock(ox, oy, oz, tx, ty, tz) -> bool,                   houseAt(x, z, pad?) / nearestHouse(x, z, standing?) -> house | null,
     townHp() -> 0..1, housesLeft(), repairAll(k?),              setTime('golden' | 'noon' | 'battle' | 'dusk', k?), fadeTime(name, seconds),
     setSmoke(k), setLamps(k | null),                            dust(x, y, z, size, n), column(x, y, z, { size, fire }) -> { set(k), move(), end() },
     update(dt), dispose() }
   house = { id, x, y, z, r (the hit sphere), hp, maxHp, state: 'ok' | 'burning' | 'ruined', ent (team 'town', kind 'house', keep),
     w, d, rot, floors, base, top, door { x, z }, repair(k?) }
   Events on ctx: 'townHit' (house, dmg), 'houseBurning' (house), 'houseDown' (house), 'houseUp' (house). */
const MKatzir = (() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hash2 = (ix, iz) => { let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, z) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, z, o) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, z); n += a; a *= 0.5; x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; } return s / n; }; // 0..1

  /* ================= the layout ================= */
  const SIZE = 150;                        // playable half-extent (solid() keeps everything inside)
  const HALF = 176, CS = 2, NC = (HALF * 2) / CS, NV = NC + 1, INV = 1 / CS; // the baked heightfield
  const HILL = { x: 0, z: 64, rx: 42, rz: 33, y: 18.5 };
  const PLAZA = { x: 0, z: -60, r: 6.6, w: 5.2, island: 3.9 };
  // roads: control points [x, z, y | null (follow the land)], w = width, spur = raise the land around it
  const ROADS = [
    { id: 'approach', w: 6, pts: [[-205, -142], [-178, -128], [-150, -118], [-118, -104], [-92, -84], [-66, -70], [-40, -63.5], [-16, -60.6], [-8, -60.1]] },
    { id: 'main', w: 6, pts: [[8, -59.8], [30, -58], [56, -54], [80, -47], [99, -40.5]], end: 6.5 },
    { id: 'link', w: 5.2, pts: [[0, -68], [1, -80], [-1, -93]] },
    { id: 'gefen', w: 5.2, pts: [[-63, -100], [-34, -95.5], [-1, -92.5], [30, -90.5], [59, -84.5]], end: 5.8, start: 5.8 },
    { id: 'hill', w: 5.2, spur: 1, pts: [[0, -52, null], [2.5, -40, 5.7], [12, -23, 7.1], [31, -9.5, 9], [49, 4.5, 11.1], [57.5, 22, 13], [59, 40, 14.8], [52, 56, 16.5], [40, 65.5, 17.8], [29, 68, 18.3]] },
  ];
  // houses: [x, z, width, depth, floors, wall colour, roof, street they face]
  const HOUSES = [
    [-60, -49.5, 11, 8.5, 1, 0, 0, 'approach'], [-37, -47, 10, 8, 2, 1, 1, 'approach'], [-17.5, -46.5, 9.5, 8, 1, 2, 0, 'approach'],
    [22, -45, 10.5, 8, 1, 3, 1, 'main'], [44, -41, 10, 8.5, 2, 0, 0, 'main'], [67, -36, 11, 8, 1, 4, 1, 'main'],
    [-52, -79.5, 10, 8.5, 1, 2, 1, 'approach'], [-27, -74.5, 10.5, 8, 2, 3, 0, 'approach'],
    [21, -72, 10, 8, 1, 1, 0, 'main'], [44.5, -68.5, 11, 8.5, 2, 4, 1, 'main'], [84, -58.5, 10, 8, 1, 0, 0, 'main'],
    [-40, -108.5, 10.5, 8, 1, 4, 0, 'gefen'], [-14, -106, 10, 8, 2, 0, 1, 'gefen'], [16, -104, 10, 8.5, 1, 2, 0, 'gefen'], [42, -100.5, 11, 8, 1, 1, 1, 'gefen'],
  ];

  /* ---- the land before roads and house pads (also used for the far terrain) ---- */
  function macro(x, z) {
    // the village knoll
    let h = 4.6 * Math.exp(-(x * x) / 11025 - (z + 66) * (z + 66) / 3364);
    // the hill: a plateau with a steep rim that runs out into the grove slope
    const u = (x - HILL.x) / HILL.rx, v = (z - HILL.z) / HILL.rz; let q = Math.sqrt(u * u + v * v);
    q += (fbm(x * 0.03 + 3.1, z * 0.03 - 1.7, 2) - 0.5) * 0.22 * ss(0.8, 1.25, q);
    const dome = ss(0.55, 1.0, q); let hill = HILL.y * (1 - 0.52 * ss(1.0, 1.55, q) - 0.48 * ss(1.25, 3.3, q)) - 1.5 * dome * dome * (1 - ss(1.0, 1.6, q)); // the table rolls off before the rim
    // ... and the ridge it belongs to, climbing on to the south
    const rd = (x - 10) / 84, ridge = (HILL.y + 16 * ss(98, 215, z) + 9 * ss(200, 420, z)) * Math.exp(-rd * rd) * ss(22, 92, z);
    h += Math.max(hill, ridge) + 0.25 * Math.min(hill, ridge) * ss(60, 20, z);
    // wadis east and west of the village, opening to the north
    const we = (x - 118 - 16 * Math.sin(z * 0.017)) / 30, ww = (x + 124 + 14 * Math.sin(z * 0.019 + 1)) / 32;
    h -= 6.5 * Math.exp(-we * we) * ss(70, -30, z) + 5.5 * Math.exp(-ww * ww) * ss(80, -20, z);
    h -= 7 * ss(-112, -260, z);                                             // the valley north of the village
    // rolling land around, and the far hills
    const r = Math.hypot(x, z + 10);
    h += (fbm(x * 0.011 + 40, z * 0.011 + 11, 3) - 0.5) * 11 * ss(70, 170, r);
    const f = fbm(x * 0.0017 + 5.3, z * 0.0017 + 9.1, 3);
    h += Math.max(-10, (f - 0.36) * 210) * ss(190, 520, r);
    const g1 = ((x + 300) * (x + 300) + (z + 235) * (z + 235)) / 22500, g2 = ((x - 262) * (x - 262) + (z + 160) * (z + 160)) / 16900;
    h += 44 * Math.exp(-g1) + 37 * Math.exp(-g2);                           // the neighbours: an olive hill NW, a hill with houses NE
    const n1 = (z + 455 + 46 * Math.sin(x * 0.006)) / 120, n2 = (z + 860 + 70 * Math.sin(x * 0.004 + 2)) / 190, n3 = (z + 1330) / 240;
    h += 62 * Math.exp(-n1 * n1) * (0.72 + 0.28 * Math.sin(x * 0.011 + 1)) + 105 * Math.exp(-n2 * n2) * (0.75 + 0.25 * Math.sin(x * 0.0063)) + 150 * Math.exp(-n3 * n3); // layered ridges north
    return h;
  }
  const plateauQ = (x, z) => Math.hypot((x - HILL.x) / HILL.rx, (z - HILL.z) / HILL.rz);

  // Catmull-Rom through the control points, a sample every ~step metres: [{x, z, y, s}]
  function spline(pts, step) {
    const out = [], n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      const m = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 0; k < m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t, c = (a, b, cc, d) => 0.5 * (2 * b + (cc - a) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (3 * b - a - 3 * cc + d) * t3);
        out.push({ x: c(p0[0], p1[0], p2[0], p3[0]), z: c(p0[1], p1[1], p2[1], p3[1]), y: lerp(p1[2], p2[2], t), s: 0 });
      }
    }
    const e = pts[n - 1]; out.push({ x: e[0], z: e[1], y: e[2], s: 0 });
    for (let i = 1; i < out.length; i++) out[i].s = out[i - 1].s + Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z);
    return out;
  }

  /* ---- bake: heightfield + road distance on the grid. Pure data (no three.js). ---- */
  function bake() {
    const Hh = new Float32Array(NV * NV), RD = new Float32Array(NV * NV).fill(99);
    // roads: resolve heights, sample every metre, smooth the profile
    const roads = ROADS.map(r => {
      const pts = r.pts.map(p => [p[0], p[1], p[2] === undefined || p[2] === null ? macro(p[0], p[1]) + 0.1 : p[2]]);
      const sm = spline(pts, 1);
      for (let pass = 0; pass < 2; pass++) { const y = sm.map(p => p.y); for (let i = 0; i < sm.length; i++) { let a = 0, n = 0; for (let k = -7; k <= 7; k++) { const j = i + k; if (j >= 0 && j < sm.length) { a += y[j]; n++; } } sm[i].y = a / n; } }
      return { id: r.id, w: r.w, hw: r.w / 2, spur: !!r.spur, sm, len: sm[sm.length - 1].s, end: r.end || 0, start: r.start || 0 };
    });
    const road = id => roads.find(r => r.id === id);
    // the roundabout joins the arms; a disc keeps the plaza level
    const plazaY = macro(PLAZA.x, PLAZA.z) + 0.15;
    for (const [id, end] of [['approach', 1], ['main', 0], ['link', 0], ['hill', 0]]) { const sm = road(id).sm, n = sm.length; for (let i = 0; i < n; i++) { const p = sm[end ? n - 1 - i : i], k = 1 - ss(0, 22, Math.hypot(p.x - PLAZA.x, p.z - PLAZA.z) - 8); p.y = lerp(p.y, plazaY, k); } }
    { const a = road('link').sm, g = road('gefen').sm, e = a[a.length - 1]; let gy = 0, bd = 1e9; for (const p of g) { const d = Math.hypot(p.x - e.x, p.z - e.z); if (d < bd) { bd = d; gy = p.y; } } for (let i = 0; i < a.length; i++) a[i].y = lerp(a[i].y, gy, ss(a.length - 14, a.length - 1, i)); }
    const discs = [{ x: PLAZA.x, z: PLAZA.z, r: PLAZA.r + PLAZA.w / 2 + 0.5, y: plazaY, plaza: 1 }];
    for (const r of roads) { if (r.end) { const p = r.sm[r.sm.length - 1]; discs.push({ x: p.x, z: p.z, r: r.end, y: p.y }); } if (r.start) { const p = r.sm[0]; discs.push({ x: p.x, z: p.z, r: r.start, y: p.y }); } }
    // houses: face the street, sit on a level pad
    const houses = HOUSES.map((d, id) => {
      const sm = road(d[7]).sm; let bi = 0, bd = 1e9; for (let i = 0; i < sm.length; i++) { const dd = (sm[i].x - d[0]) * (sm[i].x - d[0]) + (sm[i].z - d[1]) * (sm[i].z - d[1]); if (dd < bd) { bd = dd; bi = i; } }
      const rot = Math.atan2(sm[bi].x - d[0], sm[bi].z - d[1]);
      return { id, x: d[0], z: d[1], w: d[2], d: d[3], floors: d[4], wallI: d[5], roofI: d[6], rot, cos: Math.cos(rot), sin: Math.sin(rot), gx: sm[bi].x, gz: sm[bi].z, base: 0, seed: 100 + id * 37 };
    });
    // 1. the land
    const edgeK = (x, z) => 1 - ss(158, 174, Math.max(Math.abs(x), Math.abs(z)));
    for (let iz = 0; iz < NV; iz++) for (let ix = 0; ix < NV; ix++) {
      const x = ix * CS - HALF, z = iz * CS - HALF, pq = plateauQ(x, z), ek = edgeK(x, z);
      const vill = Math.exp(-(x * x) / 8100 - (z + 70) * (z + 70) / 2500), dm = (0.3 + 0.7 * ss(0.92, 1.2, pq)) * (1 - 0.6 * vill) * ek;
      let h = macro(x, z) + ((fbm(x * 0.045 + 7, z * 0.045 + 3, 3) - 0.5) * 2.6 + (fbm(x * 0.17, z * 0.17, 2) - 0.5) * 0.55) * dm;
      if (pq < 1.05) h += ((fbm(x * 0.09 + 1, z * 0.09 + 5, 2) - 0.5) * 0.5 + 0.35 * Math.exp(-((x + 9) * (x + 9) + (z - 76) * (z - 76)) / 260)) * (1 - ss(0.8, 1.05, pq)); // a gentle swell on the plateau
      Hh[iz * NV + ix] = h;
    }
    // 2. roads cut level beds; the hill road rides a spur
    for (const r of roads) {
      const sm = r.sm; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of sm) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
      const pad = r.spur ? 36 : 9, ia = Math.max(0, Math.floor((x0 - pad + HALF) * INV)), ib = Math.min(NC, Math.ceil((x1 + pad + HALF) * INV)), ja = Math.max(0, Math.floor((z0 - pad + HALF) * INV)), jb = Math.min(NC, Math.ceil((z1 + pad + HALF) * INV));
      for (let iz = ja; iz <= jb; iz++) for (let ix = ia; ix <= ib; ix++) {
        const x = ix * CS - HALF, z = iz * CS - HALF; let bd = 1e9, by = 0;
        for (let i = 0; i < sm.length; i++) { const dx = sm[i].x - x, dz = sm[i].z - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; by = sm[i].y; } }
        bd = Math.sqrt(bd); const o = iz * NV + ix, ek = edgeK(x, z); if (bd - r.hw < RD[o]) RD[o] = bd - r.hw;
        let h = Hh[o];
        if (r.spur) { const w2 = (1 - ss(3, 34, bd)) * 0.93; h = Math.max(h, lerp(h, by - 0.5 - bd * 0.045, w2)); }
        Hh[o] = lerp(h, by, (1 - ss(r.hw + 0.7, r.hw + 5.5, bd)) * ek);
      }
    }
    for (const d of discs) for (let iz = 0; iz < NV; iz++) for (let ix = 0; ix < NV; ix++) { const x = ix * CS - HALF, z = iz * CS - HALF, dd = Math.hypot(x - d.x, z - d.z); if (dd > d.r + 8) continue; const o = iz * NV + ix; Hh[o] = lerp(Hh[o], d.y, 1 - ss(d.r + 0.5, d.r + 6, dd)); if (dd - d.r < RD[o]) RD[o] = dd - d.r; }
    const hAt = (x, z) => { let fx = (x + HALF) * INV, fz = (z + HALF) * INV; if (!(fx >= 0 && fz >= 0 && fx < NC && fz < NC)) return macro(x, z); const ix = fx | 0, iz = fz | 0; fx -= ix; fz -= iz; const i = iz * NV + ix, a = Hh[i], b = Hh[i + 1], c = Hh[i + NV], d = Hh[i + NV + 1]; return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz); };
    // 3. house pads
    for (const h of houses) {
      h.base = hAt(h.x, h.z) + 0.12; const hx = h.w / 2 + 1.6, hz = h.d / 2 + 1.6;
      for (let iz = 0; iz < NV; iz++) for (let ix = 0; ix < NV; ix++) {
        const x = ix * CS - HALF - h.x, z = iz * CS - HALF - h.z; if (x * x + z * z > 400) continue;
        const lx = x * h.cos - z * h.sin, lz = x * h.sin + z * h.cos, ox = Math.max(0, Math.abs(lx) - hx), oz = Math.max(0, Math.abs(lz) - hz), dd = Math.hypot(ox, oz);
        const o = iz * NV + ix, w = (1 - ss(0, 4.5, dd)) * cl((RD[o] + 0.2) / 2.5, 0, 1); Hh[o] = lerp(Hh[o], h.base - 0.12, w);
      }
    }
    // 4. the border ring is linear between every other vertex, so the coarse far terrain meets it without cracks
    for (let i = 1; i < NC; i += 2) for (const o of [i, NC * NV + i, i * NV, i * NV + NC]) { const st = o < NV || o >= NC * NV ? 1 : NV; Hh[o] = (Hh[o - st] + Hh[o + st]) / 2; }
    const rdAt = (x, z) => { const fx = cl((x + HALF) * INV, 0, NC - 0.001), fz = cl((z + HALF) * INV, 0, NC - 0.001), ix = fx | 0, iz = fz | 0, u = fx - ix, v = fz - iz, i = iz * NV + ix; return lerp(lerp(RD[i], RD[i + 1], u), lerp(RD[i + NV], RD[i + NV + 1], u), v); };
    const slopeAt = (x, z) => Math.hypot(hAt(x + 1.5, z) - hAt(x - 1.5, z), hAt(x, z + 1.5) - hAt(x, z - 1.5)) / 3;
    return { Hh, RD, roads, road, discs, houses, hAt, rdAt, slopeAt, plazaY };
  }

  /* ---- colliders: circles, oriented boxes and wall segments in a hash grid ---- */
  function Colliders() {
    const G = 8, GN = Math.ceil((HALF * 2) / G), cells = new Array(GN * GN), list = [];
    const put = (c, x0, z0, x1, z1) => { c.i = list.length; list.push(c); const a = cl(Math.floor((x0 + HALF) / G), 0, GN - 1), b = cl(Math.floor((x1 + HALF) / G), 0, GN - 1), e = cl(Math.floor((z0 + HALF) / G), 0, GN - 1), f = cl(Math.floor((z1 + HALF) / G), 0, GN - 1); for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) (cells[j * GN + i] || (cells[j * GN + i] = [])).push(c); return c; };
    return {
      list, G, GN, cells,
      circle(x, z, r, top, tag) { return put({ t: 0, x, z, r, top: top === undefined ? 1e9 : top, on: true, tag: tag || '' }, x - r, z - r, x + r, z + r); },
      box(x, z, hx, hz, rot, top, tag) { const c = Math.cos(rot), s = Math.sin(rot), ex = Math.abs(hx * c) + Math.abs(hz * s), ez = Math.abs(hx * s) + Math.abs(hz * c); return put({ t: 1, x, z, hx, hz, c, s, top: top === undefined ? 1e9 : top, on: true, tag: tag || '' }, x - ex, z - ez, x + ex, z + ez); },
      seg(x1, z1, x2, z2, r, top, tag) { return put({ t: 2, x: x1, z: z1, x2, z2, r, top: top === undefined ? 1e9 : top, on: true, tag: tag || '' }, Math.min(x1, x2) - r, Math.min(z1, z2) - r, Math.max(x1, x2) + r, Math.max(z1, z2) + r); },
      // push the circle (o.x, o.z, r) out of everything whose top is above y; returns true when it touched something
      resolve(o, r, y) {
        let hit = false; const lim = SIZE - r;
        if (o.x < -lim) { o.x = -lim; hit = true; } else if (o.x > lim) { o.x = lim; hit = true; } if (o.z < -lim) { o.z = -lim; hit = true; } else if (o.z > lim) { o.z = lim; hit = true; }
        for (let pass = 0; pass < 3; pass++) {
          let any = false; const a = cl(Math.floor((o.x - r + HALF) / G), 0, GN - 1), b = cl(Math.floor((o.x + r + HALF) / G), 0, GN - 1), e = cl(Math.floor((o.z - r + HALF) / G), 0, GN - 1), f = cl(Math.floor((o.z + r + HALF) / G), 0, GN - 1);
          for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) {
            const cell = cells[j * GN + i]; if (!cell) continue;
            for (let k = 0; k < cell.length; k++) {
              const c = cell[k]; if (!c.on || (y !== undefined && y >= c.top)) continue;
              if (c.t === 0) { const dx = o.x - c.x, dz = o.z - c.z, m = c.r + r, d2 = dx * dx + dz * dz; if (d2 < m * m) { const d = Math.sqrt(d2); if (d > 1e-4) { o.x = c.x + dx / d * m; o.z = c.z + dz / d * m; } else o.x = c.x + m; any = true; } }
              else if (c.t === 1) {
                const dx = o.x - c.x, dz = o.z - c.z, lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, qx = cl(lx, -c.hx, c.hx), qz = cl(lz, -c.hz, c.hz), ex = lx - qx, ez = lz - qz, d2 = ex * ex + ez * ez;
                if (d2 >= r * r) continue; let nx, nz;
                if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = qx + ex / d * r; nz = qz + ez / d * r; }
                else { const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz); if (px < pz) { nx = (lx < 0 ? -1 : 1) * (c.hx + r); nz = lz; } else { nx = lx; nz = (lz < 0 ? -1 : 1) * (c.hz + r); } }
                o.x = c.x + nx * c.c + nz * c.s; o.z = c.z - nx * c.s + nz * c.c; any = true;
              } else {
                const ax = c.x2 - c.x, az = c.z2 - c.z, t = cl(((o.x - c.x) * ax + (o.z - c.z) * az) / (ax * ax + az * az || 1), 0, 1), px = c.x + ax * t, pz = c.z + az * t, dx = o.x - px, dz = o.z - pz, m = c.r + r, d2 = dx * dx + dz * dz;
                if (d2 < m * m) { const d = Math.sqrt(d2); if (d > 1e-4) { o.x = px + dx / d * m; o.z = pz + dz / d * m; } else { const l = Math.hypot(ax, az) || 1; o.x = px - az / l * m; o.z = pz + ax / l * m; } any = true; }
              }
            }
          }
          if (!any) break; hit = true;
        }
        return hit;
      },
    };
  }

  /* ---- plan: where everything stands (props, vegetation, walls, colliders, points). Pure data. ---- */
  function plan(B, q) {
    const R = rng(771), col = Colliders(), dens = q === 'low' ? 0.6 : q === 'med' ? 0.84 : 1, hAt = B.hAt, houses = B.houses;
    const keep = [], P = { olives: [], oliveFar: [], cypress: [], bushes: [], rocks: [], grass: [], walls: [], poles: [], wires: [], lamps: [], cars: [], benches: [], boulders: [] };
    const nearHouse = (x, z, m) => { for (const h of houses) { const dx = x - h.x, dz = z - h.z; if (dx * dx + dz * dz > 420) continue; const lx = dx * h.cos - dz * h.sin, lz = dx * h.sin + dz * h.cos; if (Math.abs(lx) < h.w / 2 + m && Math.abs(lz) < h.d / 2 + m) return true; } return false; };
    const kept = (x, z, m) => { for (let i = 0; i < keep.length; i++) { const k = keep[i], dx = x - k.x, dz = z - k.z, rr = k.r + m; if (dx * dx + dz * dz < rr * rr) return true; } return false; };
    const inMap = (x, z) => Math.abs(x) < SIZE + 2 && Math.abs(z) < SIZE + 2;
    const along = (id, s) => { const sm = B.road(id).sm, i = cl(Math.round(s), 0, sm.length - 2), a = sm[i], b = sm[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: a.x, z: a.z, y: a.y, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l }; };
    const side = (id, s, off) => { const p = along(id, s); return { x: p.x - p.dz * off, z: p.z + p.dx * off, dx: p.dx, dz: p.dz, h: Math.atan2(p.dx, p.dz) }; }; // off > 0 = right of travel

    // --- the bus stop and the entrance sign (first: cars keep clear of them) ---
    { const s = side('approach', B.road('approach').len - 14, -5.6); P.bus = { x: s.x, z: s.z, rot: s.h + PI / 2 }; col.box(s.x, s.z, 1.9, 0.85, P.bus.rot, hAt(s.x, s.z) + 2.6, 'bus'); keep.push({ x: s.x, z: s.z, r: 4.6 }); }
    { const s = side('approach', 126, 6.2); P.sign = { x: s.x, z: s.z, rot: s.h + PI }; col.box(s.x, s.z, 2.1, 0.45, P.sign.rot, hAt(s.x, s.z) + 1.9, 'sign'); keep.push({ x: s.x, z: s.z, r: 4 }); }
    // --- houses (colliders up to the eaves; the roof slopes above) ---
    for (const h of houses) {
      h.wallH = h.floors * 2.85 + 0.25; h.roofH = h.roofI ? 2.3 : 2.0; h.top = h.base + h.wallH + h.roofH;
      h.col = col.box(h.x, h.z, h.w / 2 + 0.15, h.d / 2 + 0.15, h.rot, h.top, 'house');
      keep.push({ x: h.x, z: h.z, r: Math.hypot(h.w, h.d) / 2 + 1.5 });
      const hr = rng(h.seed), fw = (lx, lz) => [h.x + lx * h.cos + lz * h.sin, h.z - lx * h.sin + lz * h.cos];
      h.fw = fw; h.porch = hr() < 0.6 ? (hr() < 0.5 ? -1 : 1) : 0; h.car = 0; h.sideWall = hr() < 0.55 ? (hr() < 0.5 ? -1 : 1) : 0; h.tree = hr();
      // garden wall along one side of the plot (plastered, with the street end open)
      if (h.sideWall) { const lx = h.sideWall * (h.w / 2 + 3.2), a = fw(lx, -h.d / 2 - 1.5), b = fw(lx, h.d / 2 + 3.5); P.walls.push({ pts: [a, b], h: 0.95, t: 0.3, kind: 'plaster' }); col.seg(a[0], a[1], b[0], b[1], 0.28, hAt(h.x, h.z) + 1.0, 'wall'); }
      // a car in the drive of every third house
      if (h.id % 3 === 1) { const c = fw(-h.sideWall * (h.w / 2 - 1.6) || h.w / 2 - 1.6, h.d / 2 + 4.2); if (B.rdAt(c[0], c[1]) > 1.3 && Math.hypot(c[0] - P.bus.x, c[1] - P.bus.z) > 7.5) { h.car = 1; P.cars.push({ x: c[0], z: c[1], rot: h.rot + (hr() - 0.5) * 0.2, tint: h.id }); col.box(c[0], c[1], 0.95, 2.1, h.rot, hAt(c[0], c[1]) + 1.5, 'car'); keep.push({ x: c[0], z: c[1], r: 2.6 }); } }
    }
    // --- the plaza: olive tree on the roundabout, benches, bus stop ---
    P.plaza = { x: PLAZA.x, z: PLAZA.z, y: B.plazaY };
    col.circle(PLAZA.x, PLAZA.z, 0.8, B.plazaY + 5, 'tree'); keep.push({ x: PLAZA.x, z: PLAZA.z, r: PLAZA.r + PLAZA.w / 2 + 3.5 });
    for (const a of [0.62, 2.45, 3.9]) { const x = PLAZA.x + Math.sin(a) * 12.4, z = PLAZA.z + Math.cos(a) * 12.4; if (B.rdAt(x, z) < 1.2) continue; P.benches.push({ x, z, rot: a + PI }); col.box(x, z, 0.85, 0.3, a + PI, hAt(x, z) + 0.9, 'bench'); keep.push({ x, z, r: 1.6 }); }
    // --- playground with a shade sail, water tower ---
    P.play = { x: 10.6, z: -82.4, w: 11, d: 8.6, rot: 0.03 }; keep.push({ x: P.play.x, z: P.play.z, r: 8.2 });
    for (const [lx, lz] of [[-5, -3.8], [5, -3.8], [-5, 3.8], [5, 3.8]]) col.circle(P.play.x + lx, P.play.z + lz, 0.16, 1e9, 'post');
    col.box(P.play.x - 2.6, P.play.z - 1.2, 0.5, 1.9, 0, hAt(P.play.x, P.play.z) + 2.2, 'slide'); col.circle(P.play.x + 2.2, P.play.z + 1.4, 0.2, 1e9, 'post'); col.circle(P.play.x + 4.4, P.play.z + 1.4, 0.2, 1e9, 'post');
    P.tower = { x: 66, z: -77 }; col.circle(P.tower.x, P.tower.z, 1.9, 1e9, 'tower'); keep.push({ x: P.tower.x, z: P.tower.z, r: 5 });
    // --- the hilltop: boulders (cover), the ruin of a watchman's hut, one old carob for shade ---
    const hill = [[-23, 50, 1.7], [20, 45.5, 1.35], [-32, 69, 2.0], [28, 80, 1.75], [-10, 90, 1.5], [13, 93.5, 1.4], [35, 58.5, 1.25], [-36.5, 53, 1.2], [6, 70.5, 1.1], [-15, 63, 0.95]];
    for (const [x, z, r] of hill) { const b = { x, z, r, y: hAt(x, z), rot: R() * TAU, sq: 0.62 + R() * 0.3 }; P.boulders.push(b); col.circle(x, z, r * 0.86, b.y + r * 1.25 * b.sq, 'rock'); keep.push({ x, z, r: r + 0.8 }); }
    P.ruin = { x: -24, z: 84, r: 3.3, gap: 0.9 }; keep.push({ x: -24, z: 84, r: 6 });
    { const n = 9, pts = []; for (let i = 0; i <= n; i++) { const a = P.ruin.gap + (TAU - 1.9) * i / n; pts.push([P.ruin.x + Math.sin(a) * P.ruin.r, P.ruin.z + Math.cos(a) * P.ruin.r]); } P.walls.push({ pts, h: 1.45, t: 0.55, kind: 'stone', ruin: 1 }); for (let i = 0; i < n; i++) col.seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.36, hAt(pts[i][0], pts[i][1]) + 1.3, 'wall'); }
    P.carob = { x: 24, z: 90.5 }; col.circle(24, 90.5, 0.6, 1e9, 'tree'); keep.push({ x: 24, z: 90.5, r: 4.5 });
    // --- the hill road: dry-stone retaining wall on the uphill side, wooden poles + wires on the valley side ---
    const hl = B.road('hill').len;
    for (const [s0, s1] of [[19, 74], [84, 124]]) { const pts = []; for (let s = s0; s <= s1 + 0.1; s += 2.5) { const p = side('hill', s, 3.9 + 0.25 * Math.sin(s * 0.7)); pts.push([p.x, p.z]); } P.walls.push({ pts, h: 1.05, t: 0.5, kind: 'stone' }); for (let i = 0; i < pts.length - 1; i++) col.seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.32, hAt(pts[i][0], pts[i][1]) + 1.05, 'wall'); }
    { const line = []; for (let s = 9; s < hl - 8; s += 23) { const p = side('hill', s, -4.3); line.push({ x: p.x, z: p.z, h: p.h }); } const e = side('main', 3, 4.4), w0 = side('approach', B.road('approach').len - 34, 4.6); line.unshift({ x: e.x, z: e.z - 0.5, h: 0 });
      for (const p of line) { P.poles.push(p); col.circle(p.x, p.z, 0.17, 1e9, 'pole'); keep.push({ x: p.x, z: p.z, r: 1.1 }); } P.wires.push(line);
      const l2 = []; for (let s = 22; s < B.road('main').len - 4; s += 26) { const p = side('main', s, 4.4); l2.push({ x: p.x, z: p.z, h: p.h }); } const l3 = []; for (let s = B.road('approach').len - 12; s > 96; s -= 27) { const p = side('approach', s, 4.6); l3.push({ x: p.x, z: p.z, h: p.h }); }
      for (const p of l2.concat(l3)) { P.poles.push(p); col.circle(p.x, p.z, 0.17, 1e9, 'pole'); keep.push({ x: p.x, z: p.z, r: 1.1 }); } P.wires.push([line[0]].concat(l2)); P.wires.push([line[0]].concat(l3)); void w0; }
    // street lamps: Main street both arms, Gefen street, one on the hill road near the portal spot
    const lamp = (id, s, off, tag) => { const p = side(id, s, off); if (kept(p.x, p.z, 0.4) || nearHouse(p.x, p.z, 0.6)) return; P.lamps.push({ x: p.x, z: p.z, rot: p.h + (off > 0 ? -PI / 2 : PI / 2), tag: tag || id }); col.circle(p.x, p.z, 0.14, 1e9, 'lamp'); keep.push({ x: p.x, z: p.z, r: 1 }); };
    for (let s = 150; s < B.road('approach').len - 12; s += 27) lamp('approach', s, -4.3); for (let s = 12; s < B.road('main').len; s += 28) lamp('main', s, -4.3);
    for (let s = 10; s < B.road('gefen').len; s += 30) lamp('gefen', s, 4); lamp('link', 12, 3.8); lamp('hill', 74, -4.2, 'portal'); lamp('hill', 24, -4.2); lamp('hill', 128, -4.2);

    // --- points (auto-nudged out of colliders below) ---
    const rp = B.road('approach'), rh = B.road('hill'), path = [];
    const pushP = (p) => { const l = path[path.length - 1]; if (!l || Math.hypot(p.x - l.x, p.z - l.z) > 3.4) path.push({ x: p.x, z: p.z }); };
    for (let s = rp.len - 62; s <= rp.len - 2; s += 1) pushP(along('approach', s));
    for (let a = -PI / 2 + 0.25; a < -0.2; a += 0.2) pushP({ x: PLAZA.x + Math.sin(a) * (PLAZA.r + 0.6), z: PLAZA.z + Math.cos(a) * (PLAZA.r + 0.6) }); // round the south-west quarter
    for (let s = 3; s <= 72; s += 1) pushP(along('hill', s));
    const pe = along('hill', 72); path[path.length - 1] = { x: pe.x, z: pe.z };
    let plen = 0; for (let i = 1; i < path.length; i++) plen += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
    const HT = { x: 0, z: 39.5 }, lineZ = 36.5, lineY = hAt(0, lineZ);
    const pts = {
      roadStart: { x: path[0].x, z: path[0].z, h: Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z) }, roadPath: path, roadLen: plen, roadPortal: { x: pe.x, z: pe.z },
      hilltop: { x: HT.x, z: HT.z, h: PI }, titanLand: { x: 3.4, z: 35.4 }, village: { x: PLAZA.x, z: PLAZA.z }, plaza: { x: PLAZA.x + 0.5, z: PLAZA.z + 11.5 },
      mothership: { x: 0, y: 130, z: -120 },
      alliesPortals: [-64, -39, -13, 13, 39, 64].map(d => { const a = d * PI / 180, x = HT.x + Math.sin(a) * 15.5, z = HT.z + 4 + Math.cos(a) * 15.5; return { x, z, h: Math.atan2(HT.x - x, HT.z - z) }; }),
      heroLine: { cam: { x: 0, y: lineY + 3.3, z: lineZ + 12.5, lx: 0, ly: lineY + 1.25, lz: lineZ, fov: 42 }, spots: [-3, -2, -1, 0, 1, 2, 3].map(i => ({ x: i * 1.7, z: lineZ + Math.abs(i) * 0.22, h: 0 })) },
      walkerDrops: [[-82, -57], [-72, -113], [-3, -125], [62, -116], [98, -72], [92, -20], [-36, -21], [33, -25]].map(p => ({ x: p[0], z: p[1] })),
      cover: P.boulders.map(b => ({ x: b.x + 0.3, z: b.z + b.r + 1.0 })).concat([{ x: P.ruin.x - 0.4, z: P.ruin.z + 0.6 }]),
      overlook: { x: 0, z: 34, h: PI }, entry: { x: P.sign.x, z: P.sign.z }, tower: { x: P.tower.x, z: P.tower.z }, arena: { x: HILL.x, z: HILL.z, rx: HILL.rx - 4, rz: HILL.rz - 4 },
    };
    for (const d of pts.walkerDrops) keep.push({ x: d.x, z: d.z, r: 4.2 });
    for (const d of pts.alliesPortals) keep.push({ x: d.x, z: d.z, r: 2.4 });
    keep.push({ x: HT.x, z: HT.z - 2, r: 7 });

    // --- olive groves: orchard rows on the slopes and in the wadis ---
    const groves = [[-18, -5, 64, 31, 0.16, 7.2], [-104, 12, 44, 78, -0.3, 7.6], [104, 30, 42, 74, 0.34, 7.7], [-12, -141, 118, 27, 0.07, 7.8], [-74, 86, 31, 58, 0.5, 7.5], [108, -102, 40, 42, -0.2, 7.6], [60, 118, 34, 30, 0.2, 7.8], [8, 20, 30, 12, -0.1, 7.0]];
    // a lane down the slope from the hilltop to the village stays clear of olives (the fights there are not filmed through a canopy)
    const lane = (x, z) => z > -46 && z < 30 && Math.abs(x - (0.4 + (30 - z) * 0.012)) < 8.5 + (z < -30 ? 3 : 0);
    const oliveOK = (x, z) => !lane(x, z) && plateauQ(x, z) > 1.22 && hAt(x, z) < HILL.y - (z < HILL.z ? 6.5 : 3) && B.rdAt(x, z) > 3.4 && !nearHouse(x, z, 3.6) && !kept(x, z, 2.4) && B.slopeAt(x, z) < 0.66 && Math.max(Math.abs(x), Math.abs(z)) < HALF - 3;
    for (const [cx, cz, rx, rz, ang, sp0] of groves) {
      const sp = sp0 / Math.sqrt(dens), ca = Math.cos(ang), sa = Math.sin(ang), m = Math.ceil(Math.max(rx, rz) / sp) + 1;
      for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) {
        const jx = (R() - 0.5) * 2.2, jz = (R() - 0.5) * 2.2, drop = R(), s = 0.78 + R() * 0.5, rot = R() * TAU, tint = R(), v = (R() * 3) | 0;
        const lx = i * sp + jx, lz = j * sp + (i & 1) * sp * 0.5 + jz, x = cx + lx * ca + lz * sa, z = cz - lx * sa + lz * ca, e = (x - cx) * (x - cx) / (rx * rx) + (z - cz) * (z - cz) / (rz * rz);
        if (e > 1 + (tint - 0.5) * 0.3 || drop < 0.1 || !oliveOK(x, z)) continue;
        const o = { x, z, y: hAt(x, z) - 0.12, s, rot, tint, v };
        if (inMap(x, z)) { P.olives.push(o); col.circle(x, z, 0.36 * s, o.y + 3.6 * s, 'tree'); } else P.oliveFar.push(o);
      }
    }
    // scattered olives in gardens and along the streets
    for (const h of houses) { if (h.tree < 0.72) { const p = h.fw((h.tree < 0.36 ? -1 : 1) * (h.w / 2 + 1.2 + h.tree * 3), -h.d / 2 - 2.2 - h.tree * 2); if (B.rdAt(p[0], p[1]) > 3 && !kept(p[0], p[1], 1.5) && !nearHouse(p[0], p[1], 1.2)) { const s = 0.7 + h.tree * 0.4, o = { x: p[0], z: p[1], y: hAt(p[0], p[1]) - 0.1, s, rot: h.tree * 9, tint: h.tree, v: h.id % 3 }; P.olives.push(o); col.circle(o.x, o.z, 0.36 * s, o.y + 3.6 * s, 'tree'); keep.push({ x: o.x, z: o.z, r: 2 }); } } }
    // the far ring: groves on the land outside the map (texture carries the rest)
    { const n = Math.round(260 * dens); for (let k = 0; k < n * 6 && P.oliveFar.length < n + 120; k++) { const a = R() * TAU, r = 182 + R() * R() * 230, x = Math.sin(a) * r, z = Math.cos(a) * r - 10, s = 0.85 + R() * 0.5; if (fbm(x * 0.012 + 3, z * 0.012 + 8, 2) < 0.47 || Math.max(Math.abs(x), Math.abs(z)) < HALF + 3) continue; P.oliveFar.push({ x, z, y: macro(x, z) - 0.9, s, rot: R() * TAU, tint: R(), v: 0 }); } }
    // --- cypresses: rows by the houses, sentinels at the entrance and the tower ---
    const cyp = (x, z, s) => { if (B.rdAt(x, z) < 2 || nearHouse(x, z, 1) || kept(x, z, 0.6)) return; P.cypress.push({ x, z, y: hAt(x, z) - 0.1, s, rot: R() * TAU, tint: R() }); col.circle(x, z, 0.42 * s, 1e9, 'tree'); keep.push({ x, z, r: 1.3 }); };
    for (const [hid, sd, n] of [[4, 1, 5], [5, -1, 3], [1, -1, 3], [9, 1, 4], [12, 1, 3], [7, -1, 2], [14, 1, 3], [0, -1, 2]]) { const h = houses[hid]; for (let i = 0; i < n; i++) { const p = h.fw(sd * (h.w / 2 + 4.6 + (i % 2) * 0.5), -h.d / 2 + 1 + i * 2.5 - n); cyp(p[0], p[1], 0.82 + R() * 0.45); } }
    for (const [x, z] of [[P.sign.x - 3.4, P.sign.z - 1.6], [P.sign.x - 4.6, P.sign.z + 1.2], [P.tower.x + 4.5, P.tower.z + 2], [P.tower.x + 5.5, P.tower.z - 1.4], [P.tower.x - 4.4, P.tower.z - 3], [-70, -92], [-73, -89.5], [76, -24], [78.5, -22], [-6, -118], [-3, -119.5], [30, -112], [-47, -33], [-49, -30.5], [-88, -30], [112, -54]]) cyp(x, z, 0.85 + R() * 0.5);
    // --- wild scatter: bushes, rocks, dry grass ---
    const nB = Math.round(230 * dens), nR = Math.round(190 * dens), nG = Math.round((q === 'low' ? 700 : q === 'med' ? 1500 : 2600));
    for (let k = 0, n = 0; k < nB * 12 && n < nB; k++) { const x = (R() * 2 - 1) * (HALF - 4), z = (R() * 2 - 1) * (HALF - 4), pq = plateauQ(x, z), sl = B.slopeAt(x, z), w = fbm(x * 0.05 + 9, z * 0.05 + 2, 2); if (pq < 1.02 || B.rdAt(x, z) < 2.6 || nearHouse(x, z, 2.5) || kept(x, z, 1.2)) continue; if (R() > 0.12 + sl * 1.5 + (w > 0.56 ? 0.5 : 0) + (pq < 1.5 ? 0.35 : 0)) continue; const s = 0.6 + R() * 1.1; P.bushes.push({ x, z, y: hAt(x, z) - 0.15, s, rot: R() * TAU, tint: R(), v: R() < 0.3 ? 1 : 0 }); n++; }
    for (let k = 0, n = 0; k < nR * 14 && n < nR; k++) { const x = (R() * 2 - 1) * (HALF - 4), z = (R() * 2 - 1) * (HALF - 4), pq = plateauQ(x, z), sl = B.slopeAt(x, z); if (B.rdAt(x, z) < 1.2 || nearHouse(x, z, 2) || kept(x, z, 0.8)) continue; if (R() > 0.05 + sl * 1.3 + (pq > 0.82 && pq < 1.6 ? 0.42 : 0) + (pq < 0.82 ? 0.05 : 0)) continue; const s = pq < 0.9 ? 0.16 + R() * 0.3 : 0.25 + R() * R() * 1.5; const o = { x, z, y: hAt(x, z), s, rot: R() * TAU, sq: 0.5 + R() * 0.4, tint: R() }; P.rocks.push(o); if (s > 0.85 && inMap(x, z)) col.circle(x, z, s * 0.8, o.y + s * o.sq, 'rock'); n++; }
    for (let k = 0, n = 0; k < nG * 10 && n < nG; k++) { const near = R() < 0.62, x = near ? (R() * 2 - 1) * 62 : (R() * 2 - 1) * (SIZE + 10), z = near ? 62 + (R() * 2 - 1) * 56 : (R() * 2 - 1) * (SIZE + 10), pq = plateauQ(x, z), rd = B.rdAt(x, z); if (rd < 0.5 || nearHouse(x, z, 0.8)) continue; const w = fbm(x * 0.08 + 1, z * 0.08 + 6, 2); if (R() > (pq < 0.8 ? 0.34 + (w > 0.5 ? 0.4 : 0) : pq < 1.5 ? 0.85 : 0.3 + (rd < 4 ? 0.5 : 0) + (w > 0.5 ? 0.3 : 0))) continue; P.grass.push({ x, z, y: hAt(x, z) - 0.03, s: 0.7 + R() * 0.9, rot: R() * TAU, tint: R() }); n++; }

    // --- make every point stand on free ground ---
    const o = { x: 0, z: 0 }, fix = (p, r) => { o.x = p.x; o.z = p.z; for (let i = 0; i < 4 && col.resolve(o, r); i++) { o.x += 0.01; } p.x = o.x; p.z = o.z; return p; };
    fix(pts.roadStart, 0.7); fix(pts.roadPortal, 0.7); fix(pts.hilltop, 0.9); fix(pts.titanLand, 1.2); fix(pts.village, 0.6); fix(pts.plaza, 0.8); fix(pts.overlook, 0.8);
    pts.alliesPortals.forEach(p => fix(p, 1.1)); pts.heroLine.spots.forEach(p => fix(p, 0.5)); pts.walkerDrops.forEach(p => fix(p, 2.4)); pts.cover.forEach(p => fix(p, 0.6)); path.forEach(p => fix(p, 0.6));
    return { P, col, pts, keep };
  }

  /* ================= building blocks (three.js from here on) ================= */
  const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  // sRGB hex (optionally scaled) -> linear [r, g, b]: vertex colours and uniforms are fed to the linear pipeline as they are
  const C = (hex, m) => { m = m === undefined ? 1 : m; return [s2l(((hex >> 16) & 255) / 255) * m, s2l(((hex >> 8) & 255) / 255) * m, s2l((hex & 255) / 255) * m]; };
  const mixC = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const mulC = (a, m) => [a[0] * m, a[1] * m, a[2] * m];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return [c, c.getContext('2d')]; };

  /* geometry builder: flat-shaded quads / boxes / cylinders with vertex colours and a 2-float tag (aK: surface type, extra)
     under a yaw + translate + scale transform. Surface types: 0 plain, 1 roof tiles, 2 window glass, 3 lamp lens. */
  function GB() { this.p = []; this.n = []; this.c = []; this.k = []; this.cs = 1; this.sn = 0; this.sc = 1; this.tx = 0; this.ty = 0; this.tz = 0; this.ry = 0; }
  GB.prototype = {
    at(x, y, z, ry, s) { this.tx = x; this.ty = y; this.tz = z; this.ry = ry || 0; this.cs = Math.cos(this.ry); this.sn = Math.sin(this.ry); this.sc = s || 1; return this; },
    // a child frame (x, y, z, yaw) inside the current one; returns the frame to restore with back()
    sub(x, y, z, ry) { const f = [this.tx, this.ty, this.tz, this.ry, this.sc], s = this.sc; this.at(this.tx + (x * this.cs + z * this.sn) * s, this.ty + y * s, this.tz + (-x * this.sn + z * this.cs) * s, this.ry + (ry || 0), s); return f; },
    back(f) { return this.at(f[0], f[1], f[2], f[3], f[4]); },
    _v(v) { const s = this.sc; this.p.push(this.tx + (v[0] * this.cs + v[2] * this.sn) * s, this.ty + v[1] * s, this.tz + (-v[0] * this.sn + v[2] * this.cs) * s); },
    tri(a, b, c, col, k0, k1, sh) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const wx = nx * this.cs + nz * this.sn, wz = -nx * this.sn + nz * this.cs;
      this._v(a); this._v(b); this._v(c);
      for (let i = 0; i < 3; i++) { const m = sh ? sh[i] : 1; this.n.push(wx, ny, wz); this.c.push(col[0] * m, col[1] * m, col[2] * m); this.k.push(k0 || 0, k1 || 0); }
    },
    quad(a, b, c, d, col, k0, k1, sh) { this.tri(a, b, c, col, k0, k1, sh && [sh[0], sh[1], sh[2]]); this.tri(a, c, d, col, k0, k1, sh && [sh[0], sh[2], sh[3]]); },
    // box centred (cx, cy, cz); o: { k: [type, extra], ao: bottom shade, top: colour of the top face, ry: own yaw, nb: no bottom }
    box(cx, cy, cz, sx, sy, sz, col, o) {
      o = o || {}; const f = o.ry ? this.sub(cx, cy, cz, o.ry) : null; if (f) { cx = cy = cz = 0; }
      const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, k = o.k || [0, 0], a = o.ao === undefined ? 1 : o.ao, s = [a, a, 1, 1];
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, k[0], k[1], s); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, k[0], k[1], s);
      this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, k[0], k[1], s); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, k[0], k[1], s);
      this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.top || col, k[0], k[1]);
      if (!o.nb) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], mulC(col, a * 0.8), k[0], k[1]);
      if (f) this.back(f);
    },
    // upright cylinder / cone with smooth sides: base centre (cx, cy, cz), radii r0 (bottom) -> r1 (top)
    cyl(cx, cy, cz, r0, r1, h, n, col, o) {
      o = o || {}; const k = o.k || [0, 0], a = o.ao === undefined ? 1 : o.ao, sl = (r0 - r1) / h, nl = Math.hypot(1, sl), ct = o.top || col;
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const P = [[cx + s0 * r0, cy, cz + c0 * r0], [cx + s1 * r0, cy, cz + c1 * r0], [cx + s1 * r1, cy + h, cz + c1 * r1], [cx + s0 * r1, cy + h, cz + c0 * r1]], N = [[s0, sl, c0], [s1, sl, c1], [s1, sl, c1], [s0, sl, c0]], S = [a, a, 1, 1];
        for (const t of [[0, 1, 2], [0, 2, 3]]) for (const j of t) { this._v(P[j]); const nn = N[j]; this.n.push((nn[0] * this.cs + nn[2] * this.sn) / nl, nn[1] / nl, (-nn[0] * this.sn + nn[2] * this.cs) / nl); this.c.push(col[0] * S[j], col[1] * S[j], col[2] * S[j]); this.k.push(k[0], k[1]); }
        if (r1 > 0.001 && !o.open) this.tri([cx, cy + h, cz], P[3], P[2], ct, k[0], k[1]);
      }
    },
    // append a three.js geometry (unit of the current frame); cf(x, y, z, nx, ny, nz) -> colour
    geo(G, cf, k) {
      const g = G.index ? G.toNonIndexed() : G, p = g.attributes.position, nn = g.attributes.normal; k = k || [0, 0];
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = nn.getX(i), ay = nn.getY(i), az = nn.getZ(i), c = typeof cf === 'function' ? cf(x, y, z, ax, ay, az) : cf; this._v([x, y, z]); this.n.push(ax * this.cs + az * this.sn, ay, -ax * this.sn + az * this.cs); this.c.push(c[0], c[1], c[2]); this.k.push(k[0], k[1]); }
      if (g !== G) g.dispose();
    },
    build(T, withK) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      if (withK) g.setAttribute('aK', new T.Float32BufferAttribute(this.k, 2)); g.computeBoundingSphere(); return g;
    },
  };

  /* ---------- procedural textures ---------- */
  function texDetail(T) { // R: fine grain, G: soft blotches (tiling)
    const [cv, x] = canvas(256), im = x.createImageData(256, 256), d = im.data, R = rng(5);
    const per = (px, py, f) => { const X = px * f / 256, Y = py * f / 256, ix = Math.floor(X), iy = Math.floor(Y), fx = X - ix, fy = Y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a, b) => hash2(((a % f) + f) % f + f * 31, ((b % f) + f) % f); return lerp(lerp(h(ix, iy), h(ix + 1, iy), u), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), u), v); };
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const o = (j * 256 + i) * 4, g = 0.5 + (R() - 0.5) * 0.34 + (per(i, j, 32) - 0.5) * 0.3 + (per(i, j, 64) - 0.5) * 0.2, b = 0.5 + (per(i, j, 4) - 0.5) * 0.55 + (per(i, j, 9) - 0.5) * 0.45; d[o] = cl(g, 0, 1) * 255; d[o + 1] = cl(b, 0, 1) * 255; d[o + 2] = 128; d[o + 3] = 255; }
    x.putImageData(im, 0, 0);
    for (let k = 0; k < 260; k++) { const px = R() * 256, py = R() * 256, r = 0.8 + R() * R() * 3.2, v = R() < 0.5 ? 60 + R() * 40 : 190 + R() * 50; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { x.fillStyle = `rgba(${v | 0},${128},128,${0.35 + R() * 0.3})`; x.globalCompositeOperation = 'source-over'; x.beginPath(); x.ellipse(px + ox, py + oy, r, r * (0.6 + R() * 0.4), R() * 3, 0, TAU); x.fill(); } } // pebbles (red channel only matters)
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
  }
  function texPuff(T) {
    const [cv, x] = canvas(128), R = rng(11); x.clearRect(0, 0, 128, 128);
    for (let k = 0; k < 26; k++) { const a = R() * TAU, d = Math.sqrt(R()) * 25, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d, r = 20 + R() * 18, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(0.6, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    const t = new T.CanvasTexture(cv); return t;
  }
  function texBlob(T) { const [cv, x] = canvas(64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(cv); }
  function texCloud(T) { // tiling fbm: R = soft billows, G = wisps
    const N = 256, [cv, x] = canvas(N), im = x.createImageData(N, N), d = im.data;
    const per = (X, Y, f, sd) => { const ix = Math.floor(X), iy = Math.floor(Y), fx = X - ix, fy = Y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a, b) => hash2(((a % f) + f) % f + sd, ((b % f) + f) % f - sd); return lerp(lerp(h(ix, iy), h(ix + 1, iy), u), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), u), v); };
    const f2 = (i, j, f0, sd) => { let s = 0, a = 0.5, n = 0, f = f0; for (let o = 0; o < 5; o++) { s += a * per(i * f / N, j * f / N, f, sd + o * 7); n += a; a *= 0.5; f *= 2; } return s / n; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4; d[o] = f2(i, j, 4, 3) * 255; d[o + 1] = f2(i, j, 6, 91) * 255; d[o + 2] = 0; d[o + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  function texStone(T) { // dry-stone wall: courses of limestone blocks; tiles along u
    const W = 512, Hh = 256, [cv, x] = canvas(W, Hh), R = rng(42); x.fillStyle = '#5c5343'; x.fillRect(0, 0, W, Hh);
    const cols = ['#d8ccb0', '#cdbf9f', '#e2d8bf', '#bfb295', '#d2c4a2', '#c4b79b', '#ddd0b2'];
    const rows = 5, rh = (Hh - 30) / rows; let y = 30;
    const stone = (X, yy, w, h, c, rr) => { x.fillStyle = c; x.beginPath(); x.moveTo(X + rr, yy); x.arcTo(X + w - 2, yy, X + w - 2, yy + h, rr); x.arcTo(X + w - 2, yy + h, X, yy + h, rr * 0.8); x.arcTo(X, yy + h, X, yy, rr); x.arcTo(X, yy, X + w, yy, rr * 0.9); x.closePath(); x.fill();
      const g = x.createLinearGradient(0, yy, 0, yy + h); g.addColorStop(0, 'rgba(255,250,235,0.22)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,30,15,0.3)'); x.fillStyle = g; x.fill(); };
    for (let r = 0; r < rows; r++) {
      const ws = []; let sum = 0; while (sum < W - 40) { const w = 34 + R() * 58; ws.push(w); sum += w; } const k = W / sum; let px = R() * 60;
      for (const w0 of ws) { const w = w0 * k, h = rh - 3 - R() * 5, yy = y + (rh - h) * R(), c = cols[(R() * cols.length) | 0], rr = 6 + R() * 7; stone(px, yy, w, h, c, rr); if (px + w > W) stone(px - W, yy, w, h, c, rr); px += w; if (px >= W) px -= W; }
      y += rh;
    }
    // the top course (v above 0.88): flatter capping stones
    let px = -10; while (px < W) { const w = 50 + R() * 60; x.fillStyle = cols[(R() * cols.length) | 0]; x.fillRect(px, 2, w - 3, 26); x.fillStyle = 'rgba(255,250,235,0.18)'; x.fillRect(px, 2, w - 3, 8); px += w; }
    for (let k = 0; k < 900; k++) { x.fillStyle = R() < 0.5 ? 'rgba(60,50,30,0.12)' : 'rgba(255,255,240,0.1)'; x.fillRect(R() * W, R() * Hh, 1 + R() * 3, 1 + R() * 2); }
    for (let k = 0; k < 26; k++) { x.fillStyle = `rgba(${150 + R() * 40},${130 + R() * 30},${50 + R() * 30},0.16)`; x.beginPath(); x.ellipse(R() * W, R() * Hh, 6 + R() * 16, 4 + R() * 9, R() * 3, 0, TAU); x.fill(); } // lichen
    toAlbedo(x, W, Hh); const t = new T.CanvasTexture(cv); t.wrapS = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function texFar(T) { // the far hillsides: dry ground dotted with olive canopies (tiling; one tile = 128 m)
    const N = 512, [cv, x] = canvas(N), R = rng(77); x.fillStyle = '#a18d68'; x.fillRect(0, 0, N, N);
    const wrap = (f) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) f(ox, oy); };
    for (let k = 0; k < 90; k++) { const px = R() * N, py = R() * N, r = 20 + R() * 60, c = R() < 0.5 ? '176,160,112' : R() < 0.6 ? '138,118,84' : '120,128,80', a = 0.1 + R() * 0.16; wrap((ox, oy) => { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2); }); }
    const n = 17, sp = N / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (R() < 0.13) continue; const px = (i + 0.5 + (j & 1) * 0.5) * sp + (R() - 0.5) * 9, py = (j + 0.5) * sp + (R() - 0.5) * 9, r = 7 + R() * 4.5, g0 = 96 + R() * 26;
      wrap((ox, oy) => { const X = px + ox, Y = py + oy; x.fillStyle = 'rgba(40,36,24,0.3)'; x.beginPath(); x.ellipse(X + r * 0.45, Y + r * 0.5, r * 1.05, r * 0.85, 0.6, 0, TAU); x.fill();
        const g = x.createRadialGradient(X - r * 0.3, Y - r * 0.3, r * 0.1, X, Y, r); g.addColorStop(0, `rgb(${g0 + 30},${g0 + 42},${g0 - 4})`); g.addColorStop(0.7, `rgb(${g0 - 4},${g0 + 10},${g0 - 30})`); g.addColorStop(1, `rgb(${g0 - 30},${g0 - 16},${g0 - 46})`); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); }); }
    toAlbedo(x, N, N); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function texAtlas(T) { // 1024 x 512: the entrance sign (0..1024, 0..256), bus-stop sign (0..128, 256..512), bus ad (128..384, 256..512), plate (384..640, 256..384)
    const [cv, x] = canvas(1024, 512), R = rng(8); x.fillStyle = '#e9e0c8'; x.fillRect(0, 0, 1024, 512);
    // the plaque: warm limestone slab, carved dark letters
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#efe6cf'); g.addColorStop(1, '#d9cdaf'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
    for (let k = 0; k < 1400; k++) { x.fillStyle = R() < 0.5 ? 'rgba(120,100,60,0.06)' : 'rgba(255,255,255,0.08)'; x.fillRect(R() * 1024, R() * 256, 2 + R() * 5, 1 + R() * 3); }
    x.strokeStyle = '#6f8a4a'; x.lineWidth = 10; x.strokeRect(14, 14, 996, 228);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#3d4a2c'; x.font = '900 150px Rubik, "Arial Hebrew", Arial, sans-serif'; x.fillText('קציר', 512, 112);
    x.font = '700 40px Rubik, Arial, sans-serif'; x.fillStyle = '#5a6a40'; x.fillText('KATZIR  ·  ברוכים הבאים', 512, 206);
    // olive sprigs either side
    for (const sx of [150, 874]) for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#6f8a4a' : '#87a05a'; x.beginPath(); x.ellipse(sx + (i - 3) * 14, 112 + Math.sin(i * 1.3) * 22, 20, 7, (i % 2 ? 0.7 : -0.7), 0, TAU); x.fill(); }
    // bus stop flag: yellow with a bus pictogram
    x.fillStyle = '#f2c230'; x.fillRect(0, 256, 128, 256); x.fillStyle = '#1b1b1b'; x.fillRect(22, 300, 84, 56); x.fillStyle = '#f2c230'; x.fillRect(30, 308, 68, 22); x.fillStyle = '#1b1b1b'; x.beginPath(); x.arc(42, 362, 9, 0, TAU); x.arc(86, 362, 9, 0, TAU); x.fill();
    x.font = '900 46px Rubik, Arial, sans-serif'; x.fillText('17', 64, 420); x.font = '700 22px Rubik, Arial, sans-serif'; x.fillText('קציר מרכז', 64, 470);
    // the shelter poster: our own "olive festival" ad
    const g2 = x.createLinearGradient(128, 256, 128, 512); g2.addColorStop(0, '#f6c66a'); g2.addColorStop(1, '#d9713f'); x.fillStyle = g2; x.fillRect(128, 256, 256, 256);
    x.fillStyle = '#fff5dc'; x.beginPath(); x.arc(256, 350, 46, 0, TAU); x.fill(); x.fillStyle = '#4c5a2e'; x.font = '900 44px Rubik, Arial, sans-serif'; x.fillText('פסטיבל הזית', 256, 436); x.font = '700 24px Rubik, Arial, sans-serif'; x.fillText('כל הכפר מוזמן · מוצ״ש', 256, 480);
    for (let i = 0; i < 5; i++) { x.fillStyle = '#5d7338'; x.beginPath(); x.ellipse(232 + i * 12, 350 + Math.sin(i * 2) * 14, 13, 5, i % 2 ? 0.8 : -0.8, 0, TAU); x.fill(); }
    // street-name plate (blue enamel, like every Israeli street corner)
    x.fillStyle = '#1e4f9c'; x.fillRect(384, 256, 256, 128); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(392, 264, 240, 112); x.fillStyle = '#fff'; x.font = '900 50px Rubik, Arial, sans-serif'; x.fillText('רחוב הזית', 512, 310); x.font = '700 22px Rubik, Arial, sans-serif'; x.fillText('HaZayit St.', 512, 354);
    toAlbedo(x, 1024, 512); const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }

  /* ---------- colour authoring ----------
     Colours in this file are written as they should LOOK on screen in full sun. The engine lights the scene in linear
     space and then applies ACES, so: A(hex) = the albedo that ends up as that colour under the reference light LREF,
     E(hex) = the radiance (sky, fog, smoke, glows) that ends up as that colour. toAlbedo() does the same to a canvas. */
  const LREF = 2.3, l2s = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  const acesInv = (y) => { y = Math.min(y, 0.97); const a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y, c = -0.14 * y; return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); };
  const E = (hex, m) => { const c = C(hex); m = m === undefined ? 1 : m; return [acesInv(Math.min(c[0], 0.82)) * m, acesInv(Math.min(c[1], 0.82)) * m, acesInv(Math.min(c[2], 0.82)) * m]; };
  const A = (hex, m) => { const c = C(hex), k = (m === undefined ? 1 : m) / LREF; return [Math.min(acesInv(c[0]) * k, 0.8), Math.min(acesInv(c[1]) * k, 0.8), Math.min(acesInv(c[2]) * k, 0.8)]; };
  let LUT = null;
  function toAlbedo(x, w, h) {
    if (!LUT) { LUT = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) LUT[i] = l2s(Math.min(0.8, acesInv(s2l(i / 255)) / LREF)) * 255; }
    const im = x.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { d[i] = LUT[d[i]]; d[i + 1] = LUT[d[i + 1]]; d[i + 2] = LUT[d[i + 2]]; } x.putImageData(im, 0, 0);
  }

  /* the ground map: one canvas over the whole baked terrain (roads, plaza, gardens, tracks, contact shadows) */
  function texGround(T, B, PL, TS) {
    const [cv, x] = canvas(TS), px = TS / (HALF * 2), X = (w) => (w + HALF) * px, D = PL.P, R = rng(303);
    const LR = HALF * 2, [lc, lx] = canvas(LR), im = lx.createImageData(LR, LR), d = im.data;
    const dirt = [190, 158, 116], dirt2 = [172, 140, 101], straw = [192, 172, 118], soil = [170, 147, 109], green = [122, 134, 80], rock = [198, 190, 170], dust = [180, 167, 143], lush = [124, 140, 84];
    for (let j = 0; j < LR; j++) for (let i = 0; i < LR; i++) {
      const wx = i + 0.5 - HALF, wz = j + 0.5 - HALF, pq = plateauQ(wx, wz), rd = B.rdAt(wx, wz), sl = B.slopeAt(wx, wz), h = B.hAt(wx, wz);
      const n1 = fbm(wx * 0.028 + 2, wz * 0.028 + 7, 3), n2 = fbm(wx * 0.09 + 11, wz * 0.09 + 4, 2), vill = Math.exp(-(wx * wx) / 8100 - (wz + 70) * (wz + 70) / 2500);
      let c = mixC(straw, soil, ss(0.36, 0.62, n1));
      c = mixC(c, green, ss(0.5, 0.68, n2) * (0.3 + 0.45 * ss(7, -2, h)));
      c = mixC(c, lush, vill * 0.3);
      c = mixC(c, mixC(dirt, dirt2, ss(0.3, 0.7, n1)), 1 - ss(0.84, 1.14, pq + (n2 - 0.5) * 0.3));
      c = mixC(c, rock, ss(0.4, 0.8, sl + (n2 - 0.5) * 0.25) * 0.78);
      c = mixC(c, dust, ss(3.4, 0.2, rd) * 0.5);
      const o = (j * LR + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
    lx.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(lc, 0, 0, TS, TS);
    // mottling: soft light and dark patches a metre or two across
    for (let k = 0; k < 2600; k++) { const wx = (R() * 2 - 1) * HALF, wz = (R() * 2 - 1) * HALF, r = (0.6 + R() * R() * 3.4) * px, lt = R() < 0.5; x.fillStyle = lt ? `rgba(255,244,214,${0.04 + R() * 0.07})` : `rgba(60,44,24,${0.04 + R() * 0.07})`; x.beginPath(); x.ellipse(X(wx), X(wz), r, r * (0.5 + R() * 0.5), R() * PI, 0, TAU); x.fill(); }
    const path = (pts, close) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(X(p.x), X(p.z)) : x.moveTo(X(p.x), X(p.z)))); if (close) x.closePath(); };
    const stroke = (pts, w, col, a) => { path(pts); x.lineWidth = w * px; x.strokeStyle = col; x.globalAlpha = a === undefined ? 1 : a; x.stroke(); x.globalAlpha = 1; };
    x.lineCap = 'round'; x.lineJoin = 'round';
    // gardens: lawns behind the houses, pavers to the street
    for (const h of B.houses) {
      const hr = rng(h.seed + 5), lawn = hr() < 0.7; x.save(); x.translate(X(h.x), X(h.z)); x.rotate(-h.rot); x.scale(px, px);
      if (lawn) { x.fillStyle = `rgba(${104 + hr() * 14},${134 + hr() * 12},${70 + hr() * 10},0.86)`; const w = h.w + 5.5, dd = h.d + 6.5; x.beginPath(); x.ellipse(0, -1.2, w / 2 + 0.6, dd / 2 + 0.4, 0, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(204,190,168,0.95)'; x.fillRect(-h.w / 2 - 0.9, -h.d / 2 - 0.9, h.w + 1.8, h.d + 1.8 + 1.8);
      x.shadowColor = 'rgba(26,20,10,0.62)'; x.shadowBlur = 2.1 * px; x.shadowOffsetX = -0.9 * px; x.shadowOffsetY = -1.2 * px; x.fillStyle = 'rgb(150,140,124)'; x.fillRect(-h.w / 2, -h.d / 2, h.w, h.d); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetX = x.shadowOffsetY = 0;
      x.restore();
      const fd = h.fw(h.porch ? h.porch * h.w * 0.18 : 0, h.d / 2 + 0.5); stroke([{ x: fd[0], z: fd[1] }, { x: h.gx, z: h.gz }], 1.5, 'rgb(204,190,168)');
      if (h.car) { const c = D.cars.find(c => c.tint === h.id); if (c) stroke([{ x: c.x - Math.sin(c.rot) * 2.5, z: c.z - Math.cos(c.rot) * 2.5 }, { x: c.x + Math.sin(c.rot) * 2.4, z: c.z + Math.cos(c.rot) * 2.4 }, { x: h.gx, z: h.gz }], 2.9, 'rgb(196,186,170)'); }
    }
    // the plaza and the pavements
    const smp = (id, a, b) => { const sm = B.road(id).sm; return sm.slice(Math.max(0, a | 0), b === undefined ? undefined : (b | 0)); };
    x.fillStyle = 'rgb(206,190,166)'; x.beginPath(); x.arc(X(PLAZA.x), X(PLAZA.z), (PLAZA.r + PLAZA.w / 2 + 5.2) * px, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(150,128,104,0.35)'; x.lineWidth = 0.12 * px; for (let r = PLAZA.r + PLAZA.w / 2 + 0.6; r < PLAZA.r + PLAZA.w / 2 + 5.2; r += 0.62) { x.beginPath(); x.arc(X(PLAZA.x), X(PLAZA.z), r * px, 0, TAU); x.stroke(); }
    const ap = B.road('approach');
    for (const [id, a, b] of [['approach', ap.len - 118], ['main', 0], ['link', 0], ['gefen', 0], ['hill', 0, 30]]) { const r = B.road(id); stroke(smp(id, a, b), r.w + 3.6, 'rgb(198,186,168)'); stroke(smp(id, a, b), r.w + 0.7, 'rgb(150,144,134)'); }
    // tracks: the dirt trail over the plateau, goat paths down the slopes
    const trail = (pts, w) => { const sp = spline(pts.map(p => [p[0], p[1], 0]), 2); stroke(sp, w + 1.4, 'rgb(190,166,124)', 0.35); stroke(sp, w, 'rgb(198,172,128)', 0.6); stroke(sp, w * 0.35, 'rgb(208,184,140)', 0.5); };
    trail([[29, 68], [16, 66], [4, 60], [-2, 50], [0, 40]], 2.2); trail([[4, 60], [-10, 70], [-20, 79], [-24, 84]], 1.6); trail([[16, 66], [22, 80], [24, 88]], 1.5);
    trail([[-3, 31], [-9, 22], [-6, 8], [-12, -8], [-9, -24], [-7, -38]], 1.2); trail([[-36, 56], [-52, 44], [-66, 22], [-84, 2], [-96, -24], [-90, -52], [-80, -66]], 1.3); trail([[36, 86], [56, 96], [74, 86], [96, 60], [104, 30]], 1.3);
    // contact shadows under trees and bushes
    const blob = (o, r, a) => { const g = x.createRadialGradient(X(o.x), X(o.z), 0, X(o.x), X(o.z), r * px); g.addColorStop(0, `rgba(34,30,18,${a})`); g.addColorStop(0.6, `rgba(34,30,18,${a * 0.6})`); g.addColorStop(1, 'rgba(34,30,18,0)'); x.fillStyle = g; x.fillRect(X(o.x) - r * px, X(o.z) - r * px, r * 2 * px, r * 2 * px); };
    for (const o of D.olives) blob(o, 2.9 * o.s, 0.36); for (const o of D.oliveFar) if (Math.abs(o.x) < HALF && Math.abs(o.z) < HALF) blob(o, 2.9 * o.s, 0.36); for (const o of D.cypress) blob(o, 1.5 * o.s, 0.4); for (const o of D.bushes) blob(o, 1.1 * o.s, 0.3); for (const o of D.boulders) blob(o, o.r * 1.5, 0.34); blob(D.carob, 5.4, 0.4);
    for (const o of D.rocks) if (o.s > 0.5) blob(o, o.s * 1.5, 0.28);
    // roads: gravel shoulder, sun-bleached asphalt, wear
    for (const r of B.roads) { stroke(r.sm, r.w + 2.3, 'rgb(172,160,138)', 0.6); }
    const asph = 'rgb(128,125,120)';
    for (const r of B.roads) stroke(r.sm, r.w, asph);
    x.strokeStyle = asph; x.lineWidth = PLAZA.w * px; x.beginPath(); x.arc(X(PLAZA.x), X(PLAZA.z), PLAZA.r * px, 0, TAU); x.stroke();
    for (const dsc of B.discs) if (!dsc.plaza) { x.fillStyle = asph; x.beginPath(); x.arc(X(dsc.x), X(dsc.z), dsc.r * px, 0, TAU); x.fill(); }
    for (const r of B.roads) { stroke(r.sm, r.w * 0.5, 'rgb(150,146,138)', 0.22); for (const off of [-1, 1]) { const tr = r.sm.map((p, i) => { const q = r.sm[Math.min(i + 1, r.sm.length - 1)], pp = r.sm[Math.max(i - 1, 0)], l = Math.hypot(q.x - pp.x, q.z - pp.z) || 1; return { x: p.x - (q.z - pp.z) / l * off * r.w * 0.24, z: p.z + (q.x - pp.x) / l * off * r.w * 0.24 }; }); stroke(tr, 0.75, 'rgb(92,90,88)', 0.2); } }
    for (let k = 0; k < 420; k++) { const r = B.roads[(R() * B.roads.length) | 0], p = r.sm[(R() * r.sm.length) | 0], ox = (R() - 0.5) * r.w * 0.8, oz = (R() - 0.5) * r.w * 0.8; x.fillStyle = R() < 0.55 ? `rgba(88,86,84,${0.12 + R() * 0.2})` : `rgba(168,162,150,${0.1 + R() * 0.16})`; x.beginPath(); x.ellipse(X(p.x + ox), X(p.z + oz), (0.4 + R() * 1.6) * px, (0.25 + R() * 0.8) * px, R() * PI, 0, TAU); x.fill(); } // patches and stains
    // faded centre dashes on Main street, zebra crossings at the roundabout, the red-white kerb of the island
    x.setLineDash([2.2 * px, 4.4 * px]); x.lineCap = 'butt'; stroke(smp('approach', ap.len - 120, ap.len - 16), 0.14, 'rgb(226,222,208)', 0.55); stroke(smp('main', 14), 0.14, 'rgb(226,222,208)', 0.55); x.setLineDash([]);
    for (const [id, s] of [['approach', ap.len - 10.5], ['main', 8], ['link', 6], ['hill', 7]]) { const r = B.road(id), i = cl(Math.round(s), 1, r.sm.length - 2), p = r.sm[i], q = r.sm[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, dx = (q.x - p.x) / l, dz = (q.z - p.z) / l; for (let k = -3; k <= 3; k++) { const cx = p.x - dz * k * 0.78, cz = p.z + dx * k * 0.78; stroke([{ x: cx - dx * 1.5, z: cz - dz * 1.5 }, { x: cx + dx * 1.5, z: cz + dz * 1.5 }], 0.42, 'rgb(232,228,216)', 0.8); } }
    x.fillStyle = 'rgb(160,138,104)'; x.beginPath(); x.arc(X(PLAZA.x), X(PLAZA.z), PLAZA.island * px, 0, TAU); x.fill();
    x.lineWidth = 0.42 * px; x.strokeStyle = 'rgb(236,232,222)'; x.beginPath(); x.arc(X(PLAZA.x), X(PLAZA.z), PLAZA.island * px, 0, TAU); x.stroke(); x.setLineDash([0.9 * px, 0.9 * px]); x.strokeStyle = 'rgb(196,62,48)'; x.stroke(); x.setLineDash([]); x.lineCap = 'round';
    // the playground: rubber surface, a sand pit
    { const p = D.play; x.save(); x.translate(X(p.x), X(p.z)); x.rotate(-p.rot); x.scale(px, px); x.fillStyle = 'rgb(186,104,78)'; x.beginPath(); const w = p.w / 2, dd = p.d / 2, rr = 1.4; x.moveTo(-w + rr, -dd); x.arcTo(w, -dd, w, dd, rr); x.arcTo(w, dd, -w, dd, rr); x.arcTo(-w, dd, -w, -dd, rr); x.arcTo(-w, -dd, w, -dd, rr); x.closePath(); x.fill();
      x.fillStyle = 'rgb(104,150,110)'; x.beginPath(); x.arc(3.3, 1.4, 2.5, 0, TAU); x.fill(); x.fillStyle = 'rgb(222,204,160)'; x.beginPath(); x.ellipse(-2.6, 1.8, 2.2, 1.6, 0, 0, TAU); x.fill(); x.fillStyle = 'rgb(232,206,120)'; x.beginPath(); x.arc(0.4, -2.3, 0.9, 0, TAU); x.fill(); x.restore(); }
    { const b = D.bus; x.save(); x.translate(X(b.x), X(b.z)); x.rotate(-b.rot); x.scale(px, px); x.fillStyle = 'rgb(200,188,170)'; x.fillRect(-3, -3.0, 6, 4.6); x.restore(); }
    toAlbedo(x, TS, TS);
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.generateMipmaps = true; return t;
  }

  /* ---------- shaders ---------- */
  const SKY_VS = 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; gl_Position.z = p.w * 0.99995; }';
  const SKY_FS = `uniform vec3 uZen, uHor, uHaze, uSunDir, uSunCol, uGlow, uCloudLit, uCloudDark, uRidge; uniform float uCloudK, uT, uSmoke, uHorPow; uniform sampler2D tCloud; varying vec3 vDir;
    void main(){
      vec3 d = normalize(vDir); float h = d.y, sd = max(dot(d, uSunDir), 0.0);
      vec3 col = mix(uZen, uHor, pow(clamp(1.0 - max(h, 0.0), 0.0, 1.0), uHorPow));
      // sun: disc + two halos (bloom takes it from there)
      float s2 = sd * sd, s8 = s2 * s2 * s2 * s2, s64 = s8 * s8 * s8 * s8 * s8 * s8 * s8 * s8;
      col += uGlow * (s8 * 0.16 + s64 * 0.5 + pow(sd, 700.0) * 3.0) + uSunCol * smoothstep(0.99965, 0.99985, sd);
      // clouds: two noise layers on a plane overhead, sliding slowly
      vec2 cu = d.xz / (max(h, 0.0) + 0.16);
      float n = texture2D(tCloud, cu * 0.085 + vec2(uT * 0.0016, uT * 0.0007)).r * 0.62 + texture2D(tCloud, cu * 0.21 + vec2(-uT * 0.0011, uT * 0.0019)).g * 0.38;
      float cov = smoothstep(1.0 - uCloudK, 1.0 - uCloudK + 0.3, n) * smoothstep(0.015, 0.16, h);
      float lit = clamp(0.35 + (n - (1.0 - uCloudK)) * 2.2 + s8 * 0.6, 0.0, 1.0);
      col = mix(col, mix(uCloudDark, uCloudLit, lit) + uGlow * s64 * 0.5, cov * 0.92);
      // smoke veil of the battle: a dirty band that thickens toward the horizon
      float sm = texture2D(tCloud, cu * 0.05 + vec2(uT * 0.003, 0.0)).g;
      col = mix(col, uHaze * vec3(0.62, 0.58, 0.54), uSmoke * smoothstep(0.42, 0.0, h) * (0.35 + 0.5 * sm));
      // two far ridges drawn into the haze, then the haze itself
      float az = atan(d.x, d.z);
      float r1 = 0.016 + 0.011 * sin(az * 5.0 + 0.6) + 0.006 * sin(az * 13.0 + 2.1) + 0.003 * sin(az * 31.0 + 4.0);
      float r2 = 0.034 + 0.014 * sin(az * 3.0 + 2.0) + 0.007 * sin(az * 9.0 + 0.7) + 0.003 * sin(az * 23.0 + 1.0);
      col = mix(col, mix(uHaze, uRidge, 0.2), smoothstep(r2 + 0.003, r2 - 0.001, h) * 0.85);
      col = mix(col, mix(uHaze, uRidge, 0.36), smoothstep(r1 + 0.003, r1 - 0.001, h) * 0.9);
      col = mix(col, uHaze, exp(-max(h, 0.0) * 17.0) * 0.82);
      col = mix(col, uHaze, smoothstep(0.004, -0.02, h));
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;
  // smoke + fire: stateless billboards (a column is a ring of puffs cycling on the clock); premultiplied so both blend in one pass
  const PUFF_VS = `attribute vec3 aOrg; attribute vec4 aA, aB; uniform float uT; uniform vec3 uWind; varying vec2 vUv; varying vec4 vP; varying float vFogD;
    void main(){
      float life = aA.w, age = fract(uT / life + aA.x), k = aB.z, typ = aB.y, seed = aA.y;
      if (typ > 1.5) { age = clamp((uT - aA.x) / life, 0.0, 1.0); }              // one-shot dust: aA.x = start time
      vec3 p = aOrg; float sz = aA.z;
      if (typ < 0.5 || typ > 1.5) {                                              // smoke column / plume / dust
        float e = 1.0 - (1.0 - age) * (1.0 - age);
        p.y += aB.x * (typ > 1.5 ? e : age);
        p.xz += uWind.xz * (age * age * aB.x * 0.42) + vec2(sin(seed * 40.0 + age * 5.0 + uT * 0.2), cos(seed * 23.0 + age * 4.0)) * aB.w * (0.25 + age);
        sz *= 0.42 + 1.5 * (typ > 1.5 ? e : age);
      } else {                                                                   // flames
        p.y += aB.x * age; p.xz += vec2(sin(seed * 31.0 + uT * 3.0), cos(seed * 17.0 + uT * 2.3)) * aB.w * (0.4 + age);
        sz *= 1.0 - 0.7 * age;
      }
      float fade = typ > 1.5 ? (1.0 - age) * step(0.0005, age) * smoothstep(0.0, 0.08, age) : smoothstep(0.0, 0.1, age) * (1.0 - smoothstep(0.62, 1.0, age));
      vP = vec4(age, typ, k * fade, seed); vUv = uv;
      bool flame = typ > 0.5 && typ < 1.5; float rot = flame ? (seed - 0.5) * 0.7 + sin(uT * 7.0 + seed * 50.0) * 0.12 : seed * 6.283 + age * (seed - 0.5) * 3.0, c = cos(rot), s = sin(rot);
      vec2 q = (uv - 0.5) * sz; if (flame) q *= vec2(0.72, 1.7); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
      vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += q; vFogD = -mv.z;
      gl_Position = projectionMatrix * mv; if (k * fade < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const PUFF_FS = `uniform sampler2D tPuff; uniform vec3 uLit, uDark, uFire, uFogC, uDust; uniform float uFogD; varying vec2 vUv; varying vec4 vP; varying float vFogD;
    void main(){
      float a = texture2D(tPuff, vUv).a, age = vP.x, typ = vP.y; vec3 c; float k, al;
      float fog = 1.0 - exp(-uFogD * uFogD * vFogD * vFogD);
      if (typ > 0.5 && typ < 1.5) { float core = smoothstep(0.3, 0.85, a) * (1.0 - vUv.y * 0.7); c = mix(uFire * vec3(1.0, 0.28, 0.04), uFire * vec3(1.2, 1.05, 0.75), core) * ((1.0 - age * 0.5) * 1.5 * (1.0 - fog)); k = a * vP.z; al = a * vP.z * 0.4 * core; }
      else { vec3 base = typ > 1.5 ? uDust : mix(uDark, uLit, clamp(age * 1.25 + (vUv.y - 0.5) * 0.5, 0.0, 1.0)); base += uFire * vec3(1.0, 0.3, 0.05) * 0.07 * (1.0 - smoothstep(0.0, 0.14, age)) * step(typ, 0.5);
        al = clamp(a * 1.5, 0.0, 1.0) * vP.z * (typ > 1.5 ? 0.6 : 0.96); c = mix(base, uFogC, fog * 0.92); k = al; }
      // the colour is tone-mapped / encoded BEFORE it is premultiplied, so the blend is also right when the engine renders straight to the screen
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * k, al);
    }`;

  /* ---------- models ---------- */
  const WALLS = [0xf0e6cf, 0xf4f1e7, 0xe7cb9c, 0xecd3b6, 0xeee1b0], ROOFS = [0xc0634a, 0xab553c], SHUT = [0x4f7a96, 0x5d7d52, 0x8a5a3c, 0x73848f], DOOR = [0x6e4a32, 0x3f6a82, 0x8e3b2e, 0x4d6b4a];
  function houseGeo(T, h) {
    const g = new GB(), R = rng(h.seed), W = h.w, D = h.d, WH = h.wallH, y0 = 0.35, ey = y0 + WH, rh = h.roofH, o = 0.55, X = W / 2 + o, Z = D / 2 + o;
    const wall = A(WALLS[h.wallI]), roofC = A(ROOFS[h.roofI], 0.94 + R() * 0.1), trim = A(0xf4efe2), glass = A(0x4a5c70), shut = A(SHUT[(R() * 4) | 0]), door = A(DOOR[(R() * 4) | 0]), plinth = A(0xbdb19a), fascia = A(0xe6dac4), shutters = R() < 0.7;
    g.box(0, y0 / 2 - 0.6, 0, W + 0.16, y0 + 1.2, D + 0.16, plinth, { nb: 1 });                       // plinth, sunk so a sloping yard never shows a gap
    g.box(0, y0 + WH / 2, 0, W, WH, D, wall, { ao: 0.82, nb: 1 });
    if (h.floors > 1) g.box(0, y0 + 2.9, 0, W + 0.1, 0.12, D + 0.1, trim, { nb: 1 });
    g.box(0, ey + 0.05, 0, W + 2 * o, 0.14, D + 2 * o, fascia, { top: mulC(roofC, 0.9) });           // eaves
    const ry = ey + 0.12, rl = h.roofI ? X : (W - D) / 2 + 0.35, c1 = roofC, c2 = mulC(roofC, 0.93), c3 = mulC(roofC, 1.05);
    g.quad([-X, ry, Z], [X, ry, Z], [rl, ry + rh, 0], [-rl, ry + rh, 0], c1, 1, 0); g.quad([X, ry, -Z], [-X, ry, -Z], [-rl, ry + rh, 0], [rl, ry + rh, 0], c2, 1, 0);
    if (!h.roofI) { g.tri([X, ry, Z], [X, ry, -Z], [rl, ry + rh, 0], c3, 1, 1); g.tri([-X, ry, -Z], [-X, ry, Z], [-rl, ry + rh, 0], c3, 1, 1); }
    else { const gy = ey + rh * (D / 2) / Z + 0.12; g.tri([W / 2, ey, D / 2], [W / 2, ey, -D / 2], [W / 2, gy, 0], wall); g.tri([-W / 2, ey, -D / 2], [-W / 2, ey, D / 2], [-W / 2, gy, 0], wall); g.box(W / 2 + 0.02, ey + rh * 0.42, 0, 0.06, 0.5, 0.5, A(0x5a5248)); g.box(-W / 2 - 0.02, ey + rh * 0.42, 0, 0.06, 0.5, 0.5, A(0x5a5248)); }
    g.box(0, ry + rh + 0.02, 0, rl * 2 + 0.25, 0.14, 0.32, mulC(roofC, 0.82));                         // ridge tiles
    // windows / doors, face by face (face frame: x along the wall, +z out)
    const win = (u, yb, w, hh, sh) => {
      g.box(u, yb + hh / 2, 0.03, w + 0.18, hh + 0.18, 0.08, trim, { nb: 1 }); g.quad([u - w / 2, yb, 0.085], [u + w / 2, yb, 0.085], [u + w / 2, yb + hh, 0.085], [u - w / 2, yb + hh, 0.085], glass, 2, R() < 0.55 ? 1 : 0.15);
      g.box(u, yb + hh / 2, 0.09, 0.05, hh, 0.02, trim, { nb: 1 }); g.box(u, yb - 0.07, 0.1, w + 0.32, 0.07, 0.22, trim);
      if (sh) for (const s of [-1, 1]) g.box(u + s * (w / 2 + 0.25), yb + hh / 2, 0.06, 0.42, hh + 0.08, 0.05, shut, { nb: 1 });
    };
    const dU = h.porch * W * 0.2;
    [[0, D / 2, 0, W], [W / 2, 0, PI / 2, D], [0, -D / 2, PI, W], [-W / 2, 0, -PI / 2, D]].forEach(([fx, fz, fr, len], fi) => {
      const f = g.sub(fx, 0, fz, fr), us = fi & 1 ? [-len * 0.24, len * 0.24] : len > 10.4 ? [-len * 0.34, 0, len * 0.34] : [-len * 0.3, len * 0.3];
      for (let fl = 0; fl < h.floors; fl++) for (const u of us) {
        if (fi === 0 && fl === 0 && Math.abs(u - dU) < 1.75) continue; if (fi !== 0 && R() < 0.22) continue;
        const wide = fi === 0 && R() < 0.4; win(u, y0 + 0.98 + fl * 2.85, wide ? 1.7 : 1.2, 1.18, shutters && !wide);
      }
      if (fi === 0) {
        g.box(dU, y0 + 1.08, 0.03, 1.2, 2.2, 0.08, trim, { nb: 1 }); g.box(dU, y0 + 1.04, 0.07, 0.98, 2.06, 0.06, door, { nb: 1 }); g.box(dU + 0.36, y0 + 1.05, 0.11, 0.07, 0.07, 0.04, A(0xd8c890)); g.box(dU, y0 - 0.05, 0.75, 2.2, 0.2, 1.5, plinth);
        if (h.porch) { const pw = 3.4, pd = 1.9, py = y0 + 2.62; g.quad([dU - pw / 2, py - 0.42, pd], [dU + pw / 2, py - 0.42, pd], [dU + pw / 2, py, 0], [dU - pw / 2, py, 0], c3, 1, 0); g.quad([dU + pw / 2, py - 0.5, pd], [dU - pw / 2, py - 0.5, pd], [dU - pw / 2, py - 0.08, 0], [dU + pw / 2, py - 0.08, 0], fascia);
          for (const s of [-1, 1]) g.box(dU + s * (pw / 2 - 0.15), y0 + 1.05, pd - 0.18, 0.15, 2.3, 0.15, trim, { nb: 1 }); }
        if (h.floors > 1) { const by = y0 + 2.9; g.box(dU, by + 0.03, 0.62, 3, 0.14, 1.24, fascia); g.box(dU, by + 1.0, 1.2, 3, 0.07, 0.07, A(0x54585c)); for (let i = -3; i <= 3; i++) g.box(dU + i * 0.49, by + 0.55, 1.2, 0.05, 0.95, 0.05, A(0x54585c), { nb: 1 }); for (const s of [-1, 1]) g.box(dU + s * 1.48, by + 0.55, 0.62, 0.05, 0.95, 1.2, A(0x54585c), { nb: 1 }); win(dU, by + 0.14, 1.5, 2.05, false); }
      }
      if (fi === 1 && R() < 0.7) { g.box(len * 0.05, y0 + 0.45, 0.2, 0.85, 0.6, 0.34, A(0xdadbd6)); g.box(len * 0.05, y0 + 0.45, 0.38, 0.5, 0.42, 0.02, A(0x7a7f84)); } // the AC unit
      g.back(f);
    });
    // on the roof: chimney, the solar water heater every Israeli roof carries
    if (R() < 0.5) { const cx = (R() < 0.5 ? -1 : 1) * W * 0.24; g.box(cx, ry + rh * 0.5 + 0.5, D * 0.14, 0.55, 1.5, 0.55, mulC(wall, 0.95), { nb: 1 }); g.box(cx, ry + rh * 0.5 + 1.28, D * 0.14, 0.7, 0.1, 0.7, plinth); }
    { const sx = (R() < 0.5 ? -1 : 1) * W * (0.12 + R() * 0.12), yy = (zf) => ry + rh * (1 - zf) + 0.1, zz = (zf) => -Z * zf, a = 0.34, b = 0.8, x0 = sx - 0.7, x1 = sx + 0.7;
      g.quad([x1, yy(b), zz(b)], [x0, yy(b), zz(b)], [x0, yy(a), zz(a)], [x1, yy(a), zz(a)], A(0x27364c)); g.box(sx, yy(0.24) + 0.34, zz(0.24), 1.45, 0.46, 0.46, A(0xf2f2ee)); for (const s of [-1, 1]) g.box(sx + s * 0.55, yy(0.24) + 0.05, zz(0.24), 0.06, 0.3, 0.4, A(0x8a8e90), { nb: 1 }); }
    return g.build(T, true);
  }
  function ruinGeo(T, h) {
    const g = new GB(), R = rng(h.seed + 9), W = h.w, D = h.d, soot = A(0x38322c), wall = mixC(A(WALLS[h.wallI]), soot, 0.4), tile = mixC(A(ROOFS[h.roofI]), soot, 0.4), beam = A(0x2c2622);
    g.box(0, -0.42, 0, W + 0.16, 1.54, D + 0.16, mixC(A(0xbdb19a), soot, 0.3), { nb: 1 });
    [[0, D / 2, 0, W], [W / 2, 0, PI / 2, D], [0, -D / 2, PI, W], [-W / 2, 0, -PI / 2, D]].forEach(([fx, fz, fr, len]) => {
      const f = g.sub(fx, 0, fz, fr); let u = -len / 2;
      while (u < len / 2 - 0.05) { const ww = Math.min(0.8 + R() * 1.3, len / 2 - u), edge = Math.min(u + len / 2, len / 2 - u - ww), hh = edge < 1.1 ? 1.5 + R() * 1.9 : R() < 0.22 ? 0 : 0.3 + R() * R() * 2.3; if (hh > 0) g.box(u + ww / 2, 0.35 + hh / 2, -0.15, ww, hh, 0.3, mixC(wall, soot, R() * 0.55), { ao: 0.7, nb: 1, top: mixC(wall, soot, 0.2) }); u += ww; }
      g.back(f);
    });
    for (let k = 0; k < 34; k++) { const x = (R() - 0.5) * (W - 0.8), z = (R() - 0.5) * (D - 0.8), s = 0.3 + R() * 0.85, pile = 1 - Math.hypot(x / W, z / D) * 1.5; g.box(x, 0.35 + s * 0.3 + Math.max(0, pile) * R() * 0.8, z, s * (0.8 + R()), s * 0.62, s * (0.6 + R() * 0.8), R() < 0.38 ? tile : R() < 0.4 ? beam : mixC(wall, soot, R() * 0.7), { ry: R() * PI, ao: 0.7 }); }
    for (let k = 0; k < 6; k++) g.box((R() - 0.5) * W * 0.75, 0.55 + R() * 0.8, (R() - 0.5) * D * 0.75, 2.4 + R() * 3.2, 0.17, 0.2, beam, { ry: R() * PI });
    for (let k = 0; k < 9; k++) { const a = R() * TAU, d = Math.max(W, D) * (0.55 + R() * 0.35), s = 0.25 + R() * 0.5; g.box(Math.sin(a) * d, 0.1 + s * 0.2, Math.cos(a) * d * (D / W), s * 1.2, s * 0.5, s, R() < 0.5 ? tile : mixC(wall, soot, 0.5), { ry: R() * PI }); } // thrown debris
    { const sx = (R() - 0.5) * W * 0.35, sz = (R() - 0.5) * D * 0.3, P = [[sx - 2.3, 0.55, sz - 1.5], [sx + 2.4, 0.95, sz - 1.2], [sx + 2.0, 2.0, sz + 1.6], [sx - 2.0, 1.2, sz + 1.4]]; g.quad(P[0], P[3], P[2], P[1], tile, 1, 0); g.quad(P[0], P[1], P[2], P[3], mulC(beam, 1.4)); } // a slab of roof lying askew
    return g.build(T, true);
  }
  // a lumpy ball (canopy / rock): icosahedron pushed around by noise, squashed; returns a three.js geometry around the origin
  function lump(T, detail, sx, sy, sz, amp, seed) {
    const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (fbm(x * 1.7 + seed, z * 1.7 + y * 1.3 - seed, 2) - 0.5) * amp; p.setXYZ(i, x * sx * k, y * sy * k, z * sz * k); const l = Math.hypot(x / sx, y / sy, z / sz) || 1; n.setXYZ(i, x / sx / l, y / sy / l, z / sz / l); }
    return g;
  }
  const place = (g, x, y, z) => { g.translate(x, y, z); return g; };
  function oliveGeo(T, v, far) {
    const g = new GB(), R = rng(900 + v * 13), bark = A(0x7d6d5b), lite = A(0xb7c096), dark = A(0x66744f);
    const leaf = (x, y, z, nx, ny) => mixC(dark, lite, cl(0.56 + ny * 0.5 + (hash2((x * 9) | 0, (z * 9) | 0) - 0.5) * 0.42, 0, 1));
    if (far) { g.geo(place(lump(T, 1, 2.5, 1.7, 2.4, 0.5, 3), 0, 3.0, 0), leaf); g.box(0, 0.9, 0, 0.4, 2.2, 0.4, bark, { nb: 1 }); return g.build(T, false); }
    // a short gnarled trunk that forks
    let x = 0, z = 0, y = -0.35; const lean = [(R() - 0.5) * 0.5, (R() - 0.5) * 0.5];
    for (let i = 0; i < 3; i++) { const r0 = 0.3 - i * 0.055, r1 = r0 - 0.05, hh = i ? 0.62 : 0.95, c = new T.CylinderGeometry(r1, r0, hh, 5, 1, true); c.translate(0, hh / 2, 0); c.rotateZ(-lean[0] * i * 0.5); c.rotateX(lean[1] * i * 0.5); c.translate(x, y, z); g.geo(c, (px, py) => mulC(bark, 0.8 + 0.25 * cl(py / 2, 0, 1)), [0, 0]); c.dispose(); y += hh * 0.94; x += lean[0] * i * 0.3; z += lean[1] * i * 0.3; }
    for (let i = 0; i < 2; i++) { const a = R() * TAU, c = new T.CylinderGeometry(0.07, 0.13, 1.25, 4, 1, true); c.translate(0, 0.62, 0); c.rotateZ(0.75); c.rotateY(a + i * PI); c.translate(x, y - 0.25, z); g.geo(c, bark); c.dispose(); }
    // the canopy: one big billow and two smaller ones, silver-green above, dark below
    const cy = y + 1.2; g.geo(place(lump(T, 1, 1.85 + R() * 0.3, 1.25, 1.75 + R() * 0.3, 0.7, v * 5 + 1), x + (R() - 0.5) * 0.4, cy, z + (R() - 0.5) * 0.4), leaf);
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + R() * 1.1, d = 1.15 + R() * 0.75, rr = 0.95 + R() * 0.5; g.geo(place(lump(T, 0, rr * 1.15, rr * 0.8, rr * 1.1, 0.4, v * 3 + i + 7), x + Math.sin(a) * d, cy - 0.45 + R() * 1.0, z + Math.cos(a) * d), leaf); }
    return g.build(T, false);
  }
  function cypressGeo(T) {
    const g = new GB(), lite = A(0x56794f), dark = A(0x2c4630), pts = [[0.34, 0.5], [0.72, 1.6], [0.82, 3.4], [0.66, 6.2], [0.36, 8.6], [0.02, 10.2]].map(p => new T.Vector2(p[0], p[1]));
    const l = new T.LatheGeometry(pts, 7); g.geo(l, (x, y, z, nx, ny, nz) => mixC(dark, lite, cl(0.35 + y / 14 + (hash2((x * 7) | 0, (y * 3) | 0) - 0.5) * 0.35, 0, 1))); l.dispose();
    g.cyl(0, -0.3, 0, 0.16, 0.13, 1.0, 5, A(0x6a5a4a)); return g.build(T, false);
  }
  function bushGeo(T) {
    const g = new GB(), lite = A(0xa9bd72), dark = A(0x5e7440), leaf = (x, y, z, nx, ny) => mixC(dark, lite, cl(0.45 + ny * 0.6 + (hash2((x * 11) | 0, (z * 11) | 0) - 0.5) * 0.3, 0, 1));
    g.geo(place(lump(T, 1, 1.0, 0.72, 0.95, 0.6, 2), 0, 0.5, 0), leaf); g.geo(place(lump(T, 0, 0.6, 0.5, 0.62, 0.3, 5), 0.7, 0.32, 0.3), leaf); return g.build(T, false);
  }
  function rockGeo(T) {
    const g = new GB(), src = lump(T, 1, 1, 0.62, 0.88, 0.75, 9).toNonIndexed(), p = src.attributes.position, lite = A(0xd9d1bb), dark = A(0xa39a84), och = A(0xc2a76c);
    for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)], b = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)], c = [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)], my = (a[1] + b[1] + c[1]) / 3, hsh = hash2(i, 7); g.tri(a, b, c, mixC(mixC(dark, lite, cl(0.5 + my * 1.1, 0, 1)), och, hsh < 0.16 ? 0.5 : 0), 0, 0); }
    src.dispose(); return g.build(T, false);
  }
  function grassGeo(T) { // a tuft of dry blades; normals point up so it takes the light like the ground it stands on
    const R = rng(4), p = [], n = [], c = [], base = A(0x9d8a58), tip = A(0xcfbb80);
    for (let i = 0; i < 7; i++) { const a = R() * TAU, r = R() * 0.2, x = Math.sin(a) * r, z = Math.cos(a) * r, hh = 0.2 + R() * 0.3, w = 0.022 + R() * 0.02, bx = Math.sin(a) * (0.08 + R() * 0.16), bz = Math.cos(a) * (0.08 + R() * 0.16), px = Math.cos(a) * w, pz = -Math.sin(a) * w;
      const V = [[x - px, 0, z - pz], [x + px, 0, z + pz], [x + bx, hh, z + bz]]; for (const o of [[0, 1, 2], [0, 2, 1]]) for (const j of o) { p.push(V[j][0], V[j][1], V[j][2]); n.push(0, 1, 0); const cc = j === 2 ? tip : base; c.push(cc[0], cc[1], cc[2]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
  }
  // dry-stone walls: a textured strip (two faces + cap) along each polyline, standing on the land
  function wallsGeo(T, walls, hAt) {
    const p = [], n = [], uv = [], R = rng(31);
    const quad = (a, b, c, d, nx, ny, nz, u0, u1, v0, v1) => { for (const [q, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) { p.push(q[0], q[1], q[2]); n.push(nx, ny, nz); uv.push(u, v); } };
    for (const w of walls) {
      if (w.kind !== 'stone') continue; let s = R() * 3; const P = w.pts, top = P.map(q => hAt(q[0], q[1]) + w.h * (w.ruin ? 0.35 + R() * 0.75 : 0.93 + R() * 0.14)), bot = P.map(q => hAt(q[0], q[1]) - 0.6);
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w.t / 2, nz = dx / l * w.t / 2, u0 = s / 2.3, u1 = (s + l) / 2.3; s += l;
        const al = [a[0] + nx, a[1] + nz], ar = [a[0] - nx, a[1] - nz], bl = [b[0] + nx, b[1] + nz], br = [b[0] - nx, b[1] - nz], v1 = 0.875 * Math.min(1, (w.ruin ? 1.45 : w.h) / 1.1);
        quad([al[0], bot[i], al[1]], [bl[0], bot[i + 1], bl[1]], [bl[0], top[i + 1], bl[1]], [al[0], top[i], al[1]], -dz / l * -1, 0, dx / l * -1 * -1, u1, u0, 0, v1);
        quad([br[0], bot[i + 1], br[1]], [ar[0], bot[i], ar[1]], [ar[0], top[i], ar[1]], [br[0], top[i + 1], br[1]], dz / l * -1, 0, -dx / l * -1 * -1, u0, u1, 0, v1);
        quad([al[0], top[i], al[1]], [bl[0], top[i + 1], bl[1]], [br[0], top[i + 1], br[1]], [ar[0], top[i], ar[1]], 0, 1, 0, u0, u1, 0.9, 0.99);
        if (i === 0) quad([ar[0], bot[i], ar[1]], [al[0], bot[i], al[1]], [al[0], top[i], al[1]], [ar[0], top[i], ar[1]], -dx / l, 0, -dz / l, 0, w.t / 2.3, 0, v1);
        if (i === P.length - 2) quad([bl[0], bot[i + 1], bl[1]], [br[0], bot[i + 1], br[1]], [br[0], top[i + 1], br[1]], [bl[0], top[i + 1], bl[1]], dx / l, 0, dz / l, 0, w.t / 2.3, 0, v1);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere(); return g;
  }

  /* ---------- props: everything small and static, one vertex-coloured mesh ---------- */
  function propsGeo(T, B, PL) {
    const g = new GB(), D = PL.P, hAt = B.hAt, lamps = [];
    const wood = A(0x7b644a), steel = A(0x8f9498), dark = A(0x50555a), white = A(0xf0ece2), conc = A(0xd6cfbf), glassC = A(0x4a5c70), pane = A(0x9db3c2);
    // wooden utility poles (the wires are a separate line mesh)
    for (const p of D.poles) { g.at(p.x, hAt(p.x, p.z), p.z, p.h); g.cyl(0, -0.4, 0, 0.15, 0.1, 8.6, 6, wood, { ao: 0.7 }); g.box(0, 7.6, 0, 1.9, 0.11, 0.12, mulC(wood, 0.85)); for (const s of [-0.8, 0, 0.8]) g.box(s, 7.74, 0, 0.07, 0.18, 0.07, A(0xd8d4c8)); g.box(0.2, 6.7, 0, 0.3, 0.45, 0.26, steel); }
    // street lamps: the arm reaches over the road, the lens (surface type 3) glows at dusk
    for (const p of D.lamps) { const y = hAt(p.x, p.z), a = p.rot + PI; g.at(p.x, y, p.z, a); g.cyl(0, -0.3, 0, 0.09, 0.06, 6.2, 6, steel, { ao: 0.8 }); g.box(0, 5.86, 0.6, 0.07, 0.07, 1.3, steel); g.box(0, 5.82, 1.3, 0.34, 0.12, 0.62, dark); g.box(0, 5.745, 1.3, 0.26, 0.03, 0.5, [1, 1, 1], { k: [3, 0] }); lamps.push({ x: p.x + Math.sin(a) * 1.3, y: y + 5.74, z: p.z + Math.cos(a) * 1.3, tag: p.tag }); }
    // parked cars
    const CARC = [0xe8e8e2, 0xb6bbc0, 0x2f5f9a, 0xa53c31, 0x3d4146];
    for (const c of D.cars) { g.at(c.x, hAt(c.x, c.z), c.z, c.rot); const col = A(CARC[c.tint % 5]);
      g.box(0, 0.62, 0, 1.76, 0.6, 4.2, col, { ao: 0.75 }); g.box(0, 1.17, -0.2, 1.58, 0.52, 2.15, glassC, { k: [2, 0.15], nb: 1 }); g.box(0, 1.46, -0.2, 1.62, 0.08, 1.95, col);
      for (const sx of [-0.8, 0.8]) { for (const sz of [-1.25, 0.85]) g.box(sx, 1.17, sz, 0.07, 0.52, 0.09, col, { nb: 1 }); for (const sz of [-1.35, 1.35]) g.box(sx * 1.06, 0.32, sz, 0.24, 0.64, 0.64, A(0x24262a)); }
      g.box(0, 0.66, 2.1, 1.5, 0.15, 0.06, A(0xf4f0e0)); g.box(0, 0.66, -2.1, 1.5, 0.14, 0.06, A(0x9a2a22)); }
    for (const b of D.benches) { g.at(b.x, hAt(b.x, b.z), b.z, b.rot); g.box(0, 0.46, 0, 1.6, 0.07, 0.46, wood); g.box(0, 0.82, -0.21, 1.6, 0.36, 0.06, wood); for (const sx of [-0.65, 0.65]) g.box(sx, 0.22, 0, 0.07, 0.44, 0.42, dark, { nb: 1 }); }
    // the bus stop (open toward the road = local -z)
    { const b = D.bus, y = hAt(b.x, b.z); g.at(b.x, y, b.z, b.rot);
      for (const sx of [-1.75, 1.75]) for (const sz of [-0.62, 0.62]) g.box(sx, 1.22, sz, 0.08, 2.44, 0.08, dark, { nb: 1 });
      g.box(0, 2.48, -0.12, 3.9, 0.1, 1.9, A(0xa8402f), { top: A(0xb44a38) }); g.box(0, 1.36, 0.64, 3.4, 1.75, 0.04, pane, { k: [2, 0.15] }); g.box(-1.76, 1.36, 0, 0.04, 1.75, 1.2, pane, { k: [2, 0.15] });
      g.box(0, 0.47, 0.3, 2.7, 0.07, 0.42, wood); for (const sx of [-1.1, 1.1]) g.box(sx, 0.23, 0.3, 0.07, 0.46, 0.36, dark, { nb: 1 }); g.cyl(2.7, -0.2, -0.7, 0.05, 0.05, 3.3, 5, steel); }
    // the entrance sign: a limestone base, the plaque is a textured quad (signsGeo)
    { const s = D.sign, y = hAt(s.x, s.z), st = [A(0xd8ccb0), A(0xcdbf9f), A(0xe2d8bf), A(0xbfb295)]; g.at(s.x, y, s.z, s.rot);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) g.box(-1.68 + i * 0.84 + ((r & 1) ? 0.2 : 0), 0.06 + r * 0.38, 0, 0.81, 0.37, 0.8 - r * 0.05, st[(i * 3 + r * 5) % 4], { ao: 0.8 });
      g.box(0, 1.2, 0, 4.3, 0.1, 0.82, st[2]); g.box(0, 1.78, 0, 3.9, 1.06, 0.2, A(0xe9e0c8)); g.box(0, 2.36, 0, 4.1, 0.1, 0.3, st[1]); }
    // the playground: shade sail on four posts, slide, swings, a spring rider
    { const p = D.play, y = hAt(p.x, p.z); g.at(p.x, y, p.z, p.rot);
      const c = [[-5, 4.2, -3.8], [5, 3.4, -3.8], [5, 3.2, 3.8], [-5, 4.4, 3.8]], sail = A(0xe8dcc0), sail2 = A(0xd98a4a);
      for (const q of c) g.cyl(q[0], -0.2, q[2], 0.1, 0.08, q[1] + 0.25, 6, steel);
      g.tri(c[0], c[2], c[1], sail); g.tri(c[0], c[1], c[2], mulC(sail, 0.62)); g.tri(c[0], c[3], c[2], sail2); g.tri(c[0], c[2], c[3], mulC(sail2, 0.62));
      const red = A(0xc8432f), yel = A(0xe9b93a), blue = A(0x3f78b4);
      g.box(-2.6, 1.5, -2.6, 1.1, 0.1, 1.0, blue); for (const sx of [-0.5, 0.5]) for (const sz of [-0.45, 0.45]) g.box(-2.6 + sx, 0.75, -2.6 + sz, 0.08, 1.5, 0.08, steel, { nb: 1 });
      g.quad([-2.95, 1.5, -2.1], [-2.25, 1.5, -2.1], [-2.25, 0.18, 0.7], [-2.95, 0.18, 0.7], yel); g.quad([-2.95, 1.5, -2.1], [-2.95, 0.18, 0.7], [-2.25, 0.18, 0.7], [-2.25, 1.5, -2.1], mulC(yel, 0.6));
      for (const sx of [-2.98, -2.22]) g.quad([sx, 1.72, -2.1], [sx, 1.5, -2.1], [sx, 0.18, 0.7], [sx, 0.4, 0.7], red), g.quad([sx, 1.72, -2.1], [sx, 0.4, 0.7], [sx, 0.18, 0.7], [sx, 1.5, -2.1], red);
      for (let i = 0; i < 5; i++) g.box(-2.6, 0.25 + i * 0.28, -3.15, 0.6, 0.05, 0.08, red);
      for (const sx of [2.2, 4.4]) g.cyl(sx, -0.2, 1.4, 0.07, 0.07, 2.55, 6, red); g.box(3.3, 2.32, 1.4, 2.4, 0.09, 0.09, red);
      for (const sx of [2.85, 3.75]) { g.box(sx - 0.18, 1.4, 1.4, 0.02, 1.8, 0.02, dark, { nb: 1 }); g.box(sx + 0.18, 1.4, 1.4, 0.02, 1.8, 0.02, dark, { nb: 1 }); g.box(sx, 0.5, 1.4, 0.46, 0.05, 0.2, blue); }
      g.cyl(0.4, 0, -2.3, 0.06, 0.06, 0.45, 5, dark); g.box(0.4, 0.62, -2.3, 0.28, 0.36, 0.8, yel); g.box(0.4, 0.92, -2.02, 0.5, 0.05, 0.05, red); }
    // the water tower: the landmark of every moshav and kibbutz
    { const t = D.tower, y = hAt(t.x, t.z); g.at(t.x, y, t.z, 0.4); g.cyl(0, -0.6, 0, 1.55, 1.3, 13.7, 12, conc, { ao: 0.76, open: 1 }); g.cyl(0, 13.1, 0, 1.3, 3.3, 2.2, 12, mulC(conc, 0.9), { open: 1 }); g.cyl(0, 15.3, 0, 3.3, 3.3, 3.5, 14, white, { open: 1 });
      g.cyl(0, 16.3, 0, 3.34, 3.34, 0.6, 14, A(0x3f6fa8), { open: 1 }); g.cyl(0, 18.8, 0, 3.3, 0.5, 0.95, 14, mulC(conc, 0.96)); g.box(0, 6.6, 1.5, 0.5, 13, 0.07, dark, { nb: 1 }); g.box(0, 20.5, 0, 0.06, 1.7, 0.06, dark); }
    // the old carob on the hilltop
    { const c = D.carob, y = hAt(c.x, c.z), lite = A(0x7f9656), dk = A(0x43593a), leaf = (x, yy, z, nx, ny) => mixC(dk, lite, cl(0.5 + ny * 0.6 + (hash2((x * 5) | 0, (z * 5) | 0) - 0.5) * 0.3, 0, 1)); g.at(c.x, y, c.z, 0);
      g.cyl(0, -0.3, 0, 0.5, 0.32, 2.9, 7, A(0x6a5846), { ao: 0.7, open: 1 }); g.geo(place(lump(T, 2, 4.3, 2.5, 4.1, 0.5, 21), 0, 4.6, 0), leaf); g.geo(place(lump(T, 1, 2.6, 1.7, 2.5, 0.4, 23), 2.6, 3.9, 1.2), leaf); g.geo(place(lump(T, 1, 2.4, 1.6, 2.6, 0.4, 25), -2.2, 4.2, -1.6), leaf); }
    // plastered garden walls
    for (const w of D.walls) { if (w.kind !== 'plaster') continue; const a = w.pts[0], b = w.pts[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.2)), ry = Math.atan2(b[0] - a[0], b[1] - a[1]);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, mx = lerp(a[0], b[0], t), mz = lerp(a[1], b[1], t); g.at(mx, hAt(mx, mz), mz, ry); g.box(0, w.h / 2 - 0.3, 0, w.t, w.h + 0.6, L / n + 0.03, white, { ao: 0.78, nb: 1, top: A(0xd9cfba) }); } }
    return { geo: g.build(T, true), lamps };
  }
  // textured quads from the sign atlas: the entrance plaque, the bus-stop flag and poster, street-name plates
  function signsGeo(T, B, PL) {
    const p = [], n = [], uv = [], D = PL.P, hAt = B.hAt;
    const q = (ox, oy, oz, ry, lx, ly, lz, w, h, u0, v0, u1, v1, flip) => { const c = Math.cos(ry), s = Math.sin(ry), f = flip ? -1 : 1, V = [[-w / 2 * f, -h / 2, u0, v0], [w / 2 * f, -h / 2, u1, v0], [w / 2 * f, h / 2, u1, v1], [-w / 2 * f, h / 2, u0, v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { const X = lx + V[i][0], Y = ly + V[i][1]; p.push(ox + X * c + lz * s, oy + Y, oz - X * s + lz * c); n.push(s * f, 0, c * f); uv.push(V[i][2], V[i][3]); } };
    { const s = D.sign, y = hAt(s.x, s.z); q(s.x, y, s.z, s.rot, 0, 1.78, 0.105, 3.7, 0.925, 0, 0.5, 1, 1, false); q(s.x, y, s.z, s.rot, 0, 1.78, -0.105, 3.7, 0.925, 0, 0.5, 1, 1, true); }
    { const b = D.bus, y = hAt(b.x, b.z); q(b.x, y, b.z, b.rot, 2.98, 2.62, -0.7, 0.46, 0.92, 0, 0, 0.125, 0.5, false); q(b.x, y, b.z, b.rot, 2.98, 2.62, -0.705, 0.46, 0.92, 0, 0, 0.125, 0.5, true); q(b.x, y, b.z, b.rot, -0.85, 1.42, 0.6, 1.3, 1.3, 0.125, 0, 0.375, 0.5, true); }
    for (const l of D.lamps) if (l.tag === 'link' || l.tag === 'portal') { const y = hAt(l.x, l.z); q(l.x, y, l.z, l.rot, 0, 2.7, 0.1, 0.72, 0.36, 0.375, 0.25, 0.625, 0.5, false); q(l.x, y, l.z, l.rot, 0, 2.7, -0.1, 0.72, 0.36, 0.375, 0.25, 0.625, 0.5, true); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
  }
  function wiresGeo(T, B, PL) {
    const p = [], hAt = B.hAt;
    for (const line of PL.P.wires) for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], ya = hAt(a.x, a.z) + 7.85, yb = hAt(b.x, b.z) + 7.85, L = Math.hypot(b.x - a.x, b.z - a.z), sag = 0.3 + L * 0.016;
      for (const s of [-0.8, 0, 0.8]) { const ax = a.x + Math.cos(a.h) * s, az = a.z - Math.sin(a.h) * s, bx = b.x + Math.cos(b.h) * s, bz = b.z - Math.sin(b.h) * s; let px = ax, py = ya, pz = az;
        for (let k = 1; k <= 8; k++) { const t = k / 8, x = lerp(ax, bx, t), z = lerp(az, bz, t), y = lerp(ya, yb, t) - sag * 4 * t * (1 - t); p.push(px, py, pz, x, y, z); px = x; py = y; pz = z; } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g;
  }
  /* ---------- terrain meshes ---------- */
  function terrainGeo(T, B) { // the same triangulation as hAt(): height() and the mesh agree exactly
    const pos = new Float32Array(NV * NV * 3), uv = new Float32Array(NV * NV * 2), idx = new Uint16Array(NC * NC * 6);
    for (let iz = 0, o = 0, u = 0; iz < NV; iz++) for (let ix = 0; ix < NV; ix++) { pos[o++] = ix * CS - HALF; pos[o++] = B.Hh[iz * NV + ix]; pos[o++] = iz * CS - HALF; uv[u++] = ix / NC; uv[u++] = 1 - iz / NC; }
    for (let iz = 0, o = 0; iz < NC; iz++) for (let ix = 0; ix < NC; ix++) { const a = iz * NV + ix, b = a + 1, c = a + NV, d = c + 1; idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = d; idx[o++] = b; idx[o++] = c; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  function farGeo(T, B) { // square rings from the edge of the baked land out to the horizon (the inner ring shares the border vertices)
    const NS = NC / 2, per = NS * 4, radii = [HALF, 186, 200, 220, 250, 295, 360, 450, 580, 760, 1000, 1350, 1850], pos = [], col = [], uv = [], idx = [];
    for (let k = 0; k < radii.length; k++) for (let i = 0; i < per; i++) {
      const r = radii[k], side = (i / NS) | 0, t = (i % NS) / NS * 2 - 1; let x, z; if (side === 0) { x = t * r; z = -r; } else if (side === 1) { x = r; z = t * r; } else if (side === 2) { x = -t * r; z = r; } else { x = -r; z = -t * r; }
      const y = k === 0 ? B.Hh[cl(Math.round((z + HALF) * INV), 0, NC) * NV + cl(Math.round((x + HALF) * INV), 0, NC)] : macro(x, z);
      const n = k === 0 ? 0.5 : fbm(x * 0.0045 + 3, z * 0.0045 + 1, 3), m = k === 0 ? 1 : 0.84 + 0.36 * n, gk = k === 0 ? 0 : ss(0.42, 0.7, fbm(x * 0.002 + 9, z * 0.002 + 4, 2));
      pos.push(x, y, z); uv.push(x / 128, z / 128); col.push(m * (1 - 0.1 * gk), m * (1 + 0.04 * gk), m * (1 - 0.14 * gk));
    }
    for (let k = 0; k < radii.length - 1; k++) for (let i = 0; i < per; i++) { const a = k * per + i, b = k * per + (i + 1) % per, c = a + per, d = b + per; idx.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  /* ---------- smoke / fire / dust: one instanced draw call (see PUFF_VS) ---------- */
  function Puffs(T, N, U) {
    const base = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.setIndex(base.index); g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    const mk = (n) => { const a = new T.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(T.DynamicDrawUsage); return a; }, aOrg = mk(3), aA = mk(4), aB = mk(4);
    for (let i = 0; i < N; i++) aA.array[i * 4 + 3] = 1;
    g.setAttribute('aOrg', aOrg); g.setAttribute('aA', aA); g.setAttribute('aB', aB); g.instanceCount = N;
    const mat = new T.ShaderMaterial({ uniforms: U, vertexShader: PUFF_VS, fragmentShader: PUFF_FS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = -5; mesh.matrixAutoUpdate = false;
    const free = []; for (let i = N - 1; i >= 0; i--) free.push(i);
    return { mesh, N, free,
      alloc(n) { const s = []; while (s.length < n && free.length) s.push(free.pop()); return s; },
      release(s) { for (let i = 0; i < s.length; i++) { aB.array[s[i] * 4 + 2] = 0; free.push(s[i]); } s.length = 0; aB.needsUpdate = true; },
      // origin · a0 = phase 0..1 (dust: start time) · seed · size · life · rise · typ 0 smoke / 1 flame / 2 dust · k · spread
      put(i, x, y, z, a0, seed, size, life, rise, typ, k, spread) { const o = aOrg.array, a = aA.array, b = aB.array; o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z; a[i * 4] = a0; a[i * 4 + 1] = seed; a[i * 4 + 2] = size; a[i * 4 + 3] = life; b[i * 4] = rise; b[i * 4 + 1] = typ; b[i * 4 + 2] = k; b[i * 4 + 3] = spread; aOrg.needsUpdate = aA.needsUpdate = aB.needsUpdate = true; },
      setK(s, k) { for (let i = 0; i < s.length; i++) aB.array[s[i] * 4 + 2] = k; aB.needsUpdate = true; },
    };
  }

  /* ================= time of day ================= */
  // colours as they should look on screen; az: where the sun stands (0 = south, 90 = east, -90 = west), el: its elevation (deg)
  const PRESETS = {
    noon:   { az: 30, el: 62, sun: 0xfff3dc, sunI: 2.0, hs: 0xd4e4ff, hg: 0xb6a07c, hI: 0.92, fog: 0xc6d8e8, fogD: 0.00125, zen: 0x3a78cc, hor: 0xb4d2ec, horPow: 2.4, glow: 0xfff0d0, glowI: 1.1, disc: 30, cl: 0xe9e9e6, cd: 0xa2b0c2, cloudK: 0.4, ridge: 0x6f8f92, smoke: 0, lamp: 0, win: 0, plume: 0 },
    battle: { az: 50, el: 50, sun: 0xffebc8, sunI: 2.05, hs: 0xcbd8ea, hg: 0xab9470, hI: 0.95, fog: 0xc8cfd0, fogD: 0.0017, zen: 0x4a7fc2, hor: 0xc0d0d8, horPow: 2.0, glow: 0xffe6b8, glowI: 1.3, disc: 26, cl: 0xe4e0d6, cd: 0x868a92, cloudK: 0.5, ridge: 0x7c8c88, smoke: 0.5, lamp: 0, win: 0, plume: 1 },
    golden: { az: -116, el: 19, sun: 0xffc27a, sunI: 2.25, hs: 0xe4d8c2, hg: 0xc49a66, hI: 0.9, fog: 0xf0dab4, fogD: 0.0016, zen: 0x7098c8, hor: 0xf7dfb2, horPow: 1.5, glow: 0xffcf8a, glowI: 2.2, disc: 24, cl: 0xf3e0bc, cd: 0xbda892, cloudK: 0.34, ridge: 0x9c9a78, smoke: 0, lamp: 0, win: 0.3, plume: 0 },
    dusk:   { az: -100, el: 4, sun: 0xff9050, sunI: 1.15, hs: 0x8a8cc0, hg: 0x7c5a50, hI: 0.74, fog: 0xd9a07c, fogD: 0.002, zen: 0x3a4a86, hor: 0xffa868, horPow: 1.3, glow: 0xff9a50, glowI: 2.3, disc: 16, cl: 0xf6a878, cd: 0x5c4c70, cloudK: 0.46, ridge: 0x6a5a66, smoke: 0, lamp: 1, win: 1, plume: 0 },
  };
  function resolve(p) {
    const a = p.az * PI / 180, e = p.el * PI / 180;
    return { dir: [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)], sun: C(p.sun), sunI: p.sunI, hs: C(p.hs), hg: C(p.hg), hI: p.hI, fog: E(p.fog), fogD: p.fogD, zen: E(p.zen), hor: E(p.hor), horPow: p.horPow,
      glow: C(p.glow, p.glowI), disc: C(p.sun, p.disc), cl: E(p.cl), cd: E(p.cd), cloudK: p.cloudK, ridge: E(p.ridge), smoke: p.smoke, lamp: p.lamp, win: p.win, plume: p.plume };
  }
  function mixState(a, b, t, out) { for (const k in a) { const va = a[k], vb = b[k]; if (typeof va === 'number') out[k] = lerp(va, vb, t); else { const o = out[k] || (out[k] = [0, 0, 0]); o[0] = lerp(va[0], vb[0], t); o[1] = lerp(va[1], vb[1], t); o[2] = lerp(va[2], vb[2], t); } } return out; }

  /* ================= build ================= */
  function build(ctx, opts) {
    if (API.world) API.world.dispose();
    opts = opts || {}; const T = ctx.T, H = ctx.H, scene = ctx.scene, q = opts.quality || (H && H.q) || 'high', low = q === 'low';
    const B = bake(), PL = plan(B, q), D = PL.P, col = PL.col, hAt = B.hAt, pts = PL.pts;
    const group = new T.Group(); group.name = 'katzir'; scene.add(group);
    const texs = [], tx = (t) => { texs.push(t); return t; }, v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
    const still = (m) => { m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m); return m; };

    /* ---- light, fog, sky ---- */
    const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1), sun = new T.DirectionalLight(0xffffff, 1), fog = new T.FogExp2(0xffffff, 0.001), sunDir = new T.Vector3(0, 1, 0);
    group.add(hemi); group.add(sun); group.add(sun.target); const prevFog = scene.fog; scene.fog = fog;
    const SU = { uZen: { value: new T.Vector3() }, uHor: { value: new T.Vector3() }, uHaze: { value: new T.Vector3() }, uSunDir: { value: sunDir }, uSunCol: { value: new T.Vector3() }, uGlow: { value: new T.Vector3() }, uCloudLit: { value: new T.Vector3() }, uCloudDark: { value: new T.Vector3() }, uRidge: { value: new T.Vector3() },
      uCloudK: { value: 0.4 }, uT: { value: 0 }, uSmoke: { value: 0 }, uHorPow: { value: 2 }, tCloud: { value: tx(texCloud(T)) } };
    const sky = new T.Mesh(new T.SphereGeometry(1, 24, 12), new T.ShaderMaterial({ uniforms: SU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false, depthTest: false, fog: false }));
    sky.frustumCulled = false; sky.renderOrder = -1000; still(sky);

    /* ---- materials ---- */
    const U = { uWin: { value: 0 }, uLamp: { value: 0 }, uT: { value: 0 }, uSkyRef: { value: new T.Vector3(0.5, 0.6, 0.8) } };
    const kHook = function (sh) {
      Object.assign(sh.uniforms, U, this.userData.own);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK; varying vec2 vK; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vK; varying vec3 vWP; varying vec3 vWN; uniform float uScorch, uBurn, uWin, uLamp, uT; uniform vec3 uSkyRef;\nfloat kH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nfloat kN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(kH(i), kH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(kH(i + vec3(0.0, 1.0, 0.0)), kH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(kH(i + vec3(0.0, 0.0, 1.0)), kH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(kH(i + vec3(0.0, 1.0, 1.0)), kH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }')
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float kt = vK.x, cd = length(vWP - cameraPosition);
          if (kt > 0.5 && kt < 1.5) {                                   // clay roof tiles: courses down the slope, barrels across
            float sl = max(length(vWN.xz), 0.2), s = vWP.y / sl * 3.1; vec3 tg = normalize(vec3(vWN.z, 0.0, -vWN.x) + vec3(1e-4, 0.0, 0.0));
            float u = dot(vWP, tg) * 3.4 + floor(s) * 0.5, cr = fract(s);
            float sh = (0.8 + 0.2 * sin(fract(u) * 3.14159)) * (0.76 + 0.24 * smoothstep(0.0, 0.3, cr)) * (0.93 + 0.14 * fract(sin(floor(u) * 12.9898 + floor(s) * 78.233) * 43758.5453));
            diffuseColor.rgb *= mix(0.9, sh, clamp(1.0 - cd / 85.0, 0.0, 1.0));
          } else if (kt > 1.5 && kt < 2.5) {                            // window glass: a little sky, lamplight at dusk, fire inside when the house burns
            vec3 rf = reflect(normalize(vWP - cameraPosition), normalize(vWN));
            diffuseColor.rgb = mix(diffuseColor.rgb, uSkyRef, 0.55 * smoothstep(-0.15, 0.5, rf.y));
            totalEmissiveRadiance += vec3(1.0, 0.7, 0.36) * (uWin * vK.y * 1.5) + vec3(1.0, 0.36, 0.08) * (uBurn * (2.2 + 1.4 * sin(uT * 11.0 + vWP.x * 3.0 + vWP.y * 5.0)));
          } else if (kt > 2.5) { totalEmissiveRadiance += vec3(1.0, 0.85, 0.58) * (uLamp * 7.0); diffuseColor.rgb = mix(vec3(0.75), vec3(0.1), uLamp); }
          if (uScorch > 0.002) {                                        // soot creeping over a damaged house
            float n1 = kN(vWP * vec3(0.5, 0.36, 0.5)), n2 = kN(vWP * 2.3 + 7.0);
            float th = 1.02 - uScorch * 0.85, m = smoothstep(th, th + 0.2, n1 * 0.72 + n2 * 0.28);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.06 + vec3(0.02, 0.018, 0.016), m * 0.94);
          } }`);
    };
    const matK = (own) => { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.userData.lin = true; m.userData.own = own || { uScorch: { value: 0 }, uBurn: { value: 0 } }; m.onBeforeCompile = kHook; return m; };
    // vegetation: vertex colours x instance tint, a light sway in the wind
    const mVeg = new T.MeshLambertMaterial({ vertexColors: true }); mVeg.userData.lin = true;
    mVeg.onBeforeCompile = (sh) => { sh.uniforms.uT = U.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float sw = max(position.y, 0.0) * 0.011, ph = instanceMatrix[3][0] * 0.21 + instanceMatrix[3][2] * 0.17;
        transformed.x += sin(uT * 1.15 + ph) * sw + sin(uT * 2.7 + ph * 3.0 + position.x) * sw * 0.35; transformed.z += cos(uT * 0.9 + ph * 1.3) * sw;
      #endif`); };
    const mRock = new T.MeshLambertMaterial({ vertexColors: true }); mRock.userData.lin = true;

    /* ---- the land ---- */
    const TS = low ? 1024 : 2048, gtex = tx(texGround(T, B, PL, TS)), det = tx(texDetail(T)), farTex = tx(texFar(T));
    gtex.anisotropy = low ? 2 : 8;
    const mLand = new T.MeshLambertMaterial({ map: gtex }); mLand.userData.lin = true;
    mLand.onBeforeCompile = (sh) => { sh.uniforms.tDet = { value: det }; sh.uniforms.tFar = { value: farTex };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = transformed;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D tDet, tFar;').replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 w = vWP.xz; float cd = length(vWP - cameraPosition), nearK = 1.0 - smoothstep(5.0, 38.0, cd);
          float d1 = texture2D(tDet, w * 0.37).r, d2 = texture2D(tDet, w * 0.047).g, d3 = texture2D(tDet, w * 1.9).r;
          diffuseColor.rgb *= (0.8 + 0.4 * d1) * (0.84 + 0.32 * d2) * mix(1.0, 0.78 + 0.44 * d3, nearK);
          float ek = smoothstep(150.0, 174.0, max(abs(w.x), abs(w.y)));
          if (ek > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, mapTexelToLinear(texture2D(tFar, w / 128.0)).rgb, ek); }`); };
    const land = still(new T.Mesh(terrainGeo(T, B), mLand));
    const mFar = new T.MeshLambertMaterial({ map: farTex, vertexColors: true }); mFar.userData.lin = true; still(new T.Mesh(farGeo(T, B), mFar));

    /* ---- walls, props, signs, wires ---- */
    const stone = tx(texStone(T)), mStone = new T.MeshLambertMaterial({ map: stone }); mStone.userData.lin = true; still(new T.Mesh(wallsGeo(T, D.walls, hAt), mStone));
    const pg = propsGeo(T, B, PL), mProps = matK(); still(new T.Mesh(pg.geo, mProps));
    const atlas = tx(texAtlas(T)), mSign = new T.MeshLambertMaterial({ map: atlas }); mSign.userData.lin = true; still(new T.Mesh(signsGeo(T, B, PL), mSign));
    const mWire = new T.LineBasicMaterial({ color: 0x000000 }); mWire.color.setRGB(0.012, 0.012, 0.014); mWire.userData.lin = true; still(new T.LineSegments(wiresGeo(T, B, PL), mWire));

    /* ---- vegetation and rocks (instanced) ---- */
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), S3 = new T.Vector3(), P3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), CC = new T.Color();
    const inst = (geo, list, mat, fn) => { if (!list.length) { geo.dispose(); return null; } const m = new T.InstancedMesh(geo, mat, list.length); for (let i = 0; i < list.length; i++) { const o = list[i]; S3.set(1, 1, 1); CC.setRGB(1, 1, 1); Q.setFromAxisAngle(UP, o.rot || 0); P3.set(o.x, o.y, o.z); fn(o); M4.compose(P3, Q, S3); m.setMatrixAt(i, M4); m.setColorAt(i, CC); } m.frustumCulled = false; return still(m); };
    const olives = D.olives.concat([{ x: PLAZA.x, z: PLAZA.z, y: B.plazaY - 0.15, s: 1.5, rot: 1, tint: 0.5, v: 1 }]);
    const oliveTint = (o) => { S3.setScalar(o.s); CC.setRGB(0.86 + 0.26 * o.tint, 0.9 + 0.18 * o.tint, 0.84 + 0.22 * (1 - o.tint)); };
    for (let v = 0; v < 3; v++) inst(oliveGeo(T, v, false), olives.filter(o => o.v === v), mVeg, oliveTint);
    inst(oliveGeo(T, 0, true), D.oliveFar, mVeg, oliveTint);
    inst(cypressGeo(T), D.cypress, mVeg, (o) => { S3.set(o.s, o.s * (0.9 + o.tint * 0.25), o.s); CC.setRGB(0.88 + 0.2 * o.tint, 0.9 + 0.16 * o.tint, 0.9); });
    inst(bushGeo(T), D.bushes, mVeg, (o) => { S3.set(o.s, o.s * (0.8 + o.tint * 0.4), o.s); if (o.v) CC.setRGB(1.12, 0.98, 0.7); else CC.setRGB(0.85 + 0.25 * o.tint, 0.9 + 0.15 * o.tint, 0.85); });
    inst(grassGeo(T), D.grass, mVeg, (o) => { S3.setScalar(o.s); CC.setRGB(0.9 + 0.2 * o.tint, 0.9 + 0.16 * o.tint, 0.86 + 0.1 * o.tint); });
    const rocks = D.rocks.map(o => ({ x: o.x, y: o.y - 0.05 * o.s, z: o.z, rot: o.rot, sx: o.s, sy: o.s * o.sq / 0.62, tint: o.tint })).concat(D.boulders.map(b => ({ x: b.x, y: b.y + 0.15 * b.r, z: b.z, rot: b.rot, sx: b.r * 1.06, sy: b.r * (2.0 * b.sq - 0.24), tint: 0.6 })));
    inst(rockGeo(T), rocks, mRock, (o) => { S3.set(o.sx, o.sy, o.sx * 0.94); const t = 0.9 + 0.18 * o.tint; CC.setRGB(t, t * 0.99, t * 0.96); });

    /* ---- smoke, fire, dust ---- */
    const NP = low ? 200 : q === 'med' ? 330 : 430, nSm = low ? 7 : q === 'med' ? 10 : 12, nFl = low ? 5 : 9;
    const PU = { uT: U.uT, uWind: { value: new T.Vector3(0.55, 0, 0.22) }, tPuff: { value: tx(texPuff(T)) }, uLit: { value: new T.Vector3() }, uDark: { value: new T.Vector3() }, uFire: { value: new T.Vector3(2.0, 1.0, 0.3) }, uFogC: { value: new T.Vector3() }, uDust: { value: new T.Vector3() }, uFogD: { value: 0.001 } };
    const puffs = Puffs(T, NP, PU); group.add(puffs.mesh);
    const PR = rng(4242), dustSlots = puffs.alloc(low ? 20 : 36); let dustI = 0, time = 0;
    const dust = (x, y, z, size, n) => { n = n || 6; size = size || 3; for (let i = 0; i < n && dustSlots.length; i++) { const s = dustSlots[dustI++ % dustSlots.length], a = PR() * TAU, d = PR() * size * 0.5; puffs.put(s, x + Math.sin(a) * d, y + PR() * 0.4, z + Math.cos(a) * d, time + PR() * 0.12, PR(), size * (0.8 + PR() * 0.7), 1.6 + PR() * 1.5, size * (0.5 + PR() * 0.6), 2, 0.75, size * 0.35); } };
    // a standing smoke column (and optional flames at its foot): handle { set(k 0..1), move(x, y, z), end() }
    const column = (x, y, z, o) => {
      o = o || {}; const size = o.size || 6, rise = o.rise || size * 4.6, life = o.life || 5.5 + size * 0.45, sm = puffs.alloc(o.n || nSm), fl = o.fire ? puffs.alloc(o.nf || nFl) : [], seeds = sm.map(() => PR()), fs = fl.map(() => [PR(), PR(), PR(), PR()]); let k = -1;
      const place = () => { sm.forEach((s, i) => puffs.put(s, x, y, z, i / sm.length + seeds[i] * 0.05, seeds[i], size * (0.85 + seeds[i] * 0.4), life * (0.9 + seeds[i] * 0.2), rise * (0.85 + seeds[i] * 0.3), 0, Math.max(k, 0), size * 0.2));
        fl.forEach((s, i) => { const f = fs[i], w = o.w || size, d = o.d || size, c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0); let lx = (f[0] - 0.5) * w * 0.84, lz, yy;
          if (o.roofH) { const zone = i % 3, sd = f[1] < 0.5 ? -1 : 1; if (zone === 0) { lz = (f[1] - 0.5) * 1.2; yy = y + o.roofH * 0.42; } else if (zone === 1) { lz = sd * d * 0.3; yy = y + 0.25; } else { lz = sd * (d * 0.5 + 0.35); yy = y - o.roofH * 0.5 - o.wallH * (0.2 + 0.5 * f[2]); } }
          else { lz = (f[1] - 0.5) * d * 0.7; yy = y - (o.drop || 0) * f[2]; }
          puffs.put(s, x + lx * c + lz * sn, yy, z - lx * sn + lz * c, f[3], f[2], (o.fsize || size * 0.42) * (0.75 + f[3] * 0.6), 0.5 + f[2] * 0.45, (o.fsize || size * 0.42) * (0.7 + f[0] * 0.5), 1, Math.max(k, 0) * (o.fk || 1), 0.12); }); };
      const hnd = { alive: true, k: 0, set(v) { v = cl(v, 0, 1); if (!this.alive || Math.abs(v - k) < 0.012) return; k = v; this.k = v; puffs.setK(sm, v); puffs.setK(fl, v > 0 ? (0.45 + 0.55 * v) * (o.fk || 1) : 0); },
        move(nx, ny, nz, no) { x = nx; y = ny; z = nz; if (no) Object.assign(o, no); if (this.alive) place(); }, end() { if (!this.alive) return; this.alive = false; puffs.release(sm); puffs.release(fl); } };
      k = 0; place(); return hnd;
    };
    // the fires of the battle beyond the village (only in the 'battle' set)
    const plumes = [[-122, -150, 13], [150, -112, 12], [52, -168, 15], [-162, -34, 12], [205, -250, 22], [-250, -320, 24], [30, -400, 30]].slice(0, low ? 5 : 7).map(p => column(p[0], height0(p[0], p[1]) + 2, p[1], { size: p[2], rise: p[2] * 4.2, life: 10 + p[2] * 0.3, n: low ? 7 : 10, fire: p[2] < 16, nf: 3, fsize: 4 }));
    function height0(x, z) { return hAt(x, z); }

    /* ---- houses: 'town' entities that scorch, burn and collapse ---- */
    const HP = opts.houseHp || 100, blockers = [];
    const addBlock = (x, z, hx, hz, rot, y0, y1) => { const b = { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), y0, y1, rr: Math.hypot(hx, hz), on: true }; blockers.push(b); return b; };
    const sfx = (name, fallback, o) => { const A2 = window.HAudio; if (!A2 || !A2.sfx) return; const ns = A2.sfxNames || []; A2.sfx(ns.indexOf(name) >= 0 ? name : fallback, o); };
    const houses = B.houses.map(h => {
      const own = { uScorch: { value: 0 }, uBurn: { value: 0 } }, mat = matK(own), mesh = new T.Mesh(houseGeo(T, h), mat), gy = h.base - 0.12;
      mesh.position.set(h.x, gy, h.z); mesh.rotation.y = h.rot; still(mesh);
      const eaves = gy + 0.35 + h.wallH, cy = gy + 0.35 + h.wallH * 0.5, r = Math.hypot(h.w / 2, h.d / 2, h.wallH / 2 + 0.2) + 0.2, // the hit sphere holds the whole box: a shot that reaches a wall has entered the sphere first
         door = h.fw(h.porch * h.w * 0.2, h.d / 2 + 2.2);
      const rec = { id: h.id, x: h.x, y: cy, z: h.z, r, maxHp: HP, state: 'ok', w: h.w, d: h.d, rot: h.rot, floors: h.floors, base: gy, top: h.top, door: { x: door[0], z: door[1] }, ent: null, mesh, ruin: null, own, fx: null, burn: 0, fall: 0, rise: 0, ruinT: 0,
        b1: addBlock(h.x, h.z, h.w / 2, h.d / 2, h.rot, gy - 1.5, eaves), b2: addBlock(h.x, h.z, h.roofI ? h.w / 2 : h.w / 2 - h.d * 0.25, h.d * 0.27, h.rot, eaves - 0.1, eaves + h.roofH * 0.8), src: h,
        // k = the share of full health to give back (default: all of it); a ruin is rebuilt
        repair(k) { const e = this.ent; e.hp = Math.min(this.maxHp, Math.max(0, e.hp) + this.maxHp * (k === undefined ? 1 : k)); if (!e.alive && e.hp > 0) { e.alive = true; if (ctx.ents.indexOf(e) < 0) ctx.ents.push(e); } sync(this); return this; } };
      Object.defineProperty(rec, 'hp', { get() { return this.ent.hp; }, set(v) { this.ent.hp = v; }, enumerable: true });
      rec.ent = ctx.add({ team: 'town', kind: 'house', keep: true, x: h.x, y: cy, z: h.z, r, hp: HP, maxHp: HP, house: rec });
      return rec;
    });
    const mRuin = matK({ uScorch: { value: 0.52 }, uBurn: { value: 0 } });
    const fireAt = (h) => { const s = h.src, ruined = h.state === 'ruined'; return [h.x, ruined ? h.base + 1.6 : h.base + 0.35 + s.wallH + s.roofH * 0.5, h.z, { size: ruined ? 6.2 : 7.6, rise: ruined ? 24 : 32, fire: true, w: s.w, d: s.d, rot: s.rot, drop: 0.8, roofH: ruined ? 0 : s.roofH, wallH: s.wallH, fsize: ruined ? 1.9 : 2.3, fk: 1 }]; };
    function setState(h, st, quiet) {
      const was = h.state; if (was === st) return; h.state = st; const s = h.src;
      if (st === 'ok') { if (h.fx) { h.fx.end(); h.fx = null; } }
      else if (!h.fx) { const a = fireAt(h); h.fx = column(a[0], a[1], a[2], a[3]); } else { const a = fireAt(h); h.fx.move(a[0], a[1], a[2], a[3]); }
      if (st === 'ruined') {
        if (!h.ruin) { h.ruin = new T.Mesh(ruinGeo(T, s), mRuin); h.ruin.position.set(h.x, h.base, h.z); h.ruin.rotation.y = h.rot; h.ruin.matrixAutoUpdate = false; group.add(h.ruin); }
        h.ruin.visible = true; h.fall = quiet ? 9 : 0.0001; h.rise = 0; h.ruinT = 0; s.col.top = h.base + 2.1; h.b1.y1 = h.base + 1.7; h.b2.on = false;
        if (!quiet) { dust(h.x, h.base + 1, h.z, Math.max(s.w, s.d) * 0.9, low ? 7 : 12); if (ctx.fx) { if (ctx.fx.explode) ctx.fx.explode(h.x, h.base + 2.5, h.z, { power: 2.4, smoke: true, shock: true }); if (ctx.fx.shake) ctx.fx.shake(0.55); } sfx('houseCollapse', 'crash', { intensity: 1 }); ctx.emit('houseDown', h); }
      } else if (was === 'ruined') { h.ruin.visible = false; h.mesh.visible = true; h.fall = 0; h.rise = quiet ? 0 : 0.0001; s.col.top = h.top; h.b1.y1 = h.base + 0.35 + s.wallH; h.b2.on = true; h.mesh.position.y = h.base; h.mesh.rotation.set(0, h.rot, 0); h.mesh.scale.set(1, 1, 1); h.mesh.updateMatrix(); if (!quiet) { dust(h.x, h.base + 1, h.z, 5, 6); ctx.emit('houseUp', h); } }
      if (st === 'burning' && was === 'ok' && !quiet) { sfx('townHit', 'impact', { intensity: 0.6 }); ctx.emit('houseBurning', h); }
    }
    function sync(h, quiet) { const e = h.ent, f = e.hp / h.maxHp; setState(h, e.alive && f > 0 ? (f < 0.5 ? 'burning' : 'ok') : 'ruined', quiet); }
    const onHurt = (e, dmg) => { if (e && e.team === 'town' && e.house) ctx.emit('townHit', e.house, dmg); };
    ctx.on('hurt', onHurt);
    // everything else that stops a shot: boulders, walls, cars, the bus stop, the sign, the water tower
    for (const c of col.list) { if (c.tag === 'house' || c.tag === 'tree' || c.tag === 'pole' || c.tag === 'lamp' || c.tag === 'post' || c.tag === 'bench') continue; const gy = hAt(c.x, c.z);
      if (c.t === 0) { if (c.r < 0.7) continue; addBlock(c.x, c.z, c.r * 0.8, c.r * 0.8, 0, gy - 1, c.top < 1e8 ? c.top : gy + 19); }
      else if (c.t === 1) addBlock(c.x, c.z, c.hx, c.hz, Math.atan2(c.s, c.c), gy - 1, c.top);
      else { const dx = c.x2 - c.x, dz = c.z2 - c.z; addBlock((c.x + c.x2) / 2, (c.z + c.z2) / 2, c.r, Math.hypot(dx, dz) / 2 + c.r * 0.5, Math.atan2(dx, dz), Math.min(gy, hAt(c.x2, c.z2)) - 1, c.top); } }

    /* ---- queries ---- */
    const so = { x: 0, z: 0, hit: false };
    const canopies = D.olives.map(o => ({ x: o.x, y: o.y + 3.0 * o.s, z: o.z, r: 2.5 * o.s, ry: 1.35 * o.s }));
    function rayGround(ox, oy, oz, dx, dy, dz, maxD) {
      let lim = maxD, best = -1; const ex = ox + dx * maxD, ez = oz + dz * maxD, x0 = Math.min(ox, ex), x1 = Math.max(ox, ex), z0 = Math.min(oz, ez), z1 = Math.max(oz, ez);
      for (let i = 0; i < blockers.length; i++) {
        const b = blockers[i]; if (!b.on || b.x + b.rr < x0 || b.x - b.rr > x1 || b.z + b.rr < z0 || b.z - b.rr > z1) continue;
        const px = ox - b.x, pz = oz - b.z, lx = px * b.c - pz * b.s, lz = px * b.s + pz * b.c, ldx = dx * b.c - dz * b.s, ldz = dx * b.s + dz * b.c; let t0 = 0, t1 = lim, a, c2;
        if (ldx > 1e-9 || ldx < -1e-9) { a = (-b.hx - lx) / ldx; c2 = (b.hx - lx) / ldx; if (a > c2) { const w = a; a = c2; c2 = w; } if (a > t0) t0 = a; if (c2 < t1) t1 = c2; if (t0 > t1) continue; } else if (lx > b.hx || lx < -b.hx) continue;
        if (ldz > 1e-9 || ldz < -1e-9) { a = (-b.hz - lz) / ldz; c2 = (b.hz - lz) / ldz; if (a > c2) { const w = a; a = c2; c2 = w; } if (a > t0) t0 = a; if (c2 < t1) t1 = c2; if (t0 > t1) continue; } else if (lz > b.hz || lz < -b.hz) continue;
        if (dy > 1e-9 || dy < -1e-9) { a = (b.y0 - oy) / dy; c2 = (b.y1 - oy) / dy; if (a > c2) { const w = a; a = c2; c2 = w; } if (a > t0) t0 = a; if (c2 < t1) t1 = c2; if (t0 > t1) continue; } else if (oy > b.y1 || oy < b.y0) continue;
        lim = t0; best = t0;
      }
      // the land: march with a step that grows with the clearance, then bisect
      let t = 0, c = oy - hAt(ox, oz); if (c < -0.35) return 0; if (c < 0.02) c = 0.02;
      while (t < lim) {
        if (dy > 0 && oy + dy * t > TOPY) break;
        let nt = t + (c * 0.55 < 0.5 ? 0.5 : c * 0.55 > 14 ? 14 : c * 0.55); if (nt > lim) nt = lim;
        const nc = oy + dy * nt - hAt(ox + dx * nt, oz + dz * nt);
        if (nc < 0) { let lo = t, hi = nt; for (let k = 0; k < 6; k++) { const m = (lo + hi) * 0.5; if (oy + dy * m - hAt(ox + dx * m, oz + dz * m) < 0) hi = m; else lo = m; } return hi; }
        t = nt; c = nc;
      }
      return best;
    }
    let TOPY = 0; for (let i = 0; i < B.Hh.length; i++) if (B.Hh[i] > TOPY) TOPY = B.Hh[i]; TOPY += 30;

    /* ---- time of day ---- */
    const RES = {}; for (const k in PRESETS) RES[k] = resolve(PRESETS[k]);
    const cur = mixState(RES.battle, RES.battle, 0, {}), from = mixState(cur, cur, 0, {}), lowK = 1; let preset = 'battle', fade = null, extraSmoke = 0, smokeNow = 0, lampOver = -1, disposed = false;
    const set3 = (v, a, m) => v.set(a[0] * m, a[1] * m, a[2] * m), acesF = (x) => cl((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1); let hdr = !!H.bloom;
    function apply() {
      const s = cur, l = Math.hypot(s.dir[0], s.dir[1], s.dir[2]) || 1, sm = smokeNow, dim = 1 - 0.2 * sm;
      sunDir.set(s.dir[0] / l, s.dir[1] / l, s.dir[2] / l); sun.position.copy(sunDir).multiplyScalar(300); sun.color.setRGB(s.sun[0], s.sun[1], s.sun[2]); sun.intensity = s.sunI * dim * lowK;
      hemi.color.setRGB(s.hs[0], s.hs[1], s.hs[2]); hemi.groundColor.setRGB(s.hg[0], s.hg[1], s.hg[2]); hemi.intensity = s.hI * (1 - 0.08 * sm) * lowK;
      const fr = lerp(s.fog[0], s.fog[0] * 0.8 + 0.02, sm * 0.5), fg = lerp(s.fog[1], s.fog[1] * 0.76 + 0.02, sm * 0.5), fb = lerp(s.fog[2], s.fog[2] * 0.7 + 0.02, sm * 0.5);
      if (hdr) fog.color.setRGB(fr, fg, fb); else fog.color.setRGB(l2s(acesF(fr)), l2s(acesF(fg)), l2s(acesF(fb))); // straight-to-screen path: three mixes the fog after tone mapping and encoding
      fog.density = s.fogD * (1 + 0.4 * sm); SU.uHaze.value.set(fr, fg, fb); PU.uFogC.value.set(fr, fg, fb); PU.uFogD.value = fog.density;
      set3(SU.uZen.value, s.zen, 1); set3(SU.uHor.value, s.hor, 1); set3(SU.uSunCol.value, s.disc, dim); set3(SU.uGlow.value, s.glow, dim); set3(SU.uCloudLit.value, s.cl, 1); set3(SU.uCloudDark.value, s.cd, 1); set3(SU.uRidge.value, s.ridge, 1);
      SU.uCloudK.value = s.cloudK; SU.uHorPow.value = s.horPow; SU.uSmoke.value = sm; U.uWin.value = s.win; U.uLamp.value = lampOver >= 0 ? lampOver : s.lamp;
      U.uSkyRef.value.set(lerp(s.zen[0], s.hor[0], 0.6) * 0.42, lerp(s.zen[1], s.hor[1], 0.6) * 0.42, lerp(s.zen[2], s.hor[2], 0.6) * 0.42);
      const lv = (s.sunI * Math.max(0.25, sunDir.y + 0.35) + s.hI) / 2.4;
      PU.uLit.value.set(0.2 * lv * (0.6 + 0.4 * s.sun[0]), 0.19 * lv * (0.6 + 0.4 * s.sun[1]), 0.185 * lv * (0.6 + 0.4 * s.sun[2])); PU.uDark.value.set(0.02 * lv, 0.019 * lv, 0.018 * lv); PU.uDust.value.set(0.62 * lv * s.sun[0], 0.5 * lv * s.sun[1], 0.36 * lv * s.sun[2]);
      for (let i = 0; i < plumes.length; i++) plumes[i].set(s.plume * (0.7 + 0.3 * sm));
      env.preset = preset; env.sunDir.x = sunDir.x; env.sunDir.y = sunDir.y; env.sunDir.z = sunDir.z; env.smoke = sm; env.fogDensity = fog.density;
    }
    const env = { preset, sunDir: { x: 0, y: 1, z: 0 }, smoke: 0, fogDensity: 0, exposure: 1, bloomTh: 1.15, grade: 0 };

    const world = ctx.world = API.world = {
      group, size: SIZE, quality: q, houses, points: pts, env, lamps: pg.lamps, colliders: col, bakeData: B,
      height: hAt,
      normal(x, z, out) { const e = 0.6, nx = hAt(x - e, z) - hAt(x + e, z), nz = hAt(x, z - e) - hAt(x, z + e), l = Math.hypot(nx, 2 * e, nz); out = out || { x: 0, y: 1, z: 0 }; out.x = nx / l; out.y = 2 * e / l; out.z = nz / l; return out; },
      slope: B.slopeAt,
      // circle (x, z, r) vs houses / walls / trunks / rocks / props / the map bounds. y (optional): feet height, things lower than it are ignored.
      // Returns a SHARED object { x, z, hit }: copy what you keep.
      solid(x, z, r, y) { so.x = x; so.z = z; so.hit = col.resolve(so, r === undefined ? 0.4 : r, y); return so; },
      inside(x, z, m) { m = m || 0; return x > -SIZE + m && x < SIZE - m && z > -SIZE + m && z < SIZE - m; },
      rayGround,
      // the first olive canopy (an ellipsoid per tree) a ray enters within maxD, or -1; a canopy holding the origin is ignored
      rayCanopy(ox, oy, oz, dx, dy, dz, maxD) {
        let best = -1, lim = maxD; const ex = ox + dx * maxD, ez = oz + dz * maxD, x0 = Math.min(ox, ex) - 3.4, x1 = Math.max(ox, ex) + 3.4, z0 = Math.min(oz, ez) - 3.4, z1 = Math.max(oz, ez) + 3.4;
        for (let i = 0; i < canopies.length; i++) {
          const c = canopies[i]; if (c.x < x0 || c.x > x1 || c.z < z0 || c.z > z1) continue;
          const px = (ox - c.x) / c.r, py = (oy - c.y) / c.ry, pz = (oz - c.z) / c.r, qx = dx / c.r, qy = dy / c.ry, qz = dz / c.r;
          const A = qx * qx + qy * qy + qz * qz, Bq = px * qx + py * qy + pz * qz, C = px * px + py * py + pz * pz - 1;
          if (C <= 0) continue; const D = Bq * Bq - A * C; if (D <= 0) continue;
          const t = (-Bq - Math.sqrt(D)) / A; if (t >= 0 && t < lim) { lim = t; best = t; }
        }
        return best;
      },
      rayBlock(ox, oy, oz, tx2, ty2, tz2) { const dx = tx2 - ox, dy = ty2 - oy, dz = tz2 - oz, d = Math.hypot(dx, dy, dz); if (d < 0.7) return false; return rayGround(ox, oy, oz, dx / d, dy / d, dz / d, d - 0.35) >= 0; },
      townHp() { let a = 0, b = 0; for (let i = 0; i < houses.length; i++) { const h = houses[i]; a += h.ent.hp > 0 ? h.ent.hp : 0; b += h.maxHp; } return b ? a / b : 1; },
      housesLeft() { let n = 0; for (let i = 0; i < houses.length; i++) if (houses[i].state !== 'ruined') n++; return n; },
      nearestHouse(x, z, standing) { let best = null, bd = 1e18; for (let i = 0; i < houses.length; i++) { const h = houses[i]; if (standing !== false && h.state === 'ruined') continue; const d = (h.x - x) * (h.x - x) + (h.z - z) * (h.z - z); if (d < bd) { bd = d; best = h; } } return best; },
      repairAll(k) { for (const h of houses) h.repair(k); },
      // the house whose footprint (grown by pad) holds the point, or null: tells which house a 'ground' hit of ctx.ray landed on
      houseAt(x, z, pad) { pad = pad === undefined ? 0.8 : pad; for (let i = 0; i < houses.length; i++) { const h = houses[i], dx = x - h.x, dz = z - h.z; if (dx * dx + dz * dz > 110) continue; const c = h.src.cos, sn = h.src.sin, lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (lx > -h.w / 2 - pad && lx < h.w / 2 + pad && lz > -h.d / 2 - pad && lz < h.d / 2 + pad) return h; } return null; },
      // 'golden' | 'noon' | 'battle' | 'dusk'. k (0..1, optional) blends from the look that was current when this preset was first asked for.
      setTime(name, k) { const to = RES[name]; if (!to) return; if (name !== preset || fade) { mixState(cur, cur, 0, from); preset = name; fade = null; } if (k === undefined || k >= 1) { mixState(to, to, 0, cur); mixState(to, to, 0, from); } else mixState(from, to, cl(k, 0, 1), cur); apply(); },
      // blend to a preset over `dur` seconds (driven by world.update)
      fadeTime(name, dur) { const to = RES[name]; if (!to) return; mixState(cur, cur, 0, from); preset = name; fade = { to, t: 0, dur: Math.max(0.01, dur || 2) }; },
      setSmoke(k) { extraSmoke = cl(k || 0, -1, 1); },
      setLamps(k) { lampOver = k === undefined || k === null ? -1 : cl(k, 0, 2); },
      dust, column,
      update(dt) {
        if (disposed) return; time += dt; U.uT.value = time; SU.uT.value = time;
        if (!!H.bloom !== hdr) { hdr = !!H.bloom; scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m) m.needsUpdate = true; }); } // the engine dropped to 'low' mid-game: tone mapping moved into the materials
        if (fade) { fade.t += dt; const k = Math.min(1, fade.t / fade.dur); mixState(from, fade.to, k * k * (3 - 2 * k), cur); if (k >= 1) { mixState(fade.to, fade.to, 0, from); fade = null; } }
        let hp = 0;
        for (let i = 0; i < houses.length; i++) {
          const h = houses[i], e = h.ent, f = e.hp > 0 ? e.hp / h.maxHp : 0, want = e.alive && f > 0 ? (f < 0.5 ? 'burning' : 'ok') : 'ruined'; hp += f;
          if (want !== h.state) setState(h, want);
          const st = h.state, sc = st === 'ruined' ? 1 : cl((1 - f) * 0.92 + (st === 'burning' ? 0.06 : 0), 0, 1); h.own.uScorch.value += (sc - h.own.uScorch.value) * Math.min(1, dt * 2.5);
          if (st === 'ruined') h.ruinT += dt;
          const burn = st === 'burning' ? cl(0.4 + (0.5 - f) * 1.5, 0.4, 1) : st === 'ruined' ? Math.max(0.3, 0.85 - h.ruinT * 0.03) : 0; h.burn += (burn - h.burn) * Math.min(1, dt * 1.6); h.own.uBurn.value = st === 'burning' ? h.burn : 0;
          if (h.fx) h.fx.set(h.burn);
          if (h.fall > 0 && h.fall < 9) { // the collapse: the house drops into its own dust while the rubble piles up
            h.fall += dt; const k = Math.min(1, h.fall / 1.25), e2 = k * k, m = h.mesh; m.position.y = h.base - e2 * (h.src.wallH + 0.6); m.rotation.z = Math.sin(h.id * 1.7) * 0.07 * e2; m.rotation.x = Math.cos(h.id * 2.3) * 0.06 * e2; m.scale.y = 1 - 0.45 * e2; m.updateMatrix();
            h.ruin.scale.y = 0.25 + 0.75 * Math.min(1, k * 1.4); h.ruin.updateMatrix(); if (k >= 1) { h.fall = 9; m.visible = false; }
          } else if (h.fall >= 9 && h.mesh.visible) { h.mesh.visible = false; h.ruin.scale.y = 1; h.ruin.updateMatrix(); }
          if (h.rise > 0) { h.rise += dt; const k = Math.min(1, h.rise / 0.7), e2 = 1 - (1 - k) * (1 - k); h.mesh.scale.set(1, 0.3 + 0.7 * e2, 1); h.mesh.updateMatrix(); if (k >= 1) h.rise = 0; }
        }
        const target = cl(cur.smoke + extraSmoke + 0.45 * (1 - hp / houses.length), 0, 1); smokeNow += (target - smokeNow) * Math.min(1, dt * 0.8);
        apply();
      },
      dispose() {
        if (disposed) return; disposed = true; ctx.off('hurt', onHurt);
        for (const h of houses) { ctx.remove(h.ent); if (h.fx) h.fx.end(); }
        if (scene.fog === fog) scene.fog = prevFog || null; if (group.parent) group.parent.remove(group);
        group.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) m.dispose(); });
        mRuin.dispose(); for (const t of texs) t.dispose();
        if (API.world === world) API.world = null;      // ctx.world keeps pointing here: update() is a no-op now, the queries still answer
      },
    };
    smokeNow = cl(cur.smoke, 0, 1);
    world.setTime(PRESETS[opts.set] ? opts.set : 'battle');
    return world;
  }

  const API = { SIZE, HALF, CS, HILL, PLAZA, ROADS, HOUSES, PRESETS, world: null, macro, bake, plan, Colliders, spline, build, stop() { if (this.world) this.world.dispose(); }, _t: { ss, fbm, rng } };
  return API;
})();
window.MKatzir = MKatzir;
