import { smoothstep, fbm2, clamp, lerp, distToSegment } from '../core/utils.js';
import { STREETS, TRAILS, PAVED, CLEARINGS, LAWNS } from './Layout.js';
export function baseHeight(e, t) {
  let n = Math.hypot(e, t * 1.12);
  let r = 32 - n * 0.000105 * n;
  let i = smoothstep(290, 950, n);
  r -= i * i * 110;
  let a = smoothstep(260, 3200, -e + t * 0.25);
  r -= a * 175;
  let o = smoothstep(650, 2700, e - t * 0.2);
  r += o * (120 + Math.sin(t * 0.0011 + 1.3) * 70);
  let s = smoothstep(480, 2300, -t);
  r += s * 70;
  let c = smoothstep(170, 620, n);
  r += fbm2(e * 0.0024, t * 0.0024, 5) * (5 + c * 38);
  r += fbm2(e * 0.012 + 7.1, t * 0.012 - 3.4, 3) * (1 + c * 3.2);
  r += fbm2(e * 0.05 - 2.2, t * 0.05 + 8.8, 2) * 0.35;
  return r;
}
const GM_SIZE = 1024;
const HM_SIZE = 512;
const encodeHeight = (e) => clamp(Math.round(((e + 6) / 16) * 255), 0, 255);
export class Heightmap {
  constructor(e = 2) {
    this.res = e;
    this.half = 480;
    this.n = Math.round((this.half * 2) / e) + 1;
    this.grid = new Float32Array(this.n * this.n);
    this.sRes = 4;
    this.sN = Math.round((HM_SIZE * 2) / this.sRes) + 1;
    this.smooth = new Float32Array(this.sN * this.sN);
    this.pads = [];
    this.buildSmooth();
  }
  base(e, t) {
    return baseHeight(e, t);
  }
  buildSmooth() {
    let e = this.sN;
    let t = this.sRes;
    let n = new Float32Array(e * e);
    for (let r = 0; r < e; r++) {
      for (let i = 0; i < e; i++) {
        n[r * e + i] = baseHeight(-512 + i * t, -512 + r * t);
      }
    }
    let r = [];
    let i = 0;
    for (let e = -7; e <= 7; e++) {
      let t = Math.exp(-(e * e) / 18);
      r.push(t);
      i += t;
    }
    for (let e = 0; e < r.length; e++) {
      r[e] /= i;
    }
    let a = new Float32Array(e * e);
    for (let t = 0; t < e; t++) {
      for (let i = 0; i < e; i++) {
        let o = 0;
        for (let a = -7; a <= 7; a++) {
          o += n[t * e + clamp(i + a, 0, e - 1)] * r[a + 7];
        }
        a[t * e + i] = o;
      }
    }
    for (let t = 0; t < e; t++) {
      for (let n = 0; n < e; n++) {
        let i = 0;
        for (let o = -7; o <= 7; o++) {
          i += a[clamp(t + o, 0, e - 1) * e + n] * r[o + 7];
        }
        this.smooth[t * e + n] = i;
      }
    }
  }
  smoothAt(e, t) {
    let n = this.sN;
    let r = this.sRes;
    let i = clamp((e + HM_SIZE) / r, 0, n - 1.001);
    let a = clamp((t + HM_SIZE) / r, 0, n - 1.001);
    let o = Math.floor(i);
    let s = Math.floor(a);
    let c = i - o;
    let l = a - s;
    let u = this.smooth[s * n + o];
    let d = this.smooth[s * n + o + 1];
    let f = this.smooth[(s + 1) * n + o];
    let p = this.smooth[(s + 1) * n + o + 1];
    return lerp(lerp(u, d, c), lerp(f, p, c), l);
  }
  buildGroundMap() {
    let e = GM_SIZE;
    this.gmAsphalt = new Float32Array(e * e).fill(10);
    this.gmPaved = new Float32Array(e * e).fill(10);
    this.gmDirt = new Float32Array(e * e);
    this.gmLawn = new Float32Array(e * e);
    let t = Math.ceil((HM_SIZE * 2) / 16);
    let n = Array.from(
      {
        length: 4096,
      },
      () => [],
    );
    let r = (e, n, r, i, a, o) => {
      let s = Math.floor((Math.min(n, i) - 11 - o + HM_SIZE) / 16);
      let c = Math.floor((Math.max(n, i) + 11 + o + HM_SIZE) / 16);
      let l = Math.floor((Math.min(r, a) - 11 - o + HM_SIZE) / 16);
      let u = Math.floor((Math.max(r, a) + 11 + o + HM_SIZE) / 16);
      let d = {
        ax: n,
        az: r,
        bx: i,
        bz: a,
        half: o,
      };
      for (let n = Math.max(0, l); n <= Math.min(63, u); n++) {
        for (let r = Math.max(0, s); r <= Math.min(63, c); r++) {
          e[n * t + r].push(d);
        }
      }
    };
    for (let e of STREETS) {
      let t = e.dense;
      for (let i = 1; i < t.length; i++) {
        r(n, t[i - 1][0], t[i - 1][1], t[i][0], t[i][1], e.half);
      }
      if (e.closed) {
        r(n, t[t.length - 1][0], t[t.length - 1][1], t[0][0], t[0][1], e.half);
      }
      if (e.turn) {
        let e = t[t.length - 1];
        r(n, e[0], e[1], e[0] + 0.01, e[1], 8.5);
      }
    }
    this.roadBuckets = {
      buckets: n,
      cell: 16,
      cn: t,
    };
    let i = Array.from(
      {
        length: 4096,
      },
      () => [],
    );
    for (let e of TRAILS) {
      for (let t = 1; t < e.dense.length; t++) {
        r(i, e.dense[t - 1][0], e.dense[t - 1][1], e.dense[t][0], e.dense[t][1], e.w / 2);
      }
    }
    for (let r = 0; r < e; r++) {
      let a = -512 + r + 0.5;
      for (let o = 0; o < e; o++) {
        let s = -512 + o + 0.5;
        let c = clamp(Math.floor((s + HM_SIZE) / 16), 0, 63);
        let l = clamp(Math.floor((a + HM_SIZE) / 16), 0, 63);
        let u = 10;
        let d = n[l * t + c];
        for (let e = 0; e < d.length; e++) {
          let t = d[e];
          let n = distToSegment(s, a, t.ax, t.az, t.bx, t.bz).d - t.half;
          if (n < u) {
            u = n;
          }
        }
        let f = r * e + o;
        this.gmAsphalt[f] = u;
        let p = 10;
        for (let e of PAVED) {
          let t;
          if (e.type === 'circle') {
            t = Math.hypot(s - e.x, a - e.z) - e.r;
          } else {
            let n = Math.cos(-e.rot);
            let r = Math.sin(-e.rot);
            let i = (s - e.x) * n - (a - e.z) * r;
            let o = (s - e.x) * r + (a - e.z) * n;
            let c = Math.abs(i) - e.w / 2;
            let l = Math.abs(o) - e.d / 2;
            t = Math.hypot(Math.max(c, 0), Math.max(l, 0)) + Math.min(Math.max(c, l), 0);
          }
          if (t < p) {
            p = t;
          }
        }
        this.gmPaved[f] = p;
        let m = 0;
        let h = i[l * t + c];
        for (let e = 0; e < h.length; e++) {
          let t = h[e];
          let n = distToSegment(s, a, t.ax, t.az, t.bx, t.bz).d - t.half;
          m = Math.max(m, 1 - smoothstep(-0.4, 1.2, n));
        }
        for (let e of CLEARINGS) {
          m = Math.max(m, 1 - smoothstep(e.r - 3, e.r + 1.5, Math.hypot(s - e.x, a - e.z)));
        }
        this.gmDirt[f] = m;
        let g = 0;
        for (let e of LAWNS) {
          g = Math.max(g, 1 - smoothstep(e.r - 2, e.r + 1, Math.hypot(s - e.x, a - e.z)));
        }
        this.gmLawn[f] = g;
      }
    }
  }
  addLawnRect(e, t, n, r, i) {
    let a = GM_SIZE;
    let o = Math.hypot(n, r) / 2 + 2;
    let s = Math.cos(-i);
    let c = Math.sin(-i);
    for (let i = Math.max(0, Math.floor(t - o + HM_SIZE)); i < Math.min(a, Math.ceil(t + o + HM_SIZE)); i++) {
      for (let l = Math.max(0, Math.floor(e - o + HM_SIZE)); l < Math.min(a, Math.ceil(e + o + HM_SIZE)); l++) {
        let o = -512 + l + 0.5 - e;
        let u = -512 + i + 0.5 - t;
        let d = o * s - u * c;
        let f = o * c + u * s;
        let p = 1 - smoothstep(-1, 0.6, Math.max(Math.abs(d) - n / 2, Math.abs(f) - r / 2));
        let m = i * a + l;
        if (p > this.gmLawn[m]) {
          this.gmLawn[m] = p;
        }
      }
    }
  }
  addPavedRect(e, t, n, r, i) {
    let a = GM_SIZE;
    let o = Math.hypot(n, r) / 2 + 3;
    let s = Math.cos(-i);
    let c = Math.sin(-i);
    for (let i = Math.max(0, Math.floor(t - o + HM_SIZE)); i < Math.min(a, Math.ceil(t + o + HM_SIZE)); i++) {
      for (let l = Math.max(0, Math.floor(e - o + HM_SIZE)); l < Math.min(a, Math.ceil(e + o + HM_SIZE)); l++) {
        let o = -512 + l + 0.5 - e;
        let u = -512 + i + 0.5 - t;
        let d = o * s - u * c;
        let f = o * c + u * s;
        let p = Math.abs(d) - n / 2;
        let m = Math.abs(f) - r / 2;
        let h = Math.hypot(Math.max(p, 0), Math.max(m, 0)) + Math.min(Math.max(p, m), 0);
        let g = i * a + l;
        if (h < this.gmPaved[g]) {
          this.gmPaved[g] = h;
        }
      }
    }
  }
  sampleGM(e, t, n) {
    let r = clamp(t + HM_SIZE - 0.5, 0, 1022.999);
    let i = clamp(n + HM_SIZE - 0.5, 0, 1022.999);
    let a = Math.floor(r);
    let o = Math.floor(i);
    let s = r - a;
    let c = i - o;
    let l = e[o * GM_SIZE + a];
    let u = e[o * GM_SIZE + a + 1];
    let d = e[(o + 1) * GM_SIZE + a];
    let f = e[(o + 1) * GM_SIZE + a + 1];
    return lerp(lerp(l, u, s), lerp(d, f, s), c);
  }
  asphaltDist(e, t) {
    if (Math.abs(e) > 511 || Math.abs(t) > 511) {
      return 10;
    } else {
      return this.sampleGM(this.gmAsphalt, e, t);
    }
  }
  pavedDist(e, t) {
    if (Math.abs(e) > 511 || Math.abs(t) > 511) {
      return 10;
    } else {
      return this.sampleGM(this.gmPaved, e, t);
    }
  }
  surfaceAt(e, t) {
    let n = this.asphaltDist(e, t);
    if (n < 0) {
      return 'asphalt';
    }
    if ((n < 2 && Math.hypot(e, t) < 300) || this.pavedDist(e, t) < 0) {
      return 'stone';
    }
    if (Math.abs(e) < HM_SIZE && Math.abs(t) < HM_SIZE) {
      if (this.sampleGM(this.gmDirt, e, t) > 0.5) {
        return 'gravel';
      }
      if (this.sampleGM(this.gmLawn, e, t) > 0.5) {
        return 'grass';
      }
    }
    return 'dry';
  }
  addPad(e) {
    this.pads.push({
      fall: 4,
      rot: 0,
      ...e,
    });
  }
  finalize() {
    let e = this.n;
    let t = this.res;
    let n = this.half;
    let r = Math.ceil((n * 2) / 24) + 1;
    let i = Array.from(
      {
        length: r * r,
      },
      () => [],
    );
    for (let e of this.pads) {
      let t = Math.hypot(e.w, e.d) / 2 + e.fall + 1;
      for (let a = Math.max(0, Math.floor((e.z - t + n) / 24)); a <= Math.min(r - 1, Math.floor((e.z + t + n) / 24)); a++) {
        for (let o = Math.max(0, Math.floor((e.x - t + n) / 24)); o <= Math.min(r - 1, Math.floor((e.x + t + n) / 24)); o++) {
          i[a * r + o].push(e);
        }
      }
    }
    for (let a = 0; a < e; a++) {
      let o = -n + a * t;
      for (let s = 0; s < e; s++) {
        let c = -n + s * t;
        let l = baseHeight(c, o);
        let u = this.asphaltDist(c, o);
        let d = this.pavedDist(c, o);
        let f = 1 - smoothstep(1.6, 9.5, Math.min(u, d + 1));
        if (f > 0) {
          l = lerp(l, this.smoothAt(c, o), f);
        }
        let p = i[clamp(Math.floor((o + n) / 24), 0, r - 1) * r + clamp(Math.floor((c + n) / 24), 0, r - 1)];
        for (let e = 0; e < p.length; e++) {
          let t = p[e];
          let n = Math.cos(-t.rot);
          let r = Math.sin(-t.rot);
          let i = (c - t.x) * n - (o - t.z) * r;
          let a = (c - t.x) * r + (o - t.z) * n;
          let s = Math.abs(i) - t.w / 2;
          let u = Math.abs(a) - t.d / 2;
          let d = Math.hypot(Math.max(s, 0), Math.max(u, 0)) + Math.min(Math.max(s, u), 0);
          let f = 1 - smoothstep(0, t.fall, d);
          if (f > 0) {
            l = lerp(l, t.h, f);
          }
        }
        this.grid[a * e + s] = l;
      }
    }
  }
  heightAt(e, t) {
    let n = this.half;
    let r = this.res;
    let i = this.n;
    if (e <= -n || e >= n || t <= -n || t >= n) {
      return baseHeight(e, t);
    }
    let a = (e + n) / r;
    let o = (t + n) / r;
    let s = Math.min(i - 2, Math.floor(a));
    let c = Math.min(i - 2, Math.floor(o));
    let l = a - s;
    let u = o - c;
    let d = this.grid;
    let f = d[c * i + s];
    let p = d[c * i + s + 1];
    let m = d[(c + 1) * i + s];
    let h = d[(c + 1) * i + s + 1];
    if (l >= u) {
      return f + (p - f) * l + (h - p) * u;
    } else {
      return f + (h - m) * l + (m - f) * u;
    }
  }
  normalAt(e, t, n) {
    let r = 0.8;
    let i = this.heightAt(e + r, t) - this.heightAt(e - r, t);
    let a = this.heightAt(e, t + r) - this.heightAt(e, t - r);
    let o = Math.hypot(i, r * 2, a);
    n.set(-i / o, (r * 2) / o, -a / o);
    return n;
  }
  groundTextureData() {
    let e = GM_SIZE;
    let t = new Uint8Array(e * e * 4);
    for (let n = 0; n < e * e; n++) {
      t[n * 4] = encodeHeight(this.gmAsphalt[n]);
      t[n * 4 + 1] = encodeHeight(this.gmPaved[n]);
      t[n * 4 + 2] = Math.round(clamp(this.gmDirt[n], 0, 1) * 255);
      t[n * 4 + 3] = Math.round(clamp(this.gmLawn[n], 0, 1) * 255);
    }
    return {
      data: t,
      size: e,
      half: HM_SIZE,
    };
  }
}
