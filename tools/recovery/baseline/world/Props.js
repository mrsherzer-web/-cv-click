import * as THREE from 'three';
import { rng, resamplePolyline } from '../core/utils.js';
import { STREETS, fenceRadius, PLACES, FENCE_GATE } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';
import { BuildCtx } from './BuildCtx.js';
const CAR_COLORS = [15921904, 15263974, 12567495, 10133670, 2829875, 1911364, 8003359, 14275782, 3951162, 16777215];
function carGeometry(e = 0) {
  let t = new GeoBuilder();
  let n = e === 1 ? 4.7 : 4.3;
  let r = 1.8;
  let i = e === 1 ? 0.85 : 0.75;
  t.setColor(1, 1, 1);
  t.box(0, 0.35 + i / 2, 0, r, i, n, {
    uvs: 1,
  });
  let a = e === 1 ? 2.6 : 2.2;
  let o = e === 1 ? -0.2 : -0.1;
  let s = 0.35 + i;
  let c = s + 0.62;
  let l = r / 2 - 0.08;
  let u = r / 2 - 0.2;
  let d = o - a / 2;
  let f = o + a / 2;
  let p = d + 0.35;
  let m = f - 0.55;
  t.setColor(0.08, 0.09, 0.11);
  t.quad([-0.8200000000000001, s, f], [l, s, f], [u, c, m], [-0.7, c, m]);
  t.quad([l, s, d], [-0.8200000000000001, s, d], [-0.7, c, p], [u, c, p]);
  t.quad([l, s, f], [l, s, d], [u, c, p], [u, c, m]);
  t.quad([-0.8200000000000001, s, d], [-0.8200000000000001, s, f], [-0.7, c, m], [-0.7, c, p]);
  t.setColor(1, 1, 1);
  t.quad([-0.7, c, m], [u, c, m], [u, c, p], [-0.7, c, p]);
  t.setColor(0.05, 0.05, 0.05);
  for (let e of [-1, 1]) {
    for (let i of [-1, 1]) {
      t.setTransform(e * (r / 2 - 0.12), 0.33, i * (n / 2 - 0.75), Math.PI / 2);
      t.cylinderX(0, 0, 0, 0.33, 0.24, 8);
    }
  }
  t.setTransform(0, 0, 0, 0);
  t.setColor(1.6, 1.5, 1.2);
  t.box(-0.6, 0.35 + i * 0.65, n / 2 + 0.01, 0.35, 0.12, 0.02);
  t.box(0.6, 0.35 + i * 0.65, n / 2 + 0.01, 0.35, 0.12, 0.02);
  t.setColor(0.6, 0.02, 0.02);
  t.box(-0.65, 0.35 + i * 0.7, -n / 2 - 0.01, 0.3, 0.12, 0.02);
  t.box(0.65, 0.35 + i * 0.7, -n / 2 - 0.01, 0.3, 0.12, 0.02);
  t.setColor(0.95, 0.78, 0.1);
  t.box(0, 0.5, n / 2 + 0.02, 0.52, 0.12, 0.02);
  t.box(0, 0.55, -n / 2 - 0.02, 0.52, 0.12, 0.02);
  return {
    geo: t.toGeometry(),
    L: n,
    W: r,
  };
}
export class Props {
  constructor(e, t, n) {
    this.ctx = e;
    let r = rng(9001);
    let i = e.hm;
    this.group = new THREE.Group();
    this.group.name = 'props';
    let a = [carGeometry(0), carGeometry(1)];
    let o = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.55,
    });
    let s = [[], []];
    let c = (t, n, o) => {
      let c = r.int(0, 1);
      s[c].push({
        x: t,
        z: n,
        rot: o,
        y: i.heightAt(t, n),
        color: r.pick(CAR_COLORS),
      });
      e.colliders.box(t, n, a[c].W / 2, a[c].L / 2, o, i.heightAt(t, n) - 1, i.heightAt(t, n) + 1.6, {
        tag: 'car',
      });
    };
    for (let e of t) {
      if (e.info.hasDrive && r() < 0.6) {
        c(e.info.drive.x, e.info.drive.z, e.plot.rot + (r() < 0.5 ? 0 : Math.PI));
      }
    }
    for (let e of STREETS) {
      if (e.main) {
        continue;
      }
      let t = e.dense;
      for (let n = 4; n < t.length - 4; n += r.int(9, 26)) {
        if (r() > 0.35) {
          continue;
        }
        let i = t[n - 1];
        let a = t[n + 1];
        let o = a[0] - i[0];
        let s = a[1] - i[1];
        let l = Math.hypot(o, s);
        o /= l;
        s /= l;
        let u = r.sign();
        let d = t[n][0] - s * u * (e.half - 1.15);
        let f = t[n][1] + o * u * (e.half - 1.15);
        if (!(Math.hypot(d, f) > 290)) {
          c(d, f, Math.atan2(o, s));
        }
      }
    }
    for (let e = 0; e < 4; e++) {
      c(-30 + e * 2.6, -1.5, Math.PI / 2 + e * 0.05);
    }
    this.cars = [];
    s.forEach((e, t) => {
      if (!e.length) {
        return;
      }
      let n = new THREE.InstancedMesh(a[t].geo, o, e.length);
      let r = new THREE.Matrix4();
      let i = new THREE.Quaternion();
      let s = new THREE.Color();
      e.forEach((e, t) => {
        i.setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.rot);
        r.compose(new THREE.Vector3(e.x, e.y + 0.02, e.z), i, new THREE.Vector3(1, 1, 1));
        n.setMatrixAt(t, r);
        n.setColorAt(t, s.set(e.color));
      });
      n.castShadow = true;
      n.receiveShadow = true;
      n.computeBoundingSphere();
      this.group.add(n);
      this.cars.push(...e);
    });
    for (let e of STREETS) {
      let t = e.dense;
      for (let n = 6; n < t.length - 6; n += r.int(18, 34)) {
        let a = t[n - 1];
        let o = t[n + 1];
        let s = o[0] - a[0];
        let c = o[1] - a[1];
        let l = Math.hypot(s, c);
        s /= l;
        c /= l;
        let u = r.sign();
        let d = e.half + 1;
        let f = t[n][0] - c * u * d;
        let p = t[n][1] + s * u * d;
        if (!(Math.hypot(f, p) > 292) && !(i.asphaltDist(f, p) < 0.5)) {
          Math.atan2(-c * u, s * u) + Math.PI / 2;
          if (r() < 0.55) {
            this.greenBin(f, p, Math.atan2(c * u, -s * u));
          } else if (r() < 0.4) {
            this.bench(f, p, Math.atan2(c * u, -s * u) + Math.PI);
          }
        }
      }
      let n = t[Math.min(6, t.length - 1)];
      let a = t[Math.min(7, t.length - 1)];
      let o = a[0] - n[0];
      let s = a[1] - n[1];
      let c = Math.hypot(o, s) || 1;
      this.streetSign(n[0] + (s / c) * (e.half + 1.4), n[1] - (o / c) * (e.half + 1.4), Math.atan2(o, s) + Math.PI / 2, e.name);
    }
    this.bottleCage(-22, -14, 0.3);
    this.greenBin(-24, -16, 0.3);
    this.greenBin(-26.2, -16.6, 0.3);
    this.mailboxes(12, -18, -0.6);
    for (let e = 0; e < 6; e++) {
      let t = (e / 6) * Math.PI * 2 + 0.5;
      this.bench(Math.cos(t) * 16.5, Math.sin(t) * 16.5, -t + Math.PI / 2);
    }
    this.fence(n);
    this.gate();
    this.busStop();
    this.playground();
    this.court();
    this.speedBumps();
  }
  greenBin(e, t, n) {
    let r = this.ctx;
    let i = r.place(e, t, n, ['plain']);
    let a = r.g('plain');
    a.setColor(0.1, 0.3, 0.16);
    a.box(0, 0.65, 0, 1.3, 1.1, 1);
    a.setColor(0.08, 0.24, 0.13);
    a.box(0, 1.24, -0.02, 1.36, 0.08, 1.06);
    a.setColor(0.04, 0.04, 0.04);
    for (let e of [-1, 1]) {
      for (let t of [-1, 1]) {
        a.box(e * 0.5, 0.06, t * 0.38, 0.1, 0.12, 0.1);
      }
    }
    r.colliders.box(e, t, 0.68, 0.52, n, i - 1, i + 1.3, {
      tag: 'bin',
    });
  }
  bottleCage(e, t, n) {
    let r = this.ctx;
    let i = r.place(e, t, n, ['trim']);
    let a = r.g('trim');
    a.setColor(0.95, 0.45, 0.08);
    for (let e = 0; e <= 6; e++) {
      a.box(-0.9 + e * 0.3, 1, 0.6, 0.04, 2, 0.04);
    }
    for (let e = 0; e <= 6; e++) {
      a.box(-0.9 + e * 0.3, 1, -0.6, 0.04, 2, 0.04);
    }
    for (let e = 0; e <= 4; e++) {
      a.box(0.9, 1, -0.6 + e * 0.3, 0.04, 2, 0.04);
      a.box(-0.9, 1, -0.6 + e * 0.3, 0.04, 2, 0.04);
    }
    for (let e of [0.05, 1, 1.98]) {
      a.box(0, e, 0.6, 1.84, 0.05, 0.05);
      a.box(0, e, -0.6, 1.84, 0.05, 0.05);
      a.box(0.9, e, 0, 0.05, 0.05, 1.24);
      a.box(-0.9, e, 0, 0.05, 0.05, 1.24);
    }
    a.setColor(0.2, 0.45, 0.25);
    a.box(0, 0.45, 0, 1.6, 0.8, 1);
    r.colliders.box(e, t, 0.95, 0.65, n, i - 1, i + 2, {
      tag: 'cage',
    });
  }
  bench(e, t, n) {
    let r = this.ctx;
    let i = r.place(e, t, n, ['wood', 'trim']);
    let a = r.g('wood');
    let o = r.g('trim');
    a.setColor(0.85, 0.75, 0.6);
    a.box(0, 0.45, 0, 1.8, 0.06, 0.45, {
      uvs: 0.6,
    });
    a.box(0, 0.75, -0.24, 1.8, 0.3, 0.05, {
      uvs: 0.6,
    });
    o.setColor(0.18, 0.2, 0.22);
    for (let e of [-0.75, 0.75]) {
      o.box(e, 0.22, 0, 0.06, 0.45, 0.4);
      o.box(e, 0.62, -0.24, 0.06, 0.4, 0.05);
    }
    r.colliders.box(e, t, 0.9, 0.28, n, i - 1, i + 0.5, {
      tag: 'bench',
    });
  }
  streetSign(e, t, n, r) {
    let i = this.ctx;
    let a = i.place(e, t, n, ['trim']);
    let o = i.g('trim');
    o.setColor(0.45, 0.47, 0.5);
    o.cylinder(0, 0, 0, 0.04, 2.6, 6);
    let s = i.tex.sign(r, {
      w: 512,
      h: 128,
      bg: '#1f4f9c',
      fg: '#ffffff',
      border: '#ffffff',
      size: 70,
    });
    let c = new THREE.MeshStandardMaterial({
      map: s,
      roughness: 0.5,
      emissive: 16777215,
      emissiveMap: s,
      emissiveIntensity: 0.06,
    });
    let l = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), c);
    let u = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), c);
    u.rotation.y = Math.PI;
    let d = new THREE.Group();
    d.add(l, u);
    d.position.set(e, a + 2.45, t);
    d.rotation.y = n;
    i.addMesh(d);
  }
  mailboxes(e, t, n) {
    let r = this.ctx;
    let i = r.place(e, t, n, ['trim', 'concrete']);
    let a = r.g('concrete');
    let o = r.g('trim');
    a.setColor(0.85, 0.83, 0.78);
    a.box(0, 1, 0, 3.4, 2, 0.5);
    a.box(0, 2.12, 0.1, 3.8, 0.12, 0.9);
    o.setColor(0.65, 0.66, 0.68);
    for (let e = 0; e < 8; e++) {
      for (let t = 0; t < 5; t++) {
        o.box(-1.4 + e * 0.4, 0.5 + t * 0.3, 0.26, 0.36, 0.26, 0.03);
      }
    }
    r.colliders.box(e, t, 1.7, 0.3, n, i - 1, i + 2.2);
  }
  speedBumps() {
    let e = this.ctx;
    for (let [t, n, r] of [
      [60, 50, 0.69],
      [-4, 80, 0.12],
      [-110, -3, 1.57],
      [5, -130, 1.55],
      [130, 108, 0.69],
    ]) {
      e.place(t, n, r, ['plain']);
      let i = e.g('plain');
      for (let e = 0; e < 8; e++) {
        i.setColor(e % 2 ? 0.95 : 0.06, e % 2 ? 0.75 : 0.06, e % 2 ? 0.05 : 0.06);
        i.box(-3.15 + e * 0.9 + 0.45, 0.05, 0, 0.9, 0.1, 0.5);
      }
    }
  }
  fence(e) {
    let t = this.ctx;
    let n = t.hm;
    let r = [];
    for (let e = 0; e < 160; e++) {
      let t = (e / 160) * Math.PI * 2;
      let n = fenceRadius(t);
      r.push([Math.cos(t) * n, Math.sin(t) * n]);
    }
    let i = resamplePolyline(r, 3, true);
    let a = PLACES.fenceGap;
    let o = this.chainLinkTexture();
    this.fenceHoleMarker(a);
    let s = [];
    let c = [];
    let l = t.g('trim');
    l.setTransform(0, 0, 0, 0);
    let u = 0;
    for (let e = 0; e < i.length; e++) {
      let r = i[e];
      let o = i[(e + 1) % i.length];
      let d = (r[0] + o[0]) / 2;
      let f = (r[1] + o[1]) / 2;
      if (Math.hypot(d - FENCE_GATE.x, f - FENCE_GATE.z) < 7 || Math.hypot(d - a.x, f - a.z) < 3.4) {
        continue;
      }
      let p = n.heightAt(r[0], r[1]);
      let m = n.heightAt(o[0], o[1]);
      let h = 2.5;
      s.push(r[0], p, r[1], o[0], m, o[1], o[0], m + h, o[1], r[0], p, r[1], o[0], m + h, o[1], r[0], p + h, r[1]);
      let g = e;
      let _ = e + 1;
      c.push(g, 0, _, 0, _, 1, g, 0, _, 1, g, 1);
      l.setColor(0.4, 0.42, 0.44);
      l.setTransform(r[0], p, r[1], 0);
      l.cylinder(0, 0, 0, 0.05, 2.85, 5);
      l.box(0, 2.8, 0, 0.04, 0.04, 0.04);
      let v = Math.hypot(o[0] - r[0], o[1] - r[1]);
      t.colliders.box(d, f, v / 2 + 0.05, 0.08, Math.atan2(o[0] - r[0], o[1] - r[1]) + Math.PI / 2, Math.min(p, m) - 2, Math.max(p, m) + h, {
        tag: 'fence',
        seeThrough: true,
      });
      if (e % 12 == 0) {
        let e = -d / Math.hypot(d, f);
        let t = -f / Math.hypot(d, f);
        let n = r[0] + e * 0.6;
        let i = r[1] + t * 0.6;
        this.ctx.streetLights?.addLamp(n, i, e, t, {
          h: 5.2,
          arm: 0.9,
          color: 16756810,
          kind: 'fence',
          intensity: 0.8,
          range: 18,
          postColor: 5593179,
        });
        u++;
      }
    }
    let d = new THREE.BufferGeometry();
    d.setAttribute('position', new THREE.Float32BufferAttribute(s, 3));
    d.setAttribute('uv', new THREE.Float32BufferAttribute(c, 2));
    d.computeVertexNormals();
    let f = new THREE.Mesh(
      d,
      new THREE.MeshStandardMaterial({
        map: o,
        alphaTest: 0.5,
        side: 2,
        roughness: 0.6,
        metalness: 0.6,
        color: 11580600,
      }),
    );
    f.castShadow = true;
    f.receiveShadow = true;
    t.addMesh(f);
  }
  fenceHoleMarker(e) {
    let t = this.ctx;
    let n = t.hm;
    let r = Math.atan2(e.z, e.x);
    let i = -Math.sin(r);
    let a = Math.cos(r);
    let o = Math.cos(r);
    let s = Math.sin(r);
    let c = n.heightAt(e.x, e.z);
    let l = t.g('trim');
    l.setTransform(0, 0, 0, 0);
    l.setColor(0.5, 0.52, 0.55);
    for (let t of [-1, 1]) {
      for (let n = 0; n < 6; n++) {
        let u = t * (3 - n * 0.12);
        l.boxR(e.x + i * u + o * 0.15 * n, c + 0.25 + n * 0.38, e.z + a * u + s * 0.15 * n, 0.025, 0.42, 0.025, r + n * 0.5, {});
      }
    }
    let u = e.x + i * 3.3 - o * 0.6;
    let d = e.z + a * 3.3 - s * 0.6;
    let f = n.heightAt(u, d);
    l.setColor(0.42, 0.33, 0.24);
    l.boxR(u, f + 1, d, 0.07, 2, 0.07, r, {});
    let p = t.g('plain');
    p.setTransform(0, 0, 0, 0);
    p.setColor(0.85, 0.08, 0.06);
    p.boxR(u + i * 0.18, f + 1.75, d + a * 0.18, 0.02, 0.32, 0.36, r + Math.PI / 2, {});
    let m = t.g('bulb');
    m.setTransform(0, 0, 0, 0);
    [
      [0.4, 3.2, 0.5],
      [3.2, 1.4, 0.2],
      [0.4, 3.2, 0.5],
    ].forEach((t, c) => {
      m.setColor(...t);
      let l = e.x + i * (c - 1) * 0.9 - o * 0.8;
      let u = e.z + a * (c - 1) * 0.9 - s * 0.8;
      m.boxR(l, n.heightAt(l, u) + 0.03, u, 0.035, 0.035, 0.2, r + c, {});
    });
    t.emitter(
      e.x - o * 0.8,
      c + 0.6,
      e.z - s * 0.8,
      9305978,
      0.35,
      7,
      {
        past: 0.3,
        present: 1,
      },
      {
        tag: 'fence-hole',
      },
    );
  }
  chainLinkTexture() {
    let e = document.createElement('canvas');
    e.width = 128;
    e.height = 128;
    let t = e.getContext('2d');
    t.clearRect(0, 0, 128, 128);
    t.strokeStyle = 'rgba(220,220,220,1)';
    t.lineWidth = 2.2;
    let n = 128 / 6;
    for (let e = -6; e <= 12; e++) {
      t.beginPath();
      t.moveTo(e * n, 0);
      t.lineTo(e * n + 128, 128);
      t.stroke();
      t.beginPath();
      t.moveTo(e * n, 128);
      t.lineTo(e * n + 128, 0);
      t.stroke();
    }
    t.lineWidth = 3;
    for (let e of [4, 12]) {
      t.beginPath();
      t.moveTo(0, e);
      t.lineTo(128, e);
      t.stroke();
    }
    let r = new THREE.CanvasTexture(e);
    r.wrapS = r.wrapT = THREE.RepeatWrapping;
    r.repeat.set(1, 1);
    r.colorSpace = THREE.SRGBColorSpace;
    r.anisotropy = 4;
    return r;
  }
  gate() {
    let e = this.ctx;
    let { x: t, z: n, dir: r } = FENCE_GATE;
    let i = Math.atan2(Math.cos(r), Math.sin(r));
    e.hm.heightAt(t, n);
    let [a, o] = BuildCtx.local(t, n, i, 6.5, 0);
    let s = e.place(a, o, i, ['plaster', 'concrete', 'trim', 'window', 'bulb']);
    let c = e.g('plaster');
    let l = e.g('concrete');
    e.g('trim');
    let u = e.g('window');
    let d = e.g('bulb');
    c.setColor(0.92, 0.9, 0.85);
    c.box(0, 1.35, 0, 2.6, 2.7, 2.6);
    l.setColor(0.6, 0.6, 0.6);
    l.box(0, 2.8, 0, 3.2, 0.2, 3.2);
    u.setExtra(0, 1);
    u.setColor(1, 1, 1);
    let f = [
      [0.51, 0.01],
      [0.99, 0.01],
      [0.99, 0.49],
      [0.51, 0.49],
    ];
    u.quad([-1, 1, 1.32], [1, 1, 1.32], [1, 2.2, 1.32], [-1, 2.2, 1.32], ...f);
    u.quad([-1.32, 1, -1], [-1.32, 1, 1], [-1.32, 2.2, 1], [-1.32, 2.2, -1], ...f);
    d.setColor(3, 2.6, 1.8);
    d.box(-1.4, 2.6, 1.3, 0.25, 0.15, 0.15);
    e.emitter(...[BuildCtx.local(a, o, i, -1.4, 1.6)].map(([e, t]) => [e, s + 2.6, t])[0], 16767392, 0.9, 16);
    e.colliders.box(a, o, 1.3, 1.3, i, s - 1, s + 3);
    e.place(t, n, i, ['plain']);
    let p = e.g('plain');
    p.setColor(0.3, 0.3, 0.3);
    p.box(4.6, 0.55, 0, 0.4, 1.1, 0.4);
    for (let e = 0; e < 9; e++) {
      p.setColor(e % 2 ? 0.95 : 0.85, e % 2 ? 0.8 : 0.1, (e % 2, 0.1));
      p.box(4.4 - e * 0.5 - 0.25, 1, 0, 0.5, 0.12, 0.08);
    }
    let [m, h] = BuildCtx.local(t, n, i, -6.5, -3);
    let g = e.place(m, h, i, ['stone']);
    let _ = e.g('stone');
    _.setColor(0.95, 0.9, 0.8);
    _.box(0, 0.9, 0, 4.2, 1.8, 0.6);
    e.colliders.box(m, h, 2.1, 0.3, i, g - 1, g + 1.8);
    let v = e.tex.sign('קציר', {
      w: 512,
      h: 160,
      bg: '#e9dfc9',
      fg: '#2a3b1f',
      border: null,
      size: 96,
      sub: 'ברוכים הבאים',
    });
    let y = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 1.12),
      new THREE.MeshStandardMaterial({
        map: v,
        roughness: 0.8,
      }),
    );
    let b = new THREE.Group();
    y.position.set(0, 1, -0.31);
    y.rotation.y = Math.PI;
    b.add(y);
    b.position.set(m, g, h);
    b.rotation.y = i;
    e.addMesh(b);
    let [x, S] = BuildCtx.local(t, n, i, -9, 0);
    let C = e.place(x, S, 0, ['trim']);
    e.g('trim').setColor(0.8, 0.8, 0.8);
    e.g('trim').cylinder(0, 0, 0, 0.05, 7, 6);
    let w = this.flagTexture();
    let T = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.1, 8, 4),
      new THREE.MeshStandardMaterial({
        map: w,
        side: 2,
        roughness: 0.9,
      }),
    );
    T.position.set(x + 0.82, C + 6.4, S);
    T.name = 'flag';
    e.addMesh(T);
    this.flag = T;
  }
  flagTexture() {
    let e = document.createElement('canvas');
    e.width = 220;
    e.height = 160;
    let t = e.getContext('2d');
    t.fillStyle = '#ffffff';
    t.fillRect(0, 0, 220, 160);
    t.fillStyle = '#0038b8';
    t.fillRect(0, 15, 220, 25);
    t.fillRect(0, 120, 220, 25);
    t.strokeStyle = '#0038b8';
    t.lineWidth = 5;
    for (let e of [0, Math.PI]) {
      t.beginPath();
      for (let n = 0; n < 3; n++) {
        let r = e - Math.PI / 2 + (n * 2 * Math.PI) / 3;
        if (n) {
          t.lineTo(110 + Math.cos(r) * 26, 80 + Math.sin(r) * 26);
        } else {
          t.moveTo(110 + Math.cos(r) * 26, 80 + Math.sin(r) * 26);
        }
      }
      t.closePath();
      t.stroke();
    }
    let n = new THREE.CanvasTexture(e);
    n.colorSpace = THREE.SRGBColorSpace;
    return n;
  }
  busStop() {
    let e = this.ctx;
    let { x: t, z: n } = PLACES.busStop;
    let r = PLACES.busStop.rot;
    let i = e.place(t, n, r, ['trim', 'wood', 'bulb', 'concrete']);
    let a = e.g('trim');
    let o = e.g('wood');
    let s = e.g('bulb');
    let c = e.g('concrete');
    c.setColor(0.7, 0.7, 0.68);
    c.box(0, 0.08, 0, 5, 0.16, 2.4);
    a.setColor(0.25, 0.3, 0.35);
    for (let e of [-2.2, 2.2]) {
      a.box(e, 1.35, -0.9, 0.08, 2.7, 0.08);
      a.box(e, 1.35, 0.9, 0.08, 2.7, 0.08);
    }
    a.box(0, 2.75, 0, 5, 0.1, 2.3);
    a.setColor(0.6, 0.65, 0.7);
    a.box(0, 1.5, -0.95, 4.4, 2, 0.04);
    o.setColor(0.8, 0.7, 0.55);
    o.box(0, 0.48, -0.6, 3.6, 0.06, 0.45);
    s.setColor(1.6, 1.8, 2);
    s.box(0, 2.68, 0, 3, 0.04, 0.2);
    e.emitter(t, i + 2.6, n, 14674175, 0.7, 12);
    let [l, u] = BuildCtx.local(t, n, r, 2.8, 1);
    let d = e.place(l, u, r, ['trim']);
    a.setColor(0.5, 0.5, 0.5);
    a.cylinder(0, 0, 0, 0.05, 2.8, 6);
    let f = e.tex.sign('תחנת אוטובוס · קציר', {
      w: 512,
      h: 128,
      bg: '#f1f1f1',
      fg: '#1b1b1b',
      border: '#2a7a3a',
      size: 52,
    });
    let p = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.28),
      new THREE.MeshStandardMaterial({
        map: f,
        side: 2,
      }),
    );
    p.position.set(l, d + 2.6, u);
    p.rotation.y = r;
    e.addMesh(p);
    e.colliders.box(...BuildCtx.local(t, n, r, 0, -0.95), 2.3, 0.1, r, i - 1, i + 2.8);
    e.colliders.box(...BuildCtx.local(t, n, r, 0, -0.6), 1.8, 0.25, r, i - 1, i + 0.5);
  }
  playground() {
    let e = this.ctx;
    let { x: t, z: n } = PLACES.playground;
    let r = 0.4;
    let i = e.place(t, n, r, ['trim', 'plain', 'wood']);
    let a = e.g('trim');
    let o = e.g('plain');
    let s = e.g('wood');
    a.setColor(0.2, 0.45, 0.75);
    a.box(-5, 1.25, -2.5, 0.1, 2.5, 0.1);
    a.box(-5, 1.25, 0.5, 0.1, 2.5, 0.1);
    a.box(-1, 1.25, -2.5, 0.1, 2.5, 0.1);
    a.box(-1, 1.25, 0.5, 0.1, 2.5, 0.1);
    a.box(-3, 2.5, -2.5, 4.1, 0.1, 0.1);
    a.box(-3, 2.5, 0.5, 4.1, 0.1, 0.1);
    a.box(-3, 2.5, -1, 4.1, 0.08, 0.08);
    for (let e of [-4, -2]) {
      a.setColor(0.15, 0.15, 0.15);
      a.box(e - 0.25, 1.65, -1, 0.02, 1.7, 0.02);
      a.box(e + 0.25, 1.65, -1, 0.02, 1.7, 0.02);
      o.setColor(0.1, 0.1, 0.1);
      o.box(e, 0.8, -1, 0.6, 0.05, 0.25);
    }
    o.setColor(0.85, 0.2, 0.15);
    o.box(3, 1, 0, 1.6, 0.1, 1.6);
    a.setColor(0.95, 0.75, 0.1);
    for (let e of [2.25, 3.75]) {
      for (let t of [-0.75, 0.75]) {
        a.box(e, 1.1, t, 0.1, 2.2, 0.1);
      }
    }
    o.setColor(0.2, 0.6, 0.3);
    o.quad([2.3, 1.05, 0.8], [3.7, 1.05, 0.8], [3.7, 0.12, 3.6], [2.3, 0.12, 3.6]);
    o.quad([3.7, 1, 0.8], [2.3, 1, 0.8], [2.3, 0.07, 3.6], [3.7, 0.07, 3.6]);
    o.setColor(0.95, 0.75, 0.1);
    o.quad([2.2, 2.2, -0.8], [3.8, 2.2, -0.8], [3, 3, 0], [3, 3, 0]);
    o.quad([3.8, 2.2, 0.8], [2.2, 2.2, 0.8], [3, 3, 0], [3, 3, 0]);
    o.setColor(0.9, 0.5, 0.1);
    o.box(0.5, 0.55, 4, 0.3, 0.5, 0.8);
    s.setColor(0.8, 0.7, 0.55);
    s.box(-4, 0.45, 5, 2, 0.06, 0.45);
    e.boxLocal(
      {
        x: t,
        z: n,
        rot: r,
        y: i,
      },
      -3,
      -1,
      4.4,
      3.4,
      -1,
      2.6,
      {
        tag: 'swings',
        noStand: true,
      },
    );
    e.boxLocal(
      {
        x: t,
        z: n,
        rot: r,
        y: i,
      },
      3,
      0.4,
      1.8,
      1.8,
      -1,
      1.05,
      {
        tag: 'slide',
      },
    );
    let c = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshStandardMaterial({
        color: 15262936,
        side: 2,
        roughness: 1,
      }),
    );
    let l = [];
    let u = BuildCtx.local(t, n, r, -6, -4);
    let d = BuildCtx.local(t, n, r, 6, -3);
    let f = BuildCtx.local(t, n, r, 0, 6);
    l.push(u[0], i + 4.2, u[1], d[0], i + 3.6, d[1], f[0], i + 4, f[1]);
    c.geometry.setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
    c.geometry.computeVertexNormals();
    c.castShadow = true;
    e.addMesh(c);
  }
  court() {
    let e = this.ctx;
    let { x: t, z: n, w: r, d: i } = PLACES.court;
    let a = -0.38;
    let o = e.hm.heightAt(t, n);
    let s = document.createElement('canvas');
    s.width = 256;
    s.height = 472;
    let c = s.getContext('2d');
    c.fillStyle = '#2f6b4e';
    c.fillRect(0, 0, 256, 472);
    c.fillStyle = '#9b3a2e';
    c.fillRect(14, 14, 228, 444);
    c.strokeStyle = '#f2f2f2';
    c.lineWidth = 3;
    c.strokeRect(14, 14, 228, 444);
    c.beginPath();
    c.moveTo(14, 236);
    c.lineTo(242, 236);
    c.stroke();
    c.beginPath();
    c.arc(128, 236, 34, 0, Math.PI * 2);
    c.stroke();
    for (let e of [14, 458]) {
      c.beginPath();
      c.arc(128, e, 120, e < 100 ? 0 : Math.PI, e < 100 ? Math.PI : Math.PI * 2);
      c.stroke();
      c.strokeRect(88, e < 100 ? 14 : 362, 80, 96);
    }
    let l = new THREE.CanvasTexture(s);
    l.colorSpace = THREE.SRGBColorSpace;
    l.anisotropy = 8;
    let u = new THREE.PlaneGeometry(r, i, 6, 12);
    u.rotateX(-Math.PI / 2);
    let d = u.attributes.position;
    for (let r = 0; r < d.count; r++) {
      let [i, s] = BuildCtx.local(t, n, a, d.getX(r), d.getZ(r));
      d.setY(r, e.hm.heightAt(i, s) + 0.04 - o);
    }
    u.computeVertexNormals();
    let f = new THREE.Mesh(
      u,
      new THREE.MeshStandardMaterial({
        map: l,
        roughness: 0.75,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    f.position.set(t, o, n);
    f.rotation.y = a;
    f.receiveShadow = true;
    e.addMesh(f);
    e.place(t, n, a, ['trim']);
    let p = e.g('trim');
    for (let r of [-1, 1]) {
      p.setColor(0.25, 0.27, 0.3);
      p.box(0, 1.6, r * (i / 2 + 0.4), 0.14, 3.2, 0.14);
      p.box(0, 3.1, r * (i / 2 - 0.1), 0.1, 0.1, 1);
      p.setColor(0.95, 0.95, 0.95);
      p.box(0, 3.3, r * (i / 2 - 0.6), 1.8, 1.05, 0.05);
      p.setColor(0.9, 0.35, 0.05);
      p.box(0, 3.05, r * (i / 2 - 0.85), 0.45, 0.03, 0.45);
      let [s, c] = BuildCtx.local(t, n, a, 0, r * (i / 2 + 0.4));
      e.colliders.circle(s, c, 0.15, o - 1, o + 3.4);
    }
    for (let s of [-1, 1]) {
      p.setColor(0.35, 0.4, 0.35);
      for (let e = 0; e <= 6; e++) {
        p.box(s * (r / 2 + 0.6), 2, -i / 2 + (e * i) / 6, 0.08, 4, 0.08);
      }
      p.box(s * (r / 2 + 0.6), 4, 0, 0.06, 0.06, i);
      let [c, l] = BuildCtx.local(t, n, a, s * (r / 2 + 0.6), 0);
      e.colliders.box(c, l, 0.06, i / 2, a, o - 1, o + 4, {
        seeThrough: true,
      });
    }
  }
}
