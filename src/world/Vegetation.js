import * as THREE from 'three';
import { rng, clamp, noise2 } from '../core/utils.js';
import { FLATS, fenceRadius, PLACES } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';

const ICO0 = (() => {
  let e = new THREE.IcosahedronGeometry(1, 0).attributes.position,
    t = [];
  for (let n = 0; n < e.count; n += 3) t.push([[e.getX(n), e.getY(n), e.getZ(n)], [e.getX(n + 1), e.getY(n + 1), e.getZ(n + 1)], [e.getX(n + 2), e.getY(n + 2), e.getZ(n + 2)]]);
  return t;
})();

const ICO1 = (() => {
  let e = new THREE.IcosahedronGeometry(1, 1).attributes.position,
    t = [];
  for (let n = 0; n < e.count; n += 3) t.push([[e.getX(n), e.getY(n), e.getZ(n)], [e.getX(n + 1), e.getY(n + 1), e.getZ(n + 1)], [e.getX(n + 2), e.getY(n + 2), e.getZ(n + 2)]]);
  return t;
})();

function blob(e, t, n, r, i, a, o, s, c, l = 0, u = .18, d = 0) {
  let f = l ? ICO1 : ICO0,
    p = e => `${e[0].toFixed(3)},${e[1].toFixed(3)},${e[2].toFixed(3)}`,
    m = new Map(),
    h = e => {
      let c = p(e);
      m.has(c) || m.set(c, 1 + (t() - .5) * 2 * u);
      let l = m.get(c),
        f = e[1] < -.2 ? e[1] * (1 - d) : e[1];
      return [n + e[0] * a * l, r + f * o * l, i + e[2] * s * l];
    };
  for (let n of f) {
    let r = c[Math.floor(t() * c.length)];
    e.setColor(r[0], r[1], r[2]), e.tri(h(n[0]), h(n[1]), h(n[2]));
  }
}

function trunk(e, t, n, r, i, a, o, s = 0, c = 6, l = [.32, .24, .17]) {
  e.setColor(...l);
  let u = Math.cos(s) * i * .08,
    d = Math.sin(s) * i * .08;
  for (let t = 0; t < c; t++) {
    let s = t / c * Math.PI * 2,
      l = (t + 1) / c * Math.PI * 2;
    e.quad([n + Math.cos(l) * a, 0, r + Math.sin(l) * a], [n + Math.cos(s) * a, 0, r + Math.sin(s) * a], [n + u + Math.cos(s) * o, i, r + d + Math.sin(s) * o], [n + u + Math.cos(l) * o, i, r + d + Math.sin(l) * o]);
  }
  return [n + u, i, r + d];
}

const COLORS = {
  pine: [[.16, .25, .13], [.2, .3, .15], [.13, .21, .11], [.24, .33, .17]],
  olive: [[.36, .4, .3], [.42, .46, .34], [.3, .35, .25], [.46, .49, .38]],
  cypress: [[.1, .17, .09], [.13, .2, .11], [.08, .14, .08]],
  bush: [[.19, .3, .14], [.23, .35, .16], [.16, .26, .12]],
  bougain: [[.75, .1, .45], [.82, .18, .55], [.2, .32, .15], [.62, .06, .38], [.24, .36, .16]],
  oleander: [[.9, .55, .65], [.22, .34, .17], [.95, .9, .92], [.18, .3, .14]],
  lemon: [[.2, .32, .14], [.17, .28, .12], [.85, .75, .15], [.22, .35, .16]],
  thistle: [[.55, .47, .3], [.48, .41, .27], [.6, .52, .34]],
  rock: [[.62, .6, .55], [.7, .68, .62], [.55, .53, .49], [.66, .63, .56]]
};

function makePine(e) {
  let t = rng(e),
    n = new GeoBuilder(),
    r = t.range(5.5, 8.5),
    i = trunk(n, t, 0, 0, r, .28, .12, t() * 6.28, 6);
  for (let e = 0; e < 3; e++) {
    let e = t() * 6.28,
      i = r * t.range(.45, .8);
    n.setColor(.3, .22, .15), n.tri([0, i, 0], [Math.cos(e) * 1.6, i + 1.1, Math.sin(e) * 1.6], [.12, i + .3, .12]);
  }
  let a = t.int(5, 8);
  for (let e = 0; e < a; e++) {
    let e = t() * 6.28,
      r = t.range(.4, 2.2);
    blob(n, t, i[0] + Math.cos(e) * r, i[1] + t.range(-1.6, .9), i[2] + Math.sin(e) * r, t.range(1.4, 2.4), t.range(.7, 1.1), t.range(1.4, 2.4), COLORS.pine, 0, .22, .4);
  }
  return n.toGeometry();
}

