import * as THREE from 'three';
import { rng, resamplePolyline } from '../core/utils.js';
import { STREETS, fenceRadius, PLACES, FENCE_GATE } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';
import { BuildCtx } from './BuildCtx.js';

const CAR_COLORS = [0xf2f2f0, 0xe8e8e6, 0xbfc3c7, 0x9aa0a6, 0x2b2e33, 0x1d2a44, 0x7a1f1f, 0xd9d4c6, 0x3c4a3a, 0xffffff];

function carGeometry(e = 0) {
  let t = new GeoBuilder(),
    n = e === 1 ? 4.7 : 4.3,
    r = 1.8,
    i = e === 1 ? .85 : .75;
  t.setColor(1, 1, 1), t.box(0, .35 + i / 2, 0, r, i, n, {
    uvs: 1
  });
  let a = e === 1 ? 2.6 : 2.2,
    o = e === 1 ? -.2 : -.1,
    s = .35 + i,
    c = s + .62,
    l = r / 2 - .08,
    u = r / 2 - .2,
    d = o - a / 2,
    f = o + a / 2,
    p = d + .35,
    m = f - .55;
  t.setColor(.08, .09, .11), t.quad([-.8200000000000001, s, f], [l, s, f], [u, c, m], [-.7, c, m]), t.quad([l, s, d], [-.8200000000000001, s, d], [-.7, c, p], [u, c, p]), t.quad([l, s, f], [l, s, d], [u, c, p], [u, c, m]), t.quad([-.8200000000000001, s, d], [-.8200000000000001, s, f], [-.7, c, m], [-.7, c, p]), t.setColor(1, 1, 1), t.quad([-.7, c, m], [u, c, m], [u, c, p], [-.7, c, p]), t.setColor(.05, .05, .05);
  for (let e of [-1, 1]) for (let i of [-1, 1]) t.setTransform(e * (r / 2 - .12), .33, i * (n / 2 - .75), Math.PI / 2), t.cylinderX(0, 0, 0, .33, .24, 8);
  return t.setTransform(0, 0, 0, 0), t.setColor(1.6, 1.5, 1.2), t.box(-.6, .35 + i * .65, n / 2 + .01, .35, .12, .02), t.box(.6, .35 + i * .65, n / 2 + .01, .35, .12, .02), t.setColor(.6, .02, .02), t.box(-.65, .35 + i * .7, -n / 2 - .01, .3, .12, .02), t.box(.65, .35 + i * .7, -n / 2 - .01, .3, .12, .02), t.setColor(.95, .78, .1), t.box(0, .5, n / 2 + .02, .52, .12, .02), t.box(0, .55, -n / 2 - .02, .52, .12, .02), {
    geo: t.toGeometry(),
    L: n,
    W: r
  };
}

