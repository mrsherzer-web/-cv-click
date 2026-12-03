import { STREETS, PLACES } from '../world/Layout.js';
export class NavGraph {
  constructor(e) {
    this.world = e;
    this.nodes = [];
    this.cell = 12;
    this.grid = new Map();
    let t = (e, t) => {
      let n = {
        id: this.nodes.length,
        x: e,
        z: t,
        nb: [],
      };
      this.nodes.push(n);
      let r = this.key(e, t);
      if (!this.grid.has(r)) {
        this.grid.set(r, []);
      }
      this.grid.get(r).push(n);
      return n;
    };
    let n = (e, t) => {
      if (e === t || e.nb.includes(t)) {
        return;
      }
      let n = Math.hypot(e.x - t.x, e.z - t.z);
      e.nb.push(t);
      t.nb.push(e);
      e.d = e.d || new Map();
      t.d = t.d || new Map();
      e.d.set(t.id, n);
      t.d.set(e.id, n);
    };
    this.streetNodes = [];
    for (let e of STREETS) {
      let r = e.dense.filter((e, t) => t % 3 == 0);
      if (e.closed) {
        r.push(e.dense[0]);
      }
      let i = null;
      let a = [];
      for (let [e, o] of r) {
        let r = t(e, o);
        if (i) {
          n(i, r);
        }
        i = r;
        a.push(r);
      }
      this.streetNodes.push(a);
    }
    for (let e of this.nodes) {
      this.near(e.x, e.z, 9, (t) => {
        if (t !== e && !e.nb.includes(t)) {
          n(e, t);
        }
      });
    }
    let r = [
      [PLACES.lookout.x, PLACES.lookout.z],
      [PLACES.stoneCircle.x + 7, PLACES.stoneCircle.z - 2],
      [PLACES.fenceGap.x, PLACES.fenceGap.z],
      [PLACES.ruins.x + 6, PLACES.ruins.z - 9],
      [PLACES.shed.x, PLACES.shed.z + 7],
      [PLACES.yiftach.x, PLACES.yiftach.z - 14],
      [PLACES.playground.x, PLACES.playground.z],
      [PLACES.court.x, PLACES.court.z],
      [PLACES.waterTower.x, PLACES.waterTower.z + 7],
    ];
    let i = null;
    for (let [e, a] of r) {
      let r = t(e, a);
      let o = this.nearest(e, a, (e) => e !== r && e.id < this.nodes.length - 1);
      if (o) {
        n(r, o);
      }
      if (i && Math.hypot(i.x - e, i.z - a) < 30) {
        n(i, r);
      }
      i = r;
    }
    let a = this.nodes.length;
    n(this.nodes[a - 9], this.nodes[a - 8]);
    n(this.nodes[a - 8], this.nodes[a - 7]);
    n(this.nodes[a - 7], this.nodes[a - 6]);
  }
  key(e, t) {
    return `${Math.floor(e / this.cell)},${Math.floor(t / this.cell)}`;
  }
  near(e, t, n, r) {
    let i = this.cell;
    let a = Math.floor((e - n) / i);
    let o = Math.floor((e + n) / i);
    let s = Math.floor((t - n) / i);
    let c = Math.floor((t + n) / i);
    for (let i = a; i <= o; i++) {
      for (let a = s; a <= c; a++) {
        let o = this.grid.get(`${i},${a}`);
        if (o) {
          for (let i of o) {
            if (Math.hypot(i.x - e, i.z - t) <= n) {
              r(i);
            }
          }
        }
      }
    }
  }
  nearest(e, t, n = null) {
    let r = null;
    let i = Infinity;
    for (let a = 12; a <= 200 && !r; a *= 2) {
      this.near(e, t, a, (a) => {
        if (n && !n(a)) {
          return;
        }
        let o = Math.hypot(a.x - e, a.z - t);
        if (o < i) {
          i = o;
          r = a;
        }
      });
    }
    return r;
  }
  path(e, t, n, r) {
    let i = this.nearest(e, t);
    let a = this.nearest(n, r);
    if (!i || !a) {
      return [];
    }
    if (i === a) {
      return [
        {
          x: n,
          z: r,
        },
      ];
    }
    let o = new Map([[i.id, i]]);
    let s = new Map([[i.id, 0]]);
    let c = new Map([[i.id, Math.hypot(i.x - a.x, i.z - a.z)]]);
    let l = new Map();
    let u = 0;
    while (o.size && u++ < 4000) {
      let e = null;
      let t = Infinity;
      for (let n of o.values()) {
        let r = c.get(n.id);
        if (r < t) {
          t = r;
          e = n;
        }
      }
      if (e === a) {
        break;
      }
      o.delete(e.id);
      for (let t of e.nb) {
        let n = s.get(e.id) + e.d.get(t.id);
        if (n < (s.get(t.id) ?? Infinity)) {
          l.set(t.id, e);
          s.set(t.id, n);
          c.set(t.id, n + Math.hypot(t.x - a.x, t.z - a.z));
          o.set(t.id, t);
        }
      }
    }
    let d = [];
    let f = a;
    while (f && f !== i) {
      d.push({
        x: f.x,
        z: f.z,
      });
      f = l.get(f.id);
    }
    d.reverse();
    d.push({
      x: n,
      z: r,
    });
    return d;
  }
  randomNodeAround(e, t, n, r, i = Math.random) {
    let a = [];
    this.near(e, t, r, (r) => {
      if (Math.hypot(r.x - e, r.z - t) >= n) {
        a.push(r);
      }
    });
    if (a.length) {
      return a[Math.floor(i() * a.length)];
    } else {
      return null;
    }
  }
}
