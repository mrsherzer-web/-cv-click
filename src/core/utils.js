

export const clamp = (e, t, n) => e < t ? t : e > n ? n : e;

export const lerp = (e, t, n) => e + (t - e) * n;

export const smoothstep = (e, t, n) => {
  let r = clamp((n - e) / (t - e), 0, 1);
  return r * r * (3 - 2 * r);
};

export const damp = (e, t, n, r) => lerp(e, t, 1 - Math.exp(-n * r));

export const wrapAngle = e => {
  for (; e > Math.PI;) e -= Math.PI * 2;
  for (; e < -Math.PI;) e += Math.PI * 2;
  return e;
};

export const dampAngle = (e, t, n, r) => e + wrapAngle(t - e) * (1 - Math.exp(-n * r));

export function rng(e = 1) {
  let t = e >>> 0,
    n = () => {
      t = t + 1831565813 >>> 0;
      let e = t;
      return e = Math.imul(e ^ e >>> 15, e | 1), e ^= e + Math.imul(e ^ e >>> 7, e | 61), ((e ^ e >>> 14) >>> 0) / 4294967296;
    };
  return n.range = (e, t) => e + (t - e) * n(), n.int = (e, t) => Math.floor(e + (t - e + 1) * n()), n.pick = e => e[Math.floor(n() * e.length) % e.length], n.chance = e => n() < e, n.sign = () => n() < .5 ? -1 : 1, n;
}

const F2 = .5 * (Math.sqrt(3) - 1);

const G2 = (3 - Math.sqrt(3)) / 6;

const GRAD2 = new Float32Array([1, 1, -1, 1, 1, -1, -1, -1, 1, 0, -1, 0, 0, 1, 0, -1]);

const PERM = new Uint8Array(512);

(function (e) {
  let t = rng(e),
    n = new Uint8Array(256);
  for (let e = 0; e < 256; e++) n[e] = e;
  for (let e = 255; e > 0; e--) {
    let r = Math.floor(t() * (e + 1)),
      i = n[e];
    n[e] = n[r], n[r] = i;
  }
  for (let e = 0; e < 512; e++) PERM[e] = n[e & 255];
})(1982);

export function noise2(e, t) {
  let n = (e + t) * F2,
    r = Math.floor(e + n),
    i = Math.floor(t + n),
    a = (r + i) * G2,
    o = e - (r - a),
    s = t - (i - a),
    c = +(o > s),
    l = o > s ? 0 : 1,
    u = o - c + G2,
    d = s - l + G2,
    f = o - 1 + 2 * G2,
    p = s - 1 + 2 * G2,
    m = r & 255,
    h = i & 255,
    g = 0,
    _ = 0,
    v = 0,
    y = .5 - o * o - s * s;
  if (y > 0) {
    let e = (PERM[m + PERM[h]] & 7) * 2;
    y *= y, g = y * y * (GRAD2[e] * o + GRAD2[e + 1] * s);
  }
  let b = .5 - u * u - d * d;
  if (b > 0) {
    let e = (PERM[m + c + PERM[h + l]] & 7) * 2;
    b *= b, _ = b * b * (GRAD2[e] * u + GRAD2[e + 1] * d);
  }
  let x = .5 - f * f - p * p;
  if (x > 0) {
    let e = (PERM[m + 1 + PERM[h + 1]] & 7) * 2;
    x *= x, v = x * x * (GRAD2[e] * f + GRAD2[e + 1] * p);
  }
  return 70 * (g + _ + v);
}

export function fbm2(e, t, n = 4, r = 2.03, i = .5) {
  let a = 1,
    o = 1,
    s = 0,
    c = 0;
  for (let l = 0; l < n; l++) s += a * noise2(e * o + l * 17.3, t * o - l * 9.1), c += a, a *= i, o *= r;
  return s / c;
}

export function distToSegment(e, t, n, r, i, a) {
  let o = i - n,
    s = a - r,
    c = o * o + s * s || 1e-9,
    l = ((e - n) * o + (t - r) * s) / c;
  l = l < 0 ? 0 : l > 1 ? 1 : l;
  let u = n + o * l,
    d = r + s * l;
  return {
    d: Math.hypot(e - u, t - d),
    t: l,
    qx: u,
    qz: d
  };
}

export function resamplePolyline(e, t = 2, n = !1) {
  let r = n ? [e[e.length - 1], ...e, e[0], e[1]] : [e[0], ...e, e[e.length - 1]],
    i = [],
    a = n ? e.length : e.length - 1;
  for (let e = 0; e < a; e++) {
    let t = r[e],
      n = r[e + 1],
      a = r[e + 2],
      o = r[e + 3];
    for (let e = 0; e < 24; e++) {
      let r = e / 24,
        s = r * r,
        c = s * r,
        l = .5 * (2 * n[0] + (-t[0] + a[0]) * r + (2 * t[0] - 5 * n[0] + 4 * a[0] - o[0]) * s + (-t[0] + 3 * n[0] - 3 * a[0] + o[0]) * c),
        u = .5 * (2 * n[1] + (-t[1] + a[1]) * r + (2 * t[1] - 5 * n[1] + 4 * a[1] - o[1]) * s + (-t[1] + 3 * n[1] - 3 * a[1] + o[1]) * c);
      i.push([l, u]);
    }
  }
  i.push(n ? [e[0][0], e[0][1]] : [e[e.length - 1][0], e[e.length - 1][1]]);
  let o = [i[0]],
    s = 0;
  for (let e = 1; e < i.length; e++) {
    let n = i[e - 1],
      r = i[e],
      a = Math.hypot(r[0] - n[0], r[1] - n[1]),
      c = 0;
    for (; s + a - c >= t;) {
      let e = t - s;
      c += e;
      let i = c / a;
      o.push([n[0] + (r[0] - n[0]) * i, n[1] + (r[1] - n[1]) * i]), s = 0;
    }
    s += a - c;
  }
  let c = i[i.length - 1],
    l = o[o.length - 1];
  return Math.hypot(c[0] - l[0], c[1] - l[1]) > t * .35 && o.push(c), o;
}

export function formatClock(e) {
  let t = Math.floor(e) % 86400,
    n = Math.floor(t / 3600),
    r = Math.floor(t % 3600 / 60),
    i = t % 60;
  return `${String(n).padStart(2, "0")}:${String(r).padStart(2, "0")}:${String(i).padStart(2, "0")}`;
}

export const isTouchDevice = () => typeof window < "u" && ("ontouchstart" in window || navigator.maxTouchPoints > 0) && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

export function safeStorage() {
  try {
    return window.localStorage.setItem("__t", "1"), window.localStorage.removeItem("__t"), window.localStorage;
  } catch {
    return null;
  }
}
