// Trees, bushes, thistles and rocks of the village and the forest around it.
//
// Placement (the second half of this file) is deterministic and other systems depend on it: the
// story, the nav graph and hiding spots assume every trunk collider stays exactly where it is, so
// the placement code and its random-number sequence must not change. What gets BUILT at each
// placement lives in the first half: Aleppo pines, olives, Italian cypresses, fan palms and garden
// shrubs made of bark tubes and alpha-tested leaf cards (see Foliage.js). A species variant is one
// geometry + the one shared tree material, instanced per 96 m chunk; far chunks swap to a
// low-triangle version of the same tree.
import * as THREE from 'three';
import { rng, clamp, noise2 } from '../core/utils.js';
import { FLATS, fenceRadius, PLACES } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';
import { CELLS, TreeBuilder, V, makeFoliageAtlas, makeTreeMaterial } from './Foliage.js';

const TAU = Math.PI * 2;
const UP = [0, 1, 0];

// Triangle budgets per tree (near / far version), tube roundness, the distance at which a chunk
// switches to the far version, and the atlas size, per quality tier.
const TIERS = {
  low: { tris: 250, far: 120, sides: 5, trunkSegs: 4, limbSegs: 2, limbSides: 3, lod: 28, atlas: 512, fronds: 12 },
  medium: { tris: 700, far: 220, sides: 6, trunkSegs: 6, limbSegs: 3, limbSides: 4, lod: 40, atlas: 1024, fronds: 16 },
  high: { tris: 1400, far: 340, sides: 8, trunkSegs: 8, limbSegs: 4, limbSides: 5, lod: 70, atlas: 1024, fronds: 20 },
  ultra: { tris: 2400, far: 480, sides: 9, trunkSegs: 8, limbSegs: 4, limbSides: 6, lod: 110, atlas: 1024, fronds: 26 },
};

// Vertex-colour multipliers over the atlas colours (linear): bark tint and foliage brightness.
const BARK = {
  pine: [1.2, 0.96, 0.8],
  olive: [1.12, 1.08, 0.98],
  cypress: [0.98, 0.86, 0.76],
  palm: [1.05, 0.98, 0.88],
  shrub: [0.9, 0.82, 0.7],
};
const LEAF = {
  pine: [1.05, 1.12, 1.0],
  olive: [1.18, 1.2, 1.14],
  cypress: [1.0, 1.1, 1.0],
  palm: [1.1, 1.15, 1.0],
  bush: [1.05, 1.1, 1.0],
  flower: [1.2, 1.15, 1.15],
  straw: [1.15, 1.1, 1.0],
};

const scale3 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// Bounding volume of a set of foliage clouds: used for crown-wide normals and occlusion.
function crownOf(clouds) {
  const c = [0, 0, 0];
  for (const cl of clouds) {
    c[0] += cl.c[0] / clouds.length;
    c[1] += cl.c[1] / clouds.length;
    c[2] += cl.c[2] / clouds.length;
  }
  let r = 0.5;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const cl of clouds) {
    r = Math.max(r, V.len(V.sub(cl.c, c)) + Math.max(cl.r[0], cl.r[2]));
    y0 = Math.min(y0, cl.c[1] - cl.r[1]);
    y1 = Math.max(y1, cl.c[1] + cl.r[1]);
  }
  return { c, r, y0, y1 };
}

// Fill one ellipsoidal foliage mass { c, r: [rx, ry, rz] } with `count` leaf cards. Card bases sit
// inside the mass and the cards reach outward; three orientations are mixed so the mass reads full
// from every side: "shingles" facing outward, free-rolled cards, and flat sprays seen from below.
function leafCloud(b, r, cloud, count, crown, o) {
  const c = cloud.c;
  const R = cloud.r;
  const normal = (p) =>
    V.norm([
      ((p[0] - c[0]) / R[0]) * 0.55 + ((p[0] - crown.c[0]) / crown.r) * 0.45,
      ((p[1] - c[1]) / R[1]) * 0.55 + ((p[1] - crown.c[1]) / crown.r) * 0.45 + 0.3,
      ((p[2] - c[2]) / R[2]) * 0.55 + ((p[2] - crown.c[2]) / crown.r) * 0.45,
    ]);
  const crownH = Math.max(0.5, crown.y1 - crown.y0);
  for (let i = 0; i < count; i++) {
    let d = V.rand(r);
    if (d[1] < -o.under) d = V.norm([d[0], -d[1] * 0.5, d[2]]);
    const depth = r.range(o.depth[0], o.depth[1]);
    const base = [c[0] + d[0] * R[0] * depth, c[1] + d[1] * R[1] * depth, c[2] + d[2] * R[2] * depth];
    const jit = V.rand(r);
    const kind = r();
    let axis;
    let right;
    if (kind < o.flat) {
      axis = V.norm([d[0] + jit[0] * 0.3, 0.12 + jit[1] * 0.2, d[2] + jit[2] * 0.3]);
      right = V.cross(axis, UP);
    } else {
      const sag = d[1] < 0.15 ? o.droop : 0;
      axis = V.norm([d[0] * o.out + jit[0] * 0.35, d[1] * o.out + o.up - sag + jit[1] * 0.25, d[2] * o.out + jit[2] * 0.35]);
      right = kind < o.flat + o.shingle ? V.cross(axis, V.madd(d, jit, 0.35)) : V.cross(axis, V.rand(r));
    }
    if (V.len(right) < 0.05) right = V.cross(axis, [0.3, 0.2, 0.93]);
    right = V.norm(right);
    const size = o.size * r.range(0.82, 1.2);
    const k = r.range(0.84, 1.12);
    const tint = [o.tint[0] * k * (1 + r.range(-0.07, 0.07)), o.tint[1] * k, o.tint[2] * k * (1 + r.range(-0.09, 0.05))];
    const shade = (p, t) => {
      const qx = (p[0] - c[0]) / R[0];
      const qy = (p[1] - c[1]) / R[1];
      const qz = (p[2] - c[2]) / R[2];
      const rad = Math.min(1.25, Math.hypot(qx, qy, qz)) / 1.25;
      const upper = clamp(qy * 0.5 + 0.5, 0, 1);
      const high = clamp((p[1] - crown.y0) / crownH, 0, 1);
      const ao = (0.3 + 0.7 * rad * rad * (3 - 2 * rad)) * (0.6 + 0.4 * upper) * (0.76 + 0.24 * high) * (0.82 + 0.18 * t);
      return [tint[0] * ao, tint[1] * ao, tint[2] * ao];
    };
    b.card(base, axis, right, size * (o.tall || 1), size, r.pick(o.cells), shade, normal, {
      flip: r() < 0.5,
      flutter: o.flutter,
      inset: -size * 0.06,
    });
  }
}