export class Props {
  constructor(e, t, n) {
    this.ctx = e;
    let r = rng(9001),
      i = e.hm;
    this.group = new THREE.Group(), this.group.name = "props";
    let a = [carGeometry(0), carGeometry(1)],
      o = new THREE.MeshStandardMaterial({
        vertexColors: !0,
        roughness: .35,
        metalness: .55
      }),
      s = [[], []],
      c = (t, n, o) => {
        let c = r.int(0, 1);
        s[c].push({
          x: t,
          z: n,
          rot: o,
          y: i.heightAt(t, n),
          color: r.pick(CAR_COLORS)
        }), e.colliders.box(t, n, a[c].W / 2, a[c].L / 2, o, i.heightAt(t, n) - 1, i.heightAt(t, n) + 1.6, {
          tag: "car"
        });
      };
    for (let e of t) e.info.hasDrive && r() < .6 && c(e.info.drive.x, e.info.drive.z, e.plot.rot + (r() < .5 ? 0 : Math.PI));
    for (let e of STREETS) {
      if (e.main) continue;
      let t = e.dense;
      for (let n = 4; n < t.length - 4; n += r.int(9, 26)) {
        if (r() > .35) continue;
        let i = t[n - 1],
          a = t[n + 1],
          o = a[0] - i[0],
          s = a[1] - i[1],
          l = Math.hypot(o, s);
        o /= l, s /= l;
        let u = r.sign(),
          d = t[n][0] - s * u * (e.half - 1.15),
          f = t[n][1] + o * u * (e.half - 1.15);
        Math.hypot(d, f) > 290 || c(d, f, Math.atan2(o, s));
      }
    }
    for (let e = 0; e < 4; e++) c(-30 + e * 2.6, -1.5, Math.PI / 2 + .05 * e);
    this.cars = [], s.forEach((e, t) => {
      if (!e.length) return;
      let n = new THREE.InstancedMesh(a[t].geo, o, e.length),
        r = new THREE.Matrix4(),
        i = new THREE.Quaternion(),
        s = new THREE.Color();
      e.forEach((e, t) => {
        i.setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.rot), r.compose(new THREE.Vector3(e.x, e.y + .02, e.z), i, new THREE.Vector3(1, 1, 1)), n.setMatrixAt(t, r), n.setColorAt(t, s.set(e.color));
      }), n.castShadow = !0, n.receiveShadow = !0, n.computeBoundingSphere(), this.group.add(n), this.cars.push(...e);
    });
    for (let e of STREETS) {
      let t = e.dense;
      for (let n = 6; n < t.length - 6; n += r.int(18, 34)) {
        let a = t[n - 1],
          o = t[n + 1],
          s = o[0] - a[0],
          c = o[1] - a[1],
          l = Math.hypot(s, c);
        s /= l, c /= l;
        let u = r.sign(),
          d = e.half + 1,
          f = t[n][0] - c * u * d,
          p = t[n][1] + s * u * d;
        Math.hypot(f, p) > 292 || i.asphaltDist(f, p) < .5 || (Math.atan2(-c * u, s * u) + Math.PI / 2, r() < .55 ? this.greenBin(f, p, Math.atan2(c * u, -s * u)) : r() < .4 && this.bench(f, p, Math.atan2(c * u, -s * u) + Math.PI));
      }
      let n = t[Math.min(6, t.length - 1)],
        a = t[Math.min(7, t.length - 1)],
        o = a[0] - n[0],
        s = a[1] - n[1],
        c = Math.hypot(o, s) || 1;
      this.streetSign(n[0] + s / c * (e.half + 1.4), n[1] - o / c * (e.half + 1.4), Math.atan2(o, s) + Math.PI / 2, e.name);
    }
    this.bottleCage(-22, -14, .3), this.greenBin(-24, -16, .3), this.greenBin(-26.2, -16.6, .3), this.mailboxes(12, -18, -.6);
    for (let e = 0; e < 6; e++) {
      let t = e / 6 * Math.PI * 2 + .5;
      this.bench(Math.cos(t) * 16.5, Math.sin(t) * 16.5, -t + Math.PI / 2);
    }
    this.fence(n), this.gate(), this.busStop(), this.playground(), this.court(), this.speedBumps();
  }
  greenBin(e, t, n) {
    let r = this.ctx,
      i = r.place(e, t, n, ["plain"]),
      a = r.g("plain");
    a.setColor(.1, .3, .16), a.box(0, .65, 0, 1.3, 1.1, 1), a.setColor(.08, .24, .13), a.box(0, 1.24, -.02, 1.36, .08, 1.06), a.setColor(.04, .04, .04);
    for (let e of [-1, 1]) for (let t of [-1, 1]) a.box(e * .5, .06, t * .38, .1, .12, .1);
    r.colliders.box(e, t, .68, .52, n, i - 1, i + 1.3, {
      tag: "bin"
    });
  }
  bottleCage(e, t, n) {
    let r = this.ctx,
      i = r.place(e, t, n, ["trim"]),
      a = r.g("trim");
    a.setColor(.95, .45, .08);
    for (let e = 0; e <= 6; e++) a.box(-.9 + e * .3, 1, .6, .04, 2, .04);
    for (let e = 0; e <= 6; e++) a.box(-.9 + e * .3, 1, -.6, .04, 2, .04);
    for (let e = 0; e <= 4; e++) a.box(.9, 1, -.6 + e * .3, .04, 2, .04), a.box(-.9, 1, -.6 + e * .3, .04, 2, .04);
    for (let e of [.05, 1, 1.98]) a.box(0, e, .6, 1.84, .05, .05), a.box(0, e, -.6, 1.84, .05, .05), a.box(.9, e, 0, .05, .05, 1.24), a.box(-.9, e, 0, .05, .05, 1.24);
    a.setColor(.2, .45, .25), a.box(0, .45, 0, 1.6, .8, 1), r.colliders.box(e, t, .95, .65, n, i - 1, i + 2, {
      tag: "cage"
    });
  }
  bench(e, t, n) {
    let r = this.ctx,
      i = r.place(e, t, n, ["wood", "trim"]),
      a = r.g("wood"),
      o = r.g("trim");
    a.setColor(.85, .75, .6), a.box(0, .45, 0, 1.8, .06, .45, {
      uvs: .6
    }), a.box(0, .75, -.24, 1.8, .3, .05, {
      uvs: .6
    }), o.setColor(.18, .2, .22);
    for (let e of [-.75, .75]) o.box(e, .22, 0, .06, .45, .4), o.box(e, .62, -.24, .06, .4, .05);
    r.colliders.box(e, t, .9, .28, n, i - 1, i + .5, {
      tag: "bench"
    });
  }
  streetSign(e, t, n, r) {
    let i = this.ctx,
      a = i.place(e, t, n, ["trim"]),
      o = i.g("trim");
    o.setColor(.45, .47, .5), o.cylinder(0, 0, 0, .04, 2.6, 6);
    let s = i.tex.sign(r, {
        w: 512,
        h: 128,
        bg: "#1f4f9c",
        fg: "#ffffff",
        border: "#ffffff",
        size: 70
      }),
      c = new THREE.MeshStandardMaterial({
        map: s,
        roughness: .5,
        emissive: 0xffffff,
        emissiveMap: s,
        emissiveIntensity: .06
      }),
      l = new THREE.Mesh(new THREE.PlaneGeometry(1, .25), c),
      u = new THREE.Mesh(new THREE.PlaneGeometry(1, .25), c);
    u.rotation.y = Math.PI;
    let d = new THREE.Group();
    d.add(l, u), d.position.set(e, a + 2.45, t), d.rotation.y = n, i.addMesh(d);
  }
  mailboxes(e, t, n) {
    let r = this.ctx,
      i = r.place(e, t, n, ["trim", "concrete"]),
      a = r.g("concrete"),
      o = r.g("trim");
    a.setColor(.85, .83, .78), a.box(0, 1, 0, 3.4, 2, .5), a.box(0, 2.12, .1, 3.8, .12, .9), o.setColor(.65, .66, .68);
    for (let e = 0; e < 8; e++) for (let t = 0; t < 5; t++) o.box(-1.4 + e * .4, .5 + t * .3, .26, .36, .26, .03);
    r.colliders.box(e, t, 1.7, .3, n, i - 1, i + 2.2);
  }
  speedBumps() {
    let e = this.ctx;
    for (let [t, n, r] of [[60, 50, .69], [-4, 80, .12], [-110, -3, 1.57], [5, -130, 1.55], [130, 108, .69]]) {
      e.place(t, n, r, ["plain"]);
      let i = e.g("plain");
      for (let e = 0; e < 8; e++) i.setColor(e % 2 ? .95 : .06, e % 2 ? .75 : .06, e % 2 ? .05 : .06), i.box(-3.15 + e * .9 + .45, .05, 0, .9, .1, .5);
    }
  }
  fence(e) {
    let t = this.ctx,
      n = t.hm,
      r = [];
    for (let e = 0; e < 160; e++) {
      let t = e / 160 * Math.PI * 2,
        n = fenceRadius(t);
      r.push([Math.cos(t) * n, Math.sin(t) * n]);
    }
    let i = resamplePolyline(r, 3, !0),
      a = PLACES.fenceGap,
      o = this.chainLinkTexture();
    this.fenceHoleMarker(a);
    let s = [],
      c = [],
      l = t.g("trim");
    l.setTransform(0, 0, 0, 0);
    let u = 0;
    for (let e = 0; e < i.length; e++) {
      let r = i[e],
        o = i[(e + 1) % i.length],
        d = (r[0] + o[0]) / 2,
        f = (r[1] + o[1]) / 2;
      if (Math.hypot(d - FENCE_GATE.x, f - FENCE_GATE.z) < 7 || Math.hypot(d - a.x, f - a.z) < 3.4) continue;
      let p = n.heightAt(r[0], r[1]),
        m = n.heightAt(o[0], o[1]),
        h = 2.5;
      s.push(r[0], p, r[1], o[0], m, o[1], o[0], m + h, o[1], r[0], p, r[1], o[0], m + h, o[1], r[0], p + h, r[1]);
      let g = e,
        _ = e + 1;
      c.push(g, 0, _, 0, _, 1, g, 0, _, 1, g, 1), l.setColor(.4, .42, .44), l.setTransform(r[0], p, r[1], 0), l.cylinder(0, 0, 0, .05, 2.85, 5), l.box(0, 2.8, 0, .04, .04, .04);
      let v = Math.hypot(o[0] - r[0], o[1] - r[1]);
      if (t.colliders.box(d, f, v / 2 + .05, .08, Math.atan2(o[0] - r[0], o[1] - r[1]) + Math.PI / 2, Math.min(p, m) - 2, Math.max(p, m) + h, {
        tag: "fence",
        seeThrough: !0
      }), e % 12 == 0) {
        let e = -d / Math.hypot(d, f),
          t = -f / Math.hypot(d, f),
          n = r[0] + e * .6,
          i = r[1] + t * .6;
        this.ctx.streetLights?.addLamp(n, i, e, t, {
          h: 5.2,
          arm: .9,
          color: 0xffb04a,
          kind: "fence",
          intensity: .8,
          range: 18,
          postColor: 0x55585b
        }), u++;
      }
    }
    let d = new THREE.BufferGeometry();
    d.setAttribute("position", new THREE.Float32BufferAttribute(s, 3)), d.setAttribute("uv", new THREE.Float32BufferAttribute(c, 2)), d.computeVertexNormals();
    let f = new THREE.Mesh(d, new THREE.MeshStandardMaterial({
      map: o,
      alphaTest: .5,
      side: 2,
      roughness: .6,
      metalness: .6,
      color: 0xb0b4b8
    }));
    f.castShadow = !0, f.receiveShadow = !0, t.addMesh(f);
  }
  fenceHoleMarker(e) {
    let t = this.ctx,
      n = t.hm,
      r = Math.atan2(e.z, e.x),
      i = -Math.sin(r),
      a = Math.cos(r),
      o = Math.cos(r),
      s = Math.sin(r),
      c = n.heightAt(e.x, e.z),
      l = t.g("trim");
    l.setTransform(0, 0, 0, 0), l.setColor(.5, .52, .55);
    for (let t of [-1, 1]) for (let n = 0; n < 6; n++) {
      let u = t * (3 - n * .12);
      l.boxR(e.x + i * u + o * .15 * n, c + .25 + n * .38, e.z + a * u + s * .15 * n, .025, .42, .025, r + n * .5, {});
    }
    let u = e.x + i * 3.3 - o * .6,
      d = e.z + a * 3.3 - s * .6,
      f = n.heightAt(u, d);
    l.setColor(.42, .33, .24), l.boxR(u, f + 1, d, .07, 2, .07, r, {});
    let p = t.g("plain");
    p.setTransform(0, 0, 0, 0), p.setColor(.85, .08, .06), p.boxR(u + i * .18, f + 1.75, d + a * .18, .02, .32, .36, r + Math.PI / 2, {});
    let m = t.g("bulb");
    m.setTransform(0, 0, 0, 0), [[.4, 3.2, .5], [3.2, 1.4, .2], [.4, 3.2, .5]].forEach((t, c) => {
      m.setColor(...t);
      let l = e.x + i * (c - 1) * .9 - o * .8,
        u = e.z + a * (c - 1) * .9 - s * .8;
      m.boxR(l, n.heightAt(l, u) + .03, u, .035, .035, .2, r + c, {});
    }), t.emitter(e.x - o * .8, c + .6, e.z - s * .8, 0x8dff7a, .35, 7, {
      past: .3,
      present: 1
    }, {
      tag: "fence-hole"
    });
  }
  chainLinkTexture() {
    let e = document.createElement("canvas");
    e.width = 128, e.height = 128;
    let t = e.getContext("2d");
    t.clearRect(0, 0, 128, 128), t.strokeStyle = "rgba(220,220,220,1)", t.lineWidth = 2.2;
    let n = 128 / 6;
    for (let e = -6; e <= 12; e++) t.beginPath(), t.moveTo(e * n, 0), t.lineTo(e * n + 128, 128), t.stroke(), t.beginPath(), t.moveTo(e * n, 128), t.lineTo(e * n + 128, 0), t.stroke();
    t.lineWidth = 3;
    for (let e of [4, 12]) t.beginPath(), t.moveTo(0, e), t.lineTo(128, e), t.stroke();
    let r = new THREE.CanvasTexture(e);
    return r.wrapS = r.wrapT = THREE.RepeatWrapping, r.repeat.set(1, 1), r.colorSpace = THREE.SRGBColorSpace, r.anisotropy = 4, r;
  }
  gate() {
    let e = this.ctx,
      {
        x: t,
        z: n,
        dir: r
      } = FENCE_GATE,
      i = Math.atan2(Math.cos(r), Math.sin(r));
    e.hm.heightAt(t, n);
    let [a, o] = BuildCtx.local(t, n, i, 6.5, 0),
      s = e.place(a, o, i, ["plaster", "concrete", "trim", "window", "bulb"]),
      c = e.g("plaster"),
      l = e.g("concrete");
    e.g("trim");
    let u = e.g("window"),
      d = e.g("bulb");
    c.setColor(.92, .9, .85), c.box(0, 1.35, 0, 2.6, 2.7, 2.6), l.setColor(.6, .6, .6), l.box(0, 2.8, 0, 3.2, .2, 3.2), u.setExtra(0, 1), u.setColor(1, 1, 1);
    let f = [[.51, .01], [.99, .01], [.99, .49], [.51, .49]];
    u.quad([-1, 1, 1.32], [1, 1, 1.32], [1, 2.2, 1.32], [-1, 2.2, 1.32], ...f), u.quad([-1.32, 1, -1], [-1.32, 1, 1], [-1.32, 2.2, 1], [-1.32, 2.2, -1], ...f), d.setColor(3, 2.6, 1.8), d.box(-1.4, 2.6, 1.3, .25, .15, .15), e.emitter(...[BuildCtx.local(a, o, i, -1.4, 1.6)].map(([e, t]) => [e, s + 2.6, t])[0], 0xffd9a0, .9, 16), e.colliders.box(a, o, 1.3, 1.3, i, s - 1, s + 3), e.place(t, n, i, ["plain"]);
    let p = e.g("plain");
    p.setColor(.3, .3, .3), p.box(4.6, .55, 0, .4, 1.1, .4);
    for (let e = 0; e < 9; e++) p.setColor(e % 2 ? .95 : .85, e % 2 ? .8 : .1, (e % 2, .1)), p.box(4.4 - e * .5 - .25, 1, 0, .5, .12, .08);
    let [m, h] = BuildCtx.local(t, n, i, -6.5, -3),
      g = e.place(m, h, i, ["stone"]),
      _ = e.g("stone");
    _.setColor(.95, .9, .8), _.box(0, .9, 0, 4.2, 1.8, .6), e.colliders.box(m, h, 2.1, .3, i, g - 1, g + 1.8);
    let v = e.tex.sign("קציר", {
        w: 512,
        h: 160,
        bg: "#e9dfc9",
        fg: "#2a3b1f",
        border: null,
        size: 96,
        sub: "ברוכים הבאים"
      }),
      y = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.12), new THREE.MeshStandardMaterial({
        map: v,
        roughness: .8
      })),
      b = new THREE.Group();
    y.position.set(0, 1, -.31), y.rotation.y = Math.PI, b.add(y), b.position.set(m, g, h), b.rotation.y = i, e.addMesh(b);
    let [x, S] = BuildCtx.local(t, n, i, -9, 0),
      C = e.place(x, S, 0, ["trim"]);
    e.g("trim").setColor(.8, .8, .8), e.g("trim").cylinder(0, 0, 0, .05, 7, 6);
    let w = this.flagTexture(),
      T = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1, 8, 4), new THREE.MeshStandardMaterial({
        map: w,
        side: 2,
        roughness: .9
      }));
    T.position.set(x + .82, C + 6.4, S), T.name = "flag", e.addMesh(T), this.flag = T;
  }
  flagTexture() {
    let e = document.createElement("canvas");
    e.width = 220, e.height = 160;
    let t = e.getContext("2d");
    t.fillStyle = "#ffffff", t.fillRect(0, 0, 220, 160), t.fillStyle = "#0038b8", t.fillRect(0, 15, 220, 25), t.fillRect(0, 120, 220, 25), t.strokeStyle = "#0038b8", t.lineWidth = 5;
    for (let e of [0, Math.PI]) {
      t.beginPath();
      for (let n = 0; n < 3; n++) {
        let r = e - Math.PI / 2 + n * 2 * Math.PI / 3;
        n ? t.lineTo(110 + Math.cos(r) * 26, 80 + Math.sin(r) * 26) : t.moveTo(110 + Math.cos(r) * 26, 80 + Math.sin(r) * 26);
      }
      t.closePath(), t.stroke();
    }
    let n = new THREE.CanvasTexture(e);
    return n.colorSpace = THREE.SRGBColorSpace, n;
  }
  busStop() {
    let e = this.ctx,
      {
        x: t,
        z: n
      } = PLACES.busStop,
      r = PLACES.busStop.rot,
      i = e.place(t, n, r, ["trim", "wood", "bulb", "concrete"]),
      a = e.g("trim"),
      o = e.g("wood"),
      s = e.g("bulb"),
      c = e.g("concrete");
    c.setColor(.7, .7, .68), c.box(0, .08, 0, 5, .16, 2.4), a.setColor(.25, .3, .35);
    for (let e of [-2.2, 2.2]) a.box(e, 1.35, -.9, .08, 2.7, .08), a.box(e, 1.35, .9, .08, 2.7, .08);
    a.box(0, 2.75, 0, 5, .1, 2.3), a.setColor(.6, .65, .7), a.box(0, 1.5, -.95, 4.4, 2, .04), o.setColor(.8, .7, .55), o.box(0, .48, -.6, 3.6, .06, .45), s.setColor(1.6, 1.8, 2), s.box(0, 2.68, 0, 3, .04, .2), e.emitter(t, i + 2.6, n, 0xdfe8ff, .7, 12);
    let [l, u] = BuildCtx.local(t, n, r, 2.8, 1),
      d = e.place(l, u, r, ["trim"]);
    a.setColor(.5, .5, .5), a.cylinder(0, 0, 0, .05, 2.8, 6);
    let f = e.tex.sign("תחנת אוטובוס · קציר", {
        w: 512,
        h: 128,
        bg: "#f1f1f1",
        fg: "#1b1b1b",
        border: "#2a7a3a",
        size: 52
      }),
      p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .28), new THREE.MeshStandardMaterial({
        map: f,
        side: 2
      }));
    p.position.set(l, d + 2.6, u), p.rotation.y = r, e.addMesh(p), e.colliders.box(...BuildCtx.local(t, n, r, 0, -.95), 2.3, .1, r, i - 1, i + 2.8), e.colliders.box(...BuildCtx.local(t, n, r, 0, -.6), 1.8, .25, r, i - 1, i + .5);
  }
  playground() {
    let e = this.ctx,
      {
        x: t,
        z: n
      } = PLACES.playground,
      r = .4,
      i = e.place(t, n, r, ["trim", "plain", "wood"]),
      a = e.g("trim"),
      o = e.g("plain"),
      s = e.g("wood");
    a.setColor(.2, .45, .75), a.box(-5, 1.25, -2.5, .1, 2.5, .1), a.box(-5, 1.25, .5, .1, 2.5, .1), a.box(-1, 1.25, -2.5, .1, 2.5, .1), a.box(-1, 1.25, .5, .1, 2.5, .1), a.box(-3, 2.5, -2.5, 4.1, .1, .1), a.box(-3, 2.5, .5, 4.1, .1, .1), a.box(-3, 2.5, -1, 4.1, .08, .08);
    for (let e of [-4, -2]) a.setColor(.15, .15, .15), a.box(e - .25, 1.65, -1, .02, 1.7, .02), a.box(e + .25, 1.65, -1, .02, 1.7, .02), o.setColor(.1, .1, .1), o.box(e, .8, -1, .6, .05, .25);
    o.setColor(.85, .2, .15), o.box(3, 1, 0, 1.6, .1, 1.6), a.setColor(.95, .75, .1);
    for (let e of [2.25, 3.75]) for (let t of [-.75, .75]) a.box(e, 1.1, t, .1, 2.2, .1);
    o.setColor(.2, .6, .3), o.quad([2.3, 1.05, .8], [3.7, 1.05, .8], [3.7, .12, 3.6], [2.3, .12, 3.6]), o.quad([3.7, 1, .8], [2.3, 1, .8], [2.3, .07, 3.6], [3.7, .07, 3.6]), o.setColor(.95, .75, .1), o.quad([2.2, 2.2, -.8], [3.8, 2.2, -.8], [3, 3, 0], [3, 3, 0]), o.quad([3.8, 2.2, .8], [2.2, 2.2, .8], [3, 3, 0], [3, 3, 0]), o.setColor(.9, .5, .1), o.box(.5, .55, 4, .3, .5, .8), s.setColor(.8, .7, .55), s.box(-4, .45, 5, 2, .06, .45), e.boxLocal({
      x: t,
      z: n,
      rot: r,
      y: i
    }, -3, -1, 4.4, 3.4, -1, 2.6, {
      tag: "swings",
      noStand: !0
    }), e.boxLocal({
      x: t,
      z: n,
      rot: r,
      y: i
    }, 3, .4, 1.8, 1.8, -1, 1.05, {
      tag: "slide"
    });
    let c = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({
        color: 0xe8e4d8,
        side: 2,
        roughness: 1
      })),
      l = [],
      u = BuildCtx.local(t, n, r, -6, -4),
      d = BuildCtx.local(t, n, r, 6, -3),
      f = BuildCtx.local(t, n, r, 0, 6);
    l.push(u[0], i + 4.2, u[1], d[0], i + 3.6, d[1], f[0], i + 4, f[1]), c.geometry.setAttribute("position", new THREE.Float32BufferAttribute(l, 3)), c.geometry.computeVertexNormals(), c.castShadow = !0, e.addMesh(c);
  }
  court() {
    let e = this.ctx,
      {
        x: t,
        z: n,
        w: r,
        d: i
      } = PLACES.court,
      a = -.38,
      o = e.hm.heightAt(t, n),
      s = document.createElement("canvas");
    s.width = 256, s.height = 472;
    let c = s.getContext("2d");
    c.fillStyle = "#2f6b4e", c.fillRect(0, 0, 256, 472), c.fillStyle = "#9b3a2e", c.fillRect(14, 14, 228, 444), c.strokeStyle = "#f2f2f2", c.lineWidth = 3, c.strokeRect(14, 14, 228, 444), c.beginPath(), c.moveTo(14, 236), c.lineTo(242, 236), c.stroke(), c.beginPath(), c.arc(128, 236, 34, 0, Math.PI * 2), c.stroke();
    for (let e of [14, 458]) c.beginPath(), c.arc(128, e, 120, e < 100 ? 0 : Math.PI, e < 100 ? Math.PI : Math.PI * 2), c.stroke(), c.strokeRect(88, e < 100 ? 14 : 362, 80, 96);
    let l = new THREE.CanvasTexture(s);
    l.colorSpace = THREE.SRGBColorSpace, l.anisotropy = 8;
    let u = new THREE.PlaneGeometry(r, i, 6, 12);
    u.rotateX(-Math.PI / 2);
    let d = u.attributes.position;
    for (let r = 0; r < d.count; r++) {
      let [i, s] = BuildCtx.local(t, n, a, d.getX(r), d.getZ(r));
      d.setY(r, e.hm.heightAt(i, s) + .04 - o);
    }
    u.computeVertexNormals();
    let f = new THREE.Mesh(u, new THREE.MeshStandardMaterial({
      map: l,
      roughness: .75,
      polygonOffset: !0,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    }));
    f.position.set(t, o, n), f.rotation.y = a, f.receiveShadow = !0, e.addMesh(f), e.place(t, n, a, ["trim"]);
    let p = e.g("trim");
    for (let r of [-1, 1]) {
      p.setColor(.25, .27, .3), p.box(0, 1.6, r * (i / 2 + .4), .14, 3.2, .14), p.box(0, 3.1, r * (i / 2 - .1), .1, .1, 1), p.setColor(.95, .95, .95), p.box(0, 3.3, r * (i / 2 - .6), 1.8, 1.05, .05), p.setColor(.9, .35, .05), p.box(0, 3.05, r * (i / 2 - .85), .45, .03, .45);
      let [s, c] = BuildCtx.local(t, n, a, 0, r * (i / 2 + .4));
      e.colliders.circle(s, c, .15, o - 1, o + 3.4);
    }
    for (let s of [-1, 1]) {
      p.setColor(.35, .4, .35);
      for (let e = 0; e <= 6; e++) p.box(s * (r / 2 + .6), 2, -i / 2 + e * i / 6, .08, 4, .08);
      p.box(s * (r / 2 + .6), 4, 0, .06, .06, i);
      let [c, l] = BuildCtx.local(t, n, a, s * (r / 2 + .6), 0);
      e.colliders.box(c, l, .06, i / 2, a, o - 1, o + 4, {
        seeThrough: !0
      });
    }
  }
}
