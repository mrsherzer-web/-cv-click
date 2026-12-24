/* HIL (landmarks) — what people around Hadera steer by, in its own shape instead of a plain block on the footprint:
     the power station by the river mouth (four chimneys, six boiler houses, turbine halls, the coal yard, the two-kilometre coal pier),
     drawn at every distance: the chimneys are seen from the coast road, from the city and from the hills of Katzir;
     the arched footbridge of the river park and the Great Synagogue in the old centre, built when the player comes near.
   Where they stand comes from the map data (footprints, heights) and from the Sentinel-2 picture of 22.12.2026: the chimneys' heights
   were checked against the length of their shadows, the boiler houses, the coal, the pier and the ship lie where that picture shows them.
   What they look like was worked out from freely licensed photographs (tools/ilmap/SOURCES.md lists them): own geometry, no photo is in the game.
   HIL.marks.at(cx, cz)      { skip | wall | tile } for the footprint whose box is centred there, or null (asked by ilgeo.js)
   HIL.marks.start(V, K, T)  HIL.marks.tick(dt, cam, x, z)  HIL.marks.stop()      (called by ilworld.js)
   HIL.marks.SITES           { id: { at, r, build(g) } }: the near ones */
(function () {
  'use strict';
  const HIL = window.HIL; if (!HIL) return;
  const PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
  let T = null, K = null, V = null, sky = null, lights = null, glowTx = null;

  /* ---------------------------------------------------------------- the footprints that get another form */
  const OWN = [   // [x, z of the box's centre, reach, what]
    [-10497, -8249, 9, { skip: 1 }], [-10469, -8403, 9, { skip: 1 }], [-10378, -8214, 7, { skip: 1 }], [-10341, -8370, 7, { skip: 1 }],
    [-10407, -8302, 8, { skip: 1 }], [-10446, -8266, 9, { skip: 1 }], [-10463, -8272, 7, { skip: 1 }], [-10462, -8185, 8, { skip: 1 }], [-10410, -8419, 12, { skip: 1 }], [-10431, -8410, 6, { skip: 1 }], [-10442, -8350, 9, { skip: 1 }],
    [-6938, -4806, 4, { skip: 1 }],
    // the Khan beside it: walls of the local sandstone under red tiles
    [-6964.6, -4774.5, 6, { wall: [0.86, 0.6, 0.36], tile: 1, h: 4.6 }], [-6969.7, -4797.2, 4, { wall: [0.86, 0.6, 0.36], tile: 1, h: 4.2 }], [-6961.8, -4802.1, 3, { skip: 1 }]];
  const PARK = { wall: [0.4, 0.29, 0.2], flat: 1 };   // the river park's wooden buildings: brown walls, flat roofs in the photographs
  const MK = HIL.marks = { SITES: {},
    at(x, z) { if (z > -4700 || x > -6900 || x < -10600 || z < -9100 || (x > -9990 && x < -6990)) return null; if (x < -9990 && x > -10320 && z > -7915) return z < -7690 ? PARK : null; for (const q of OWN) if (Math.abs(q[0] - x) < q[2] && Math.abs(q[1] - z) < q[2]) return q[3]; return null; } };

  /* ================================================================ the power station */
  const O = [-10400, -8500], CHIM = [[-10497, -8249, 250, 12.4, 0], [-10469, -8403, 250, 12.1, 1], [-10398, -8692, 300, 14.4, 2], [-10361, -8892, 250, 12.8, 3]];
  const gy = (x, z) => HIL.demH(x, z);
  // a chimney: wide at the foot, a slow taper, a dark collar with a gallery under it, two rings and a ladder
  function chimney(g, x, z, H, r0, look) {
    const y0 = gy(x, z) - 1, rt = r0 * 0.44, N = 26, M = 13, R = t => rt + (r0 - rt) * Math.pow(1 - t, 1.32), top = H - 5;
    const tone = t => look === 2 ? [0.86, 0.78, 0.67] : look === 3 ? (t > 0.62 ? [0.97, 0.965, 0.95] : [0.92, 0.88, 0.8]) : look === 0 ? (t > 0.72 ? [0.87, 0.835, 0.81] : [0.92, 0.915, 0.905]) : [0.88, 0.875, 0.865];
    for (let m = 0; m < M; m++) { const a = m / M, b = (m + 1) / M, c = tone((a + b) / 2), q = (m % 2 ? 0.985 : 1.015) * (m === 0 ? 0.94 : 1); g._c = c.map(v => Math.pow(v * q, 2.2)); g.rm(0.9, 0).cyl(x, y0 + a * top, z, R(a), R(b), top / M, N, { caps: '' }); }
    g.col('#8a857f').rm(0.85, 0.05).cyl(x, y0 + top, z, rt + 0.15, rt + 0.45, 5, N, { caps: '' }); g.col('#26211e').cyl(x, y0 + H - 0.7, z, rt + 0.3, rt + 0.3, 0.05, N, { caps: 't' });
    g.col('#a19c95').cyl(x, y0 + top - 0.8, z, rt + 1.5, rt + 1.5, 0.8, N, { caps: 'bt' }); for (const t of [0.34, 0.67]) g.col('#a8a39c').cyl(x, y0 + top * t, z, R(t) + 1.0, R(t) + 1.0, 0.55, N, { caps: 'bt' });
    const an = 2.2, P = []; for (let k = 0; k <= 9; k++) { const t = k / 9; P.push([x + Math.cos(an) * (R(t) + 0.25), y0 + t * top, z + Math.sin(an) * (R(t) + 0.25)]); } g.col('#a5a09a').tube(P, 0.35, 4, {});
    g.col('#8a857e').rm(0.9, 0).cyl(x, y0, z, r0 + 1.8, r0 + 1.6, 6.5, N, { caps: 't' });
  }
  // an open steel boiler house (its own axes: x along the hall, z towards the hall): frame, floors, the boiler and its ducts inside
  function boiler(g, W, D, H, blue, seed) {
    const st = blue ? '#6f9cc0' : '#aba49b', s2 = blue ? '#5583ab' : '#948d84', nx = 7, nz = 5, sx = W / (nx - 1), sz = D / (nz - 1), nl = 13, lv = H / nl, rn = k => { const v = Math.sin(seed * 57.3 + k * 12.9898) * 43758.5453; return v - Math.floor(v); };
    const hc = (i, j) => (i === 0 || i === nx - 1) ? H * 0.82 : H * (j === 0 || j === nz - 1 ? 0.97 : 1), X = i => -W / 2 + i * sx, Z = j => -D / 2 + j * sz;
    g.col(st).rm(0.6, 0.2); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1 || (i + j) % 2) g.box(X(i), 0, Z(j), 0.95, hc(i, j), 0.95, { skip: 'bt' });
    for (let l = 1; l <= nl; l++) { const y = l * lv - 0.4, full = y < H * 0.82, x0 = full ? X(0) : X(1), x1 = full ? X(nx - 1) : X(nx - 2), w = x1 - x0; g.col(l % 3 ? st : s2); for (const j of [0, nz - 1]) { g.box((x0 + x1) / 2, y, Z(j), w, 0.6, 0.55, { skip: 'b' }); g.box((x0 + x1) / 2, y + 1.15, Z(j), w, 0.14, 0.14, { skip: 'b' }); } for (const i of full ? [0, nx - 1] : [1, nx - 2]) { g.box(X(i), y, 0, 0.55, 0.6, D, { skip: 'b' }); g.box(X(i), y + 1.15, 0, 0.14, 0.14, D, { skip: 'b' }); } }
    g.col(st); for (const j of [0, nz - 1]) for (const s of [-1, 1]) { g.tube([[X(s < 0 ? 0 : nx - 1), H * 0.82, Z(j)], [X(s < 0 ? 1 : nx - 2), H * 0.97, Z(j)]], 0.4, 4, {}); for (const l of [1, 5, 8]) g.tube([[X(s < 0 ? 0 : nx - 1), l * lv, Z(j)], [X(s < 0 ? 1 : nx - 2), (l + 2) * lv, Z(j)]], 0.28, 4, {}); }
    // the floors: thin and dark, their gratings run out to the edge in places
    for (let l = 1; l < nl; l++) { const y = l * lv, w = (y < H * 0.8 ? W : W * 0.62) * (0.62 + 0.36 * rn(l)), q = rn(l + 9) < 0.5 ? -1 : 1; g._c = l % 2 ? [0.2, 0.19, 0.18] : [0.29, 0.275, 0.26]; g.rm(0.9, 0.1).box(q * (W - w) * 0.42 * (y < H * 0.8 ? 1 : 0.4), y - 0.25, 0, w, 0.3, D * (0.9 + 0.08 * rn(l + 30))); }
    // the boiler itself in pieces, the drum house on top, the back pass, pipes and ducts
    g.col(blue ? '#6d7a86' : '#77706a').rm(0.85, 0.1).box(-W * 0.06, H * 0.2, 0, W * 0.34, H * 0.3, D * 0.46).box(-W * 0.03, H * 0.53, D * 0.02, W * 0.4, H * 0.3, D * 0.5); g.col(blue ? '#93a3b0' : '#a39b91').box(-W * 0.05, H * 0.85, 0, W * 0.42, H * 0.09, D * 0.62).box(W * 0.2, H * 0.62, -D * 0.1, W * 0.16, H * 0.2, D * 0.46); g.col('#8b8379').box(W * 0.24, H * 0.24, -D * 0.12, W * 0.15, H * 0.3, D * 0.44).box(-W * 0.33, H * 0.38, -D * 0.05, W * 0.12, H * 0.24, D * 0.4);
    for (let q = 0; q < 26; q++) { const l = 1 + Math.floor(rn(q + 40) * 9), c = rn(q + 50), side = q % 2 ? 1 : -1, end = q % 5 === 0; g._c = c < 0.35 ? [0.42, 0.4, 0.37] : c < 0.6 ? [0.17, 0.16, 0.155] : c < 0.85 ? [0.56, 0.54, 0.5] : [0.36, 0.27, 0.19]; const w = 2.4 + rn(q + 60) * 6, u = (rn(q + 70) - 0.5) * (l * lv < H * 0.7 ? 0.84 : 0.56); if (end) g.box((u > 0 ? 1 : -1) * W * 0.42, l * lv, (rn(q + 80) - 0.5) * D * 0.7, 3.5, lv * (0.4 + 0.45 * rn(q + 90)), w, { skip: 'b' }); else g.box(u * W, l * lv, side * D * (0.34 + 0.1 * rn(q + 80)), w, lv * (0.4 + 0.45 * rn(q + 90)), 2.6 + rn(q) * 3, { skip: 'b' }); }
    for (const [k, r] of [[-0.3, 0.8], [-0.12, 0.55], [0.06, 0.95], [0.3, 0.7]]) g.col('#c9c3b9').rm(0.5, 0.35).tube([[W * k, H * 0.9, D * 0.3], [W * k, H * 0.9, D * 0.53], [W * k, H * 0.5, D * 0.56], [W * k, H * 0.46, D * 0.82]], r, 6, {}); for (const [k, y] of [[-0.42, 0.55], [0.4, 0.42], [0.12, 0.34]]) g.col('#b4ada3').tube([[W * k, y * H, -D * 0.52], [W * (k + 0.12), y * H, -D * 0.52], [W * (k + 0.12), y * H * 0.4, -D * 0.52]], 1.1, 6, {});
  }
  // a pair of units: turbine hall, the white bunker gallery with its row of windows, two boiler houses, the filters behind them
  function block(g, cx, cz, deg, L, D, o) {
    const y = o.y, a = -deg * PI / 180; g.push().tr(cx - O[0], y, cz - O[1]).ry(a);          // x along the hall (to the north), z to its east side
    const E = o.flip ? -1 : 1;
    g.col('#d8c8ad').rm(0.9, 0).box(0, -4, 0, L, o.hall + 4, D, { skip: 'bt' }); g.col('#c9b79c').box(0, o.hall, 0, L, 0.4, D, { skip: 'b' }); g.col('#b7ab98').box(0, o.hall * 0.62, E * (D / 2 + 0.12), L * 0.97, 1.6, 0.3);
    g.col('#3a4048').rm(0.3, 0.3); for (let q = 0; q < 16; q++) g.box(-L * 0.45 + q * L * 0.06, o.hall * 0.7, E * (D / 2 + 0.1), L * 0.036, o.hall * 0.11, 0.24); g.col('#8d877c').rm(0.8, 0.2); for (let q = 0; q < 7; q++) g.box(-L * 0.42 + q * L * 0.14, o.hall + 0.4, 0, 5, 2.2, 5, { skip: 'b' });
    // the gallery: a long white box carried high between the hall and the boilers
    const gz = -E * (D / 2 + 4), gl = L * 1.02; g.col('#ecebe6').rm(0.85, 0).box(0, o.gal, gz, gl, o.gh, 9); g.col('#2c3036').rm(0.3, 0.2); for (let q = 0; q < 13; q++) g.box(-gl * 0.46 + q * gl * 0.076, o.gal + o.gh * 0.5, gz + E * 4.6, 1.6, 1.9, 0.25); g.box(-gl / 2 - 0.1, o.gal + o.gh * 0.25, gz, 0.25, 4.6, 2.6).box(gl / 2 + 0.1, o.gal + o.gh * 0.25, gz, 0.25, 4.6, 2.6);
    g.col(o.legs || '#3f7fb4').rm(0.6, 0.3); for (let q = 0; q < 7; q++) for (const s of [-3.6, 3.6]) g.box(-gl * 0.48 + q * gl * 0.16, -4, gz + s, 1, o.gal + 4, 1, { skip: 'bt' }); g.col('#e4e2dc').box(gl * 0.3, o.gal + o.gh, gz, 9, 5, 9, { skip: 'b' });
    for (let u = 0; u < 2; u++) { g.push().tr((u ? 1 : -1) * o.sp, -2, -E * (D / 2 + 9 + o.bd / 2)); if (o.flip) g.ry(PI); boiler(g, o.bw, o.bd, o.bh + 2, !!(o.blue && u === 0), o.seed + u * 3); g.pop();
      // the filter house and the flue to the chimney
      const fz = -E * (D / 2 + 9 + o.bd + 6 + o.fd / 2), fx = (u ? 1 : -1) * o.sp; g.col('#dedbd2').rm(0.9, 0).box(fx, 6, fz, o.fw, o.fh, o.fd); g.col('#9b968d').rm(0.7, 0.2).box(fx, o.fh + 6, fz, o.fw * 0.9, 3, o.fd * 0.8, { skip: 'b' }); for (const i of [-1, 0, 1]) for (const s of [-1, 1]) g.box(fx + i * o.fw * 0.44, -4, fz + s * o.fd * 0.42, 1.1, 10, 1.1, { skip: 'bt' });
      for (const i of [-1, 0, 1]) g.col('#b3aea4').box(fx + i * o.fw * 0.3, 1.5, fz, o.fw * 0.12, 4.6, o.fd * 0.8, { t: [2.2, 1], skip: 'bt' });
      const c = o.stack; if (c) { const dx = c[0] - fx, dz = E * -1 * c[1] - (fz - E * o.fd / 2), l = hyp(dx, dz), an = Math.atan2(-dz, dx); g.push().tr(fx, 0, fz - E * o.fd / 2).ry(an); g.col('#a7a299').rm(0.7, 0.3).box(l / 2, 9, 0, l, 6, 5.4); g.pop(); } }
    g.pop();
  }
  // a covered conveyor between two points, on trestles
  function belt(g, a, b, o) {
    o = o || {}; const dx = b[0] - a[0], dz = b[2] - a[2], L = hyp(dx, dz), an = Math.atan2(-dz, dx), sl = Math.atan2(b[1] - a[1], L), n = Math.max(2, Math.round(L / 34)); g.push().tr(a[0] - O[0], a[1], a[2] - O[1]).ry(an).rz(sl); const l3 = hyp(L, b[1] - a[1]); g.col(o.col || '#dfe3e4').rm(0.75, 0.1).box(l3 / 2, 0, 0, l3, 3.1, 3.6); g.col('#5c6a74').box(l3 / 2, 1.5, 0, l3 * 0.98, 0.7, 3.8); g.col('#8a8f92').rm(0.6, 0.5).box(l3 / 2, -1.2, 0, l3, 1.2, 0.5).box(l3 / 2, -0.4, 0, l3, 0.4, 3.2); g.pop();
    for (let q = 1; q < n; q++) { const k = q / n, x = lerp(a[0], b[0], k), z = lerp(a[2], b[2], k), y = lerp(a[1], b[1], k), lo = o.sea ? -6 : gy(x, z) - 1; if (y - lo < 3) continue; for (const s of [-1, 1]) g.tube([[x - O[0] + s * dz / L * 1.4, y - 1, z - O[1] - s * dx / L * 1.4], [x - O[0] + s * dz / L * 3.4, lo, z - O[1] - s * dx / L * 3.4]], 0.42, 4, {}); }
  }
  // a heap with sloping sides on a polygon
  function heap(g, P, h) {
    let cx = 0, cz = 0; for (const p of P) { cx += p[0]; cz += p[1]; } cx /= P.length; cz /= P.length; const y0 = gy(cx, cz), R = []; let rad = 0; for (const p of P) rad += hyp(p[0] - cx, p[1] - cz) / P.length;
    const F = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / 26)); for (let k = 0; k < n; k++) F.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
    const ring = (k, y, w) => F.map((p, i) => { const q = 1 + w * (Math.sin(i * 12.9898 + k * 7) * 0.5); return [cx + (p[0] - cx) * k * q - O[0], y + w * 6 * Math.sin(i * 2.7 + k * 11), cz + (p[1] - cz) * k * q - O[1]]; });
    const k1 = clamp(1 - h * 1.5 / rad, 0.3, 0.9); R.push(ring(1, y0 - 3, 0), ring(lerp(1, k1, 0.5), y0 + h * 0.52, 0.06), ring(k1, y0 + h, 0.05)); g._c = [0.02, 0.0195, 0.021]; g.rm(0.95, 0).loft(R, { closed: true, flat: true, cap1: true, out: [cx - O[0], y0 - 40, cz - O[1]] });
  }
  function tank(g, x, z, r, h) { const y = gy(x, z) - 1, X = x - O[0], Z = z - O[1], N = 28; g.col('#e6e6e1').rm(0.6, 0.1).cyl(X, y, Z, r, r, h, N, { caps: '' }); g.col('#d2d6d6').cyl(X, y + h, Z, r, r * 0.12, r * 0.11, N, { caps: 't' }); g.col('#a9adad').cyl(X, y + h - 0.5, Z, r + 0.25, r + 0.25, 0.5, N, { caps: 'bt' }); }
  function station() {
    const g = K.geo();
    for (const [x, z, H, r, l] of CHIM) { const k = g.u.length; g.push().tr(-O[0], 0, -O[1]); chimney(g, x, z, H, r, l); g.pop(); for (let i = k; i < g.u.length; i++) g.u[i] = 0.37; }
    const small = { hall: 30, gal: 35, gh: 9, sp: 28.5, bw: 50, bd: 38, bh: 77, fw: 40, fd: 24, fh: 22 };
    block(g, -10377.6, -8214, -76, 114.5, 36.5, Object.assign({ y: 10, blue: true, seed: 3, stack: [5, 124] }, small)); block(g, -10340.7, -8370.2, -76, 114.5, 36.5, Object.assign({ y: 10, seed: 11, legs: '#8a8580', stack: [1, 132] }, small));
    block(g, -10223, -8648, -77, 136.7, 48.5, { y: 7, seed: 23, hall: 34, gal: 47, gh: 11, sp: 34, bw: 60, bd: 44, bh: 97, fw: 52, fd: 44, fh: 30, legs: '#8a8580', stack: [0, 176] });
    belt(g, [-10378, 63, -8297], [-10172, 15, -8247]); belt(g, [-10206, 72, -8722], [-9775, 20, -8602]); belt(g, [-10172, 15, -8247], [-9975, 14, -8408], { col: '#cfd3d2' }); belt(g, [-9975, 17, -8411], [-9655, 17, -8350], { col: '#cfd3d2' }); belt(g, [-9716, 19, -8560], [-9806, 17, -8120], { col: '#cfd3d2' }); belt(g, [-9616, 17, -8572], [-9704, 17, -8166], { col: '#cfd3d2' });
    for (const [x, z, w, h, c] of [[-10378, -8297, 15, 62, '#e4e2dc'], [-10172, -8247, 11, 17, '#c8cbc9'], [-9975, -8409, 12, 21, '#c8cbc9'], [-9775, -8602, 13, 24, '#c8cbc9'], [-9655, -8350, 10, 20, '#c8cbc9']]) { const y = Math.min(12, gy(x, z)) - 3; g.push().tr(x - O[0], y, z - O[1]).ry(1.33); g.col(c).rm(0.85, 0).box(0, 0, 0, w, h, w * 0.8, { skip: 'b' }); g.col('#6b7378').box(0, h, 0, w * 1.04, 0.8, w * 0.84); g.pop(); }
    for (const P of [[[-9966, -8427], [-9724, -8550], [-9753, -8380]], [[-9698, -8553], [-9624, -8566], [-9661, -8364], [-9737, -8377]], [[-9599, -8554], [-9518, -8534], [-9514, -8347], [-9637, -8360]], [[-9950, -8398], [-9760, -8361], [-9800, -8130]], [[-9742, -8351], [-9668, -8337], [-9706, -8168], [-9784, -8126]], [[-9643, -8334], [-9516, -8324], [-9580, -8230], [-9688, -8172]]]) heap(g, P, 11);
    tank(g, -9541, -8775, 30, 17); tank(g, -9561, -8630, 30, 17); tank(g, -9683, -8649, 25, 16); tank(g, -9745, -8753, 25, 16);
    // the coal pier: a deck on piles two kilometres out, three unloaders at its head and the ship that lay there in the picture
    { const z = -8545 - O[1], x0 = -10585 - O[0], x1 = -12637 - O[0]; g.col('#b9b4ab').rm(0.9, 0).box((x0 + x1) / 2, 7.2, z, x0 - x1, 1.5, 13); g.col('#dcdedd').rm(0.75, 0.1).box((x0 + x1) / 2 + 110, 11.5, z + 3.4, x0 - x1 - 420, 3, 3.4); g.col('#8d8a84').rm(0.9, 0); for (let x = x0 - 24; x > x1; x -= 36) for (const s of [-4.6, 4.6]) g.box(x, -7, z + s, 1.6, 14.4, 1.6, { skip: 'bt' }); for (let x = x0 - 40; x > x1 + 420; x -= 72) g.box(x, 8.6, z + 3.4, 0.9, 3, 0.9, { skip: 'bt' });
      g.col('#aeaaa2').rm(0.9, 0).box(-12450 - O[0], 7, z - 2, 340, 1.8, 24);
      for (const cx of [-12500, -12392, -12340]) { const x = cx - O[0]; g.col('#e8e9e8').rm(0.6, 0.2); for (const a of [-7, 7]) for (const b of [-8, 8]) g.box(x + a, 8.6, z - 2 + b, 1.5, 30, 1.5, { skip: 'b' }); g.box(x, 38, z - 14, 7, 3.4, 78).box(x, 40, z + 4, 10, 8, 12); g.col('#3f7fb4').box(x, 60, z - 1, 1.4, 1.4, 14).tube([[x, 41, z - 6], [x, 61, z - 1], [x, 41, z + 10]], 0.7, 4, {}).tube([[x, 61, z - 1], [x, 41, z - 48]], 0.35, 4, {}); }
      g.push().tr(-12412 - O[0], 0, z - 37); g.col('#23272b').rm(0.6, 0.2).box(0, -2, 0, 292, 13, 44, { t: [1.02, 1], skip: 'b' }); g.col('#8f2f22').rm(0.8, 0.1).box(0, 11, 0, 290, 1, 43, { skip: 'b' }); for (let q = 0; q < 7; q++) g.col(q % 2 ? '#a83a2a' : '#b5452f').box(-118 + q * 33, 12, 0, 24, 2.6, 27, { skip: 'b' }); g.col('#eceae4').box(128, 12, 0, 20, 21, 34, { skip: 'b' }); g.col('#2c3036').rm(0.3, 0.2).box(117.8, 28, 0, 0.4, 2.2, 32); g.col('#c86a2a').rm(0.7, 0.2).box(137, 30, 0, 7, 11, 8, { skip: 'b' }); g.pop(); }
    return g;
  }

  /* ================================================================ the arched footbridge ("the Harp") of the river park */
  const HARP = { a: [-10085, -7962], b: [-10096, -7897], y: 6.9, e: -1 }, HA = (() => { const dx = HARP.b[0] - HARP.a[0], dz = HARP.b[1] - HARP.a[1], L = hyp(dx, dz); return { x: (HARP.a[0] + HARP.b[0]) / 2, z: (HARP.a[1] + HARP.b[1]) / 2, ux: dx / L, uz: dz / L, h: L / 2 }; })();
  // the planted bank that carries the south end up to the level of the boards (photographs 119, 16 and 90 show it; the 30 m height model has a gap of two metres there)
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const bank = (x, z, y) => { if (x < -10125 || x > -10070 || z < -7905 || z > -7855) return y; const dx = x - HA.x, dz = z - HA.z, u = dx * HA.ux + dz * HA.uz, w = Math.abs(dz * HA.ux - dx * HA.uz), k = (1 - smooth(4.8, 14, w)) * smooth(HA.h - 3, HA.h + 1, u) * (1 - smooth(HA.h + 13, HA.h + 31, u)); return k > 0 ? y + Math.max(0, HARP.y - 0.06 - y) * k : y; };
  // called when the map has been read: the height model has the banks' trees in it, so the mapped footbridge came out as a hump; here it lies level and the paths at its ends lead up to it
  MK.fix = function () {
    const R = HIL.D.R, px = R.px, r = HIL.roadAt(HA.x, HA.z, NaN, 2, false); HARP.e = -1; if (!r || R.cls[r.e] < 9 || !(R.fl[r.e] & 4)) return; const e = HARP.e = r.e, seen = new Set([e]);
    const lead = (nd, dy, s0) => { for (let k = R.as[nd]; k < R.as[nd + 1]; k++) { const e2 = R.ae[k] >> 1; if (seen.has(e2) || R.cls[e2] < 9) continue; seen.add(e2); const a = R.p0[e2], n = R.pn[e2], fw = R.ea[e2] === nd; let s = s0, j = fw ? a : a + n - 1, w = 1; for (let q = 0; q < n; q++) { w = clamp(1 - (s - 7) / 22, 0, 1); if (w <= 0) break; px[j * 3 + 1] += dy * w; if (q === n - 1) break; const j2 = fw ? j + 1 : j - 1; s += hyp(px[j2 * 3] - px[j * 3], px[j2 * 3 + 2] - px[j * 3 + 2]); j = j2; } if (w > 0) lead(fw ? R.eb[e2] : R.ea[e2], dy, s); } };
    const p0 = R.p0[e], p1 = p0 + R.pn[e] - 1; lead(R.ea[e], HARP.y - px[p0 * 3 + 1], 0); lead(R.eb[e], HARP.y - px[p1 * 3 + 1], 0); for (let i = 0, n = px.length; i < n; i += 3) if (px[i] > -10125 && px[i] < -10070 && px[i + 2] > -7905 && px[i + 2] < -7855) px[i + 1] = bank(px[i], px[i + 2], px[i + 1]);
    for (const [nd, q] of [[R.ea[e], -1], [R.eb[e], 1]]) for (let k = R.as[nd]; k < R.as[nd + 1]; k++) { const e2 = R.ae[k] >> 1; if (e2 === e || R.cls[e2] < 9) continue; const j = (R.ea[e2] === nd ? R.p0[e2] : R.p0[e2] + R.pn[e2] - 1) * 3; px[j] = HA.x + HA.ux * (HA.h + 5.9) * q; px[j + 2] = HA.z + HA.uz * (HA.h + 5.9) * q; }   // the paths end where the boards begin
    for (let i = p0; i <= p1; i++) px[i * 3 + 1] = HARP.y;
  };
  MK.hide = e => e === HARP.e;                                                          // (its ribbon is not drawn: the boards are)
  MK.deck = (x, z, y) => { if (x > -6985 && x < -6940 && z > -4826 && z < -4790) { const [u, w] = SH.loc(x, z); if (u < 0 || w < SH.n || w > SH.m || y < SH.E - 3.4) return NaN; const t = SH.top(u, w); return t === t ? SH.E + t + 0.02 : NaN; } if (x < -10110 || x > -10070 || z < -7980 || z > -7880) return NaN; const dx = x - HA.x, dz = z - HA.z, u = dx * HA.ux + dz * HA.uz, w = dz * HA.ux - dx * HA.uz; return Math.abs(u) < HA.h + 6 && Math.abs(w) < 1.7 && !(y < HARP.y - 1.6) ? HARP.y + 0.05 : NaN; };
  // its railings: short boxes along both edges; the white end blocks
  for (const e of [-1, 1]) for (const w of [-3.35, 3.35]) for (const q of [-2.4, 0, 2.4]) { const u = e * (HA.h + 2.4) + q, x = HA.x + HA.ux * u - HA.uz * w, z = HA.z + HA.uz * u + HA.ux * w; HIL.extra.push({ x0: x - 1.35, x1: x + 1.35, z0: z - 1.25, z1: z + 1.25, y0: HARP.y - 7, y1: HARP.y + 1.5 }); }
  for (let u = -HA.h - 5; u < HA.h + 5; u += 2) for (const w of [-1.86, 1.86]) { const x = HA.x + HA.ux * u - HA.uz * w, z = HA.z + HA.uz * u + HA.ux * w; HIL.extra.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 1.05, z1: z + 1.05, y0: HARP.y - 0.4, y1: HARP.y + 1.1 }); }
  MK.SITES.harp = { at: [-10090.5, -7929.5], r: 1500, build(grp) {
    const dx = HARP.b[0] - HARP.a[0], dz = HARP.b[1] - HARP.a[1], L = hyp(dx, dz), an = Math.atan2(-dz, dx), lev = HARP.y + 0.05, g = K.geo(), W = '#f1f1ec', S = 37.3, N = 30;   // measured on the photographs: springs 1.4 m above the deck, crown 16.2 m above it, a hanger every 3.5 m
    grp.position.set((HARP.a[0] + HARP.b[0]) / 2, lev, (HARP.a[1] + HARP.b[1]) / 2); grp.rotation.y = an;
    // the deck: dark boards between two white edge beams, posts leaning outwards, a timber rail and a net of wires
    g.col('#55453a').rm(0.85, 0).box(0, -0.12, 0, L, 0.12, 3.1); for (let x = -L / 2 + 0.6; x < L / 2; x += 0.6) g.col('#43352b').box(x, 0.001, 0, 0.05, 0.006, 3.1); g.col(W).rm(0.5, 0.1).box(0, -0.5, 1.72, L, 0.5, 0.26).box(0, -0.5, -1.72, L, 0.5, 0.26); for (let x = -L / 2 + 1.5; x < L / 2; x += 3) g.box(x, -0.62, 0, 0.2, 0.42, 3.4);
    for (const s of [-1, 1]) { for (let x = -L / 2 + 1; x < L / 2; x += 2.75) g.box(x, -0.1, s * 1.78, 0.13, 1.18, 0.3, { tz: s * 0.1, t: [1, 0.55] }); g.col('#7a5238').box(0, 1.08, s * 1.86, L, 0.07, 0.16); g.col('#c4c8c8').rm(0.4, 0.6); for (const y of [0.3, 0.55, 0.8]) g.box(0, y, s * 1.8, L, 0.02, 0.02); g.col(W).rm(0.5, 0.1); }
    // two white tubes from the outer corners of the ends, leaning in to each other over the middle, tied by short bars
    const Y = t => 1.4 + 14.8 * (1 - t * t), Zz = t => 1.35 + 0.7 * t * t + 1.25 * Math.pow(t, 8); for (const s of [-1, 1]) { const P = []; for (let k = 0; k <= N; k++) { const t = -1.03 + 2.06 * k / N; P.push([t * S, Y(t), s * Zz(t)]); } g.col(W).rm(0.42, 0.1, 0.26, 1).tube(P, k => 0.36 + 0.1 * Math.abs(k * 2 - 1), 12, {}); }
    for (const t of [-0.81, -0.59, -0.385, -0.2, -0.03, 0.14, 0.32, 0.5, 0.66, 0.81]) g.tube([[t * S, Y(t), -Zz(t)], [t * S, Y(t), Zz(t)]], 0.2 + 0.09 * Math.abs(t), 8, {});
    g.col('#d4d8d8').rm(0.35, 0.7); for (const s of [-1, 1]) for (let q = 0; q < 18; q++) { const x = (q - 8.5) * 3.5, t = x / S; g.tube([[x, Y(t) - 0.3, s * Zz(t)], [x, 0, s * 1.8]], 0.03, 4, {}); }
    // the white end blocks, down to the ground
    for (const e of [-1, 1]) { const x = e * (L / 2 + 2.4); for (const s of [-1, 1]) g.col('#eeede7').rm(0.9, 0).box(x, -7, s * 3.35, 7.4, 8.5, 2.9, { t: [0.96, 0.97] }); g.col('#e4e2da').box(x, -7, 0, 6.6, 6.88, 4, { skip: 'b' }); g.col('#55453a').box(x, -0.11, 0, 6.6, 0.11, 3.7); }
    add(grp, g, 0.03);
  } };

  /* ================================================================ the Great Synagogue of Hadera (1930s): a tall front, rows of half-round windows, a broad arch */
  // the terrace before it, as on the photographs: a landing at the door, a flight of six, a paved terrace, three steps, a second terrace behind a low stone wall
  // (the 30 m height model only knows an even slope of four metres here). u = metres out from the front wall, w = metres to its south side, heights from the door's sill
  const SH = { at: [-6937.8, -4805.9], c: Math.cos(14 * PI / 180), s: Math.sin(14 * PI / 180), F: -13.2, E: 38.65, n: -9, m: 4.9 };
  SH.loc = (x, z) => { const dx = x - SH.at[0], dz = z - SH.at[1]; return [SH.F - (dx * SH.c + dz * SH.s), -dx * SH.s + dz * SH.c]; }; SH.out = (u, w) => { const lx = SH.F - u; return [SH.at[0] + lx * SH.c - w * SH.s, SH.at[1] + lx * SH.s + w * SH.c]; };
  SH.top = (u, w) => u < 2.2 ? 0 : u < 4.3 ? -0.15 * (1 + Math.floor((u - 2.2) / 0.35)) : u < 9.5 ? -0.9 : u < 10.55 ? -0.9 - 0.15 * (1 + Math.floor((u - 9.5) / 0.35)) : u < 16.4 ? -1.35 : w > 2.6 && u < 18.15 ? -1.35 - 0.15 * (1 + Math.floor((u - 16.4) / 0.35)) : NaN;
  MK.land = (x, z, y) => { if (x < -7010) return bank(x, z, y); if (x > -6895 || z < -4850 || z > -4765) return y; const [u, w] = SH.loc(x, z), d = u < 2.2 ? 0 : u < 4.3 ? -(u - 2.2) / 2.1 * 0.9 : u < 9.5 ? -0.9 : u < 10.55 ? -0.9 - (u - 9.5) / 1.05 * 0.45 : u < 16.4 ? -1.35 : -2.1, paved = u > -1.5 && u < 18.4 && w > SH.n - 0.8 && w < SH.m + 0.4, o = hyp(Math.max(-27 - u, 0, u - 27), Math.max(-12 - w, 0, w - 15)), k = o >= 15 ? 0 : 1 - o / 15; return k ? y + (SH.E + d - (paved ? 0.5 : 0) - y) * k * k * (3 - 2 * k) : y; };
  MK.SITES.shul = { at: [-6937.8, -4805.9], r: 1300, build(grp) {
    const L = 26.4, D = 17.5, rot = 14 * PI / 180, c = Math.cos(rot), s = Math.sin(rot), at = MK.SITES.shul.at, base = SH.E, g = K.geo();
    grp.position.set(at[0], base, at[1]); grp.rotation.y = -rot;                                               // its x axis runs from the front (west) to the back
    const OC = '#f2cf9b', OD = '#e6c08b', lo = -4, F = -L / 2, tw = 9.8, td = 7.2, th = 14.6, wh = 8.6, hh = 9.4;
    const wall = (x0, z0, w2, h, d, col) => g.col(col || OC).rm(0.95, 0, col ? 0.09 : 0.17, 1).box(x0, lo, z0, w2, h - lo, d, { skip: 'b' });
    wall(F + td / 2, 0, td, th - 1.35, tw); wall(F + td / 2, 0, td - 0.7, th - 0.5, tw - 0.7, OD); wall(F + 1.6 + (td - 1.6) / 2, 0, td - 1.6, wh, D, OD); wall(F + td + (L - td) / 2, 0, L - td, hh, D);
    // a thin cornice, the set-back band with its two vents, the flat slab on a splayed soffit
    g.col('#cfb083').box(F + td / 2, th - 1.44, 0, td + 0.16, 0.12, tw + 0.16); g.col('#d9c09a').rm(0.9, 0).box(F + td / 2, th - 0.72, 0, td - 0.68, 0.4, tw - 0.68, { t: [1.09, 1.065], skip: 'bt' }); g.col('#c9b28d').box(F + td / 2, th - 0.33, 0, td + 0.02, 0.28, tw + 0.02); g.col('#c4ae8a').box(F + td + (L - td) / 2, hh, 0, L - td, 0.25, D); g.box(F + 1.6 + (td - 1.6) / 2, wh, 0, td - 1.6, 0.2, D);
    g.col('#2a241c').rm(0.8, 0); for (const z of [-2.1, 2.1]) g.box(F + 0.3, th - 1.2, z, 0.12, 0.34, 0.8);
    // a half-round window on a wall that faces (nx, nz): a pale reveal, a dark pane with a sill
    const win = (x, y, z, nx, nz, r, lit) => { const M = 8, tx = -nz, tz = nx, P = (q, k, o) => [x + tx * Math.cos(q) * r * k + nx * o, y + Math.sin(q) * r * k * 1.12, z + tz * Math.cos(q) * r * k + nz * o]; for (const [k, o, col, e] of [[1.2, 0.02, '#c39a62', 0], [1, 0.05, lit % 5 === 0 ? '#4f6a48' : lit % 7 === 0 ? '#8d9a94' : '#2b3330', lit % 3 ? 0.9 : 0]]) { g.col(col).rm(0.35, 0, e, 1); const i0 = g.p.length / 3; g.v(x + nx * o, y, z + nz * o, nx, 0, nz, 0, 0); for (let q = 0; q <= M; q++) { const p = P(q / M * PI, k, o); g.v(p[0], p[1], p[2], nx, 0, nz, 0, 0); } for (let q = 0; q < M; q++) g.i.push(i0, i0 + 2 + q, i0 + 1 + q); } g.col('#d9b680').rm(0.95, 0).box(x + nx * 0.06, y - 0.12, z + nz * 0.06, Math.abs(nz) > 0.5 ? r * 2.5 : 0.16, 0.1, Math.abs(nx) > 0.5 ? r * 2.5 : 0.16); };
    let n = 1; for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) win(F, 5.75 + r * 0.9, (q - 2) * 1.17, -1, 0, 0.36, n++); for (const e of [-1, 1]) for (let r = 0; r < 5; r++) for (const q of [-0.45, 0.45]) win(F + 1.6, 3.9 + r * 0.78, e * (tw / 2 + 1.95) + q, -1, 0, 0.24, n++);
    for (const e of [-1, 1]) for (let r = 0; r < 4; r++) for (let q = 0; q < 9; q++) win(F + td + 1.7 + q * 2.02, 4.1 + r * 1.12, e * D / 2, 0, e, 0.62, n++);
    // the arch: a dark opening with a grille of rays, the golden door
    { const r = 3.05, M = 18, x = F - 0.03, col = (h, e) => g.col(h).rm(0.4, 0.1, e || 0, 1), fan = (k, o, h, e) => { col(h, e); const i0 = g.p.length / 3; g.v(x - o, 0.02, 0, -1, 0, 0, 0, 0); for (let q = 0; q <= M; q++) { const a = q / M * PI; g.v(x - o, 0.02 + Math.sin(a) * r * 1.06 * k, Math.cos(a) * r * k, -1, 0, 0, 0, 0); } for (let q = 0; q < M; q++) g.i.push(i0, i0 + 1 + q, i0 + 2 + q); };
      fan(1.05, 0, '#c39a62'); fan(1, 0.04, '#2c3338', 0.5); g.col('#aeb8ba').rm(0.4, 0.5); for (let q = 0; q <= 14; q++) { const a = q / 14 * PI, k0 = 0.5; g.tube([[x - 0.1, 0.02 + Math.sin(a) * r * 1.06 * k0, Math.cos(a) * r * k0], [x - 0.1, 0.02 + Math.sin(a) * r * 1.03, Math.cos(a) * r * 0.97]], 0.018, 4, {}); }
      g.col('#d8b14e').rm(0.4, 0.5); for (const z of [-1.12, 0, 1.12]) g.box(x - 0.12, 0, z, 0.08, 2.15, 0.09); for (const y of [0.02, 0.8, 2.1]) g.box(x - 0.12, y, 0, 0.08, 0.08, 2.32); for (let q = 0; q < 7; q++) { const a = (q + 0.5) / 7 * PI; g.cyl(x - 0.1, 0.02 + Math.sin(a) * r * 0.86, Math.cos(a) * r * 0.84, 0.13, 0.13, 0.03, 8, { caps: 't' }); }
      const y0 = 2.62; for (const f of [0, PI]) { const Q = []; for (let q = 0; q <= 3; q++) { const a = f + PI / 2 + q * 2 * PI / 3; Q.push([x - 0.13, y0 + Math.sin(a) * 0.36, Math.cos(a) * 0.36]); } g.tube(Q, 0.03, 4, {}); } }
    // the menorah on the roof
    { const x = F + 1.4, y = th - 0.05; g.col('#77736b').rm(0.45, 0.6).box(x, y, 0, 0.06, 2.1, 0.06); for (let k = 1; k <= 4; k++) { const R = k * 0.21, P = []; for (let q = 0; q <= 10; q++) { const a = PI + q / 10 * PI; P.push([x, y + 1.86 + Math.sin(a) * R * 1.05, Math.cos(a) * R]); } g.tube(P, 0.022, 5, {}); } for (let q = -4; q <= 4; q++) g.box(x, y + 1.86, q * 0.21, 0.05, q ? 0.14 : 0.24, 0.05); }
    // the terrace: treads and kerbs of pale stone, the low wall at its foot with a flight of five beside it
    const st = (u0, u1, w0, w1, y, col, lo2) => g.col(col).rm(0.95, 0).box(F - (u0 + u1) / 2, lo2 === undefined ? -3.6 : lo2, (w0 + w1) / 2, u1 - u0, y - (lo2 === undefined ? -3.6 : lo2), w1 - w0, { skip: 'b' }), N1 = SH.n, M1 = SH.m, A = '#efe6d6', B2 = '#e2d7c4';
    st(0, 2.2, -6.3, 6.2, 0, A); for (let q = 0; q < 6; q++) st(2.2 + q * 0.35, 2.55 + q * 0.35, -6.3, M1, -0.15 * (q + 1), q % 2 ? A : B2); st(4.3, 9.5, N1, M1, -0.905, A); for (let q = 0; q < 3; q++) st(9.5 + q * 0.35, 9.85 + q * 0.35, N1, M1, -0.9 - 0.15 * (q + 1), q % 2 ? A : B2); st(10.55, 16.4, N1, M1, -1.355, A); for (let q = 0; q < 5; q++) st(16.4 + q * 0.35, 16.75 + q * 0.35, 2.6, M1, -1.35 - 0.15 * (q + 1), q % 2 ? A : B2);
    st(16.4, 16.95, N1 - 0.4, 2.6, -1.02, '#e2d6c2'); st(16.34, 17.01, N1 - 0.46, 2.6, -0.93, '#f3ebdd', -1.02); for (let q = 0; q < 8; q++) { const w0 = N1 - 0.4 + q * 1.5, w1 = w0 + 1.5; for (let r = 0; r < 5; r++) g.col('#a99c88').box(F - 16.955, -2.0 + r * 0.2, (w0 + w1) / 2, 0.01, 0.018, 1.5).box(F - 16.957, -2.0 + r * 0.2, w0 + 0.2 + ((q + r * 2) % 4) * 0.36, 0.012, 0.2, 0.02); }
    st(4.3, 16.4, N1 - 0.4, N1, -0.55, '#dccfba'); st(4.25, 16.45, N1 - 0.46, N1 + 0.06, -0.47, '#f3ebdd', -0.55); st(2.2, 4.3, -6.7, -6.3, 0.35, '#dccfba'); st(0, 4.3, -9.4, -6.7, -0.5, '#8f8a5a');
    g.col('#3a4a40').rm(0.5, 0.5); for (const [u0, y0, u1, y1, w] of [[2.2, 0.35, 4.4, -0.55, -6.5], [2.2, 0, 4.4, -0.9, M1 - 0.1]]) { const h = 0.95; g.tube([[F - u0, y0 + h, w], [F - u1, y1 + h, w]], 0.028, 5, {}); for (const k of [0, 0.5, 1]) g.box(F - lerp(u0, u1, k), lerp(y0, y1, k), w, 0.04, h, 0.04); }
    // the gate of the Khan's court beside it: a rough sandstone wall with a rounded opening and white bars, and the low tiled room it leans on (the small mapped footprint)
    { const a = [-6962.4, -4806.9], b = [-6965.2, -4798.6], l = hyp(b[0] - a[0], b[1] - a[1]), wx = a[0] - at[0], wz = a[1] - at[1], lx = wx * c + wz * s, lz = -wx * s + wz * c, dx = b[0] - a[0], dz = b[1] - a[1], ex = dx * c + dz * s, ez = -dx * s + dz * c; g.push().tr(lx, -1.25, lz).ry(Math.atan2(-ez, ex));
      const H = 3.0, G1 = 3.5, q0 = 0.85, ar = 0.92, sp = 1.3, SC = '#e6c08a'; g.col(SC).rm(0.98, 0); const put = (x, y, w2, h2) => g.box(x, y, 0, w2, h2, 0.6, {}); put(q0 / 2, -1.2, q0, 1.2 + H * 0.93); put(q0 + ar * 2 + (G1 - q0 - ar * 2) / 2, -1.2, G1 - q0 - ar * 2, 1.2 + H);
      const M = 10; for (let k = 0; k < M; k++) { const a0 = PI - k / M * PI, a1 = PI - (k + 1) / M * PI, x0 = q0 + ar + Math.cos(a0) * ar, x1 = q0 + ar + Math.cos(a1) * ar, y0 = sp + Math.sin(a0) * ar, y1 = sp + Math.sin(a1) * ar; for (const f of [-1, 1]) { const z = f * 0.3, v = [[x0, y0, z], [x1, y1, z], [x1, H, z], [x0, H, z]]; if (f > 0) g.quad(v[0], v[1], v[2], v[3]); else g.quad(v[1], v[0], v[3], v[2]); } g.quad([x0, y0, -0.3], [x1, y1, -0.3], [x1, y1, 0.3], [x0, y0, 0.3]); } g.quad([q0, H, 0.3], [q0 + ar * 2, H, 0.3], [q0 + ar * 2, H, -0.3], [q0, H, -0.3]);
      const stone = (x0, x1, y1, z) => { let q = 0; for (let y = 0.02; y < y1 - 0.12; y += 0.27, q++) for (let x = x0 + (q % 2) * 0.24; x < x1 - 0.1; x += 0.52) { const r = Math.sin((x * 13 + y * 41)) * 43758.5, u = r - Math.floor(r); if (u < 0.45 || (x1 < 4 && x > q0 - 0.35 && x < q0 + ar * 2 + 0.05 && y < sp + ar + 0.05)) continue; g._c = u < 0.6 ? [0.68, 0.46, 0.24] : u < 0.8 ? [0.86, 0.63, 0.36] : [0.6, 0.42, 0.24]; g.box(Math.min(x + 0.24, x1 - 0.24), y, z, 0.46, 0.23, 0.025); } };
      stone(0, G1, H * 0.93, 0.305); stone(0, G1, H * 0.93, -0.305); g.col('#f2f2ee').rm(0.5, 0.2); for (let k = 1; k < 12; k++) { const x = q0 + ar * 2 * k / 12, h = sp + Math.sqrt(Math.max(0, ar * ar - (x - q0 - ar) * (x - q0 - ar))); g.box(x, 0.12, 0, 0.03, Math.min(h, 1.95) - 0.12, 0.03); } for (const y of [0.14, 1.0, 1.9]) g.box(q0 + ar, y, 0, ar * 2, 0.05, 0.05);
      const x0 = G1, x1 = l, z0 = -3.9, z1 = 0.36, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2; g.col(SC).rm(0.98, 0).box(xm, -1.2, zm, x1 - x0, 1.2 + 3.35, z1 - z0, { skip: 'b' }); stone(x0, x1, 3.3, z1 + 0.005); g.col('#5a3a26').box(xm, 3.35, zm, x1 - x0 + 1.1, 0.16, z1 - z0 + 1.1); const e0 = x0 - 0.6, e1 = x1 + 0.6, f0 = z0 - 0.6, f1 = z1 + 0.6, r0 = x0 + 1.75, r1 = x1 - 1.75, ry = 4.75, ey = 3.5;
      g.col('#b4663f').rm(0.9, 0); g.quad([e0, ey, f1], [e1, ey, f1], [r1, ry, zm], [r0, ry, zm]); g.quad([e1, ey, f0], [e0, ey, f0], [r0, ry, zm], [r1, ry, zm]); g.tri([e0, ey, f0], [e0, ey, f1], [r0, ry, zm]); g.tri([e1, ey, f1], [e1, ey, f0], [r1, ry, zm]); g.col('#9c5433'); for (let q = 0; q <= 22; q++) { const x = lerp(e0, e1, q / 22), k = clamp(Math.min((x - e0) / (r0 - e0), (e1 - x) / (e1 - r1)), 0, 1); for (const f of [f0, f1]) g.tube([[x, ey + 0.03, f], [x, lerp(ey, ry, k) + 0.03, lerp(f, zm, k)]], 0.045, 4, {}); } g.col('#a85c38'); g.tube([[r0, ry + 0.04, zm], [r1, ry + 0.04, zm]], 0.1, 6, {});
      g.col('#2b2f33').rm(0.4, 0.2).box(x1 - 1.5, 1.1, z1 + 0.02, 0.9, 1.1, 0.04); g.pop(); }
    add(grp, g, 0.12);
    // the paving: broken slabs on the three level parts
    { const W3 = 512, cv = document.createElement('canvas'); cv.width = cv.height = W3; const q = cv.getContext('2d'); q.fillStyle = '#8f8373'; q.fillRect(0, 0, W3, W3); let sd = 7; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, N3 = 7, P = []; for (let j = 0; j <= N3; j++) for (let i = 0; i <= N3; i++) P.push([(i % N3 === 0 ? i : i + (rn() - 0.5) * 0.7) / N3 * W3, (j % N3 === 0 ? j : j + (rn() - 0.5) * 0.7) / N3 * W3]);
      for (let j = 0; j < N3; j++) for (let i = 0; i < N3; i++) { const V4 = [P[j * (N3 + 1) + i], P[j * (N3 + 1) + i + 1], P[(j + 1) * (N3 + 1) + i + 1], P[(j + 1) * (N3 + 1) + i]], cut = rn() < 0.5, T3 = cut ? [[V4[0], V4[1], V4[2]], [V4[0], V4[2], V4[3]]] : [V4]; for (const t of T3) { let mx = 0, my = 0; for (const p of t) { mx += p[0] / t.length; my += p[1] / t.length; } const v = 182 + rn() * 40; q.fillStyle = 'rgb(' + (v | 0) + ',' + (v * 0.93 | 0) + ',' + (v * 0.83 | 0) + ')'; q.beginPath(); t.forEach((p, k) => { const x = mx + (p[0] - mx) * 0.93, y = my + (p[1] - my) * 0.93; if (k) q.lineTo(x, y); else q.moveTo(x, y); }); q.closePath(); q.fill(); } }
      const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.anisotropy = 4; const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 }); m.defines = { LK_AP: '' };
      const v = [], uv = [], nn = [], ix = []; for (const [u0, u1, w0, w1, y] of [[0, 2.2, -6.3, 6.2, 0.012], [4.3, 9.5, N1, M1, -0.888], [10.55, 16.4, N1, M1, -1.338]]) { const k = v.length / 3; for (const [u, w] of [[u0, w0], [u1, w0], [u1, w1], [u0, w1]]) { v.push(F - u, y, w); uv.push(u / 4.4, w / 4.4); nn.push(0, 1, 0); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); bg.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); bg.setIndex(ix); const me = new T.Mesh(bg, m); me.receiveShadow = true; me.userData.own = true; grp.add(me); }
    palms(grp, [[-3.5, 11.8, 17.5, 3]].map(p => [p[0], 0, p[1], p[2], p[3]]));
    // the verse over the arch (Psalms 118, 20), as it stands on the wall
    const W2 = 1024, H2 = 420, cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const q = cv.getContext('2d'); q.fillStyle = '#7a2f1c'; q.font = '900 62px "Frank Ruhl Libre", "Times New Roman", "David", "Noto Serif Hebrew", "DejaVu Serif", serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
    const tx = "זה השער לה' צדיקים יבואו בו", cs = Array.from(tx), wd = cs.map(ch => q.measureText(ch).width + 5), tot = wd.reduce((a, b) => a + b, 0), RR = 470, ex = tot / RR; let acc = 0; for (let i = 0; i < cs.length; i++) { const a = ex / 2 - (acc + wd[i] / 2) / RR; acc += wd[i]; q.save(); q.translate(W2 / 2 + Math.sin(a) * RR, 520 - Math.cos(a) * RR * 0.99); q.rotate(a); q.fillText(cs[i], 0, 0); q.restore(); }
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; const m = new T.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.25, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.defines = { LK_AP: '' }; const pw = 7.7, me = new T.Mesh(new T.PlaneBufferGeometry(pw, pw * H2 / W2), m); me.position.set(F - 0.06, 3.02, 0); me.rotation.y = -PI / 2; me.userData.own = true; grp.add(me);
  } };
  { // around it: the open terrace, the big old trees on the north side and behind; the low walls are solid
    const W = (u, w) => SH.out(u, w); for (const [u, w, r] of [[4, -2, 9], [13, -2, 10], [24, 0, 10], [-12, 14, 7]]) { const p = W(u, w); HIL.clear.push({ x: p[0], z: p[1], r }); }
    for (const [u, w, k, q] of [[3.8, -13.5, 1, 1.7], [0.3, -14.5, 1, 1.9], [7.3, -14, 5, 1.1], [-19.2, 16.5, 5, 1.15], [-26, 15.5, 5, 1], [18, -13.5, 5, 1]]) { const p = W(u, w); HIL.plant.push([p[0], p[1], k, q]); }
    const solid = (u, w, r, y0, y1) => { const p = W(u, w); HIL.extra.push({ x0: p[0] - r, x1: p[0] + r, z0: p[1] - r, z1: p[1] + r, y0: SH.E + y0, y1: SH.E + y1 }); }; for (let w = -9; w < 2.4; w += 0.8) solid(16.7, w, 0.42, -2.6, -0.9); for (let u = 4.6; u < 16.6; u += 0.8) solid(u, -9.3, 0.42, -2.6, -0.4); for (let u = 0.4; u < 4.3; u += 0.8) solid(u, -6.8, 0.42, -2, 0.4); }

  /* ================================================================ life of it all */
  function add(grp, g, k) { if (k) for (let i = 0; i < g.u.length; i++) g.u[i] *= k; const m = K.mesh(g, 'paint'); m.userData.mk = true; grp.add(m); return m; }
  // the tall thin fan palms of the photographs (the kit's own): [x, y, z, height, seed]
  // (their crowns are the kit's pictures: they wait for the sheet a while, and stand as plain shapes where it is not loaded)
  function palms(grp, L) { grp.userData.want = L; grp.userData.t = 0; }
  function plantPalms(grp) { const L = grp.userData.want, cards = V.palmMat ? 1 : 0; grp.userData.want = null; let g; try { g = K.scatter(L.map(p => ({ name: 'palm', x: p[0], y: p[1] - 0.15, z: p[2], h: p[4] * 1.7, s: p[3] / 12, opts: { h: 12, lod: cards || L.length > 9 ? 1 : 0, cards, seed: 1 + p[4] % 3 } })), grp); } catch (e) { console.error(e); return; } grp.userData.palms = g;
    if (cards) g.traverse(m => { if (!m.isInstancedMesh || m.material !== K.mat.palmCard) return; m.material = V.palmMat; const c = m.geometry.attributes.color; if (c && c.array.some(v => v !== v)) { const c2 = c.clone(), A = c2.array, n = c2.itemSize, b = [1.12, 1.09, 1.04, 1]; for (let i = 0; i < A.length; i++) if (A[i] !== A[i]) A[i] = b[i % n]; m.geometry.setAttribute('color', c2); } }); }
  function free(o) { if (o.userData.palms) { const g = o.userData.palms; o.userData.palms = null; if (g.parent) g.parent.remove(g); if (g.userData.dispose) g.userData.dispose(); } o.traverse(m => { if (m.geometry) { const i = K._geos ? K._geos.indexOf(m.geometry) : -1; if (i >= 0) K._geos.splice(i, 1); m.geometry.dispose(); } if (m.userData.own && m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); }
  MK.start = function (v, kit, three) {
    V = v; K = kit; T = three; if (!V.scene) return;
    const G0 = station(); for (let i = 0; i < G0.u.length; i++) G0.u[i] *= 0.06;   // (the paint's stains at the size of a building, not of a car)
    sky = K.mesh(G0, 'paint'); sky.castShadow = false; sky.receiveShadow = false; sky.position.set(O[0], 0, O[1]); sky.updateMatrix(); sky.matrixAutoUpdate = false; sky.userData.rlSkip = true; sky.name = 'il-orot-rabin'; V.scene.add(sky);
    // the red warning lights of the chimneys: points of a fixed size on the screen, they show at night from anywhere
    const glow = (a, b, d) => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, a); gr.addColorStop(0.28, b); gr.addColorStop(1, d); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); }; glowTx = glow('rgba(255,235,225,1)', 'rgba(255,70,45,.95)', 'rgba(255,20,10,0)');
    const P = []; for (const [cx, cz, H, r] of CHIM) for (const t of [0.34, 0.67, 0.985]) { const rr = (r * 0.44 + r * 0.56 * Math.pow(1 - Math.min(t, 1), 1.32)) + 1.6; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.7; P.push(cx + Math.cos(a) * rr - O[0], gy(cx, cz) + H * t, cz + Math.sin(a) * rr - O[1]); } }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); bg.computeBoundingSphere(); lights = new T.Points(bg, new T.PointsMaterial({ map: glowTx, size: 9, sizeAttenuation: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, opacity: 0 })); lights.position.copy(sky.position); lights.updateMatrix(); lights.matrixAutoUpdate = false; lights.visible = false; lights.userData.rlSkip = true; V.scene.add(lights);
    // ... and the plant's own lamps on its floors, galleries and along the pier
    { const Q = [], rn = k => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); }; let k = 0; for (const [cx, cz, deg, L, D, y, sp, bd, bh, gal] of [[-10377.6, -8214, -76, 114.5, 36.5, 10, 28.5, 38, 77, 40], [-10340.7, -8370.2, -76, 114.5, 36.5, 10, 28.5, 38, 77, 40], [-10223, -8648, -77, 136.7, 48.5, 7, 34, 44, 97, 53]]) { const a = -deg * PI / 180, ca = Math.cos(a), sa = Math.sin(a), put = (x, h, z) => Q.push(cx + x * ca + z * sa - O[0], y + h, cz - x * sa + z * ca - O[1]);
      for (let q = 0; q < 34; q++) { const u = q % 2 ? 1 : -1; put(u * sp + (rn(++k) - 0.5) * 46, 6 + Math.floor(rn(++k) * 9) * bh / 10, -(D / 2 + 9 + (rn(++k) < 0.5 ? 0 : bd))); } for (let q = 0; q < 9; q++) put((q / 8 - 0.5) * L * 0.94, gal, -(D / 2 - 0.8)); }
      for (let x = -10620; x > -12620; x -= 90) Q.push(x - O[0], 12, -8545 - O[1]); for (let q = 0; q < 14; q++) Q.push(-10150 + q * 48 - O[0], 14 + 3 * rn(q), -8250 - q * 9 - O[1]);
      const b2 = new T.BufferGeometry(); b2.setAttribute('position', new T.BufferAttribute(new Float32Array(Q), 3)); b2.computeBoundingSphere(); lights.w = new T.Points(b2, new T.PointsMaterial({ map: glow('rgba(255,250,235,1)', 'rgba(255,214,150,.9)', 'rgba(255,170,90,0)'), size: 5, sizeAttenuation: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, opacity: 0.8 })); lights.w.userData.rlSkip = true; lights.add(lights.w); }
  };
  let ck = 0, clock = 0;
  MK.tick = function (dt, cam, x, z) {
    if (!V || !V.scene || !sky) return; clock += dt; const d = hyp(x - O[0], z - O[1]); sky.visible = d < 34000;
    const l = K.U && K.U.lamp ? K.U.lamp.value : 0; lights.visible = sky.visible && l > 0.02; if (lights.visible) { lights.material.opacity = clamp(l, 0, 1) * (0.62 + 0.38 * Math.sin(clock * 2.1)) * clamp(1.15 - d / 30000, 0.15, 1); const pr = V.renderer ? V.renderer.getPixelRatio() : 1; lights.material.size = (d > 6000 ? 6 : 9) * pr; lights.w.material.size = (d > 5000 ? 2.4 : 4.5) * pr; lights.w.material.opacity = clamp(l, 0, 1) * clamp(1 - d / 16000, 0, 0.85); }
    ck -= dt; if (ck > 0) return; ck = 0.4;
    for (const k in MK.SITES) { const s = MK.SITES[k], q = hyp(s.at[0] - x, s.at[1] - z); if (s.g && s.g.parent !== V.scene) s.g = null;
      if (q < s.r && !s.g) { s.g = new T.Group(); s.g.name = 'mark-' + k; try { s.build(s.g); } catch (e) { console.error(e); } V.scene.add(s.g); } else if (s.g && s.g.userData.want && ((s.g.userData.t += 0.4) > 8 || V.palmMat)) plantPalms(s.g); else if (s.g && q > s.r * 1.3) { V.scene.remove(s.g); free(s.g); s.g = null; } }
  };
  MK.stop = function () {
    if (!V) return; for (const k in MK.SITES) { const s = MK.SITES[k]; if (s.g) { if (s.g.parent) s.g.parent.remove(s.g); try { free(s.g); } catch (e) { console.error(e); } s.g = null; } }
    if (sky) { if (sky.parent) sky.parent.remove(sky); free(sky); sky = null; } if (lights) { if (lights.parent) lights.parent.remove(lights); lights.geometry.dispose(); lights.material.dispose(); lights.w.geometry.dispose(); lights.w.material.map.dispose(); lights.w.material.dispose(); lights = null; } if (glowTx) { glowTx.dispose(); glowTx = null; } V = null; ck = 0;
  };
  // the crest of the river's north bank carries a long row of tall palms: they stand before the station in every photograph from the park
  MK.SITES.crest = { at: [-10210, -8012], r: 1900, build(grp) { const L = [], line = [[-10470, -7990], [-10345, -8000], [-10215, -8032], [-10150, -8036], [-10040, -8030], [-9960, -8034]], put = (x, z, h, q) => { if (HIL.roofAt(x, z) !== HIL.roofAt(x, z) && !HIL.roadAt(x, z, NaN, 1.5, false)) L.push([x, HIL.terrainH(x, z), z, h, q]); }; let q = 0;
    for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], D = hyp(b[0] - a[0], b[1] - a[1]), n = Math.round(D / 8.5); for (let k = 0; k < n; k++, q++) { const v = Math.sin(q * 91.7) * 43758.5, r = v - Math.floor(v), t = (k + r * 0.6) / n; put(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + (r - 0.5) * 7, 9.5 + r * 3.5, q); } }
    for (const [x, z, h] of [[-10290, -7962, 8], [-10283, -7968, 9], [-10236, -7972, 7.5], [-10138, -7988, 8], [-10080, -7998, 8.5], [-10040, -7998, 9], [-10066, -8009, 9.5], [-10060, -8013, 8.5], [-10110, -8012, 9], [-10016, -8004, 9]]) put(x, z, h, q++); palms(grp, L); } };
  // the avenue down to Olga's beach is lined with palms on both sides (seen in the aerial photograph of 2013): along the outer edge of each carriageway
  MK.SITES.avenue = { at: [-10740, -5095], r: 1500, build(grp) { const L = []; let q = 0; for (const [a, b, c, d] of [[-11050, -5105, -10420, -5148], [-10420, -5156, -11050, -5112]]) { const R = HIL.route(a, b, c, d); if (!R) continue; let s = 4;
      for (let i = 0; i < R.pts.length - 1; i++) { const p = R.pts[i], n = R.pts[i + 1], dx = n[0] - p[0], dz = n[2] - p[2], D = hyp(dx, dz); while (s < D) { const t = s / D, x = p[0] + dx * t - dz / D * 6.6, z = p[2] + dz * t + dx / D * 6.6, v = Math.sin(++q * 57.3) * 43758.5, r = v - Math.floor(v); s += 11; if (x < -11052 || x > -10412 || HIL.roofAt(x, z) === HIL.roofAt(x, z) || HIL.roadAt(x, z, NaN, 1.4, false) || L.some(o => hyp(o[0] - x, o[2] - z) < 7)) continue; L.push([x, HIL.terrainH(x, z), z, 8.6 + r * 2.6, q]); } s -= D; } } palms(grp, L); } };
  // the north bank under the crest: lawn, low shrubs and single palms in the photographs, no wood
  HIL.clear.push({ x: -10330, z: -7965, r: 34 }, { x: -10275, z: -7972, r: 34 }, { x: -10215, z: -7985, r: 34 }, { x: -10155, z: -7996, r: 34 }, { x: -10095, z: -7998, r: 34 }, { x: -10040, z: -7998, r: 32 }, { x: -10200, z: -8050, r: 24 }, { x: -10150, z: -8052, r: 26 }, { x: -10100, z: -8046, r: 26 }, { x: -10050, z: -8046, r: 26 });
  for (const [x, z, k, q] of [[-10180, -7978, 7, 1.2], [-10172, -7990, 7, 1.5], [-10160, -7984, 7, 1.1], [-10150, -7998, 7, 1.4], [-10131, -8003, 7, 1.6], [-10118, -7992, 7, 1.2], [-10108, -8006, 7, 1.5], [-10096, -7990, 7, 1.3], [-10072, -7988, 7, 1.4], [-10062, -8002, 7, 1.6], [-10052, -7992, 7, 1.2], [-10028, -7990, 7, 1.5], [-10320, -7978, 7, 1.3], [-10305, -7988, 7, 1.5], [-10262, -7988, 7, 1.4], [-10246, -7995, 7, 1.2], [-10214, -8000, 7, 1.6], [-10200, -7990, 7, 1.2]]) HIL.plant.push([x, z, k, q]);
  // the sandy rise on the south bank from which the station is photographed: open ground in the satellite picture
  HIL.clear.push({ x: -10137, z: -7681, r: 16 }, { x: -10137, z: -7681, fx: -0.36, fz: -0.933, len: 215, w: 0.4 });
  /* ================================================================ swimming pools: the public and hotel ones of the map data (il_poi.ilp), each in its own outline and place:
     blue water, a white coping, a paved rim, a few loungers. The ground round them is levelled, the water cannot be walked on */
  let PO = null, PG = null; const DK = 2.6;
  function pools() {
    if (PO) return PO; const A = HIL.D.poi && HIL.D.poi.A; if (!A) return []; PO = []; PG = new Map(); if (!A.pool_n) return PO; let o = 0;
    for (let i = 0; i < A.pool_n.length; i++) {
      const n = A.pool_n[i], P = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, y = 0, ar = 0; for (let k = 0; k < n; k++, o++) { const x = A.pool_v[o * 2], z = A.pool_v[o * 2 + 1]; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); y += HIL.demH(x, z) / n; }
      for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; ar += ((a[0] - x0) * (b[1] - z0) - (b[0] - x0) * (a[1] - z0)) / 2; } const p = { P, x0, x1, z0, z1, y, ar: Math.abs(ar), i }; PO.push(p);
      for (let a = Math.floor((x0 - 13) / 64); a <= Math.floor((x1 + 13) / 64); a++) for (let b = Math.floor((z0 - 13) / 64); b <= Math.floor((z1 + 13) / 64); b++) { const k = a * 100000 + b; let l = PG.get(k); if (!l) PG.set(k, l = []); l.push(p); }
      const at = [(x0 + x1) / 2, (z0 + z1) / 2]; HIL.clear.push({ x: at[0], z: at[1], r: hyp(x1 - x0, z1 - z0) / 2 + 2 }); MK.SITES['pool' + i] = { at, r: p.ar > 300 ? 700 : 420, build: grp => buildPool(p, grp) };
    }
    // the pools of one complex share a deck: those less than 30 m apart get one level (the height model alone would step them)
    { const gp = PO.map((p, k) => k), top = k => { while (gp[k] !== k) k = gp[k] = gp[gp[k]]; return k; }, gap = (a, b) => hyp(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));
      for (let a = 0; a < PO.length; a++) for (let b = a + 1; b < PO.length; b++) if (gap(PO[a], PO[b]) < 30 && Math.abs(PO[a].y - PO[b].y) < 4) gp[top(a)] = top(b);
      const sum = new Map(); PO.forEach((p, k) => { const t = top(k), s = sum.get(t) || [0, 0]; s[0] += p.y * p.ar; s[1] += p.ar; sum.set(t, s); }); PO.forEach((p, k) => { const s = sum.get(top(k)); p.y = s[0] / s[1]; }); }
    return PO;
  }
  // metres from the edge of a pool (0 = in it)
  function away(p, x, z) { const P = p.P, n = P.length; let inn = false, m = 1e9; for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inn = !inn; const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, hyp(a[0] + dx * t - x, a[1] + dz * t - z)); } return inn ? 0 : m; }
  const near = (x, z, f) => { if (!PO && !pools().length) return; const l = PG && PG.get(Math.floor(x / 64) * 100000 + Math.floor(z / 64)); if (l) for (const p of l) if (x > p.x0 - 12 && x < p.x1 + 12 && z > p.z0 - 12 && z < p.z1 + 12) { const r = f(p, away(p, x, z)); if (r !== undefined) return r; } };
  MK.pools = pools; MK.pool = (x, z) => near(x, z, (p, d) => d === 0 ? true : undefined) === true;
  { const land0 = MK.land, deck0 = MK.deck;
    MK.land = (x, z, y) => { const r = near(x, z, (p, d) => d < DK + 1.6 ? p.y - 0.3 : d < DK + 9 ? lerp(p.y - 0.3, y, (q => q * q * (3 - 2 * q))((d - DK - 1.6) / 7.4)) : undefined); return r === undefined ? land0(x, z, y) : r; };
    MK.deck = (x, z, y) => { const r = near(x, z, (p, d) => d > 0 && d <= DK && !(Math.abs(y - p.y) > 3) ? p.y + 0.02 : undefined); return r === undefined ? deck0(x, z, y) : r; }; }
  function buildPool(p, grp) {
    const g = K.geo(), P = p.P, n = P.length, y = p.y, rn = k => { const v = Math.sin((k + p.i * 17) * 91.7) * 43758.5453; return v - Math.floor(v); };
    // the outline moved out by d metres (its points run so that the outer side of an edge (dx, dz) is (dz, -dx))
    const N = P.map((q, k) => { const a = P[(k + n - 1) % n], b = P[(k + 1) % n], l1 = hyp(q[0] - a[0], q[1] - a[1]) || 1, l2 = hyp(b[0] - q[0], b[1] - q[1]) || 1, u = [(q[1] - a[1]) / l1, -(q[0] - a[0]) / l1], v = [(b[1] - q[1]) / l2, -(b[0] - q[0]) / l2], w = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]); return [(u[0] + v[0]) / w, (u[1] + v[1]) / w]; });
    const ring = (d, h) => P.map((q, k) => [q[0] + N[k][0] * d, h, q[1] + N[k][1] * d]), band = (A, B) => { for (let k = 0; k < n; k++) { const j = (k + 1) % n; g.quad(A[k], A[j], B[j], B[k]); } };
    const a0 = ring(0, y - 0.15), a1 = ring(0, y + 0.05), a2 = ring(0.38, y + 0.05), a3 = ring(0.38, y), a4 = ring(DK, y), a5 = ring(DK, y - 0.9);
    g.col('#bfe3ea').rm(0.3, 0); band(a1, a0); g.col('#efece4').rm(0.6, 0); band(a2, a1); band(a3, a2); g.col('#c9bda9').rm(0.85, 0); band(a4, a3); g.col('#a99d8b').rm(0.9, 0); band(a5, a4);
    g.col('#2fb4d0').rm(0.05, 0, 0.3, 1); const F = T.ShapeUtils.triangulateShape(P.map(q => new T.Vector2(q[0], q[1])), []); for (const f of F) { const [a, b, c] = f.map(k => a0[k]), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (up > 0) g.tri(a, b, c); else g.tri(a, c, b); }
    // lane lines on the floor of the long rectangular ones
    let best = 0; for (let k = 1; k < n; k++) if (hyp(P[(k + 1) % n][0] - P[k][0], P[(k + 1) % n][1] - P[k][1]) > hyp(P[(best + 1) % n][0] - P[best][0], P[(best + 1) % n][1] - P[best][1])) best = k;
    const A = P[best], B = P[(best + 1) % n], L = hyp(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, W = p.ar / L; if (L > 19 && L < 56 && W > 7 && n < 8) { g.col('#15648c').rm(0.1, 0, 0.12, 1); const m = Math.round(W / 2.4); for (let k = 0; k < m; k++) { const s = (k + 0.5) / m * W, ox = A[0] - uz * s, oz = A[1] + ux * s, q = (t, e) => [ox + ux * t - uz * e, y - 0.145, oz + uz * t + ux * e]; g.quad(q(1.6, 0.11), q(L - 1.6, 0.11), q(L - 1.6, -0.11), q(1.6, -0.11)); } }
    // loungers along the longer sides
    if (p.ar > 90) { let c = 0; for (let k = 0; k < n && c < 26; k++) { const a = P[k], b = P[(k + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]); if (l < 5) continue; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (let s = 1.6; s < l - 1.2 && c < 26; s += 1.55) { if (rn(k * 31 + s * 7) < 0.45) continue; c++; const bl = rn(s * 3 + k) < 0.5; g.push().tr(a[0] + dx * s + dz * 1.5, y, a[1] + dz * s - dx * 1.5).ry(Math.atan2(dz, -dx) + (rn(s) - 0.5) * 0.12); g.col('#f1efe9').rm(0.5, 0).box(0, 0.12, -0.3, 0.62, 0.2, 1.25).col(bl ? '#2f7fb0' : '#e9e4d8').rm(0.9, 0).box(0, 0.32, -0.3, 0.56, 0.05, 1.2); g.push().tr(0, 0.32, 0.3).rx(-0.7).col('#f1efe9').rm(0.5, 0).box(0, 0, 0.33, 0.62, 0.05, 0.66).col(bl ? '#2f7fb0' : '#e9e4d8').box(0, 0.05, 0.33, 0.56, 0.05, 0.62).pop(); g.pop(); } } }
    const m = add(grp, g, 0.04); m.receiveShadow = true; m.castShadow = false;
  }
  // chimneys and halls that lie outside the regions with footprints still stop a walker
  for (const [x, z, a, b] of [[-10398, -8692, 13, 13], [-10361, -8892, 12, 12], [-10223, -8648, 38, 74]]) HIL.extra.push({ x0: x - a, x1: x + a, z0: z - b, z1: z + b, y0: -5, y1: 60 });
})();