// Split the remaining triangle budget between clouds (by footprint) and fill them.
function fillClouds(b, r, clouds, spec, refQuads, o) {
  const quads = Math.max(clouds.length * 3, Math.floor((spec.tris - b.tris) / 2));
  const crown = crownOf(clouds);
  let total = 0;
  for (const cl of clouds) total += cl.r[0] * cl.r[2] * (cl.w || 1);
  const size = o.size * clamp(Math.sqrt(refQuads / quads), 0.8, 1.75);
  for (const cl of clouds) {
    const n = Math.floor((quads * cl.r[0] * cl.r[2] * (cl.w || 1)) / total);
    leafCloud(b, r, cl, n, crown, { ...o, size: size * (cl.s || 1) });
  }
}

// Opaque dark leafy core inside a dense mass, so the sky never shows through the cards.
function core(b, cloud, sides, tint, k = 0.62) {
  const c = cloud.c;
  const R = cloud.r;
  const y0 = Math.max(0.02, c[1] - R[1] * 0.85);
  const y1 = c[1] + R[1] * 0.72;
  const prof = [0.45, 1, 0.8, 0.2];
  const pts = prof.map((_, i) => [c[0], y0 + ((y1 - y0) * i) / (prof.length - 1), c[2]]);
  const rad = (R[0] + R[2]) * 0.5 * k;
  b.tube(
    pts,
    prof.map((p) => p * rad),
    sides,
    { cell: CELLS.fill },
    (i) => scale3(tint, 0.34 + 0.12 * i),
  );
}

// Tube along a parametric path fn(t) -> [x, y, z], radius rad(t), in `segs` segments.
function limb(b, fn, rad, segs, sides, rep, colorAt) {
  const pts = [];
  const radii = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    pts.push(fn(t));
    radii.push(rad(t));
  }
  b.tube(pts, radii, sides, { rep }, (i) => colorAt(i / segs));
}

const bezier = (a, m, e) => (t) => {
  const s = 1 - t;
  return [s * s * a[0] + 2 * s * t * m[0] + t * t * e[0], s * s * a[1] + 2 * s * t * m[1] + t * t * e[1], s * s * a[2] + 2 * s * t * m[2] + t * t * e[2]];
};

// Aleppo pine: a leaning, slightly crooked trunk, a few rising limbs, and an open irregular crown
// of flattened needle clouds at the limb ends.
function makePine(seed, spec) {
  const r = rng(seed);
  const b = new TreeBuilder();
  const H = r.range(5.5, 8.5);
  const leanDir = r() * TAU;
  const lean = H * r.range(0.05, 0.19);
  const wobA = r() * TAU;
  const wobB = r() * TAU;
  const wob = r.range(0.08, 0.2);
  const trunkAt = (t) => {
    const k = Math.pow(Math.max(0, t), 1.5) * lean;
    return [Math.cos(leanDir) * k + Math.sin(t * 5 + wobA) * wob * t, H * t, Math.sin(leanDir) * k + Math.cos(t * 4 + wobB) * wob * t];
  };
  const trunkR = (t) => 0.27 * (1 - t) + 0.09 * t + 0.08 * Math.pow(1 - t, 6);
  const barkAt = (y) => scale3(BARK.pine, 1 - 0.5 * Math.pow(clamp(y / (H + 1), 0, 1), 1.4));
  limb(b, (t) => trunkAt(t * 1.02 - 0.02), trunkR, spec.trunkSegs, spec.sides, 1, (t) => barkAt(H * t));
  const clouds = [];
  const limbs = r.int(3, 5);
  const az0 = r() * TAU;
  for (let i = 0; i < limbs; i++) {
    const t = 0.48 + (0.44 * (i + r())) / limbs;
    const az = az0 + i * 2.4 + r.range(-0.4, 0.4);
    const len = r.range(1.5, 2.8) * (1.15 - t * 0.35);
    const rise = r.range(0.25, 0.7);
    const start = trunkAt(t);
    const dir = [Math.cos(az), 0, Math.sin(az)];
    const end = [start[0] + dir[0] * len, start[1] + len * rise, start[2] + dir[2] * len];
    const mid = [start[0] + dir[0] * len * 0.6, start[1] + len * rise * 0.2, start[2] + dir[2] * len * 0.6];
    const r0 = trunkR(t) * 0.62;
    if (spec.limbs) {
      limb(b, bezier(start, mid, end), (u) => r0 * (1 - u) + 0.03 * u, spec.limbSegs, spec.limbSides, 0.5, (u) =>
        barkAt(start[1] + (end[1] - start[1]) * u + 1.5 * u),
      );
    }
    const rx = r.range(1.05, 1.6);
    clouds.push({ c: [end[0] + dir[0] * 0.25, end[1] + 0.3, end[2] + dir[2] * 0.25], r: [rx, r.range(0.6, 0.9), rx * r.range(0.85, 1.15)] });
  }
  const top = trunkAt(1);
  const rt = r.range(1.2, 1.7);
  clouds.push({ c: [top[0], top[1] + 0.5, top[2]], r: [rt, r.range(0.75, 1.05), rt * r.range(0.85, 1.15)] });
  fillClouds(b, rng(seed * 7 + 13), clouds, spec, 266, {
    cells: [CELLS.pine[0], CELLS.pine[1], CELLS.pine[2], CELLS.pine[0], CELLS.pine[1], CELLS.pine[2], CELLS.pine[3]],
    size: 1.3,
    tint: LEAF.pine,
    flat: 0.22,
    shingle: 0.45,
    out: 0.55,
    up: 0.5,
    droop: 0.25,
    under: 0.15,
    depth: [0.4, 0.85],
    flutter: 0.035,
  });
  return b.toGeometry(0.16);
}

