import * as THREE from 'three';
import { rng, clamp } from '../core/utils.js';
import { fenceRadius, FLATS, STREETS } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';

const WALL_COLORS = [0xf1ebdf, 0xeadfc8, 0xf4f1ea, 0xe2d7c2, 0xece4d2, 0xe7e1d6, 0xf0e3cf];

const TRIM_COLORS = {
  door: [0x3b2c22, 0x2a2f36, 0x5a3b26, 0x1f3a4a],
  metal: 0x2d3033
};

export function layoutPlots(e) {
  let t = rng(4242),
    n = [],
    r = new Uint8Array(230400),
    i = (e, t, n) => {
      let r = Math.hypot(e.W, e.D) / 2 + t,
        i = Math.cos(e.rot),
        a = Math.sin(e.rot);
      for (let o = Math.floor((e.z - r + 480) / 2); o <= Math.floor((e.z + r + 480) / 2); o++) for (let s = Math.floor((e.x - r + 480) / 2); s <= Math.floor((e.x + r + 480) / 2); s++) {
        if (s < 0 || o < 0 || s >= 480 || o >= 480) continue;
        let r = -480 + s * 2 + 1 - e.x,
          c = -480 + o * 2 + 1 - e.z,
          l = r * i - c * a,
          u = r * a + c * i;
        if (Math.abs(l) <= e.W / 2 + t && Math.abs(u) <= e.D / 2 + t && n(o * 480 + s) === !1) return !1;
      }
      return !0;
    },
    a = t => {
      if (Math.hypot(t.x, t.z) + Math.max(t.W, t.D) / 2 > fenceRadius(Math.atan2(t.z, t.x)) - 6) return !1;
      for (let e of FLATS) if (Math.hypot(t.x - e.x, t.z - e.z) < e.r + Math.max(t.W, t.D) / 2) return !1;
      let n = Math.cos(t.rot),
        a = Math.sin(t.rot);
      for (let r = -1; r <= 1.001; r += .5) for (let i = -1; i <= 1.001; i += .5) {
        let o = r * t.W / 2,
          s = i * t.D / 2,
          c = t.x + o * n + s * a,
          l = t.z - o * a + s * n;
        if (e.asphaltDist(c, l) < 2.15 || e.pavedDist(c, l) < 1) return !1;
      }
      return i(t, .4, e => r[e] === 0);
    };
  for (let e of STREETS) {
    let o = e.dense;
    for (let s of [-1, 1]) {
      let c = 3;
      for (; c < o.length - 2;) {
        let l = o[c],
          u = o[c - 1],
          d = o[c + 1],
          f = d[0] - u[0],
          p = d[1] - u[1],
          m = Math.hypot(f, p) || 1;
        f /= m, p /= m;
        let h = -p * s,
          g = f * s,
          _ = t.range(15.5, 20),
          v = t.range(17, 21.5),
          y = e.half + 2.35 + v / 2,
          b = {
            x: l[0] + h * y,
            z: l[1] + g * y,
            W: _,
            D: v,
            rot: Math.atan2(-h, -g),
            street: e.name,
            seed: Math.floor(t() * 1e9),
            front: {
              x: l[0] + h * (e.half + 2),
              z: l[1] + g * (e.half + 2)
            }
          };
        a(b) ? (i(b, .4, e => {
          r[e] = 1;
        }), n.push(b), c += Math.max(4, Math.round(_ / 2))) : c += 1;
      }
    }
  }
  return n;
}

function windowUV(e) {
  let t = e % 2 * .5,
    n = 1 - Math.floor(e / 2) * .5;
  return [[t + .01, n - .49], [t + .49, n - .49], [t + .49, n - .01], [t + .01, n - .01]];
}

