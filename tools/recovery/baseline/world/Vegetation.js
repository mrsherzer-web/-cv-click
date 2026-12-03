import * as THREE from 'three';
import { rng, clamp, noise2 } from '../core/utils.js';
import { FLATS, fenceRadius, PLACES } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';
const ICO0 = (() => {
  let e = new THREE.IcosahedronGeometry(1, 0).attributes.position;
  let t = [];
  for (let n = 0; n < e.count; n += 3) {
    t.push([
      [e.getX(n), e.getY(n), e.getZ(n)],
      [e.getX(n + 1), e.getY(n + 1), e.getZ(n + 1)],
      [e.getX(n + 2), e.getY(n + 2), e.getZ(n + 2)],
    ]);
  }
  return t;
})();
const ICO1 = (() => {
  let e = new THREE.IcosahedronGeometry(1, 1).attributes.position;
  let t = [];
  for (let n = 0; n < e.count; n += 3) {
    t.push([
      [e.getX(n), e.getY(n), e.getZ(n)],
      [e.getX(n + 1), e.getY(n + 1), e.getZ(n + 1)],
      [e.getX(n + 2), e.getY(n + 2), e.getZ(n + 2)],
    ]);
  }
  return t;
})();
function blob(e, t, n, r, i, a, o, s, c, l = 0, u = 0.18, d = 0) {
  let f = l ? ICO1 : ICO0;
  let p = (e) => `${e[0].toFixed(3)},${e[1].toFixed(3)},${e[2].toFixed(3)}`;
  let m = new Map();
  let h = (e) => {
    let c = p(e);
    if (!m.has(c)) {
      m.set(c, 1 + (t() - 0.5) * 2 * u);
    }
    let l = m.get(c);
    let f = e[1] < -0.2 ? e[1] * (1 - d) : e[1];
    return [n + e[0] * a * l, r + f * o * l, i + e[2] * s * l];
  };
  for (let n of f) {
    let r = c[Math.floor(t() * c.length)];
    e.setColor(r[0], r[1], r[2]);
    e.tri(h(n[0]), h(n[1]), h(n[2]));
  }
}
function trunk(e, t, n, r, i, a, o, s = 0, c = 6, l = [0.32, 0.24, 0.17]) {
  e.setColor(...l);
  let u = Math.cos(s) * i * 0.08;
  let d = Math.sin(s) * i * 0.08;
  for (let t = 0; t < c; t++) {
    let s = (t / c) * Math.PI * 2;
    let l = ((t + 1) / c) * Math.PI * 2;
    e.quad(
      [n + Math.cos(l) * a, 0, r + Math.sin(l) * a],
      [n + Math.cos(s) * a, 0, r + Math.sin(s) * a],
      [n + u + Math.cos(s) * o, i, r + d + Math.sin(s) * o],
      [n + u + Math.cos(l) * o, i, r + d + Math.sin(l) * o],
    );
  }
  return [n + u, i, r + d];
}
const COLORS = {
  pine: [
    [0.16, 0.25, 0.13],
    [0.2, 0.3, 0.15],
    [0.13, 0.21, 0.11],
    [0.24, 0.33, 0.17],
  ],
  olive: [
    [0.36, 0.4, 0.3],
    [0.42, 0.46, 0.34],
    [0.3, 0.35, 0.25],
    [0.46, 0.49, 0.38],
  ],
  cypress: [
    [0.1, 0.17, 0.09],
    [0.13, 0.2, 0.11],
    [0.08, 0.14, 0.08],
  ],
  bush: [
    [0.19, 0.3, 0.14],
    [0.23, 0.35, 0.16],
    [0.16, 0.26, 0.12],
  ],
  bougain: [
    [0.75, 0.1, 0.45],
    [0.82, 0.18, 0.55],
    [0.2, 0.32, 0.15],
    [0.62, 0.06, 0.38],
    [0.24, 0.36, 0.16],
  ],
  oleander: [
    [0.9, 0.55, 0.65],
    [0.22, 0.34, 0.17],
    [0.95, 0.9, 0.92],
    [0.18, 0.3, 0.14],
  ],
  lemon: [
    [0.2, 0.32, 0.14],
    [0.17, 0.28, 0.12],
    [0.85, 0.75, 0.15],
    [0.22, 0.35, 0.16],
  ],
  thistle: [
    [0.55, 0.47, 0.3],
    [0.48, 0.41, 0.27],
    [0.6, 0.52, 0.34],
  ],
  rock: [
    [0.62, 0.6, 0.55],
    [0.7, 0.68, 0.62],
    [0.55, 0.53, 0.49],
    [0.66, 0.63, 0.56],
  ],
};
function makePine(e) {
  let t = rng(e);
  let n = new GeoBuilder();
  let r = t.range(5.5, 8.5);
  let i = trunk(n, t, 0, 0, r, 0.28, 0.12, t() * 6.28, 6);
  for (let e = 0; e < 3; e++) {
    let e = t() * 6.28;
    let i = r * t.range(0.45, 0.8);
    n.setColor(0.3, 0.22, 0.15);
    n.tri([0, i, 0], [Math.cos(e) * 1.6, i + 1.1, Math.sin(e) * 1.6], [0.12, i + 0.3, 0.12]);
  }
  let a = t.int(5, 8);
  for (let e = 0; e < a; e++) {
    let e = t() * 6.28;
    let r = t.range(0.4, 2.2);
    blob(
      n,
      t,
      i[0] + Math.cos(e) * r,
      i[1] + t.range(-1.6, 0.9),
      i[2] + Math.sin(e) * r,
      t.range(1.4, 2.4),
      t.range(0.7, 1.1),
      t.range(1.4, 2.4),
      COLORS.pine,
      0,
      0.22,
      0.4,
    );
  }
  return n.toGeometry();
}
function makeOlive(e) {
  let t = rng(e);
  let n = new GeoBuilder();
  let r = trunk(n, t, 0, 0, t.range(1.6, 2.4), 0.32, 0.22, t() * 6.28, 7, [0.33, 0.29, 0.24]);
  for (let e = 0; e < 3; e++) {
    let e = t() * 6.28;
    n.setColor(0.33, 0.29, 0.24);
    n.tri([r[0], r[1] - 0.3, r[2]], [r[0] + Math.cos(e) * 1.2, r[1] + 0.9, r[2] + Math.sin(e) * 1.2], [r[0] + 0.1, r[1] + 0.2, r[2] - 0.1]);
  }
  let i = t.int(4, 6);
  for (let e = 0; e < i; e++) {
    let e = t() * 6.28;
    let i = t.range(0.3, 1.5);
    blob(
      n,
      t,
      r[0] + Math.cos(e) * i,
      r[1] + t.range(0.5, 1.6),
      r[2] + Math.sin(e) * i,
      t.range(1.1, 1.7),
      t.range(0.8, 1.1),
      t.range(1.1, 1.7),
      COLORS.olive,
      0,
      0.25,
      0.2,
    );
  }
  return n.toGeometry();
}
function makeCypress(e) {
  let t = rng(e);
  let n = new GeoBuilder();
  let r = t.range(7, 11);
  trunk(n, t, 0, 0, 1.2, 0.2, 0.16, 0, 5);
  blob(n, t, 0, r * 0.5 + 0.6, 0, t.range(0.9, 1.2), r * 0.5, t.range(0.9, 1.2), COLORS.cypress, 1, 0.08);
  return n.toGeometry();
}
function makeBigTree(e) {
  let t = rng(e);
  let n = new GeoBuilder();
  let r = trunk(n, t, 0, 0, t.range(9, 13), 0.32, 0.24, t() * 6.28, 7, [0.42, 0.37, 0.31]);
  n.setColor(0.42, 0.33, 0.2);
  for (let e = 0; e < 9; e++) {
    let t = (e / 9) * Math.PI * 2;
    n.tri(
      [r[0], r[1] - 0.2, r[2]],
      [r[0] + Math.cos(t) * 0.9, r[1] - 2.4, r[2] + Math.sin(t) * 0.9],
      [r[0] + Math.cos(t + 0.7) * 0.9, r[1] - 2.4, r[2] + Math.sin(t + 0.7) * 0.9],
    );
  }
  for (let e = 0; e < 14; e++) {
    let i = (e / 14) * Math.PI * 2 + t() * 0.2;
    let a = t.range(2.2, 3);
    let o = t.range(-0.4, 0.8);
    let s = t.range(0.25, 0.35);
    n.setColor(s * 0.8, s * 1.25, s * 0.6);
    let c = r[0] + Math.cos(i) * a;
    let l = r[2] + Math.sin(i) * a;
    let u = r[1] + o;
    let d = -Math.sin(i) * 0.9;
    let f = Math.cos(i) * 0.9;
    n.tri([r[0], r[1] + 0.2, r[2]], [c + d, u, l + f], [c - d, u, l - f]);
    n.tri([r[0], r[1] + 0.2, r[2]], [c - d, u, l - f], [c + d, u, l + f]);
  }
  return n.toGeometry();
}
function makeBush(e, t, n = 1) {
  let r = rng(e);
  let i = new GeoBuilder();
  let a = r.int(2, 4);
  for (let e = 0; e < a; e++) {
    let e = r() * 6.28;
    let a = r.range(0, 0.6) * n;
    blob(
      i,
      r,
      Math.cos(e) * a,
      r.range(0.5, 0.8) * n,
      Math.sin(e) * a,
      r.range(0.6, 0.9) * n,
      r.range(0.55, 0.8) * n,
      r.range(0.6, 0.9) * n,
      t,
      1,
      0.2,
      0.3,
    );
  }
  return i.toGeometry();
}
function makeRock(e) {
  let t = rng(e);
  let n = new GeoBuilder();
  blob(n, t, 0, 0.1, 0, t.range(0.7, 1.1), t.range(0.45, 0.7), t.range(0.7, 1.1), COLORS.rock, 1, 0.24, 0.5);
  return n.toGeometry();
}
function makeThistle(e) {
  let t = rng(e);
  let n = new GeoBuilder();
  for (let e = 0; e < 6; e++) {
    let e = t() * 6.28;
    let r = t.range(0.3, 0.7);
    let i = t.pick(COLORS.thistle);
    n.setColor(...i);
    n.tri([0, 0, 0], [Math.cos(e) * r * 0.4, r * 1.4, Math.sin(e) * r * 0.4], [Math.cos(e + 0.3) * r, r * 0.8, Math.sin(e + 0.3) * r]);
    n.tri([0, 0, 0], [Math.cos(e + 0.3) * r, r * 0.8, Math.sin(e + 0.3) * r], [Math.cos(e) * r * 0.4, r * 1.4, Math.sin(e) * r * 0.4]);
  }
  return n.toGeometry();
}
const CHUNK = 96;
export class InstancedSet {
  constructor(e, t, n, { cast: r = true, receive: i = true } = {}) {
    this.name = e;
    this.geometry = t;
    this.material = n;
    this.cast = r;
    this.receive = i;
    this.items = new Map();
  }
  add(e) {
    let t = e.elements[12];
    let n = e.elements[14];
    let r = `${Math.floor(t / CHUNK)},${Math.floor(n / CHUNK)}`;
    if (!this.items.has(r)) {
      this.items.set(r, []);
    }
    this.items.get(r).push(e.clone());
  }
  build(e, t) {
    for (let [n, r] of this.items) {
      let i = new THREE.InstancedMesh(this.geometry, this.material, r.length);
      r.forEach((e, t) => i.setMatrixAt(t, e));
      i.instanceMatrix.needsUpdate = true;
      i.castShadow = this.cast;
      i.receiveShadow = this.receive;
      i.computeBoundingSphere();
      i.name = `${this.name}:${n}`;
      e.add(i);
      t.push(i);
    }
  }
}
export class Vegetation {
  constructor(e, t, n, r) {
    this.hm = e;
    this.group = new THREE.Group();
    this.group.name = 'vegetation';
    this.chunks = [];
    let i = r === 'low' ? 0.5 : r === 'medium' ? 0.75 : 1;
    let a = t.foliage;
    let o = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      flatShading: true,
    });
    let s = {
      pine: [1, 2, 3].map((e) => new InstancedSet('pine', makePine(100 + e), a)),
      olive: [1, 2, 3].map((e) => new InstancedSet('olive', makeOlive(200 + e), a)),
      cypress: [1, 2].map((e) => new InstancedSet('cypress', makeCypress(300 + e), a)),
      palm: [1, 2].map((e) => new InstancedSet('palm', makeBigTree(400 + e), a)),
      bush: [1, 2].map((e) => new InstancedSet('bush', makeBush(500 + e, COLORS.bush), a)),
      bougain: [1, 2].map((e) => new InstancedSet('bougain', makeBush(600 + e, COLORS.bougain, 0.9), a)),
      oleander: [1].map((e) => new InstancedSet('oleander', makeBush(700 + e, COLORS.oleander, 1.1), a)),
      lemon: [1].map((e) => new InstancedSet('lemon', makeBush(800 + e, COLORS.lemon, 1.5), a)),
      thistle: [1, 2].map(
        (e) =>
          new InstancedSet('thistle', makeThistle(900 + e), a, {
            cast: false,
          }),
      ),
      rock: [1, 2, 3].map((e) => new InstancedSet('rock', makeRock(1000 + e), o)),
    };
    this.kinds = s;
    let c = rng(777);
    let l = new THREE.Matrix4();
    let u = new THREE.Quaternion();
    let d = new THREE.Euler();
    let f = new THREE.Vector3();
    let p = new THREE.Vector3();
    let m = (t, r, i, a = 1, o = 0, m = 0) => {
      let h = e.heightAt(r, i) - o;
      d.set(0, c() * Math.PI * 2, 0);
      u.setFromEuler(d);
      f.set(a * c.range(0.85, 1.15), a * c.range(0.85, 1.15), a * c.range(0.85, 1.15));
      p.set(r, h, i);
      l.compose(p, u, f);
      c.pick(s[t]).add(l);
      if (m) {
        n.circle(r, i, m * a, h - 1, h + 3.5, {
          tag: 'tree',
          seeThrough: t !== 'rock',
        });
      }
    };
    let h = (t, n, r = 3.5) => {
      if (e.asphaltDist(t, n) < r || e.pavedDist(t, n) < 1.5) {
        return false;
      }
      for (let e of FLATS) {
        if (Math.hypot(t - e.x, n - e.z) < e.r * 0.8) {
          return false;
        }
      }
      return true;
    };
    this.free = h;
    this.put = m;
    for (let e = -470; e < 470; e += 9) {
      for (let t = -470; t < 470; t += 9) {
        let n = e + c.range(-4, 4);
        let r = t + c.range(-4, 4);
        if (Math.hypot(n, r) < fenceRadius(Math.atan2(r, n)) + 6) {
          continue;
        }
        let a = +(r < -120);
        let o = clamp(noise2(n * 0.01, r * 0.01) * 0.6 + 0.35 + a * 0.45 - (n < -250 ? 0.35 : 0), 0, 1);
        if (c() < o * 0.8 * i && h(n, r, 2.5)) {
          m('pine', n, r, c.range(0.85, 1.3), 0.1, 0.35);
        } else if (c() < i * 0.12 && h(n, r, 2)) {
          m('rock', n, r, c.range(0.5, 1.6), 0.35, 0.6);
        } else if (c() < i * 0.25) {
          m('thistle', n, r, c.range(0.8, 1.4));
        } else if (c() < i * 0.08) {
          m('bush', n, r, c.range(0.6, 1.1), 0, 0);
        }
      }
    }
    for (let e = -460; e < -60; e += 7) {
      for (let t = 260; t < 470; t += 7) {
        let n = e + c.range(-0.8, 0.8);
        let r = t + c.range(-0.8, 0.8);
        if (!(Math.hypot(n, r) < fenceRadius(Math.atan2(r, n)) + 8) && !(noise2(n * 0.012, r * 0.012) < -0.25)) {
          if (c() < 0.85 && h(n, r, 3)) {
            m('olive', n, r, c.range(0.8, 1.2), 0.1, 0.35);
          }
        }
      }
    }
    for (let e = 0; e < 40; e++) {
      let e = c() * Math.PI * 2;
      let t = c.range(14, 45);
      let n = PLACES.ruins.x + Math.cos(e) * t;
      let r = PLACES.ruins.z + Math.sin(e) * t;
      if (h(n, r, 2)) {
        m(c.chance(0.5) ? 'olive' : 'rock', n, r, c.range(0.7, 1.3), 0.2, 0.4);
      }
    }
    for (let e = 0; e < Math.PI * 2; e += 0.028) {
      let t = fenceRadius(e) - 4;
      let n = Math.cos(e) * t;
      let r = Math.sin(e) * t;
      if (c() < 0.55 && h(n, r, 4)) {
        m(c.chance(0.7) ? 'pine' : 'cypress', n, r, c.range(0.8, 1.1), 0.1, 0.35);
      }
    }
    for (let e = 0; e < 70; e++) {
      let e = c() * Math.PI * 2;
      let t = c.range(20, 95);
      let n = Math.cos(e) * t;
      let r = Math.sin(e) * t;
      if (h(n, r, 3.5)) {
        if (
          !(Math.hypot(n - PLACES.waterTower.x, r - PLACES.waterTower.z) < 10) &&
          !(Math.hypot(n - PLACES.court.x, r - PLACES.court.z) < 16) &&
          !(Math.hypot(n - PLACES.youthClub.x, r - PLACES.youthClub.z) < 12) &&
          !(Math.hypot(n - PLACES.grocery.x, r - PLACES.grocery.z) < 12) &&
          !(Math.hypot(n - PLACES.matnas.x, r - PLACES.matnas.z) < 14) &&
          !(Math.hypot(n - PLACES.synagogue.x, r - PLACES.synagogue.z) < 11) &&
          !(Math.hypot(n - PLACES.playground.x, r - PLACES.playground.z) < 13)
        ) {
          m(c.pick(['pine', 'olive', 'olive', 'cypress', 'bush', 'oleander']), n, r, c.range(0.8, 1.15), 0.1, 0.35);
        }
      }
    }
    for (let e = 0; e < 8; e++) {
      let t = (e / 8) * Math.PI * 2 + 0.2;
      let n = Math.cos(t) * 23;
      let r = Math.sin(t) * 23;
      if (h(n, r, 1.6)) {
        m('palm', n, r, c.range(0.9, 1.1), 0.1, 0.3);
      }
    }
    for (let e = 0; e < 16; e++) {
      let t = e / 16;
      let n = 196 - t * 140;
      let r = 163 - t * 118;
      for (let e of [-1, 1]) {
        let t = n + e * 7.5 * 0.64;
        let i = r - e * 7.5 * 0.77;
        if (h(t, i, 2.2)) {
          m('cypress', t, i, c.range(0.9, 1.1), 0.1, 0.3);
        }
      }
    }
  }
  plantYard(e, t) {
    let n = rng(e.seed + 5);
    let r = Math.cos(e.rot);
    let i = Math.sin(e.rot);
    let a = (t, n) => [e.x + t * r + n * i, e.z - t * i + n * r];
    let o = ['olive', 'lemon', 'palm', 'cypress', 'olive', 'lemon', 'pine'];
    let s = n.int(1, 3);
    for (let r = 0; r < s; r++) {
      let r = n.range(-e.W / 2 + 2, e.W / 2 - 2);
      let i = n.range(-e.D / 2 + 1.5, t.hz - t.d / 2 - 1.2);
      if (i > -e.D / 2 + 0.5) {
        let [e, t] = a(r, i);
        this.put(n.pick(o), e, t, n.range(0.7, 1), 0.05, 0.3);
      }
    }
    let c = e.D / 2 - 0.9;
    for (let r = -e.W / 2 + 1.2; r < e.W / 2 - 1; r += n.range(1.6, 3.2)) {
      if (n() < 0.45) {
        let [e, i] = a(r, c);
        if (Math.hypot(e - t.door.x, i - t.door.z) < 2 || (t.hasDrive && Math.hypot(e - t.drive.x, i - t.drive.z) < 3)) {
          continue;
        }
        this.put(n.chance(0.45) ? 'bougain' : n.chance(0.5) ? 'oleander' : 'bush', e, i, n.range(0.7, 1.1));
      }
    }
  }
  finish() {
    for (let e of Object.values(this.kinds)) {
      for (let t of e) {
        t.build(this.group, this.chunks);
      }
    }
  }
  updateCulling(e, t) {
    let n = t + CHUNK;
    for (let t of this.chunks) {
      let r = t.boundingSphere;
      t.visible = !r || r.center.distanceTo(e) - r.radius < n;
    }
  }
}
