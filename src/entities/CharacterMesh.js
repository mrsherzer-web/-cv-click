/**
 * Procedural geometry, textures and materials for the cast. Character.js owns the rig and the
 * animation; this file only knows how a person is shaped.
 *
 * A character is drawn with three meshes:
 *  - the BODY: one skinned mesh (torso, limbs, hands, shoes and every garment detail) lofted from
 *    stacks of rings, coloured per vertex, bound to the joints of Character.js;
 *  - the HEAD: one rigid mesh (skull, face relief, ears) with the face photo projected from the
 *    front and blended into the skin tone per vertex;
 *  - the HAIR: one rigid mesh (scalp shell plus clumps or locks, and the temples of the glasses).
 *
 * Conventions (same as Character.js): metres, +Y up, the character faces +Z, +X is its LEFT.
 * Everything is built in the rest pose (standing, arms hanging), in root space for the body and
 * around the head joint for head and hair.
 */
import * as THREE from 'three';
import { rng, clamp, lerp, smoothstep, noise2 } from '../core/utils.js';

// ---------------------------------------------------------------------------------------------
// Per-character art direction (kept here, next to the code that reads it; unknown ids fall back
// to DEFAULT_LOOK).
//
// face: where the features sit in the 512x512 face photo, as fractions of the image —
//   cx = centre line (between the eyes), eye / mouth = height of the eye line and of the mouth
//   line measured from the TOP, roll = tilt of the head in the photo (radians, positive when the
//   character's left eye is lower in the picture).
//   cut = [uTop, vTop, uBottom, vBottom] (optional): a line in the photo beyond which (towards
//   the right of the picture, below vTop) there is no face any more — the photo is a
//   three-quarter view — so the baked skin colour is used there instead.
// headW: skull width factor. hairline: height of the front hairline above the head joint (m).
// hair: { count, size, lift, top } for the clumps (see buildHairGeometry).
// girth / belly: torso build.
// ---------------------------------------------------------------------------------------------
const DEFAULT_LOOK = {
  face: { cx: 0.5, eye: 0.345, mouth: 0.615, roll: 0 },
  headW: 1,
  hairline: 0.066,
  hair: { count: 84, size: 1, lift: 1, top: 1 },
  fringeSide: 0,
  girth: 1,
  belly: 0,
};
const LOOK = {
  yiftach: { face: { cx: 0.6, eye: 0.33, mouth: 0.66, roll: 0, cut: [0.8, 0.42, 0.63, 0.8] }, headW: 0.97, hairline: 0.06, hair: { count: 84, size: 1, lift: 1, top: 1 }, fringeSide: -1, girth: 0.97 },
  gal: { face: { cx: 0.5, eye: 0.34, mouth: 0.6, roll: 0 }, hairline: 0.058, hair: { count: 88, size: 1.08, lift: 1.25, top: 1.5 } },
  omer: { face: { cx: 0.548, eye: 0.345, mouth: 0.62, roll: 0.11 }, headW: 1.05, hairline: 0.074, hair: { count: 88, size: 1.05, lift: 1.1, top: 1.2 }, girth: 1.07, belly: 0.014 },
  yoav: { face: { cx: 0.52, eye: 0.35, mouth: 0.612, roll: -0.03 }, hairline: 0.084, hair: { count: 92, size: 0.8, lift: 0.6, top: 0.6 }, girth: 1.02 },
  dolev: { face: { cx: 0.505, eye: 0.35, mouth: 0.622, roll: 0 }, hairline: 0.068, hair: { count: 70, size: 0.95, lift: 0.9, top: 1.1 }, girth: 0.98 },
};
// Layout of the canvas face drawn by Cast.js when the photos are missing.
const FALLBACK_FACE = { cx: 0.5, eye: 0.477, mouth: 0.777, roll: 0 };

export function lookOf(def, fallbackFace = false) {
  const own = LOOK[def.id] || {};
  return {
    ...DEFAULT_LOOK,
    ...own,
    face: fallbackFace ? FALLBACK_FACE : { ...DEFAULT_LOOK.face, ...(own.face || {}) },
    hair: { ...DEFAULT_LOOK.hair, ...(own.hair || {}) },
  };
}

// ---------------------------------------------------------------------------------------------
// Rig layout shared by Character.js (joint pivots) and the body builder (where the flesh goes).
// Offsets are relative to the parent joint, exactly as the joints are parented.
// ---------------------------------------------------------------------------------------------
export function rigLayout(def) {
  // Body height scales the legs (and with them the hip height); torso and arms are fixed.
  const hs = (def.height || 1.78) / 1.78;
  return {
    hs,
    hipY: 0.95 * hs, // hips joint above the feet
    spineY: 0.07, // spine above hips (the waist: the whole upper body bends here)
    chestY: 0.42, // chest above spine (shoulder girdle)
    neck: [0, 0.06, 0.005], // above chest
    head: [0, 0.15, 0.014], // above neck: the centre of the head
    breath: [0, 0.27, 0], // above spine: helper bone that pushes the chest out when breathing
    shoulderX: 0.195,
    shoulderY: -0.015, // relative to the chest joint: the arm pivots a little below the shoulder line
    upperArm: 0.3,
    forearm: 0.27,
    // The hand is modelled relaxed, its palm turned this far (radians, about the forearm) from
    // facing straight ahead towards the thigh; Character.js turns the palm joint back by the same
    // amount when the hand holds something.
    palmTurn: 1.35,
    hipX: 0.095,
    hipDrop: 0.05, // hip joints below the hips joint
    thigh: 0.44 * hs,
    shin: 0.395 * hs,
    foot: 0.065 * hs, // ankle joint above the sole
    toe: 0.19, // sole length in front of the ankle
    heel: 0.075, // and behind it
  };
}

// Bone order of the body skeleton (Character.js builds the bones in this order).
export const BONE = {
  hips: 0,
  spine: 1,
  chest: 2,
  neck: 3,
  head: 4,
  sh: [5, 9],
  el: [6, 10],
  hand: [7, 11],
  palm: [8, 12],
  th: [13, 16],
  kn: [14, 17],
  an: [15, 18],
  breath: 19,
  count: 20,
};

// ---------------------------------------------------------------------------------------------
// Small maths helpers
// ---------------------------------------------------------------------------------------------
const TAU = Math.PI * 2;
const lin = (hex) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sgnpow = (v, e) => (v < 0 ? -Math.pow(-v, e) : Math.pow(v, e));
const gauss = (x, x0, sigma) => Math.exp(-(((x - x0) / sigma) ** 2));

/**
 * Smooth interpolation through table rows [t, a, b, ...] (t ascending); returns t -> [a, b, ...].
 * Catmull-Rom with one-sided tangents at the ends, clamped outside the table.
 */
function curve(rows) {
  const n = rows.length;
  const k = rows[0].length;
  return (t) => {
    let i = 0;
    while (i < n - 2 && t > rows[i + 1][0]) i++;
    const r0 = rows[Math.max(0, i - 1)];
    const r1 = rows[i];
    const r2 = rows[i + 1];
    const r3 = rows[Math.min(n - 1, i + 2)];
    const h = r2[0] - r1[0];
    const u = clamp((t - r1[0]) / h, 0, 1);
    const u2 = u * u;
    const u3 = u2 * u;
    const out = new Array(k - 1);
    for (let c = 1; c < k; c++) {
      const m1 = ((r2[c] - r0[c]) / (r2[0] - r0[0])) * h;
      const m2 = ((r3[c] - r1[c]) / (r3[0] - r1[0])) * h;
      out[c - 1] = (2 * u3 - 3 * u2 + 1) * r1[c] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * r2[c] + (u3 - u2) * m2;
    }
    return out;
  };
}

/**
 * Closed horizontal ring of `count` points (flat xyz array). The angle starts at the back (-Z)
 * and runs through +X (the character's left) to the front, so a UV seam ends up on the back.
 * `n` is the superellipse exponent (2 = ellipse, larger = boxier); `tilt` shears the ring in Y
 * along Z (positive lifts the front).
 */
function ring(cx, cy, cz, rx, rz, count, n = 2, tilt = 0) {
  const p = new Array(count * 3);
  const e = 2 / n;
  for (let j = 0; j < count; j++) {
    const a = (j / count) * TAU;
    const z = -rz * sgnpow(Math.cos(a), e);
    p[j * 3] = cx + rx * sgnpow(Math.sin(a), e);
    p[j * 3 + 1] = cy + tilt * z;
    p[j * 3 + 2] = cz + z;
  }
  return p;
}

/**
 * Rings of `sides` points swept along a polyline (each ring is perpendicular to the path).
 * radius(k) -> [ru, rv]: half extents along the two frame axes; with the default `ref` and a
 * path that runs down -Y, ru is the extent along Z and rv the extent along X.
 */
