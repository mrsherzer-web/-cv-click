import * as THREE from 'three';

export class GeoBuilder {
  constructor({
    extra: e = []
  } = {}) {
    this.pos = [], this.nrm = [], this.uv = [], this.col = [], this.extra = e.map(e => ({
      ...e,
      data: []
    })), this.extraVals = e.map(e => e.size === 1 ? 0 : Array(e.size).fill(0)), this.color = [1, 1, 1], this.setTransform(0, 0, 0, 0);
  }
  setTransform(e, t, n, r = 0) {
    return this.tx = e, this.ty = t, this.tz = n, this.c = Math.cos(r), this.s = Math.sin(r), this;
  }
  setColor(e, t, n) {
    if (e instanceof THREE.Color) this.color = [e.r, e.g, e.b];else if (typeof e == "number" && t === void 0) {
      let t = new THREE.Color(e);
      this.color = [t.r, t.g, t.b];
    } else this.color = [e, t, n];
    return this;
  }
  setExtra(e, t) {
    return this.extraVals[e] = t, this;
  }
  w(e, t, n) {
    return [this.tx + e * this.c + n * this.s, this.ty + t, this.tz - e * this.s + n * this.c];
  }
  _push(e, t, n) {
    this.pos.push(e[0], e[1], e[2]), this.nrm.push(t[0], t[1], t[2]), this.uv.push(n[0], n[1]), this.col.push(this.color[0], this.color[1], this.color[2]);
    for (let e = 0; e < this.extra.length; e++) {
      let t = this.extraVals[e];
      this.extra[e].size === 1 ? this.extra[e].data.push(t) : this.extra[e].data.push(...t);
    }
  }
  tri(e, t, n, r = [0, 0], i = [1, 0], a = [0, 1]) {
    let o = this.w(...e),
      s = this.w(...t),
      c = this.w(...n),
      l = s[0] - o[0],
      u = s[1] - o[1],
      d = s[2] - o[2],
      f = c[0] - o[0],
      p = c[1] - o[1],
      m = c[2] - o[2],
      h = u * m - d * p,
      g = d * f - l * m,
      _ = l * p - u * f,
      v = Math.hypot(h, g, _) || 1;
    h /= v, g /= v, _ /= v;
    let y = [h, g, _];
    this._push(o, y, r), this._push(s, y, i), this._push(c, y, a);
  }
  quad(e, t, n, r, i = [0, 0], a = [1, 0], o = [1, 1], s = [0, 1]) {
    this.tri(e, t, n, i, a, o), this.tri(e, n, r, i, o, s);
  }
  box(e, t, n, r, i, a, {
    uvs: o = .5,
    top: s = !0,
    bottom: c = !1,
    front: l = !0,
    back: u = !0,
    left: d = !0,
    right: f = !0,
    uo: p = 0,
    vo: m = 0
  } = {}) {
    let h = e - r / 2,
      g = e + r / 2,
      _ = t - i / 2,
      v = t + i / 2,
      y = n - a / 2,
      b = n + a / 2,
      x = e => e * o;
    l && this.quad([h, _, b], [g, _, b], [g, v, b], [h, v, b], [x(h) + p, x(_) + m], [x(g) + p, x(_) + m], [x(g) + p, x(v) + m], [x(h) + p, x(v) + m]), u && this.quad([g, _, y], [h, _, y], [h, v, y], [g, v, y], [x(-g) + p, x(_) + m], [x(-h) + p, x(_) + m], [x(-h) + p, x(v) + m], [x(-g) + p, x(v) + m]), f && this.quad([g, _, b], [g, _, y], [g, v, y], [g, v, b], [x(-b) + p, x(_) + m], [x(-y) + p, x(_) + m], [x(-y) + p, x(v) + m], [x(-b) + p, x(v) + m]), d && this.quad([h, _, y], [h, _, b], [h, v, b], [h, v, y], [x(y) + p, x(_) + m], [x(b) + p, x(_) + m], [x(b) + p, x(v) + m], [x(y) + p, x(v) + m]), s && this.quad([h, v, b], [g, v, b], [g, v, y], [h, v, y], [x(h), x(-b)], [x(g), x(-b)], [x(g), x(-y)], [x(h), x(-y)]), c && this.quad([h, _, y], [g, _, y], [g, _, b], [h, _, b], [x(h), x(y)], [x(g), x(y)], [x(g), x(b)], [x(h), x(b)]);
  }
  boxR(e, t, n, r, i, a, o, s) {
    let c = [this.tx, this.ty, this.tz, this.c, this.s],
      [l, u, d] = this.w(e, t, n),
      f = Math.atan2(this.s, this.c);
    this.setTransform(l, u, d, f + o), this.box(0, 0, 0, r, i, a, s), [this.tx, this.ty, this.tz, this.c, this.s] = c;
  }
  cylinder(e, t, n, r, i, a = 10, {
    top: o = !0,
    bottom: s = !1,
    uvs: c = .5,
    r2: l = r
  } = {}) {
    for (let u = 0; u < a; u++) {
      let d = u / a * Math.PI * 2,
        f = (u + 1) / a * Math.PI * 2,
        p = [e + Math.cos(d) * r, t, n + Math.sin(d) * r],
        m = [e + Math.cos(f) * r, t, n + Math.sin(f) * r],
        h = [e + Math.cos(d) * l, t + i, n + Math.sin(d) * l],
        g = [e + Math.cos(f) * l, t + i, n + Math.sin(f) * l],
        _ = d * r * c,
        v = f * r * c;
      this.quad(m, p, h, g, [v, 0], [_, 0], [_, i * c], [v, i * c]), o && this.tri([e, t + i, n], g, h, [.5, .5], [.5 + Math.cos(f) * .5, .5 + Math.sin(f) * .5], [.5 + Math.cos(d) * .5, .5 + Math.sin(d) * .5]), s && this.tri([e, t, n], p, m);
    }
  }
  cylinderX(e, t, n, r, i, a = 10) {
    for (let o = 0; o < a; o++) {
      let s = o / a * Math.PI * 2,
        c = (o + 1) / a * Math.PI * 2,
        l = Math.cos(s) * r,
        u = Math.sin(s) * r,
        d = Math.cos(c) * r,
        f = Math.sin(c) * r;
      this.quad([e - i / 2, t + d, n + f], [e + i / 2, t + d, n + f], [e + i / 2, t + l, n + u], [e - i / 2, t + l, n + u]), this.tri([e + i / 2, t, n], [e + i / 2, t + l, n + u], [e + i / 2, t + d, n + f]), this.tri([e - i / 2, t, n], [e - i / 2, t + d, n + f], [e - i / 2, t + l, n + u]);
    }
  }
  get count() {
    return this.pos.length / 3;
  }
  toGeometry() {
    let e = new THREE.BufferGeometry();
    e.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)), e.setAttribute("normal", new THREE.Float32BufferAttribute(this.nrm, 3)), e.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)), e.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    for (let t of this.extra) e.setAttribute(t.name, new THREE.Float32BufferAttribute(t.data, t.size));
    return e.computeBoundingSphere(), e.computeBoundingBox(), e;
  }
  mesh(e, {
    cast: t = !0,
    receive: n = !0,
    name: r = ""
  } = {}) {
    let i = new THREE.Mesh(this.toGeometry(), e);
    return i.castShadow = t, i.receiveShadow = n, i.name = r, i;
  }
}
