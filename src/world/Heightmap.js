import { smoothstep, fbm2, clamp, lerp, distToSegment } from '../core/utils.js';
import { STREETS, TRAILS, PAVED, CLEARINGS, LAWNS } from './Layout.js';

export function baseHeight(e, t) {
  let n = Math.hypot(e, t * 1.12),
    r = 32 - 105e-6 * n * n,
    i = smoothstep(290, 950, n);
  r -= i * i * 110;
  let a = smoothstep(260, 3200, -e + .25 * t);
  r -= a * 175;
  let o = smoothstep(650, 2700, e - .2 * t);
  r += o * (120 + 70 * Math.sin(t * .0011 + 1.3));
  let s = smoothstep(480, 2300, -t);
  r += s * 70;
  let c = smoothstep(170, 620, n);
  return r += fbm2(e * .0024, t * .0024, 5) * (5 + 38 * c), r += fbm2(e * .012 + 7.1, t * .012 - 3.4, 3) * (1 + 3.2 * c), r += fbm2(e * .05 - 2.2, t * .05 + 8.8, 2) * .35, r;
}

const GM_SIZE = 1024;

const HM_SIZE = 512;

const encodeHeight = e => clamp(Math.round((e + 6) / 16 * 255), 0, 255);

export class Heightmap {
  constructor(e = 2) {
    this.res = e, this.half = 480, this.n = Math.round(2 * this.half / e) + 1, this.grid = new Float32Array(this.n * this.n), this.sRes = 4, this.sN = Math.round(2 * HM_SIZE / this.sRes) + 1, this.smooth = new Float32Array(this.sN * this.sN), this.pads = [], this.buildSmooth();
  }
  base(e, t) {
    return baseHeight(e, t);
  }
  buildSmooth() {
    let e = this.sN,
      t = this.sRes,
      n = new Float32Array(e * e);
    for (let r = 0; r < e; r++) for (let i = 0; i < e; i++) n[r * e + i] = baseHeight(-512 + i * t, -512 + r * t);
    let r = [],
      i = 0;
    for (let e = -7; e <= 7; e++) {
      let t = Math.exp(-(e * e) / 18);
      r.push(t), i += t;
    }
    for (let e = 0; e < r.length; e++) r[e] /= i;
    let a = new Float32Array(e * e);
    for (let t = 0; t < e; t++) for (let i = 0; i < e; i++) {
      let o = 0;
      for (let a = -7; a <= 7; a++) o += n[t * e + clamp(i + a, 0, e - 1)] * r[a + 7];
      a[t * e + i] = o;
    }
    for (let t = 0; t < e; t++) for (let n = 0; n < e; n++) {
      let i = 0;
      for (let o = -7; o <= 7; o++) i += a[clamp(t + o, 0, e - 1) * e + n] * r[o + 7];
      this.smooth[t * e + n] = i;
    }
  }
  smoothAt(e, t) {
    let n = this.sN,
      r = this.sRes,
      i = clamp((e + HM_SIZE) / r, 0, n - 1.001),
      a = clamp((t + HM_SIZE) / r, 0, n - 1.001),
      o = Math.floor(i),
      s = Math.floor(a),
      c = i - o,
      l = a - s,
      u = this.smooth[s * n + o],
      d = this.smooth[s * n + o + 1],
      f = this.smooth[(s + 1) * n + o],
      p = this.smooth[(s + 1) * n + o + 1];
    return lerp(lerp(u, d, c), lerp(f, p, c), l);
  }
  buildGroundMap() {
    let e = GM_SIZE;
    this.gmAsphalt = new Float32Array(e * e).fill(10), this.gmPaved = new Float32Array(e * e).fill(10), this.gmDirt = new Float32Array(e * e), this.gmLawn = new Float32Array(e * e);
    let t = Math.ceil(2 * HM_SIZE / 16),
      n = Array.from({
        length: 4096
      }, () => []),
      r = (e, n, r, i, a, o) => {
        let s = Math.floor((Math.min(n, i) - 11 - o + HM_SIZE) / 16),
          c = Math.floor((Math.max(n, i) + 11 + o + HM_SIZE) / 16),
          l = Math.floor((Math.min(r, a) - 11 - o + HM_SIZE) / 16),
          u = Math.floor((Math.max(r, a) + 11 + o + HM_SIZE) / 16),
          d = {
            ax: n,
            az: r,
            bx: i,
            bz: a,
            half: o
          };
        for (let n = Math.max(0, l); n <= Math.min(63, u); n++) for (let r = Math.max(0, s); r <= Math.min(63, c); r++) e[n * t + r].push(d);
      };
    for (let e of STREETS) {
      let t = e.dense;
      for (let i = 1; i < t.length; i++) r(n, t[i - 1][0], t[i - 1][1], t[i][0], t[i][1], e.half);
      if (e.closed && r(n, t[t.length - 1][0], t[t.length - 1][1], t[0][0], t[0][1], e.half), e.turn) {
        let e = t[t.length - 1];
        r(n, e[0], e[1], e[0] + .01, e[1], 8.5);
      }
    }
    this.roadBuckets = {
      buckets: n,
      cell: 16,
      cn: t
    };
    let i = Array.from({
      length: 4096
    }, () => []);
    for (let e of TRAILS) for (let t = 1; t < e.dense.length; t++) r(i, e.dense[t - 1][0], e.dense[t - 1][1], e.dense[t][0], e.dense[t][1], e.w / 2);
    for (let r = 0; r < e; r++) {
      let a = -512 + r + .5;
      for (let o = 0; o < e; o++) {
        let s = -512 + o + .5,
          c = clamp(Math.floor((s + HM_SIZE) / 16), 0, 63),
          l = clamp(Math.floor((a + HM_SIZE) / 16), 0, 63),
          u = 10,
          d = n[l * t + c];
        for (let e = 0; e < d.length; e++) {
          let t = d[e],
            n = distToSegment(s, a, t.ax, t.az, t.bx, t.bz).d - t.half;
          n < u && (u = n);
        }
        let f = r * e + o;
        this.gmAsphalt[f] = u;
        let p = 10;
        for (let e of PAVED) {
          let t;
          if (e.type === "circle") t = Math.hypot(s - e.x, a - e.z) - e.r;else {
            let n = Math.cos(-e.rot),
              r = Math.sin(-e.rot),
              i = (s - e.x) * n - (a - e.z) * r,
              o = (s - e.x) * r + (a - e.z) * n,
              c = Math.abs(i) - e.w / 2,
              l = Math.abs(o) - e.d / 2;
            t = Math.hypot(Math.max(c, 0), Math.max(l, 0)) + Math.min(Math.max(c, l), 0);
          }
          t < p && (p = t);
        }
        this.gmPaved[f] = p;
        let m = 0,
          h = i[l * t + c];
        for (let e = 0; e < h.length; e++) {
          let t = h[e],
            n = distToSegment(s, a, t.ax, t.az, t.bx, t.bz).d - t.half;
          m = Math.max(m, 1 - smoothstep(-.4, 1.2, n));
        }
        for (let e of CLEARINGS) m = Math.max(m, 1 - smoothstep(e.r - 3, e.r + 1.5, Math.hypot(s - e.x, a - e.z)));
        this.gmDirt[f] = m;
        let g = 0;
        for (let e of LAWNS) g = Math.max(g, 1 - smoothstep(e.r - 2, e.r + 1, Math.hypot(s - e.x, a - e.z)));
        this.gmLawn[f] = g;
      }
    }
  }
  addLawnRect(e, t, n, r, i) {
    let a = GM_SIZE,
      o = Math.hypot(n, r) / 2 + 2,
      s = Math.cos(-i),
      c = Math.sin(-i);
    for (let i = Math.max(0, Math.floor(t - o + HM_SIZE)); i < Math.min(a, Math.ceil(t + o + HM_SIZE)); i++) for (let l = Math.max(0, Math.floor(e - o + HM_SIZE)); l < Math.min(a, Math.ceil(e + o + HM_SIZE)); l++) {
      let o = -512 + l + .5 - e,
        u = -512 + i + .5 - t,
        d = o * s - u * c,
        f = o * c + u * s,
        p = 1 - smoothstep(-1, .6, Math.max(Math.abs(d) - n / 2, Math.abs(f) - r / 2)),
        m = i * a + l;
      p > this.gmLawn[m] && (this.gmLawn[m] = p);
    }
  }
  addPavedRect(e, t, n, r, i) {
    let a = GM_SIZE,
      o = Math.hypot(n, r) / 2 + 3,
      s = Math.cos(-i),
      c = Math.sin(-i);
    for (let i = Math.max(0, Math.floor(t - o + HM_SIZE)); i < Math.min(a, Math.ceil(t + o + HM_SIZE)); i++) for (let l = Math.max(0, Math.floor(e - o + HM_SIZE)); l < Math.min(a, Math.ceil(e + o + HM_SIZE)); l++) {
      let o = -512 + l + .5 - e,
        u = -512 + i + .5 - t,
        d = o * s - u * c,
        f = o * c + u * s,
        p = Math.abs(d) - n / 2,
        m = Math.abs(f) - r / 2,
        h = Math.hypot(Math.max(p, 0), Math.max(m, 0)) + Math.min(Math.max(p, m), 0),
        g = i * a + l;
      h < this.gmPaved[g] && (this.gmPaved[g] = h);
    }
  }
  sampleGM(e, t, n) {
    let r = clamp(t + HM_SIZE - .5, 0, 1022.999),
      i = clamp(n + HM_SIZE - .5, 0, 1022.999),
      a = Math.floor(r),
      o = Math.floor(i),
      s = r - a,
      c = i - o,
      l = e[o * GM_SIZE + a],
      u = e[o * GM_SIZE + a + 1],
      d = e[(o + 1) * GM_SIZE + a],
      f = e[(o + 1) * GM_SIZE + a + 1];
    return lerp(lerp(l, u, s), lerp(d, f, s), c);
  }
  asphaltDist(e, t) {
    return Math.abs(e) > 511 || Math.abs(t) > 511 ? 10 : this.sampleGM(this.gmAsphalt, e, t);
  }
  pavedDist(e, t) {
    return Math.abs(e) > 511 || Math.abs(t) > 511 ? 10 : this.sampleGM(this.gmPaved, e, t);
  }
  surfaceAt(e, t) {
    let n = this.asphaltDist(e, t);
    if (n < 0) return "asphalt";
    if (n < 2 && Math.hypot(e, t) < 300 || this.pavedDist(e, t) < 0) return "stone";
    if (Math.abs(e) < HM_SIZE && Math.abs(t) < HM_SIZE) {
      if (this.sampleGM(this.gmDirt, e, t) > .5) return "gravel";
      if (this.sampleGM(this.gmLawn, e, t) > .5) return "grass";
    }
    return "dry";
  }
  addPad(e) {
    this.pads.push({
      fall: 4,
      rot: 0,
      ...e
    });
  }
  finalize() {
    let e = this.n,
      t = this.res,
      n = this.half,
      r = Math.ceil(2 * n / 24) + 1,
      i = Array.from({
        length: r * r
      }, () => []);
    for (let e of this.pads) {
      let t = Math.hypot(e.w, e.d) / 2 + e.fall + 1;
      for (let a = Math.max(0, Math.floor((e.z - t + n) / 24)); a <= Math.min(r - 1, Math.floor((e.z + t + n) / 24)); a++) for (let o = Math.max(0, Math.floor((e.x - t + n) / 24)); o <= Math.min(r - 1, Math.floor((e.x + t + n) / 24)); o++) i[a * r + o].push(e);
    }
    for (let a = 0; a < e; a++) {
      let o = -n + a * t;
      for (let s = 0; s < e; s++) {
        let c = -n + s * t,
          l = baseHeight(c, o),
          u = this.asphaltDist(c, o),
          d = this.pavedDist(c, o),
          f = 1 - smoothstep(1.6, 9.5, Math.min(u, d + 1));
        f > 0 && (l = lerp(l, this.smoothAt(c, o), f));
        let p = i[clamp(Math.floor((o + n) / 24), 0, r - 1) * r + clamp(Math.floor((c + n) / 24), 0, r - 1)];
        for (let e = 0; e < p.length; e++) {
          let t = p[e],
            n = Math.cos(-t.rot),
            r = Math.sin(-t.rot),
            i = (c - t.x) * n - (o - t.z) * r,
            a = (c - t.x) * r + (o - t.z) * n,
            s = Math.abs(i) - t.w / 2,
            u = Math.abs(a) - t.d / 2,
            d = Math.hypot(Math.max(s, 0), Math.max(u, 0)) + Math.min(Math.max(s, u), 0),
            f = 1 - smoothstep(0, t.fall, d);
          f > 0 && (l = lerp(l, t.h, f));
        }
        this.grid[a * e + s] = l;
      }
    }
  }
  heightAt(e, t) {
    let n = this.half,
      r = this.res,
      i = this.n;
    if (e <= -n || e >= n || t <= -n || t >= n) return baseHeight(e, t);
    let a = (e + n) / r,
      o = (t + n) / r,
      s = Math.min(i - 2, Math.floor(a)),
      c = Math.min(i - 2, Math.floor(o)),
      l = a - s,
      u = o - c,
      d = this.grid,
      f = d[c * i + s],
      p = d[c * i + s + 1],
      m = d[(c + 1) * i + s],
      h = d[(c + 1) * i + s + 1];
    return l >= u ? f + (p - f) * l + (h - p) * u : f + (h - m) * l + (m - f) * u;
  }
  normalAt(e, t, n) {
    let r = .8,
      i = this.heightAt(e + r, t) - this.heightAt(e - r, t),
      a = this.heightAt(e, t + r) - this.heightAt(e, t - r),
      o = Math.hypot(i, 2 * r, a);
    return n.set(-i / o, 2 * r / o, -a / o), n;
  }
  groundTextureData() {
    let e = GM_SIZE,
      t = new Uint8Array(e * e * 4);
    for (let n = 0; n < e * e; n++) t[n * 4] = encodeHeight(this.gmAsphalt[n]), t[n * 4 + 1] = encodeHeight(this.gmPaved[n]), t[n * 4 + 2] = Math.round(clamp(this.gmDirt[n], 0, 1) * 255), t[n * 4 + 3] = Math.round(clamp(this.gmLawn[n], 0, 1) * 255);
    return {
      data: t,
      size: e,
      half: HM_SIZE
    };
  }
}
