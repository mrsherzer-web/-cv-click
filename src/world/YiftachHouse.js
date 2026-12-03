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
    this.rot = Math.atan2(n.face[0], n.face[1]), this.x = n.x, this.z = n.z, this.y = e.hm.smoothAt(n.x, n.z) + .15, this.frame = {
      x: this.x,
      z: this.z,
      rot: this.rot,
      y: this.y
    }, this.spots = {}, this.interactables = [], this.stringLights = [], this.castTextures = t, this.build("past"), this.build("present"), this.party(), this.fridge(t), this.wallPhotos(t), this.explosion();
  }
  L(e, t) {
    return BuildCtx.local(this.x, this.z, this.rot, e, t);
  }
  W3(e, t, n) {
    let [r, i] = this.L(e, n);
    return new THREE.Vector3(r, this.y + t, i);
  }
  set(e, t) {
    for (let n of t) this.ctx.g(n, e).setTransform(this.x, this.y, this.z, this.rot);
  }
  col(e, t, n, r, i, a, o, s = {}) {
    return this.ctx.boxLocal(this.frame, e, t, n, r, i, a, {
      era: o,
      ...s
    });
  }
  wall(e, t, n, r, i, a, o, s = [], {
    collide: c = !0,
    jag: l = 0,
    R: u = null
  } = {}) {
    let d = this.ctx.g(t, e),
      f = .22,
      p = s.slice().sort((e, t) => e.a0 - t.a0),
      m = [],
      h = i;
    for (let e of p) e.a0 > h && m.push([h, e.a0, 0, o]), e.y0 > 0 && m.push([e.a0, e.a1, 0, e.y0]), e.y1 < o && m.push([e.a0, e.a1, e.y1, o]), h = Math.max(h, e.a1);
    h < a && m.push([h, a, 0, o]);
    for (let [t, i, a, s] of m) {
      let p = s;
      if (l && u && s >= o - .01) {
        let e = Math.max(1, Math.round((i - t) / .9));
        for (let s = 0; s < e; s++) {
          let c = t + (i - t) * s / e,
            p = t + (i - t) * (s + 1) / e,
            m = Math.max(a + .2, o - u() * l);
          this._wallBox(d, n, r, c, p, a, m, f);
        }
      } else this._wallBox(d, n, r, t, i, a, p, f);
      if (c && a < .5) {
        let a = (t + i) / 2,
          o = i - t;
        n === "x" ? this.col(a, r, o, f, -1, Math.max(s, 1.2), e, {
          tag: "wall"
        }) : this.col(r, a, f, o, -1, Math.max(s, 1.2), e, {
          tag: "wall"
        });
      }
    }
  }
  _wallBox(e, t, n, r, i, a, o, s) {
    i - r < .01 || o - a < .01 || (t === "x" ? e.box((r + i) / 2, (a + o) / 2, n, i - r, o - a, s, {
      uvs: .5
    }) : e.box(n, (a + o) / 2, (r + i) / 2, s, o - a, i - r, {
      uvs: .5
    }));
  }
  build(e) {
    let t = this.ctx,
      n = e === "present",
      r = rng(n ? 99 : 98),
      i = n ? "charred" : "plaster";
    this.set(e, ["plaster", "charred", "stone", "concrete", "roof", "wood", "trim", "plain", "window", "bulb", "dark"]);
    let a = n => t.g(n, e);
    this.col(0, 0, 13.7, 10.7, -2, .06, e, {
      tag: "floor",
      seeThrough: !0
    }), a("stone").setColor(.82, .78, .7), a("stone").box(0, -1.4, 0, 14.3, 3, 11.3, {
      top: !1
    }), a(n ? "charred" : "wood").setColor(n ? .5 : .95, n ? .48 : .9, n ? .46 : .85), a(n ? "charred" : "wood").box(0, .03, 0, 13.8, .06, 10.8, {
      uvs: .7
    });
    let o = [.96, .93, .86];
    a(i).setColor(...(n ? [.9, .9, .9] : o));
    let s = n ? 1.3 : 0,
      c = [{
        a0: 1.5,
        a1: 2.5,
        y0: 0,
        y1: 2.2
      }, {
        a0: -4.7,
        a1: -3.3,
        y0: .9,
        y1: 2.3
      }, {
        a0: 4.4,
        a1: 5.6,
        y0: 1,
        y1: 2.2
      }],
      l = n ? [{
        a0: -5.6,
        a1: -.6,
        y0: 0,
        y1: 2.6
      }, {
        a0: 3.9,
        a1: 5.1,
        y0: 1,
        y1: 2.2
      }] : [{
        a0: -4.6,
        a1: -1.4,
        y0: 0,
        y1: 2.35
      }, {
        a0: 3.9,
        a1: 5.1,
        y0: 1,
        y1: 2.2
      }];
    if (this.wall(e, i, "x", D / 2, -7, W / 2, FH, c, {
      jag: s,
      R: r
    }), this.wall(e, i, "x", -11 / 2, -7, W / 2, FH, l, {
      jag: s,
      R: r
    }), this.wall(e, i, "z", -7, -11 / 2, D / 2, FH, [{
      a0: -2.7,
      a1: -1.3,
      y0: .9,
      y1: 2.3
    }], {
      jag: s,
      R: r
    }), this.wall(e, i, "z", W / 2, -11 / 2, D / 2, FH, [{
      a0: -3.2,
      a1: -1.8,
      y0: 1,
      y1: 2.2
    }], {
      jag: s,
      R: r
    }), n) {
      let n = a("charred");
      n.setColor(.85, .85, .85), n.box(-6.89, 3.9, 1.5, .22, 1.8 + r() * .6, 6, {
        uvs: .5
      }), n.box(W / 2 - .11, 3.6, -1, .22, 1.2, 7, {
        uvs: .5
      }), n.box(2, 3.4, D / 2 - .11, 7, .8, .22, {
        uvs: .5
      }), n.quad([-6.8, .25, -4.8], [-1.6, .4, -4.4], [-1.2, 2.8, .6], [-6.6, 2.9, .8]), n.quad([-1.6, .25, -4.4], [-6.8, .1, -4.8], [-6.6, 2.7, .8], [-1.2, 2.6, .6]), n.box(3.2, 3.05, 1.5, 7.5, .22, 7.5, {
        uvs: .5
      }), this.col(3.2, 1.5, 7.5, 7.5, 2.94, 3.2, e, {
        noStand: !1
      });
      for (let e = 0; e < 7; e++) {
        let t = -6 + e * 2;
        r() < .35 ? n.boxR(t, 1.4 + r() * 1.2, r.range(-3, 3), .22, .22, 7.5, r.range(-.4, .4), {}) : n.box(t, 5.7 - r() * 1.5, 0, .22, .24, D - r() * 3, {});
      }
      n.boxR(-2, .9, -1, .25, .25, 6.5, .7), n.boxR(1.5, .5, 2.5, .22, .22, 5, -.3), n.box(-4, .25, -4.3, 3.2, .5, .8), n.box(-5.9, .2, -2.8, .8, .4, 2.2), n.boxR(-3.2, .12, -2.2, 1.6, .06, .9, .3), n.box(6.45, .4, -2, .9, .8, 6), n.box(4.4, .4, -4.95, 3.2, .8, .9), this.col(6.45, -2, .9, 6, -1, .85, e), this.col(-4, -3.2, 5.6, 3.2, -1, 1.6, e, {
        noStand: !0,
        tag: "slab"
      }), this.col(4.4, -4.95, 3.2, .9, -1, .85, e), this.col(-4, -4.3, 3.2, .8, -1, .5, e), this.col(-2, -1, .5, 6.5, -1, 1.2, e, {
        yaw: .7,
        noStand: !0
      });
      for (let e = 0; e < 26; e++) {
        let e = r.range(-6.5, 6.5),
          t = r.range(-5, 5);
        n.setColor(.7 + r() * .3, .7, .7), n.boxR(e, .1, t, r.range(.3, 1.2), r.range(.08, .35), r.range(.3, 1.2), r() * 3, {});
      }
      for (let e = 0; e < 5; e++) n.box(-6.3, .15 + e * .29, 4.8 - e * .32, 1.1, .07, .32);
      this.col(-6.3, 4.1, 1.2, 1.7, -1, 1.4, e, {
        noStand: !0
      }), a("plain").setColor(.16, .155, .15), a("plain").box(0, .075, 0, 13.5, .02, 10.5), this.smoulder = [[-4, .4, -4], [-2, 1, -1], [5, .6, -2], [-6, .4, 2], [1, .3, 3], [-1.5, 3.2, -4.5]].map(e => this.W3(...e)), t.emitter(...this.W3(-3, 1, -2).toArray(), 0xff6a2a, .85, 12, {
        past: 0,
        present: 1
      }, {
        flicker: 1,
        tag: "yiftach-embers"
      }), t.emitter(...this.W3(3.5, .6, -.5).toArray(), 0xff7a30, .45, 8, {
        past: 0,
        present: 1
      }, {
        flicker: 1,
        tag: "yiftach-embers2"
      });
    } else {
      let n = a("plaster");
      n.setColor(...o), n.box(0, 3.1, 0, W, .2, D), n.box(0, 4.7, D / 2 - .11, W, 3, .22, {
        uvs: .5
      }), n.box(0, 4.7, -5.39, W, 3, .22, {
        uvs: .5
      }), n.box(-6.89, 4.7, 0, .22, 3, 10.56, {
        uvs: .5
      }), n.box(W / 2 - .11, 4.7, 0, .22, 3, 10.56, {
        uvs: .5
      });
      let r = a("window"),
        i = [[.01, .01], [.49, .01], [.49, .49], [.01, .49]],
        s = [[.01, .51], [.49, .51], [.49, .99], [.01, .99]];
      for (let [e, t] of [[-4.5, 1], [-.5, 0], [3.8, 1]]) r.setExtra(0, t), r.quad([e - .7, 4.2, 5.53], [e + .7, 4.2, 5.53], [e + .7, 5.6, 5.53], [e - .7, 5.6, 5.53], ...(t ? i : s)), r.quad([e + .7, 4.2, -11 / 2 - .03], [e - .7, 4.2, -11 / 2 - .03], [e - .7, 5.6, -11 / 2 - .03], [e + .7, 5.6, -11 / 2 - .03], ...i);
      let c = a("roof");
      c.setColor(1, 1, 1);
      let l = 15.1,
        u = 12.1,
        d = 6.25,
        f = -15.1 / 2,
        p = l / 2,
        m = -12.1 / 2,
        h = u / 2,
        g = [-1.5, 9.85, 0],
        _ = [p - u / 2, 9.85, 0];
      c.quad([f, d, h], [p, d, h], _, g, [0, 0], [l * .36, 0], [(l - u / 2) * .36, 2.2], [u * .18, 2.2]), c.quad([p, d, m], [f, d, m], g, _, [0, 0], [l * .36, 0], [(l - u / 2) * .36, 2.2], [u * .18, 2.2]), c.tri([f, d, m], [f, d, h], g, [0, 0], [u * .36, 0], [u * .18, 2.2]), c.tri([p, d, h], [p, d, m], _, [0, 0], [u * .36, 0], [u * .18, 2.2]), a("concrete").setColor(.7, .68, .64), a("concrete").quad([f, d, m], [p, d, m], [p, d, h], [f, d, h]), this.col(0, 0, W, D, 3.1, 10, e, {
        tag: "upper"
      }), a("plaster").quad([-7, 2.99, -11 / 2], [W / 2, 2.99, -11 / 2], [W / 2, 2.99, D / 2], [-7, 2.99, D / 2], [-14 / 4, -11 / 4], [W / 4, -11 / 4], [W / 4, D / 4], [-14 / 4, D / 4]);
      let v = a("window");
      v.setExtra(0, 1), v.quad([-4.7, .9, 5.62], [-3.3, .9, 5.62], [-3.3, 2.3, 5.62], [-4.7, 2.3, 5.62], [.51, .01], [.99, .01], [.99, .49], [.51, .49]), v.quad([5.6, 1, 5.62], [4.4, 1, 5.62], [4.4, 2.2, 5.62], [5.6, 2.2, 5.62], [.51, .01], [.99, .01], [.99, .49], [.51, .49]);
      let y = a("wood"),
        b = a("trim"),
        x = a("plain");
      x.setColor(.32, .36, .42), x.box(-4, .35, -4.4, 3.6, .7, .9), x.box(-5.9, .35, -2.8, .9, .7, 2.6), x.setColor(.36, .4, .46), x.box(-4, .85, -4.85, 3.6, .6, .2), this.col(-4, -4.4, 3.6, .9, -1, .7, e), this.col(-5.9, -2.8, .9, 2.6, -1, .7, e), y.setColor(.6, .45, .3), y.box(-3.2, .4, -2.2, 1.6, .06, .9);
      for (let e of [-.7, .7]) for (let t of [-.38, .38]) y.box(-3.2 + e, .2, -2.2 + t, .05, .4, .05);
      this.col(-3.2, -2.2, 1.6, .9, -1, .45, e, {
        noStand: !0
      }), b.setColor(.05, .05, .06), b.box(-1.3, 1.4, -.5, .06, .75, 1.3), y.setColor(.4, .3, .22), y.box(-1.2, .35, -.5, .45, .7, 1.8), this.col(-1.2, -.5, .45, 1.8, -1, 1.8, e), x.setColor(.55, .2, .18), x.box(-3.4, .07, -2.4, 3.2, .02, 2.4), x.setColor(.9, .88, .84), x.box(6.45, .45, -2, .9, .9, 6), x.box(4.4, .45, -4.95, 3.2, .9, .9), b.setColor(.25, .25, .26), b.box(6.45, .92, -2, .95, .05, 6.05), b.box(4.4, .92, -4.95, 3.25, .05, .95), this.col(6.45, -2, .9, 6, -1, .95, e), this.col(4.4, -4.95, 3.2, .9, -1, .95, e), y.setColor(.7, .55, .38), y.box(3, .76, -1.4, 1.8, .06, 1);
      for (let e of [-.8, .8]) for (let t of [-.42, .42]) y.box(3 + e, .38, -1.4 + t, .06, .76, .06);
      this.col(3, -1.4, 1.8, 1, -1, .8, e, {
        noStand: !0
      }), y.setColor(.62, .48, .34);
      for (let e = 0; e < 10; e++) y.box(-6.3, .15 + e * .29, 4.8 - e * .32, 1.1, .06, .32);
      this.col(-6.3, 3.3, 1.2, 3.4, -1, 2.9, e, {
        noStand: !0
      });
      let S = a("bulb");
      S.setColor(3.2, 2.7, 1.9), S.box(-3.2, 2.85, -2.2, .5, .06, .5, {
        top: !1,
        bottom: !0,
        front: !1,
        back: !1,
        left: !1,
        right: !1
      }), S.box(4, 2.85, -2, .5, .06, .5, {
        top: !1,
        bottom: !0,
        front: !1,
        back: !1,
        left: !1,
        right: !1
      });
      let C = this.W3(-3.2, 2.6, -2.2),
        w = this.W3(4, 2.6, -2);
      t.emitter(C.x, C.y, C.z, 0xffd8a6, .7, 10, {
        past: 1,
        present: 0
      }, {
        tag: "yiftach-living"
      }), t.emitter(w.x, w.y, w.z, 0xfff0d8, .6, 9, {
        past: 1,
        present: 0
      }, {
        tag: "yiftach-kitchen"
      }), b.setColor(.24, .17, .12), b.boxR(1.55, 1.1, D / 2 - .45, .06, 2.2, .95, 0);
    }
    this.decor(e);
    let u = .45,
      d = a(n ? "charred" : "wood");
    if (d.setColor(n ? .8 : .85, n ? .8 : .72, n ? .8 : .58), n) for (let e = 0; e < 9; e++) e !== 3 && e !== 6 && d.box(-8 + e * 2 + 1, .39, -8.3, 1.9, .1, 5.6, {
      uvs: .6
    });else d.box(0, .39, -8.3, 16, .12, 5.6, {
      uvs: .6
    });
    a("stone").setColor(.75, .72, .66), a("stone").box(0, u / 2 - .4, -8.3, 16, 1.25, 5.4, {
      top: !1
    }), this.col(0, -8.3, 16, 5.6, -1, u, e, {
      tag: "deck"
    });
    for (let t = 0; t < 2; t++) d.box(5, .27 - t * .15, -11.35 - t * .35, 2.4, .08, .35), this.col(5, -11.35 - t * .35, 2.4, .36, -1, .31 - t * .15, e, {
      tag: "step",
      seeThrough: !0
    });
    let f = a("trim");
    f.setColor(.2, .2, .2);
    for (let t of [-8, 8]) f.box(t, .95, -8.3, .05, 1, 5.6), this.col(t, -8.3, .1, 5.6, -.55, 1.45, e, {
      noStand: !0,
      seeThrough: !0
    });
    f.setColor(.35, .28, .2);
    for (let [e, t] of [[-7.6, -10.9], [7.6, -10.9], [-2.6, -10.9]]) f.box(e, 1.8499999999999999, t, .12, 2.8, .12);
    if (this.col(-7.6, -10.9, .15, .15, -.55, 3.25, e), this.col(7.6, -10.9, .15, .15, -.55, 3.25, e), this.col(-2.6, -10.9, .15, .15, -.55, 3.25, e), n) {
      let e = a("charred");
      e.boxR(-6.9, 1.45, -10.75, .06, 1, .5, .2, {}), e.boxR(-3.1, 1.55, -10.75, .06, .8, .4, -.3, {});
    } else {
      let e = a("plain");
      for (let t = 0; t < 10; t++) {
        let n = t / 9,
          r = Math.sin(n * Math.PI) * .75;
        e.setColor(t % 2 ? .75 : .55, t % 2 ? .62 : .4, t % 2 ? .5 : .35), e.box(-7.4 + n * 4.6, 1.95 - r, -10.6, .48, .03, .9);
      }
    }
    a("stone").setColor(.9, .86, .78), a("stone").box(0, .35, -16.5, 22, .9, .5, {
      uvs: .5
    }), this.col(0, -16.5, 22, .5, -1, .75, e), a("stone").box(-5.5, .45, 11, 9, 1, .35, {
      uvs: .5
    }), a("stone").box(7.2, .45, 11, 5.6, 1, .35, {
      uvs: .5
    }), this.col(-5.5, 11, 9, .35, -1, .9, e), this.col(7.2, 11, 5.6, .35, -1, .9, e), a("stone").setColor(.85, .82, .76), a("stone").box(2, .04, 8.3, 1.4, .08, 5.4, {
      uvs: .5
    });
  }
  party() {
    let e = this.ctx,
      t = .45;
    this.set("past", ["plain", "trim", "wood", "bulb"]);
    let n = e.g("plain", "past"),
      r = e.g("trim", "past"),
      i = e.g("wood", "past"),
      a = e.g("bulb", "past");
    i.setColor(.72, .52, .32), i.box(4.6, 1.4, -7.9, 3, .08, .8, {
      uvs: .6
    }), i.box(4.6, .95, -7.55, 3, .9, .06, {
      uvs: .6
    });
    for (let e of [-1.4, 1.4]) i.box(4.6 + e, .9199999999999999, -7.9, .08, .94, .7);
    this.col(4.6, -7.9, 3, .8, -.55, 1.45, "past", {
      noStand: !0
    }), n.setColor(.95, .96, .97);
    for (let [e, t] of [[3.5, 9], [3.75, 7], [3.6, 8]]) for (let r = 0; r < t; r++) n.cylinder(e + r % 2 * .002, 1.45 + r * .035, -8.05 + (t === 7 ? .14 : t === 8 ? -.12 : 0), .05 + r * 5e-4, .12, 8, {
      top: r === t - 1
    });
    let o = [[.1, .35, .12], [.45, .25, .08], [.85, .85, .9], [.1, .1, .12]];
    for (let e = 0; e < 6; e++) n.setColor(...o[e % 4]), n.cylinder(4.3 + e * .28, 1.45, -7.95, .045, .32, 6, {
      top: !0
    });
    n.setColor(.75, .12, .1), n.box(6.4, .7, -7.6, .7, .5, .45), r.setColor(.06, .06, .07), r.box(-7.2, 1.05, -6.2, .55, 1.2, .5), this.col(-7.2, -6.2, .55, .5, -.55, 1.65, "past"), this.spots.speaker = this.W3(-7.2, 1.45, -6.2), n.setColor(.12, .12, .12), n.box(6.2, .9, -10.1, .6, .08, .6), n.box(6.2, 1.25, -10.38, .6, .7, .06);
    for (let e of [-.25, .25]) for (let t of [-.25, .25]) n.box(6.2 + e, .67, -10.1 + t, .04, .45, .04);
    i.setColor(.7, .55, .38), i.box(7.2, 1.15, -9.4, .7, .05, .7), i.box(7.2, .8, -9.4, .06, .7, .06), n.setColor(.8, .82, .85), n.box(7.1, 1.19, -9.5, .5, .02, .4), n.setColor(.1, .1, .1), n.box(7.35, 1.21, -9.3, .06, .05, .18), this.col(6.2, -10.1, .65, .65, -.55, .95, "past", {
      noStand: !0
    }), this.col(7.2, -9.4, .7, .7, -.55, 1.17, "past", {
      noStand: !0
    }), a.setColor(5, .25, .3), a.box(7.6, 2.85, -10.9, .18, .18, .18);
    let s = this.W3(7.4, 2.75, -10.6);
    e.emitter(s.x, s.y, s.z, 0xff2030, .6, 7, {
      past: 1,
      present: 0
    }, {
      tag: "barber-red"
    }), this.spots.barberChair = this.W3(6.2, t, -10.1), this.spots.sparkPlug = this.W3(7, 1.21, -9.55), n.setColor(.95, .95, .93);
    let c = rng(12);
    for (let e = 0; e < 7; e++) {
      let e = c.range(-8, 8),
        t = c.range(-15.5, -12.2),
        r = c() * 6,
        i = [e, t];
      n.boxR(i[0], .45, i[1], .5, .05, .5, r, {}), n.boxR(i[0] - Math.sin(r) * .24, .78, i[1] - Math.cos(r) * .24, .5, .6, .04, r, {});
    }
    let l = [[1.6, .85, .25], [1.5, .15, .3], [.7, .25, 1.6], [1.4, 1, .35]],
      u = [[-7.6, -10.9, 2.9], [-6.5, -5.6, 2.8], [-2.6, -10.9, 2.9], [0, -5.6, 2.8], [2.6, -10.9, 2.6], [5, -5.6, 2.8], [7.6, -10.9, 2.9]];
    for (let n = 0; n < u.length - 1; n++) {
      let i = u[n],
        o = u[n + 1];
      for (let e = 0; e <= 8; e++) {
        let s = e / 8,
          c = i[0] + (o[0] - i[0]) * s,
          u = i[1] + (o[1] - i[1]) * s,
          d = t + i[2] + (o[2] - i[2]) * s - Math.sin(s * Math.PI) * .45,
          f = l[(n * 9 + e) % l.length];
        if (a.setColor(...f), a.box(c, d, u, .045, .06, .045), r.setColor(.1, .1, .1), e < 8) {
          let n = i[0] + (o[0] - i[0]) * ((e + 1) / 8),
            a = i[1] + (o[1] - i[1]) * ((e + 1) / 8),
            s = t + i[2] + (o[2] - i[2]) * ((e + 1) / 8) - Math.sin((e + 1) / 8 * Math.PI) * .45,
            l = (c + n) / 2,
            f = (u + a) / 2,
            p = (d + s) / 2 + .05;
          r.boxR(l, p, f, .01, .01, Math.hypot(n - c, a - u, s - d), Math.atan2(n - c, a - u), {});
        }
      }
      let s = this.W3((i[0] + o[0]) / 2, 2.75, (i[1] + o[1]) / 2);
      n % 2 == 0 && e.emitter(s.x, s.y, s.z, n % 4 == 0 ? 0xffb37a : 0xd29aff, .5, 8, {
        past: 1,
        present: 0
      }, {
        tag: "string-lights"
      });
    }
    this.spots.yoavBar = this.W3(4.6, t, -7), this.spots.dolevDance = this.W3(.5, t, -9.6), this.spots.omerBarber = this.W3(5.4, t, -10.5), this.spots.galEnter = this.W3(2, 0, 13.5), this.spots.gate = this.W3(2, 0, 11.5), this.spots.coffeeTable = this.W3(-3.2, .45, -2.2), this.spots.livingRoom = this.W3(-3, .06, -.8), this.spots.frontDoor = this.W3(2, .06, 6.6), this.spots.deckCenter = this.W3(-.5, t, -8), this.spots.wakeUp = this.W3(1.2, .06, -3), this.spots.yardView = this.W3(-1, 0, -14.5);
  }
  decor(e) {
    let t = this.ctx,
      n = e === "present",
      r = n => t.g(n, e),
      i = rng(n ? 314 : 313);
    this.set(e, ["trim", "plain", "wood", "bulb", "charred"]);
    let a = r("trim"),
      o = r("plain"),
      s = r("wood"),
      c = r("bulb"),
      l = r("charred"),
      u = (e, t, n, r, i, a = 18) => {
        for (let o = 0; o < a; o++) {
          let s = o / a * Math.PI * 2,
            c = (o + 1) / a * Math.PI * 2;
          e.tri([t, n, r], [t + Math.cos(s) * i, n + Math.sin(s) * i, r], [t + Math.cos(c) * i, n + Math.sin(c) * i, r]);
        }
      },
      d = (e, t, n, r, i, a, o) => {
        let s = Math.sin(i),
          c = Math.cos(i),
          l = Math.cos(i),
          u = -Math.sin(i);
        e.quad([t - l * o / 2 - s * .02, n - u * o / 2 - c * .02, r], [t + l * o / 2 - s * .02, n + u * o / 2 - c * .02, r], [t + l * o / 2 + s * a, n + u * o / 2 + c * a, r], [t - l * o / 2 + s * a, n - u * o / 2 + c * a, r]);
      };
    {
      let e = 1.2,
        t = n ? 1.3 : 2.15,
        r = n ? l : a;
      r.setColor(...(n ? [.35, .33, .32] : [.12, .1, .09])), u(r, e, t, -5.385, .23), o.setColor(...(n ? [.3, .27, .24] : [.93, .91, .86])), u(o, e, t, -5.379, .2), a.setColor(.05, .05, .05);
      for (let n = 0; n < 12; n++) {
        let r = n / 12 * Math.PI * 2;
        d(a, e + Math.sin(r) * .165, t + Math.cos(r) * .165, -5.3759999999999994, r, n % 3 ? .012 : .025, n % 3 ? .008 : .014);
      }
      let i = (11 + 58 / 60) / 12 * Math.PI * 2,
        s = 58 / 60 * Math.PI * 2,
        f = 7 / 60 * Math.PI * 2;
      d(a, e, t, -5.373, i, .1, .018), d(a, e, t, -5.3709999999999996, s, .15, .012), c.setColor(2.2, .25, .15), d(c, e, t, -5.369, f, .16, .005);
    }
    {
      let t = D / 2 - .29,
        r = .32;
      if (n) {
        l.setColor(.55, .53, .5), l.boxR(-3.4000000000000004 / 2, .18, 4.71, 2, .3, r, .25, {});
        for (let e = 0; e < 14; e++) l.setColor(.3 + i() * .2, .28, .26), l.boxR(i.range(-2.7, -.7), .1, t - i.range(.2, 1.4), i.range(.12, .24), .04, i.range(.16, .22), i() * 3, {});
      } else {
        s.setColor(.42, .3, .2), s.box(-2.68, 1, t, .04, 2, r), s.box(-.72, 1, t, .04, 2, r), s.box(-3.4000000000000004 / 2, 1, 5.36, 2, 2, .02);
        for (let e of [.04, .52, 1, 1.48, 1.98]) s.box(-3.4000000000000004 / 2, e, t, 1.94, .03, r);
        let e = [[.55, .12, .1], [.1, .22, .4], [.85, .7, .3], [.15, .35, .2], [.9, .88, .82], [.3, .15, .35], [.75, .35, .15]];
        for (let t of [.055, .535, 1.015, 1.495]) {
          let n = -2.64;
          for (; n < -.82;) {
            let r = i.range(.03, .07),
              a = i.range(.22, .4);
            if (i() < .08) {
              n += i.range(.1, .25);
              continue;
            }
            o.setColor(...i.pick(e)), i() < .06 ? o.boxR(n + .05, t + .04, 5.19, .24, .05, .18, Math.PI / 2, {}) : o.box(n + r / 2, t + a / 2, 5.19, r, a, .22), n += r + .004;
          }
        }
      }
      this.col(-3.4000000000000004 / 2, t, 2, .36, -1, n ? .4 : 2, e, {
        noStand: !0
      });
    }
    {
      let e = -6.4,
        r = -.85;
      if (n) l.setColor(.45, .45, .45), l.boxR(-5.9, .08, -.6499999999999999, 1.4, .03, .03, .6, {}), l.cylinder(-5.300000000000001, .06, -.25, .17, .2, 10, {
        r2: .12
      });else {
        a.setColor(.08, .08, .08), a.cylinder(e, .06, r, .15, .03, 14), a.cylinder(e, .09, r, .014, 1.45, 6, {
          top: !1
        }), o.setColor(.95, .86, .66), o.cylinder(e, 1.42, r, .2, .28, 16, {
          top: !1,
          r2: .13
        }), c.setColor(3.2, 2.6, 1.6), c.cylinder(e, 1.45, r, .06, .08, 8);
        let n = this.W3(e, 1.5, r);
        t.emitter(n.x, n.y, n.z, 0xffc98a, .3, 6, {
          past: 1,
          present: 0
        }, {
          tag: "yiftach-floorlamp"
        });
      }
    }
    for (let [t, r] of [[-.95, -5.05], [.95, D / 2 - .45]]) {
      if (o.setColor(...(n ? [.25, .2, .17] : [.68, .36, .22])), o.cylinder(t, .06, r, .17, .36, 12, {
        r2: .2
      }), n) {
        l.setColor(.2, .2, .2);
        for (let e = 0; e < 4; e++) l.boxR(t + i.range(-.1, .1), .5, r + i.range(-.1, .1), .015, .3, .015, i() * 3, {});
      } else for (let e = 0; e < 9; e++) {
        let n = e / 9 * Math.PI * 2 + i() * .4,
          a = i.range(.35, .6);
        o.setColor(.12 + i() * .08, .38 + i() * .15, .14), o.boxR(t + Math.sin(n) * .14, .55 + i() * .35, r + Math.cos(n) * .14, .09, a, .02, n, {});
      }
      this.col(t, r, .4, .4, -1, .5, e, {
        noStand: !0
      });
    }
    let f = (e, t, r, i) => {
        let a = n ? l : o;
        a.setColor(...(n ? [.18, .18, .18] : i)), a.cylinder(e, t, r, .034, .19, 8), a.cylinder(e, t + .19, r, .034, .05, 8, {
          r2: .014
        }), a.cylinder(e, t + .24, r, .014, .05, 6);
      },
      p = (e, t, r) => {
        n || (o.setColor(.85, .08, .08), o.cylinder(e, t, r, .03, .1, 10, {
          r2: .042,
          top: !1
        }));
      },
      m = [[.12, .3, .1], [.35, .2, .08], [.15, .25, .12], [.75, .75, .7]],
      h = .43;
    f(-3.85, h, -2, m[0]), f(-3.72, h, -2.45, m[1]), f(-2.55, h, -2.42, m[2]), p(-2.62, h, -1.95), p(-3.95, h, -2.48), p(-2.5, h, -2.1);
    let g = .79;
    f(3.55, g, -1.65, m[3]), f(3.7, g, -1.2, m[0]), f(2.35, g, -1.75, m[1]), p(3.2, g, -1.75), p(2.5, g, -1.15), p(3.9, g, -1.5), n || (o.setColor(.86, .74, .55), o.box(2.75, .81, -1.3, .42, .04, .42), o.boxR(2.75, .99, -1.53, .42, .4, .015, 0, {}), o.setColor(.85, .55, .2), o.cylinder(2.75, .8300000000000001, -1.3, .17, .012, 14));
    for (let e = 0; e < 6; e++) f(6.45 + i.range(-.2, .2), .945, -3.7 + e * .22, i.pick(m));
    if (!n) {
      let e = [[.95, .95, .95], [.08, .08, .08], [.95, .95, .95], [.6, .12, .1]];
      for (let t = 0; t < 4; t++) {
        o.setColor(...e[t]);
        let n = 3 + t * .32,
          r = i.range(-.3, .3);
        o.boxR(n, .11, D / 2 - .5, .1, .08, .27, r, {}), o.boxR(n + .12, .11, D / 2 - .45, .1, .08, .27, r + .15, {});
      }
    }
    if (n) l.setColor(.3, .28, .27), l.box(-6.85, 1, -3, .04, 1.1, .3);else {
      o.setColor(.42, .12, .12);
      for (let e of [-2.98, -1.02]) o.box(-6.85, 1.6, e, .05, 1.95, .45);
      a.setColor(.6, .55, .45), a.box(-6.86, 2.6, -2, .03, .03, 2.6);
    }
  }
  wallPhotos(e) {
    let t = this.ctx;
    for (let [n, r, i, a, o] of [[4, -4.25, 1.75, .62, .78], [6, .35, 1.65, .5, .64]]) {
      let s = e.polaroids[n] || e.polaroids[0];
      if (s) for (let e of ["past", "present"]) {
        let n = e === "present",
          c = new THREE.Mesh(new THREE.PlaneGeometry(a, o), new THREE.MeshStandardMaterial({
            map: s,
            roughness: .5,
            color: n ? 0x2a1e18 : 0xffffff
          }));
        if (n) c.position.copy(this.W3(-6.25, .1, r + .3)), c.rotation.set(-Math.PI / 2, 0, this.rot + .5 + r * .1);else {
          this.set(e, ["trim"]);
          let n = t.g("trim", e);
          n.setColor(.1, .08, .06), n.box(-6.87, i, r, .04, o + .08, a + .08), c.position.copy(this.W3(-6.845, i, r)), c.rotation.y = this.rot + Math.PI / 2;
        }
        t.addMesh(c, e);
      }
    }
  }
  fridge(e) {
    let t = this.ctx;
    for (let e of ["past", "present"]) {
      this.set(e, ["trim", "charred"]);
      let n = e === "past" ? t.g("trim", e) : t.g("charred", e);
      n.setColor(...(e === "past" ? [.78, .8, .82] : [.6, .6, .6])), n.box(6.25, .95, 2.1, .9, 1.9, .85), this.col(6.25, 2.1, .9, .85, -1, 1.9, e);
    }
    let n = e.polaroids,
      r = [[.35, 1.45, 1.8], [.75, 1.5, 2.15], [1.15, 1.42, 1.85], [1.55, 1.48, 2.3], [.55, 1.05, 2.4], [.95, 1, 1.95], [1.35, 1.06, 2.25]];
    this.photoMeshes = [], n.slice(0, r.length).forEach((e, n) => {
      let [, i, a] = r[n];
      for (let r of ["past", "present"]) {
        let o = new THREE.Mesh(new THREE.PlaneGeometry(.22, .27), new THREE.MeshStandardMaterial({
            map: e,
            roughness: .6,
            color: r === "past" ? 0xffffff : 0x3a2a20
          })),
          s = this.W3(5.79, i, a);
        o.position.copy(s), o.rotation.y = this.rot - Math.PI / 2, o.rotation.z = (n % 2 ? 1 : -1) * .06 + (r === "present" ? .3 : 0), t.addMesh(o, r), r === "past" && this.photoMeshes.push(o);
      }
    }), this.spots.fridge = this.W3(5.2, .06, 2.1);
  }
  explosion() {
    let e = this.W3(-3.2, 1.3, -2.2);
    this.fireGroup = new THREE.Group(), this.fireGroup.name = "frozen-fireball";
    let t = new Fireball(3.2, 4);
    t.mesh.position.copy(e), this.fireGroup.add(t.mesh), this.fireballs = [t];
    for (let [e, t, n, r, i, a] of [[-3, 1.3, -6.5, 1.8, .95, 1.3], [-7.6, 1.6, -2, 1.4, .9, 1], [-4, 1.6, 6.2, 1.2, .8, 1], [-3, 4.6, -2, 1.9, 1.3, 1.6]]) {
      let o = new Fireball(r, 3);
      o.mesh.position.copy(this.W3(e, t, n)), o.mesh.scale.set(a, i, a), o.frozenTime = 2 + e, this.fireGroup.add(o.mesh), this.fireballs.push(o);
    }
    this.debris = new Debris(e, 240, 21), this.fireGroup.add(this.debris.mesh), this.fireLight = new THREE.PointLight(0xff8a3a, 0, 40, 1.4), this.fireLight.position.copy(e).add(new THREE.Vector3(0, 1.5, 0)), this.fireGroup.add(this.fireLight), this.fireCenter = e, this.fireCollider = this.ctx.colliders.circle(e.x, e.z, 2.2, this.y - 1, this.y + 6, {
      era: "past",
      tag: "fireball",
      enabled: !1
    });
  }
  setFrozenExplosion(e, t = .35) {
    this.fireGroup.visible = e, this.fireCollider.enabled = e, this.fireLight.intensity = e ? 34 : 0;
    for (let e of this.fireballs) e.frozen = !0;
    this.fireballs[0].mesh.scale.setScalar(.62);
    let n = [[1.3, .95, 1.3], [1, .9, 1], [1, .8, 1], [1.6, 1.3, 1.6]];
    this.fireballs.slice(1).forEach((e, t) => e.mesh.scale.set(...n[t])), this.debris.setProgress(t);
  }
  animateExplosion(e) {
    this.fireGroup.visible = !0;
    let t = Math.min(1, e / 1.2);
    for (let e of this.fireballs) e.frozen = !1;
    this.fireballs.forEach((e, n) => {
      let r = n === 0 ? .1 + t * 1.1 : Math.max(0, (t - .2) * 1.3);
      e.mesh.scale.setScalar(r * (n === 0 ? 1 : 1.2));
    }), this.debris.setProgress(Math.min(1, e / 2.5)), this.fireLight.intensity = 150 * Math.min(1, e * 3);
  }
  update(e) {
    for (let t of this.fireballs) t.update(e);
  }
}
