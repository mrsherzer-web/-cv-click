

export class Colliders {
  constructor(e = 8) {
    this.cell = e, this.cells = new Map(), this.list = [], this.era = "past", this._stamp = 0;
  }
  _key(e, t) {
    return e * 65536 + t;
  }
  add(e) {
    let t = {
      era: "both",
      y0: -1e3,
      y1: 1e3,
      enabled: !0,
      rot: 0,
      ...e
    };
    t.type === "box" ? (t.cos = Math.cos(t.rot), t.sin = Math.sin(t.rot), t.br = Math.hypot(t.hx, t.hz)) : (t.type = "circle", t.br = t.r), t._mark = 0, this.list.push(t);
    let n = this.cell,
      r = Math.floor((t.x - t.br) / n),
      i = Math.floor((t.x + t.br) / n),
      a = Math.floor((t.z - t.br) / n),
      o = Math.floor((t.z + t.br) / n);
    for (let e = a; e <= o; e++) for (let n = r; n <= i; n++) {
      let r = this._key(n, e),
        i = this.cells.get(r);
      i || this.cells.set(r, i = []), i.push(t);
    }
    return t;
  }
  box(e, t, n, r, i, a, o, s = {}) {
    return this.add({
      type: "box",
      x: e,
      z: t,
      hx: n,
      hz: r,
      rot: i,
      y0: a,
      y1: o,
      ...s
    });
  }
  circle(e, t, n, r, i, a = {}) {
    return this.add({
      type: "circle",
      x: e,
      z: t,
      r: n,
      y0: r,
      y1: i,
      ...a
    });
  }
  active(e) {
    return e.enabled && (e.era === "both" || e.era === this.era);
  }
  query(e, t, n, r) {
    let i = this.cell,
      a = ++this._stamp,
      o = Math.floor((e - n) / i),
      s = Math.floor((e + n) / i),
      c = Math.floor((t - n) / i),
      l = Math.floor((t + n) / i);
    for (let e = c; e <= l; e++) for (let t = o; t <= s; t++) {
      let n = this.cells.get(this._key(t, e));
      if (n) for (let e = 0; e < n.length; e++) {
        let t = n[e];
        if (t._mark !== a && (t._mark = a, this.active(t) && r(t) === !1)) return;
      }
    }
  }
  resolve(e, t, n, r, i, a = 3) {
    let o = e,
      s = t,
      c = !1;
    for (let e = 0; e < a; e++) {
      let e = !1;
      if (this.query(o, s, n + .5, t => {
        if (!(t.y1 <= r || t.y0 >= i)) {
          if (t.type === "circle") {
            let r = o - t.x,
              i = s - t.z,
              a = Math.hypot(r, i),
              l = t.r + n;
            if (a < l) {
              let t = a > 1e-6 ? (l - a) / a : 0;
              o += r * t + (a < 1e-6 ? l : 0), s += i * t, e = c = !0;
            }
          } else {
            let r = o - t.x,
              i = s - t.z,
              a = r * t.cos - i * t.sin,
              l = r * t.sin + i * t.cos,
              u = Math.max(-t.hx, Math.min(t.hx, a)),
              d = Math.max(-t.hz, Math.min(t.hz, l)),
              f = a - u,
              p = l - d,
              m = Math.hypot(f, p),
              h = 0,
              g = 0;
            if (m > 1e-6) m < n && (h = f / m * (n - m), g = p / m * (n - m));else {
              let e = t.hx - a,
                r = a + t.hx,
                i = t.hz - l,
                o = l + t.hz,
                s = Math.min(e, r, i, o);
              s === e ? h = e + n : s === r ? h = -(r + n) : g = s === i ? i + n : -(o + n);
            }
            (h || g) && (o += h * t.cos + g * t.sin, s += -h * t.sin + g * t.cos, e = c = !0);
          }
        }
      }), !e) break;
    }
    return {
      x: o,
      z: s,
      hit: c
    };
  }
  groundAt(e, t, n, r) {
    let i = -1 / 0;
    return this.query(e, t, n + .1, a => {
      a.noStand || a.y1 > r || a.y1 <= i || this._overlaps(a, e, t, n * .6) && (i = a.y1);
    }), i;
  }
  _overlaps(e, t, n, r) {
    if (e.type === "circle") return Math.hypot(t - e.x, n - e.z) < e.r + r;
    let i = t - e.x,
      a = n - e.z,
      o = i * e.cos - a * e.sin,
      s = i * e.sin + a * e.cos;
    return Math.abs(o) < e.hx + r && Math.abs(s) < e.hz + r;
  }
  pointInside(e, t, n) {
    let r = null;
    return this.query(e, t, .1, i => {
      if (!(n < i.y0 || n > i.y1) && this._overlaps(i, e, t, 0)) return r = i, !1;
    }), r;
  }
  raycast(e, t, n, r, i, a, o = null) {
    let s = Math.hypot(n, r) || 1;
    n /= s, r /= s;
    let c = i,
      l = Math.ceil(i / this.cell) + 1,
      u = ++this._stamp;
    for (let s = 0; s <= l; s++) {
      let l = Math.min(i, s * this.cell);
      if (l > c + this.cell) break;
      let d = e + n * l,
        f = t + r * l,
        p = Math.floor(d / this.cell),
        m = Math.floor(f / this.cell);
      for (let i = m - 1; i <= m + 1; i++) for (let s = p - 1; s <= p + 1; s++) {
        let l = this.cells.get(this._key(s, i));
        if (l) for (let i of l) {
          if (i._mark === u || (i._mark = u, i === o || !this.active(i) || i.seeThrough || a < i.y0 || a > i.y1)) continue;
          let s = this._rayHit(i, e, t, n, r);
          s >= 0 && s < c && (c = s);
        }
      }
    }
    return c;
  }
  _rayHit(e, t, n, r, i) {
    if (e.type === "circle") {
      let a = t - e.x,
        o = n - e.z,
        s = a * r + o * i,
        c = a * a + o * o - e.r * e.r,
        l = s * s - c;
      if (l < 0) return -1;
      let u = -s - Math.sqrt(l);
      return u >= 0 ? u : c < 0 ? 0 : -1;
    }
    let a = t - e.x,
      o = n - e.z,
      s = a * e.cos - o * e.sin,
      c = a * e.sin + o * e.cos,
      l = r * e.cos - i * e.sin,
      u = r * e.sin + i * e.cos,
      d = -1 / 0,
      f = 1 / 0;
    if (Math.abs(l) < 1e-9) {
      if (s < -e.hx || s > e.hx) return -1;
    } else {
      let t = (-e.hx - s) / l,
        n = (e.hx - s) / l;
      t > n && ([t, n] = [n, t]), d = Math.max(d, t), f = Math.min(f, n);
    }
    if (Math.abs(u) < 1e-9) {
      if (c < -e.hz || c > e.hz) return -1;
    } else {
      let t = (-e.hz - c) / u,
        n = (e.hz - c) / u;
      t > n && ([t, n] = [n, t]), d = Math.max(d, t), f = Math.min(f, n);
    }
    return f < Math.max(d, 0) ? -1 : d >= 0 ? d : 0;
  }
  lineOfSight(e, t, n, r, i) {
    let a = Math.hypot(n - e, r - t);
    return a < .01 || this.raycast(e, t, n - e, r - t, a, i) >= a - .05;
  }
}