function sweep(path, radius, sides, ref = [1, 0, 0]) {
  const rings = [];
  for (let k = 0; k < path.length; k++) {
    const a = path[Math.max(0, k - 1)];
    const b = path[Math.min(path.length - 1, k + 1)];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    let tz = b[2] - a[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    // u = t x ref, v = t x u
    let ux = ty * ref[2] - tz * ref[1];
    let uy = tz * ref[0] - tx * ref[2];
    let uz = tx * ref[1] - ty * ref[0];
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul;
    uy /= ul;
    uz /= ul;
    const vx = ty * uz - tz * uy;
    const vy = tz * ux - tx * uz;
    const vz = tx * uy - ty * ux;
    const [ru, rv] = radius(k);
    const p = new Array(sides * 3);
    for (let j = 0; j < sides; j++) {
      const ang = (j / sides) * TAU;
      const cu = Math.cos(ang) * ru;
      const cv = Math.sin(ang) * rv;
      p[j * 3] = path[k][0] + ux * cu + vx * cv;
      p[j * 3 + 1] = path[k][1] + uy * cu + vy * cv;
      p[j * 3 + 2] = path[k][2] + uz * cu + vz * cv;
    }
    rings.push(p);
  }
  return rings;
}

// ---------------------------------------------------------------------------------------------
// Mesh builder: accumulates vertices with colour, UV, surface parameters and (for the body) two
// bone influences, and knows how to skin stacks of rings ("lofts") and open grids ("patches").
// ---------------------------------------------------------------------------------------------
// Surface parameters per vertex: [fabric normal-map strength, roughness, metalness].
const SURF = {
  skin: [0, 0.62, 0],
  cloth: [1, 0.92, 0],
  knit: [1.35, 0.96, 0],
  denim: [0.8, 0.88, 0],
  rubber: [0.15, 0.78, 0],
  shoe: [0.3, 0.6, 0],
  leather: [0.2, 0.45, 0],
  metal: [0, 0.3, 0.9],
  plastic: [0, 0.4, 0.1],
};

class MeshBuilder {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.uv = [];
    this.surf = [];
    this.bi = [];
    this.bw = [];
    // Index lists per material group (group 1 is the textured sock).
    this.idx = [[], []];
    // Slight per-vertex tone variation for cloth (multiplier amplitude).
    this.mottle = 0.07;
  }
  get count() {
    return this.pos.length / 3;
  }
  // bones: [boneA, boneB, weightOfB]
  vert(px, py, pz, nx, ny, nz, color, ao, u, v, surf, bones) {
    let k = ao;
    if (surf[0] > 0.5) {
      // Low-frequency mottling, as worn cloth is never one flat colour.
      k *= 1 + this.mottle * noise2(px * 11 + pz * 7, py * 11 - pz * 5);
    }
    this.pos.push(px, py, pz);
    this.nor.push(nx, ny, nz);
    this.col.push(color[0] * k, color[1] * k, color[2] * k);
    this.uv.push(u, v);
    this.surf.push(surf[0], surf[1], surf[2]);
    const wb = bones[2];
    this.bi.push(bones[0], bones[1], 0, 0);
    this.bw.push(1 - wb, wb, 0, 0);
    return this.count - 1;
  }
  // Adds triangle a-b-c, flipped if needed so that it faces along (nx, ny, nz).
  tri(a, b, c, nx, ny, nz, group = 0) {
    const P = this.pos;
    const ax = P[a * 3];
    const ay = P[a * 3 + 1];
    const az = P[a * 3 + 2];
    const e1x = P[b * 3] - ax;
    const e1y = P[b * 3 + 1] - ay;
    const e1z = P[b * 3 + 2] - az;
    const e2x = P[c * 3] - ax;
    const e2y = P[c * 3 + 1] - ay;
    const e2z = P[c * 3 + 2] - az;
    const fx = e1y * e2z - e1z * e2y;
    const fy = e1z * e2x - e1x * e2z;
    const fz = e1x * e2y - e1y * e2x;
    if (fx * fx + fy * fy + fz * fz < 1e-18) return;
    if (fx * nx + fy * ny + fz * nz >= 0) this.idx[group].push(a, b, c);
    else this.idx[group].push(a, c, b);
  }
  quad(a, b, c, d, group = 0) {
    const N = this.nor;
    const nx = N[a * 3] + N[b * 3] + N[c * 3] + N[d * 3];
    const ny = N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1] + N[d * 3 + 1];
    const nz = N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2] + N[d * 3 + 2];
    this.tri(a, b, d, nx, ny, nz, group);
    this.tri(b, c, d, nx, ny, nz, group);
  }

  /**
   * Skins a stack of closed rings into a tube.
   *
   * rings[i] = {
   *   p:     flat xyz array of M points (every ring of one loft has the same M),
   *   color: [r, g, b] linear, or (j, x, y, z) => [r, g, b],
   *   ao:    brightness multiplier, number or (j, x, y, z) => number (baked occlusion),
   *   surf:  SURF entry,
   *   bones: [a, b, wB] or (j, x, y, z) => [a, b, wB],
   * }
   * opts: capStart / capEnd close an end with a fan (a number bulges the centre outwards by that
   * distance), flat = [nx, ny, nz] forces one normal (for hems seen edge-on), skip(i, j) omits
   * quads, uRep = fabric texture repeats around the tube, group = material group.
   *
   * Normals come from the ring grid itself, so neighbouring rings shade smoothly; start a new
   * loft wherever a crease or a colour step is wanted (hems, cuffs).
   */
  loft(rings, { capStart = false, capEnd = false, flat = null, skip = null, uRep = 1, group = 0, uvFn = null } = {}) {
    const M = rings[0].p.length / 3;
    const R = rings.length;
    const base = this.count;
    const cen = rings.map((r) => {
      let x = 0;
      let y = 0;
      let z = 0;
      for (let j = 0; j < M; j++) {
        x += r.p[j * 3];
        y += r.p[j * 3 + 1];
        z += r.p[j * 3 + 2];
      }
      return [x / M, y / M, z / M];
    });
    let along = 0;
    for (let i = 0; i < R; i++) {
      const r = rings[i];
      const p = r.p;
      const up = rings[Math.min(R - 1, i + 1)].p;
      const dn = rings[Math.max(0, i - 1)].p;
      if (i > 0) along += Math.hypot(cen[i][0] - cen[i - 1][0], cen[i][1] - cen[i - 1][1], cen[i][2] - cen[i - 1][2]);
      for (let j = 0; j <= M; j++) {
        const jj = j % M;
        const ja = (jj + 1) % M;
        const jb = (jj + M - 1) % M;
        const px = p[jj * 3];
        const py = p[jj * 3 + 1];
        const pz = p[jj * 3 + 2];
        let nx;
        let ny;
        let nz;
        if (flat) {
          [nx, ny, nz] = flat;
        } else {
          const ux = p[ja * 3] - p[jb * 3];
          const uy = p[ja * 3 + 1] - p[jb * 3 + 1];
          const uz = p[ja * 3 + 2] - p[jb * 3 + 2];
          const vx = up[jj * 3] - dn[jj * 3];
          const vy = up[jj * 3 + 1] - dn[jj * 3 + 1];
          const vz = up[jj * 3 + 2] - dn[jj * 3 + 2];
          nx = uy * vz - uz * vy;
          ny = uz * vx - ux * vz;
          nz = ux * vy - uy * vx;
          const ox = px - cen[i][0];
          const oy = py - cen[i][1];
          const oz = pz - cen[i][2];
          let l = Math.hypot(nx, ny, nz);
          if (l < 1e-10) {
            nx = ox;
            ny = oy;
            nz = oz;
            l = Math.hypot(nx, ny, nz) || 1;
          }
          // Point away from the ring centre.
          if (nx * ox + ny * oy + nz * oz < 0) l = -l;
          nx /= l;
          ny /= l;
          nz /= l;
        }
        const color = typeof r.color === 'function' ? r.color(jj, px, py, pz) : r.color;
        const ao = typeof r.ao === 'function' ? r.ao(jj, px, py, pz) : (r.ao ?? 1);
        const bones = typeof r.bones === 'function' ? r.bones(jj, px, py, pz) : r.bones;
        let u = (j / M) * uRep;
        let v = along * 4;
        if (uvFn) [u, v] = uvFn(i, j, M);
        this.vert(px, py, pz, nx, ny, nz, color, ao, u, v, r.surf, bones);
      }
    }
    const W = M + 1;
    for (let i = 0; i < R - 1; i++) {
      for (let j = 0; j < M; j++) {
        if (skip && skip(i, j)) continue;
        const a = base + i * W + j;
        this.quad(a, a + 1, a + W + 1, a + W, group);
      }
    }
    const cap = (i, other, bulge) => {
      const r = rings[i];
      let ax = cen[i][0] - cen[other][0];
      let ay = cen[i][1] - cen[other][1];
      let az = cen[i][2] - cen[other][2];
      const l = Math.hypot(ax, ay, az) || 1;
      ax /= l;
      ay /= l;
      az /= l;
      const d = typeof bulge === 'number' ? bulge : 0;
      const cx = cen[i][0] + ax * d;
      const cy = cen[i][1] + ay * d;
      const cz = cen[i][2] + az * d;
      const color = typeof r.color === 'function' ? r.color(0, cx, cy, cz) : r.color;
      const ao = typeof r.ao === 'function' ? r.ao(0, cx, cy, cz) : (r.ao ?? 1);
      const bones = typeof r.bones === 'function' ? r.bones(0, cx, cy, cz) : r.bones;
      const c = this.vert(cx, cy, cz, ax, ay, az, color, ao, 0.5, along * 4, r.surf, bones);
      for (let j = 0; j < M; j++) this.tri(c, base + i * W + j, base + i * W + j + 1, ax, ay, az, group);
    };
    if (capStart !== false) cap(0, 1, capStart);
    if (capEnd !== false) cap(R - 1, R - 2, capEnd);
  }

  /**
   * Open grid of points lying on a surface (prints, pockets, straps). rows[r][c] = [x, y, z];
   * `toward` is a rough outward direction used to orient the normals; colour / ao / bones as in
   * loft but called with (r, c, x, y, z).
   */
  patch(rows, { color, ao = 1, surf, bones, toward = [0, 0, 1] }) {
    const R = rows.length;
    const C = rows[0].length;
    const base = this.count;
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const p = rows[r][c];
        const a = rows[r][Math.max(0, c - 1)];
        const b = rows[r][Math.min(C - 1, c + 1)];
        const d = rows[Math.max(0, r - 1)][c];
        const e = rows[Math.min(R - 1, r + 1)][c];
        let nx = (b[1] - a[1]) * (e[2] - d[2]) - (b[2] - a[2]) * (e[1] - d[1]);
        let ny = (b[2] - a[2]) * (e[0] - d[0]) - (b[0] - a[0]) * (e[2] - d[2]);
        let nz = (b[0] - a[0]) * (e[1] - d[1]) - (b[1] - a[1]) * (e[0] - d[0]);
        let l = Math.hypot(nx, ny, nz);
        if (l < 1e-12) {
          [nx, ny, nz] = toward;
          l = 1;
        }
        if (nx * toward[0] + ny * toward[1] + nz * toward[2] < 0) l = -l;
        const col = typeof color === 'function' ? color(r, c, p[0], p[1], p[2]) : color;
        const k = typeof ao === 'function' ? ao(r, c, p[0], p[1], p[2]) : ao;
        const bn = typeof bones === 'function' ? bones(r, c, p[0], p[1], p[2]) : bones;
        this.vert(p[0], p[1], p[2], nx / l, ny / l, nz / l, col, k, c / (C - 1), r / (R - 1), surf, bn);
      }
    }
    for (let r = 0; r < R - 1; r++) {
      for (let c = 0; c < C - 1; c++) {
        const a = base + r * C + c;
        this.quad(a, a + 1, a + C + 1, a + C);
      }
    }
  }

  toGeometry(skinned) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aSurf', new THREE.Float32BufferAttribute(this.surf, 3));
    if (skinned) {
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.bi, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.bw, 4));
    }
    const index = this.idx[0].concat(this.idx[1]);
    g.setIndex(index);
    if (this.idx[1].length) {
      g.addGroup(0, this.idx[0].length, 0);
      g.addGroup(this.idx[0].length, this.idx[1].length, 1);
    }
    return g;
  }
}

// ---------------------------------------------------------------------------------------------
// BODY
// ---------------------------------------------------------------------------------------------
// Bare torso cross-sections for a 1.78 m man with the hips joint at 0.95 m:
// [height, half width, half depth, centre z, superellipse exponent].
const TORSO = curve([
  [0.835, 0.105, 0.085, -0.006, 2.2],
  [0.875, 0.155, 0.104, -0.01, 2.3],
  [0.92, 0.168, 0.11, -0.01, 2.4], // hips
  [0.98, 0.158, 0.103, -0.004, 2.4],
  [1.05, 0.142, 0.096, 0, 2.4], // waist
  [1.13, 0.143, 0.098, 0.002, 2.4],
  [1.22, 0.152, 0.106, 0.004, 2.5],
  [1.31, 0.163, 0.116, 0.006, 2.5], // chest
  [1.385, 0.17, 0.114, 0.003, 2.5], // armpits
  [1.435, 0.183, 0.098, -0.002, 2.4], // shoulder line
  [1.468, 0.15, 0.084, -0.006, 2.2], // trapezius
  [1.497, 0.1, 0.072, -0.004, 2.1],
  [1.52, 0.066, 0.064, -0.002, 2],
]);
// Arm radii by distance below the shoulder joint: [d, half width, half depth, centre z].
const ARM = curve([
  [0, 0.054, 0.056, 0],
  [0.05, 0.054, 0.058, 0],
  [0.14, 0.048, 0.052, 0.002],
  [0.24, 0.041, 0.043, 0],
  [0.3, 0.0405, 0.043, -0.003], // elbow
  [0.35, 0.043, 0.044, 0.001],
  [0.42, 0.04, 0.04, 0],
  [0.5, 0.031, 0.03, 0],
  [0.555, 0.0265, 0.0245, 0], // wrist
  [0.59, 0.026, 0.023, 0],
]);
// Leg radii by normalised position: 0..1 down the thigh, 1..2 down the shin.
const LEG = curve([
  [0, 0.079, 0.086, 0],
  [0.14, 0.079, 0.085, 0],
  [0.45, 0.076, 0.079, 0],
  [0.78, 0.063, 0.065, 0.002],
  [1, 0.055, 0.058, 0.004], // knee
  [1.15, 0.05, 0.052, 0],
  [1.36, 0.051, 0.055, -0.008], // calf
  [1.62, 0.043, 0.045, -0.004],
  [1.85, 0.034, 0.036, 0],
  [2, 0.031, 0.033, 0], // ankle
  [2.1, 0.031, 0.033, 0],
]);

const bodyCache = new Map();

/**
 * Builds (or returns the cached) skinned body of a cast member.
 * Returns { geometry, chestPatch(x0, x1, y0, y1), forearmPatch(), hasSockGroup }.
 */