export class Houses {
  constructor(e) {
    this.mats = e, this.b = {
      plaster: new GeoBuilder(),
      stone: new GeoBuilder(),
      roof: new GeoBuilder(),
      concrete: new GeoBuilder(),
      trim: new GeoBuilder(),
      window: new GeoBuilder({
        extra: [{
          name: "aLit",
          size: 1
        }]
      }),
      bulb: new GeoBuilder()
    }, this.porchLights = [];
  }
  setT(e, t, n, r) {
    for (let i in this.b) this.b[i].setTransform(e, t, n, r);
  }
  house(e, t, n, r = {}) {
    let i = rng(e.seed),
      a = this.b;
    this.setT(e.x, t, e.z, e.rot);
    let o = r.floors ?? (i.chance(.56) ? 2 : 1),
      s = r.w ?? clamp(e.W - i.range(3.6, 6), 9, 14),
      c = r.d ?? i.range(9, 11.8),
      l = i.range(3.4, 5.2),
      u = i.range(-.8, .8),
      d = e.D / 2 - l - c / 2,
      f = o * 3 + .35,
      p = r.stone ?? i.chance(.3),
      m = r.roof ?? (i.chance(.62) ? "hip" : i.chance(.4) ? "gable" : "flat"),
      h = new THREE.Color(i.pick(WALL_COLORS)),
      g = p ? a.stone : a.plaster;
    g.setColor(p ? new THREE.Color(1, 1, 1).multiplyScalar(i.range(.92, 1.02)) : h);
    let _ = i.range(0, 10),
      v = i.range(0, 10);
    g.box(u, f / 2, d, s, f, c, {
      uvs: .5,
      top: m !== "flat",
      uo: _,
      vo: v
    }), a.stone.setColor(.78, .74, .66), a.stone.box(u, -1.45, d, s + .25, 3.1, c + .25, {
      uvs: .5,
      top: !1
    }), o === 2 && (a.concrete.setColor(.86, .84, .8), a.concrete.box(u, 3.05, d, s + .12, .22, c + .12, {
      uvs: .5
    }));
    let y = .55;
    if (m === "flat") {
      a.concrete.setColor(.83, .81, .77), a.concrete.box(u, f + .06, d, s, .12, c, {
        uvs: .4
      });
      let e = .7;
      a.concrete.setColor(h.clone().multiplyScalar(.97)), a.concrete.box(u, f + e / 2, d + c / 2 - .1, s, e, .2, {
        uvs: .5
      }), a.concrete.box(u, f + e / 2, d - c / 2 + .1, s, e, .2, {
        uvs: .5
      }), a.concrete.box(u + s / 2 - .1, f + e / 2, d, .2, e, c - .4, {
        uvs: .5
      }), a.concrete.box(u - s / 2 + .1, f + e / 2, d, .2, e, c - .4, {
        uvs: .5
      }), this.solarHeater(u + i.range(-s / 4, s / 4), f + .12, d + i.range(-c / 4, 0), i), i.chance(.6) && (a.trim.setColor(.92, .92, .9), a.trim.cylinder(u - s / 2 + 1.2, f + .12, d - c / 2 + 1.2, .55, 1.1, 10, {
        top: !0
      })), i.chance(.4) && (a.trim.setColor(.85, .85, .85), a.trim.boxR(u + s / 2 - 1, f + 1, d + c / 2 - 1, .7, .7, .06, .6));
    } else if (m === "hip") {
      let e = s + y * 2,
        t = c + y * 2,
        n = Math.min(s, c) * i.range(.3, .38);
      if (this.hipRoof(u, f, d, e, t, n, i), i.chance(.65)) {
        let r = i.range(-s / 5, s / 5),
          a = -c / 4,
          o = n / (Math.min(e, t) / 2),
          l = f - .15 + Math.min((e / 2 - Math.abs(r)) * o, (t / 2 - Math.abs(a)) * o, n);
        this.solarHeater(u + r, l - .55, d + a, i, !0);
      }
    } else {
      let e = c + y * 2,
        t = Math.min(s, c) * i.range(.32, .4);
      if (this.gableRoof(u, f, d, s + y * 2, e, t, h, p), i.chance(.5)) {
        let n = -c / 4,
          r = f - .15 + Math.max(0, (e / 2 - Math.abs(n)) * (t / (e / 2)));
        this.solarHeater(u, r - .55, d + n, i, !0);
      }
    }
    let b = e => +!!i.chance(e),
      x = (e, t, n, r) => {
        let s = Math.max(1, Math.floor((n - 1.4) / (e === "x" ? 2.7 : 3.1)));
        for (let c = 0; c < o; c++) for (let o = 0; o < s; o++) {
          let l = ((o + .5) / s - .5) * (n - 1.4);
          if (e === "x" && t > 0 && c === 0 && Math.abs(l - this._doorX) < 1.6) continue;
          let f = i.pick([0, 0, 1, 1, 1, 2, 3, 3]),
            p = c * 3 + .95,
            m = p + 1.35,
            h = .64;
          a.window.setExtra(0, f === 0 ? 0 : b(.42)), a.window.setColor(1, 1, 1);
          let g = windowUV(f),
            _ = r + .03;
          if (e === "x") {
            let e = d + t * _;
            t > 0 ? a.window.quad([u + l - h, p, e], [u + l + h, p, e], [u + l + h, m, e], [u + l - h, m, e], ...g) : a.window.quad([u + l + h, p, e], [u + l - h, p, e], [u + l - h, m, e], [u + l + h, m, e], ...g), a.concrete.setColor(.9, .89, .86), a.concrete.box(u + l, p - .05, e + t * .06, 1.48, .08, .2, {
              uvs: 1
            });
          } else {
            let e = u + t * _;
            t > 0 ? a.window.quad([e, p, d + l + h], [e, p, d + l - h], [e, m, d + l - h], [e, m, d + l + h], ...g) : a.window.quad([e, p, d + l - h], [e, p, d + l + h], [e, m, d + l + h], [e, m, d + l - h], ...g);
          }
        }
      };
    this._doorX = i.range(-s / 4, s / 4), x("x", 1, s, c / 2), x("x", -1, s, c / 2), x("z", 1, c, s / 2), x("z", -1, c, s / 2);
    let S = d + c / 2 + .02;
    a.trim.setColor(i.pick(TRIM_COLORS.door)), a.trim.quad([u + this._doorX - .5, .02, S], [u + this._doorX + .5, .02, S], [u + this._doorX + .5, 2.15, S], [u + this._doorX - .5, 2.15, S]), a.concrete.setColor(.85, .84, .8), a.concrete.box(u + this._doorX, 2.45, S + .5, 1.9, .12, 1, {
      uvs: 1
    }), a.bulb.setColor(1, .82, .55), a.bulb.box(u + this._doorX + .75, 2.2, S + .06, .16, .16, .1);
    let C = a.bulb.w(u + this._doorX + .75, 2.1, S + .5);
    if (this.porchLights.push({
      x: C[0],
      y: C[1],
      z: C[2],
      lit: i.chance(.55)
    }), a.stone.setColor(.86, .83, .76), a.stone.box(u + this._doorX, .08, S + .45, 1.6, .16, .9, {
      uvs: .5
    }), o === 2 && i.chance(.45)) {
      let e = s * i.range(.4, .6),
        t = u + i.range(-s / 6, s / 6);
      a.concrete.setColor(.88, .86, .82), a.concrete.box(t, 3.05, d + c / 2 + .7, e, .2, 1.4, {
        uvs: .5
      }), a.trim.setColor(.2, .22, .24), a.trim.box(t, 3.6, d + c / 2 + 1.37, e, .9, .05, {
        top: !0
      }), a.trim.box(t - e / 2 + .03, 3.6, d + c / 2 + .7, .05, .9, 1.4), a.trim.box(t + e / 2 - .03, 3.6, d + c / 2 + .7, .05, .9, 1.4);
    }
    a.trim.setColor(.9, .9, .88);
    for (let e = 0; e < i.int(1, 3); e++) {
      let e = i.sign();
      a.trim.box(u + e * (s / 2 + .17), i.pick([.6, 3.6 * (o - 1) + .6]), d + i.range(-c / 3, c / 3), .32, .55, .8);
    }
    let w = i.range(.75, 1.15),
      T = e.D / 2 - .2,
      E = this._doorX + u,
      D = E > 0 ? -e.W / 2 + 3.4 : e.W / 2 - 3.4,
      ee = i.chance(.7),
      O = [],
      k = [[E - .65, E + .65]];
    ee && k.push([D - 1.7, D + 1.7]), k.sort((e, t) => e[0] - t[0]);
    let A = -e.W / 2;
    for (let [e, t] of k) e > A + .2 && O.push([A, e]), A = Math.max(A, t);
    e.W / 2 > A + .2 && O.push([A, e.W / 2]);
    let te = i.chance(.6) ? a.stone : a.plaster;
    te.setColor(te === a.stone ? new THREE.Color(.95, .93, .88) : h);
    for (let [r, i] of O) {
      te.box((r + i) / 2, w / 2 - .3, T, i - r, w + .6, .32, {
        uvs: .5
      });
      let a = Math.cos(e.rot),
        o = Math.sin(e.rot),
        s = (r + i) / 2;
      n.box(e.x + s * a + T * o, e.z - s * o + T * a, (i - r) / 2, .16, e.rot, t - 1, t + w, {
        tag: "wall"
      });
    }
    a.trim.setColor(TRIM_COLORS.metal), a.trim.box(E, w / 2 + .1, T, 1.2, w + .2, .05), a.concrete.setColor(.8, .78, .74);
    for (let r of [-1, 1]) {
      a.concrete.box(r * (e.W / 2 - .1), .45, 0, .18, 1.3, e.D - .6, {
        uvs: .5
      });
      let i = Math.cos(e.rot),
        o = Math.sin(e.rot),
        s = r * (e.W / 2 - .1);
      n.box(e.x + s * i, e.z - s * o, .09, e.D / 2 - .3, e.rot, t - 1, t + 1.1, {
        tag: "wall"
      });
    }
    let j = Math.cos(e.rot),
      ne = Math.sin(e.rot),
      M = e.x + u * j + d * ne,
      re = e.z - u * ne + d * j;
    return n.box(M, re, s / 2, c / 2, e.rot, t - 4, t + f + 4, {
      tag: "house"
    }), {
      w: s,
      d: c,
      H: f,
      floors: o,
      hx: u,
      hz: d,
      roofType: m,
      hasDrive: ee,
      drive: {
        x: e.x + D * j + (e.D / 2 - 2.6) * ne,
        z: e.z - D * ne + (e.D / 2 - 2.6) * j
      },
      back: {
        x: e.x + (-e.D / 2 + 2.2) * ne,
        z: e.z + (-e.D / 2 + 2.2) * j
      },
      door: {
        x: e.x + (u + this._doorX) * j + (S + .6) * ne,
        z: e.z - (u + this._doorX) * ne + (S + .6) * j
      }
    };
  }
  hipRoof(e, t, n, r, i, a, o) {
    let s = this.b.roof;
    s.setColor(new THREE.Color(1, 1, 1).multiplyScalar(o ? o.range(.82, 1) : 1));
    let c = e - r / 2,
      l = e + r / 2,
      u = n - i / 2,
      d = n + i / 2,
      f = t - .15,
      p = t - .15 + a,
      m = .36;
    if (r >= i) {
      let t = [c + i / 2, p, n],
        o = [l - i / 2, p, n],
        h = Math.hypot(i / 2, a) * m;
      s.quad([c, f, d], [l, f, d], o, t, [c * m, 0], [l * m, 0], [o[0] * m, h], [t[0] * m, h]), s.quad([l, f, u], [c, f, u], t, o, [-l * m, 0], [-c * m, 0], [-t[0] * m, h], [-o[0] * m, h]);
      let g = Math.hypot(r / 2 - (o[0] - e), a) * m;
      s.tri([c, f, u], [c, f, d], t, [u * m, 0], [d * m, 0], [n * m, g]), s.tri([l, f, d], [l, f, u], o, [-d * m, 0], [-u * m, 0], [-n * m, g]);
    } else {
      let t = [e, p, u + r / 2],
        n = [e, p, d - r / 2],
        i = Math.hypot(r / 2, a) * m;
      s.quad([l, f, d], [l, f, u], t, n, [-d * m, 0], [-u * m, 0], [-t[2] * m, i], [-n[2] * m, i]), s.quad([c, f, u], [c, f, d], n, t, [u * m, 0], [d * m, 0], [n[2] * m, i], [t[2] * m, i]), s.tri([c, f, d], [l, f, d], n, [c * m, 0], [l * m, 0], [e * m, i]), s.tri([l, f, u], [c, f, u], t, [-l * m, 0], [-c * m, 0], [-e * m, i]);
    }
    let h = this.b.concrete;
    h.setColor(.7, .68, .64), h.quad([c, f, u], [l, f, u], [l, f, d], [c, f, d]);
  }
  gableRoof(e, t, n, r, i, a, o, s) {
    let c = this.b.roof;
    c.setColor(1, 1, 1);
    let l = e - r / 2,
      u = e + r / 2,
      d = n - i / 2,
      f = n + i / 2,
      p = t - .15,
      m = p + a,
      h = .36,
      g = Math.hypot(i / 2, a) * h;
    c.quad([l, p, f], [u, p, f], [u, m, n], [l, m, n], [l * h, 0], [u * h, 0], [u * h, g], [l * h, g]), c.quad([u, p, d], [l, p, d], [l, m, n], [u, m, n], [-u * h, 0], [-l * h, 0], [-l * h, g], [-u * h, g]);
    let _ = s ? this.b.stone : this.b.plaster;
    _.setColor(s ? new THREE.Color(1, 1, 1) : o);
    let v = l + .55,
      y = u - .55;
    _.tri([v, p, d + .55], [v, p, f - .55], [v, m - .3, n], [d * .5, p * .5], [f * .5, p * .5], [n * .5, m * .5]), _.tri([y, p, f - .55], [y, p, d + .55], [y, m - .3, n], [-f * .5, p * .5], [-d * .5, p * .5], [-n * .5, m * .5]);
    let b = this.b.concrete;
    b.setColor(.7, .68, .64), b.quad([l, p, d], [u, p, d], [u, p, f], [l, p, f]);
  }
  solarHeater(e, t, n, r, i = !1) {
    let a = this.b.trim,
      o = t + (i ? .1 : 0);
    a.setColor(.12, .14, .2), a.boxR(e, o + .75, n + .35, 2, .08, 1.3, 0), a.setColor(.16, .2, .3), a.quad([e - 1, o + .25, n + 1], [e + 1, o + .25, n + 1], [e + 1, o + 1.25, n - .2], [e - 1, o + 1.25, n - .2]), a.setColor(.86, .86, .84), a.cylinderX(e, o + 1.45, n - .55, .32, 1.9, 10), a.setColor(.5, .52, .54), a.box(e - .85, o + .6, n - .4, .06, 1.2, .06), a.box(e + .85, o + .6, n - .4, .06, 1.2, .06);
  }
  meshes() {
    let e = this.mats;
    return {
      meshes: [this.b.plaster.mesh(e.plaster, {
        name: "houses-plaster"
      }), this.b.stone.mesh(e.stone, {
        name: "houses-stone"
      }), this.b.roof.mesh(e.roof, {
        name: "houses-roof"
      }), this.b.concrete.mesh(e.concrete, {
        name: "houses-concrete"
      }), this.b.trim.mesh(e.trim, {
        name: "houses-trim"
      }), this.b.window.mesh(e.window, {
        name: "houses-windows",
        cast: !1
      })],
      bulbs: this.b.bulb.mesh(e.bulb, {
        name: "porch-bulbs",
        cast: !1,
        receive: !1
      })
    };
  }
}