function makeOlive(e) {
  let t = rng(e),
    n = new GeoBuilder(),
    r = trunk(n, t, 0, 0, t.range(1.6, 2.4), .32, .22, t() * 6.28, 7, [.33, .29, .24]);
  for (let e = 0; e < 3; e++) {
    let e = t() * 6.28;
    n.setColor(.33, .29, .24), n.tri([r[0], r[1] - .3, r[2]], [r[0] + Math.cos(e) * 1.2, r[1] + .9, r[2] + Math.sin(e) * 1.2], [r[0] + .1, r[1] + .2, r[2] - .1]);
  }
  let i = t.int(4, 6);
  for (let e = 0; e < i; e++) {
    let e = t() * 6.28,
      i = t.range(.3, 1.5);
    blob(n, t, r[0] + Math.cos(e) * i, r[1] + t.range(.5, 1.6), r[2] + Math.sin(e) * i, t.range(1.1, 1.7), t.range(.8, 1.1), t.range(1.1, 1.7), COLORS.olive, 0, .25, .2);
  }
  return n.toGeometry();
}

function makeCypress(e) {
  let t = rng(e),
    n = new GeoBuilder(),
    r = t.range(7, 11);
  return trunk(n, t, 0, 0, 1.2, .2, .16, 0, 5), blob(n, t, 0, r * .5 + .6, 0, t.range(.9, 1.2), r * .5, t.range(.9, 1.2), COLORS.cypress, 1, .08), n.toGeometry();
}

function makeBigTree(e) {
  let t = rng(e),
    n = new GeoBuilder(),
    r = trunk(n, t, 0, 0, t.range(9, 13), .32, .24, t() * 6.28, 7, [.42, .37, .31]);
  n.setColor(.42, .33, .2);
  for (let e = 0; e < 9; e++) {
    let t = e / 9 * Math.PI * 2;
    n.tri([r[0], r[1] - .2, r[2]], [r[0] + Math.cos(t) * .9, r[1] - 2.4, r[2] + Math.sin(t) * .9], [r[0] + Math.cos(t + .7) * .9, r[1] - 2.4, r[2] + Math.sin(t + .7) * .9]);
  }
  for (let e = 0; e < 14; e++) {
    let i = e / 14 * Math.PI * 2 + t() * .2,
      a = t.range(2.2, 3),
      o = t.range(-.4, .8),
      s = t.range(.25, .35);
    n.setColor(s * .8, s * 1.25, s * .6);
    let c = r[0] + Math.cos(i) * a,
      l = r[2] + Math.sin(i) * a,
      u = r[1] + o,
      d = -Math.sin(i) * .9,
      f = Math.cos(i) * .9;
    n.tri([r[0], r[1] + .2, r[2]], [c + d, u, l + f], [c - d, u, l - f]), n.tri([r[0], r[1] + .2, r[2]], [c - d, u, l - f], [c + d, u, l + f]);
  }
  return n.toGeometry();
}

function makeBush(e, t, n = 1) {
  let r = rng(e),
    i = new GeoBuilder(),
    a = r.int(2, 4);
  for (let e = 0; e < a; e++) {
    let e = r() * 6.28,
      a = r.range(0, .6) * n;
    blob(i, r, Math.cos(e) * a, r.range(.5, .8) * n, Math.sin(e) * a, r.range(.6, .9) * n, r.range(.55, .8) * n, r.range(.6, .9) * n, t, 1, .2, .3);
  }
  return i.toGeometry();
}

function makeRock(e) {
  let t = rng(e),
    n = new GeoBuilder();
  return blob(n, t, 0, .1, 0, t.range(.7, 1.1), t.range(.45, .7), t.range(.7, 1.1), COLORS.rock, 1, .24, .5), n.toGeometry();
}

function makeThistle(e) {
  let t = rng(e),
    n = new GeoBuilder();
  for (let e = 0; e < 6; e++) {
    let e = t() * 6.28,
      r = t.range(.3, .7),
      i = t.pick(COLORS.thistle);
    n.setColor(...i), n.tri([0, 0, 0], [Math.cos(e) * r * .4, r * 1.4, Math.sin(e) * r * .4], [Math.cos(e + .3) * r, r * .8, Math.sin(e + .3) * r]), n.tri([0, 0, 0], [Math.cos(e + .3) * r, r * .8, Math.sin(e + .3) * r], [Math.cos(e) * r * .4, r * 1.4, Math.sin(e) * r * .4]);
  }
  return n.toGeometry();
}

const CHUNK = 96;