export function buildBody(def, low = false) {
  const key = `${def.id}|${low ? 1 : 0}`;
  if (bodyCache.has(key)) return bodyCache.get(key);
  const look = lookOf(def);
  const B = new MeshBuilder();
  const L = rigLayout(def);
  const H = L.hipY;
  const dH = H - 0.95; // torso tables are written for a hips joint at 0.95
  const segT = low ? 12 : 20;
  const segA = low ? 7 : 10;
  const segL = low ? 8 : 12;

  const skin = lin(def.skin);
  const shirt = lin(def.shirt);
  const pants = lin(def.pants);
  const shoeCol = lin(def.shoes);
  const kitty = def.socks === 'kitty';
  const sockCol = lin(kitty || !def.socks ? '#f4f4f4' : def.socks);
  const style = def.tank ? 'tank' : def.hood ? 'hood' : def.buttoned ? 'shirt' : 'tee';
  const shirtSurf = style === 'hood' ? SURF.knit : SURF.cloth;
  const pantsSurf = SURF.denim;

  // --- Torso -----------------------------------------------------------------------------------
  const bodyAt = (y) => {
    const [rx, rz, cz, n] = TORSO(y);
    const g = 1 + (look.girth - 1) * smoothstep(1.44, 1.36, y);
    const belly = look.belly * gauss(y, 1.08, 0.1);
    return { rx: rx * g, rz: rz * g + belly * 0.5, cz: cz + belly * 0.5, n };
  };
  // How the shirt hangs: `ease` is the gap to the body, `drape` keeps the cloth from following the
  // waist (a T-shirt falls straight from the chest, a tank top hugs).
  const fit = { tee: { ease: 0.01, drape: 0.955 }, hood: { ease: 0.02, drape: 0.985 }, shirt: { ease: 0.008, drape: 0.9 }, tank: { ease: 0.004, drape: 0 } }[style];
  const chest = bodyAt(1.31);
  // Half width of the legs at the hip joints (thigh radius plus the trouser cloth), with some air.
  const HIP_CLEAR = L.hipX + LEG(0)[0] + 0.008 + 0.007;
  const shirtAt = (y, extra = 0) => {
    const b = bodyAt(y);
    let rx = b.rx + fit.ease + extra;
    let rz = b.rz + fit.ease + extra;
    if (y < 1.31) {
      rx = Math.max(rx, (chest.rx + fit.ease) * fit.drape + extra);
      rz = Math.max(rz, (chest.rz + fit.ease) * fit.drape * 0.97 + extra);
    }
    // Below the waist the cloth hangs over the top of the thighs (wider than the pelvis section).
    if (y < 0.97) rx = Math.max(rx, lerp(HIP_CLEAR, HIP_CLEAR - 0.013, smoothstep(0.9, 0.96, y)) + extra);
    return { rx, rz, cz: b.cz, n: b.n };
  };
  // Front / back surface of an elliptical section at lateral position x.
  const sectionZ = (s, x, back = false) => {
    const t = Math.min(0.999, Math.abs(x) / s.rx);
    const d = s.rz * Math.pow(1 - Math.pow(t, s.n), 1 / s.n);
    return back ? s.cz - d : s.cz + d;
  };
  const shirtFrontZ = (y, x) => sectionZ(shirtAt(y), x);
  const torsoBones = (y) => (y < 1.39 ? [BONE.hips, BONE.spine, smoothstep(0.97, 1.1, y)] : [BONE.spine, BONE.chest, smoothstep(1.39, 1.44, y)]);
  // Bones for a torso ring: the front of the chest also follows the breath bone.
  const torsoRingBones = (y, s) => {
    if (y < 1.1 || y > 1.39) return torsoBones(y);
    const k = 0.55 * gauss(y, 1.29, 0.1);
    return (j, px, py, pz) => {
      const f = Math.max(0, (pz - s.cz) / s.rz);
      return [BONE.spine, BONE.breath, k * f * Math.sqrt(f)];
    };
  };
  // The same for a point lying on the bare body (straps), so it breathes with the skin under it.
  const bodyPointBones = (y, pz) => {
    if (y < 1.1 || y > 1.39) return torsoBones(y);
    const s = bodyAt(y);
    const f = Math.max(0, (pz - s.cz) / s.rz);
    return [BONE.spine, BONE.breath, 0.55 * gauss(y, 1.29, 0.1) * f * Math.sqrt(f)];
  };
  // Darker flanks where the hanging arms shade the torso.
  const flankAo = (y, s) => {
    const k = 0.22 * smoothstep(1.02, 1.25, y) * smoothstep(1.46, 1.4, y);
    return k < 0.01 ? 1 : (j, px) => 1 - k * smoothstep(0.75, 1, Math.abs(px) / s.rx);
  };
  const torsoRing = (y, s, color, surf, tilt = 0, ao = null) => ({
    p: ring(0, y + dH, s.cz, s.rx, s.rz, segT, s.n, tilt),
    color,
    surf,
    bones: torsoRingBones(y, s),
    ao: ao ?? flankAo(y, s),
  });
  const uT = 4; // fabric repeats around the torso

  // Pelvis (trousers / shorts), closed between the legs.
  const pantsAt = (y) => {
    const b = bodyAt(y);
    return { rx: b.rx + 0.006, rz: b.rz + 0.006, cz: b.cz, n: b.n };
  };
  const tucked = style === 'shirt';
  {
    const ys = tucked ? [0.835, 0.875, 0.92, 0.955, 0.975] : [0.835, 0.875, 0.92, 0.96];
    B.loft(
      ys.map((y) => torsoRing(y, pantsAt(y), pants, pantsSurf)),
      { capStart: 0.03, uRep: uT },
    );
  }
  if (tucked) {
    // Belt over the waistband, with a buckle.
    const belt = lin('#17120f');
    const beltAt = (y, extra) => {
      const b = pantsAt(y);
      return { rx: b.rx + extra, rz: b.rz + extra, cz: b.cz, n: b.n };
    };
    B.loft(
      [
        [0.972, 0.001],
        [0.976, 0.005],
        [1.004, 0.005],
        [1.008, -0.004],
      ].map(([y, extra]) => torsoRing(y, beltAt(y, extra), belt, SURF.leather, 0, 1)),
      { uRep: uT },
    );
    const zb = sectionZ(beltAt(0.99, 0.005), 0) + 0.003;
    B.patch(
      [
        [
          [-0.017, 0.976 + dH, zb],
          [0.017, 0.976 + dH, zb],
        ],
        [
          [-0.017, 1.004 + dH, zb],
          [0.017, 1.004 + dH, zb],
        ],
      ],
      { color: lin('#b9b4a8'), surf: SURF.metal, bones: [BONE.hips, BONE.spine, 0.1] },
    );
  }

  // Shirt body. The hem is a separate dark ring facing down, so the opening reads as depth.
  const hemY = style === 'hood' ? 0.885 : tucked ? 1.004 : 0.895;
  if (!tucked) {
    const outer = shirtAt(hemY, style === 'hood' ? -0.006 : 0);
    const inner = { ...outer, rx: outer.rx - 0.014, rz: outer.rz - 0.014 };
    B.loft([torsoRing(hemY, outer, mul(shirt, 0.35), shirtSurf, 0, 1), torsoRing(hemY, inner, mul(shirt, 0.2), shirtSurf, 0, 1)], { flat: [0, -1, 0], uRep: uT });
  }
  const shirtRings = [];
  if (style === 'hood') {
    // Ribbed hem band that pulls the hoodie in.
    shirtRings.push(torsoRing(0.885, shirtAt(0.885, -0.006), mul(shirt, 0.82), shirtSurf));
    shirtRings.push(torsoRing(0.92, shirtAt(0.92, -0.005), mul(shirt, 0.82), shirtSurf));
    shirtRings.push(torsoRing(0.935, shirtAt(0.935, 0.004), shirt, shirtSurf));
  } else if (tucked) {
    shirtRings.push(torsoRing(1.004, shirtAt(1.004, -0.004), shirt, shirtSurf));
    shirtRings.push(torsoRing(1.03, shirtAt(1.03, 0.006), shirt, shirtSurf)); // blouses over the belt
  } else {
    shirtRings.push(torsoRing(hemY, shirtAt(hemY), shirt, shirtSurf));
    shirtRings.push(torsoRing(0.94, shirtAt(0.94), shirt, shirtSurf));
  }
  const topCloth = style === 'tank' ? 1.33 : 1.497;
  for (const y of low ? [1.0, 1.13, 1.31, 1.385, 1.435, 1.468, 1.497] : [1.0, 1.06, 1.13, 1.22, 1.31, 1.385, 1.435, 1.468, 1.497]) {
    if (y > shirtRings[shirtRings.length - 1].p[1] - dH + 0.02 && y <= topCloth) shirtRings.push(torsoRing(y, shirtAt(y), shirt, shirtSurf, y > 1.48 ? -0.1 : 0));
  }
  if (style === 'tank') {
    // Scooped top edge: lower at the front, higher at the back.
    shirtRings.push(torsoRing(1.365, shirtAt(1.365), shirt, shirtSurf, -0.25));
    B.loft(shirtRings, { uRep: uT });
    // Bare shoulders and upper chest.
    B.loft(
      [1.31, 1.385, 1.435, 1.468, 1.497, 1.522].map((y) => torsoRing(y, bodyAt(y), skin, SURF.skin)),
      { uRep: uT },
    );
    // Shoulder straps: strips that climb the chest, cross the trapezius and run down the back.
    for (const s of [1, -1]) {
      const strapRow = (y, back) => {
        const b = bodyAt(y);
        const xo = Math.min(0.105, b.rx * 0.9);
        // (clear of the root of the neck)
        const xi = Math.min(0.066, b.rx * 0.66);
        const off = back ? -0.004 : 0.004;
        return [
          [s * xi, y + dH + 0.002, sectionZ(b, xi, back) + off],
          [s * xo, y + dH + 0.002, sectionZ(b, xo, back) + off],
        ];
      };
      const rows = [1.33, 1.385, 1.435, 1.468, 1.497].map((y) => strapRow(y, false));
      rows.push([
        [s * 0.066, 1.522 + dH, -0.003],
        [s * 0.088, 1.511 + dH, -0.004],
      ]);
      for (const y of [1.497, 1.468, 1.435, 1.39]) rows.push(strapRow(y, true));
      B.patch(rows, { color: shirt, surf: shirtSurf, bones: (r, c, x, y, z) => bodyPointBones(y - dH, z), toward: [0, 1, 0], ao: 1 });
    }
  } else {
    // Neckline ring (lower at the front).
    const neckRx = style === 'hood' ? 0.08 : style === 'shirt' ? 0.07 : 0.074;
    const neckline = { rx: neckRx, rz: neckRx - 0.004, cz: -0.002, n: 2 };
    const neckTilt = style === 'shirt' ? -0.3 : -0.22;
    shirtRings.push(torsoRing(1.512, neckline, shirt, shirtSurf, neckTilt));
    B.loft(shirtRings, { uRep: uT });
    if (style === 'tee') {
      // Ribbed crew collar.
      const rib = mul(shirt, 0.8);
      B.loft(
        [
          [1.508, 0.003],
          [1.516, 0.0005],
          [1.515, -0.007],
        ].map(([y, extra]) => torsoRing(y, { ...neckline, rx: neckline.rx + extra, rz: neckline.rz + extra }, rib, shirtSurf, neckTilt, 1)),
        { uRep: 2 },
      );
    }
  }

  if (style === 'shirt') {
    // Open collar: a band folded down around the neck, longer towards its points, with a gap
    // at the throat; below it a V of skin, the button placket and the buttons.
    const M = 18;
    const fold = ring(0, 1.538 + dH, 0.002, 0.063, 0.062, M, 2, -0.3);
    const edge = ring(0, 1.538 + dH, 0.002, 0.092, 0.086, M, 2, -0.3);
    for (let j = 0; j < M; j++) {
      const a = (j / M) * TAU;
      const front = Math.max(0, -Math.cos(a));
      edge[j * 3 + 1] -= 0.03 + 0.03 * front * front * front;
      edge[j * 3] *= 1 + 0.12 * front * front;
    }
    const collarBones = [BONE.spine, BONE.chest, 1];
    B.loft(
      [
        { p: edge, color: shirt, surf: shirtSurf, bones: collarBones, ao: 0.97 },
        { p: fold, color: shirt, surf: shirtSurf, bones: collarBones, ao: 1 },
      ],
      { skip: (i, j) => j === M / 2 - 1 || j === M / 2, uRep: 2 },
    );
    const vRow = (y, half) => {
      const xs = [-half, 0, half];
      return xs.map((x) => [x, y + dH, shirtFrontZ(y, x) + 0.0025]);
    };
    B.patch([vRow(1.405, 0.002), vRow(1.45, 0.016), vRow(1.492, 0.03)], { color: skin, surf: SURF.skin, bones: (r, c, x, y) => torsoBones(y - dH), ao: 0.9 });
    const placketYs = [1.012, 1.08, 1.16, 1.24, 1.32, 1.4];
    B.patch(
      placketYs.map((y) => [-0.013, 0.013].map((x) => [x, y + dH, shirtFrontZ(y, x) + 0.002])),
      { color: mul(shirt, 0.9), surf: shirtSurf, bones: (r, c, x, y) => torsoBones(y - dH) },
    );
    for (const y of [1.05, 1.13, 1.21, 1.29, 1.365]) {
      const z = shirtFrontZ(y, 0) + 0.0045;
      B.patch(
        [
          [
            [-0.0055, y - 0.0055 + dH, z],
            [0.0055, y - 0.0055 + dH, z],
          ],
          [
            [-0.0055, y + 0.0055 + dH, z],
            [0.0055, y + 0.0055 + dH, z],
          ],
        ],
        { color: mul(shirt, 0.55), surf: SURF.plastic, bones: torsoBones(y) },
      );
    }
  }

  if (style === 'hood') {
    // Hood resting behind the neck: a crescent that is fat at the back and thins out towards the
    // throat. Its inner face shows the lining colour.
    const lining = lin(def.hood);
    const K = low ? 9 : 14;
    const sides = low ? 6 : 8;
    const spread = 2.72;
    const path = [];
    const bulk = [];
    for (let k = 0; k <= K; k++) {
      const a = -spread + (2 * spread * k) / K;
      const b = Math.pow(Math.cos(a / 2), 2);
      bulk.push(b);
      const rr = 0.016 + 0.04 * b;
      const rad = 1 + (0.45 * rr) / 0.085;
      path.push([0.084 * rad * Math.sin(a), 1.512 + dH - 0.045 * b + 0.012 * Math.sin(Math.abs(a)), -0.012 - 0.088 * rad * Math.cos(a)]);
    }
    const rings = sweep(path, (k) => [0.02 + 0.05 * bulk[k], 0.016 + 0.04 * bulk[k]], sides, [0, 1, 0]);
    B.loft(
      rings.map((p, k) => ({
        p,
        // Vertices that face the neck (towards the axis) and upwards are lining.
        color: (j, x, y, z) => {
          const c = path[k];
          const inward = -((x - c[0]) * c[0] + (z - c[2]) * (c[2] + 0.012)) / (Math.hypot(c[0], c[2] + 0.012) || 1);
          return inward > 0.004 && y > c[1] - 0.012 ? lining : shirt;
        },
        ao: (j, x, y) => (y < path[k][1] - 0.01 ? 0.75 : 1),
        surf: shirtSurf,
        bones: [BONE.spine, BONE.chest, 1],
      })),
      { capStart: 0.008, capEnd: 0.008, uRep: 1 },
    );
    // Drawstrings.
    const white = lin('#ecebe6');
    for (const s of [1, -1]) {
      const x = s * 0.034;
      const ys = [1.47, 1.42, 1.36, 1.3 - (s > 0 ? 0 : 0.025)];
      B.patch(
        ys.map((y) => [x - 0.0035, x + 0.0035].map((xx) => [xx, y + dH, shirtFrontZ(y, xx) + 0.004])),
        { color: white, surf: SURF.cloth, bones: (r, c, px, y) => [BONE.spine, BONE.breath, 0.3] },
      );
    }
    // Kangaroo pocket: a raised panel with shadowed side openings.
    const pocketRows = [0.955, 1.0, 1.05, 1.1].map((y, r) => {
      const half = lerp(0.118, 0.085, r / 3);
      const row = [];
      for (let c = 0; c <= 6; c++) {
        const x = lerp(-half, half, c / 6);
        row.push([x, y + dH, shirtFrontZ(y, x) + 0.007]);
      }
      return row;
    });
    B.patch(pocketRows, {
      color: mul(shirt, 0.93),
      surf: shirtSurf,
      bones: (r, c, x, y) => torsoBones(y - dH),
      ao: (r, c) => (c === 0 || c === 6 ? 0.45 : r === 3 ? 0.8 : 1),
    });
  }

  if (def.chain) {
    // Silver necklace lying on the collarbones with a Star of David, and (below) a black watch.
    const silver = lin('#d9d9d9');
    const N = low ? 14 : 22;
    const path = [];
    for (let k = 0; k < N; k++) {
      const a = (k / N) * TAU;
      const front = Math.max(0, -Math.cos(a));
      const y = 1.516 - 0.118 * Math.pow(front, 1.6);
      const x = 0.062 * Math.sin(a) * (1 - 0.3 * front * front);
      const b = bodyAt(y);
      const zFront = sectionZ(b, x) + 0.004;
      const zBack = -0.066 * Math.cos(a) - 0.004;
      path.push([x, y + dH, lerp(zBack, zFront, smoothstep(0, 0.4, front))]);
    }
    path.push(path[0]);
    const rings = sweep(path, () => [0.0022, 0.0022], 4, [0, 1, 0]);
    B.loft(
      rings.map((p) => ({ p, color: silver, surf: SURF.metal, bones: [BONE.spine, BONE.chest, p[1] - dH > 1.44 ? 1 : 0] })),
      {},
    );
    const py = 1.386 + dH;
    const pz = sectionZ(bodyAt(1.386), 0) + 0.007;
    const star = (flip) => {
      const r = 0.012;
      const pts = [0, 1, 2].map((i) => {
        const a = (i / 3) * TAU + (flip ? Math.PI : 0);
        return [Math.sin(a) * r, py + Math.cos(a) * r, pz + (flip ? 0.0006 : 0)];
      });
      const base = B.count;
      for (const p of pts) B.vert(p[0], p[1], p[2], 0, 0, 1, silver, 1, 0, 0, SURF.metal, [BONE.spine, BONE.breath, 0.3]);
      B.tri(base, base + 1, base + 2, 0, 0, 1);
    };
    star(false);
    star(true);
  }

  // --- Neck ------------------------------------------------------------------------------------
  {
    const neckBones = [
      [BONE.chest, BONE.neck, 0],
      [BONE.chest, BONE.neck, 0.75],
      [BONE.neck, BONE.head, 0.45],
      [BONE.neck, BONE.head, 1],
    ];
    const rows = [
      [1.47, 0.062, 0.06, -0.006],
      [1.53, 0.055, 0.056, 0.001],
      [1.578, 0.053, 0.056, 0.006],
      [1.63, 0.053, 0.056, 0.012],
    ];
    B.loft(
      rows.map(([y, rx, rz, cz], i) => ({
        p: ring(0, y + dH, cz, rx, rz, low ? 8 : 12, 2),
        color: skin,
        surf: SURF.skin,
        bones: neckBones[i],
        // Under the jaw the neck sits in shadow.
        ao: (j, px, py, pz) => 1 - 0.3 * smoothstep(1.5, 1.6, y) * smoothstep(-0.02, 0.05, pz),
      })),
      { uRep: 1 },
    );
  }

  // --- Arms ------------------------------------------------------------------------------------
  const shY = H + L.spineY + L.chestY + L.shoulderY;
  const wristD = L.upperArm + L.forearm;
  for (const [ai, s] of [
    [0, 1],
    [1, -1],
  ]) {
    const ax = s * L.shoulderX;
    const armBones = (d) =>
      // Below the elbow the skin follows the palm more and more, so that turning the hand twists
      // the whole forearm instead of wringing the wrist.
      d < 0.37 ? [BONE.sh[ai], BONE.el[ai], smoothstep(L.upperArm - 0.065, L.upperArm + 0.065, d)] : [BONE.el[ai], BONE.palm[ai], 0.85 * smoothstep(0.37, 0.6, d)];
    // The side of the upper arm that touches the torso is shaded.
    const armAo = (d) => (d > 0.24 ? 1 : (j, px) => 1 - 0.22 * smoothstep(0.2, 1, (-s * (px - ax)) / 0.05));
    const armRing = (d, extra, color, surf, ao = null) => {
      const [rx, rz, cz] = ARM(d);
      return { p: ring(ax, shY - d, cz, rx + extra, rz + extra, segA, 2), color, surf, bones: armBones(d), ao: ao ?? armAo(d) };
    };
    // Rounded deltoid: a flattened dome centred on the joint so it stays put when the arm swings
    // and tops out level with the shoulder line of the torso.
    const dome = (extra, color, surf) => {
      const [rx, rz] = ARM(0);
      return [
        [65, 0],
        [35, 0],
      ].map(([deg]) => {
        const a = (deg * Math.PI) / 180;
        return { p: ring(ax, shY + (rx + extra) * 0.5 * Math.sin(a), 0, (rx + extra) * Math.cos(a), (rz + extra) * Math.cos(a), segA, 2), color, surf, bones: [BONE.sh[ai], BONE.el[ai], 0], ao: 1 };
      });
    };
    const hem = (d, extraOuter, color, surf) => {
      // Dark ring closing the gap between a sleeve and the arm inside it.
      B.loft([armRing(d, extraOuter, mul(color, 0.4), surf, 1), armRing(d, 0.001, mul(color, 0.18), surf, 1)], { flat: [0, -1, 0] });
    };
    const skinStations = (from) => (low ? [0.2, 0.3, 0.35, 0.42, 0.5, 0.555] : [0.2, 0.25, 0.28, 0.3, 0.32, 0.35, 0.42, 0.5, 0.555]).filter((d) => d > from + 0.015);
    // The forearm ends by tucking into the wrist section of the hand (see below).
    const wristTuck = () => ({ ...armRing(0.555, 0, skin, SURF.skin, 1), p: ring(ax, shY - 0.567, 0, 0.019, 0.019, segA, 2) });
    const skinArm = (from) => {
      B.loft([...[from, ...skinStations(from)].map((d) => armRing(d, 0, skin, SURF.skin)), wristTuck()], { uRep: 1 });
    };
    const capBulge = 0.008;
    if (style === 'tank') {
      B.loft([...dome(0, skin, SURF.skin), ...[0, 0.05, 0.1, 0.15, ...skinStations(0.15)].map((d) => armRing(d, 0, skin, SURF.skin)), wristTuck()], { capStart: capBulge });
    } else if (style === 'tee') {
      const e = 0.011;
      B.loft([...dome(e, shirt, shirtSurf), ...[0, 0.05, 0.1, 0.15].map((d) => armRing(d, e, shirt, shirtSurf)), armRing(0.168, e + 0.002, shirt, shirtSurf)], { capStart: capBulge, uRep: 2 });
      hem(0.168, e + 0.002, shirt, shirtSurf);
      skinArm(0.15);
    } else if (style === 'shirt') {
      // Sleeves rolled up to just above the elbow.
      const e = 0.01;
      B.loft([...dome(e, shirt, shirtSurf), ...[0, 0.05, 0.1, 0.16, 0.212].map((d) => armRing(d, e, shirt, shirtSurf))], { capStart: capBulge, uRep: 2 });
      const cuff = mul(shirt, 0.94);
      B.loft(
        [
          [0.208, 0.012],
          [0.214, 0.017],
          [0.25, 0.017],
          [0.256, 0.012],
        ].map(([d, x]) => armRing(d, x, cuff, shirtSurf, 1)),
        { uRep: 2 },
      );
      hem(0.256, 0.012, shirt, shirtSurf);
      skinArm(0.24);
    } else {
      // Hoodie: long baggy sleeves gathered into ribbed cuffs.
      const stations = low ? [0, 0.1, 0.24, 0.3, 0.36, 0.44, 0.515] : [0, 0.05, 0.1, 0.16, 0.24, 0.28, 0.3, 0.32, 0.36, 0.43, 0.49, 0.515];
      const e = (d) => (d < 0.2 ? 0.013 : d < 0.5 ? 0.016 : 0.011);
      B.loft([...dome(0.013, shirt, shirtSurf), ...stations.map((d) => armRing(d, e(d), shirt, shirtSurf))], { capStart: capBulge, uRep: 2 });
      const cuff = mul(shirt, 0.82);
      B.loft(
        [
          [0.512, 0.006],
          [0.518, 0.009],
          [0.545, 0.008],
          [0.55, 0.004],
        ].map(([d, x]) => armRing(d, x, cuff, shirtSurf, 1)),
        { uRep: 2 },
      );
      hem(0.55, 0.004, shirt, shirtSurf);
      skinArm(0.535);
    }
    if (def.chain && ai === 0) {
      // Black watch on the left wrist.
      const black = lin('#0c0c0d');
      B.loft(
        [
          [0.506, 0.002],
          [0.51, 0.005],
          [0.532, 0.005],
          [0.536, 0.002],
        ].map(([d, x]) => armRing(d, x, black, SURF.plastic, 1)),
        {},
      );
    }

    // Hand, modelled with the palm facing +Z and the thumb pointing away from the body, then
    // turned about the forearm into its relaxed position (palm towards the thigh). Everything
    // follows the palm bone, which Character.animate turns when the hand holds or greets.
    const handStart = B.count;
    const hy = shY - wristD;
    const palmBones = [BONE.el[ai], BONE.palm[ai], 1];
    const handRing = (y, rx, rz, cz, n = 2.6) => ({ p: ring(ax, hy + y, cz, rx, rz, low ? 6 : 8, n), color: skin, surf: SURF.skin, bones: palmBones, ao: 1 });
    // The hand starts with a round wrist section that sleeves the tucked-in end of the forearm,
    // so the joint has no gap however the palm is turned.
    B.loft([handRing(0.013, 0.0275, 0.0272, 0, 2), handRing(-0.008, 0.029, 0.0225, 0, 2.2), handRing(-0.032, 0.036, 0.0165, 0.001), handRing(-0.06, 0.041, 0.0145, 0.002), handRing(-0.09, 0.04, 0.012, 0.003)], { capEnd: 0.004 });
    const digit = (base, dir, len, r0, r1, curl, sides, segs) => {
      // Polyline that bends progressively towards the palm (+Z).
      const path = [base];
      let [dx, dy, dz] = dir;
      for (let k = 0; k < segs; k++) {
        const prev = path[path.length - 1];
        const step = len / segs;
        path.push([prev[0] + dx * step, prev[1] + dy * step, prev[2] + dz * step]);
        const c = Math.cos(curl);
        const sn = Math.sin(curl);
        const ny = dy * c - dz * sn;
        const nz = dy * sn + dz * c;
        // Rotating (0,-1,0) by +curl about X would bend it backwards; bend towards +Z instead.
        dy = dy * c + dz * sn * 0 + (ny - dy * c) * -1;
        dz = dz * c + (nz - dz * c) * -1;
        const l = Math.hypot(dx, dy, dz) || 1;
        dx /= l;
        dy /= l;
        dz /= l;
      }
      const rings = sweep(path, (k) => [lerp(r0, r1, k / segs) * 0.92, lerp(r0, r1, k / segs) * 1.06], sides);
      B.loft(
        rings.map((p, k) => ({ p, color: skin, surf: SURF.skin, bones: palmBones, ao: k === 0 ? 0.82 : 1 })),
        { capEnd: r1 * 0.7 },
      );
    };
    const fSides = low ? 4 : 5;
    const fSegs = low ? 2 : 3;
    // Index, middle, ring, little finger (the index is next to the thumb, on the +s side).
    const fingers = [
      [0.03, 0.07, 0.0092, 0.3],
      [0.0105, 0.078, 0.0096, 0.36],
      [-0.0095, 0.072, 0.0092, 0.42],
      [-0.0285, 0.056, 0.0082, 0.5],
    ];
    for (const [fx, len, r, curl] of fingers) {
      digit([ax + s * fx, hy - 0.086, 0.004], [s * fx * 0.25, -0.97, 0.22], len, r, r * 0.8, curl, fSides, fSegs);
    }
    // Thumb.
    {
      const d = [s * 0.6, -0.68, 0.42];
      const l = Math.hypot(...d);
      digit([ax + s * 0.03, hy - 0.022, 0.006], [d[0] / l, d[1] / l, d[2] / l], 0.062, 0.0118, 0.0092, 0.22, fSides, 2);
    }
    {
      const co = Math.cos(-s * L.palmTurn);
      const si = Math.sin(-s * L.palmTurn);
      for (let v = handStart; v < B.count; v++) {
        for (const A of [B.pos, B.nor]) {
          const x = A[v * 3] - (A === B.pos ? ax : 0);
          const z = A[v * 3 + 2];
          A[v * 3] = x * co + z * si + (A === B.pos ? ax : 0);
          A[v * 3 + 2] = -x * si + z * co;
        }
      }
    }
  }

  // --- Legs ------------------------------------------------------------------------------------
  const thY = H - L.hipDrop;
  const LT = L.thigh;
  const LS = L.shin;
  const shorts = !!def.shorts;
  let hasSockGroup = false;
  for (const [li, s] of [
    [0, 1],
    [1, -1],
  ]) {
    const lx = s * L.hipX;
    // q: 0..1 down the thigh, 1..2 down the shin.
    const legY = (q) => thY - (q <= 1 ? q * LT : LT + (q - 1) * LS);
    const legBones = (q) => (q < 1.3 ? [BONE.th[li], BONE.kn[li], smoothstep(1 - 0.17, 1 + 0.19, q)] : [BONE.kn[li], BONE.an[li], 0]);
    // Inner thighs shade each other (not at the very top, where the legs merge into the evenly
    // lit pelvis).
    const legAo = (q) => (q > 0.7 || q < 0.1 ? 1 : (j, px) => 1 - 0.25 * smoothstep(0.1, 0.3, q) * (1 - q / 0.7) * smoothstep(0.1, 1, (-s * (px - lx)) / 0.08));
    const legRing = (q, extra, color, surf, ao = null, minR = 0) => {
      const [rx, rz, cz] = LEG(q);
      return { p: ring(lx, legY(q), cz, Math.max(rx + extra, minR), Math.max(rz + extra, minR), segL, 2), color, surf, bones: legBones(q), ao: ao ?? legAo(q) };
    };
    // Top of the leg inside the pelvis. It follows the hips more than the thigh, so that a
    // swinging leg does not push it out through the front of the trousers or the shirt.
    const hipDome = (extra) => {
      const [rx, rz] = LEG(0);
      return [
        [60, 0.2],
        [30, 0.65],
      ].map(([deg, w]) => {
        const a = (deg * Math.PI) / 180;
        return { p: ring(lx, thY + (rx + extra) * 0.9 * Math.sin(a), 0, (rx + extra) * Math.cos(a), (rz + extra) * Math.cos(a), segL, 2), color: pants, surf: pantsSurf, bones: [BONE.hips, BONE.th[li], w], ao: 1 };
      });
    };
    const hem = (q, extra, minR, innerR) => {
      const outer = legRing(q, extra, mul(pants, 0.4), pantsSurf, 1, minR);
      const inner = { ...outer, p: ring(lx, legY(q), 0, innerR, innerR, segL, 2), color: mul(pants, 0.15) };
      B.loft([outer, inner], { flat: [0, -1, 0] });
    };
    const sockRing = (q, extra, color = sockCol) => legRing(q, extra, color, SURF.cloth, 1);
    if (shorts) {
      const hemQ = 0.83;
      // Snug at the waistband, baggy towards the hem.
      const qs = (low ? [0, 0.3, 0.62, hemQ] : [0, 0.14, 0.3, 0.45, 0.62, 0.74, hemQ]).map((q) => legRing(q, lerp(0.008, 0.016, smoothstep(0, 0.3, q)), pants, pantsSurf, null, 0.083));
      B.loft([...hipDome(0.008), ...qs], { capStart: 0.012, uRep: 2 });
      hem(hemQ, 0.016, 0.083, LEG(hemQ)[0] + 0.001);
      // Bare knee and calf.
      B.loft(
        (low ? [0.78, 1, 1.15, 1.36, 1.69] : [0.78, 0.9, 1, 1.07, 1.15, 1.25, 1.36, 1.5, 1.62, 1.69]).map((q) => legRing(q, 0, skin, SURF.skin)),
        {},
      );
      // Crew sock with a ribbed cuff.
      const group = kitty ? 1 : 0;
      hasSockGroup ||= kitty;
      const white = kitty ? [1, 1, 1] : sockCol;
      const qsock = [1.67, 1.675, 1.72, 1.725, 1.85, 2, 2.08];
      const extra = [0.0025, 0.0055, 0.0055, 0.004, 0.004, 0.004, 0.004];
      B.loft(
        qsock.map((q, i) => sockRing(q, extra[i], white)),
        { group, uvFn: (i, j, M) => [(j / M) * 3, 1 - (qsock[i] - 1.67) / (2.08 - 1.67)] },
      );
    } else {
      const thighQs = low ? [0, 0.3, 0.62, 0.9] : [0, 0.14, 0.3, 0.45, 0.62, 0.78, 0.9];
      const hemQ = 1.985;
      const shinQs = low ? [1, 1.15, 1.5, hemQ] : [1, 1.07, 1.15, 1.25, 1.36, 1.62, 1.85, hemQ];
      B.loft(
        [
          ...hipDome(0.008),
          ...thighQs.map((q) => legRing(q, 0.008, pants, pantsSurf)),
          // Straight-cut leg below the knee: the cloth hangs instead of following the calf.
          ...shinQs.map((q) => legRing(q, 0.01, pants, pantsSurf, null, lerp(0.067, 0.061, q - 1))),
        ],
        { capStart: 0.012, uRep: 2 },
      );
      hem(hemQ, 0.01, 0.061, 0.037);
      B.loft(
        [1.9, 2, 2.08].map((q) => sockRing(q, 0.0035)),
        {},
      );
    }

    // Shoe: lofted from heel to toe with D-shaped sections, on a separate rubber sole.
    {
      const sole = lin(def.shoes === '#111111' ? '#f0f0f0' : '#d8d6d0');
      const stripe = def.shoes === '#111111';
      const ankleY = thY - LT - LS;
      const groundY = ankleY - L.foot;
      const toeOut = s * 0.1;
      const co = Math.cos(toeOut);
      const si = Math.sin(toeOut);
      // [z, half width, height of the upper above the ground]
      const stations = [
        [-0.082, 0.026, 0.066],
        [-0.07, 0.04, 0.086],
        [-0.03, 0.046, 0.096],
        [0.02, 0.047, 0.092],
        [0.07, 0.05, 0.074],
        [0.12, 0.052, 0.056],
        [0.165, 0.046, 0.045],
        [0.19, 0.03, 0.036],
      ];
      const place = (pts, z) => {
        const p = [];
        for (const [x, y] of pts) {
          p.push(lx + x * co + z * si, groundY + y, -x * si + z * co);
        }
        return p;
      };
      const shoeBones = [BONE.kn[li], BONE.an[li], 1];
      const soleH = 0.024;
      B.loft(
        stations.map(([z, w]) => {
          const o = w + 0.003;
          const i = Math.max(0.004, w - 0.006);
          return {
            p: place(
              [
                [-i, 0],
                [i, 0],
                [o, 0.005],
                [o, soleH - 0.003],
                [i, soleH],
                [-i, soleH],
                [-o, soleH - 0.003],
                [-o, 0.005],
              ],
              z,
            ),
            color: sole,
            surf: SURF.rubber,
            bones: shoeBones,
            ao: (j) => (j < 2 ? 0.55 : 1),
          };
        }),
        { capStart: 0.004, capEnd: 0.006 },
      );
      B.loft(
        stations.map(([z, w, top], k) => {
          const h = top - soleH + 0.002;
          const y0 = soleH - 0.002;
          return {
            p: place(
              [
                [-w * 0.5, y0],
                [w * 0.5, y0],
                [w, y0 + 0.002],
                [w * 0.97, y0 + h * 0.45],
                [w * 0.72, y0 + h * 0.86],
                [w * 0.28, y0 + h],
                [-w * 0.28, y0 + h],
                [-w * 0.72, y0 + h * 0.86],
                [-w * 0.97, y0 + h * 0.45],
                [-w, y0 + 0.002],
              ],
              z,
            ),
            // White side stripe on black trainers; lighter laces on top of the instep.
            color: (j) => (stripe && (j === 3 || j === 8) && k >= 2 && k <= 5 ? lin('#f0f0f0') : (j === 5 || j === 6) && k >= 3 && k <= 5 ? mix3(shoeCol, [0.75, 0.75, 0.75], 0.35) : shoeCol),
            surf: SURF.shoe,
            bones: shoeBones,
            ao: (j) => (j === 2 || j === 9 ? 0.7 : 1),
          };
        }),
        { capStart: 0.006, capEnd: 0.008 },
      );
    }
  }

  const geometry = B.toGeometry(true);
  // Skinned meshes are culled with this fixed sphere (see Character.js); keep a matching one on
  // the geometry for anything that asks.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
  geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-1.2, -0.3, -1.2), new THREE.Vector3(1.2, 2.1, 1.2));

  // Curved patch lying on the shirt front, in root space, for a chest print. UV u runs towards +X.
  const chestPatch = (x0, x1, y0, y1) => {
    const g = new THREE.BufferGeometry();
    const cols = 5;
    const rows = 2;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const x = lerp(x0, x1, c / cols);
        const y = lerp(y0, y1, r / rows);
        pos.push(x, y + dH, shirtFrontZ(y, x) + 0.0045);
        uv.push(c / cols, r / rows);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        idx.push(a, a + 1, a + cols + 2, a, a + cols + 2, a + cols + 1);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // Strip wrapped around the front of the right forearm (root space) for the tattoo; the text
  // runs from the elbow towards the wrist.
  const forearmPatch = () => {
    const g = new THREE.BufferGeometry();
    const ax = -L.shoulderX;
    const d0 = 0.345;
    const d1 = 0.515;
    const rows = 6;
    const cols = 4;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let r = 0; r <= rows; r++) {
      const d = lerp(d0, d1, r / rows);
      const [rx, rz, cz] = ARM(d);
      for (let c = 0; c <= cols; c++) {
        const a = lerp(-0.42, 0.42, c / cols);
        pos.push(ax + Math.sin(a) * (rx + 0.0015), shY - d, cz + Math.cos(a) * (rz + 0.0015));
        uv.push(r / rows, c / cols);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        idx.push(a, a + cols + 1, a + cols + 2, a, a + cols + 2, a + 1);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  const out = { geometry, chestPatch, forearmPatch, hasSockGroup, triangles: geometry.index.count / 3 };
  bodyCache.set(key, out);
  return out;
}

// ---------------------------------------------------------------------------------------------
// HEAD
// ---------------------------------------------------------------------------------------------
// The cranium is an ellipsoid (centre, radii); the hair is built on the same one.
const SKULL = { cy: 0.02, cz: -0.008, rx: 0.079, ry: 0.11, rz: 0.099 };
// Height of the features above the head joint.
const EYE_Y = 0.015;
const MOUTH_Y = -0.062;
// Lower half of the head, below the widest point of the cranium:
// [height, half width, front z, back z, centre z, superellipse exponent of the front half].
const FACE = curve(
  [
    [-0.1155, 0.007, 0.054, 0.038, 0.045, 2],
    [-0.113, 0.016, 0.065, 0.025, 0.044, 2],
    [-0.108, 0.028, 0.08, 0.008, 0.04, 2],
    [-0.098, 0.041, 0.089, -0.018, 0.028, 2.2],
    [-0.08, 0.055, 0.092, -0.05, 0.01, 2.35], // jaw
    [-0.06, 0.0645, 0.093, -0.072, -0.001, 2.45], // mouth level
    [-0.04, 0.0715, 0.092, -0.085, -0.006, 2.45],
    [-0.02, 0.0762, 0.0905, -0.096, -0.008, 2.4], // cheekbones
    [0, 0.0782, 0.0905, -0.104, -0.008, 2.25],
    [0.02, 0.079, 0.091, -0.107, -0.008, 2],
  ],
);

/**
 * Height of the hairline (above the head joint) at azimuth `az` around the head (0 = straight
 * ahead, positive towards the character's left). In front it is the forehead line, it dips to
 * the sideburns, clears the ears and drops to the nape.
 */
function hairlineY(az, look) {
  const a = Math.abs(az);
  const hl = look.hairline - (look.fringeSide && Math.sign(az) === look.fringeSide ? 0.01 * smoothstep(0.1, 0.5, a) * smoothstep(1, 0.6, a) : 0);
  const pts = [
    [0, hl],
    [0.6, hl + 0.003],
    [0.95, hl - 0.006],
    [1.2, 0.04],
    [1.8, 0.04],
    [2.15, 0.002],
    [2.5, -0.042],
    [Math.PI, -0.05],
  ];
  let i = 0;
  while (i < pts.length - 2 && a > pts[i + 1][0]) i++;
  const t = clamp((a - pts[i][0]) / (pts[i + 1][0] - pts[i][0]), 0, 1);
  return lerp(pts[i][1], pts[i + 1][1], t * t * (3 - 2 * t));
}
// 'curlyFade': on the sides and back the hair is clipped short up to this height.
function fadeLineY(az, def, look) {
  if (def.hairStyle !== 'curlyFade') return -1;
  return lerp(look.hairline, 0.078, smoothstep(0.5, 1, Math.abs(az)));
}

const headCache = new Map();

/**
 * Head mesh around the head joint: skull, face relief and ears in one smooth surface.
 * Attributes: position, normal, uv (front projection of the face photo), color (skin with baked
 * scalp, beard and fade tones) and aFace = [photo weight, ambient occlusion].
 */
export function buildHeadGeometry(def, low = false, fallbackFace = false) {
  const key = `${def.id}|${low ? 1 : 0}|${fallbackFace ? 1 : 0}`;
  if (headCache.has(key)) return headCache.get(key);
  const look = lookOf(def, fallbackFace);
  const NJ = low ? 30 : 44;
  const nTop = low ? 10 : 16;
  const nMid = low ? 12 : 17;
  const NI = nTop + nMid + 3;
  const skin = lin(def.skin);
  const hair = lin(def.hair);
  const beard = def.beard === 'full' ? 0.85 : def.beard === 'light' ? 0.22 : 0;
  const jawGain = def.beard === 'full' ? 0.05 : 0;
  const noseTipY = EYE_Y - 0.55 * (EYE_Y - MOUTH_Y);

  // Row profile: [y, half width, front z, back z, centre z, n].
  const rows = [];
  for (let i = 0; i <= NI; i++) {
    if (i <= nTop) {
      const th = (i / nTop) * (Math.PI / 2);
      const sn = Math.sin(th);
      rows.push([SKULL.cy + SKULL.ry * Math.cos(th), SKULL.rx * sn, SKULL.cz + SKULL.rz * sn, SKULL.cz - SKULL.rz * sn, SKULL.cz, 2]);
    } else if (i <= nTop + nMid) {
      const y = SKULL.cy - ((i - nTop) / nMid) * 0.128;
      rows.push([y, ...FACE(y)]);
    } else if (i < NI) {
      const y = i === NI - 2 ? -0.113 : -0.1155;
      rows.push([y, ...FACE(y)]);
    } else {
      rows.push([-0.1162, 0, 0.045, 0.045, 0.045, 2]);
    }
  }

  const W = NJ + 1;
  const P = new Float32Array((NI + 1) * W * 3);
  const front = new Float32Array((NI + 1) * W);
  for (let i = 0; i <= NI; i++) {
    const [y, w, zf, zb, cz, n] = rows[i];
    for (let j = 0; j <= NJ; j++) {
      const sj = (j / NJ) * 2 - 1;
      // Columns are denser on the face than on the back of the head.
      const phi = Math.PI * (0.62 * sj + 0.38 * sj * sj * sj);
      const sn = Math.sin(phi);
      const cs = Math.cos(phi);
      const e = cs >= 0 ? 2 / n : 1;
      let x = w * sgnpow(sn, e);
      let z = cs >= 0 ? cz + (zf - cz) * Math.pow(cs, e) : cz + (cz - zb) * cs;
      const ax = Math.abs(x);
      const m = smoothstep(-0.05, 0.3, cs);
      if (m > 0) {
        let dz = 0;
        // Nose: a ridge that grows from the bridge to the tip, nostril wings, and the drop under it.
        const t = (0.022 - y) / (0.022 - noseTipY);
        if (t >= 0 && t <= 1) dz += (0.003 + 0.021 * Math.pow(t, 1.3)) * gauss(x, 0, 0.0065 + 0.0065 * t);
        else if (t > 1) dz += 0.024 * gauss(x, 0, 0.013) * gauss(y, noseTipY, 0.0075);
        else dz += 0.003 * gauss(x, 0, 0.0065) * gauss(y, 0.022, 0.009);
        dz += 0.006 * gauss(ax, 0.0145, 0.0065) * gauss(y, noseTipY - 0.004, 0.0075);
        // Eye sockets, brow ridge, cheekbones.
        dz -= 0.0055 * gauss(ax, 0.031, 0.017) * gauss(y, EYE_Y, 0.011);
        dz += 0.003 * gauss(ax, 0.028, 0.035) * gauss(y, 0.034, 0.009);
        dz += 0.0035 * gauss(ax, 0.05, 0.02) * gauss(y, -0.012, 0.018);
        // Mouth mound, the groove under the lower lip, chin.
        dz += 0.0065 * gauss(x, 0, 0.026) * gauss(y, MOUTH_Y + 0.002, 0.017);
        dz -= 0.0025 * gauss(x, 0, 0.02) * gauss(y, -0.081, 0.007);
        dz += 0.006 * gauss(x, 0, 0.021) * gauss(y, -0.099, 0.013);
        z += dz * m;
      }
      x *= look.headW * (1 + jawGain * smoothstep(-0.02, -0.075, y));
      const k = (i * W + j) * 3;
      P[k] = x;
      P[k + 1] = y;
      P[k + 2] = z;
      front[i * W + j] = cs;
    }
  }

  const pos = [];
  const nor = [];
  const uv = [];
  const col = [];
  const face = [];
  const idx = [];
  const f = look.face;
  // Photo scale: image fractions per metre, from the eye-to-mouth distance.
  const S = (f.mouth - f.eye) / (EYE_Y - MOUTH_Y);
  const cr = Math.cos(f.roll);
  const sr = Math.sin(f.roll);
  const scalp = mul(hair, 0.8);
  const beardCol = mix3(skin, mul(hair, 1.1), 0.82);
  const jitter = rng(def.id.length * 131 + 7);
  for (let i = 0; i <= NI; i++) {
    for (let j = 0; j <= NJ; j++) {
      const k = (i * W + j) * 3;
      const x = P[k];
      const y = P[k + 1];
      const z = P[k + 2];
      // Normal from the neighbours on the grid (columns wrap around).
      let nx;
      let ny;
      let nz;
      if (i === 0) {
        nx = 0;
        ny = 1;
        nz = 0;
      } else if (i === NI) {
        nx = 0;
        ny = -1;
        nz = 0;
      } else {
        const ja = ((j + 1) % NJ) + i * W;
        const jb = ((j + NJ - 1) % NJ) + i * W;
        const iu = (i - 1) * W + j;
        const id = (i + 1) * W + j;
        const ux = P[ja * 3] - P[jb * 3];
        const uy = P[ja * 3 + 1] - P[jb * 3 + 1];
        const uz = P[ja * 3 + 2] - P[jb * 3 + 2];
        const vx = P[id * 3] - P[iu * 3];
        const vy = P[id * 3 + 1] - P[iu * 3 + 1];
        const vz = P[id * 3 + 2] - P[iu * 3 + 2];
        nx = uy * vz - uz * vy;
        ny = uz * vx - ux * vz;
        nz = ux * vy - uy * vx;
        let l = Math.hypot(nx, ny, nz) || 1;
        if (nx * x + ny * (y - 0.01) + nz * (z - rows[i][4]) < 0) l = -l;
        nx /= l;
        ny /= l;
        nz /= l;
      }
      pos.push(x, y, z);
      nor.push(nx, ny, nz);

      // Front projection of the photo (image axes: right, down), rotated by the head tilt.
      const ix = S * x;
      const iy = -S * (y - EYE_Y);
      const u = f.cx + ix * cr - iy * sr;
      const vImg = f.eye + ix * sr + iy * cr;
      uv.push(u, 1 - vImg);

      const az = Math.atan2(x, z - SKULL.cz);
      const hl = hairlineY(az, look);
      const hlFront = hairlineY(0, look);
      // Photo weight: full on surfaces that face forward, fading on the turn of the cheeks, under
      // the jaw, above the hairline and towards the edge of the picture.
      const edge = smoothstep(0, 0.06, Math.min(u, 1 - u, vImg, 1 - vImg));
      let wf = smoothstep(0.3, 0.62, nz) * smoothstep(-0.8, -0.35, ny) * smoothstep(hlFront + 0.036, hlFront + 0.012, y) * edge;
      if (f.cut) {
        const [uTop, vTop, uBottom, vBottom] = f.cut;
        const uLine = lerp(uTop, uBottom, clamp((vImg - vTop) / (vBottom - vTop), 0, 1));
        wf *= 1 - smoothstep(uLine - 0.035, uLine + 0.035, u) * smoothstep(vTop - 0.08, vTop, vImg);
      }

      // Baked skin colour for everything the photo does not cover.
      let c = skin;
      const tone = 1 + 0.06 * (jitter() - 0.5);
      if (beard > 0) {
        const cs = front[i * W + j];
        const top = lerp(0.016, -0.036, smoothstep(0.1, 0.6, cs));
        const bm = smoothstep(top + 0.006, top - 0.01, y) * smoothstep(-0.14, 0.02, cs);
        c = mix3(c, beardCol, beard * bm);
      }
      // Scalp under the hair (and the gradient of a fade cut on the sides).
      let cover = smoothstep(hl - 0.004, hl + 0.01, y) * 0.92;
      const fadeTop = fadeLineY(az, def, look);
      if (fadeTop > hl) cover *= lerp(0.22, 1, smoothstep(hl, fadeTop, y));
      c = mix3(c, scalp, cover);
      // Occlusion: under the jaw and chin, in the eye sockets, under the nose.
      let ao = 1 - 0.32 * smoothstep(-0.25, -0.9, ny);
      const ax = Math.abs(x);
      ao -= front[i * W + j] > 0 ? 0.07 * gauss(ax, 0.031, 0.016) * gauss(y, EYE_Y + 0.002, 0.01) + 0.12 * gauss(x, 0, 0.012) * gauss(y, noseTipY - 0.012, 0.005) : 0;
      col.push(c[0] * tone, c[1] * tone, c[2] * tone);
      face.push(wf, ao);
    }
  }
  for (let i = 0; i < NI; i++) {
    for (let j = 0; j < NJ; j++) {
      const a = i * W + j;
      const b = a + 1;
      const c = a + W + 1;
      const d = a + W;
      if (i > 0) idx.push(a, d, b);
      if (i < NI - 1) idx.push(b, d, c);
    }
  }

  // Ears: flattened ovals that stand off the skull, with a darker hollow.
  {
    const lon = low ? 6 : 8;
    const lat = low ? 4 : 6;
    for (const s of [1, -1]) {
      const base = pos.length / 3;
      const earX = FACE(0.004)[0] * look.headW;
      const tiltOut = 0.5;
      for (let i = 0; i <= lat; i++) {
        const th = (i / lat) * Math.PI;
        for (let j = 0; j <= lon; j++) {
          const ph = (j / lon) * TAU;
          // Unit sphere point; local x = out of the head, y = up, z = forward.
          const ux = Math.sin(th) * Math.cos(ph);
          const uy = Math.cos(th);
          const uz = Math.sin(th) * Math.sin(ph);
          // Wider at the top than at the lobe, with a hollow on the outer face.
          const wide = 1 + 0.22 * uy;
          const hollow = ux > 0 ? gauss(uz, 0.15, 0.55) * gauss(uy, 0.05, 0.6) : 0;
          let lx = (ux - 0.9 * hollow) * 0.0075;
          const ly = uy * 0.031;
          let lz = uz * 0.017 * wide;
          // Swing the back edge of the ear away from the skull.
          const c = Math.cos(tiltOut);
          const sn = Math.sin(tiltOut);
          const rx = lx * c - lz * sn;
          const rz = lx * sn + lz * c;
          lx = rx;
          lz = rz;
          pos.push(s * (earX + 0.004 + lx), 0.004 + ly, -0.012 + lz);
          let nx = ux * c - uz * 0.4 * sn;
          let nz = ux * sn + uz * 0.4 * c;
          let ny = uy * 0.25;
          const l = Math.hypot(nx, ny, nz) || 1;
          nx /= l;
          ny /= l;
          nz /= l;
          nor.push(s * nx, ny, nz);
          uv.push(0, 0);
          const k = 1 - 0.45 * hollow;
          col.push(skin[0] * k, skin[1] * k * 0.97, skin[2] * k * 0.97);
          face.push(0, 1);
        }
      }
      const EW = lon + 1;
      for (let i = 0; i < lat; i++) {
        for (let j = 0; j < lon; j++) {
          const a = base + i * EW + j;
          const b = a + 1;
          const c = a + EW + 1;
          const d = a + EW;
          // Mirrored ears need the opposite winding.
          if (s > 0) idx.push(a, b, d, b, c, d);
          else idx.push(a, d, b, b, d, c);
        }
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  headCache.set(key, g);
  return g;
}

// ---------------------------------------------------------------------------------------------
// HAIR
// ---------------------------------------------------------------------------------------------
// Icosahedron (12 vertices, 20 faces) and octahedron used for hair clumps.
const ICO_T = (1 + Math.sqrt(5)) / 2;
const ICO_V = [
  [-1, ICO_T, 0],
  [1, ICO_T, 0],
  [-1, -ICO_T, 0],
  [1, -ICO_T, 0],
  [0, -1, ICO_T],
  [0, 1, ICO_T],
  [0, -1, -ICO_T],
  [0, 1, -ICO_T],
  [ICO_T, 0, -1],
  [ICO_T, 0, 1],
  [-ICO_T, 0, -1],
  [-ICO_T, 0, 1],
].map(([x, y, z]) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
});
const ICO_F = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
const OCT_V = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const OCT_F = [0, 2, 4, 0, 4, 3, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 3, 1, 3, 4, 1, 4, 2];

const hairCache = new Map();

/**
 * Hair mesh around the head joint: a thin scalp shell (so nothing shows through), covered with
 * clumps — round curls for 'curly' / 'curlyFade', long flat locks combed away from the crown
 * for 'straight' — each with its own tone. Also carries the temples of the glasses.
 * Attributes: position, normal, color, uv.
 */
export function buildHairGeometry(def, low = false) {
  const key = `${def.id}|${low ? 1 : 0}`;
  if (hairCache.has(key)) return hairCache.get(key);
  const look = lookOf(def);
  const hair = lin(def.hair);
  const straight = def.hairStyle === 'straight';
  const rand = rng(def.id.length * 97 + def.id.charCodeAt(0) * 13 + 3);
  const pos = [];
  const nor = [];
  const col = [];
  const uv = [];
  const idx = [];
  const RX = SKULL.rx * look.headW;
  // Point of the cranium for a unit direction d, pushed out by `off`, and its outward normal.
  const skull = (dx, dy, dz, off) => {
    let nx = dx / RX;
    let ny = dy / SKULL.ry;
    let nz = dz / SKULL.rz;
    const l = Math.hypot(nx, ny, nz);
    nx /= l;
    ny /= l;
    nz /= l;
    return { x: dx * RX + nx * off, y: SKULL.cy + dy * SKULL.ry + ny * off, z: SKULL.cz + dz * SKULL.rz + nz * off, nx, ny, nz };
  };
  // Lowest height the hair may reach at azimuth az (hairline, or the fade line of a fade cut).
  const limitY = (az) => Math.max(hairlineY(az, look), fadeLineY(az, def, look));

  // --- Scalp shell -----------------------------------------------------------------------------
  {
    const cols = low ? 14 : 20;
    const rows = low ? 6 : 9;
    const thMax = 2.3;
    const shellOff = straight ? 0.007 : 0.006 * look.hair.lift;
    const tone = straight ? 0.9 : 0.6;
    const base = 0;
    const snapped = [];
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        let th = (i / rows) * thMax;
        const ph = (j / cols) * TAU - Math.PI; // seam at the back
        const az = ph;
        const lim = limitY(az) + 0.002;
        // Rows that would fall below the hairline are pulled up onto it.
        const yAt = SKULL.cy + SKULL.ry * Math.cos(th);
        let snap = false;
        if (yAt < lim) {
          th = Math.acos(clamp((lim - SKULL.cy) / SKULL.ry, -1, 1));
          snap = true;
        }
        const edge = smoothstep(0, 0.03, SKULL.cy + SKULL.ry * Math.cos(th) - lim);
        const p = skull(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph), 0.0012 + shellOff * edge);
        pos.push(p.x, p.y, p.z);
        nor.push(p.nx, p.ny, p.nz);
        const k = tone * (0.85 + 0.3 * rand());
        col.push(hair[0] * k, hair[1] * k, hair[2] * k);
        uv.push((j / cols) * 6, (i / rows) * 3);
        snapped.push(snap);
      }
    }
    const W = cols + 1;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = base + i * W + j;
        const b = a + 1;
        const c = a + W + 1;
        const d = a + W;
        if (snapped[a] && snapped[b] && snapped[c] && snapped[d]) continue;
        if (i > 0) idx.push(a, d, b);
        idx.push(b, d, c);
      }
    }
  }

  // --- Clumps ----------------------------------------------------------------------------------
  const V = low ? OCT_V : ICO_V;
  const F = low ? OCT_F : ICO_F;
  const count = Math.round(look.hair.count * (low ? 0.6 : 1));
  // Fibonacci points over the upper part of the sphere give an even, non-repeating layout.
  const total = Math.round(count / 0.5);
  const golden = Math.PI * (3 - Math.sqrt(5));
  // Crown whorl the straight hair is combed away from (slightly behind the top of the head).
  const whorl = [0.05, 0.93, -0.36];
  let placed = 0;
  for (let k = 0; k < total && placed < count; k++) {
    const dy = 1 - ((k + 0.5) / total) * 1.5; // from the top down to below the ears
    const rad = Math.sqrt(Math.max(0, 1 - dy * dy));
    const ang = k * golden + rand() * 0.25;
    const dx = Math.sin(ang) * rad;
    const dz = Math.cos(ang) * rad;
    const p0 = skull(dx, dy, dz, 0);
    const az = Math.atan2(p0.x, p0.z - SKULL.cz);
    const lim = limitY(az);
    const topness = smoothstep(0.2, 0.9, dy);
    const frontness = smoothstep(0.3, 1, Math.cos(az));
    let size;
    let scale;
    let lift;
    // Axes of the clump: a = across, b = outward (scalp normal), c = along the flow.
    let cx_ = 0;
    let cy_ = 0;
    let cz_ = 0;
    if (straight) {
      // Flow: away from the whorl along the scalp, with the fringe swept to one side.
      let fx = dx - whorl[0];
      let fy = dy - whorl[1];
      let fz = dz - whorl[2];
      fx += look.fringeSide * 0.55 * frontness;
      const dn = fx * p0.nx + fy * p0.ny + fz * p0.nz;
      fx -= dn * p0.nx;
      fy -= dn * p0.ny;
      fz -= dn * p0.nz;
      const fl = Math.hypot(fx, fy, fz) || 1;
      cx_ = fx / fl;
      cy_ = fy / fl;
      cz_ = fz / fl;
      size = 0.017 * look.hair.size * (0.85 + 0.3 * rand());
      scale = [0.62, 0.3, 1.75 + 0.5 * rand()];
      lift = 0.0045 + 0.004 * rand() + 0.004 * topness;
      // Locks may start just below the hairline: their tips form the fringe.
      if (p0.y < lim - 0.002 - 0.006 * frontness) continue;
    } else {
      size = (0.0125 + 0.0075 * rand()) * look.hair.size * (1 + 0.22 * topness * (look.hair.top - 0.6));
      scale = [0.85 + 0.4 * rand(), 0.8 + 0.35 * rand(), 0.85 + 0.4 * rand()];
      lift = size * (0.35 + 0.5 * rand()) * look.hair.lift + 0.011 * topness * (look.hair.top - 0.6) * look.hair.lift;
      // Smaller, tighter curls towards the edges keep the hairline clean.
      const margin = p0.y - lim;
      if (margin < size * 0.55) continue;
      if (margin < 0.03) {
        size *= lerp(0.72, 1, margin / 0.03);
        lift *= lerp(0.5, 1, margin / 0.03);
      }
      // Random orientation.
      const ra = rand() * TAU;
      cx_ = Math.cos(ra);
      cz_ = Math.sin(ra);
      const dn = cx_ * p0.nx + cz_ * p0.nz;
      cx_ -= dn * p0.nx;
      cy_ = -dn * p0.ny;
      cz_ -= dn * p0.nz;
      const cl = Math.hypot(cx_, cy_, cz_) || 1;
      cx_ /= cl;
      cy_ /= cl;
      cz_ /= cl;
    }
    placed++;
    const p = skull(dx, dy, dz, lift);
    // a = b x c completes the frame.
    const ax_ = p.ny * cz_ - p.nz * cy_;
    const ay_ = p.nz * cx_ - p.nx * cz_;
    const az_ = p.nx * cy_ - p.ny * cx_;
    const tone = straight ? 0.8 + 0.5 * rand() : 0.7 + 0.9 * rand() * rand();
    const blend = straight ? 0.62 : 0.42;
    const base = pos.length / 3;
    for (const v of V) {
      const la = v[0] * scale[0] * size;
      const lb = v[1] * scale[1] * size;
      const lc = v[2] * scale[2] * size;
      let x = p.x + ax_ * la + p.nx * lb + cx_ * lc;
      let y = p.y + ay_ * la + p.ny * lb + cy_ * lc;
      const z = p.z + az_ * la + p.nz * lb + cz_ * lc;
      // Never let a tip hang into the face.
      if (!straight && y < lim + 0.001 && Math.cos(az) > 0) y = lim + 0.001;
      if (straight && y < look.hairline - 0.022 && Math.cos(az) > 0.2) y = look.hairline - 0.022;
      pos.push(x, y, z);
      // Normal: the clump's own roundness blended towards the scalp normal, so the whole head of
      // hair is lit as one volume with relief instead of as separate balls.
      let nx = ax_ * v[0] + p.nx * v[1] + cx_ * v[2];
      let ny = ay_ * v[0] + p.ny * v[1] + cy_ * v[2];
      let nz = az_ * v[0] + p.nz * v[1] + cz_ * v[2];
      nx = lerp(nx, p.nx, blend);
      ny = lerp(ny, p.ny, blend);
      nz = lerp(nz, p.nz, blend);
      const l = Math.hypot(nx, ny, nz) || 1;
      nor.push(nx / l, ny / l, nz / l);
      // Darker towards the roots (crevices between clumps), lighter on the outside.
      const out = v[1] * 0.5 + 0.5;
      const kk = tone * (0.5 + 0.6 * out);
      col.push(hair[0] * kk, hair[1] * kk, hair[2] * kk);
      uv.push(v[0] * 0.5 + placed * 0.37, v[2] * (straight ? 1.4 : 0.5) + placed * 0.21);
      x = 0;
    }
    for (let t = 0; t < F.length; t += 3) idx.push(base + F[t], base + F[t + 1], base + F[t + 2]);
  }

  // --- Glasses temples ---------------------------------------------------------------------------
  if (def.glasses) {
    const metal = lin('#8a8a90');
    for (const s of [1, -1]) {
      const a = [s * 0.071 * look.headW, EYE_Y + 0.004, 0.064];
      const b = [s * (FACE(0.02)[0] * look.headW + 0.0035), EYE_Y + 0.008, -0.014];
      const h = 0.0016;
      const base = pos.length / 3;
      for (const q of [a, b]) {
        for (const [oy, ox] of [
          [h, 0],
          [0, h],
          [-h, 0],
          [0, -h],
        ]) {
          pos.push(q[0] + s * ox, q[1] + oy, q[2]);
          nor.push(s * (ox ? Math.sign(ox) : 0), oy ? Math.sign(oy) : 0, 0);
          col.push(metal[0], metal[1], metal[2]);
          uv.push(0, 0);
        }
      }
      for (let j = 0; j < 4; j++) {
        const j2 = (j + 1) % 4;
        if (s > 0) idx.push(base + j, base + 4 + j, base + j2, base + j2, base + 4 + j, base + 4 + j2);
        else idx.push(base + j, base + j2, base + 4 + j, base + j2, base + 4 + j2, base + 4 + j);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  hairCache.set(key, g);
  return g;
}

// ---------------------------------------------------------------------------------------------
// TEXTURES (generated once, shared by every character)
// ---------------------------------------------------------------------------------------------
// Tileable value noise on a `period` x `period` lattice.
function periodicNoise(period, seed) {
  const r = rng(seed);
  const lattice = new Float32Array(period * period);
  for (let i = 0; i < lattice.length; i++) lattice[i] = r();
  return (u, v) => {
    const x = u * period;
    const y = v * period;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const at = (ix, iy) => lattice[(((iy % period) + period) % period) * period + (((ix % period) + period) % period)];
    return lerp(lerp(at(x0, y0), at(x0 + 1, y0), sx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), sx), sy);
  };
}
// Tangent-space normal map from a tileable height function h(u, v).
function normalMapFrom(height, size, strength) {
  const data = new Uint8Array(size * size * 4);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const k = (y * size + x) * 4;
      data[k] = Math.round((-dx / l) * 127.5 + 127.5);
      data[k + 1] = Math.round((-dy / l) * 127.5 + 127.5);
      data[k + 2] = Math.round((1 / l) * 127.5 + 127.5);
      data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
let fabricNormal = null;
// Cloth: soft wrinkles a few centimetres across plus a fine knit rib. One tile covers 25 cm.
function fabricNormalMap(low) {
  if (fabricNormal) return fabricNormal;
  const size = low ? 128 : 256;
  const n1 = periodicNoise(4, 11);
  const n2 = periodicNoise(9, 23);
  const ribs = low ? 32 : 56;
  fabricNormal = normalMapFrom(
    (u, v) => {
      const wrinkle = n1(u + 0.35 * n2(u, v), v * 1.0) * 1.6 + n2(u, v + 0.2 * n1(u, v)) * 0.7;
      const knit = Math.sin(u * ribs * TAU) * 0.5 + Math.sin(v * ribs * TAU * 1.5 + Math.sin(u * ribs * TAU) * 1.2) * 0.3;
      return wrinkle * 1.1 + knit * 0.085;
    },
    size,
    low ? 2.4 : 4.2,
  );
  return fabricNormal;
}
let hairNormal = null;
// Hair: fine irregular bumps that break up the smooth shading of the clumps.
function hairNormalMap() {
  if (hairNormal) return hairNormal;
  const n1 = periodicNoise(16, 5);
  const n2 = periodicNoise(40, 9);
  hairNormal = normalMapFrom((u, v) => n1(u, v) + 0.6 * n2(u, v), 128, 3.2);
  return hairNormal;
}

let kittyTex = null;
// Omer's Hello-Kitty socks: pale pink with a teal band at the cuff and a row of white cat heads
// with a red bow. 128x128, three repeats around the leg.
function kittySockTexture() {
  if (kittyTex) return kittyTex;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fbe3ec';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#5fd0c9';
  g.fillRect(0, 0, 128, 16);
  g.fillStyle = '#ff7eb6';
  g.fillRect(0, 16, 128, 5);
  // Cat head.
  const cx = 64;
  const cy = 62;
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#3a2a2e';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx - 34, cy - 8);
  g.lineTo(cx - 30, cy - 34);
  g.lineTo(cx - 12, cy - 22);
  g.lineTo(cx + 12, cy - 22);
  g.lineTo(cx + 30, cy - 34);
  g.lineTo(cx + 34, cy - 8);
  g.bezierCurveTo(cx + 40, cy + 28, cx - 40, cy + 28, cx - 34, cy - 8);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#3a2a2e';
  g.beginPath();
  g.ellipse(cx - 15, cy + 2, 3.5, 5, 0, 0, TAU);
  g.ellipse(cx + 15, cy + 2, 3.5, 5, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#f2c230';
  g.beginPath();
  g.ellipse(cx, cy + 9, 4, 3, 0, 0, TAU);
  g.fill();
  // Bow on the ear.
  g.fillStyle = '#e8324f';
  g.beginPath();
  g.ellipse(cx + 17, cy - 24, 9, 6, 0.5, 0, TAU);
  g.ellipse(cx + 33, cy - 18, 8, 6, -0.4, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(cx + 25, cy - 21, 4.5, 0, TAU);
  g.fill();
  // Dots.
  g.fillStyle = '#ff7eb6';
  for (const [x, y] of [
    [14, 112],
    [50, 104],
    [86, 114],
    [116, 100],
  ]) {
    g.beginPath();
    g.arc(x, y, 4, 0, TAU);
    g.fill();
  }
  kittyTex = new THREE.CanvasTexture(canvas);
  kittyTex.colorSpace = THREE.SRGBColorSpace;
  kittyTex.wrapS = kittyTex.wrapT = THREE.RepeatWrapping;
  kittyTex.anisotropy = 4;
  return kittyTex;
}

// ---------------------------------------------------------------------------------------------
// MATERIALS
// ---------------------------------------------------------------------------------------------
// Body shader patch: per-vertex surface parameters (aSurf = normal-map strength, roughness,
// metalness) so skin, cloth, rubber and metal share one material and one draw call.
function patchBodyShader(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', 'attribute vec3 aSurf;\nvarying vec3 vSurf;\n#include <common>').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', 'varying vec3 vSurf;\n#include <common>')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vSurf.y;')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vSurf.z;')
    .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * vSurf.x;'));
}
// Face shader patch: aFace.x blends the photo over the baked skin colour, aFace.y is baked
// ambient occlusion applied to both.
function patchFaceShader(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', 'attribute vec2 aFace;\nvarying vec2 vFace;\n#include <common>').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = aFace;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', 'varying vec2 vFace;\n#include <common>')
    .replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        diffuseColor.rgb *= mix( vColor.rgb, texture2D( map, vMapUv ).rgb, vFace.x ) * vFace.y;
      #else
        diffuseColor.rgb *= vColor.rgb * vFace.y;
      #endif`,
    )
    .replace('#include <color_fragment>', '');
}

const shared = {};
/** Shared body material (and the sock material used by the second geometry group). */
export function bodyMaterials(low = false) {
  if (!shared.body) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, normalMap: fabricNormalMap(low), normalScale: new THREE.Vector2(0.55, 0.55) });
    m.onBeforeCompile = patchBodyShader;
    m.customProgramCacheKey = () => 'cast-body';
    shared.body = m;
  }
  return shared.body;
}
export function sockMaterial() {
  if (!shared.sock) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: kittySockTexture(), roughness: 0.92 });
    shared.sock = m;
  }
  return shared.sock;
}
export function hairMaterial() {
  if (!shared.hair) {
    shared.hair = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, normalMap: hairNormalMap(), normalScale: new THREE.Vector2(0.7, 0.7) });
  }
  return shared.hair;
}
/** Face material of one character (the photo is its map). */
export function faceMaterial(faceTex) {
  const m = new THREE.MeshStandardMaterial({ map: faceTex || null, vertexColors: true, roughness: 0.6 });
  m.onBeforeCompile = patchFaceShader;
  m.customProgramCacheKey = () => 'cast-face';
  return m;
}
/**
 * Private copy of a material with the warm "echo" glow of the memory figures. Material.clone()
 * drops the shader patches, so they are carried over by hand.
 */
export function echoMaterial(material) {
  const m = material.clone();
  m.onBeforeCompile = material.onBeforeCompile;
  m.customProgramCacheKey = material.customProgramCacheKey;
  if (m.isMeshStandardMaterial) {
    m.emissive = new THREE.Color(0x3a2a18);
    m.emissiveIntensity = 0.35;
  }
  return m;
}
