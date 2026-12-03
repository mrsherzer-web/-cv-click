import * as THREE from 'three';
import { rng, clamp } from '../core/utils.js';
import { fenceRadius, FLATS, STREETS } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';
const WALL_COLORS = [15854559, 15392712, 16052714, 14866370, 15525074, 15196630, 15786959];
const TRIM_COLORS = {
  door: [3877922, 2764598, 5913382, 2046538],
  metal: 2961459,
};
export function layoutPlots(e) {
  let t = rng(4242);
  let n = [];
  let r = new Uint8Array(230400);
  let i = (e, t, n) => {
    let r = Math.hypot(e.W, e.D) / 2 + t;
    let i = Math.cos(e.rot);
    let a = Math.sin(e.rot);
    for (let o = Math.floor((e.z - r + 480) / 2); o <= Math.floor((e.z + r + 480) / 2); o++) {
      for (let s = Math.floor((e.x - r + 480) / 2); s <= Math.floor((e.x + r + 480) / 2); s++) {
        if (s < 0 || o < 0 || s >= 480 || o >= 480) {
          continue;
        }
        let r = -480 + s * 2 + 1 - e.x;
        let c = -480 + o * 2 + 1 - e.z;
        let l = r * i - c * a;
        let u = r * a + c * i;
        if (Math.abs(l) <= e.W / 2 + t && Math.abs(u) <= e.D / 2 + t && n(o * 480 + s) === false) {
          return false;
        }
      }
    }
    return true;
  };
  let a = (t) => {
    if (Math.hypot(t.x, t.z) + Math.max(t.W, t.D) / 2 > fenceRadius(Math.atan2(t.z, t.x)) - 6) {
      return false;
    }
    for (let e of FLATS) {
      if (Math.hypot(t.x - e.x, t.z - e.z) < e.r + Math.max(t.W, t.D) / 2) {
        return false;
      }
    }
    let n = Math.cos(t.rot);
    let a = Math.sin(t.rot);
    for (let r = -1; r <= 1.001; r += 0.5) {
      for (let i = -1; i <= 1.001; i += 0.5) {
        let o = (r * t.W) / 2;
        let s = (i * t.D) / 2;
        let c = t.x + o * n + s * a;
        let l = t.z - o * a + s * n;
        if (e.asphaltDist(c, l) < 2.15 || e.pavedDist(c, l) < 1) {
          return false;
        }
      }
    }
    return i(t, 0.4, (e) => r[e] === 0);
  };
  for (let e of STREETS) {
    let o = e.dense;
    for (let s of [-1, 1]) {
      let c = 3;
      while (c < o.length - 2) {
        let l = o[c];
        let u = o[c - 1];
        let d = o[c + 1];
        let f = d[0] - u[0];
        let p = d[1] - u[1];
        let m = Math.hypot(f, p) || 1;
        f /= m;
        p /= m;
        let h = -p * s;
        let g = f * s;
        let _ = t.range(15.5, 20);
        let v = t.range(17, 21.5);
        let y = e.half + 2.35 + v / 2;
        let b = {
          x: l[0] + h * y,
          z: l[1] + g * y,
          W: _,
          D: v,
          rot: Math.atan2(-h, -g),
          street: e.name,
          seed: Math.floor(t() * 1000000000),
          front: {
            x: l[0] + h * (e.half + 2),
            z: l[1] + g * (e.half + 2),
          },
        };
        if (a(b)) {
          i(b, 0.4, (e) => {
            r[e] = 1;
          });
          n.push(b);
          c += Math.max(4, Math.round(_ / 2));
        } else {
          c += 1;
        }
      }
    }
  }
  return n;
}
function windowUV(e) {
  let t = (e % 2) * 0.5;
  let n = 1 - Math.floor(e / 2) * 0.5;
  return [
    [t + 0.01, n - 0.49],
    [t + 0.49, n - 0.49],
    [t + 0.49, n - 0.01],
    [t + 0.01, n - 0.01],
  ];
}
export class Houses {
  constructor(e) {
    this.mats = e;
    this.b = {
      plaster: new GeoBuilder(),
      stone: new GeoBuilder(),
      roof: new GeoBuilder(),
      concrete: new GeoBuilder(),
      trim: new GeoBuilder(),
      window: new GeoBuilder({
        extra: [
          {
            name: 'aLit',
            size: 1,
          },
        ],
      }),
      bulb: new GeoBuilder(),
    };
    this.porchLights = [];
  }
  setT(e, t, n, r) {
    for (let i in this.b) {
      this.b[i].setTransform(e, t, n, r);
    }
  }
  house(e, t, n, r = {}) {
    let i = rng(e.seed);
    let a = this.b;
    this.setT(e.x, t, e.z, e.rot);
    let o = r.floors ?? (i.chance(0.56) ? 2 : 1);
    let s = r.w ?? clamp(e.W - i.range(3.6, 6), 9, 14);
    let c = r.d ?? i.range(9, 11.8);
    let l = i.range(3.4, 5.2);
    let u = i.range(-0.8, 0.8);
    let d = e.D / 2 - l - c / 2;
    let f = o * 3 + 0.35;
    let p = r.stone ?? i.chance(0.3);
    let m = r.roof ?? (i.chance(0.62) ? 'hip' : i.chance(0.4) ? 'gable' : 'flat');
    let h = new THREE.Color(i.pick(WALL_COLORS));
    let g = p ? a.stone : a.plaster;
    g.setColor(p ? new THREE.Color(1, 1, 1).multiplyScalar(i.range(0.92, 1.02)) : h);
    let _ = i.range(0, 10);
    let v = i.range(0, 10);
    g.box(u, f / 2, d, s, f, c, {
      uvs: 0.5,
      top: m !== 'flat',
      uo: _,
      vo: v,
    });
    a.stone.setColor(0.78, 0.74, 0.66);
    a.stone.box(u, -1.45, d, s + 0.25, 3.1, c + 0.25, {
      uvs: 0.5,
      top: false,
    });
    if (o === 2) {
      a.concrete.setColor(0.86, 0.84, 0.8);
      a.concrete.box(u, 3.05, d, s + 0.12, 0.22, c + 0.12, {
        uvs: 0.5,
      });
    }
    let y = 0.55;
    if (m === 'flat') {
      a.concrete.setColor(0.83, 0.81, 0.77);
      a.concrete.box(u, f + 0.06, d, s, 0.12, c, {
        uvs: 0.4,
      });
      let e = 0.7;
      a.concrete.setColor(h.clone().multiplyScalar(0.97));
      a.concrete.box(u, f + e / 2, d + c / 2 - 0.1, s, e, 0.2, {
        uvs: 0.5,
      });
      a.concrete.box(u, f + e / 2, d - c / 2 + 0.1, s, e, 0.2, {
        uvs: 0.5,
      });
      a.concrete.box(u + s / 2 - 0.1, f + e / 2, d, 0.2, e, c - 0.4, {
        uvs: 0.5,
      });
      a.concrete.box(u - s / 2 + 0.1, f + e / 2, d, 0.2, e, c - 0.4, {
        uvs: 0.5,
      });
      this.solarHeater(u + i.range(-s / 4, s / 4), f + 0.12, d + i.range(-c / 4, 0), i);
      if (i.chance(0.6)) {
        a.trim.setColor(0.92, 0.92, 0.9);
        a.trim.cylinder(u - s / 2 + 1.2, f + 0.12, d - c / 2 + 1.2, 0.55, 1.1, 10, {
          top: true,
        });
      }
      if (i.chance(0.4)) {
        a.trim.setColor(0.85, 0.85, 0.85);
        a.trim.boxR(u + s / 2 - 1, f + 1, d + c / 2 - 1, 0.7, 0.7, 0.06, 0.6);
      }
    } else if (m === 'hip') {
      let e = s + y * 2;
      let t = c + y * 2;
      let n = Math.min(s, c) * i.range(0.3, 0.38);
      this.hipRoof(u, f, d, e, t, n, i);
      if (i.chance(0.65)) {
        let r = i.range(-s / 5, s / 5);
        let a = -c / 4;
        let o = n / (Math.min(e, t) / 2);
        let l = f - 0.15 + Math.min((e / 2 - Math.abs(r)) * o, (t / 2 - Math.abs(a)) * o, n);
        this.solarHeater(u + r, l - 0.55, d + a, i, true);
      }
    } else {
      let e = c + y * 2;
      let t = Math.min(s, c) * i.range(0.32, 0.4);
      this.gableRoof(u, f, d, s + y * 2, e, t, h, p);
      if (i.chance(0.5)) {
        let n = -c / 4;
        let r = f - 0.15 + Math.max(0, (e / 2 - Math.abs(n)) * (t / (e / 2)));
        this.solarHeater(u, r - 0.55, d + n, i, true);
      }
    }
    let b = (e) => +!!i.chance(e);
    let x = (e, t, n, r) => {
      let s = Math.max(1, Math.floor((n - 1.4) / (e === 'x' ? 2.7 : 3.1)));
      for (let c = 0; c < o; c++) {
        for (let o = 0; o < s; o++) {
          let l = ((o + 0.5) / s - 0.5) * (n - 1.4);
          if (e === 'x' && t > 0 && c === 0 && Math.abs(l - this._doorX) < 1.6) {
            continue;
          }
          let f = i.pick([0, 0, 1, 1, 1, 2, 3, 3]);
          let p = c * 3 + 0.95;
          let m = p + 1.35;
          let h = 0.64;
          a.window.setExtra(0, f === 0 ? 0 : b(0.42));
          a.window.setColor(1, 1, 1);
          let g = windowUV(f);
          let _ = r + 0.03;
          if (e === 'x') {
            let e = d + t * _;
            if (t > 0) {
              a.window.quad([u + l - h, p, e], [u + l + h, p, e], [u + l + h, m, e], [u + l - h, m, e], ...g);
            } else {
              a.window.quad([u + l + h, p, e], [u + l - h, p, e], [u + l - h, m, e], [u + l + h, m, e], ...g);
            }
            a.concrete.setColor(0.9, 0.89, 0.86);
            a.concrete.box(u + l, p - 0.05, e + t * 0.06, 1.48, 0.08, 0.2, {
              uvs: 1,
            });
          } else {
            let e = u + t * _;
            if (t > 0) {
              a.window.quad([e, p, d + l + h], [e, p, d + l - h], [e, m, d + l - h], [e, m, d + l + h], ...g);
            } else {
              a.window.quad([e, p, d + l - h], [e, p, d + l + h], [e, m, d + l + h], [e, m, d + l - h], ...g);
            }
          }
        }
      }
    };
    this._doorX = i.range(-s / 4, s / 4);
    x('x', 1, s, c / 2);
    x('x', -1, s, c / 2);
    x('z', 1, c, s / 2);
    x('z', -1, c, s / 2);
    let S = d + c / 2 + 0.02;
    a.trim.setColor(i.pick(TRIM_COLORS.door));
    a.trim.quad(
      [u + this._doorX - 0.5, 0.02, S],
      [u + this._doorX + 0.5, 0.02, S],
      [u + this._doorX + 0.5, 2.15, S],
      [u + this._doorX - 0.5, 2.15, S],
    );
    a.concrete.setColor(0.85, 0.84, 0.8);
    a.concrete.box(u + this._doorX, 2.45, S + 0.5, 1.9, 0.12, 1, {
      uvs: 1,
    });
    a.bulb.setColor(1, 0.82, 0.55);
    a.bulb.box(u + this._doorX + 0.75, 2.2, S + 0.06, 0.16, 0.16, 0.1);
    let C = a.bulb.w(u + this._doorX + 0.75, 2.1, S + 0.5);
    this.porchLights.push({
      x: C[0],
      y: C[1],
      z: C[2],
      lit: i.chance(0.55),
    });
    a.stone.setColor(0.86, 0.83, 0.76);
    a.stone.box(u + this._doorX, 0.08, S + 0.45, 1.6, 0.16, 0.9, {
      uvs: 0.5,
    });
    if (o === 2 && i.chance(0.45)) {
      let e = s * i.range(0.4, 0.6);
      let t = u + i.range(-s / 6, s / 6);
      a.concrete.setColor(0.88, 0.86, 0.82);
      a.concrete.box(t, 3.05, d + c / 2 + 0.7, e, 0.2, 1.4, {
        uvs: 0.5,
      });
      a.trim.setColor(0.2, 0.22, 0.24);
      a.trim.box(t, 3.6, d + c / 2 + 1.37, e, 0.9, 0.05, {
        top: true,
      });
      a.trim.box(t - e / 2 + 0.03, 3.6, d + c / 2 + 0.7, 0.05, 0.9, 1.4);
      a.trim.box(t + e / 2 - 0.03, 3.6, d + c / 2 + 0.7, 0.05, 0.9, 1.4);
    }
    a.trim.setColor(0.9, 0.9, 0.88);
    for (let e = 0; e < i.int(1, 3); e++) {
      let e = i.sign();
      a.trim.box(u + e * (s / 2 + 0.17), i.pick([0.6, (o - 1) * 3.6 + 0.6]), d + i.range(-c / 3, c / 3), 0.32, 0.55, 0.8);
    }
    let w = i.range(0.75, 1.15);
    let T = e.D / 2 - 0.2;
    let E = this._doorX + u;
    let D = E > 0 ? -e.W / 2 + 3.4 : e.W / 2 - 3.4;
    let ee = i.chance(0.7);
    let O = [];
    let k = [[E - 0.65, E + 0.65]];
    if (ee) {
      k.push([D - 1.7, D + 1.7]);
    }
    k.sort((e, t) => e[0] - t[0]);
    let A = -e.W / 2;
    for (let [e, t] of k) {
      if (e > A + 0.2) {
        O.push([A, e]);
      }
      A = Math.max(A, t);
    }
    if (e.W / 2 > A + 0.2) {
      O.push([A, e.W / 2]);
    }
    let te = i.chance(0.6) ? a.stone : a.plaster;
    te.setColor(te === a.stone ? new THREE.Color(0.95, 0.93, 0.88) : h);
    for (let [r, i] of O) {
      te.box((r + i) / 2, w / 2 - 0.3, T, i - r, w + 0.6, 0.32, {
        uvs: 0.5,
      });
      let a = Math.cos(e.rot);
      let o = Math.sin(e.rot);
      let s = (r + i) / 2;
      n.box(e.x + s * a + T * o, e.z - s * o + T * a, (i - r) / 2, 0.16, e.rot, t - 1, t + w, {
        tag: 'wall',
      });
    }
    a.trim.setColor(TRIM_COLORS.metal);
    a.trim.box(E, w / 2 + 0.1, T, 1.2, w + 0.2, 0.05);
    a.concrete.setColor(0.8, 0.78, 0.74);
    for (let r of [-1, 1]) {
      a.concrete.box(r * (e.W / 2 - 0.1), 0.45, 0, 0.18, 1.3, e.D - 0.6, {
        uvs: 0.5,
      });
      let i = Math.cos(e.rot);
      let o = Math.sin(e.rot);
      let s = r * (e.W / 2 - 0.1);
      n.box(e.x + s * i, e.z - s * o, 0.09, e.D / 2 - 0.3, e.rot, t - 1, t + 1.1, {
        tag: 'wall',
      });
    }
    let j = Math.cos(e.rot);
    let ne = Math.sin(e.rot);
    let M = e.x + u * j + d * ne;
    let re = e.z - u * ne + d * j;
    n.box(M, re, s / 2, c / 2, e.rot, t - 4, t + f + 4, {
      tag: 'house',
    });
    return {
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
        z: e.z - D * ne + (e.D / 2 - 2.6) * j,
      },
      back: {
        x: e.x + (-e.D / 2 + 2.2) * ne,
        z: e.z + (-e.D / 2 + 2.2) * j,
      },
      door: {
        x: e.x + (u + this._doorX) * j + (S + 0.6) * ne,
        z: e.z - (u + this._doorX) * ne + (S + 0.6) * j,
      },
    };
  }
  hipRoof(e, t, n, r, i, a, o) {
    let s = this.b.roof;
    s.setColor(new THREE.Color(1, 1, 1).multiplyScalar(o ? o.range(0.82, 1) : 1));
    let c = e - r / 2;
    let l = e + r / 2;
    let u = n - i / 2;
    let d = n + i / 2;
    let f = t - 0.15;
    let p = t - 0.15 + a;
    let m = 0.36;
    if (r >= i) {
      let t = [c + i / 2, p, n];
      let o = [l - i / 2, p, n];
      let h = Math.hypot(i / 2, a) * m;
      s.quad([c, f, d], [l, f, d], o, t, [c * m, 0], [l * m, 0], [o[0] * m, h], [t[0] * m, h]);
      s.quad([l, f, u], [c, f, u], t, o, [-l * m, 0], [-c * m, 0], [-t[0] * m, h], [-o[0] * m, h]);
      let g = Math.hypot(r / 2 - (o[0] - e), a) * m;
      s.tri([c, f, u], [c, f, d], t, [u * m, 0], [d * m, 0], [n * m, g]);
      s.tri([l, f, d], [l, f, u], o, [-d * m, 0], [-u * m, 0], [-n * m, g]);
    } else {
      let t = [e, p, u + r / 2];
      let n = [e, p, d - r / 2];
      let i = Math.hypot(r / 2, a) * m;
      s.quad([l, f, d], [l, f, u], t, n, [-d * m, 0], [-u * m, 0], [-t[2] * m, i], [-n[2] * m, i]);
      s.quad([c, f, u], [c, f, d], n, t, [u * m, 0], [d * m, 0], [n[2] * m, i], [t[2] * m, i]);
      s.tri([c, f, d], [l, f, d], n, [c * m, 0], [l * m, 0], [e * m, i]);
      s.tri([l, f, u], [c, f, u], t, [-l * m, 0], [-c * m, 0], [-e * m, i]);
    }
    let h = this.b.concrete;
    h.setColor(0.7, 0.68, 0.64);
    h.quad([c, f, u], [l, f, u], [l, f, d], [c, f, d]);
  }
  gableRoof(e, t, n, r, i, a, o, s) {
    let c = this.b.roof;
    c.setColor(1, 1, 1);
    let l = e - r / 2;
    let u = e + r / 2;
    let d = n - i / 2;
    let f = n + i / 2;
    let p = t - 0.15;
    let m = p + a;
    let h = 0.36;
    let g = Math.hypot(i / 2, a) * h;
    c.quad([l, p, f], [u, p, f], [u, m, n], [l, m, n], [l * h, 0], [u * h, 0], [u * h, g], [l * h, g]);
    c.quad([u, p, d], [l, p, d], [l, m, n], [u, m, n], [-u * h, 0], [-l * h, 0], [-l * h, g], [-u * h, g]);
    let _ = s ? this.b.stone : this.b.plaster;
    _.setColor(s ? new THREE.Color(1, 1, 1) : o);
    let v = l + 0.55;
    let y = u - 0.55;
    _.tri([v, p, d + 0.55], [v, p, f - 0.55], [v, m - 0.3, n], [d * 0.5, p * 0.5], [f * 0.5, p * 0.5], [n * 0.5, m * 0.5]);
    _.tri([y, p, f - 0.55], [y, p, d + 0.55], [y, m - 0.3, n], [-f * 0.5, p * 0.5], [-d * 0.5, p * 0.5], [-n * 0.5, m * 0.5]);
    let b = this.b.concrete;
    b.setColor(0.7, 0.68, 0.64);
    b.quad([l, p, d], [u, p, d], [u, p, f], [l, p, f]);
  }
  solarHeater(e, t, n, r, i = false) {
    let a = this.b.trim;
    let o = t + (i ? 0.1 : 0);
    a.setColor(0.12, 0.14, 0.2);
    a.boxR(e, o + 0.75, n + 0.35, 2, 0.08, 1.3, 0);
    a.setColor(0.16, 0.2, 0.3);
    a.quad([e - 1, o + 0.25, n + 1], [e + 1, o + 0.25, n + 1], [e + 1, o + 1.25, n - 0.2], [e - 1, o + 1.25, n - 0.2]);
    a.setColor(0.86, 0.86, 0.84);
    a.cylinderX(e, o + 1.45, n - 0.55, 0.32, 1.9, 10);
    a.setColor(0.5, 0.52, 0.54);
    a.box(e - 0.85, o + 0.6, n - 0.4, 0.06, 1.2, 0.06);
    a.box(e + 0.85, o + 0.6, n - 0.4, 0.06, 1.2, 0.06);
  }
  meshes() {
    let e = this.mats;
    return {
      meshes: [
        this.b.plaster.mesh(e.plaster, {
          name: 'houses-plaster',
        }),
        this.b.stone.mesh(e.stone, {
          name: 'houses-stone',
        }),
        this.b.roof.mesh(e.roof, {
          name: 'houses-roof',
        }),
        this.b.concrete.mesh(e.concrete, {
          name: 'houses-concrete',
        }),
        this.b.trim.mesh(e.trim, {
          name: 'houses-trim',
        }),
        this.b.window.mesh(e.window, {
          name: 'houses-windows',
          cast: false,
        }),
      ],
      bulbs: this.b.bulb.mesh(e.bulb, {
        name: 'porch-bulbs',
        cast: false,
        receive: false,
      }),
    };
  }
}
