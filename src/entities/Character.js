import * as THREE from 'three';
import { rng, damp, dampAngle, clamp, wrapAngle } from '../core/utils.js';

const matCache = new Map();

function mat(e, t = .85, n = 0) {
  let r = `${e}|${t}|${n}`;
  return matCache.has(r) || matCache.set(r, new THREE.MeshStandardMaterial({
    color: e,
    roughness: t,
    metalness: n
  })), matCache.get(r);
}

function capsule(e, t, n, r = 10) {
  let i = new THREE.CapsuleGeometry(e, t, 4, r);
  i.translate(0, -t / 2 - e, 0);
  let a = new THREE.Mesh(i, n);
  return a.castShadow = !0, a;
}

function textTexture(e, {
  w: t = 256,
  h: n = 64,
  font: r = "700 30px \"Frank Ruhl Libre\", serif",
  color: i = "#141414",
  bg: a = null,
  rotate: o = 0
} = {}) {
  let s = document.createElement("canvas");
  s.width = t, s.height = n;
  let c = s.getContext("2d");
  a ? (c.fillStyle = a, c.fillRect(0, 0, t, n)) : c.clearRect(0, 0, t, n), c.fillStyle = i, c.font = r, c.textAlign = "center", c.textBaseline = "middle", o && (c.translate(t / 2, n / 2), c.rotate(o), c.translate(-t / 2, -n / 2)), e.forEach((r, i) => c.fillText(r, t / 2, n / (e.length + 1) * (i + 1)));
  let l = new THREE.CanvasTexture(s);
  return l.colorSpace = THREE.SRGBColorSpace, l;
}

function buildHead(e, t) {
  let n = .118,
    r = new THREE.Group(),
    i = mat(e.skin, .66),
    a = new THREE.Mesh(new THREE.SphereGeometry(n, 28, 20, Math.PI / 2 + 1.2, Math.PI * 2 - 2.4, 0, Math.PI), i);
  a.scale.set(.9, 1.1, .98), a.castShadow = !0, r.add(a);
  let o = new THREE.SphereGeometry(n, 40, 34, Math.PI / 2 - 1.2, 2.4, 0, Math.PI),
    s = o.attributes.position,
    c = o.attributes.uv;
  for (let e = 0; e < s.count; e++) {
    let t = s.getX(e),
      r = s.getY(e);
    c.setXY(e, .5 + t / (n * 2.6), .62 + (r - n * .08) / (n * 2.19));
  }
  c.needsUpdate = !0;
  let l = new THREE.Mesh(o, new THREE.MeshStandardMaterial({
    map: t,
    roughness: .66
  }));
  l.scale.copy(a.scale), r.add(l), r.userData.faceMat = l.material;
  for (let e of [-1, 1]) {
    let t = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), i);
    t.scale.set(.45, 1, .8), t.position.set(e * n * .92, -.005, -.005), r.add(t);
  }
  let u = mat(e.hair, .95),
    d = rng(e.id.length * 97 + 3),
    f = new THREE.Group();
  if (e.hairStyle === "straight") {
    let e = new THREE.Mesh(new THREE.SphereGeometry(n * 1.04, 26, 12, 0, Math.PI * 2, 0, .95), u);
    e.scale.copy(a.scale), e.position.y = .006, f.add(e);
    let t = new THREE.Mesh(new THREE.SphereGeometry(n * 1.035, 24, 10, Math.PI / 2 + 1.3, Math.PI * 2 - 2.6, .9, 1.05), u);
    t.scale.copy(a.scale), f.add(t);
    for (let e = 0; e < 11; e++) {
      let t = -.75 + 1.5 / 10 * e,
        r = .88 + Math.abs(t) * .12,
        i = n * 1.05,
        a = new THREE.Mesh(new THREE.BoxGeometry(.026, .045, .01), u);
      a.position.set(Math.sin(r) * Math.sin(t) * i * .9, Math.cos(r) * i * 1.1 + .002, Math.sin(r) * Math.cos(t) * i * .98), a.rotation.set(.55, t, (e - 5) * .07), f.add(a);
    }
  } else {
    let t = e.hairStyle === "curlyFade",
      r = t ? .82 : .98,
      i = new THREE.Mesh(new THREE.SphereGeometry(n * 1.03, 24, 10, 0, Math.PI * 2, 0, r), u);
    i.scale.copy(a.scale), i.position.y = .004, f.add(i);
    let o = new THREE.Mesh(new THREE.SphereGeometry(n * 1.02, 22, 10, Math.PI / 2 + 1.3, Math.PI * 2 - 2.6, r - .05, t ? .75 : 1), t ? mat(new THREE.Color(e.hair).lerp(new THREE.Color(e.skin), .45).getStyle(), 1) : u);
    o.scale.copy(a.scale), f.add(o);
    let s = t ? 120 : 210,
      c = new THREE.IcosahedronGeometry(.019, 1),
      l = [u, mat(new THREE.Color(e.hair).multiplyScalar(1.6).getStyle(), .95), mat(new THREE.Color(e.hair).multiplyScalar(.65).getStyle(), .95)],
      p = t ? .85 : 1.25;
    for (let e = 0; e < s; e++) {
      let e = Math.acos(1 - d() * (1 - Math.cos(p))),
        r = d.range(0, Math.PI * 2),
        i = Math.cos(r);
      if (i > .3 && e > .6 || i > -.1 && e > .95) continue;
      let a = n * (1.02 + d.range(.03, .17) * (t ? .8 : 1)),
        o = new THREE.Mesh(c, d.pick(l));
      o.position.set(Math.sin(e) * Math.sin(r) * a * .92, Math.cos(e) * a * 1.08 + .01, Math.sin(e) * i * a * .99), o.scale.setScalar(d.range(.85, 1.4)), o.rotation.set(d() * 3, d() * 3, 0), f.add(o);
    }
  }
  if (r.add(f), e.glasses) {
    let e = mat("#6d6d72", .5, .4);
    for (let t of [-1, 1]) {
      let i = new THREE.Mesh(new THREE.BoxGeometry(.003, .003, .085), e);
      i.position.set(t * n * .9, .012, .02), r.add(i);
    }
  }
  return r.userData.R = n, r;
}

