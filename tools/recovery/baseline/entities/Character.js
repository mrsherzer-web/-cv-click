import * as THREE from 'three';
import { rng, damp, dampAngle, clamp, wrapAngle } from '../core/utils.js';
const matCache = new Map();
function mat(e, t = 0.85, n = 0) {
  let r = `${e}|${t}|${n}`;
  if (!matCache.has(r)) {
    matCache.set(
      r,
      new THREE.MeshStandardMaterial({
        color: e,
        roughness: t,
        metalness: n,
      }),
    );
  }
  return matCache.get(r);
}
function capsule(e, t, n, r = 10) {
  let i = new THREE.CapsuleGeometry(e, t, 4, r);
  i.translate(0, -t / 2 - e, 0);
  let a = new THREE.Mesh(i, n);
  a.castShadow = true;
  return a;
}
function textTexture(
  e,
  { w: t = 256, h: n = 64, font: r = '700 30px "Frank Ruhl Libre", serif', color: i = '#141414', bg: a = null, rotate: o = 0 } = {},
) {
  let s = document.createElement('canvas');
  s.width = t;
  s.height = n;
  let c = s.getContext('2d');
  if (a) {
    c.fillStyle = a;
    c.fillRect(0, 0, t, n);
  } else {
    c.clearRect(0, 0, t, n);
  }
  c.fillStyle = i;
  c.font = r;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (o) {
    c.translate(t / 2, n / 2);
    c.rotate(o);
    c.translate(-t / 2, -n / 2);
  }
  e.forEach((r, i) => c.fillText(r, t / 2, (n / (e.length + 1)) * (i + 1)));
  let l = new THREE.CanvasTexture(s);
  l.colorSpace = THREE.SRGBColorSpace;
  return l;
}
function buildHead(e, t) {
  let n = 0.118;
  let r = new THREE.Group();
  let i = mat(e.skin, 0.66);
  let a = new THREE.Mesh(new THREE.SphereGeometry(n, 28, 20, Math.PI / 2 + 1.2, Math.PI * 2 - 2.4, 0, Math.PI), i);
  a.scale.set(0.9, 1.1, 0.98);
  a.castShadow = true;
  r.add(a);
  let o = new THREE.SphereGeometry(n, 40, 34, Math.PI / 2 - 1.2, 2.4, 0, Math.PI);
  let s = o.attributes.position;
  let c = o.attributes.uv;
  for (let e = 0; e < s.count; e++) {
    let t = s.getX(e);
    let r = s.getY(e);
    c.setXY(e, 0.5 + t / (n * 2.6), 0.62 + (r - n * 0.08) / (n * 2.19));
  }
  c.needsUpdate = true;
  let l = new THREE.Mesh(
    o,
    new THREE.MeshStandardMaterial({
      map: t,
      roughness: 0.66,
    }),
  );
  l.scale.copy(a.scale);
  r.add(l);
  r.userData.faceMat = l.material;
  for (let e of [-1, 1]) {
    let t = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), i);
    t.scale.set(0.45, 1, 0.8);
    t.position.set(e * n * 0.92, -0.005, -0.005);
    r.add(t);
  }
  let u = mat(e.hair, 0.95);
  let d = rng(e.id.length * 97 + 3);
  let f = new THREE.Group();
  if (e.hairStyle === 'straight') {
    let e = new THREE.Mesh(new THREE.SphereGeometry(n * 1.04, 26, 12, 0, Math.PI * 2, 0, 0.95), u);
    e.scale.copy(a.scale);
    e.position.y = 0.006;
    f.add(e);
    let t = new THREE.Mesh(new THREE.SphereGeometry(n * 1.035, 24, 10, Math.PI / 2 + 1.3, Math.PI * 2 - 2.6, 0.9, 1.05), u);
    t.scale.copy(a.scale);
    f.add(t);
    for (let e = 0; e < 11; e++) {
      let t = -0.75 + (1.5 / 10) * e;
      let r = 0.88 + Math.abs(t) * 0.12;
      let i = n * 1.05;
      let a = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.045, 0.01), u);
      a.position.set(Math.sin(r) * Math.sin(t) * i * 0.9, Math.cos(r) * i * 1.1 + 0.002, Math.sin(r) * Math.cos(t) * i * 0.98);
      a.rotation.set(0.55, t, (e - 5) * 0.07);
      f.add(a);
    }
  } else {
    let t = e.hairStyle === 'curlyFade';
    let r = t ? 0.82 : 0.98;
    let i = new THREE.Mesh(new THREE.SphereGeometry(n * 1.03, 24, 10, 0, Math.PI * 2, 0, r), u);
    i.scale.copy(a.scale);
    i.position.y = 0.004;
    f.add(i);
    let o = new THREE.Mesh(
      new THREE.SphereGeometry(n * 1.02, 22, 10, Math.PI / 2 + 1.3, Math.PI * 2 - 2.6, r - 0.05, t ? 0.75 : 1),
      t ? mat(new THREE.Color(e.hair).lerp(new THREE.Color(e.skin), 0.45).getStyle(), 1) : u,
    );
    o.scale.copy(a.scale);
    f.add(o);
    let s = t ? 120 : 210;
    let c = new THREE.IcosahedronGeometry(0.019, 1);
    let l = [
      u,
      mat(new THREE.Color(e.hair).multiplyScalar(1.6).getStyle(), 0.95),
      mat(new THREE.Color(e.hair).multiplyScalar(0.65).getStyle(), 0.95),
    ];
    let p = t ? 0.85 : 1.25;
    for (let e = 0; e < s; e++) {
      let e = Math.acos(1 - d() * (1 - Math.cos(p)));
      let r = d.range(0, Math.PI * 2);
      let i = Math.cos(r);
      if ((i > 0.3 && e > 0.6) || (i > -0.1 && e > 0.95)) {
        continue;
      }
      let a = n * (1.02 + d.range(0.03, 0.17) * (t ? 0.8 : 1));
      let o = new THREE.Mesh(c, d.pick(l));
      o.position.set(Math.sin(e) * Math.sin(r) * a * 0.92, Math.cos(e) * a * 1.08 + 0.01, Math.sin(e) * i * a * 0.99);
      o.scale.setScalar(d.range(0.85, 1.4));
      o.rotation.set(d() * 3, d() * 3, 0);
      f.add(o);
    }
  }
  r.add(f);
  if (e.glasses) {
    let e = mat('#6d6d72', 0.5, 0.4);
    for (let t of [-1, 1]) {
      let i = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.085), e);
      i.position.set(t * n * 0.9, 0.012, 0.02);
      r.add(i);
    }
  }
  r.userData.R = n;
  return r;
}
export class Character {
  constructor(e, t, n = {}) {
    this.def = e;
    this.id = e.id;
    this.root = new THREE.Group();
    this.root.name = 'char-' + e.id;
    this.speed = 0;
    this.yaw = 0;
    this.targetYaw = null;
    this.pose = 'idle';
    this.time = Math.random() * 10;
    this.phase = 0;
    this.lookTarget = null;
    this.frozen = false;
    this.path = null;
    this.visibleEra = 'all';
    this.world = n.world || null;
    this.cur = {};
    this.opts = n;
    this.build(t);
  }
  build(e) {
    let t = this.def;
    let n = t.height || 1.78;
    let r = n / 1.78;
    let i = mat(t.skin, 0.7);
    let a = mat(t.shirt, t.buttoned ? 0.8 : 0.9);
    let o = mat(t.pants, 0.9);
    let s = mat(t.shoes, 0.6);
    let c = (e, t, n, r) => {
      let i = new THREE.Group();
      i.position.set(t, n, r);
      e.add(i);
      return i;
    };
    let l = (e, t) => {
      t.castShadow = true;
      t.receiveShadow = false;
      e.add(t);
      return t;
    };
    let u = (this.hips = c(this.root, 0, r * 0.95, 0));
    let d = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.16, 0.2, 14), o);
    d.scale.set(1, 1, 0.66);
    l(u, d);
    let f = (this.spine = c(u, 0, 0.07, 0));
    let p = new THREE.Mesh(new THREE.CylinderGeometry(t.tank ? 0.175 : 0.19, 0.165, 0.46, 16), a);
    p.scale.set(1, 1, 0.62);
    p.position.y = 0.21;
    l(f, p);
    let m = (this.chest = c(f, 0, 0.42, 0));
    let h = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), t.tank ? i : a);
    h.scale.set(1.08, 0.42, 0.66);
    l(m, h);
    if (t.tank) {
      for (let e of [-1, 1]) {
        let t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.24), a);
        t.position.set(e * 0.085, 0.075, 0);
        l(m, t);
      }
      let e = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), a);
      e.scale.set(0.82, 0.3, 0.62);
      e.position.y = -0.02;
      l(m, e);
    }
    let g = (this.neck = c(m, 0, 0.06, 0.005));
    l(g, new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.12, 10), i)).position.y = 0.04;
    let _ = (this.head = c(g, 0, 0.15, 0.014));
    this.headMesh = buildHead(t, e);
    _.add(this.headMesh);
    this.arms = [];
    for (let e of [1, -1]) {
      let n = c(m, e * 0.205, 0.02, 0);
      let r = !!t.hood;
      let o = t.tank ? i : a;
      l(n, capsule(0.052, 0.2, (t.tank, i)));
      if (!t.tank) {
        l(n, capsule(0.062, r ? 0.2 : t.buttoned ? 0.17 : 0.08, o));
      }
      let s = c(n, 0, -0.3, 0);
      let u = capsule(0.045, 0.19, r ? a : i);
      l(s, u);
      if (t.buttoned) {
        let e = capsule(0.053, 0.03, a);
        e.position.y = 0.02;
        l(s, e);
      }
      let d = c(s, 0, -0.27, 0);
      let f = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.035), i);
      f.position.y = -0.04;
      l(d, f);
      let p = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.05, 0.022), i);
      p.position.set(-e * 0.04, -0.02, 0.015);
      p.rotation.z = e * 0.5;
      l(d, p);
      this.arms.push({
        sh: n,
        el: s,
        hand: d,
        side: e,
        fa: u,
      });
    }
    if (!this.opts.noPhone) {
      let e = new THREE.Group();
      e.add(new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.15, 0.009), mat('#111114', 0.35, 0.3)));
      let t = new THREE.Mesh(
        new THREE.PlaneGeometry(0.064, 0.135),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0.5, 0.58, 0.72),
        }),
      );
      t.position.z = 0.0047;
      e.add(t);
      let n = new THREE.Mesh(
        new THREE.CircleGeometry(0.006, 10),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(3, 0.2, 0.15),
        }),
      );
      n.position.set(0.02, 0.055, 0.0049);
      e.add(n);
      e.position.set(0, -0.11, 0.02);
      e.rotation.x = -0.2;
      e.visible = false;
      this.arms[0].hand.add(e);
      this.phone = e;
    }
    if (t.tattoo) {
      let e = textTexture(['ONE & ONLY GIRL'], {
        w: 512,
        h: 64,
        font: '700 44px "Frank Ruhl Libre", Georgia, serif',
        color: '#151515',
      });
      let t = new THREE.Mesh(
        new THREE.PlaneGeometry(0.035, 0.17),
        new THREE.MeshStandardMaterial({
          map: e,
          transparent: true,
          roughness: 0.7,
          depthWrite: false,
        }),
      );
      e.center.set(0.5, 0.5);
      e.rotation = Math.PI / 2;
      t.position.set(0, -0.12, 0.047);
      this.arms[1].el.add(t);
    }
    if (t.chain) {
      let e = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), mat('#0d0d0d', 0.4));
      e.position.y = -0.24;
      this.arms[0].el.add(e);
      let t = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.004, 6, 24, Math.PI), mat('#d6d6d6', 0.25, 0.9));
      t.rotation.x = Math.PI / 2 + 0.5;
      t.rotation.z = Math.PI;
      t.position.set(0, 0.03, 0.035);
      m.add(t);
      let n = new THREE.Mesh(new THREE.CircleGeometry(0.014, 6), mat('#e0e0e0', 0.2, 0.9));
      n.position.set(0, -0.06, 0.12);
      m.add(n);
    }
    if (t.hood) {
      let e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(t.shirt, 0.95));
      e.scale.set(1.1, 0.7, 0.75);
      e.rotation.x = -1.9;
      e.position.set(0, 0.04, -0.1);
      m.add(e);
      let n = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 6, 18, Math.PI * 1.25), mat(t.hood, 0.9));
      n.rotation.x = Math.PI / 2;
      n.rotation.z = Math.PI * 0.875 + Math.PI;
      n.position.set(0, 0.07, -0.01);
      m.add(n);
      for (let e of [-1, 1]) {
        let t = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), mat('#f2f2f2', 0.9));
        t.position.set(e * 0.04, -0.08, 0.125);
        m.add(t);
      }
    }
    if (t.buttoned) {
      let e = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 14, Math.PI * 1.5), a);
      e.rotation.x = Math.PI / 2;
      e.rotation.z = Math.PI * 0.25 + Math.PI / 2;
      e.position.set(0, 0.075, 0.01);
      m.add(e);
      let t = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.1), i);
      t.position.set(0, 0, 0.122);
      m.add(t);
    }
    if (t.shirtPrint) {
      let e =
        t.shirtPrint === 'fume'
          ? textTexture(['FUME'], {
              w: 256,
              h: 96,
              font: '900 64px Impact, "Arial Black", sans-serif',
              color: '#e8752a',
            })
          : textTexture(['⌒⌒⌒'], {
              w: 128,
              h: 128,
              font: '400 40px sans-serif',
              color: '#e9e9e9',
            });
      let n = new THREE.Mesh(
        new THREE.PlaneGeometry(t.shirtPrint === 'fume' ? 0.11 : 0.07, t.shirtPrint === 'fume' ? 0.04 : 0.07),
        new THREE.MeshStandardMaterial({
          map: e,
          transparent: true,
          roughness: 0.9,
          depthWrite: false,
        }),
      );
      n.position.set(t.shirtPrint === 'fume' ? 0.07 : -0.07, -0.08, 0.12);
      m.add(n);
    }
    this.legs = [];
    for (let e of [1, -1]) {
      let n = c(u, e * 0.095, -0.05, 0);
      l(n, capsule(0.078, 0.33, o));
      let r = c(n, 0, -0.46, 0);
      l(r, capsule(0.062, 0.32, t.shorts ? i : o));
      if (t.shorts) {
        let e = capsule(0.08, 0.02, o);
        e.position.y = 0.06;
        l(r, e);
      }
      let a = c(r, 0, -0.44, 0);
      let d = t.socks === 'kitty' ? this.kittySock() : null;
      let f = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.05, 0.12, 10),
        d
          ? new THREE.MeshStandardMaterial({
              map: d,
              roughness: 0.9,
            })
          : mat(t.socks || '#ffffff', 0.9),
      );
      f.position.y = 0.055;
      if (t.shorts || t.socks === 'kitty') {
        l(a, f);
      }
      let p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.27), s);
      p.position.set(0, -0.03, 0.06);
      l(a, p);
      let m = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.025, 0.28), mat(t.shoes === '#111111' ? '#f0f0f0' : '#dcdcdc', 0.8));
      m.position.set(0, -0.07, 0.06);
      l(a, m);
      if (t.shoes === '#111111') {
        let e = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.02, 0.15), mat('#f0f0f0', 0.7));
        e.position.set(0, -0.02, 0.07);
        l(a, e);
      }
      this.legs.push({
        th: n,
        kn: r,
        an: a,
        side: e,
      });
    }
    this.root.traverse((e) => {
      if (e.isMesh) {
        e.castShadow = true;
      }
    });
    this.height = n;
  }
  kittySock() {
    let e = document.createElement('canvas');
    e.width = 64;
    e.height = 64;
    let t = e.getContext('2d');
    t.fillStyle = '#ffffff';
    t.fillRect(0, 0, 64, 64);
    t.fillStyle = '#5fd0c9';
    t.fillRect(0, 24, 64, 16);
    t.fillStyle = '#ff7eb6';
    for (let e = 0; e < 4; e++) {
      t.beginPath();
      t.arc(8 + e * 16, 12, 4, 0, Math.PI * 2);
      t.fill();
    }
    let n = new THREE.CanvasTexture(e);
    n.colorSpace = THREE.SRGBColorSpace;
    return n;
  }
  setPosition(e, t, n) {
    this.root.position.set(e, t, n);
  }
  get position() {
    return this.root.position;
  }
  face(e, t = false) {
    this.targetYaw = e;
    if (t) {
      this.yaw = e;
      this.root.rotation.y = e;
    }
  }
  faceTowards(e, t, n = false) {
    this.face(Math.atan2(e - this.root.position.x, t - this.root.position.z), n);
  }
  lookAt(e) {
    this.lookTarget = e;
  }
  walkPath(e, t = 1.4, n = null) {
    this.path = {
      points: e.map((e) =>
        Array.isArray(e)
          ? {
              x: e[0],
              z: e[1],
            }
          : e,
      ),
      i: 0,
      speed: t,
      onDone: n,
    };
  }
  stop() {
    this.path = null;
    this.speed = 0;
  }
  setPose(e) {
    this.pose = e;
  }
  update(e, t) {
    if (this.frozen) {
      return;
    }
    this.time += e;
    t = t || this.world;
    let n = 0;
    if (this.path) {
      let r = this.path;
      let i = r.points[r.i];
      let a = this.root.position;
      let o = i.x - a.x;
      let s = i.z - a.z;
      let c = Math.hypot(o, s);
      if (c < 0.35) {
        r.i++;
        if (r.i >= r.points.length) {
          let e = r.onDone;
          this.path = null;
          this.speed = 0;
          if (e) {
            e();
          }
        }
      } else {
        let i = r.speed;
        let l = Math.min(c, i * e);
        let u = a.x + (o / c) * l;
        let d = a.z + (s / c) * l;
        if (t && !r.noCollide) {
          let e = a.y;
          let n = t.colliders.resolve(u, d, 0.28, e + 0.45, e + 1.7, 2);
          u = n.x;
          d = n.z;
        }
        a.x = u;
        a.z = d;
        this.targetYaw = Math.atan2(o, s);
        n = i;
      }
    }
    this.speed = damp(this.speed, n, 8, e);
    if (t && !this.noGround) {
      let n = t.groundAt(this.root.position.x, this.root.position.z, this.root.position.y + 0.3, 0.25);
      this.root.position.y = damp(this.root.position.y, n, 18, e);
    }
    if (this.targetYaw !== null) {
      this.yaw = dampAngle(this.yaw, this.targetYaw, 8, e);
      this.root.rotation.y = this.yaw;
    }
    this.animate(e);
  }
  animate(e) {
    let t = this.time;
    let n = this.speed;
    let r = {};
    let i = (e, t = 0, n = 0, i = 0) => {
      r[e] = [t, n, i];
    };
    for (let e of ['hips', 'spine', 'chest', 'neck', 'head', 'sh0', 'sh1', 'el0', 'el1', 'th0', 'th1', 'kn0', 'kn1', 'an0', 'an1', 'ha0', 'ha1']) {
      i(e);
    }
    let a = (this.height / 1.78) * 0.95;
    let o = Math.sin(t * 1.6) * 0.02;
    i('chest', o, 0, 0);
    i('sh0', 0.05, 0, 0.12);
    i('sh1', 0.05, 0, -0.12);
    i('el0', -0.15);
    i('el1', -0.15);
    if (n > 0.15) {
      let t = clamp((n - 2.2) / 2.5, 0, 1);
      let r = 1.35 + t * 0.9;
      this.phase += (n / r) * Math.PI * 2 * e * 0.5;
      let o = this.phase;
      let s = 0.45 + t * 0.45;
      i('th0', Math.sin(o) * s, 0, 0);
      i('th1', -Math.sin(o) * s, 0, 0);
      i('kn0', Math.max(0, -Math.cos(o)) * (0.7 + t * 0.8) + 0.1, 0, 0);
      i('kn1', Math.max(0, Math.cos(o)) * (0.7 + t * 0.8) + 0.1, 0, 0);
      i('an0', Math.max(0, Math.sin(o)) * 0.2);
      i('an1', Math.max(0, -Math.sin(o)) * 0.2);
      i('sh0', -Math.sin(o) * (0.35 + t * 0.6), 0, 0.12);
      i('sh1', Math.sin(o) * (0.35 + t * 0.6), 0, -0.12);
      i('el0', -0.25 - t * 1.1);
      i('el1', -0.25 - t * 1.1);
      i('spine', 0.04 + t * 0.18, Math.sin(o) * 0.06, 0);
      a += Math.abs(Math.cos(o)) * (0.03 + t * 0.04) - 0.02;
    } else {
      let e = this.pose;
      if (e === 'sit') {
        a = 0.5;
        i('th0', -1.45, 0, 0.05);
        i('th1', -1.45, 0, -0.05);
        i('kn0', 1.45);
        i('kn1', 1.45);
        i('sh0', -0.35, 0, 0.1);
        i('sh1', -0.35, 0, -0.1);
        i('el0', -0.9);
        i('el1', -0.9);
        i('spine', 0.18 + o);
      } else if (e === 'sitTalk') {
        a = 0.5;
        i('th0', -1.45, 0, 0.12);
        i('th1', -1.45, 0, -0.12);
        i('kn0', 1.45);
        i('kn1', 1.45);
        i('spine', 0.25 + o, 0, 0);
        i('sh0', -0.6 + Math.sin(t * 2.1) * 0.15, 0, 0.2);
        i('sh1', -0.5, 0, -0.15);
        i('el0', -1.2 + Math.sin(t * 2.7) * 0.2);
        i('el1', -1);
        i('head', 0.05 + Math.sin(t * 1.7) * 0.06, Math.sin(t * 0.9) * 0.15, 0);
      } else if (e === 'talk') {
        i('sh0', -0.25 + Math.sin(t * 2.3) * 0.25, 0, 0.25);
        i('el0', -0.9 + Math.sin(t * 3.1) * 0.3);
        i('sh1', 0.05, 0, -0.15);
        i('head', Math.sin(t * 1.9) * 0.06, Math.sin(t * 1.1) * 0.12, 0);
      } else if (e === 'dance') {
        let e = t * 7.5;
        a += Math.abs(Math.sin(e)) * 0.06 - 0.04;
        i('hips', 0, Math.sin(e * 0.5) * 0.25, Math.sin(e) * 0.05);
        i('sh0', -2.4 + Math.sin(e) * 0.4, 0, 0.3);
        i('sh1', -2.4 - Math.sin(e) * 0.4, 0, -0.3);
        i('el0', -0.5 + Math.sin(e + 1) * 0.4);
        i('el1', -0.5 - Math.sin(e + 1) * 0.4);
        i('head', Math.sin(e) * 0.15, 0, Math.sin(e * 0.5) * 0.1);
        i('th0', Math.max(0, Math.sin(e)) * 0.3);
        i('th1', Math.max(0, -Math.sin(e)) * 0.3);
        i('th0', -Math.max(0, Math.sin(e)) * 0.3);
        i('th1', -Math.max(0, -Math.sin(e)) * 0.3);
        i('kn0', Math.max(0, Math.sin(e)) * 0.5);
        i('kn1', Math.max(0, -Math.sin(e)) * 0.5);
      } else if (e === 'scared') {
        a -= 0.25;
        i('spine', 0.5);
        i('th0', -0.7);
        i('th1', -0.7);
        i('kn0', 1.2);
        i('kn1', 1.2);
        i('an0', -0.4);
        i('an1', -0.4);
        i('sh0', -2.2, 0, 0.6);
        i('sh1', -2.2, 0, -0.6);
        i('el0', -2);
        i('el1', -2);
        i('head', 0.4 + Math.sin(t * 20) * 0.02);
      } else if (e === 'crouch') {
        a -= 0.4;
        i('spine', 0.35);
        i('th0', -1.3);
        i('th1', -1.1);
        i('kn0', 2.1);
        i('kn1', 1.9);
        i('an0', -0.6);
        i('an1', -0.6);
        i('sh0', -0.8, 0, 0.1);
        i('sh1', -0.6, 0, -0.1);
        i('el0', -0.8);
        i('el1', -0.8);
      } else if (e === 'sleep') {
        a = 0.5;
        i('th0', -1.2, 0, 0.1);
        i('th1', -1, 0, -0.1);
        i('kn0', 0.9);
        i('kn1', 0.7);
        i('spine', -0.35);
        i('head', -0.25, 0.4, 0.35);
        i('sh0', 0.2, 0, 0.35);
        i('sh1', 0.2, 0, -0.35);
        i('el0', -1.3);
        i('el1', -1.3);
      } else if (e === 'push') {
        i('spine', 0.25);
        i('sh0', -1.5, 0, 0.1);
        i('sh1', -1.5, 0, -0.1);
        i('el0', -0.15);
        i('el1', -0.15);
        i('th0', 0.4);
        i('th1', -0.3);
        i('kn1', 0.3);
      } else if (e === 'angry') {
        i('spine', 0.12 + Math.sin(t * 6) * 0.03);
        i('sh0', -0.4 + Math.sin(t * 5) * 0.4, 0, 0.35);
        i('el0', -1.4);
        i('sh1', -0.3 - Math.sin(t * 4) * 0.3, 0, -0.35);
        i('el1', -1.2);
        i('head', 0.1 + Math.sin(t * 6) * 0.05, Math.sin(t * 2) * 0.1, 0);
      } else if (e === 'film') {
        i('sh0', -1.35, 0.25, 0.25);
        i('el0', -1.2);
        i('sh1', -0.4, 0, -0.2);
        i('el1', -1.2);
        i('head', 0.08, 0.1, 0);
      } else if (e === 'cut') {
        i('spine', 0.25);
        i('sh0', -1.25 + Math.sin(t * 3) * 0.15, 0.2, 0.15);
        i('el0', -1.3 + Math.sin(t * 6) * 0.2);
        i('sh1', -1.1, -0.2, -0.15);
        i('el1', -1);
        i('head', 0.35, 0, 0);
      } else if (e === 'peek') {
        i('spine', 0.1, 0, 0.25);
        i('neck', 0, 0, 0.2);
        i('head', 0, 0.2, 0.15);
        i('sh1', -0.3, 0, -0.1);
        i('el1', -1.8);
      } else if (e === 'wave') {
        i('sh0', -2.7, 0, 0.3);
        i('el0', -0.4 + Math.sin(t * 9) * 0.35);
      } else if (e === 'bar') {
        i('spine', 0.15);
        i('sh0', -0.7, 0, 0.1);
        i('sh1', -0.7, 0, -0.1);
        i('el0', -0.6);
        i('el1', -0.6);
        i('head', 0.1 + Math.sin(t * 1.3) * 0.05, Math.sin(t * 0.7) * 0.25, 0);
      } else if (e === 'lean') {
        i('hips', 0, 0, 0.06);
        i('th0', 0.1, 0, 0.08);
        i('kn0', -0.15);
        i('sh0', 0.1, 0, 0.3);
        i('sh1', -0.25, 0, -0.25);
        i('el1', -1.6);
      } else if (e === 'pant') {
        a -= 0.08;
        i('spine', 0.75 + Math.sin(t * 7) * 0.04);
        i('th0', -0.35);
        i('th1', -0.35);
        i('kn0', 0.45);
        i('kn1', 0.45);
        i('sh0', -0.9, 0, 0.15);
        i('sh1', -0.9, 0, -0.15);
        i('el0', -0.2);
        i('el1', -0.2);
        i('head', -0.5);
      } else if (e === 'hold') {
        i('sh0', -0.9, 0, 0.1);
        i('el0', -0.9);
        i('sh1', -0.9, 0, -0.1);
        i('el1', -0.9);
        i('head', 0.3);
      } else if (e === 'lie') {
        a = 0.16;
        i('hips', -Math.PI / 2, 0, 0);
        i('sh0', 0.2, 0, 0.3);
        i('sh1', 0.2, 0, -0.3);
      } else {
        i('hips', 0, Math.sin(t * 0.4) * 0.05, Math.sin(t * 0.6) * 0.02);
        i('head', Math.sin(t * 0.5) * 0.04, Math.sin(t * 0.33) * 0.15, 0);
      }
    }
    if (this.phone) {
      this.phone.visible = this.pose === 'film' && n <= 0.15;
    }
    let s = typeof this.lookTarget == 'function' ? this.lookTarget() : this.lookTarget;
    if (s) {
      let e = this.root.position;
      let t = s.x - e.x;
      let n = s.z - e.z;
      let i = wrapAngle(Math.atan2(t, n) - this.yaw);
      i = clamp(i, -1.1, 1.1);
      let a = s.y - (e.y + 1.6);
      let o = clamp(-Math.atan2(a, Math.hypot(t, n)), -0.6, 0.6);
      r.head = [o * 0.7, i * 0.7, 0];
      r.neck = [o * 0.3, i * 0.3, 0];
    }
    let c = (t, n) => {
      let i = r[t];
      let a = (this.cur[t] ||= [0, 0, 0]);
      for (let t = 0; t < 3; t++) {
        a[t] = damp(a[t], i[t], 12, e);
      }
      n.rotation.set(a[0], a[1], a[2]);
    };
    c('hips', this.hips);
    c('spine', this.spine);
    c('chest', this.chest);
    c('neck', this.neck);
    c('head', this.head);
    let l = this.arms;
    let u = this.legs;
    c('sh0', l[0].sh);
    c('sh1', l[1].sh);
    c('el0', l[0].el);
    c('el1', l[1].el);
    c('th0', u[0].th);
    c('th1', u[1].th);
    c('kn0', u[0].kn);
    c('kn1', u[1].kn);
    c('an0', u[0].an);
    c('an1', u[1].an);
    this.cur.hipY = damp(this.cur.hipY ?? a, a, 12, e);
    this.hips.position.y = this.cur.hipY;
  }
  handWorld(e = 0, t = new THREE.Vector3()) {
    return this.arms[e].hand.getWorldPosition(t);
  }
  headWorld(e = new THREE.Vector3()) {
    return this.head.getWorldPosition(e);
  }
  setVisible(e) {
    this.root.visible = e;
  }
  setEcho(e) {
    this.root.traverse((t) => {
      if (t.isMesh) {
        if (e) {
          t.userData.origMat ||= t.material;
          let e = t.userData.origMat.clone();
          if (e.isMeshStandardMaterial) {
            e.emissive = new THREE.Color(3811864);
            e.emissiveIntensity = 0.35;
          }
          t.material = e;
        } else if (t.userData.origMat) {
          t.material = t.userData.origMat;
        }
      }
    });
  }
}
