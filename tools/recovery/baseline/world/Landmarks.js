import * as THREE from 'three';
import { rng } from '../core/utils.js';
import { PLACES } from './Layout.js';
import { BuildCtx } from './BuildCtx.js';
const faceYaw = (e) => Math.atan2(e[0], e[1]);
export class Landmarks {
  constructor(e) {
    this.ctx = e;
    this.ladders = [];
    this.spots = {};
    this.animated = [];
    this.grocery();
    this.matnas();
    this.synagogue();
    this.youthClub();
    this.waterTower();
    this.lookout();
    this.stoneCircle();
    this.ruins();
    this.shed();
  }
  building(e, { h: t = 4, mat: n = 'plaster', tint: r = [0.93, 0.9, 0.84], windows: i = true, floors: a = 1, doorAt: o = 0, name: s = '' } = {}) {
    let c = this.ctx;
    let l = faceYaw(e.face);
    let u = {
      x: e.x,
      z: e.z,
      rot: l,
    };
    u.y = c.place(e.x, e.z, l, [n, 'concrete', 'window', 'trim', 'stone', 'bulb']) + 0.05;
    for (let t of [n, 'concrete', 'window', 'trim', 'stone', 'bulb']) {
      c.g(t).setTransform(e.x, u.y, e.z, l);
    }
    let d = e.w;
    let f = e.d;
    let p = c.g(n);
    p.setColor(...r);
    p.box(0, t / 2, 0, d, t, f, {
      uvs: 0.5,
    });
    let m = c.g('stone');
    m.setColor(0.8, 0.76, 0.68);
    m.box(0, -1.4, 0, d + 0.3, 3, f + 0.3, {
      top: false,
    });
    let h = c.g('concrete');
    h.setColor(0.86, 0.85, 0.82);
    h.box(0, t + 0.3, f / 2 - 0.1, d, 0.6, 0.2);
    h.box(0, t + 0.3, -f / 2 + 0.1, d, 0.6, 0.2);
    h.box(d / 2 - 0.1, t + 0.3, 0, 0.2, 0.6, f - 0.4);
    h.box(-d / 2 + 0.1, t + 0.3, 0, 0.2, 0.6, f - 0.4);
    if (i) {
      let t = c.g('window');
      t.setColor(1, 1, 1);
      let n = rng(Math.floor(e.x * 13 + e.z * 7));
      let r = (e) => Math.max(1, Math.floor((e - 2) / 3));
      for (let e = 0; e < a; e++) {
        let i = e * 3.2 + 1;
        let a = i + 1.4;
        for (let [s, c, l, u] of [
          ['x', 1, d, f / 2],
          ['x', -1, d, f / 2],
          ['z', 1, f, d / 2],
          ['z', -1, f, d / 2],
        ]) {
          let d = r(l);
          for (let r = 0; r < d; r++) {
            let f = ((r + 0.5) / d - 0.5) * (l - 2);
            if (s === 'x' && c > 0 && e === 0 && Math.abs(f - o) < 1.8) {
              continue;
            }
            t.setExtra(0, +!!n.chance(0.5));
            let p = n.chance(0.5)
              ? [
                  [0.01, 0.01],
                  [0.49, 0.01],
                  [0.49, 0.49],
                  [0.01, 0.49],
                ]
              : [
                  [0.51, 0.51],
                  [0.99, 0.51],
                  [0.99, 0.99],
                  [0.51, 0.99],
                ];
            let m = u + 0.03;
            if (s === 'x') {
              let e = c * m;
              if (c > 0) {
                t.quad([f - 0.7, i, e], [f + 0.7, i, e], [f + 0.7, a, e], [f - 0.7, a, e], ...p);
              } else {
                t.quad([f + 0.7, i, e], [f - 0.7, i, e], [f - 0.7, a, e], [f + 0.7, a, e], ...p);
              }
            } else {
              let e = c * m;
              if (c > 0) {
                t.quad([e, i, f + 0.7], [e, i, f - 0.7], [e, a, f - 0.7], [e, a, f + 0.7], ...p);
              } else {
                t.quad([e, i, f - 0.7], [e, i, f + 0.7], [e, a, f + 0.7], [e, a, f - 0.7], ...p);
              }
            }
          }
        }
      }
    }
    let g = c.g('trim');
    g.setColor(0.18, 0.2, 0.22);
    g.quad([o - 0.9, 0.02, f / 2 + 0.02], [o + 0.9, 0.02, f / 2 + 0.02], [o + 0.9, 2.3, f / 2 + 0.02], [o - 0.9, 2.3, f / 2 + 0.02]);
    h.setColor(0.8, 0.79, 0.76);
    h.box(o, 2.6, f / 2 + 0.7, 3, 0.15, 1.4);
    let _ = c.g('bulb');
    _.setColor(3, 2.7, 2.2);
    _.box(o, 2.5, f / 2 + 0.9, 0.5, 0.04, 0.2, {
      top: false,
      bottom: true,
      front: false,
      back: false,
      left: false,
      right: false,
    });
    let [v, y] = BuildCtx.local(e.x, e.z, l, o, f / 2 + 1);
    c.emitter(v, u.y + 2.4, y, 16769720, 0.8, 14);
    c.colliders.box(e.x, e.z, d / 2, f / 2, l, u.y - 3, u.y + t + 0.6, {
      tag: s || 'building',
    });
    if (s) {
      this.spots[s] = {
        x: v,
        z: y,
        y: u.y,
        rot: l,
      };
    }
    return {
      ...u,
      W: d,
      D: f,
      h: t,
    };
  }
  sign(e, t, n, r, i, a = {}, o = 3, s = 0.75, c = 'both') {
    let l = this.ctx;
    let u = l.tex.sign(i, a);
    let d = new THREE.MeshStandardMaterial({
      map: u,
      roughness: 0.6,
      emissive: 16777215,
      emissiveMap: u,
      emissiveIntensity: a.glow ?? 0,
    });
    let f = new THREE.Mesh(new THREE.PlaneGeometry(o, s), d);
    let [p, m] = BuildCtx.local(e.x, e.z, e.rot, t, r);
    f.position.set(p, e.y + n, m);
    f.rotation.y = e.rot + (a.flip ? Math.PI : 0);
    l.addMesh(f, c);
    return f;
  }
  grocery() {
    let e = PLACES.grocery;
    let t = this.building(e, {
      h: 4.2,
      tint: [0.95, 0.93, 0.88],
      windows: false,
      doorAt: 3.5,
      name: 'grocery',
    });
    let n = this.ctx;
    for (let r of ['past', 'present']) {
      let i = n.g('bulb', r);
      i.setTransform(t.x, t.y, t.z, t.rot);
      i.setColor(...(r === 'past' ? [2.2, 2.35, 2.3] : [0.015, 0.016, 0.02]));
      i.quad([-6.2, 0.5, e.d / 2 + 0.02], [1.8, 0.5, e.d / 2 + 0.02], [1.8, 2.9, e.d / 2 + 0.02], [-6.2, 2.9, e.d / 2 + 0.02]);
    }
    let r = n.g('trim');
    r.setTransform(t.x, t.y, t.z, t.rot);
    r.setColor(0.25, 0.27, 0.3);
    for (let t = 0; t <= 4; t++) {
      r.box(-6.2 + t * 2, 1.7, e.d / 2 + 0.06, 0.08, 2.5, 0.08);
    }
    r.box(-2.2, 2.95, e.d / 2 + 0.06, 8.2, 0.1, 0.1);
    let i = n.g('metal', 'present');
    i.setTransform(t.x, t.y, t.z, t.rot);
    i.setColor(0.8, 0.8, 0.8);
    i.quad([-6.2, 1.4, e.d / 2 + 0.1], [1.8, 1.4, e.d / 2 + 0.1], [1.8, 3, e.d / 2 + 0.1], [-6.2, 3, e.d / 2 + 0.1]);
    this.sign(
      t,
      -2,
      3.55,
      e.d / 2 + 0.05,
      'מכולת קציר',
      {
        w: 512,
        h: 112,
        bg: '#fbfaf5',
        fg: '#c0251c',
        border: '#c0251c',
        size: 70,
        glow: 0.35,
      },
      5,
      1.1,
    );
    let a = n.g('plain');
    a.setTransform(t.x, t.y, t.z, t.rot);
    a.setColor(0.94, 0.94, 0.92);
    for (let [e, t] of [
      [4.6, 7.4],
      [6.2, 7],
      [5.4, 8.6],
    ]) {
      a.box(e, 0.45, t, 0.5, 0.05, 0.5);
      a.box(e, 0.75, t - 0.24, 0.5, 0.55, 0.04);
      for (let n of [-0.22, 0.22]) {
        for (let r of [-0.22, 0.22]) {
          a.box(e + n, 0.22, t + r, 0.04, 0.45, 0.04);
        }
      }
    }
    a.box(5.4, 0.72, 7.8, 0.9, 0.04, 0.9);
    a.box(5.4, 0.36, 7.8, 0.06, 0.72, 0.06);
    a.setColor(0.7, 0.08, 0.08);
    a.box(-6.9, 0.95, e.d / 2 + 0.5, 0.8, 1.9, 0.7);
    let [o, s] = BuildCtx.local(t.x, t.z, t.rot, -6.9, e.d / 2 + 0.5);
    n.colliders.box(o, s, 0.4, 0.35, t.rot, t.y - 1, t.y + 1.9);
    let [c, l] = BuildCtx.local(t.x, t.z, t.rot, 5.4, 7.8);
    n.colliders.circle(c, l, 0.75, t.y - 1, t.y + 0.75, {
      noStand: true,
    });
    this.spots.groceryDoor = {
      ...BuildCtx.local(t.x, t.z, t.rot, 3.5, e.d / 2 + 1.4).reduce((e, t, n) => {
        e[n ? 'z' : 'x'] = t;
        return e;
      }, {}),
      y: t.y,
      rot: t.rot,
    };
  }
  matnas() {
    let e = PLACES.matnas;
    let t = this.building(e, {
      h: 7,
      floors: 2,
      tint: [0.96, 0.9, 0.74],
      doorAt: 0,
      name: 'matnas',
    });
    this.sign(
      t,
      0,
      6.2,
      e.d / 2 + 0.05,
      'מתנ״ס קציר',
      {
        w: 512,
        h: 112,
        bg: '#2a5aa8',
        fg: '#ffffff',
        border: '#ffffff',
        size: 64,
      },
      4.4,
      0.95,
    );
    let n = document.createElement('canvas');
    n.width = 512;
    n.height = 256;
    let r = n.getContext('2d');
    let i = rng(55);
    r.fillStyle = '#f3e6c4';
    r.fillRect(0, 0, 512, 256);
    for (let e = 0; e < 26; e++) {
      r.fillStyle = i.pick(['#e2533a', '#f2a93b', '#3a9ad9', '#58a55c', '#8e5bb5', '#f7d14c']);
      r.beginPath();
      r.arc(i() * 512, i() * 256, 20 + i() * 60, 0, Math.PI * 2);
      r.fill();
    }
    r.fillStyle = 'rgba(30,30,40,0.85)';
    r.font = '700 86px Heebo, Arial';
    r.textAlign = 'center';
    r.direction = 'rtl';
    r.fillText('ביחד', 256, 160);
    let a = this.ctx.tex.canvasTexture(n);
    let o = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 5),
      new THREE.MeshStandardMaterial({
        map: a,
        roughness: 0.9,
      }),
    );
    let [s, c] = BuildCtx.local(t.x, t.z, t.rot, e.w / 2 + 0.04, 0);
    o.position.set(s, t.y + 3.4, c);
    o.rotation.y = t.rot + Math.PI / 2;
    this.ctx.addMesh(o);
  }
  synagogue() {
    let e = PLACES.synagogue;
    let t = this.building(e, {
      h: 6,
      mat: 'stone',
      tint: [1, 0.97, 0.9],
      windows: false,
      doorAt: 0,
      name: 'synagogue',
    });
    let n = this.ctx;
    let r = n.g('roof');
    r.setTransform(t.x, t.y, t.z, t.rot);
    r.setColor(0.9, 0.9, 0.9);
    let i = e.w + 1;
    let a = e.d + 1;
    let o = 6.2;
    r.quad([-i / 2, o, a / 2], [i / 2, o, a / 2], [i / 2, 8.8, 0], [-i / 2, 8.8, 0], [0, 0], [i * 0.36, 0], [i * 0.36, 2], [0, 2]);
    r.quad([i / 2, o, -a / 2], [-i / 2, o, -a / 2], [-i / 2, 8.8, 0], [i / 2, 8.8, 0], [0, 0], [i * 0.36, 0], [i * 0.36, 2], [0, 2]);
    let s = n.g('stone');
    s.setTransform(t.x, t.y, t.z, t.rot);
    s.setColor(1, 0.97, 0.9);
    s.tri([-e.w / 2, 6, -e.d / 2], [-e.w / 2, 6, e.d / 2], [-e.w / 2, 8.6, 0]);
    s.tri([e.w / 2, 6, e.d / 2], [e.w / 2, 6, -e.d / 2], [e.w / 2, 8.6, 0]);
    for (let r of ['past', 'present']) {
      let i = n.g('bulb', r);
      i.setTransform(t.x, t.y, t.z, t.rot);
      i.setColor(...(r === 'past' ? [2, 1.4, 0.7] : [0.02, 0.015, 0.01]));
      for (let t of [-1, 1]) {
        for (let n = 0; n < 3; n++) {
          let r = -e.d / 2 + 2 + n * 3;
          let a = t * (e.w / 2 + 0.02);
          if (t > 0) {
            i.quad([a, 1.2, r + 0.5], [a, 1.2, r - 0.5], [a, 4.2, r - 0.5], [a, 4.2, r + 0.5]);
          } else {
            i.quad([a, 1.2, r - 0.5], [a, 1.2, r + 0.5], [a, 4.2, r + 0.5], [a, 4.2, r - 0.5]);
          }
        }
      }
    }
    new THREE.Shape();
    let c = (e) => {
      let t = new THREE.Shape();
      for (let n = 0; n < 3; n++) {
        let r = e + (n * 2 * Math.PI) / 3;
        if (n) {
          t.lineTo(Math.cos(r) * 0.9, Math.sin(r) * 0.9);
        } else {
          t.moveTo(Math.cos(r) * 0.9, Math.sin(r) * 0.9);
        }
      }
      return t;
    };
    let l = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 1.6, 0.7),
      side: 2,
    });
    for (let r of [Math.PI / 2, -Math.PI / 2]) {
      let i = new THREE.Mesh(new THREE.ShapeGeometry(c(r)), l);
      let [a, o] = BuildCtx.local(t.x, t.z, t.rot, 0, e.d / 2 + 0.03);
      i.position.set(a, t.y + 4.6, o);
      i.rotation.y = t.rot;
      n.addMesh(i, 'past');
    }
    this.sign(
      t,
      0,
      3.1,
      e.d / 2 + 0.05,
      'בית כנסת',
      {
        w: 512,
        h: 112,
        bg: '#e9dcc0',
        fg: '#3b2a14',
        border: '#3b2a14',
        size: 64,
      },
      2.6,
      0.6,
    );
  }
  youthClub() {
    let e = PLACES.youthClub;
    let t = this.building(e, {
      h: 3.6,
      tint: [0.42, 0.62, 0.78],
      doorAt: -3,
      name: 'youthClub',
    });
    let n = document.createElement('canvas');
    n.width = 512;
    n.height = 160;
    let r = n.getContext('2d');
    let i = rng(77);
    r.fillStyle = '#5d93b8';
    r.fillRect(0, 0, 512, 160);
    for (let e = 0; e < 14; e++) {
      r.strokeStyle = i.pick(['#ff4f8b', '#ffe14d', '#38e0a5', '#ffffff', '#ff8c2b']);
      r.lineWidth = 6 + i() * 10;
      r.beginPath();
      r.moveTo(i() * 512, i() * 160);
      r.bezierCurveTo(i() * 512, i() * 160, i() * 512, i() * 160, i() * 512, i() * 160);
      r.stroke();
    }
    r.font = '900 64px Heebo, Arial';
    r.textAlign = 'center';
    r.direction = 'rtl';
    r.lineWidth = 8;
    r.strokeStyle = '#111';
    r.strokeText('מועדון הנוער', 256, 100);
    r.fillStyle = '#ffe14d';
    r.fillText('מועדון הנוער', 256, 100);
    let a = this.ctx.tex.canvasTexture(n);
    let o = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 2.8),
      new THREE.MeshStandardMaterial({
        map: a,
        roughness: 0.9,
      }),
    );
    let [s, c] = BuildCtx.local(t.x, t.z, t.rot, 2.2, e.d / 2 + 0.04);
    o.position.set(s, t.y + 1.9, c);
    o.rotation.y = t.rot;
    this.ctx.addMesh(o);
    this.spots.youthClub = {
      x: t.x,
      z: t.z,
      y: t.y,
      rot: t.rot,
    };
  }
  waterTower() {
    let e = this.ctx;
    let t = PLACES.waterTower;
    let n = e.hm.heightAt(t.x, t.z) + 0.1;
    let r = 3.6;
    let i = e.g('concrete');
    i.setTransform(t.x, n, t.z, 0);
    i.setColor(0.8, 0.79, 0.76);
    i.cylinder(0, -2, 0, 3.8000000000000003, 2.2, 20, {
      top: false,
      uvs: 0.4,
    });
    i.cylinder(0, 0, 0, r, 24, 20, {
      top: true,
      uvs: 0.4,
      r2: 3.35,
    });
    i.setColor(0.7, 0.69, 0.66);
    i.cylinder(0, 22.4, 0, 3.75, 0.3, 20, {
      top: true,
      uvs: 0.4,
    });
    let a = e.g('trim');
    a.setTransform(t.x, n, t.z, 0);
    a.setColor(0.35, 0.37, 0.4);
    let o = 3.2;
    for (let r = 0; r < 24; r++) {
      let i = (r / 24) * Math.PI * 2;
      a.box(Math.cos(i) * o, 24.55, Math.sin(i) * o, 0.05, 1.1, 0.05);
      let s = ((r + 1) / 24) * Math.PI * 2;
      let c = Math.cos((i + s) / 2) * o;
      let l = Math.sin((i + s) / 2) * o;
      a.boxR(c, 25.08, l, 0.05, 0.05, o * 0.27, -(i + s) / 2);
      if (!(Math.abs(Math.atan2(Math.sin(i - Math.PI / 2), Math.cos(i - Math.PI / 2))) < 0.2)) {
        e.colliders.box(t.x + c, t.z + l, 0.04, o * 0.14, -(i + s) / 2, n + 24 - 0.2, n + 24 + 1.1, {
          tag: 'railing',
          noStand: true,
        });
      }
    }
    a.setColor(0.6, 0.6, 0.62);
    a.box(1.2, 26, -1.2, 0.08, 4, 0.08);
    a.box(-1.4, 25.5, 0.6, 0.08, 3, 0.08);
    a.setColor(0.85, 0.85, 0.85);
    a.box(1.2, 27.2, -1.05, 0.25, 1.2, 0.12);
    let s = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 6),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(6, 0.3, 0.2),
      }),
    );
    s.position.set(t.x + 1.2, n + 24 + 4.1, t.z - 1.2);
    s.userData.blink = true;
    e.addMesh(s);
    this.animated.push((e) => {
      s.visible = Math.sin(e * 2.2) > 0.3;
    });
    let c = 3.72;
    for (let r of ['past', 'present']) {
      let i = e.g('trim', r);
      i.setTransform(t.x, n, t.z, 0);
      i.setColor(0.45, 0.42, 0.38);
      let a = r === 'past' ? 0 : 5.6;
      i.box(-0.28, (a + 24) / 2 + 0.5, c, 0.05, 24 - a + 1, 0.05);
      i.box(0.28, (a + 24) / 2 + 0.5, c, 0.05, 24 - a + 1, 0.05);
      for (let e = a + 0.3; e < 25; e += 0.32) {
        i.box(0, e, c, 0.56, 0.035, 0.035);
      }
      if (r === 'present') {
        i.boxR(-0.4, 4.8, 3.97, 0.05, 1.6, 0.05, 0.5);
        i.boxR(0.1, 4.6, 4.07, 0.56, 0.035, 0.035, -0.6);
      }
      for (let e = 8; e < 24; e += 2.5) {
        if (r !== 'present' || !(e < 6)) {
          for (let t = 0; t < 8; t++) {
            let n = (t / 8) * Math.PI;
            i.box(Math.cos(n) * 0.45, e, 3.77 + Math.sin(n) * 0.45, 0.04, 0.04, 0.04);
          }
        }
      }
    }
    e.colliders.circle(t.x, t.z, r, n - 3, n + 24, {
      tag: 'waterTower',
    });
    this.ladders.push({
      x: t.x,
      z: t.z + c + 0.42,
      nx: 0,
      nz: 1,
      y0: {
        past: n,
        present: n + 5.6,
      },
      base: n,
      top: n + 24,
      topExit: {
        x: t.x,
        z: t.z + r - 1.4,
      },
    });
    this.spots.waterTowerTop = {
      x: t.x - 0.8,
      z: t.z - 0.6,
      y: n + 24,
    };
    this.spots.waterTowerBase = {
      x: t.x,
      z: t.z + r + 2,
      y: n,
    };
    let l = e.tex.sign('הכניסה אסורה', {
      w: 512,
      h: 128,
      bg: '#ffffff',
      fg: '#c01818',
      border: '#c01818',
      size: 64,
    });
    let u = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.3),
      new THREE.MeshStandardMaterial({
        map: l,
      }),
    );
    u.position.set(t.x + 0.9, n + 1.8, t.z + r + 0.03);
    e.addMesh(u);
  }
  lookout() {
    let e = this.ctx;
    let t = PLACES.lookout;
    let n = e.hm.heightAt(t.x, t.z);
    let r = e.g('trim');
    r.setTransform(t.x, n, t.z, 0);
    r.setColor(0.32, 0.34, 0.36);
    let i = t.r - 0.4;
    for (let a = 0; a <= 18; a++) {
      let o = Math.PI * 0.62 + (a / 18) * Math.PI * 0.76;
      let s = Math.cos(o) * i;
      let c = Math.sin(o) * i;
      let l = e.hm.heightAt(t.x + s, t.z + c) - n;
      r.box(s, l + 0.55, c, 0.06, 1.1, 0.06);
      if (a < 18) {
        let s = Math.PI * 0.62 + ((a + 1) / 18) * Math.PI * 0.76;
        let c = Math.cos((o + s) / 2) * i;
        let u = Math.sin((o + s) / 2) * i;
        let d = i * 2 * Math.sin((s - o) / 2);
        r.boxR(c, l + 1.08, u, 0.05, 0.05, d, -(o + s) / 2);
        r.boxR(c, l + 0.6, u, 0.04, 0.04, d, -(o + s) / 2);
        e.colliders.box(t.x + c, t.z + u, 0.05, d / 2, -(o + s) / 2, n + l - 1, n + l + 1.1, {
          tag: 'railing',
          seeThrough: true,
          noStand: true,
        });
      }
    }
    let a = e.g('wood');
    for (let n of [-4, 4]) {
      let i = t.x + 3;
      let o = t.z + n;
      let s = e.place(i, o, -Math.PI / 2, ['wood', 'trim']);
      a.setColor(0.8, 0.68, 0.5);
      a.box(0, 0.45, 0, 1.9, 0.07, 0.46);
      a.box(0, 0.76, -0.25, 1.9, 0.32, 0.05);
      r.setColor(0.2, 0.2, 0.22);
      for (let e of [-0.8, 0.8]) {
        r.box(e, 0.22, 0, 0.07, 0.45, 0.42);
      }
      e.colliders.box(i, o, 0.95, 0.28, -Math.PI / 2, s - 1, s + 0.5);
    }
    let o = document.createElement('canvas');
    o.width = 768;
    o.height = 256;
    let s = o.getContext('2d');
    let c = s.createLinearGradient(0, 0, 0, 256);
    c.addColorStop(0, '#cfe1ec');
    c.addColorStop(0.55, '#f2e9d2');
    c.addColorStop(1, '#c7b98f');
    s.fillStyle = c;
    s.fillRect(0, 0, 768, 256);
    s.fillStyle = '#7f9a6b';
    s.beginPath();
    s.moveTo(0, 180);
    for (let e = 0; e <= 768; e += 32) {
      s.lineTo(e, 170 + Math.sin(e * 0.02) * 12 + Math.sin(e * 0.07) * 5);
    }
    s.lineTo(768, 256);
    s.lineTo(0, 256);
    s.fill();
    s.fillStyle = '#3f6c8f';
    s.fillRect(0, 128, 768, 10);
    s.fillStyle = '#1d2b36';
    s.font = '700 30px Heebo, Arial';
    s.textAlign = 'center';
    s.direction = 'rtl';
    s.fillText('תצפית קציר', 384, 40);
    s.font = '500 20px Heebo, Arial';
    for (let [e, t, n] of [
      ['הים התיכון', 384, 118],
      ['חדרה', 200, 160],
      ['קיסריה', 560, 150],
      ['חריש', 300, 200],
      ['רמת מנשה', 680, 200],
      ['אורות רבין', 110, 118],
    ]) {
      s.fillText(e, t, n);
      s.fillRect(t - 1, n + 6, 2, 14);
    }
    let l = e.tex.canvasTexture(o);
    let u = t.x - 6;
    let d = t.z - 9.5;
    let f = e.place(u, d, -Math.PI / 2 - 0.4, ['trim']);
    r.setColor(0.3, 0.32, 0.34);
    r.box(-1.4, 0.7, 0, 0.08, 1.4, 0.08);
    r.box(1.4, 0.7, 0, 0.08, 1.4, 0.08);
    let p = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 1),
      new THREE.MeshStandardMaterial({
        map: l,
        roughness: 0.7,
      }),
    );
    p.position.set(u, f + 1.35, d);
    p.rotation.y = -Math.PI / 2 - 0.4 + Math.PI;
    p.rotation.x = 0;
    e.addMesh(p);
    e.colliders.box(u, d, 1.5, 0.1, -Math.PI / 2 - 0.4, f - 1, f + 1.9);
    let [m, h] = [t.x - 10.5, t.z + 1];
    let g = e.place(m, h, -Math.PI / 2, ['trim']);
    r.setColor(0.15, 0.4, 0.3);
    r.cylinder(0, 0, 0, 0.1, 1.1, 8);
    r.box(0, 1.25, 0, 0.5, 0.3, 0.35);
    r.setColor(0.1, 0.1, 0.1);
    r.box(-0.12, 1.28, 0.2, 0.12, 0.12, 0.15);
    r.box(0.12, 1.28, 0.2, 0.12, 0.12, 0.15);
    e.colliders.circle(m, h, 0.3, g - 1, g + 1.4, {
      noStand: true,
    });
    this.spots.binoculars = {
      x: m,
      z: h,
      y: g,
    };
    this.spots.lookout = {
      x: t.x,
      z: t.z,
      y: n,
    };
  }
  stoneCircle() {
    let e = this.ctx;
    let t = PLACES.stoneCircle;
    let n = e.hm.heightAt(t.x, t.z);
    let r = e.g('stone');
    let i = rng(1982);
    this.seats = [];
    for (let n = 0; n < 9; n++) {
      let a = (n / 9) * Math.PI * 2 + 0.2;
      let o = t.x + Math.cos(a) * 5.2;
      let s = t.z + Math.sin(a) * 5.2;
      let c = -a - Math.PI / 2;
      let l = e.place(o, s, c, ['stone']);
      r.setColor(1, 0.97, 0.9);
      let u = i.range(1.4, 2.1);
      r.box(0, 0.25, 0, u, 0.75, 0.9, {
        uvs: 0.35,
      });
      r.box(0, 0.66, 0, u - 0.2, 0.1, 0.75, {
        uvs: 0.35,
      });
      e.colliders.box(o, s, u / 2, 0.45, c, l - 1, l + 0.62, {
        tag: 'seat',
      });
      this.seats.push({
        x: o - Math.cos(a) * 0.05,
        z: s - Math.sin(a) * 0.05,
        y: l + 0.62,
        face: a + Math.PI,
      });
    }
    for (let n = 0; n < 14; n++) {
      let i = (n / 14) * Math.PI * 2;
      let a = t.x + Math.cos(i) * 1.1;
      let o = t.z + Math.sin(i) * 1.1;
      e.place(a, o, -i, ['stone']);
      r.setColor(0.7, 0.66, 0.6);
      r.box(0, 0.12, 0, 0.45, 0.3, 0.35, {
        uvs: 0.35,
      });
    }
    let a = e.g('plain');
    a.setTransform(t.x, n, t.z, 0);
    a.setColor(0.05, 0.045, 0.04);
    a.cylinder(0, 0, 0, 0.95, 0.08, 12, {
      top: true,
    });
    for (let [n, a, o, s] of [
      [-9, 2, 6, 0.3],
      [-10, -3, 4, 1.7],
      [6, 9, 5, 0.9],
    ]) {
      let c = t.x + n;
      let l = t.z + a;
      let u = e.place(c, l, s, ['stone']);
      for (let e = 0; e < o / 0.8; e++) {
        r.setColor(i.range(0.85, 1) * 0.9, i.range(0.85, 1) * 0.85, i.range(0.85, 1) * 0.76);
        let t = i.range(0.3, 0.9);
        r.box(-o / 2 + e * 0.8 + 0.4, t / 2 - 0.1, i.range(-0.08, 0.08), 0.75, t, 0.6, {
          uvs: 0.35,
        });
      }
      e.colliders.box(c, l, o / 2, 0.3, s, u - 1, u + 0.7);
    }
    this.spots.firePit = {
      x: t.x,
      z: t.z,
      y: n,
    };
  }
  ruins() {
    let e = this.ctx;
    let t = PLACES.ruins;
    let n = rng(333);
    let r = e.g('stone');
    let i = (i, a, o, s, c, l) => {
      let u = Math.hypot(o - i, s - a);
      let d = Math.atan2(-(s - a), o - i);
      let f = Math.max(1, Math.round(u / 0.9));
      for (let p = 0; p < f; p++) {
        let m = (p + 0.5) / f;
        let h = t.x + i + (o - i) * m;
        let g = t.z + a + (s - a) * m;
        let _ = e.place(h, g, d, ['stone']);
        let v = n.range(c, l);
        r.setColor(n.range(0.8, 1) * 0.86, n.range(0.8, 1) * 0.8, n.range(0.8, 1) * 0.7);
        r.box(0, v / 2 - 0.2, 0, u / f + 0.05, v + 0.2, 0.75, {
          uvs: 0.35,
        });
        e.colliders.box(h, g, u / f / 2 + 0.02, 0.38, d, _ - 1, _ + v - 0.2, {
          tag: 'ruin',
        });
      }
    };
    i(-7, -6, 5, -6, 0.6, 2.6);
    i(5, -6, 5, -2.6, 0.5, 2.2);
    i(-7, -6, -7, 6, 0.4, 1.8);
    i(-7, 6, -1, 6, 0.3, 1.4);
    i(5, 3, 9, 3, 0.3, 1);
    i(-1, -6, -1, -1.8, 0.4, 1.6);
    for (let i = 0; i < 9; i++) {
      let a = -2.4 + i * 0.62;
      let o = 5 + n.range(-0.8, 0.9);
      let s = t.x + o;
      let c = t.z + a;
      e.place(s, c, n() * 3, ['stone']);
      r.setColor(n.range(0.85, 1) * 0.8, n.range(0.85, 1) * 0.75, n.range(0.85, 1) * 0.66);
      r.box(0, 0.08, 0, n.range(0.3, 0.6), n.range(0.12, 0.28), n.range(0.3, 0.55), {
        uvs: 0.35,
      });
    }
    let a = t.x + 2;
    let o = t.z + 6;
    let s = e.place(a, o, 0, ['stone']);
    for (let e = 0; e <= 10; e++) {
      let t = (e / 10) * Math.PI;
      r.setColor(0.9, 0.84, 0.72);
      r.boxR(Math.cos(t) * 1.4, 2 + Math.sin(t) * 1.4, 0, 0.45, 0.45, 0.7, 0, {
        uvs: 0.35,
      });
    }
    r.box(-1.4, 1, 0, 0.6, 2, 0.75, {
      uvs: 0.35,
    });
    r.box(1.4, 1, 0, 0.6, 2, 0.75, {
      uvs: 0.35,
    });
    e.colliders.box(a - 1.4, o, 0.3, 0.38, 0, s - 1, s + 3.5);
    e.colliders.box(a + 1.4, o, 0.3, 0.38, 0, s - 1, s + 3.5);
    let c = t.x - 3;
    let l = t.z + 1;
    let u = e.place(c, l, 0, ['stone', 'plain', 'wood']);
    for (let e = 0; e < 12; e++) {
      let t = (e / 12) * Math.PI * 2;
      r.setColor(0.8, 0.76, 0.68);
      r.boxR(Math.cos(t) * 1.05, 0.2, Math.sin(t) * 1.05, 0.6, 0.45, 0.35, -t, {
        uvs: 0.35,
      });
    }
    let d = e.g('plain');
    d.setColor(0, 0, 0);
    d.cylinder(0, 0.03, 0, 0.85, 0.02, 12, {
      top: true,
    });
    let f = e.g('wood');
    f.setColor(0.55, 0.45, 0.32);
    f.boxR(0.5, 0.48, 0.2, 1.4, 0.06, 0.7, 0.4);
    e.colliders.circle(c, l, 1.25, u - 1, u + 0.45, {
      tag: 'cistern',
      noStand: true,
    });
    this.spots.cistern = {
      x: c,
      z: l,
      y: u,
    };
    this.spots.ruins = {
      x: t.x,
      z: t.z,
      y: e.hm.heightAt(t.x, t.z),
    };
    for (let i = 0; i < 18; i++) {
      let i = t.x + n.range(-12, 12);
      let a = t.z + n.range(-10, 12);
      e.place(i, a, n() * 3, ['stone']);
      r.setColor(0.85, 0.8, 0.7);
      r.box(0, 0.15, 0, n.range(0.4, 0.9), n.range(0.25, 0.5), n.range(0.3, 0.6), {
        uvs: 0.35,
      });
    }
  }
  shed() {
    let e = this.ctx;
    let t = PLACES.shed;
    let n = e.place(t.x, t.z, 0, ['metal', 'trim', 'wood', 'plain', 'concrete', 'bulb']);
    let r = e.g('metal');
    let i = e.g('trim');
    let a = e.g('wood');
    let o = e.g('plain');
    let s = e.g('concrete');
    let c = 3.2;
    s.setColor(0.6, 0.58, 0.55);
    s.box(0, 0.05, 0, 8.4, 0.14, 6.4);
    r.setColor(0.75, 0.78, 0.74);
    r.box(0, c / 2, -3, 8, c, 0.06, {
      uvs: 0.4,
    });
    r.box(-4, c / 2, 0, 0.06, c, 6, {
      uvs: 0.4,
    });
    r.box(4, c / 2, 0, 0.06, c, 6, {
      uvs: 0.4,
    });
    r.quad([-4.3, 3.7, 3.4], [4.3, 3.7, 3.4], [4.3, 3.1, -3.3], [-4.3, 3.1, -3.3]);
    r.quad([4.3, 3.68, 3.4], [-4.3, 3.68, 3.4], [-4.3, 3.08, -3.3], [4.3, 3.08, -3.3]);
    i.setColor(0.3, 0.3, 0.3);
    for (let e of [-4, 4]) {
      i.box(e, 1.8, 3, 0.12, 3.6, 0.12);
    }
    a.setColor(0.7, 0.58, 0.42);
    a.box(-1.5, 0.9, -2.5, 3.2, 0.08, 0.8);
    for (let e of [-3, 0]) {
      a.box(e, 0.45, -2.5, 0.08, 0.9, 0.7);
    }
    a.box(2.8, 1.2, -2.65, 1.8, 0.05, 0.4);
    a.box(2.8, 1.9, -2.65, 1.8, 0.05, 0.4);
    o.setColor(0.6, 0.3, 0.15);
    o.box(2.4, 1.38, -2.65, 0.4, 0.3, 0.3);
    o.setColor(0.15, 0.3, 0.6);
    o.box(3.2, 2.05, -2.65, 0.5, 0.25, 0.3);
    let l = e.g('bulb');
    l.setColor(3, 2.4, 1.4);
    l.box(0, 2.6, 0, 0.12, 0.16, 0.12);
    i.box(0, 2.9000000000000004, 0, 0.01, 0.5, 0.01);
    let [u, d] = BuildCtx.local(t.x, t.z, 0, 0, 0);
    e.emitter(u, n + c - 0.7, d, 16763274, 0.9, 12, {
      past: 1,
      present: 0.8,
    });
    for (let [r, i] of [
      [5.5, 2.5],
      [6.3, 1.4],
      [5.2, 0.9],
    ]) {
      o.setColor(0.12, 0.3, 0.75);
      o.cylinder(r, 0, i, 0.32, 0.92, 12, {
        top: true,
      });
      let [a, s] = BuildCtx.local(t.x, t.z, 0, r, i);
      e.colliders.circle(a, s, 0.34, n - 1, n + 0.92);
    }
    o.setColor(0.04, 0.04, 0.04);
    for (let e = 0; e < 4; e++) {
      o.box(-5.2, 0.12 + e * 0.22, 2.2, 0.75, 0.2, 0.75);
    }
    let f = rng(64);
    let p = e.g('plain');
    for (let e = 0; e < 90; e++) {
      let e = f.range(-12, 12);
      let t = f.range(0.2, 4.2);
      let n = -4.6 + f.range(-0.3, 0.3);
      let r = f.chance(0.12);
      p.setColor(...(r ? [0.8, 0.2, 0.5] : [0.13 + f() * 0.08, 0.25 + f() * 0.12, 0.1 + f() * 0.05]));
      p.boxR(e, t, n, f.range(0.6, 1.4), f.range(0.5, 1.2), f.range(0.3, 0.7), f.range(-0.5, 0.5));
    }
    let [m, h] = BuildCtx.local(t.x, t.z, 0, 0, -4.6);
    e.colliders.box(m, h, 12, 0.6, 0, n - 1, n + 4.5);
    let g = {
      x: t.x,
      z: t.z,
      rot: 0,
      y: n,
    };
    e.boxLocal(g, 0, -3, 8, 0.2, -1, c);
    e.boxLocal(g, -4, 0, 0.2, 6, -1, c);
    e.boxLocal(g, 4, 0, 0.2, 6, -1, c);
    e.boxLocal(g, -1.5, -2.5, 3.2, 0.8, -1, 0.95);
    this.rustyVespa(...BuildCtx.local(t.x, t.z, 0, -3.8, 4.2), 0.6);
    this.rustyVespa(...BuildCtx.local(t.x, t.z, 0, -6.3, 3), -0.3, true);
    this.spots.shed = {
      x: t.x,
      z: t.z,
      y: n,
      rot: 0,
    };
    this.spots.omerSeat = {
      ...BuildCtx.local(t.x, t.z, 0, 4.4, 1.6).reduce((e, t, n) => {
        e[n ? 'z' : 'x'] = t;
        return e;
      }, {}),
      y: n + 0.92,
    };
    this.spots.vespa = {
      ...BuildCtx.local(t.x, t.z, 0, 1.2, 4.6).reduce((e, t, n) => {
        e[n ? 'z' : 'x'] = t;
        return e;
      }, {}),
      rot: 1.2,
    };
  }
  rustyVespa(e, t, n, r = false) {
    let i = this.ctx;
    let a = i.place(e, t, n, ['metal', 'plain']);
    let o = i.g('metal');
    let s = i.g('plain');
    o.setColor(0.72, 0.62, 0.52);
    o.boxR(0, 0.55, -0.2, 0.55, 0.6, 1, 0, {});
    o.boxR(0, 0.9, 0.55, 0.42, 0.9, 0.12, 0);
    o.box(0, 0.42, 0.25, 0.4, 0.12, 0.7);
    s.setColor(0.05, 0.05, 0.05);
    s.box(0, 0.22, 0.75, 0.12, 0.44, 0.44);
    s.box(0, 0.22, -0.55, 0.14, 0.44, 0.44);
    s.setColor(0.15, 0.13, 0.12);
    s.box(0, 0.88, -0.25, 0.32, 0.1, 0.6);
    i.colliders.box(e, t, 0.35, 0.9, n, a - 1, a + 1);
  }
  update(e) {
    for (let t of this.animated) {
      t(e);
    }
  }
}