// Olive: a short, thick, gnarled bole that breaks into twisting limbs (sometimes a second stem
// from the base) under a broad rounded crown of small silvery leaves.
function makeOlive(seed, spec) {
  const r = rng(seed);
  const b = new TreeBuilder();
  const H = r.range(1.6, 2.4);
  const forkY = H * 0.58;
  const off = [r.range(-0.18, 0.18), r.range(-0.18, 0.18)];
  const twist = r() * TAU;
  const boleAt = (t) => [off[0] * t + Math.sin(t * 4 + twist) * 0.09 * t, forkY * t, off[1] * t + Math.cos(t * 3 + twist) * 0.09 * t];
  const knot = r() * TAU;
  const boleR = (t) => (0.33 * (1 - t) + 0.24 * t + 0.1 * Math.pow(1 - t, 4)) * (1 + 0.1 * Math.sin(t * 9 + knot));
  const barkAt = (y) => scale3(BARK.olive, 1 - 0.45 * Math.pow(clamp(y / (H + 1.5), 0, 1), 1.2));
  limb(b, (t) => boleAt(t * 1.03 - 0.03), boleR, Math.max(2, spec.trunkSegs - 2), spec.sides, 1, (t) => barkAt(forkY * t));
  const fork = boleAt(1);
  const clouds = [];
  const limbs = r.int(3, 4);
  const az0 = r() * TAU;
  const addLimb = (start, az, len, rise, r0) => {
    const dir = [Math.cos(az), 0, Math.sin(az)];
    const end = [start[0] + dir[0] * len, start[1] + len * rise, start[2] + dir[2] * len];
    const side = [-dir[2], 0, dir[0]];
    const kink = r.range(-0.35, 0.35) * len;
    const mid = [start[0] + dir[0] * len * 0.45 + side[0] * kink, start[1] + len * rise * 0.65, start[2] + dir[2] * len * 0.45 + side[2] * kink];
    if (spec.limbs) {
      limb(b, bezier(start, mid, end), (u) => r0 * (1 - u) + 0.04 * u, spec.limbSegs, spec.limbSides, 0.5, (u) =>
        barkAt(start[1] + (end[1] - start[1]) * u + 1.2 * u),
      );
    }
    const rx = r.range(0.95, 1.3);
    clouds.push({ c: [end[0] + dir[0] * 0.15, end[1] + 0.25, end[2] + dir[2] * 0.15], r: [rx, r.range(0.75, 1.0), rx * r.range(0.85, 1.15)] });
  };
  for (let i = 0; i < limbs; i++) {
    addLimb(fork, az0 + (i * TAU) / limbs + r.range(-0.35, 0.35), r.range(1.1, 1.65), r.range(0.55, 1.05), 0.17);
  }
  if (r() < 0.55) {
    // second stem leaning out of the base
    const az = az0 + Math.PI / limbs + r.range(-0.3, 0.3);
    addLimb([Math.cos(az) * 0.22, 0.05, Math.sin(az) * 0.22], az, r.range(0.9, 1.3), r.range(1.5, 2.1), 0.2);
  }
  const rc = r.range(1.1, 1.4);
  clouds.push({ c: [fork[0], forkY + r.range(1.5, 1.9), fork[2]], r: [rc, r.range(0.85, 1.05), rc] });
  fillClouds(b, rng(seed * 7 + 13), clouds, spec, 280, {
    cells: CELLS.olive,
    size: 1.0,
    tint: LEAF.olive,
    flat: 0.14,
    shingle: 0.5,
    out: 0.55,
    up: 0.3,
    droop: 0.55,
    under: 0.4,
    depth: [0.4, 0.85],
    flutter: 0.03,
  });
  return b.toGeometry(0.08);
}

