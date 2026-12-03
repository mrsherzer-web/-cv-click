export class Colliders {
  constructor(e = 8) {
    this.cell = e;
    this.cells = new Map();
    this.list = [];
    this.era = 'past';
    this._stamp = 0;
  }
  _key(e, t) {
    return e * 65536 + t;
  }
  add(e) {
    let t = {
      era: 'both',
      y0: -1000,
      y1: 1000,
      enabled: true,
      rot: 0,
      ...e,
    };
    if (t.type === 'box') {
      t.cos = Math.cos(t.rot);
      t.sin = Math.sin(t.rot);
      t.br = Math.hypot(t.hx, t.hz);
    } else {
      t.type = 'circle';
      t.br = t.r;
    }
    t._mark = 0;
    this.list.push(t);
    let n = this.cell;
    let r = Math.floor((t.x - t.br) / n);
    let i = Math.floor((t.x + t.br) / n);
    let a = Math.floor((t.z - t.br) / n);
    let o = Math.floor((t.z + t.br) / n);
    for (let e = a; e <= o; e++) {
      for (let n = r; n <= i; n++) {
        let r = this._key(n, e);
        let i = this.cells.get(r);
        if (!i) {
          this.cells.set(r, (i = []));
        }
        i.push(t);
      }
    }
    return t;
  }
  box(e, t, n, r, i, a, o, s = {}) {
    return this.add({
      type: 'box',
      x: e,
      z: t,
      hx: n,
      hz: r,
      rot: i,
      y0: a,
      y1: o,
      ...s,
    });
  }
  circle(e, t, n, r, i, a = {}) {
    return this.add({
      type: 'circle',
      x: e,
      z: t,
      r: n,
      y0: r,
      y1: i,
      ...a,
    });
  }
  active(e) {
    return e.enabled && (e.era === 'both' || e.era === this.era);
  }
  query(e, t, n, r) {
    let i = this.cell;
    let a = ++this._stamp;
    let o = Math.floor((e - n) / i);
    let s = Math.floor((e + n) / i);
    let c = Math.floor((t - n) / i);
    let l = Math.floor((t + n) / i);
    for (let e = c; e <= l; e++) {
      for (let t = o; t <= s; t++) {
        let n = this.cells.get(this._key(t, e));
        if (n) {
          for (let e = 0; e < n.length; e++) {
            let t = n[e];
            if (t._mark !== a && ((t._mark = a), this.active(t) && r(t) === false)) {
              return;
            }
          }
        }
      }
    }
  }
  resolve(e, t, n, r, i, a = 3) {
    let o = e;
    let s = t;
    let c = false;
    for (let e = 0; e < a; e++) {
      let e = false;
      this.query(o, s, n + 0.5, (t) => {
        if (!(t.y1 <= r) && !(t.y0 >= i)) {
          if (t.type === 'circle') {
            let r = o - t.x;
            let i = s - t.z;
            let a = Math.hypot(r, i);
            let l = t.r + n;
            if (a < l) {
              let t = a > 0.000001 ? (l - a) / a : 0;
              o += r * t + (a < 0.000001 ? l : 0);
              s += i * t;
              e = c = true;
            }
          } else {
            let r = o - t.x;
            let i = s - t.z;
            let a = r * t.cos - i * t.sin;
            let l = r * t.sin + i * t.cos;
            let u = Math.max(-t.hx, Math.min(t.hx, a));
            let d = Math.max(-t.hz, Math.min(t.hz, l));
            let f = a - u;
            let p = l - d;
            let m = Math.hypot(f, p);
            let h = 0;
            let g = 0;
            if (m > 0.000001) {
              if (m < n) {
                h = (f / m) * (n - m);
                g = (p / m) * (n - m);
              }
            } else {
              let e = t.hx - a;
              let r = a + t.hx;
              let i = t.hz - l;
              let o = l + t.hz;
              let s = Math.min(e, r, i, o);
              if (s === e) {
                h = e + n;
              } else if (s === r) {
                h = -(r + n);
              } else {
                g = s === i ? i + n : -(o + n);
              }
            }
            if (h || g) {
              o += h * t.cos + g * t.sin;
              s += -h * t.sin + g * t.cos;
              e = c = true;
            }
          }
        }
      });
      if (!e) {
        break;
      }
    }
    return {
      x: o,
      z: s,
      hit: c,
    };
  }
  groundAt(e, t, n, r) {
    let i = -Infinity;
    this.query(e, t, n + 0.1, (a) => {
      if (!a.noStand && !(a.y1 > r) && !(a.y1 <= i)) {
        if (this._overlaps(a, e, t, n * 0.6)) {
          i = a.y1;
        }
      }
    });
    return i;
  }
  _overlaps(e, t, n, r) {
    if (e.type === 'circle') {
      return Math.hypot(t - e.x, n - e.z) < e.r + r;
    }
    let i = t - e.x;
    let a = n - e.z;
    let o = i * e.cos - a * e.sin;
    let s = i * e.sin + a * e.cos;
    return Math.abs(o) < e.hx + r && Math.abs(s) < e.hz + r;
  }
  pointInside(e, t, n) {
    let r = null;
    this.query(e, t, 0.1, (i) => {
      if (!(n < i.y0) && !(n > i.y1) && this._overlaps(i, e, t, 0)) {
        r = i;
        return false;
      }
    });
    return r;
  }
  raycast(e, t, n, r, i, a, o = null) {
    let s = Math.hypot(n, r) || 1;
    n /= s;
    r /= s;
    let c = i;
    let l = Math.ceil(i / this.cell) + 1;
    let u = ++this._stamp;
    for (let s = 0; s <= l; s++) {
      let l = Math.min(i, s * this.cell);
      if (l > c + this.cell) {
        break;
      }
      let d = e + n * l;
      let f = t + r * l;
      let p = Math.floor(d / this.cell);
      let m = Math.floor(f / this.cell);
      for (let i = m - 1; i <= m + 1; i++) {
        for (let s = p - 1; s <= p + 1; s++) {
          let l = this.cells.get(this._key(s, i));
          if (l) {
            for (let i of l) {
              if (i._mark === u || ((i._mark = u), i === o || !this.active(i) || i.seeThrough || a < i.y0 || a > i.y1)) {
                continue;
              }
              let s = this._rayHit(i, e, t, n, r);
              if (s >= 0 && s < c) {
                c = s;
              }
            }
          }
        }
      }
    }
    return c;
  }
  _rayHit(e, t, n, r, i) {
    if (e.type === 'circle') {
      let a = t - e.x;
      let o = n - e.z;
      let s = a * r + o * i;
      let c = a * a + o * o - e.r * e.r;
      let l = s * s - c;
      if (l < 0) {
        return -1;
      }
      let u = -s - Math.sqrt(l);
      if (u >= 0) {
        return u;
      } else if (c < 0) {
        return 0;
      } else {
        return -1;
      }
    }
    let a = t - e.x;
    let o = n - e.z;
    let s = a * e.cos - o * e.sin;
    let c = a * e.sin + o * e.cos;
    let l = r * e.cos - i * e.sin;
    let u = r * e.sin + i * e.cos;
    let d = -Infinity;
    let f = Infinity;
    if (Math.abs(l) < 1e-9) {
      if (s < -e.hx || s > e.hx) {
        return -1;
      }
    } else {
      let t = (-e.hx - s) / l;
      let n = (e.hx - s) / l;
      if (t > n) {
        [t, n] = [n, t];
      }
      d = Math.max(d, t);
      f = Math.min(f, n);
    }
    if (Math.abs(u) < 1e-9) {
      if (c < -e.hz || c > e.hz) {
        return -1;
      }
    } else {
      let t = (-e.hz - c) / u;
      let n = (e.hz - c) / u;
      if (t > n) {
        [t, n] = [n, t];
      }
      d = Math.max(d, t);
      f = Math.min(f, n);
    }
    if (f < Math.max(d, 0)) {
      return -1;
    } else if (d >= 0) {
      return d;
    } else {
      return 0;
    }
  }
  lineOfSight(e, t, n, r, i) {
    let a = Math.hypot(n - e, r - t);
    return a < 0.01 || this.raycast(e, t, n - e, r - t, a, i) >= a - 0.05;
  }
}