export class InstancedSet {
  constructor(e, t, n, {
    cast: r = !0,
    receive: i = !0
  } = {}) {
    this.name = e, this.geometry = t, this.material = n, this.cast = r, this.receive = i, this.items = new Map();
  }
  add(e) {
    let t = e.elements[12],
      n = e.elements[14],
      r = `${Math.floor(t / CHUNK)},${Math.floor(n / CHUNK)}`;
    this.items.has(r) || this.items.set(r, []), this.items.get(r).push(e.clone());
  }
  build(e, t) {
    for (let [n, r] of this.items) {
      let i = new THREE.InstancedMesh(this.geometry, this.material, r.length);
      r.forEach((e, t) => i.setMatrixAt(t, e)), i.instanceMatrix.needsUpdate = !0, i.castShadow = this.cast, i.receiveShadow = this.receive, i.computeBoundingSphere(), i.name = `${this.name}:${n}`, e.add(i), t.push(i);
    }
  }
}

export class Vegetation {
  constructor(e, t, n, r) {
    this.hm = e, this.group = new THREE.Group(), this.group.name = "vegetation", this.chunks = [];
    let i = r === "low" ? .5 : r === "medium" ? .75 : 1,
      a = t.foliage,
      o = new THREE.MeshStandardMaterial({
        vertexColors: !0,
        roughness: .95,
        flatShading: !0
      }),
      s = {
        pine: [1, 2, 3].map(e => new InstancedSet("pine", makePine(100 + e), a)),
        olive: [1, 2, 3].map(e => new InstancedSet("olive", makeOlive(200 + e), a)),
        cypress: [1, 2].map(e => new InstancedSet("cypress", makeCypress(300 + e), a)),
        palm: [1, 2].map(e => new InstancedSet("palm", makeBigTree(400 + e), a)),
        bush: [1, 2].map(e => new InstancedSet("bush", makeBush(500 + e, COLORS.bush), a)),
        bougain: [1, 2].map(e => new InstancedSet("bougain", makeBush(600 + e, COLORS.bougain, .9), a)),
        oleander: [1].map(e => new InstancedSet("oleander", makeBush(700 + e, COLORS.oleander, 1.1), a)),
        lemon: [1].map(e => new InstancedSet("lemon", makeBush(800 + e, COLORS.lemon, 1.5), a)),
        thistle: [1, 2].map(e => new InstancedSet("thistle", makeThistle(900 + e), a, {
          cast: !1
        })),
        rock: [1, 2, 3].map(e => new InstancedSet("rock", makeRock(1e3 + e), o))
      };
    this.kinds = s;
    let c = rng(777),
      l = new THREE.Matrix4(),
      u = new THREE.Quaternion(),
      d = new THREE.Euler(),
      f = new THREE.Vector3(),
      p = new THREE.Vector3(),
      m = (t, r, i, a = 1, o = 0, m = 0) => {
        let h = e.heightAt(r, i) - o;
        d.set(0, c() * Math.PI * 2, 0), u.setFromEuler(d), f.set(a * c.range(.85, 1.15), a * c.range(.85, 1.15), a * c.range(.85, 1.15)), p.set(r, h, i), l.compose(p, u, f), c.pick(s[t]).add(l), m && n.circle(r, i, m * a, h - 1, h + 3.5, {
          tag: "tree",
          seeThrough: t !== "rock"
        });
      },
      h = (t, n, r = 3.5) => {
        if (e.asphaltDist(t, n) < r || e.pavedDist(t, n) < 1.5) return !1;
        for (let e of FLATS) if (Math.hypot(t - e.x, n - e.z) < e.r * .8) return !1;
        return !0;
      };
    this.free = h, this.put = m;
    for (let e = -470; e < 470; e += 9) for (let t = -470; t < 470; t += 9) {
      let n = e + c.range(-4, 4),
        r = t + c.range(-4, 4);
      if (Math.hypot(n, r) < fenceRadius(Math.atan2(r, n)) + 6) continue;
      let a = +(r < -120),
        o = clamp(noise2(n * .01, r * .01) * .6 + .35 + a * .45 - (n < -250 ? .35 : 0), 0, 1);
      c() < o * .8 * i && h(n, r, 2.5) ? m("pine", n, r, c.range(.85, 1.3), .1, .35) : c() < .12 * i && h(n, r, 2) ? m("rock", n, r, c.range(.5, 1.6), .35, .6) : c() < .25 * i ? m("thistle", n, r, c.range(.8, 1.4)) : c() < .08 * i && m("bush", n, r, c.range(.6, 1.1), 0, 0);
    }
    for (let e = -460; e < -60; e += 7) for (let t = 260; t < 470; t += 7) {
      let n = e + c.range(-.8, .8),
        r = t + c.range(-.8, .8);
      Math.hypot(n, r) < fenceRadius(Math.atan2(r, n)) + 8 || noise2(n * .012, r * .012) < -.25 || c() < .85 && h(n, r, 3) && m("olive", n, r, c.range(.8, 1.2), .1, .35);
    }
    for (let e = 0; e < 40; e++) {
      let e = c() * Math.PI * 2,
        t = c.range(14, 45),
        n = PLACES.ruins.x + Math.cos(e) * t,
        r = PLACES.ruins.z + Math.sin(e) * t;
      h(n, r, 2) && m(c.chance(.5) ? "olive" : "rock", n, r, c.range(.7, 1.3), .2, .4);
    }
    for (let e = 0; e < Math.PI * 2; e += .028) {
      let t = fenceRadius(e) - 4,
        n = Math.cos(e) * t,
        r = Math.sin(e) * t;
      c() < .55 && h(n, r, 4) && m(c.chance(.7) ? "pine" : "cypress", n, r, c.range(.8, 1.1), .1, .35);
    }
    for (let e = 0; e < 70; e++) {
      let e = c() * Math.PI * 2,
        t = c.range(20, 95),
        n = Math.cos(e) * t,
        r = Math.sin(e) * t;
      h(n, r, 3.5) && (Math.hypot(n - PLACES.waterTower.x, r - PLACES.waterTower.z) < 10 || Math.hypot(n - PLACES.court.x, r - PLACES.court.z) < 16 || Math.hypot(n - PLACES.youthClub.x, r - PLACES.youthClub.z) < 12 || Math.hypot(n - PLACES.grocery.x, r - PLACES.grocery.z) < 12 || Math.hypot(n - PLACES.matnas.x, r - PLACES.matnas.z) < 14 || Math.hypot(n - PLACES.synagogue.x, r - PLACES.synagogue.z) < 11 || Math.hypot(n - PLACES.playground.x, r - PLACES.playground.z) < 13 || m(c.pick(["pine", "olive", "olive", "cypress", "bush", "oleander"]), n, r, c.range(.8, 1.15), .1, .35));
    }
    for (let e = 0; e < 8; e++) {
      let t = e / 8 * Math.PI * 2 + .2,
        n = Math.cos(t) * 23,
        r = Math.sin(t) * 23;
      h(n, r, 1.6) && m("palm", n, r, c.range(.9, 1.1), .1, .3);
    }
    for (let e = 0; e < 16; e++) {
      let t = e / 16,
        n = 196 - t * 140,
        r = 163 - t * 118;
      for (let e of [-1, 1]) {
        let t = n + e * 7.5 * .64,
          i = r - e * 7.5 * .77;
        h(t, i, 2.2) && m("cypress", t, i, c.range(.9, 1.1), .1, .3);
      }
    }
  }
  plantYard(e, t) {
    let n = rng(e.seed + 5),
      r = Math.cos(e.rot),
      i = Math.sin(e.rot),
      a = (t, n) => [e.x + t * r + n * i, e.z - t * i + n * r],
      o = ["olive", "lemon", "palm", "cypress", "olive", "lemon", "pine"],
      s = n.int(1, 3);
    for (let r = 0; r < s; r++) {
      let r = n.range(-e.W / 2 + 2, e.W / 2 - 2),
        i = n.range(-e.D / 2 + 1.5, t.hz - t.d / 2 - 1.2);
      if (i > -e.D / 2 + .5) {
        let [e, t] = a(r, i);
        this.put(n.pick(o), e, t, n.range(.7, 1), .05, .3);
      }
    }
    let c = e.D / 2 - .9;
    for (let r = -e.W / 2 + 1.2; r < e.W / 2 - 1; r += n.range(1.6, 3.2)) if (n() < .45) {
      let [e, i] = a(r, c);
      if (Math.hypot(e - t.door.x, i - t.door.z) < 2 || t.hasDrive && Math.hypot(e - t.drive.x, i - t.drive.z) < 3) continue;
      this.put(n.chance(.45) ? "bougain" : n.chance(.5) ? "oleander" : "bush", e, i, n.range(.7, 1.1));
    }
  }
  finish() {
    for (let e of Object.values(this.kinds)) for (let t of e) t.build(this.group, this.chunks);
  }
  updateCulling(e, t) {
    let n = t + CHUNK;
    for (let t of this.chunks) {
      let r = t.boundingSphere;
      t.visible = !r || r.center.distanceTo(e) - r.radius < n;
    }
  }
}