// Italian cypress: a tall, dense, dark column tapering to a slightly bent tip. Ascending plume
// cards hug an opaque core.
function makeCypress(seed, spec) {
  const r = rng(seed);
  const b = new TreeBuilder();
  const top = r.range(7, 11) + 0.6;
  const R = r.range(0.9, 1.2) * 0.82;
  const y0 = 0.4;
  const prof = (u) => {
    const s = Math.pow(clamp(u, 0, 1), 0.6);
    return R * Math.pow(Math.max(0, 4 * s * (1 - s)), 0.6);
  };
  b.tube(
    [
      [0, -0.3, 0],
      [0, 0.5, 0],
      [0, 1.5, 0],
    ],
    [0.2, 0.17, 0.11],
    spec.sides,
    { rep: 1 },
    (i) => scale3(BARK.cypress, 1 - i * 0.25),
  );
  const rings = spec.trunkSegs < 6 ? 5 : 8;
  const pts = [];
  const radii = [];
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1);
    pts.push([0, y0 + (top - y0 - 0.45) * u, 0]);
    radii.push(prof(0.04 + u * 0.93) * 0.72 + 0.02);
  }
  b.tube(pts, radii, spec.sides <= 5 ? 4 : 6, { cell: CELLS.fill }, (i) => scale3(LEAF.cypress, 0.3 + (0.18 * i) / rings));
  const rc = rng(seed * 7 + 13);
  const quads = Math.floor((spec.tris - b.tris) / 2);
  const size = clamp(Math.sqrt(250 / quads), 0.85, 1.7);
  for (let i = 0; i < quads; i++) {
    let u = rc();
    for (let k = 0; k < 4 && rc() > prof(u) / R + 0.18; k++) u = rc();
    const pr = prof(u);
    const ang = rc() * TAU;
    const rad = [Math.cos(ang), 0, Math.sin(ang)];
    const tan = [-rad[2], 0, rad[0]];
    const y = y0 + (top - y0) * u - 0.3;
    const base = [rad[0] * pr * 0.5, y, rad[2] * pr * 0.5];
    const h = Math.min(size * 1.55 * rc.range(0.85, 1.15), top - y + 0.2);
    const w = size * clamp(pr / R + 0.25, 0.4, 1) * rc.range(0.9, 1.15);
    const axis = V.norm(V.add(V.madd(UP, rad, rc.range(0.02, 0.2)), V.mul(tan, rc.range(-0.12, 0.12))));
    const fin = rc() < 0.3;
    let right = fin ? V.add(V.mul(rad, 0.75), V.mul(tan, rc.range(-0.7, 0.7))) : V.add(tan, V.mul(rad, rc.range(-0.35, 0.35)));
    right = V.norm(V.madd(right, axis, -V.dot(right, axis)));
    const k = rc.range(0.82, 1.12);
    const tint = [LEAF.cypress[0] * k * (1 + rc.range(-0.06, 0.06)), LEAF.cypress[1] * k, LEAF.cypress[2] * k];
    const shade = (p, t) => {
      const out = clamp(Math.hypot(p[0], p[2]) / (pr + 0.15), 0, 1);
      const ao = (0.42 + 0.58 * out) * (0.7 + 0.3 * clamp(p[1] / top, 0, 1)) * (0.85 + 0.15 * t);
      return [tint[0] * ao, tint[1] * ao, tint[2] * ao];
    };
    const normal = (p) => V.norm([p[0], 0.22 * Math.hypot(p[0], p[2]) + 0.05, p[2]]);
    b.card(base, axis, right, h, w, rc.pick(CELLS.cypress), shade, normal, { flip: rc() < 0.5, flutter: 0.02 });
  }
  const leanDir = r() * TAU;
  const lean = top * r.range(0.01, 0.045);
  b.shear((y) => {
    const k = lean * Math.pow(clamp(y / top, 0, 1), 2.2);
    return [Math.cos(leanDir) * k, Math.sin(leanDir) * k];
  });
  return b.toGeometry(0.22);
}

