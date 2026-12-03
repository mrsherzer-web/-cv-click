import * as THREE from 'three';
import { rng } from '../core/utils.js';
import { PLACES } from './Layout.js';
import { BuildCtx } from './BuildCtx.js';

const faceYaw = e => Math.atan2(e[0], e[1]);

export class Landmarks {
  constructor(e) {
    this.ctx = e, this.ladders = [], this.spots = {}, this.animated = [], this.grocery(), this.matnas(), this.synagogue(), this.youthClub(), this.waterTower(), this.lookout(), this.stoneCircle(), this.ruins(), this.shed();
  }
  building(e, {
    h: t = 4,
    mat: n = "plaster",
    tint: r = [.93, .9, .84],
    windows: i = !0,
    floors: a = 1,
    doorAt: o = 0,
    name: s = ""
  } = {}) {
    let c = this.ctx,
      l = faceYaw(e.face),
      u = {
        x: e.x,
        z: e.z,
        rot: l
      };
    u.y = c.place(e.x, e.z, l, [n, "concrete", "window", "trim", "stone", "bulb"]) + .05;
    for (let t of [n, "concrete", "window", "trim", "stone", "bulb"]) c.g(t).setTransform(e.x, u.y, e.z, l);
    let d = e.w,
      f = e.d,
      p = c.g(n);
    p.setColor(...r), p.box(0, t / 2, 0, d, t, f, {
      uvs: .5
    });
    let m = c.g("stone");
    m.setColor(.8, .76, .68), m.box(0, -1.4, 0, d + .3, 3, f + .3, {
      top: !1
    });
    let h = c.g("concrete");
    if (h.setColor(.86, .85, .82), h.box(0, t + .3, f / 2 - .1, d, .6, .2), h.box(0, t + .3, -f / 2 + .1, d, .6, .2), h.box(d / 2 - .1, t + .3, 0, .2, .6, f - .4), h.box(-d / 2 + .1, t + .3, 0, .2, .6, f - .4), i) {
      let t = c.g("window");
      t.setColor(1, 1, 1);
      let n = rng(Math.floor(e.x * 13 + e.z * 7)),
        r = e => Math.max(1, Math.floor((e - 2) / 3));
      for (let e = 0; e < a; e++) {
        let i = e * 3.2 + 1,
          a = i + 1.4;
        for (let [s, c, l, u] of [["x", 1, d, f / 2], ["x", -1, d, f / 2], ["z", 1, f, d / 2], ["z", -1, f, d / 2]]) {
          let d = r(l);
          for (let r = 0; r < d; r++) {
            let f = ((r + .5) / d - .5) * (l - 2);
            if (s === "x" && c > 0 && e === 0 && Math.abs(f - o) < 1.8) continue;
            t.setExtra(0, +!!n.chance(.5));
            let p = n.chance(.5) ? [[.01, .01], [.49, .01], [.49, .49], [.01, .49]] : [[.51, .51], [.99, .51], [.99, .99], [.51, .99]],
              m = u + .03;
            if (s === "x") {
              let e = c * m;
              c > 0 ? t.quad([f - .7, i, e], [f + .7, i, e], [f + .7, a, e], [f - .7, a, e], ...p) : t.quad([f + .7, i, e], [f - .7, i, e], [f - .7, a, e], [f + .7, a, e], ...p);
            } else {
              let e = c * m;
              c > 0 ? t.quad([e, i, f + .7], [e, i, f - .7], [e, a, f - .7], [e, a, f + .7], ...p) : t.quad([e, i, f - .7], [e, i, f + .7], [e, a, f + .7], [e, a, f - .7], ...p);
            }
          }
        }
      }
    }
    let g = c.g("trim");
    g.setColor(.18, .2, .22), g.quad([o - .9, .02, f / 2 + .02], [o + .9, .02, f / 2 + .02], [o + .9, 2.3, f / 2 + .02], [o - .9, 2.3, f / 2 + .02]), h.setColor(.8, .79, .76), h.box(o, 2.6, f / 2 + .7, 3, .15, 1.4);
    let _ = c.g("bulb");
    _.setColor(3, 2.7, 2.2), _.box(o, 2.5, f / 2 + .9, .5, .04, .2, {
      top: !1,
      bottom: !0,
      front: !1,
      back: !1,
      left: !1,
      right: !1
    });
    let [v, y] = BuildCtx.local(e.x, e.z, l, o, f / 2 + 1);
    return c.emitter(v, u.y + 2.4, y, 0xffe2b8, .8, 14), c.colliders.box(e.x, e.z, d / 2, f / 2, l, u.y - 3, u.y + t + .6, {
      tag: s || "building"
    }), s && (this.spots[s] = {
      x: v,
      z: y,
      y: u.y,
      rot: l
    }), {
      ...u,
      W: d,
      D: f,
      h: t
    };
  }
  sign(e, t, n, r, i, a = {}, o = 3, s = .75, c = "both") {
    let l = this.ctx,
      u = l.tex.sign(i, a),
      d = new THREE.MeshStandardMaterial({
        map: u,
        roughness: .6,
        emissive: 0xffffff,
        emissiveMap: u,
        emissiveIntensity: a.glow ?? 0
      }),
      f = new THREE.Mesh(new THREE.PlaneGeometry(o, s), d),
      [p, m] = BuildCtx.local(e.x, e.z, e.rot, t, r);
    return f.position.set(p, e.y + n, m), f.rotation.y = e.rot + (a.flip ? Math.PI : 0), l.addMesh(f, c), f;
  }
  grocery() {
    let e = PLACES.grocery,
      t = this.building(e, {
        h: 4.2,
        tint: [.95, .93, .88],
        windows: !1,
        doorAt: 3.5,
        name: "grocery"
      }),
      n = this.ctx;
    for (let r of ["past", "present"]) {
      let i = n.g("bulb", r);
      i.setTransform(t.x, t.y, t.z, t.rot), i.setColor(...(r === "past" ? [2.2, 2.35, 2.3] : [.015, .016, .02])), i.quad([-6.2, .5, e.d / 2 + .02], [1.8, .5, e.d / 2 + .02], [1.8, 2.9, e.d / 2 + .02], [-6.2, 2.9, e.d / 2 + .02]);
    }
    let r = n.g("trim");
    r.setTransform(t.x, t.y, t.z, t.rot), r.setColor(.25, .27, .3);
    for (let t = 0; t <= 4; t++) r.box(-6.2 + t * 2, 1.7, e.d / 2 + .06, .08, 2.5, .08);
    r.box(-2.2, 2.95, e.d / 2 + .06, 8.2, .1, .1);
    let i = n.g("metal", "present");
    i.setTransform(t.x, t.y, t.z, t.rot), i.setColor(.8, .8, .8), i.quad([-6.2, 1.4, e.d / 2 + .1], [1.8, 1.4, e.d / 2 + .1], [1.8, 3, e.d / 2 + .1], [-6.2, 3, e.d / 2 + .1]), this.sign(t, -2, 3.55, e.d / 2 + .05, "מכולת קציר", {
      w: 512,
      h: 112,
      bg: "#fbfaf5",
      fg: "#c0251c",
      border: "#c0251c",
      size: 70,
      glow: .35
    }, 5, 1.1);
    let a = n.g("plain");
    a.setTransform(t.x, t.y, t.z, t.rot), a.setColor(.94, .94, .92);
    for (let [e, t] of [[4.6, 7.4], [6.2, 7], [5.4, 8.6]]) {
      a.box(e, .45, t, .5, .05, .5), a.box(e, .75, t - .24, .5, .55, .04);
      for (let n of [-.22, .22]) for (let r of [-.22, .22]) a.box(e + n, .22, t + r, .04, .45, .04);
    }
    a.box(5.4, .72, 7.8, .9, .04, .9), a.box(5.4, .36, 7.8, .06, .72, .06), a.setColor(.7, .08, .08), a.box(-6.9, .95, e.d / 2 + .5, .8, 1.9, .7);
    let [o, s] = BuildCtx.local(t.x, t.z, t.rot, -6.9, e.d / 2 + .5);
    n.colliders.box(o, s, .4, .35, t.rot, t.y - 1, t.y + 1.9);
    let [c, l] = BuildCtx.local(t.x, t.z, t.rot, 5.4, 7.8);
    n.colliders.circle(c, l, .75, t.y - 1, t.y + .75, {
      noStand: !0
    }), this.spots.groceryDoor = {
      ...BuildCtx.local(t.x, t.z, t.rot, 3.5, e.d / 2 + 1.4).reduce((e, t, n) => (e[n ? "z" : "x"] = t, e), {}),
      y: t.y,
      rot: t.rot
    };
  }
  matnas() {
    let e = PLACES.matnas,
      t = this.building(e, {
        h: 7,
        floors: 2,
        tint: [.96, .9, .74],
        doorAt: 0,
        name: "matnas"
      });
    this.sign(t, 0, 6.2, e.d / 2 + .05, "מתנ״ס קציר", {
      w: 512,
      h: 112,
      bg: "#2a5aa8",
      fg: "#ffffff",
      border: "#ffffff",
      size: 64
    }, 4.4, .95);
    let n = document.createElement("canvas");
    n.width = 512, n.height = 256;
    let r = n.getContext("2d"),
      i = rng(55);
    r.fillStyle = "#f3e6c4", r.fillRect(0, 0, 512, 256);
    for (let e = 0; e < 26; e++) r.fillStyle = i.pick(["#e2533a", "#f2a93b", "#3a9ad9", "#58a55c", "#8e5bb5", "#f7d14c"]), r.beginPath(), r.arc(i() * 512, i() * 256, 20 + i() * 60, 0, Math.PI * 2), r.fill();
    r.fillStyle = "rgba(30,30,40,0.85)", r.font = "700 86px Heebo, Arial", r.textAlign = "center", r.direction = "rtl", r.fillText("ביחד", 256, 160);
    let a = this.ctx.tex.canvasTexture(n),
      o = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshStandardMaterial({
        map: a,
        roughness: .9
      })),
      [s, c] = BuildCtx.local(t.x, t.z, t.rot, e.w / 2 + .04, 0);
    o.position.set(s, t.y + 3.4, c), o.rotation.y = t.rot + Math.PI / 2, this.ctx.addMesh(o);
  }
  synagogue() {
    let e = PLACES.synagogue,
      t = this.building(e, {
        h: 6,
        mat: "stone",
        tint: [1, .97, .9],
        windows: !1,
        doorAt: 0,
        name: "synagogue"
      }),
      n = this.ctx,
      r = n.g("roof");
    r.setTransform(t.x, t.y, t.z, t.rot), r.setColor(.9, .9, .9);
    let i = e.w + 1,
      a = e.d + 1,
      o = 6.2;
    r.quad([-i / 2, o, a / 2], [i / 2, o, a / 2], [i / 2, 8.8, 0], [-i / 2, 8.8, 0], [0, 0], [i * .36, 0], [i * .36, 2], [0, 2]), r.quad([i / 2, o, -a / 2], [-i / 2, o, -a / 2], [-i / 2, 8.8, 0], [i / 2, 8.8, 0], [0, 0], [i * .36, 0], [i * .36, 2], [0, 2]);
    let s = n.g("stone");
    s.setTransform(t.x, t.y, t.z, t.rot), s.setColor(1, .97, .9), s.tri([-e.w / 2, 6, -e.d / 2], [-e.w / 2, 6, e.d / 2], [-e.w / 2, 8.6, 0]), s.tri([e.w / 2, 6, e.d / 2], [e.w / 2, 6, -e.d / 2], [e.w / 2, 8.6, 0]);
    for (let r of ["past", "present"]) {
      let i = n.g("bulb", r);
      i.setTransform(t.x, t.y, t.z, t.rot), i.setColor(...(r === "past" ? [2, 1.4, .7] : [.02, .015, .01]));
      for (let t of [-1, 1]) for (let n = 0; n < 3; n++) {
        let r = -e.d / 2 + 2 + n * 3,
          a = t * (e.w / 2 + .02);
        t > 0 ? i.quad([a, 1.2, r + .5], [a, 1.2, r - .5], [a, 4.2, r - .5], [a, 4.2, r + .5]) : i.quad([a, 1.2, r - .5], [a, 1.2, r + .5], [a, 4.2, r + .5], [a, 4.2, r - .5]);
      }
    }
    new THREE.Shape();
    let c = e => {
        let t = new THREE.Shape();
        for (let n = 0; n < 3; n++) {
          let r = e + n * 2 * Math.PI / 3;
          n ? t.lineTo(Math.cos(r) * .9, Math.sin(r) * .9) : t.moveTo(Math.cos(r) * .9, Math.sin(r) * .9);
        }
        return t;
      },
      l = new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.2, 1.6, .7),
        side: 2
      });
    for (let r of [Math.PI / 2, -Math.PI / 2]) {
      let i = new THREE.Mesh(new THREE.ShapeGeometry(c(r)), l),
        [a, o] = BuildCtx.local(t.x, t.z, t.rot, 0, e.d / 2 + .03);
      i.position.set(a, t.y + 4.6, o), i.rotation.y = t.rot, n.addMesh(i, "past");
    }
    this.sign(t, 0, 3.1, e.d / 2 + .05, "בית כנסת", {
      w: 512,
      h: 112,
      bg: "#e9dcc0",
      fg: "#3b2a14",
      border: "#3b2a14",
      size: 64
    }, 2.6, .6);
  }
  youthClub() {
    let e = PLACES.youthClub,
      t = this.building(e, {
        h: 3.6,
        tint: [.42, .62, .78],
        doorAt: -3,
        name: "youthClub"
      }),
      n = document.createElement("canvas");
    n.width = 512, n.height = 160;
    let r = n.getContext("2d"),
      i = rng(77);
    r.fillStyle = "#5d93b8", r.fillRect(0, 0, 512, 160);
    for (let e = 0; e < 14; e++) r.strokeStyle = i.pick(["#ff4f8b", "#ffe14d", "#38e0a5", "#ffffff", "#ff8c2b"]), r.lineWidth = 6 + i() * 10, r.beginPath(), r.moveTo(i() * 512, i() * 160), r.bezierCurveTo(i() * 512, i() * 160, i() * 512, i() * 160, i() * 512, i() * 160), r.stroke();
    r.font = "900 64px Heebo, Arial", r.textAlign = "center", r.direction = "rtl", r.lineWidth = 8, r.strokeStyle = "#111", r.strokeText("מועדון הנוער", 256, 100), r.fillStyle = "#ffe14d", r.fillText("מועדון הנוער", 256, 100);
    let a = this.ctx.tex.canvasTexture(n),
      o = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.8), new THREE.MeshStandardMaterial({
        map: a,
        roughness: .9
      })),
      [s, c] = BuildCtx.local(t.x, t.z, t.rot, 2.2, e.d / 2 + .04);
    o.position.set(s, t.y + 1.9, c), o.rotation.y = t.rot, this.ctx.addMesh(o), this.spots.youthClub = {
      x: t.x,
      z: t.z,
      y: t.y,
      rot: t.rot
    };
  }
  waterTower() {
    let e = this.ctx,
      t = PLACES.waterTower,
      n = e.hm.heightAt(t.x, t.z) + .1,
      r = 3.6,
      i = e.g("concrete");
    i.setTransform(t.x, n, t.z, 0), i.setColor(.8, .79, .76), i.cylinder(0, -2, 0, 3.8000000000000003, 2.2, 20, {
      top: !1,
      uvs: .4
    }), i.cylinder(0, 0, 0, r, 24, 20, {
      top: !0,
      uvs: .4,
      r2: 3.35
    }), i.setColor(.7, .69, .66), i.cylinder(0, 22.4, 0, 3.75, .3, 20, {
      top: !0,
      uvs: .4
    });
    let a = e.g("trim");
    a.setTransform(t.x, n, t.z, 0), a.setColor(.35, .37, .4);
    let o = 3.2;
    for (let r = 0; r < 24; r++) {
      let i = r / 24 * Math.PI * 2;
      a.box(Math.cos(i) * o, 24.55, Math.sin(i) * o, .05, 1.1, .05);
      let s = (r + 1) / 24 * Math.PI * 2,
        c = Math.cos((i + s) / 2) * o,
        l = Math.sin((i + s) / 2) * o;
      a.boxR(c, 25.08, l, .05, .05, o * .27, -(i + s) / 2), Math.abs(Math.atan2(Math.sin(i - Math.PI / 2), Math.cos(i - Math.PI / 2))) < .2 || e.colliders.box(t.x + c, t.z + l, .04, o * .14, -(i + s) / 2, n + 24 - .2, n + 24 + 1.1, {
        tag: "railing",
        noStand: !0
      });
    }
    a.setColor(.6, .6, .62), a.box(1.2, 26, -1.2, .08, 4, .08), a.box(-1.4, 25.5, .6, .08, 3, .08), a.setColor(.85, .85, .85), a.box(1.2, 27.2, -1.05, .25, 1.2, .12);
    let s = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({
      color: new THREE.Color(6, .3, .2)
    }));
    s.position.set(t.x + 1.2, n + 24 + 4.1, t.z - 1.2), s.userData.blink = !0, e.addMesh(s), this.animated.push(e => {
      s.visible = Math.sin(e * 2.2) > .3;
    });
    let c = 3.72;
    for (let r of ["past", "present"]) {
      let i = e.g("trim", r);
      i.setTransform(t.x, n, t.z, 0), i.setColor(.45, .42, .38);
      let a = r === "past" ? 0 : 5.6;
      i.box(-.28, (a + 24) / 2 + .5, c, .05, 24 - a + 1, .05), i.box(.28, (a + 24) / 2 + .5, c, .05, 24 - a + 1, .05);
      for (let e = a + .3; e < 25; e += .32) i.box(0, e, c, .56, .035, .035);
      r === "present" && (i.boxR(-.4, 4.8, 3.97, .05, 1.6, .05, .5), i.boxR(.1, 4.6, 4.07, .56, .035, .035, -.6));
      for (let e = 8; e < 24; e += 2.5) if (!(r === "present" && e < 6)) for (let t = 0; t < 8; t++) {
        let n = t / 8 * Math.PI;
        i.box(Math.cos(n) * .45, e, 3.77 + Math.sin(n) * .45, .04, .04, .04);
      }
    }
    e.colliders.circle(t.x, t.z, r, n - 3, n + 24, {
      tag: "waterTower"
    }), this.ladders.push({
      x: t.x,
      z: t.z + c + .42,
      nx: 0,
      nz: 1,
      y0: {
        past: n,
        present: n + 5.6
      },
      base: n,
      top: n + 24,
      topExit: {
        x: t.x,
        z: t.z + r - 1.4
      }
    }), this.spots.waterTowerTop = {
      x: t.x - .8,
      z: t.z - .6,
      y: n + 24
    }, this.spots.waterTowerBase = {
      x: t.x,
      z: t.z + r + 2,
      y: n
    };
    let l = e.tex.sign("הכניסה אסורה", {
        w: 512,
        h: 128,
        bg: "#ffffff",
        fg: "#c01818",
        border: "#c01818",
        size: 64
      }),
      u = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .3), new THREE.MeshStandardMaterial({
        map: l
      }));
    u.position.set(t.x + .9, n + 1.8, t.z + r + .03), e.addMesh(u);
  }
  lookout() {
    let e = this.ctx,
      t = PLACES.lookout,
      n = e.hm.heightAt(t.x, t.z),
      r = e.g("trim");
    r.setTransform(t.x, n, t.z, 0), r.setColor(.32, .34, .36);
    let i = t.r - .4;
    for (let a = 0; a <= 18; a++) {
      let o = Math.PI * .62 + a / 18 * Math.PI * .76,
        s = Math.cos(o) * i,
        c = Math.sin(o) * i,
        l = e.hm.heightAt(t.x + s, t.z + c) - n;
      if (r.box(s, l + .55, c, .06, 1.1, .06), a < 18) {
        let s = Math.PI * .62 + (a + 1) / 18 * Math.PI * .76,
          c = Math.cos((o + s) / 2) * i,
          u = Math.sin((o + s) / 2) * i,
          d = 2 * i * Math.sin((s - o) / 2);
        r.boxR(c, l + 1.08, u, .05, .05, d, -(o + s) / 2), r.boxR(c, l + .6, u, .04, .04, d, -(o + s) / 2), e.colliders.box(t.x + c, t.z + u, .05, d / 2, -(o + s) / 2, n + l - 1, n + l + 1.1, {
          tag: "railing",
          seeThrough: !0,
          noStand: !0
        });
      }
    }
    let a = e.g("wood");
    for (let n of [-4, 4]) {
      let i = t.x + 3,
        o = t.z + n,
        s = e.place(i, o, -Math.PI / 2, ["wood", "trim"]);
      a.setColor(.8, .68, .5), a.box(0, .45, 0, 1.9, .07, .46), a.box(0, .76, -.25, 1.9, .32, .05), r.setColor(.2, .2, .22);
      for (let e of [-.8, .8]) r.box(e, .22, 0, .07, .45, .42);
      e.colliders.box(i, o, .95, .28, -Math.PI / 2, s - 1, s + .5);
    }
    let o = document.createElement("canvas");
    o.width = 768, o.height = 256;
    let s = o.getContext("2d"),
      c = s.createLinearGradient(0, 0, 0, 256);
    c.addColorStop(0, "#cfe1ec"), c.addColorStop(.55, "#f2e9d2"), c.addColorStop(1, "#c7b98f"), s.fillStyle = c, s.fillRect(0, 0, 768, 256), s.fillStyle = "#7f9a6b", s.beginPath(), s.moveTo(0, 180);
    for (let e = 0; e <= 768; e += 32) s.lineTo(e, 170 + Math.sin(e * .02) * 12 + Math.sin(e * .07) * 5);
    s.lineTo(768, 256), s.lineTo(0, 256), s.fill(), s.fillStyle = "#3f6c8f", s.fillRect(0, 128, 768, 10), s.fillStyle = "#1d2b36", s.font = "700 30px Heebo, Arial", s.textAlign = "center", s.direction = "rtl", s.fillText("תצפית קציר", 384, 40), s.font = "500 20px Heebo, Arial";
    for (let [e, t, n] of [["הים התיכון", 384, 118], ["חדרה", 200, 160], ["קיסריה", 560, 150], ["חריש", 300, 200], ["רמת מנשה", 680, 200], ["אורות רבין", 110, 118]]) s.fillText(e, t, n), s.fillRect(t - 1, n + 6, 2, 14);
    let l = e.tex.canvasTexture(o),
      u = t.x - 6,
      d = t.z - 9.5,
      f = e.place(u, d, -Math.PI / 2 - .4, ["trim"]);
    r.setColor(.3, .32, .34), r.box(-1.4, .7, 0, .08, 1.4, .08), r.box(1.4, .7, 0, .08, 1.4, .08);
    let p = new THREE.Mesh(new THREE.PlaneGeometry(3, 1), new THREE.MeshStandardMaterial({
      map: l,
      roughness: .7
    }));
    p.position.set(u, f + 1.35, d), p.rotation.y = -Math.PI / 2 - .4 + Math.PI, p.rotation.x = 0, e.addMesh(p), e.colliders.box(u, d, 1.5, .1, -Math.PI / 2 - .4, f - 1, f + 1.9);
    let [m, h] = [t.x - 10.5, t.z + 1],
      g = e.place(m, h, -Math.PI / 2, ["trim"]);
    r.setColor(.15, .4, .3), r.cylinder(0, 0, 0, .1, 1.1, 8), r.box(0, 1.25, 0, .5, .3, .35), r.setColor(.1, .1, .1), r.box(-.12, 1.28, .2, .12, .12, .15), r.box(.12, 1.28, .2, .12, .12, .15), e.colliders.circle(m, h, .3, g - 1, g + 1.4, {
      noStand: !0
    }), this.spots.binoculars = {
      x: m,
      z: h,
      y: g
    }, this.spots.lookout = {
      x: t.x,
      z: t.z,
      y: n
    };
  }
  stoneCircle() {
    let e = this.ctx,
      t = PLACES.stoneCircle,
      n = e.hm.heightAt(t.x, t.z),
      r = e.g("stone"),
      i = rng(1982);
    this.seats = [];
    for (let n = 0; n < 9; n++) {
      let a = n / 9 * Math.PI * 2 + .2,
        o = t.x + Math.cos(a) * 5.2,
        s = t.z + Math.sin(a) * 5.2,
        c = -a - Math.PI / 2,
        l = e.place(o, s, c, ["stone"]);
      r.setColor(1, .97, .9);
      let u = i.range(1.4, 2.1);
      r.box(0, .25, 0, u, .75, .9, {
        uvs: .35
      }), r.box(0, .66, 0, u - .2, .1, .75, {
        uvs: .35
      }), e.colliders.box(o, s, u / 2, .45, c, l - 1, l + .62, {
        tag: "seat"
      }), this.seats.push({
        x: o - Math.cos(a) * .05,
        z: s - Math.sin(a) * .05,
        y: l + .62,
        face: a + Math.PI
      });
    }
    for (let n = 0; n < 14; n++) {
      let i = n / 14 * Math.PI * 2,
        a = t.x + Math.cos(i) * 1.1,
        o = t.z + Math.sin(i) * 1.1;
      e.place(a, o, -i, ["stone"]), r.setColor(.7, .66, .6), r.box(0, .12, 0, .45, .3, .35, {
        uvs: .35
      });
    }
    let a = e.g("plain");
    a.setTransform(t.x, n, t.z, 0), a.setColor(.05, .045, .04), a.cylinder(0, 0, 0, .95, .08, 12, {
      top: !0
    });
    for (let [n, a, o, s] of [[-9, 2, 6, .3], [-10, -3, 4, 1.7], [6, 9, 5, .9]]) {
      let c = t.x + n,
        l = t.z + a,
        u = e.place(c, l, s, ["stone"]);
      for (let e = 0; e < o / .8; e++) {
        r.setColor(.9 * i.range(.85, 1), .85 * i.range(.85, 1), .76 * i.range(.85, 1));
        let t = i.range(.3, .9);
        r.box(-o / 2 + e * .8 + .4, t / 2 - .1, i.range(-.08, .08), .75, t, .6, {
          uvs: .35
        });
      }
      e.colliders.box(c, l, o / 2, .3, s, u - 1, u + .7);
    }
    this.spots.firePit = {
      x: t.x,
      z: t.z,
      y: n
    };
  }
  ruins() {
    let e = this.ctx,
      t = PLACES.ruins,
      n = rng(333),
      r = e.g("stone"),
      i = (i, a, o, s, c, l) => {
        let u = Math.hypot(o - i, s - a),
          d = Math.atan2(-(s - a), o - i),
          f = Math.max(1, Math.round(u / .9));
        for (let p = 0; p < f; p++) {
          let m = (p + .5) / f,
            h = t.x + i + (o - i) * m,
            g = t.z + a + (s - a) * m,
            _ = e.place(h, g, d, ["stone"]),
            v = n.range(c, l);
          r.setColor(.86 * n.range(.8, 1), .8 * n.range(.8, 1), .7 * n.range(.8, 1)), r.box(0, v / 2 - .2, 0, u / f + .05, v + .2, .75, {
            uvs: .35
          }), e.colliders.box(h, g, u / f / 2 + .02, .38, d, _ - 1, _ + v - .2, {
            tag: "ruin"
          });
        }
      };
    i(-7, -6, 5, -6, .6, 2.6), i(5, -6, 5, -2.6, .5, 2.2), i(-7, -6, -7, 6, .4, 1.8), i(-7, 6, -1, 6, .3, 1.4), i(5, 3, 9, 3, .3, 1), i(-1, -6, -1, -1.8, .4, 1.6);
    for (let i = 0; i < 9; i++) {
      let a = -2.4 + i * .62,
        o = 5 + n.range(-.8, .9),
        s = t.x + o,
        c = t.z + a;
      e.place(s, c, n() * 3, ["stone"]), r.setColor(.8 * n.range(.85, 1), .75 * n.range(.85, 1), .66 * n.range(.85, 1)), r.box(0, .08, 0, n.range(.3, .6), n.range(.12, .28), n.range(.3, .55), {
        uvs: .35
      });
    }
    let a = t.x + 2,
      o = t.z + 6,
      s = e.place(a, o, 0, ["stone"]);
    for (let e = 0; e <= 10; e++) {
      let t = e / 10 * Math.PI;
      r.setColor(.9, .84, .72), r.boxR(Math.cos(t) * 1.4, 2 + Math.sin(t) * 1.4, 0, .45, .45, .7, 0, {
        uvs: .35
      });
    }
    r.box(-1.4, 1, 0, .6, 2, .75, {
      uvs: .35
    }), r.box(1.4, 1, 0, .6, 2, .75, {
      uvs: .35
    }), e.colliders.box(a - 1.4, o, .3, .38, 0, s - 1, s + 3.5), e.colliders.box(a + 1.4, o, .3, .38, 0, s - 1, s + 3.5);
    let c = t.x - 3,
      l = t.z + 1,
      u = e.place(c, l, 0, ["stone", "plain", "wood"]);
    for (let e = 0; e < 12; e++) {
      let t = e / 12 * Math.PI * 2;
      r.setColor(.8, .76, .68), r.boxR(Math.cos(t) * 1.05, .2, Math.sin(t) * 1.05, .6, .45, .35, -t, {
        uvs: .35
      });
    }
    let d = e.g("plain");
    d.setColor(0, 0, 0), d.cylinder(0, .03, 0, .85, .02, 12, {
      top: !0
    });
    let f = e.g("wood");
    f.setColor(.55, .45, .32), f.boxR(.5, .48, .2, 1.4, .06, .7, .4), e.colliders.circle(c, l, 1.25, u - 1, u + .45, {
      tag: "cistern",
      noStand: !0
    }), this.spots.cistern = {
      x: c,
      z: l,
      y: u
    }, this.spots.ruins = {
      x: t.x,
      z: t.z,
      y: e.hm.heightAt(t.x, t.z)
    };
    for (let i = 0; i < 18; i++) {
      let i = t.x + n.range(-12, 12),
        a = t.z + n.range(-10, 12);
      e.place(i, a, n() * 3, ["stone"]), r.setColor(.85, .8, .7), r.box(0, .15, 0, n.range(.4, .9), n.range(.25, .5), n.range(.3, .6), {
        uvs: .35
      });
    }
  }
  shed() {
    let e = this.ctx,
      t = PLACES.shed,
      n = e.place(t.x, t.z, 0, ["metal", "trim", "wood", "plain", "concrete", "bulb"]),
      r = e.g("metal"),
      i = e.g("trim"),
      a = e.g("wood"),
      o = e.g("plain"),
      s = e.g("concrete"),
      c = 3.2;
    s.setColor(.6, .58, .55), s.box(0, .05, 0, 8.4, .14, 6.4), r.setColor(.75, .78, .74), r.box(0, c / 2, -3, 8, c, .06, {
      uvs: .4
    }), r.box(-4, c / 2, 0, .06, c, 6, {
      uvs: .4
    }), r.box(4, c / 2, 0, .06, c, 6, {
      uvs: .4
    }), r.quad([-4.3, 3.7, 3.4], [4.3, 3.7, 3.4], [4.3, 3.1, -3.3], [-4.3, 3.1, -3.3]), r.quad([4.3, 3.68, 3.4], [-4.3, 3.68, 3.4], [-4.3, 3.08, -3.3], [4.3, 3.08, -3.3]), i.setColor(.3, .3, .3);
    for (let e of [-4, 4]) i.box(e, 1.8, 3, .12, 3.6, .12);
    a.setColor(.7, .58, .42), a.box(-1.5, .9, -2.5, 3.2, .08, .8);
    for (let e of [-3, 0]) a.box(e, .45, -2.5, .08, .9, .7);
    a.box(2.8, 1.2, -2.65, 1.8, .05, .4), a.box(2.8, 1.9, -2.65, 1.8, .05, .4), o.setColor(.6, .3, .15), o.box(2.4, 1.38, -2.65, .4, .3, .3), o.setColor(.15, .3, .6), o.box(3.2, 2.05, -2.65, .5, .25, .3);
    let l = e.g("bulb");
    l.setColor(3, 2.4, 1.4), l.box(0, 2.6, 0, .12, .16, .12), i.box(0, 2.9000000000000004, 0, .01, .5, .01);
    let [u, d] = BuildCtx.local(t.x, t.z, 0, 0, 0);
    e.emitter(u, n + c - .7, d, 0xffc98a, .9, 12, {
      past: 1,
      present: .8
    });
    for (let [r, i] of [[5.5, 2.5], [6.3, 1.4], [5.2, .9]]) {
      o.setColor(.12, .3, .75), o.cylinder(r, 0, i, .32, .92, 12, {
        top: !0
      });
      let [a, s] = BuildCtx.local(t.x, t.z, 0, r, i);
      e.colliders.circle(a, s, .34, n - 1, n + .92);
    }
    o.setColor(.04, .04, .04);
    for (let e = 0; e < 4; e++) o.box(-5.2, .12 + e * .22, 2.2, .75, .2, .75);
    let f = rng(64),
      p = e.g("plain");
    for (let e = 0; e < 90; e++) {
      let e = f.range(-12, 12),
        t = f.range(.2, 4.2),
        n = -4.6 + f.range(-.3, .3),
        r = f.chance(.12);
      p.setColor(...(r ? [.8, .2, .5] : [.13 + f() * .08, .25 + f() * .12, .1 + f() * .05])), p.boxR(e, t, n, f.range(.6, 1.4), f.range(.5, 1.2), f.range(.3, .7), f.range(-.5, .5));
    }
    let [m, h] = BuildCtx.local(t.x, t.z, 0, 0, -4.6);
    e.colliders.box(m, h, 12, .6, 0, n - 1, n + 4.5);
    let g = {
      x: t.x,
      z: t.z,
      rot: 0,
      y: n
    };
    e.boxLocal(g, 0, -3, 8, .2, -1, c), e.boxLocal(g, -4, 0, .2, 6, -1, c), e.boxLocal(g, 4, 0, .2, 6, -1, c), e.boxLocal(g, -1.5, -2.5, 3.2, .8, -1, .95), this.rustyVespa(...BuildCtx.local(t.x, t.z, 0, -3.8, 4.2), .6), this.rustyVespa(...BuildCtx.local(t.x, t.z, 0, -6.3, 3), -.3, !0), this.spots.shed = {
      x: t.x,
      z: t.z,
      y: n,
      rot: 0
    }, this.spots.omerSeat = {
      ...BuildCtx.local(t.x, t.z, 0, 4.4, 1.6).reduce((e, t, n) => (e[n ? "z" : "x"] = t, e), {}),
      y: n + .92
    }, this.spots.vespa = {
      ...BuildCtx.local(t.x, t.z, 0, 1.2, 4.6).reduce((e, t, n) => (e[n ? "z" : "x"] = t, e), {}),
      rot: 1.2
    };
  }
  rustyVespa(e, t, n, r = !1) {
    let i = this.ctx,
      a = i.place(e, t, n, ["metal", "plain"]),
      o = i.g("metal"),
      s = i.g("plain");
    o.setColor(.72, .62, .52), o.boxR(0, .55, -.2, .55, .6, 1, 0, {}), o.boxR(0, .9, .55, .42, .9, .12, 0), o.box(0, .42, .25, .4, .12, .7), s.setColor(.05, .05, .05), s.box(0, .22, .75, .12, .44, .44), s.box(0, .22, -.55, .14, .44, .44), s.setColor(.15, .13, .12), s.box(0, .88, -.25, .32, .1, .6), i.colliders.box(e, t, .35, .9, n, a - 1, a + 1);
  }
  update(e) {
    for (let t of this.animated) t(e);
  }
}
