import * as THREE from 'three';
import { rng } from '../core/utils.js';
import { PLACES } from './Layout.js';
import { BuildCtx } from './BuildCtx.js';
import { Fireball, Debris } from './Fire.js';
const W = 14;
const D = 11;
const FH = 3;
export class YiftachHouse {
  constructor(e, t) {
    this.ctx = e;
    let n = PLACES.yiftach;
    this.rot = Math.atan2(n.face[0], n.face[1]);
    this.x = n.x;
    this.z = n.z;
    this.y = e.hm.smoothAt(n.x, n.z) + 0.15;
    this.frame = {
      x: this.x,
      z: this.z,
      rot: this.rot,
      y: this.y,
    };
    this.spots = {};
    this.interactables = [];
    this.stringLights = [];
    this.castTextures = t;
    this.build('past');
    this.build('present');
    this.party();
    this.fridge(t);
    this.wallPhotos(t);
    this.explosion();
  }
  L(e, t) {
    return BuildCtx.local(this.x, this.z, this.rot, e, t);
  }
  W3(e, t, n) {
    let [r, i] = this.L(e, n);
    return new THREE.Vector3(r, this.y + t, i);
  }
  set(e, t) {
    for (let n of t) {
      this.ctx.g(n, e).setTransform(this.x, this.y, this.z, this.rot);
    }
  }
  col(e, t, n, r, i, a, o, s = {}) {
    return this.ctx.boxLocal(this.frame, e, t, n, r, i, a, {
      era: o,
      ...s,
    });
  }
  wall(e, t, n, r, i, a, o, s = [], { collide: c = true, jag: l = 0, R: u = null } = {}) {
    let d = this.ctx.g(t, e);
    let f = 0.22;
    let p = s.slice().sort((e, t) => e.a0 - t.a0);
    let m = [];
    let h = i;
    for (let e of p) {
      if (e.a0 > h) {
        m.push([h, e.a0, 0, o]);
      }
      if (e.y0 > 0) {
        m.push([e.a0, e.a1, 0, e.y0]);
      }
      if (e.y1 < o) {
        m.push([e.a0, e.a1, e.y1, o]);
      }
      h = Math.max(h, e.a1);
    }
    if (h < a) {
      m.push([h, a, 0, o]);
    }
    for (let [t, i, a, s] of m) {
      let p = s;
      if (l && u && s >= o - 0.01) {
        let e = Math.max(1, Math.round((i - t) / 0.9));
        for (let s = 0; s < e; s++) {
          let c = t + ((i - t) * s) / e;
          let p = t + ((i - t) * (s + 1)) / e;
          let m = Math.max(a + 0.2, o - u() * l);
          this._wallBox(d, n, r, c, p, a, m, f);
        }
      } else {
        this._wallBox(d, n, r, t, i, a, p, f);
      }
      if (c && a < 0.5) {
        let a = (t + i) / 2;
        let o = i - t;
        if (n === 'x') {
          this.col(a, r, o, f, -1, Math.max(s, 1.2), e, {
            tag: 'wall',
          });
        } else {
          this.col(r, a, f, o, -1, Math.max(s, 1.2), e, {
            tag: 'wall',
          });
        }
      }
    }
  }
  _wallBox(e, t, n, r, i, a, o, s) {
    if (!(i - r < 0.01) && !(o - a < 0.01)) {
      if (t === 'x') {
        e.box((r + i) / 2, (a + o) / 2, n, i - r, o - a, s, {
          uvs: 0.5,
        });
      } else {
        e.box(n, (a + o) / 2, (r + i) / 2, s, o - a, i - r, {
          uvs: 0.5,
        });
      }
    }
  }
  build(e) {
    let t = this.ctx;
    let n = e === 'present';
    let r = rng(n ? 99 : 98);
    let i = n ? 'charred' : 'plaster';
    this.set(e, ['plaster', 'charred', 'stone', 'concrete', 'roof', 'wood', 'trim', 'plain', 'window', 'bulb', 'dark']);
    let a = (n) => t.g(n, e);
    this.col(0, 0, 13.7, 10.7, -2, 0.06, e, {
      tag: 'floor',
      seeThrough: true,
    });
    a('stone').setColor(0.82, 0.78, 0.7);
    a('stone').box(0, -1.4, 0, 14.3, 3, 11.3, {
      top: false,
    });
    a(n ? 'charred' : 'wood').setColor(n ? 0.5 : 0.95, n ? 0.48 : 0.9, n ? 0.46 : 0.85);
    a(n ? 'charred' : 'wood').box(0, 0.03, 0, 13.8, 0.06, 10.8, {
      uvs: 0.7,
    });
    let o = [0.96, 0.93, 0.86];
    a(i).setColor(...(n ? [0.9, 0.9, 0.9] : o));
    let s = n ? 1.3 : 0;
    let c = [
      {
        a0: 1.5,
        a1: 2.5,
        y0: 0,
        y1: 2.2,
      },
      {
        a0: -4.7,
        a1: -3.3,
        y0: 0.9,
        y1: 2.3,
      },
      {
        a0: 4.4,
        a1: 5.6,
        y0: 1,
        y1: 2.2,
      },
    ];
    let l = n
      ? [
          {
            a0: -5.6,
            a1: -0.6,
            y0: 0,
            y1: 2.6,
          },
          {
            a0: 3.9,
            a1: 5.1,
            y0: 1,
            y1: 2.2,
          },
        ]
      : [
          {
            a0: -4.6,
            a1: -1.4,
            y0: 0,
            y1: 2.35,
          },
          {
            a0: 3.9,
            a1: 5.1,
            y0: 1,
            y1: 2.2,
          },
        ];
    this.wall(e, i, 'x', D / 2, -7, W / 2, FH, c, {
      jag: s,
      R: r,
    });
    this.wall(e, i, 'x', -11 / 2, -7, W / 2, FH, l, {
      jag: s,
      R: r,
    });
    this.wall(
      e,
      i,
      'z',
      -7,
      -11 / 2,
      D / 2,
      FH,
      [
        {
          a0: -2.7,
          a1: -1.3,
          y0: 0.9,
          y1: 2.3,
        },
      ],
      {
        jag: s,
        R: r,
      },
    );
    this.wall(
      e,
      i,
      'z',
      W / 2,
      -11 / 2,
      D / 2,
      FH,
      [
        {
          a0: -3.2,
          a1: -1.8,
          y0: 1,
          y1: 2.2,
        },
      ],
      {
        jag: s,
        R: r,
      },
    );
    if (n) {
      let n = a('charred');
      n.setColor(0.85, 0.85, 0.85);
      n.box(-6.89, 3.9, 1.5, 0.22, 1.8 + r() * 0.6, 6, {
        uvs: 0.5,
      });
      n.box(W / 2 - 0.11, 3.6, -1, 0.22, 1.2, 7, {
        uvs: 0.5,
      });
      n.box(2, 3.4, D / 2 - 0.11, 7, 0.8, 0.22, {
        uvs: 0.5,
      });
      n.quad([-6.8, 0.25, -4.8], [-1.6, 0.4, -4.4], [-1.2, 2.8, 0.6], [-6.6, 2.9, 0.8]);
      n.quad([-1.6, 0.25, -4.4], [-6.8, 0.1, -4.8], [-6.6, 2.7, 0.8], [-1.2, 2.6, 0.6]);
      n.box(3.2, 3.05, 1.5, 7.5, 0.22, 7.5, {
        uvs: 0.5,
      });
      this.col(3.2, 1.5, 7.5, 7.5, 2.94, 3.2, e, {
        noStand: false,
      });
      for (let e = 0; e < 7; e++) {
        let t = -6 + e * 2;
        if (r() < 0.35) {
          n.boxR(t, 1.4 + r() * 1.2, r.range(-3, 3), 0.22, 0.22, 7.5, r.range(-0.4, 0.4), {});
        } else {
          n.box(t, 5.7 - r() * 1.5, 0, 0.22, 0.24, D - r() * 3, {});
        }
      }
      n.boxR(-2, 0.9, -1, 0.25, 0.25, 6.5, 0.7);
      n.boxR(1.5, 0.5, 2.5, 0.22, 0.22, 5, -0.3);
      n.box(-4, 0.25, -4.3, 3.2, 0.5, 0.8);
      n.box(-5.9, 0.2, -2.8, 0.8, 0.4, 2.2);
      n.boxR(-3.2, 0.12, -2.2, 1.6, 0.06, 0.9, 0.3);
      n.box(6.45, 0.4, -2, 0.9, 0.8, 6);
      n.box(4.4, 0.4, -4.95, 3.2, 0.8, 0.9);
      this.col(6.45, -2, 0.9, 6, -1, 0.85, e);
      this.col(-4, -3.2, 5.6, 3.2, -1, 1.6, e, {
        noStand: true,
        tag: 'slab',
      });
      this.col(4.4, -4.95, 3.2, 0.9, -1, 0.85, e);
      this.col(-4, -4.3, 3.2, 0.8, -1, 0.5, e);
      this.col(-2, -1, 0.5, 6.5, -1, 1.2, e, {
        yaw: 0.7,
        noStand: true,
      });
      for (let e = 0; e < 26; e++) {
        let e = r.range(-6.5, 6.5);
        let t = r.range(-5, 5);
        n.setColor(0.7 + r() * 0.3, 0.7, 0.7);
        n.boxR(e, 0.1, t, r.range(0.3, 1.2), r.range(0.08, 0.35), r.range(0.3, 1.2), r() * 3, {});
      }
      for (let e = 0; e < 5; e++) {
        n.box(-6.3, 0.15 + e * 0.29, 4.8 - e * 0.32, 1.1, 0.07, 0.32);
      }
      this.col(-6.3, 4.1, 1.2, 1.7, -1, 1.4, e, {
        noStand: true,
      });
      a('plain').setColor(0.16, 0.155, 0.15);
      a('plain').box(0, 0.075, 0, 13.5, 0.02, 10.5);
      this.smoulder = [
        [-4, 0.4, -4],
        [-2, 1, -1],
        [5, 0.6, -2],
        [-6, 0.4, 2],
        [1, 0.3, 3],
        [-1.5, 3.2, -4.5],
      ].map((e) => this.W3(...e));
      t.emitter(
        ...this.W3(-3, 1, -2).toArray(),
        16738858,
        0.85,
        12,
        {
          past: 0,
          present: 1,
        },
        {
          flicker: 1,
          tag: 'yiftach-embers',
        },
      );
      t.emitter(
        ...this.W3(3.5, 0.6, -0.5).toArray(),
        16742960,
        0.45,
        8,
        {
          past: 0,
          present: 1,
        },
        {
          flicker: 1,
          tag: 'yiftach-embers2',
        },
      );
    } else {
      let n = a('plaster');
      n.setColor(...o);
      n.box(0, 3.1, 0, W, 0.2, D);
      n.box(0, 4.7, D / 2 - 0.11, W, 3, 0.22, {
        uvs: 0.5,
      });
      n.box(0, 4.7, -5.39, W, 3, 0.22, {
        uvs: 0.5,
      });
      n.box(-6.89, 4.7, 0, 0.22, 3, 10.56, {
        uvs: 0.5,
      });
      n.box(W / 2 - 0.11, 4.7, 0, 0.22, 3, 10.56, {
        uvs: 0.5,
      });
      let r = a('window');
      let i = [
        [0.01, 0.01],
        [0.49, 0.01],
        [0.49, 0.49],
        [0.01, 0.49],
      ];
      let s = [
        [0.01, 0.51],
        [0.49, 0.51],
        [0.49, 0.99],
        [0.01, 0.99],
      ];
      for (let [e, t] of [
        [-4.5, 1],
        [-0.5, 0],
        [3.8, 1],
      ]) {
        r.setExtra(0, t);
        r.quad([e - 0.7, 4.2, 5.53], [e + 0.7, 4.2, 5.53], [e + 0.7, 5.6, 5.53], [e - 0.7, 5.6, 5.53], ...(t ? i : s));
        r.quad([e + 0.7, 4.2, -11 / 2 - 0.03], [e - 0.7, 4.2, -11 / 2 - 0.03], [e - 0.7, 5.6, -11 / 2 - 0.03], [e + 0.7, 5.6, -11 / 2 - 0.03], ...i);
      }
      let c = a('roof');
      c.setColor(1, 1, 1);
      let l = 15.1;
      let u = 12.1;
      let d = 6.25;
      let f = -15.1 / 2;
      let p = l / 2;
      let m = -12.1 / 2;
      let h = u / 2;
      let g = [-1.5, 9.85, 0];
      let _ = [p - u / 2, 9.85, 0];
      c.quad([f, d, h], [p, d, h], _, g, [0, 0], [l * 0.36, 0], [(l - u / 2) * 0.36, 2.2], [u * 0.18, 2.2]);
      c.quad([p, d, m], [f, d, m], g, _, [0, 0], [l * 0.36, 0], [(l - u / 2) * 0.36, 2.2], [u * 0.18, 2.2]);
      c.tri([f, d, m], [f, d, h], g, [0, 0], [u * 0.36, 0], [u * 0.18, 2.2]);
      c.tri([p, d, h], [p, d, m], _, [0, 0], [u * 0.36, 0], [u * 0.18, 2.2]);
      a('concrete').setColor(0.7, 0.68, 0.64);
      a('concrete').quad([f, d, m], [p, d, m], [p, d, h], [f, d, h]);
      this.col(0, 0, W, D, 3.1, 10, e, {
        tag: 'upper',
      });
      a('plaster').quad(
        [-7, 2.99, -11 / 2],
        [W / 2, 2.99, -11 / 2],
        [W / 2, 2.99, D / 2],
        [-7, 2.99, D / 2],
        [-14 / 4, -11 / 4],
        [W / 4, -11 / 4],
        [W / 4, D / 4],
        [-14 / 4, D / 4],
      );
      let v = a('window');
      v.setExtra(0, 1);
      v.quad([-4.7, 0.9, 5.62], [-3.3, 0.9, 5.62], [-3.3, 2.3, 5.62], [-4.7, 2.3, 5.62], [0.51, 0.01], [0.99, 0.01], [0.99, 0.49], [0.51, 0.49]);
      v.quad([5.6, 1, 5.62], [4.4, 1, 5.62], [4.4, 2.2, 5.62], [5.6, 2.2, 5.62], [0.51, 0.01], [0.99, 0.01], [0.99, 0.49], [0.51, 0.49]);
      let y = a('wood');
      let b = a('trim');
      let x = a('plain');
      x.setColor(0.32, 0.36, 0.42);
      x.box(-4, 0.35, -4.4, 3.6, 0.7, 0.9);
      x.box(-5.9, 0.35, -2.8, 0.9, 0.7, 2.6);
      x.setColor(0.36, 0.4, 0.46);
      x.box(-4, 0.85, -4.85, 3.6, 0.6, 0.2);
      this.col(-4, -4.4, 3.6, 0.9, -1, 0.7, e);
      this.col(-5.9, -2.8, 0.9, 2.6, -1, 0.7, e);
      y.setColor(0.6, 0.45, 0.3);
      y.box(-3.2, 0.4, -2.2, 1.6, 0.06, 0.9);
      for (let e of [-0.7, 0.7]) {
        for (let t of [-0.38, 0.38]) {
          y.box(-3.2 + e, 0.2, -2.2 + t, 0.05, 0.4, 0.05);
        }
      }
      this.col(-3.2, -2.2, 1.6, 0.9, -1, 0.45, e, {
        noStand: true,
      });
      b.setColor(0.05, 0.05, 0.06);
      b.box(-1.3, 1.4, -0.5, 0.06, 0.75, 1.3);
      y.setColor(0.4, 0.3, 0.22);
      y.box(-1.2, 0.35, -0.5, 0.45, 0.7, 1.8);
      this.col(-1.2, -0.5, 0.45, 1.8, -1, 1.8, e);
      x.setColor(0.55, 0.2, 0.18);
      x.box(-3.4, 0.07, -2.4, 3.2, 0.02, 2.4);
      x.setColor(0.9, 0.88, 0.84);
      x.box(6.45, 0.45, -2, 0.9, 0.9, 6);
      x.box(4.4, 0.45, -4.95, 3.2, 0.9, 0.9);
      b.setColor(0.25, 0.25, 0.26);
      b.box(6.45, 0.92, -2, 0.95, 0.05, 6.05);
      b.box(4.4, 0.92, -4.95, 3.25, 0.05, 0.95);
      this.col(6.45, -2, 0.9, 6, -1, 0.95, e);
      this.col(4.4, -4.95, 3.2, 0.9, -1, 0.95, e);
      y.setColor(0.7, 0.55, 0.38);
      y.box(3, 0.76, -1.4, 1.8, 0.06, 1);
      for (let e of [-0.8, 0.8]) {
        for (let t of [-0.42, 0.42]) {
          y.box(3 + e, 0.38, -1.4 + t, 0.06, 0.76, 0.06);
        }
      }
      this.col(3, -1.4, 1.8, 1, -1, 0.8, e, {
        noStand: true,
      });
      y.setColor(0.62, 0.48, 0.34);
      for (let e = 0; e < 10; e++) {
        y.box(-6.3, 0.15 + e * 0.29, 4.8 - e * 0.32, 1.1, 0.06, 0.32);
      }
      this.col(-6.3, 3.3, 1.2, 3.4, -1, 2.9, e, {
        noStand: true,
      });
      let S = a('bulb');
      S.setColor(3.2, 2.7, 1.9);
      S.box(-3.2, 2.85, -2.2, 0.5, 0.06, 0.5, {
        top: false,
        bottom: true,
        front: false,
        back: false,
        left: false,
        right: false,
      });
      S.box(4, 2.85, -2, 0.5, 0.06, 0.5, {
        top: false,
        bottom: true,
        front: false,
        back: false,
        left: false,
        right: false,
      });
      let C = this.W3(-3.2, 2.6, -2.2);
      let w = this.W3(4, 2.6, -2);
      t.emitter(
        C.x,
        C.y,
        C.z,
        16767142,
        0.7,
        10,
        {
          past: 1,
          present: 0,
        },
        {
          tag: 'yiftach-living',
        },
      );
      t.emitter(
        w.x,
        w.y,
        w.z,
        16773336,
        0.6,
        9,
        {
          past: 1,
          present: 0,
        },
        {
          tag: 'yiftach-kitchen',
        },
      );
      b.setColor(0.24, 0.17, 0.12);
      b.boxR(1.55, 1.1, D / 2 - 0.45, 0.06, 2.2, 0.95, 0);
    }
    this.decor(e);
    let u = 0.45;
    let d = a(n ? 'charred' : 'wood');
    d.setColor(n ? 0.8 : 0.85, n ? 0.8 : 0.72, n ? 0.8 : 0.58);
    if (n) {
      for (let e = 0; e < 9; e++) {
        if (e !== 3 && e !== 6) {
          d.box(-8 + e * 2 + 1, 0.39, -8.3, 1.9, 0.1, 5.6, {
            uvs: 0.6,
          });
        }
      }
    } else {
      d.box(0, 0.39, -8.3, 16, 0.12, 5.6, {
        uvs: 0.6,
      });
    }
    a('stone').setColor(0.75, 0.72, 0.66);
    a('stone').box(0, u / 2 - 0.4, -8.3, 16, 1.25, 5.4, {
      top: false,
    });
    this.col(0, -8.3, 16, 5.6, -1, u, e, {
      tag: 'deck',
    });
    for (let t = 0; t < 2; t++) {
      d.box(5, 0.27 - t * 0.15, -11.35 - t * 0.35, 2.4, 0.08, 0.35);
      this.col(5, -11.35 - t * 0.35, 2.4, 0.36, -1, 0.31 - t * 0.15, e, {
        tag: 'step',
        seeThrough: true,
      });
    }
    let f = a('trim');
    f.setColor(0.2, 0.2, 0.2);
    for (let t of [-8, 8]) {
      f.box(t, 0.95, -8.3, 0.05, 1, 5.6);
      this.col(t, -8.3, 0.1, 5.6, -0.55, 1.45, e, {
        noStand: true,
        seeThrough: true,
      });
    }
    f.setColor(0.35, 0.28, 0.2);
    for (let [e, t] of [
      [-7.6, -10.9],
      [7.6, -10.9],
      [-2.6, -10.9],
    ]) {
      f.box(e, 1.8499999999999999, t, 0.12, 2.8, 0.12);
    }
    this.col(-7.6, -10.9, 0.15, 0.15, -0.55, 3.25, e);
    this.col(7.6, -10.9, 0.15, 0.15, -0.55, 3.25, e);
    this.col(-2.6, -10.9, 0.15, 0.15, -0.55, 3.25, e);
    if (n) {
      let e = a('charred');
      e.boxR(-6.9, 1.45, -10.75, 0.06, 1, 0.5, 0.2, {});
      e.boxR(-3.1, 1.55, -10.75, 0.06, 0.8, 0.4, -0.3, {});
    } else {
      let e = a('plain');
      for (let t = 0; t < 10; t++) {
        let n = t / 9;
        let r = Math.sin(n * Math.PI) * 0.75;
        e.setColor(t % 2 ? 0.75 : 0.55, t % 2 ? 0.62 : 0.4, t % 2 ? 0.5 : 0.35);
        e.box(-7.4 + n * 4.6, 1.95 - r, -10.6, 0.48, 0.03, 0.9);
      }
    }
    a('stone').setColor(0.9, 0.86, 0.78);
    a('stone').box(0, 0.35, -16.5, 22, 0.9, 0.5, {
      uvs: 0.5,
    });
    this.col(0, -16.5, 22, 0.5, -1, 0.75, e);
    a('stone').box(-5.5, 0.45, 11, 9, 1, 0.35, {
      uvs: 0.5,
    });
    a('stone').box(7.2, 0.45, 11, 5.6, 1, 0.35, {
      uvs: 0.5,
    });
    this.col(-5.5, 11, 9, 0.35, -1, 0.9, e);
    this.col(7.2, 11, 5.6, 0.35, -1, 0.9, e);
    a('stone').setColor(0.85, 0.82, 0.76);
    a('stone').box(2, 0.04, 8.3, 1.4, 0.08, 5.4, {
      uvs: 0.5,
    });
  }
  party() {
    let e = this.ctx;
    let t = 0.45;
    this.set('past', ['plain', 'trim', 'wood', 'bulb']);
    let n = e.g('plain', 'past');
    let r = e.g('trim', 'past');
    let i = e.g('wood', 'past');
    let a = e.g('bulb', 'past');
    i.setColor(0.72, 0.52, 0.32);
    i.box(4.6, 1.4, -7.9, 3, 0.08, 0.8, {
      uvs: 0.6,
    });
    i.box(4.6, 0.95, -7.55, 3, 0.9, 0.06, {
      uvs: 0.6,
    });
    for (let e of [-1.4, 1.4]) {
      i.box(4.6 + e, 0.9199999999999999, -7.9, 0.08, 0.94, 0.7);
    }
    this.col(4.6, -7.9, 3, 0.8, -0.55, 1.45, 'past', {
      noStand: true,
    });
    n.setColor(0.95, 0.96, 0.97);
    for (let [e, t] of [
      [3.5, 9],
      [3.75, 7],
      [3.6, 8],
    ]) {
      for (let r = 0; r < t; r++) {
        n.cylinder(e + (r % 2) * 0.002, 1.45 + r * 0.035, -8.05 + (t === 7 ? 0.14 : t === 8 ? -0.12 : 0), 0.05 + r * 0.0005, 0.12, 8, {
          top: r === t - 1,
        });
      }
    }
    let o = [
      [0.1, 0.35, 0.12],
      [0.45, 0.25, 0.08],
      [0.85, 0.85, 0.9],
      [0.1, 0.1, 0.12],
    ];
    for (let e = 0; e < 6; e++) {
      n.setColor(...o[e % 4]);
      n.cylinder(4.3 + e * 0.28, 1.45, -7.95, 0.045, 0.32, 6, {
        top: true,
      });
    }
    n.setColor(0.75, 0.12, 0.1);
    n.box(6.4, 0.7, -7.6, 0.7, 0.5, 0.45);
    r.setColor(0.06, 0.06, 0.07);
    r.box(-7.2, 1.05, -6.2, 0.55, 1.2, 0.5);
    this.col(-7.2, -6.2, 0.55, 0.5, -0.55, 1.65, 'past');
    this.spots.speaker = this.W3(-7.2, 1.45, -6.2);
    n.setColor(0.12, 0.12, 0.12);
    n.box(6.2, 0.9, -10.1, 0.6, 0.08, 0.6);
    n.box(6.2, 1.25, -10.38, 0.6, 0.7, 0.06);
    for (let e of [-0.25, 0.25]) {
      for (let t of [-0.25, 0.25]) {
        n.box(6.2 + e, 0.67, -10.1 + t, 0.04, 0.45, 0.04);
      }
    }
    i.setColor(0.7, 0.55, 0.38);
    i.box(7.2, 1.15, -9.4, 0.7, 0.05, 0.7);
    i.box(7.2, 0.8, -9.4, 0.06, 0.7, 0.06);
    n.setColor(0.8, 0.82, 0.85);
    n.box(7.1, 1.19, -9.5, 0.5, 0.02, 0.4);
    n.setColor(0.1, 0.1, 0.1);
    n.box(7.35, 1.21, -9.3, 0.06, 0.05, 0.18);
    this.col(6.2, -10.1, 0.65, 0.65, -0.55, 0.95, 'past', {
      noStand: true,
    });
    this.col(7.2, -9.4, 0.7, 0.7, -0.55, 1.17, 'past', {
      noStand: true,
    });
    a.setColor(5, 0.25, 0.3);
    a.box(7.6, 2.85, -10.9, 0.18, 0.18, 0.18);
    let s = this.W3(7.4, 2.75, -10.6);
    e.emitter(
      s.x,
      s.y,
      s.z,
      16719920,
      0.6,
      7,
      {
        past: 1,
        present: 0,
      },
      {
        tag: 'barber-red',
      },
    );
    this.spots.barberChair = this.W3(6.2, t, -10.1);
    this.spots.sparkPlug = this.W3(7, 1.21, -9.55);
    n.setColor(0.95, 0.95, 0.93);
    let c = rng(12);
    for (let e = 0; e < 7; e++) {
      let e = c.range(-8, 8);
      let t = c.range(-15.5, -12.2);
      let r = c() * 6;
      let i = [e, t];
      n.boxR(i[0], 0.45, i[1], 0.5, 0.05, 0.5, r, {});
      n.boxR(i[0] - Math.sin(r) * 0.24, 0.78, i[1] - Math.cos(r) * 0.24, 0.5, 0.6, 0.04, r, {});
    }
    let l = [
      [1.6, 0.85, 0.25],
      [1.5, 0.15, 0.3],
      [0.7, 0.25, 1.6],
      [1.4, 1, 0.35],
    ];
    let u = [
      [-7.6, -10.9, 2.9],
      [-6.5, -5.6, 2.8],
      [-2.6, -10.9, 2.9],
      [0, -5.6, 2.8],
      [2.6, -10.9, 2.6],
      [5, -5.6, 2.8],
      [7.6, -10.9, 2.9],
    ];
    for (let n = 0; n < u.length - 1; n++) {
      let i = u[n];
      let o = u[n + 1];
      for (let e = 0; e <= 8; e++) {
        let s = e / 8;
        let c = i[0] + (o[0] - i[0]) * s;
        let u = i[1] + (o[1] - i[1]) * s;
        let d = t + i[2] + (o[2] - i[2]) * s - Math.sin(s * Math.PI) * 0.45;
        let f = l[(n * 9 + e) % l.length];
        a.setColor(...f);
        a.box(c, d, u, 0.045, 0.06, 0.045);
        r.setColor(0.1, 0.1, 0.1);
        if (e < 8) {
          let n = i[0] + (o[0] - i[0]) * ((e + 1) / 8);
          let a = i[1] + (o[1] - i[1]) * ((e + 1) / 8);
          let s = t + i[2] + (o[2] - i[2]) * ((e + 1) / 8) - Math.sin(((e + 1) / 8) * Math.PI) * 0.45;
          let l = (c + n) / 2;
          let f = (u + a) / 2;
          let p = (d + s) / 2 + 0.05;
          r.boxR(l, p, f, 0.01, 0.01, Math.hypot(n - c, a - u, s - d), Math.atan2(n - c, a - u), {});
        }
      }
      let s = this.W3((i[0] + o[0]) / 2, 2.75, (i[1] + o[1]) / 2);
      if (n % 2 == 0) {
        e.emitter(
          s.x,
          s.y,
          s.z,
          n % 4 == 0 ? 16757626 : 13802239,
          0.5,
          8,
          {
            past: 1,
            present: 0,
          },
          {
            tag: 'string-lights',
          },
        );
      }
    }
    this.spots.yoavBar = this.W3(4.6, t, -7);
    this.spots.dolevDance = this.W3(0.5, t, -9.6);
    this.spots.omerBarber = this.W3(5.4, t, -10.5);
    this.spots.galEnter = this.W3(2, 0, 13.5);
    this.spots.gate = this.W3(2, 0, 11.5);
    this.spots.coffeeTable = this.W3(-3.2, 0.45, -2.2);
    this.spots.livingRoom = this.W3(-3, 0.06, -0.8);
    this.spots.frontDoor = this.W3(2, 0.06, 6.6);
    this.spots.deckCenter = this.W3(-0.5, t, -8);
    this.spots.wakeUp = this.W3(1.2, 0.06, -3);
    this.spots.yardView = this.W3(-1, 0, -14.5);
  }
  decor(e) {
    let t = this.ctx;
    let n = e === 'present';
    let r = (n) => t.g(n, e);
    let i = rng(n ? 314 : 313);
    this.set(e, ['trim', 'plain', 'wood', 'bulb', 'charred']);
    let a = r('trim');
    let o = r('plain');
    let s = r('wood');
    let c = r('bulb');
    let l = r('charred');
    let u = (e, t, n, r, i, a = 18) => {
      for (let o = 0; o < a; o++) {
        let s = (o / a) * Math.PI * 2;
        let c = ((o + 1) / a) * Math.PI * 2;
        e.tri([t, n, r], [t + Math.cos(s) * i, n + Math.sin(s) * i, r], [t + Math.cos(c) * i, n + Math.sin(c) * i, r]);
      }
    };
    let d = (e, t, n, r, i, a, o) => {
      let s = Math.sin(i);
      let c = Math.cos(i);
      let l = Math.cos(i);
      let u = -Math.sin(i);
      e.quad(
        [t - (l * o) / 2 - s * 0.02, n - (u * o) / 2 - c * 0.02, r],
        [t + (l * o) / 2 - s * 0.02, n + (u * o) / 2 - c * 0.02, r],
        [t + (l * o) / 2 + s * a, n + (u * o) / 2 + c * a, r],
        [t - (l * o) / 2 + s * a, n - (u * o) / 2 + c * a, r],
      );
    };
    {
      let e = 1.2;
      let t = n ? 1.3 : 2.15;
      let r = n ? l : a;
      r.setColor(...(n ? [0.35, 0.33, 0.32] : [0.12, 0.1, 0.09]));
      u(r, e, t, -5.385, 0.23);
      o.setColor(...(n ? [0.3, 0.27, 0.24] : [0.93, 0.91, 0.86]));
      u(o, e, t, -5.379, 0.2);
      a.setColor(0.05, 0.05, 0.05);
      for (let n = 0; n < 12; n++) {
        let r = (n / 12) * Math.PI * 2;
        d(a, e + Math.sin(r) * 0.165, t + Math.cos(r) * 0.165, -5.3759999999999994, r, n % 3 ? 0.012 : 0.025, n % 3 ? 0.008 : 0.014);
      }
      let i = ((11 + 58 / 60) / 12) * Math.PI * 2;
      let s = (58 / 60) * Math.PI * 2;
      let f = (7 / 60) * Math.PI * 2;
      d(a, e, t, -5.373, i, 0.1, 0.018);
      d(a, e, t, -5.3709999999999996, s, 0.15, 0.012);
      c.setColor(2.2, 0.25, 0.15);
      d(c, e, t, -5.369, f, 0.16, 0.005);
    }
    {
      let t = D / 2 - 0.29;
      let r = 0.32;
      if (n) {
        l.setColor(0.55, 0.53, 0.5);
        l.boxR(-3.4000000000000004 / 2, 0.18, 4.71, 2, 0.3, r, 0.25, {});
        for (let e = 0; e < 14; e++) {
          l.setColor(0.3 + i() * 0.2, 0.28, 0.26);
          l.boxR(i.range(-2.7, -0.7), 0.1, t - i.range(0.2, 1.4), i.range(0.12, 0.24), 0.04, i.range(0.16, 0.22), i() * 3, {});
        }
      } else {
        s.setColor(0.42, 0.3, 0.2);
        s.box(-2.68, 1, t, 0.04, 2, r);
        s.box(-0.72, 1, t, 0.04, 2, r);
        s.box(-3.4000000000000004 / 2, 1, 5.36, 2, 2, 0.02);
        for (let e of [0.04, 0.52, 1, 1.48, 1.98]) {
          s.box(-3.4000000000000004 / 2, e, t, 1.94, 0.03, r);
        }
        let e = [
          [0.55, 0.12, 0.1],
          [0.1, 0.22, 0.4],
          [0.85, 0.7, 0.3],
          [0.15, 0.35, 0.2],
          [0.9, 0.88, 0.82],
          [0.3, 0.15, 0.35],
          [0.75, 0.35, 0.15],
        ];
        for (let t of [0.055, 0.535, 1.015, 1.495]) {
          let n = -2.64;
          while (n < -0.82) {
            let r = i.range(0.03, 0.07);
            let a = i.range(0.22, 0.4);
            if (i() < 0.08) {
              n += i.range(0.1, 0.25);
              continue;
            }
            o.setColor(...i.pick(e));
            if (i() < 0.06) {
              o.boxR(n + 0.05, t + 0.04, 5.19, 0.24, 0.05, 0.18, Math.PI / 2, {});
            } else {
              o.box(n + r / 2, t + a / 2, 5.19, r, a, 0.22);
            }
            n += r + 0.004;
          }
        }
      }
      this.col(-3.4000000000000004 / 2, t, 2, 0.36, -1, n ? 0.4 : 2, e, {
        noStand: true,
      });
    }
    {
      let e = -6.4;
      let r = -0.85;
      if (n) {
        l.setColor(0.45, 0.45, 0.45);
        l.boxR(-5.9, 0.08, -0.6499999999999999, 1.4, 0.03, 0.03, 0.6, {});
        l.cylinder(-5.300000000000001, 0.06, -0.25, 0.17, 0.2, 10, {
          r2: 0.12,
        });
      } else {
        a.setColor(0.08, 0.08, 0.08);
        a.cylinder(e, 0.06, r, 0.15, 0.03, 14);
        a.cylinder(e, 0.09, r, 0.014, 1.45, 6, {
          top: false,
        });
        o.setColor(0.95, 0.86, 0.66);
        o.cylinder(e, 1.42, r, 0.2, 0.28, 16, {
          top: false,
          r2: 0.13,
        });
        c.setColor(3.2, 2.6, 1.6);
        c.cylinder(e, 1.45, r, 0.06, 0.08, 8);
        let n = this.W3(e, 1.5, r);
        t.emitter(
          n.x,
          n.y,
          n.z,
          16763274,
          0.3,
          6,
          {
            past: 1,
            present: 0,
          },
          {
            tag: 'yiftach-floorlamp',
          },
        );
      }
    }
    for (let [t, r] of [
      [-0.95, -5.05],
      [0.95, D / 2 - 0.45],
    ]) {
      o.setColor(...(n ? [0.25, 0.2, 0.17] : [0.68, 0.36, 0.22]));
      o.cylinder(t, 0.06, r, 0.17, 0.36, 12, {
        r2: 0.2,
      });
      if (n) {
        l.setColor(0.2, 0.2, 0.2);
        for (let e = 0; e < 4; e++) {
          l.boxR(t + i.range(-0.1, 0.1), 0.5, r + i.range(-0.1, 0.1), 0.015, 0.3, 0.015, i() * 3, {});
        }
      } else {
        for (let e = 0; e < 9; e++) {
          let n = (e / 9) * Math.PI * 2 + i() * 0.4;
          let a = i.range(0.35, 0.6);
          o.setColor(0.12 + i() * 0.08, 0.38 + i() * 0.15, 0.14);
          o.boxR(t + Math.sin(n) * 0.14, 0.55 + i() * 0.35, r + Math.cos(n) * 0.14, 0.09, a, 0.02, n, {});
        }
      }
      this.col(t, r, 0.4, 0.4, -1, 0.5, e, {
        noStand: true,
      });
    }
    let f = (e, t, r, i) => {
      let a = n ? l : o;
      a.setColor(...(n ? [0.18, 0.18, 0.18] : i));
      a.cylinder(e, t, r, 0.034, 0.19, 8);
      a.cylinder(e, t + 0.19, r, 0.034, 0.05, 8, {
        r2: 0.014,
      });
      a.cylinder(e, t + 0.24, r, 0.014, 0.05, 6);
    };
    let p = (e, t, r) => {
      if (!n) {
        o.setColor(0.85, 0.08, 0.08);
        o.cylinder(e, t, r, 0.03, 0.1, 10, {
          r2: 0.042,
          top: false,
        });
      }
    };
    let m = [
      [0.12, 0.3, 0.1],
      [0.35, 0.2, 0.08],
      [0.15, 0.25, 0.12],
      [0.75, 0.75, 0.7],
    ];
    let h = 0.43;
    f(-3.85, h, -2, m[0]);
    f(-3.72, h, -2.45, m[1]);
    f(-2.55, h, -2.42, m[2]);
    p(-2.62, h, -1.95);
    p(-3.95, h, -2.48);
    p(-2.5, h, -2.1);
    let g = 0.79;
    f(3.55, g, -1.65, m[3]);
    f(3.7, g, -1.2, m[0]);
    f(2.35, g, -1.75, m[1]);
    p(3.2, g, -1.75);
    p(2.5, g, -1.15);
    p(3.9, g, -1.5);
    if (!n) {
      o.setColor(0.86, 0.74, 0.55);
      o.box(2.75, 0.81, -1.3, 0.42, 0.04, 0.42);
      o.boxR(2.75, 0.99, -1.53, 0.42, 0.4, 0.015, 0, {});
      o.setColor(0.85, 0.55, 0.2);
      o.cylinder(2.75, 0.8300000000000001, -1.3, 0.17, 0.012, 14);
    }
    for (let e = 0; e < 6; e++) {
      f(6.45 + i.range(-0.2, 0.2), 0.945, -3.7 + e * 0.22, i.pick(m));
    }
    if (!n) {
      let e = [
        [0.95, 0.95, 0.95],
        [0.08, 0.08, 0.08],
        [0.95, 0.95, 0.95],
        [0.6, 0.12, 0.1],
      ];
      for (let t = 0; t < 4; t++) {
        o.setColor(...e[t]);
        let n = 3 + t * 0.32;
        let r = i.range(-0.3, 0.3);
        o.boxR(n, 0.11, D / 2 - 0.5, 0.1, 0.08, 0.27, r, {});
        o.boxR(n + 0.12, 0.11, D / 2 - 0.45, 0.1, 0.08, 0.27, r + 0.15, {});
      }
    }
    if (n) {
      l.setColor(0.3, 0.28, 0.27);
      l.box(-6.85, 1, -3, 0.04, 1.1, 0.3);
    } else {
      o.setColor(0.42, 0.12, 0.12);
      for (let e of [-2.98, -1.02]) {
        o.box(-6.85, 1.6, e, 0.05, 1.95, 0.45);
      }
      a.setColor(0.6, 0.55, 0.45);
      a.box(-6.86, 2.6, -2, 0.03, 0.03, 2.6);
    }
  }
  wallPhotos(e) {
    let t = this.ctx;
    for (let [n, r, i, a, o] of [
      [4, -4.25, 1.75, 0.62, 0.78],
      [6, 0.35, 1.65, 0.5, 0.64],
    ]) {
      let s = e.polaroids[n] || e.polaroids[0];
      if (s) {
        for (let e of ['past', 'present']) {
          let n = e === 'present';
          let c = new THREE.Mesh(
            new THREE.PlaneGeometry(a, o),
            new THREE.MeshStandardMaterial({
              map: s,
              roughness: 0.5,
              color: n ? 2760216 : 16777215,
            }),
          );
          if (n) {
            c.position.copy(this.W3(-6.25, 0.1, r + 0.3));
            c.rotation.set(-Math.PI / 2, 0, this.rot + 0.5 + r * 0.1);
          } else {
            this.set(e, ['trim']);
            let n = t.g('trim', e);
            n.setColor(0.1, 0.08, 0.06);
            n.box(-6.87, i, r, 0.04, o + 0.08, a + 0.08);
            c.position.copy(this.W3(-6.845, i, r));
            c.rotation.y = this.rot + Math.PI / 2;
          }
          t.addMesh(c, e);
        }
      }
    }
  }
  fridge(e) {
    let t = this.ctx;
    for (let e of ['past', 'present']) {
      this.set(e, ['trim', 'charred']);
      let n = e === 'past' ? t.g('trim', e) : t.g('charred', e);
      n.setColor(...(e === 'past' ? [0.78, 0.8, 0.82] : [0.6, 0.6, 0.6]));
      n.box(6.25, 0.95, 2.1, 0.9, 1.9, 0.85);
      this.col(6.25, 2.1, 0.9, 0.85, -1, 1.9, e);
    }
    let n = e.polaroids;
    let r = [
      [0.35, 1.45, 1.8],
      [0.75, 1.5, 2.15],
      [1.15, 1.42, 1.85],
      [1.55, 1.48, 2.3],
      [0.55, 1.05, 2.4],
      [0.95, 1, 1.95],
      [1.35, 1.06, 2.25],
    ];
    this.photoMeshes = [];
    n.slice(0, r.length).forEach((e, n) => {
      let [, i, a] = r[n];
      for (let r of ['past', 'present']) {
        let o = new THREE.Mesh(
          new THREE.PlaneGeometry(0.22, 0.27),
          new THREE.MeshStandardMaterial({
            map: e,
            roughness: 0.6,
            color: r === 'past' ? 16777215 : 3811872,
          }),
        );
        let s = this.W3(5.79, i, a);
        o.position.copy(s);
        o.rotation.y = this.rot - Math.PI / 2;
        o.rotation.z = (n % 2 ? 1 : -1) * 0.06 + (r === 'present' ? 0.3 : 0);
        t.addMesh(o, r);
        if (r === 'past') {
          this.photoMeshes.push(o);
        }
      }
    });
    this.spots.fridge = this.W3(5.2, 0.06, 2.1);
  }
  explosion() {
    let e = this.W3(-3.2, 1.3, -2.2);
    this.fireGroup = new THREE.Group();
    this.fireGroup.name = 'frozen-fireball';
    let t = new Fireball(3.2, 4);
    t.mesh.position.copy(e);
    this.fireGroup.add(t.mesh);
    this.fireballs = [t];
    for (let [e, t, n, r, i, a] of [
      [-3, 1.3, -6.5, 1.8, 0.95, 1.3],
      [-7.6, 1.6, -2, 1.4, 0.9, 1],
      [-4, 1.6, 6.2, 1.2, 0.8, 1],
      [-3, 4.6, -2, 1.9, 1.3, 1.6],
    ]) {
      let o = new Fireball(r, 3);
      o.mesh.position.copy(this.W3(e, t, n));
      o.mesh.scale.set(a, i, a);
      o.frozenTime = 2 + e;
      this.fireGroup.add(o.mesh);
      this.fireballs.push(o);
    }
    this.debris = new Debris(e, 240, 21);
    this.fireGroup.add(this.debris.mesh);
    this.fireLight = new THREE.PointLight(16747066, 0, 40, 1.4);
    this.fireLight.position.copy(e).add(new THREE.Vector3(0, 1.5, 0));
    this.fireGroup.add(this.fireLight);
    this.fireCenter = e;
    this.fireCollider = this.ctx.colliders.circle(e.x, e.z, 2.2, this.y - 1, this.y + 6, {
      era: 'past',
      tag: 'fireball',
      enabled: false,
    });
  }
  setFrozenExplosion(e, t = 0.35) {
    this.fireGroup.visible = e;
    this.fireCollider.enabled = e;
    this.fireLight.intensity = e ? 34 : 0;
    for (let e of this.fireballs) {
      e.frozen = true;
    }
    this.fireballs[0].mesh.scale.setScalar(0.62);
    let n = [
      [1.3, 0.95, 1.3],
      [1, 0.9, 1],
      [1, 0.8, 1],
      [1.6, 1.3, 1.6],
    ];
    this.fireballs.slice(1).forEach((e, t) => e.mesh.scale.set(...n[t]));
    this.debris.setProgress(t);
  }
  animateExplosion(e) {
    this.fireGroup.visible = true;
    let t = Math.min(1, e / 1.2);
    for (let e of this.fireballs) {
      e.frozen = false;
    }
    this.fireballs.forEach((e, n) => {
      let r = n === 0 ? 0.1 + t * 1.1 : Math.max(0, (t - 0.2) * 1.3);
      e.mesh.scale.setScalar(r * (n === 0 ? 1 : 1.2));
    });
    this.debris.setProgress(Math.min(1, e / 2.5));
    this.fireLight.intensity = Math.min(1, e * 3) * 150;
  }
  update(e) {
    for (let t of this.fireballs) {
      t.update(e);
    }
  }
}