// Tall fan palm (Washingtonia): slim ringed trunk, a head of fan leaves on long stalks and a
// skirt of dead brown fans hanging under it.
function makePalm(seed, spec) {
  const r = rng(seed);
  const b = new TreeBuilder();
  const H = r.range(9, 13);
  const leanDir = r() * TAU;
  const lean = H * 0.08;
  const trunkAt = (t) => {
    const k = lean * Math.pow(Math.max(0, t), 1.6);
    return [Math.cos(leanDir) * k, H * t, Math.sin(leanDir) * k];
  };
  limb(
    b,
    (t) => trunkAt(t * 1.02 - 0.02),
    (t) => 0.3 * (1 - t) + 0.22 * t + 0.09 * Math.pow(1 - t, 5),
    spec.far ? 3 : spec.trunkSegs + 1,
    spec.sides,
    1,
    (t) => scale3(BARK.palm, 1 - 0.3 * t),
  );
  const top = trunkAt(1);
  const C = [top[0], top[1] + 0.2, top[2]];
  const fronds = spec.far ? 9 : spec.fronds;
  const stalks = !spec.far && spec.tris >= 300;
  for (let i = 0; i < fronds; i++) {
    const e = 1.3 - 2.0 * Math.pow((i + 0.5) / fronds, 0.85);
    const az = i * 2.4 + r.range(-0.3, 0.3);
    const d = [Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)];
    const pet = r.range(0.95, 1.35);
    const L = r.range(1.2, 1.45);
    const right = V.norm(V.cross(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : UP));
    let down = V.cross(right, d);
    if (down[1] > 0) down = V.mul(down, -1);
    if (stalks) {
      b.tube([C, V.madd(C, d, pet)], [0.04, 0.022], 3, { rep: 0.25 }, () => [0.7, 0.72, 0.42]);
    }
    const k = r.range(0.85, 1.1) * (0.78 + 0.22 * clamp(e + 0.6, 0, 1));
    const tint = scale3(LEAF.palm, k);
    const shade = (p, t) => scale3(tint, 0.62 + 0.38 * t);
    const normal = () => V.norm([d[0] * 0.6, d[1] * 0.6 + 0.7, d[2] * 0.6]);
    b.card(V.madd(C, d, pet - 0.05), d, right, L, L * 2, CELLS.fan[0], shade, normal, {
      flip: r() < 0.5,
      flutter: 0.05,
      bend: { dir: down, angle: 0.3 + clamp(0.5 - e, 0, 1) * 0.45 },
    });
  }
  const skirt = spec.far ? 5 : 9;
  for (let i = 0; i < skirt; i++) {
    const az = i * 2.4 + r.range(-0.4, 0.4);
    const rad = [Math.cos(az), 0, Math.sin(az)];
    const drop = 0.1 + r() * 1.5;
    const base = [top[0] + rad[0] * 0.15, top[1] - drop, top[2] + rad[2] * 0.15];
    const axis = V.norm([rad[0] * 0.45, -0.9, rad[2] * 0.45]);
    const right = [-rad[2], 0, rad[0]];
    const L = r.range(1.0, 1.3);
    const tint = scale3(LEAF.palm, r.range(0.7, 0.95));
    b.card(
      base,
      axis,
      right,
      L,
      L * 1.7,
      CELLS.fanDead[0],
      (p, t) => scale3(tint, 0.7 + 0.3 * t),
      () => V.norm([rad[0], 0.15, rad[2]]),
      { flip: r() < 0.5, flutter: 0.03 },
    );
  }
  return b.toGeometry(0.3);
}

// Garden shrubs: a few leafy masses on the ground. `o` picks the species look.
function makeBush(seed, spec, o) {
  const r = rng(seed);
  const b = new TreeBuilder();
  const n = o.scale;
  const lift = (o.trunk || 0) * n;
  const clouds = [];
  const count = r.int(2, 4);
  for (let i = 0; i < count; i++) {
    const a = r() * TAU;
    const d = r.range(0, 0.6) * n;
    const y = r.range(0.5, 0.8) * n;
    const rx = r.range(0.6, 0.9) * n * 0.82;
    const ry = r.range(0.55, 0.8) * n * (o.tall || 1) * 0.85;
    const rz = r.range(0.6, 0.9) * n * 0.82;
    clouds.push({ c: [Math.cos(a) * d, y + lift + (o.tall ? (o.tall - 1) * 0.3 * n : 0), Math.sin(a) * d], r: [rx, ry, rz] });
  }
  if (o.trunk) {
    b.tube(
      [
        [0, -0.2, 0],
        [0.03, lift * 0.6, 0.02],
        [0, lift + 0.5 * n, 0],
      ],
      [0.085 * n, 0.07 * n, 0.04 * n],
      spec.far ? 3 : 5,
      { rep: 0.5 },
      (i) => scale3(BARK.shrub, 1 - i * 0.2),
    );
  }
  if (spec.far) {
    // one core for the whole shrub
    const crown = crownOf(clouds);
    core(b, { c: crown.c, r: [crown.r * 0.9, (crown.y1 - crown.y0) * 0.5, crown.r * 0.9] }, 4, LEAF.bush);
  } else {
    for (const cl of clouds) core(b, cl, spec.sides <= 5 ? 4 : 6, LEAF.bush);
  }
  fillClouds(b, rng(seed * 7 + 13), clouds, spec, 95, {
    cells: o.cells,
    size: 0.78 * n * (o.card || 1),
    tall: o.cardTall || 1,
    tint: o.tint,
    flat: 0.1,
    shingle: 0.55,
    out: o.out ?? 0.55,
    up: o.up ?? 0.45,
    droop: o.droop || 0,
    under: 0.1,
    depth: [0.35, 0.8],
    flutter: 0.03,
  });
  return b.toGeometry(0.05);
}
const SHRUBS = {
  bush: { scale: 1, cells: CELLS.leaf, tint: LEAF.bush, budget: 0.4 },
  bougain: {
    scale: 0.9,
    cells: [CELLS.bougain[0], CELLS.bougain[0], CELLS.bougain[0], CELLS.leaf[0]],
    tint: LEAF.flower,
    out: 0.7,
    up: 0.35,
    droop: 0.3,
    card: 1.15,
    budget: 0.4,
  },
  oleander: { scale: 1.1, cells: CELLS.oleander, tint: LEAF.flower, out: 0.3, up: 0.85, tall: 1.25, card: 1.1, cardTall: 1.15, budget: 0.4 },
  lemon: { scale: 1.5, cells: [CELLS.lemon[0], CELLS.leaf[0]], tint: LEAF.bush, trunk: 0.3, card: 0.8, budget: 0.6 },
};