export class Character {
  constructor(e, t, n = {}) {
    this.def = e, this.id = e.id, this.root = new THREE.Group(), this.root.name = "char-" + e.id, this.speed = 0, this.yaw = 0, this.targetYaw = null, this.pose = "idle", this.time = Math.random() * 10, this.phase = 0, this.lookTarget = null, this.frozen = !1, this.path = null, this.visibleEra = "all", this.world = n.world || null, this.cur = {}, this.opts = n, this.build(t);
  }
  build(e) {
    let t = this.def,
      n = t.height || 1.78,
      r = n / 1.78,
      i = mat(t.skin, .7),
      a = mat(t.shirt, t.buttoned ? .8 : .9),
      o = mat(t.pants, .9),
      s = mat(t.shoes, .6),
      c = (e, t, n, r) => {
        let i = new THREE.Group();
        return i.position.set(t, n, r), e.add(i), i;
      },
      l = (e, t) => (t.castShadow = !0, t.receiveShadow = !1, e.add(t), t),
      u = this.hips = c(this.root, 0, .95 * r, 0),
      d = new THREE.Mesh(new THREE.CylinderGeometry(.165, .16, .2, 14), o);
    d.scale.set(1, 1, .66), l(u, d);
    let f = this.spine = c(u, 0, .07, 0),
      p = new THREE.Mesh(new THREE.CylinderGeometry(t.tank ? .175 : .19, .165, .46, 16), a);
    p.scale.set(1, 1, .62), p.position.y = .21, l(f, p);
    let m = this.chest = c(f, 0, .42, 0),
      h = new THREE.Mesh(new THREE.SphereGeometry(.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), t.tank ? i : a);
    if (h.scale.set(1.08, .42, .66), l(m, h), t.tank) {
      for (let e of [-1, 1]) {
        let t = new THREE.Mesh(new THREE.BoxGeometry(.05, .02, .24), a);
        t.position.set(e * .085, .075, 0), l(m, t);
      }
      let e = new THREE.Mesh(new THREE.SphereGeometry(.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), a);
      e.scale.set(.82, .3, .62), e.position.y = -.02, l(m, e);
    }
    let g = this.neck = c(m, 0, .06, .005);
    l(g, new THREE.Mesh(new THREE.CylinderGeometry(.056, .062, .12, 10), i)).position.y = .04;
    let _ = this.head = c(g, 0, .15, .014);
    this.headMesh = buildHead(t, e), _.add(this.headMesh), this.arms = [];
    for (let e of [1, -1]) {
      let n = c(m, e * .205, .02, 0),
        r = !!t.hood,
        o = t.tank ? i : a;
      l(n, capsule(.052, .2, (t.tank, i))), t.tank || l(n, capsule(.062, r ? .2 : t.buttoned ? .17 : .08, o));
      let s = c(n, 0, -.3, 0),
        u = capsule(.045, .19, r ? a : i);
      if (l(s, u), t.buttoned) {
        let e = capsule(.053, .03, a);
        e.position.y = .02, l(s, e);
      }
      let d = c(s, 0, -.27, 0),
        f = new THREE.Mesh(new THREE.BoxGeometry(.075, .1, .035), i);
      f.position.y = -.04, l(d, f);
      let p = new THREE.Mesh(new THREE.BoxGeometry(.022, .05, .022), i);
      p.position.set(-e * .04, -.02, .015), p.rotation.z = e * .5, l(d, p), this.arms.push({
        sh: n,
        el: s,
        hand: d,
        side: e,
        fa: u
      });
    }
    if (!this.opts.noPhone) {
      let e = new THREE.Group();
      e.add(new THREE.Mesh(new THREE.BoxGeometry(.072, .15, .009), mat("#111114", .35, .3)));
      let t = new THREE.Mesh(new THREE.PlaneGeometry(.064, .135), new THREE.MeshBasicMaterial({
        color: new THREE.Color(.5, .58, .72)
      }));
      t.position.z = .0047, e.add(t);
      let n = new THREE.Mesh(new THREE.CircleGeometry(.006, 10), new THREE.MeshBasicMaterial({
        color: new THREE.Color(3, .2, .15)
      }));
      n.position.set(.02, .055, .0049), e.add(n), e.position.set(0, -.11, .02), e.rotation.x = -.2, e.visible = !1, this.arms[0].hand.add(e), this.phone = e;
    }
    if (t.tattoo) {
      let e = textTexture(["ONE & ONLY GIRL"], {
          w: 512,
          h: 64,
          font: "700 44px \"Frank Ruhl Libre\", Georgia, serif",
          color: "#151515"
        }),
        t = new THREE.Mesh(new THREE.PlaneGeometry(.035, .17), new THREE.MeshStandardMaterial({
          map: e,
          transparent: !0,
          roughness: .7,
          depthWrite: !1
        }));
      e.center.set(.5, .5), e.rotation = Math.PI / 2, t.position.set(0, -.12, .047), this.arms[1].el.add(t);
    }
    if (t.chain) {
      let e = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .03, 12), mat("#0d0d0d", .4));
      e.position.y = -.24, this.arms[0].el.add(e);
      let t = new THREE.Mesh(new THREE.TorusGeometry(.075, .004, 6, 24, Math.PI), mat("#d6d6d6", .25, .9));
      t.rotation.x = Math.PI / 2 + .5, t.rotation.z = Math.PI, t.position.set(0, .03, .035), m.add(t);
      let n = new THREE.Mesh(new THREE.CircleGeometry(.014, 6), mat("#e0e0e0", .2, .9));
      n.position.set(0, -.06, .12), m.add(n);
    }
    if (t.hood) {
      let e = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(t.shirt, .95));
      e.scale.set(1.1, .7, .75), e.rotation.x = -1.9, e.position.set(0, .04, -.1), m.add(e);
      let n = new THREE.Mesh(new THREE.TorusGeometry(.085, .022, 6, 18, Math.PI * 1.25), mat(t.hood, .9));
      n.rotation.x = Math.PI / 2, n.rotation.z = Math.PI * .875 + Math.PI, n.position.set(0, .07, -.01), m.add(n);
      for (let e of [-1, 1]) {
        let t = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .22, 4), mat("#f2f2f2", .9));
        t.position.set(e * .04, -.08, .125), m.add(t);
      }
    }
    if (t.buttoned) {
      let e = new THREE.Mesh(new THREE.TorusGeometry(.06, .018, 6, 14, Math.PI * 1.5), a);
      e.rotation.x = Math.PI / 2, e.rotation.z = Math.PI * .25 + Math.PI / 2, e.position.set(0, .075, .01), m.add(e);
      let t = new THREE.Mesh(new THREE.PlaneGeometry(.06, .1), i);
      t.position.set(0, 0, .122), m.add(t);
    }
    if (t.shirtPrint) {
      let e = t.shirtPrint === "fume" ? textTexture(["FUME"], {
          w: 256,
          h: 96,
          font: "900 64px Impact, \"Arial Black\", sans-serif",
          color: "#e8752a"
        }) : textTexture(["⌒⌒⌒"], {
          w: 128,
          h: 128,
          font: "400 40px sans-serif",
          color: "#e9e9e9"
        }),
        n = new THREE.Mesh(new THREE.PlaneGeometry(t.shirtPrint === "fume" ? .11 : .07, t.shirtPrint === "fume" ? .04 : .07), new THREE.MeshStandardMaterial({
          map: e,
          transparent: !0,
          roughness: .9,
          depthWrite: !1
        }));
      n.position.set(t.shirtPrint === "fume" ? .07 : -.07, -.08, .12), m.add(n);
    }
    this.legs = [];
    for (let e of [1, -1]) {
      let n = c(u, e * .095, -.05, 0);
      l(n, capsule(.078, .33, o));
      let r = c(n, 0, -.46, 0);
      if (l(r, capsule(.062, .32, t.shorts ? i : o)), t.shorts) {
        let e = capsule(.08, .02, o);
        e.position.y = .06, l(r, e);
      }
      let a = c(r, 0, -.44, 0),
        d = t.socks === "kitty" ? this.kittySock() : null,
        f = new THREE.Mesh(new THREE.CylinderGeometry(.052, .05, .12, 10), d ? new THREE.MeshStandardMaterial({
          map: d,
          roughness: .9
        }) : mat(t.socks || "#ffffff", .9));
      f.position.y = .055, (t.shorts || t.socks === "kitty") && l(a, f);
      let p = new THREE.Mesh(new THREE.BoxGeometry(.1, .075, .27), s);
      p.position.set(0, -.03, .06), l(a, p);
      let m = new THREE.Mesh(new THREE.BoxGeometry(.105, .025, .28), mat(t.shoes === "#111111" ? "#f0f0f0" : "#dcdcdc", .8));
      if (m.position.set(0, -.07, .06), l(a, m), t.shoes === "#111111") {
        let e = new THREE.Mesh(new THREE.BoxGeometry(.108, .02, .15), mat("#f0f0f0", .7));
        e.position.set(0, -.02, .07), l(a, e);
      }
      this.legs.push({
        th: n,
        kn: r,
        an: a,
        side: e
      });
    }
    this.root.traverse(e => {
      e.isMesh && (e.castShadow = !0);
    }), this.height = n;
  }
  kittySock() {
    let e = document.createElement("canvas");
    e.width = 64, e.height = 64;
    let t = e.getContext("2d");
    t.fillStyle = "#ffffff", t.fillRect(0, 0, 64, 64), t.fillStyle = "#5fd0c9", t.fillRect(0, 24, 64, 16), t.fillStyle = "#ff7eb6";
    for (let e = 0; e < 4; e++) t.beginPath(), t.arc(8 + e * 16, 12, 4, 0, Math.PI * 2), t.fill();
    let n = new THREE.CanvasTexture(e);
    return n.colorSpace = THREE.SRGBColorSpace, n;
  }
  setPosition(e, t, n) {
    this.root.position.set(e, t, n);
  }
  get position() {
    return this.root.position;
  }
  face(e, t = !1) {
    this.targetYaw = e, t && (this.yaw = e, this.root.rotation.y = e);
  }
  faceTowards(e, t, n = !1) {
    this.face(Math.atan2(e - this.root.position.x, t - this.root.position.z), n);
  }
  lookAt(e) {
    this.lookTarget = e;
  }
  walkPath(e, t = 1.4, n = null) {
    this.path = {
      points: e.map(e => Array.isArray(e) ? {
        x: e[0],
        z: e[1]
      } : e),
      i: 0,
      speed: t,
      onDone: n
    };
  }
  stop() {
    this.path = null, this.speed = 0;
  }
  setPose(e) {
    this.pose = e;
  }
  update(e, t) {
    if (this.frozen) return;
    this.time += e, t = t || this.world;
    let n = 0;
    if (this.path) {
      let r = this.path,
        i = r.points[r.i],
        a = this.root.position,
        o = i.x - a.x,
        s = i.z - a.z,
        c = Math.hypot(o, s);
      if (c < .35) {
        if (r.i++, r.i >= r.points.length) {
          let e = r.onDone;
          this.path = null, this.speed = 0, e && e();
        }
      } else {
        let i = r.speed,
          l = Math.min(c, i * e),
          u = a.x + o / c * l,
          d = a.z + s / c * l;
        if (t && !r.noCollide) {
          let e = a.y,
            n = t.colliders.resolve(u, d, .28, e + .45, e + 1.7, 2);
          u = n.x, d = n.z;
        }
        a.x = u, a.z = d, this.targetYaw = Math.atan2(o, s), n = i;
      }
    }
    if (this.speed = damp(this.speed, n, 8, e), t && !this.noGround) {
      let n = t.groundAt(this.root.position.x, this.root.position.z, this.root.position.y + .3, .25);
      this.root.position.y = damp(this.root.position.y, n, 18, e);
    }
    this.targetYaw !== null && (this.yaw = dampAngle(this.yaw, this.targetYaw, 8, e), this.root.rotation.y = this.yaw), this.animate(e);
  }
  animate(e) {
    let t = this.time,
      n = this.speed,
      r = {},
      i = (e, t = 0, n = 0, i = 0) => {
        r[e] = [t, n, i];
      };
    for (let e of ["hips", "spine", "chest", "neck", "head", "sh0", "sh1", "el0", "el1", "th0", "th1", "kn0", "kn1", "an0", "an1", "ha0", "ha1"]) i(e);
    let a = .95 * (this.height / 1.78),
      o = Math.sin(t * 1.6) * .02;
    if (i("chest", o, 0, 0), i("sh0", .05, 0, .12), i("sh1", .05, 0, -.12), i("el0", -.15), i("el1", -.15), n > .15) {
      let t = clamp((n - 2.2) / 2.5, 0, 1),
        r = 1.35 + t * .9;
      this.phase += n / r * Math.PI * 2 * e * .5;
      let o = this.phase,
        s = .45 + t * .45;
      i("th0", Math.sin(o) * s, 0, 0), i("th1", -Math.sin(o) * s, 0, 0), i("kn0", Math.max(0, -Math.cos(o)) * (.7 + t * .8) + .1, 0, 0), i("kn1", Math.max(0, Math.cos(o)) * (.7 + t * .8) + .1, 0, 0), i("an0", Math.max(0, Math.sin(o)) * .2), i("an1", Math.max(0, -Math.sin(o)) * .2), i("sh0", -Math.sin(o) * (.35 + t * .6), 0, .12), i("sh1", Math.sin(o) * (.35 + t * .6), 0, -.12), i("el0", -.25 - t * 1.1), i("el1", -.25 - t * 1.1), i("spine", .04 + t * .18, Math.sin(o) * .06, 0), a += Math.abs(Math.cos(o)) * (.03 + t * .04) - .02;
    } else {
      let e = this.pose;
      if (e === "sit") a = .5, i("th0", -1.45, 0, .05), i("th1", -1.45, 0, -.05), i("kn0", 1.45), i("kn1", 1.45), i("sh0", -.35, 0, .1), i("sh1", -.35, 0, -.1), i("el0", -.9), i("el1", -.9), i("spine", .18 + o);else if (e === "sitTalk") a = .5, i("th0", -1.45, 0, .12), i("th1", -1.45, 0, -.12), i("kn0", 1.45), i("kn1", 1.45), i("spine", .25 + o, 0, 0), i("sh0", -.6 + Math.sin(t * 2.1) * .15, 0, .2), i("sh1", -.5, 0, -.15), i("el0", -1.2 + Math.sin(t * 2.7) * .2), i("el1", -1), i("head", .05 + Math.sin(t * 1.7) * .06, Math.sin(t * .9) * .15, 0);else if (e === "talk") i("sh0", -.25 + Math.sin(t * 2.3) * .25, 0, .25), i("el0", -.9 + Math.sin(t * 3.1) * .3), i("sh1", .05, 0, -.15), i("head", Math.sin(t * 1.9) * .06, Math.sin(t * 1.1) * .12, 0);else if (e === "dance") {
        let e = t * 7.5;
        a += Math.abs(Math.sin(e)) * .06 - .04, i("hips", 0, Math.sin(e * .5) * .25, Math.sin(e) * .05), i("sh0", -2.4 + Math.sin(e) * .4, 0, .3), i("sh1", -2.4 - Math.sin(e) * .4, 0, -.3), i("el0", -.5 + Math.sin(e + 1) * .4), i("el1", -.5 - Math.sin(e + 1) * .4), i("head", Math.sin(e) * .15, 0, Math.sin(e * .5) * .1), i("th0", Math.max(0, Math.sin(e)) * .3), i("th1", Math.max(0, -Math.sin(e)) * .3), i("th0", -Math.max(0, Math.sin(e)) * .3), i("th1", -Math.max(0, -Math.sin(e)) * .3), i("kn0", Math.max(0, Math.sin(e)) * .5), i("kn1", Math.max(0, -Math.sin(e)) * .5);
      } else e === "scared" ? (a -= .25, i("spine", .5), i("th0", -.7), i("th1", -.7), i("kn0", 1.2), i("kn1", 1.2), i("an0", -.4), i("an1", -.4), i("sh0", -2.2, 0, .6), i("sh1", -2.2, 0, -.6), i("el0", -2), i("el1", -2), i("head", .4 + Math.sin(t * 20) * .02)) : e === "crouch" ? (a -= .4, i("spine", .35), i("th0", -1.3), i("th1", -1.1), i("kn0", 2.1), i("kn1", 1.9), i("an0", -.6), i("an1", -.6), i("sh0", -.8, 0, .1), i("sh1", -.6, 0, -.1), i("el0", -.8), i("el1", -.8)) : e === "sleep" ? (a = .5, i("th0", -1.2, 0, .1), i("th1", -1, 0, -.1), i("kn0", .9), i("kn1", .7), i("spine", -.35), i("head", -.25, .4, .35), i("sh0", .2, 0, .35), i("sh1", .2, 0, -.35), i("el0", -1.3), i("el1", -1.3)) : e === "push" ? (i("spine", .25), i("sh0", -1.5, 0, .1), i("sh1", -1.5, 0, -.1), i("el0", -.15), i("el1", -.15), i("th0", .4), i("th1", -.3), i("kn1", .3)) : e === "angry" ? (i("spine", .12 + Math.sin(t * 6) * .03), i("sh0", -.4 + Math.sin(t * 5) * .4, 0, .35), i("el0", -1.4), i("sh1", -.3 - Math.sin(t * 4) * .3, 0, -.35), i("el1", -1.2), i("head", .1 + Math.sin(t * 6) * .05, Math.sin(t * 2) * .1, 0)) : e === "film" ? (i("sh0", -1.35, .25, .25), i("el0", -1.2), i("sh1", -.4, 0, -.2), i("el1", -1.2), i("head", .08, .1, 0)) : e === "cut" ? (i("spine", .25), i("sh0", -1.25 + Math.sin(t * 3) * .15, .2, .15), i("el0", -1.3 + Math.sin(t * 6) * .2), i("sh1", -1.1, -.2, -.15), i("el1", -1), i("head", .35, 0, 0)) : e === "peek" ? (i("spine", .1, 0, .25), i("neck", 0, 0, .2), i("head", 0, .2, .15), i("sh1", -.3, 0, -.1), i("el1", -1.8)) : e === "wave" ? (i("sh0", -2.7, 0, .3), i("el0", -.4 + Math.sin(t * 9) * .35)) : e === "bar" ? (i("spine", .15), i("sh0", -.7, 0, .1), i("sh1", -.7, 0, -.1), i("el0", -.6), i("el1", -.6), i("head", .1 + Math.sin(t * 1.3) * .05, Math.sin(t * .7) * .25, 0)) : e === "lean" ? (i("hips", 0, 0, .06), i("th0", .1, 0, .08), i("kn0", -.15), i("sh0", .1, 0, .3), i("sh1", -.25, 0, -.25), i("el1", -1.6)) : e === "pant" ? (a -= .08, i("spine", .75 + Math.sin(t * 7) * .04), i("th0", -.35), i("th1", -.35), i("kn0", .45), i("kn1", .45), i("sh0", -.9, 0, .15), i("sh1", -.9, 0, -.15), i("el0", -.2), i("el1", -.2), i("head", -.5)) : e === "hold" ? (i("sh0", -.9, 0, .1), i("el0", -.9), i("sh1", -.9, 0, -.1), i("el1", -.9), i("head", .3)) : e === "lie" ? (a = .16, i("hips", -Math.PI / 2, 0, 0), i("sh0", .2, 0, .3), i("sh1", .2, 0, -.3)) : (i("hips", 0, Math.sin(t * .4) * .05, Math.sin(t * .6) * .02), i("head", Math.sin(t * .5) * .04, Math.sin(t * .33) * .15, 0));
    }
    this.phone && (this.phone.visible = this.pose === "film" && n <= .15);
    let s = typeof this.lookTarget == "function" ? this.lookTarget() : this.lookTarget;
    if (s) {
      let e = this.root.position,
        t = s.x - e.x,
        n = s.z - e.z,
        i = wrapAngle(Math.atan2(t, n) - this.yaw);
      i = clamp(i, -1.1, 1.1);
      let a = s.y - (e.y + 1.6),
        o = clamp(-Math.atan2(a, Math.hypot(t, n)), -.6, .6);
      r.head = [o * .7, i * .7, 0], r.neck = [o * .3, i * .3, 0];
    }
    let c = (t, n) => {
      let i = r[t],
        a = this.cur[t] || (this.cur[t] = [0, 0, 0]);
      for (let t = 0; t < 3; t++) a[t] = damp(a[t], i[t], 12, e);
      n.rotation.set(a[0], a[1], a[2]);
    };
    c("hips", this.hips), c("spine", this.spine), c("chest", this.chest), c("neck", this.neck), c("head", this.head);
    let l = this.arms,
      u = this.legs;
    c("sh0", l[0].sh), c("sh1", l[1].sh), c("el0", l[0].el), c("el1", l[1].el), c("th0", u[0].th), c("th1", u[1].th), c("kn0", u[0].kn), c("kn1", u[1].kn), c("an0", u[0].an), c("an1", u[1].an), this.cur.hipY = damp(this.cur.hipY ?? a, a, 12, e), this.hips.position.y = this.cur.hipY;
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
    this.root.traverse(t => {
      if (t.isMesh) {
        if (e) {
          t.userData.origMat || (t.userData.origMat = t.material);
          let e = t.userData.origMat.clone();
          e.isMeshStandardMaterial && (e.emissive = new THREE.Color(0x3a2a18), e.emissiveIntensity = .35), t.material = e;
        } else t.userData.origMat && (t.material = t.userData.origMat);
      }
    });
  }
}
