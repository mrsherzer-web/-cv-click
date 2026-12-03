export const clamp = (e, t, n) => (e < t ? t : e > n ? n : e);
export const lerp = (e, t, n) => e + (t - e) * n;
export const smoothstep = (e, t, n) => {
  let r = clamp((n - e) / (t - e), 0, 1);
  return r * r * (3 - r * 2);
};
export const damp = (e, t, n, r) => lerp(e, t, 1 - Math.exp(-n * r));
export const wrapAngle = (e) => {
  while (e > Math.PI) {
    e -= Math.PI * 2;
  }
  while (e < -Math.PI) {
    e += Math.PI * 2;
  }
  return e;
};
export const dampAngle = (e, t, n, r) => e + wrapAngle(t - e) * (1 - Math.exp(-n * r));
export function rng(e = 1) {
  let t = e >>> 0;
  let n = () => {
    t = (t + 1831565813) >>> 0;
    let e = t;
    e = Math.imul(e ^ (e >>> 15), e | 1);
    e ^= e + Math.imul(e ^ (e >>> 7), e | 61);
    return ((e ^ (e >>> 14)) >>> 0) / 4294967296;
  };
  n.range = (e, t) => e + (t - e) * n();
  n.int = (e, t) => Math.floor(e + (t - e + 1) * n());
  n.pick = (e) => e[Math.floor(n() * e.length) % e.length];
  n.chance = (e) => n() < e;
  n.sign = () => (n() < 0.5 ? -1 : 1);
  return n;
}
const F2 = (Math.sqrt(3) - 1) * 0.5;
const G2 = (3 - Math.sqrt(3)) / 6;
const GRAD2 = new Float32Array([1, 1, -1, 1, 1, -1, -1, -1, 1, 0, -1, 0, 0, 1, 0, -1]);
const PERM = new Uint8Array(512);
(function (e) {
  let t = rng(e);
  let n = new Uint8Array(256);
  for (let e = 0; e < 256; e++) {
    n[e] = e;
  }
  for (let e = 255; e > 0; e--) {
    let r = Math.floor(t() * (e + 1));
    let i = n[e];
    n[e] = n[r];
    n[r] = i;
  }
  for (let e = 0; e < 512; e++) {
    PERM[e] = n[e & 255];
  }
})(1982);
export function noise2(e, t) {
  let n = (e + t) * F2;
  let r = Math.floor(e + n);
  let i = Math.floor(t + n);
  let a = (r + i) * G2;
  let o = e - (r - a);
  let s = t - (i - a);
  let c = +(o > s);
  let l = o > s ? 0 : 1;
  let u = o - c + G2;
  let d = s - l + G2;
  let f = o - 1 + G2 * 2;
  let p = s - 1 + G2 * 2;
  let m = r & 255;
  let h = i & 255;
  let g = 0;
  let _ = 0;
  let v = 0;
  let y = 0.5 - o * o - s * s;
  if (y > 0) {
    let e = (PERM[m + PERM[h]] & 7) * 2;
    y *= y;
    g = y * y * (GRAD2[e] * o + GRAD2[e + 1] * s);
  }
  let b = 0.5 - u * u - d * d;
  if (b > 0) {
    let e = (PERM[m + c + PERM[h + l]] & 7) * 2;
    b *= b;
    _ = b * b * (GRAD2[e] * u + GRAD2[e + 1] * d);
  }
  let x = 0.5 - f * f - p * p;
  if (x > 0) {
    let e = (PERM[m + 1 + PERM[h + 1]] & 7) * 2;
    x *= x;
    v = x * x * (GRAD2[e] * f + GRAD2[e + 1] * p);
  }
  return (g + _ + v) * 70;
}
export function fbm2(e, t, n = 4, r = 2.03, i = 0.5) {
  let a = 1;
  let o = 1;
  let s = 0;
  let c = 0;
  for (let l = 0; l < n; l++) {
    s += a * noise2(e * o + l * 17.3, t * o - l * 9.1);
    c += a;
    a *= i;
    o *= r;
  }
  return s / c;
}
export function distToSegment(e, t, n, r, i, a) {
  let o = i - n;
  let s = a - r;
  let c = o * o + s * s || 1e-9;
  let l = ((e - n) * o + (t - r) * s) / c;
  l = l < 0 ? 0 : l > 1 ? 1 : l;
  let u = n + o * l;
  let d = r + s * l;
  return {
    d: Math.hypot(e - u, t - d),
    t: l,
    qx: u,
    qz: d,
  };
}
export function resamplePolyline(e, t = 2, n = false) {
  let r = n ? [e[e.length - 1], ...e, e[0], e[1]] : [e[0], ...e, e[e.length - 1]];
  let i = [];
  let a = n ? e.length : e.length - 1;
  for (let e = 0; e < a; e++) {
    let t = r[e];
    let n = r[e + 1];
    let a = r[e + 2];
    let o = r[e + 3];
    for (let e = 0; e < 24; e++) {
      let r = e / 24;
      let s = r * r;
      let c = s * r;
      let l = (n[0] * 2 + (-t[0] + a[0]) * r + (t[0] * 2 - n[0] * 5 + a[0] * 4 - o[0]) * s + (-t[0] + n[0] * 3 - a[0] * 3 + o[0]) * c) * 0.5;
      let u = (n[1] * 2 + (-t[1] + a[1]) * r + (t[1] * 2 - n[1] * 5 + a[1] * 4 - o[1]) * s + (-t[1] + n[1] * 3 - a[1] * 3 + o[1]) * c) * 0.5;
      i.push([l, u]);
    }
  }
  i.push(n ? [e[0][0], e[0][1]] : [e[e.length - 1][0], e[e.length - 1][1]]);
  let o = [i[0]];
  let s = 0;
  for (let e = 1; e < i.length; e++) {
    let n = i[e - 1];
    let r = i[e];
    let a = Math.hypot(r[0] - n[0], r[1] - n[1]);
    let c = 0;
    while (s + a - c >= t) {
      let e = t - s;
      c += e;
      let i = c / a;
      o.push([n[0] + (r[0] - n[0]) * i, n[1] + (r[1] - n[1]) * i]);
      s = 0;
    }
    s += a - c;
  }
  let c = i[i.length - 1];
  let l = o[o.length - 1];
  if (Math.hypot(c[0] - l[0], c[1] - l[1]) > t * 0.35) {
    o.push(c);
  }
  return o;
}
export function formatClock(e) {
  let t = Math.floor(e) % 86400;
  let n = Math.floor(t / 3600);
  let r = Math.floor((t % 3600) / 60);
  let i = t % 60;
  return `${String(n).padStart(2, '0')}:${String(r).padStart(2, '0')}:${String(i).padStart(2, '0')}`;
}
export const isTouchDevice = () =>
  typeof window !== 'undefined' &&
  ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
  window.matchMedia &&
  window.matchMedia('(pointer: coarse)').matches;
export function safeStorage() {
  try {
    window.localStorage.setItem('__t', '1');
    window.localStorage.removeItem('__t');
    return window.localStorage;
  } catch {
    return null;
  }
}