// Dry thistle: three crossed cards of straw stalks.
function makeThistle(seed) {
  const r = rng(seed);
  const b = new TreeBuilder();
  const a0 = r() * TAU;
  for (let k = 0; k < 3; k++) {
    const a = a0 + (k * Math.PI) / 3 + r.range(-0.2, 0.2);
    const right = [Math.cos(a), 0, Math.sin(a)];
    const h = r.range(0.7, 1.0);
    const axis = V.norm([r.range(-0.12, 0.12), 1, r.range(-0.12, 0.12)]);
    const tint = scale3(LEAF.straw, r.range(0.85, 1.1));
    b.card(
      [r.range(-0.05, 0.05), -0.04, r.range(-0.05, 0.05)],
      axis,
      right,
      h,
      h * 0.85,
      CELLS.thistle[k % 2],
      (p, t) => scale3(tint, 0.72 + 0.28 * t),
      (p) => V.norm([p[0] * 0.8, 1, p[2] * 0.8]),
      { flip: r() < 0.5, flutter: 0.04 },
    );
  }
  return b.toGeometry(0.04);
}

// Rocks: unchanged flat-shaded limestone lumps.
const ROCK_COLORS = [
  [0.62, 0.6, 0.55],
  [0.7, 0.68, 0.62],
  [0.55, 0.53, 0.49],
  [0.66, 0.63, 0.56],
];
const ICO1 = (() => {
  const pos = new THREE.IcosahedronGeometry(1, 1).attributes.position;
  const faces = [];
  for (let i = 0; i < pos.count; i += 3) {
    faces.push([
      [pos.getX(i), pos.getY(i), pos.getZ(i)],
      [pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1)],
      [pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2)],
    ]);
  }
  return faces;
})();
function makeRock(seed) {
  const rand = rng(seed);
  const geo = new GeoBuilder();
  const rx = rand.range(0.7, 1.1);
  const ry = rand.range(0.45, 0.7);
  const rz = rand.range(0.7, 1.1);
  const key = (v) => `${v[0].toFixed(3)},${v[1].toFixed(3)},${v[2].toFixed(3)}`;
  const jitter = new Map();
  const place = (v) => {
    const k = key(v);
    if (!jitter.has(k)) {
      jitter.set(k, 1 + (rand() - 0.5) * 2 * 0.24);
    }
    const j = jitter.get(k);
    const y = v[1] < -0.2 ? v[1] * 0.5 : v[1];
    return [v[0] * rx * j, 0.1 + y * ry * j, v[2] * rz * j];
  };
  for (const face of ICO1) {
    const c = ROCK_COLORS[Math.floor(rand() * ROCK_COLORS.length)];
    geo.setColor(c[0], c[1], c[2]);
    geo.tri(place(face[0]), place(face[1]), place(face[2]));
  }
  return geo.toGeometry();
}

const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

const CHUNK = 96;
export class InstancedSet {
  // far: optional low-triangle geometry used for distant chunks (see Vegetation.updateCulling)
  constructor(name, geometry, material, { cast = true, receive = true, far = null } = {}) {
    this.name = name;
    this.geometry = geometry;
    this.far = far;
    this.material = material;
    this.cast = cast;
    this.receive = receive;
    this.items = new Map();
    this.tints = new Map();
  }
  // tint: optional THREE.Color multiplied into this instance (per-tree hue variation)
  add(matrix, tint = null) {
    const x = matrix.elements[12];
    const z = matrix.elements[14];
    const key = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
    if (!this.items.has(key)) {
      this.items.set(key, []);
      this.tints.set(key, []);
    }
    this.items.get(key).push(matrix.clone());
    this.tints.get(key).push(tint ? tint.clone() : null);
  }
  build(group, chunks) {
    for (const [key, matrices] of this.items) {
      const mesh = new THREE.InstancedMesh(this.geometry, this.material, matrices.length);
      const tints = this.tints.get(key);
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        if (tints[i]) mesh.setColorAt(i, tints[i]);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = this.cast;
      mesh.receiveShadow = this.receive;
      mesh.computeBoundingSphere();
      mesh.name = `${this.name}:${key}`;
      mesh.userData.near = this.geometry;
      mesh.userData.far = this.far;
      group.add(mesh);
      chunks.push(mesh);
    }
  }
}

const _frustum = new THREE.Frustum();
const _projection = new THREE.Matrix4();

export class Vegetation {
  constructor(hm, mats, colliders, qualityName) {
    this.hm = hm;
    this.group = new THREE.Group();
    this.group.name = 'vegetation';
    this.chunks = [];
    const density = qualityName === 'low' ? 0.5 : qualityName === 'medium' ? 0.75 : 1;
    const tier = TIERS[qualityName] || TIERS.high;
    this.lodDist = tier.lod;
    const t0 = performance.now();
    const atlas = makeFoliageAtlas(tier.atlas, Math.min(4, mats.tex?.aniso || 4));
    const treeMat = makeTreeMaterial(atlas, mats.u, { lambert: qualityName === 'low' });
    this.atlas = atlas;
    this.material = treeMat;
    const t1 = performance.now();
    const rockMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      flatShading: true,
    });
    // one InstancedSet per shape variant: a near and a far geometry of the same tree
    const variants = (name, seeds, make, budget = 1, options = {}) =>
      seeds.map((seed) => {
        const near = make(seed, { ...tier, tris: Math.round(tier.tris * budget), limbs: true, far: false });
        const far = make(seed, {
          ...tier,
          tris: Math.round(tier.far * Math.max(budget, 0.6)),
          sides: 4,
          trunkSegs: 3,
          limbSegs: 2,
          limbSides: 3,
          limbs: tier.far >= 200,
          far: true,
        });
        return new InstancedSet(name, near, treeMat, { ...options, far });
      });
    const shrub = (name, seeds) => variants(name, seeds, (seed, spec) => makeBush(seed, spec, SHRUBS[name]), SHRUBS[name].budget);
    const kinds = {
      pine: variants('pine', [101, 102, 103, 104], makePine),
      olive: variants('olive', [201, 202, 203, 204], makeOlive),
      cypress: variants('cypress', [301, 302, 303], makeCypress, 0.8),
      palm: variants('palm', [401, 402], makePalm, 0.5),
      bush: shrub('bush', [501, 502, 503]),
      bougain: shrub('bougain', [601, 602]),
      oleander: shrub('oleander', [701, 702]),
      lemon: shrub('lemon', [801, 802]),
      thistle: [901, 902].map((seed) => new InstancedSet('thistle', makeThistle(seed), treeMat, { cast: false })),
      rock: [1, 2, 3].map((e) => new InstancedSet('rock', makeRock(1000 + e), rockMat)),
    };
    this.kinds = kinds;
    // generation cost in ms (atlas painting, tree geometry), for profiling
    this.genMs = { atlas: Math.round(t1 - t0), geometry: Math.round(performance.now() - t1) };

    // ---- placement: do not reorder or add random draws below (see the header) ----
    const rand = rng(777);
    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const scale = new THREE.Vector3();
    const position = new THREE.Vector3();
    const tint = new THREE.Color();
    const put = (kind, x, z, size = 1, sink = 0, colliderRadius = 0) => {
      const y = hm.heightAt(x, z) - sink;
      euler.set(0, rand() * Math.PI * 2, 0);
      quat.setFromEuler(euler);
      scale.set(size * rand.range(0.85, 1.15), size * rand.range(0.85, 1.15), size * rand.range(0.85, 1.15));
      position.set(x, y, z);
      matrix.compose(position, quat, scale);
      const set = rand.pick(kinds[kind]);
      if (kind === 'rock') {
        set.add(matrix);
      } else {
        // per-tree brightness / warmth, hashed from the position (no draw from the placement rng)
        const h1 = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
        const h2 = Math.sin(x * 39.346 + z * 11.135) * 24634.6345;
        const bright = 0.84 + 0.3 * (h1 - Math.floor(h1));
        const warm = h2 - Math.floor(h2);
        set.add(matrix, tint.setRGB(bright * (0.93 + 0.14 * warm), bright, bright * (1.05 - 0.15 * warm)));
      }
      if (colliderRadius) {
        colliders.circle(x, z, colliderRadius * size, y - 1, y + 3.5, {
          tag: 'tree',
          seeThrough: kind !== 'rock',
        });
      }
    };
    const free = (x, z, roadMargin = 3.5) => {
      if (hm.asphaltDist(x, z) < roadMargin || hm.pavedDist(x, z) < 1.5) {
        return false;
      }
      for (const flat of FLATS) {
        if (Math.hypot(x - flat.x, z - flat.z) < flat.r * 0.8) {
          return false;
        }
      }
      return true;
    };
    this.free = free;
    this.put = put;
    // the forest around the village
    for (let gx = -470; gx < 470; gx += 9) {
      for (let gz = -470; gz < 470; gz += 9) {
        const x = gx + rand.range(-4, 4);
        const z = gz + rand.range(-4, 4);
        if (Math.hypot(x, z) < fenceRadius(Math.atan2(z, x)) + 6) {
          continue;
        }
        const north = +(z < -120);
        const pines = clamp(noise2(x * 0.01, z * 0.01) * 0.6 + 0.35 + north * 0.45 - (x < -250 ? 0.35 : 0), 0, 1);
        if (rand() < pines * 0.8 * density && free(x, z, 2.5)) {
          put('pine', x, z, rand.range(0.85, 1.3), 0.1, 0.35);
        } else if (rand() < density * 0.12 && free(x, z, 2)) {
          put('rock', x, z, rand.range(0.5, 1.6), 0.35, 0.6);
        } else if (rand() < density * 0.25) {
          put('thistle', x, z, rand.range(0.8, 1.4));
        } else if (rand() < density * 0.08) {
          put('bush', x, z, rand.range(0.6, 1.1), 0, 0);
        }
      }
    }
    // the olive grove
    for (let gx = -460; gx < -60; gx += 7) {
      for (let gz = 260; gz < 470; gz += 7) {
        const x = gx + rand.range(-0.8, 0.8);
        const z = gz + rand.range(-0.8, 0.8);
        if (!(Math.hypot(x, z) < fenceRadius(Math.atan2(z, x)) + 8) && !(noise2(x * 0.012, z * 0.012) < -0.25)) {
          if (rand() < 0.85 && free(x, z, 3)) {
            put('olive', x, z, rand.range(0.8, 1.2), 0.1, 0.35);
          }
        }
      }
    }
    // old olives and boulders around the ruins
    for (let i = 0; i < 40; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand.range(14, 45);
      const x = PLACES.ruins.x + Math.cos(a) * d;
      const z = PLACES.ruins.z + Math.sin(a) * d;
      if (free(x, z, 2)) {
        put(rand.chance(0.5) ? 'olive' : 'rock', x, z, rand.range(0.7, 1.3), 0.2, 0.4);
      }
    }
    // a ring of pines and cypresses inside the fence
    for (let a = 0; a < Math.PI * 2; a += 0.028) {
      const d = fenceRadius(a) - 4;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (rand() < 0.55 && free(x, z, 4)) {
        put(rand.chance(0.7) ? 'pine' : 'cypress', x, z, rand.range(0.8, 1.1), 0.1, 0.35);
      }
    }
    // the village centre
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand.range(20, 95);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (free(x, z, 3.5)) {
        if (
          !(Math.hypot(x - PLACES.waterTower.x, z - PLACES.waterTower.z) < 10) &&
          !(Math.hypot(x - PLACES.court.x, z - PLACES.court.z) < 16) &&
          !(Math.hypot(x - PLACES.youthClub.x, z - PLACES.youthClub.z) < 12) &&
          !(Math.hypot(x - PLACES.grocery.x, z - PLACES.grocery.z) < 12) &&
          !(Math.hypot(x - PLACES.matnas.x, z - PLACES.matnas.z) < 14) &&
          !(Math.hypot(x - PLACES.synagogue.x, z - PLACES.synagogue.z) < 11) &&
          !(Math.hypot(x - PLACES.playground.x, z - PLACES.playground.z) < 13)
        ) {
          put(rand.pick(['pine', 'olive', 'olive', 'cypress', 'bush', 'oleander']), x, z, rand.range(0.8, 1.15), 0.1, 0.35);
        }
      }
    }
    // palms around the plaza
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const x = Math.cos(a) * 23;
      const z = Math.sin(a) * 23;
      if (free(x, z, 1.6)) {
        put('palm', x, z, rand.range(0.9, 1.1), 0.1, 0.3);
      }
    }
    // the cypress avenue
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      const cx = 196 - t * 140;
      const cz = 163 - t * 118;
      for (const side of [-1, 1]) {
        const x = cx + side * 7.5 * 0.64;
        const z = cz - side * 7.5 * 0.77;
        if (free(x, z, 2.2)) {
          put('cypress', x, z, rand.range(0.9, 1.1), 0.1, 0.3);
        }
      }
    }
  }
  plantYard(plot, info) {
    const rand = rng(plot.seed + 5);
    const cos = Math.cos(plot.rot);
    const sin = Math.sin(plot.rot);
    const toWorld = (lx, lz) => [plot.x + lx * cos + lz * sin, plot.z - lx * sin + lz * cos];
    const trees = ['olive', 'lemon', 'palm', 'cypress', 'olive', 'lemon', 'pine'];
    const count = rand.int(1, 3);
    for (let i = 0; i < count; i++) {
      const lx = rand.range(-plot.W / 2 + 2, plot.W / 2 - 2);
      const lz = rand.range(-plot.D / 2 + 1.5, info.hz - info.d / 2 - 1.2);
      if (lz > -plot.D / 2 + 0.5) {
        const [x, z] = toWorld(lx, lz);
        this.put(rand.pick(trees), x, z, rand.range(0.7, 1), 0.05, 0.3);
      }
    }
    const front = plot.D / 2 - 0.9;
    for (let lx = -plot.W / 2 + 1.2; lx < plot.W / 2 - 1; lx += rand.range(1.6, 3.2)) {
      if (rand() < 0.45) {
        const [x, z] = toWorld(lx, front);
        if (Math.hypot(x - info.door.x, z - info.door.z) < 2 || (info.hasDrive && Math.hypot(x - info.drive.x, z - info.drive.z) < 3)) {
          continue;
        }
        this.put(rand.chance(0.45) ? 'bougain' : rand.chance(0.5) ? 'oleander' : 'bush', x, z, rand.range(0.7, 1.1));
      }
    }
  }
  finish() {
    for (const sets of Object.values(this.kinds)) {
      for (const set of sets) {
        set.build(this.group, this.chunks);
      }
    }
  }
  // Hide chunks beyond the draw distance; chunks farther than lodDist draw the low-triangle trees.
  updateCulling(cameraPosition, drawDistance) {
    const limit = drawDistance + CHUNK;
    const lod = this.lodDist;
    for (const mesh of this.chunks) {
      const sphere = mesh.boundingSphere;
      const dist = sphere ? sphere.center.distanceTo(cameraPosition) - sphere.radius : 0;
      mesh.visible = dist < limit;
      const far = mesh.userData.far;
      if (far) {
        // small hysteresis so a chunk on the boundary does not flip every frame
        const wantFar = dist > (mesh.geometry === far ? lod : lod + 8);
        const geometry = wantFar ? far : mesh.userData.near;
        if (mesh.geometry !== geometry) mesh.geometry = geometry;
      }
    }
  }
  // Debug / profiling: triangles and draw calls of the vegetation inside the camera frustum, and
  // the triangle count of every variant (near / far).
  stats(camera) {
    _projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projection);
    let tris = 0;
    let calls = 0;
    let trees = 0;
    for (const mesh of this.chunks) {
      if (!mesh.visible || (mesh.boundingSphere && !_frustum.intersectsSphere(mesh.boundingSphere))) continue;
      tris += triCount(mesh.geometry) * mesh.count;
      trees += mesh.count;
      calls++;
    }
    const variants = {};
    for (const [kind, sets] of Object.entries(this.kinds)) {
      variants[kind] = sets.map((s) => `${triCount(s.geometry)}${s.far ? '/' + triCount(s.far) : ''}`).join(' ');
    }
    return { tris, calls, instances: trees, variants, genMs: this.genMs };
  }
}
