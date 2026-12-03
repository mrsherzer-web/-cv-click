import * as THREE from 'three';
import { rng, lerp, clamp } from '../core/utils.js';

const noiseCache = new Map();

function makeCanvas(e, t = e) {
  let n = document.createElement("canvas");
  return n.width = e, n.height = t, n;
}

function valueNoise(e, t) {
  let n = rng(t),
    r = new Float32Array(e * e);
  for (let t = 0; t < e * e; t++) r[t] = n() * 2 - 1;
  let i = (t, n) => r[(n % e + e) % e * e + (t % e + e) % e];
  return (e, t) => {
    let n = Math.floor(e),
      r = Math.floor(t),
      a = e - n,
      o = t - r,
      s = a * a * (3 - 2 * a),
      c = o * o * (3 - 2 * o);
    return lerp(lerp(i(n, r), i(n + 1, r), s), lerp(i(n, r + 1), i(n + 1, r + 1), s), c);
  };
}

function fbmTile(e, t, n, r, i = .5) {
  let a = new Float32Array(e * e),
    o = 1,
    s = 0;
  for (let c = 0; c < n; c++) {
    let n = t << c,
      l = valueNoise(n, r + c * 101),
      u = n / e;
    for (let t = 0; t < e; t++) for (let n = 0; n < e; n++) a[t * e + n] += l(n * u, t * u) * o;
    s += o, o *= i;
  }
  for (let e = 0; e < a.length; e++) a[e] /= s;
  return a;
}

function toTexture(e, {
  srgb: t = !0,
  repeat: n = !0,
  aniso: r = 8,
  mips: i = !0
} = {}) {
  let a = new THREE.CanvasTexture(e);
  return a.colorSpace = t ? THREE.SRGBColorSpace : "", n && (a.wrapS = a.wrapT = THREE.RepeatWrapping), a.anisotropy = r, a.generateMipmaps = i, a.minFilter = i ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, a.needsUpdate = !0, a;
}

function paint(e, t, n = e) {
  let r = makeCanvas(e, n),
    i = r.getContext("2d"),
    a = i.createImageData(e, n),
    o = a.data;
  for (let r = 0; r < n; r++) for (let n = 0; n < e; n++) {
    let i = r * e + n,
      a = t(n, r, i);
    o[i * 4] = clamp(a[0], 0, 255), o[i * 4 + 1] = clamp(a[1], 0, 255), o[i * 4 + 2] = clamp(a[2], 0, 255), o[i * 4 + 3] = a.length > 3 ? clamp(a[3], 0, 255) : 255;
  }
  return i.putImageData(a, 0, 0), r;
}

function grain(e, t, n, r = 64) {
  let i = e.getContext("2d"),
    a = e.width,
    o = fbmTile(a, r, 3, n),
    s = i.getImageData(0, 0, a, e.height),
    c = s.data;
  for (let n = 0; n < a * e.height; n++) {
    let e = 1 + o[n % (a * a)] * t;
    c[n * 4] *= e, c[n * 4 + 1] *= e, c[n * 4 + 2] *= e;
  }
  i.putImageData(s, 0, 0);
}

export class Textures {
  constructor(e = "high", t = 8) {
    this.S = e === "low" ? 256 : 512, this.aniso = t;
  }
  get(e) {
    return noiseCache.has(e) || noiseCache.set(e, this["make_" + e]()), noiseCache.get(e);
  }
  make_dryGrass() {
    let e = this.S,
      t = fbmTile(e, 4, 4, 11),
      n = fbmTile(e, 32, 3, 12),
      r = fbmTile(e, 128, 2, 13),
      i = paint(e, (e, i, a) => {
        let o = t[a] * .5 + .5,
          s = r[a],
          c = [lerp(150, 118, o), lerp(132, 104, o), lerp(84, 70, o)],
          l = 1 + s * .22 + n[a] * .12;
        return [c[0] * l, c[1] * l, c[2] * l];
      }),
      a = i.getContext("2d"),
      o = rng(5);
    for (let t = 0; t < e * 6; t++) {
      let t = o() * e,
        n = o() * e,
        r = o() * Math.PI,
        i = 3 + o() * 9 * (e / 512);
      a.strokeStyle = o() < .5 ? `rgba(215,190,120,${.25 + o() * .3})` : `rgba(70,58,35,${.2 + o() * .3})`, a.lineWidth = .6 + o(), a.beginPath(), a.moveTo(t, n), a.lineTo(t + Math.cos(r) * i, n + Math.sin(r) * i), a.stroke();
    }
    for (let t = 0; t < e / 3; t++) {
      let t = o() * e,
        n = o() * e,
        r = .8 + o() * 2.2,
        i = 120 + o() * 70;
      a.fillStyle = `rgba(${i},${i * .97},${i * .9},0.8)`, a.beginPath(), a.arc(t, n, r, 0, Math.PI * 2), a.fill();
    }
    return toTexture(i, {
      aniso: this.aniso
    });
  }
  make_lawn() {
    let e = this.S,
      t = fbmTile(e, 4, 3, 21),
      n = fbmTile(e, 128, 2, 22),
      r = paint(e, (e, r, i) => {
        let a = t[i] * .5 + .5,
          o = 1 + n[i] * .35;
        return [lerp(52, 78, a) * o, lerp(84, 102, a) * o, lerp(36, 44, a) * o];
      }),
      i = r.getContext("2d"),
      a = rng(23);
    for (let t = 0; t < e * 5; t++) {
      let t = a() * e,
        n = a() * e,
        r = 2 + a() * 5;
      i.strokeStyle = a() < .5 ? "rgba(120,150,70,0.35)" : "rgba(25,45,18,0.35)", i.lineWidth = .7, i.beginPath(), i.moveTo(t, n), i.lineTo(t + (a() - .5) * 2, n - r), i.stroke();
    }
    return toTexture(r, {
      aniso: this.aniso
    });
  }
  make_rock() {
    let e = this.S,
      t = fbmTile(e, 4, 5, 31),
      n = fbmTile(e, 16, 4, 32),
      r = fbmTile(e, 64, 2, 33);
    return toTexture(paint(e, (e, i, a) => {
      let o = Math.abs(n[a]) < .04 ? .55 : 1,
        s = r[a] > .55 ? .85 : 1,
        c = (lerp(118, 172, t[a] * .5 + .5) + r[a] * 18) * o;
      return [c * 1.02, c * .99 * s, c * .92 * s];
    }), {
      aniso: this.aniso
    });
  }
  make_dirt() {
    let e = this.S,
      t = fbmTile(e, 4, 4, 41),
      n = fbmTile(e, 64, 3, 42),
      r = paint(e, (e, r, i) => {
        let a = t[i] * .5 + .5,
          o = 1 + n[i] * .2;
        return [lerp(112, 140, a) * o, lerp(92, 112, a) * o, lerp(70, 84, a) * o];
      }),
      i = r.getContext("2d"),
      a = rng(43);
    for (let t = 0; t < e; t++) {
      let t = a() * e,
        n = a() * e,
        r = .8 + a() * 2.5,
        o = 110 + a() * 90;
      i.fillStyle = `rgba(${o},${o * .95},${o * .85},0.85)`, i.beginPath(), i.ellipse(t, n, r, r * (.6 + a() * .4), a() * 3, 0, Math.PI * 2), i.fill();
    }
    return toTexture(r, {
      aniso: this.aniso
    });
  }
  make_asphalt() {
    let e = this.S,
      t = fbmTile(e, 4, 4, 51),
      n = fbmTile(e, 128, 2, 52),
      r = rng(53),
      i = paint(e, (e, i, a) => {
        let o = t[a] * .5 + .5,
          s = r() < .06 ? 30 + r() * 35 : 0,
          c = lerp(62, 84, o) + n[a] * 8 + s;
        return [c, c, c * 1.04];
      }),
      a = i.getContext("2d");
    a.strokeStyle = "rgba(12,12,12,0.55)";
    for (let t = 0; t < 7; t++) {
      let t = r() * e,
        n = r() * e,
        i = r() * Math.PI * 2;
      a.lineWidth = .8 + r() * 1.2, a.beginPath(), a.moveTo(t, n);
      for (let e = 0; e < 22; e++) i += (r() - .5) * 1.1, t += Math.cos(i) * 5, n += Math.sin(i) * 5, a.lineTo(t, n);
      a.stroke();
    }
    for (let t = 0; t < 3; t++) {
      a.fillStyle = "rgba(20,20,22,0.35)";
      let t = r() * e,
        n = r() * e;
      a.fillRect(t, n, 30 + r() * 80, 20 + r() * 60);
    }
    return toTexture(i, {
      aniso: this.aniso
    });
  }
  make_pavers() {
    let e = this.S,
      t = makeCanvas(e),
      n = t.getContext("2d"),
      r = rng(61);
    n.fillStyle = "#4c4a46", n.fillRect(0, 0, e, e);
    let i = e / 10,
      a = e / 20;
    for (let e = 0; e < 20; e++) {
      let t = e % 2 ? i / 2 : 0;
      for (let o = -1; o < 11; o++) {
        let s = Math.floor(e / 4) % 3 == 2,
          c = 128 + r() * 34;
        n.fillStyle = s ? `rgb(${c * .95},${c * .66},${c * .56})` : `rgb(${c},${c * .98},${c * .93})`, n.fillRect(o * i + t + 1.2, e * a + 1.2, i - 2.4, a - 2.4);
      }
    }
    return grain(t, .18, 62, 32), toTexture(t, {
      aniso: this.aniso
    });
  }
  make_plaster() {
    let e = this.S,
      t = fbmTile(e, 8, 4, 71),
      n = fbmTile(e, 128, 2, 72),
      r = fbmTile(e, 4, 3, 73);
    return toTexture(paint(e, (i, a, o) => {
      let s = Math.max(0, r[o]) * .18 * (a / e),
        c = 222 + t[o] * 10 + n[o] * 8,
        l = 1 - s;
      return [c * l, c * .975 * l, c * .93 * l];
    }), {
      aniso: this.aniso
    });
  }
  make_stone() {
    let e = this.S,
      t = makeCanvas(e),
      n = t.getContext("2d"),
      r = rng(81);
    n.fillStyle = "#9d9078", n.fillRect(0, 0, e, e);
    let i = e / 8;
    for (let t = 0; t < 8; t++) {
      let a = t % 2 ? -i : 0;
      for (; a < e;) {
        let e = i * (1.6 + r() * 1.4),
          o = r();
        n.fillStyle = `rgb(${lerp(206, 229, o)},${lerp(190, 214, o)},${lerp(152, 178, o)})`, n.fillRect(a + 1.5, t * i + 1.5, e - 3, i - 3), a += e;
      }
    }
    return grain(t, .14, 82, 64), grain(t, .08, 83, 8), toTexture(t, {
      aniso: this.aniso
    });
  }
  make_roofTiles() {
    let e = this.S,
      t = makeCanvas(e),
      n = t.getContext("2d"),
      r = rng(91);
    n.fillStyle = "#5a2414", n.fillRect(0, 0, e, e);
    let i = e / 8,
      a = e / 8;
    for (let t = 0; t < 8; t++) for (let o = 0; o < 8; o++) {
      let s = o * a + (t % 2 ? a / 2 : 0),
        c = t * i,
        l = r(),
        u = n.createLinearGradient(s, 0, s + a, 0),
        d = [lerp(150, 186, l), lerp(62, 84, l), lerp(36, 48, l)];
      u.addColorStop(0, `rgb(${d[0] * .55},${d[1] * .5},${d[2] * .5})`), u.addColorStop(.45, `rgb(${d[0]},${d[1]},${d[2]})`), u.addColorStop(1, `rgb(${d[0] * .6},${d[1] * .55},${d[2] * .55})`), n.fillStyle = u;
      for (let t of [0, -e]) n.beginPath(), n.moveTo(s + t + 1, c), n.lineTo(s + t + a - 1, c), n.lineTo(s + t + a - 2, c + i - 2), n.quadraticCurveTo(s + t + a / 2, c + i + 3, s + t + 2, c + i - 2), n.closePath(), n.fill();
    }
    return grain(t, .2, 92, 16), toTexture(t, {
      aniso: this.aniso
    });
  }
  make_wood() {
    let e = this.S,
      t = fbmTile(e, 4, 3, 101);
    return toTexture(paint(e, (n, r, i) => {
      let a = Math.floor(r / (e / 8)),
        o = Math.sin(n / e * 60 + t[i] * 9 + a * 7) * .5 + .5,
        s = r % (e / 8) < 3 ? .45 : 1,
        c = a * 37 % 10 / 10,
        l = (.75 + o * .25) * s;
      return [lerp(120, 150, c) * l, lerp(84, 104, c) * l, lerp(55, 70, c) * l];
    }), {
      aniso: this.aniso
    });
  }
  make_metal() {
    let e = this.S,
      t = fbmTile(e, 8, 3, 111),
      n = rng(112);
    return toTexture(paint(e, (r, i, a) => {
      let o = Math.sin(r / e * Math.PI * 24) * .5 + .5,
        s = t[a] > .25 ? (t[a] - .25) * 2.2 : 0,
        c = 105 + o * 45 + (n() - .5) * 8;
      return [lerp(c, 120, s), lerp(c * 1.02, 62, s), lerp(c * 1.04, 30, s)];
    }), {
      aniso: this.aniso
    });
  }
  make_bark() {
    let e = fbmTile(256, 4, 4, 121),
      t = fbmTile(256, 32, 2, 122);
    return toTexture(paint(256, (n, r, i) => {
      let a = 52 + Math.abs(Math.sin(n / 256 * Math.PI * 10 + e[i] * 4)) * 46 + t[i] * 14;
      return [a * 1.05, a * .92, a * .8];
    }), {
      aniso: this.aniso
    });
  }
  make_charred() {
    let e = this.S,
      t = fbmTile(e, 8, 5, 131),
      n = fbmTile(e, 64, 2, 132);
    return toTexture(paint(e, (r, i, a) => {
      let o = Math.abs(Math.sin(i / e * Math.PI * 16 + t[a] * 6)) < .08 ? .5 : 1,
        s = (16 + (t[a] * .5 + .5) * 30 + n[a] * 10) * o,
        c = n[a] > .4 ? 40 : 0;
      return [s + c, s * .95 + c, s * .9 + c];
    }), {
      aniso: this.aniso
    });
  }
  make_charredEmissive() {
    let e = this.S,
      t = fbmTile(e, 8, 5, 131),
      n = fbmTile(e, 4, 3, 133);
    return toTexture(paint(e, (r, i, a) => {
      let o = Math.abs(Math.sin(i / e * Math.PI * 16 + t[a] * 6)),
        s = o < .05 ? (1 - o / .05) * clamp(n[a] + .3, 0, 1) : 0;
      return [255 * s, 90 * s * s, 20 * s * s * s];
    }), {
      aniso: this.aniso
    });
  }
  make_windows() {
    let e = makeCanvas(256),
      t = e.getContext("2d");
    rng(141);
    for (let e = 0; e < 4; e++) {
      let n = e % 2 * 128,
        r = Math.floor(e / 2) * 128;
      t.fillStyle = "#d9d6cf", t.fillRect(n, r, 128, 128);
      let i = t.createLinearGradient(n, r, n + 128, r + 128);
      if (i.addColorStop(0, "#2b3442"), i.addColorStop(1, "#10141b"), t.fillStyle = i, t.fillRect(n + 7, r + 7, 114, 114), e === 3) {
        t.fillStyle = "rgba(210,190,150,0.9)";
        for (let e = 0; e < 9; e++) t.fillRect(n + 7 + 114 / 9 * e, r + 7, 114 / 9 - 2, 114);
      }
      t.fillStyle = "#cfccc4", t.fillRect(n + 64 - 2, r + 7, 4, 114);
      let a = 114 * (e === 0 ? 1 : e === 1 ? .45 : .08);
      for (let e = 0; e < a; e += 5) t.fillStyle = e % 10 ? "#8b8f92" : "#a3a7aa", t.fillRect(n + 7, r + 7 + e, 114, 4);
      t.fillStyle = "#6f7477", t.fillRect(n + 7 - 2, r + 2, 118, 7), t.fillStyle = "rgba(0,0,0,0.25)", t.fillRect(n, r + 128 - 6, 128, 6);
    }
    return toTexture(e, {
      repeat: !1,
      aniso: this.aniso
    });
  }
  make_windowsLit() {
    let e = makeCanvas(256),
      t = e.getContext("2d");
    t.fillStyle = "#000", t.fillRect(0, 0, 256, 256);
    for (let e = 0; e < 4; e++) {
      let n = e % 2 * 128,
        r = Math.floor(e / 2) * 128,
        i = e === 0 ? 1 : e === 1 ? .45 : .08,
        a = r + 7 + 114 * i,
        o = t.createRadialGradient(n + 64, r + 76.8, 4, n + 64, r + 76.8, 76.8);
      o.addColorStop(0, e === 3 ? "#ffd9a0" : "#ffcf8a"), o.addColorStop(1, e === 3 ? "#c98a4a" : "#8a5a30"), t.fillStyle = o, t.fillRect(n + 7, a, 114, r + 128 - 7 - a), t.fillStyle = "#000", t.fillRect(n + 64 - 2, r + 7, 4, 114);
    }
    return toTexture(e, {
      repeat: !1,
      aniso: this.aniso
    });
  }
  make_noise() {
    let e = fbmTile(256, 4, 5, 151),
      t = fbmTile(256, 16, 4, 152),
      n = rng(153),
      r = fbmTile(256, 8, 3, 154, .6);
    return toTexture(paint(256, (i, a, o) => [(e[o] * .5 + .5) * 255, (t[o] * .5 + .5) * 255, n() * 255, (r[o] * .5 + .5) * 255]), {
      srgb: !1,
      aniso: 1
    });
  }
  make_glow() {
    let e = makeCanvas(128),
      t = e.getContext("2d"),
      n = t.createRadialGradient(64, 64, 0, 64, 64, 64);
    return n.addColorStop(0, "rgba(255,255,255,1)"), n.addColorStop(.12, "rgba(255,255,255,0.75)"), n.addColorStop(.35, "rgba(255,255,255,0.18)"), n.addColorStop(1, "rgba(255,255,255,0)"), t.fillStyle = n, t.fillRect(0, 0, 128, 128), toTexture(e, {
      repeat: !1,
      srgb: !1,
      aniso: 1
    });
  }
  make_pool() {
    let e = makeCanvas(128),
      t = e.getContext("2d"),
      n = t.createRadialGradient(64, 64, 0, 64, 64, 64);
    return n.addColorStop(0, "rgba(255,255,255,0.9)"), n.addColorStop(.4, "rgba(255,255,255,0.45)"), n.addColorStop(.75, "rgba(255,255,255,0.1)"), n.addColorStop(1, "rgba(255,255,255,0)"), t.fillStyle = n, t.fillRect(0, 0, 128, 128), toTexture(e, {
      repeat: !1,
      srgb: !1,
      aniso: 1
    });
  }
  make_flashlightCookie() {
    let e = fbmTile(256, 8, 3, 161);
    return toTexture(paint(256, (t, n, r) => {
      let i = (t - 128) / 128,
        a = (n - 128) / 128,
        o = Math.hypot(i, a),
        s = Math.max(0, 1 - o * o) ** .6;
      return s *= .85 + .15 * Math.cos(o * 26), s *= o < .25 ? 1.25 : 1, s *= .92 + e[r] * .1, [255 * s, 248 * s, 232 * s];
    }), {
      repeat: !1,
      srgb: !0,
      aniso: 1
    });
  }
  make_smoke() {
    let e = fbmTile(128, 4, 4, 171);
    return toTexture(paint(128, (t, n, r) => {
      let i = (t - 64) / 64,
        a = (n - 64) / 64,
        o = clamp((1 - Math.hypot(i, a)) * 1.4 + e[r] * .6 - .35, 0, 1),
        s = 200 + e[r] * 40;
      return [s, s, s, o * 255];
    }), {
      repeat: !1,
      srgb: !1,
      aniso: 1
    });
  }
  make_spark() {
    let e = makeCanvas(32),
      t = e.getContext("2d"),
      n = t.createRadialGradient(16, 16, 0, 16, 16, 16);
    return n.addColorStop(0, "rgba(255,255,255,1)"), n.addColorStop(.3, "rgba(255,255,255,0.6)"), n.addColorStop(1, "rgba(255,255,255,0)"), t.fillStyle = n, t.fillRect(0, 0, 32, 32), toTexture(e, {
      repeat: !1,
      srgb: !1,
      aniso: 1
    });
  }
  make_ash() {
    let e = makeCanvas(32),
      t = e.getContext("2d"),
      n = rng(181);
    t.fillStyle = "rgba(255,255,255,0)", t.fillRect(0, 0, 32, 32), t.fillStyle = "rgba(235,235,235,0.95)", t.beginPath();
    for (let e = 0; e < 7; e++) {
      let r = e / 7 * Math.PI * 2,
        i = 8 + n() * 7,
        a = 16 + Math.cos(r) * i,
        o = 16 + Math.sin(r) * i;
      e ? t.lineTo(a, o) : t.moveTo(a, o);
    }
    return t.fill(), toTexture(e, {
      repeat: !1,
      srgb: !1,
      aniso: 1
    });
  }
  sign(e, {
    w: t = 512,
    h: n = 128,
    bg: r = "#f4f1e6",
    fg: i = "#1d3f8a",
    border: a = "#1d3f8a",
    font: o = "Heebo",
    size: s = 64,
    sub: c = null
  } = {}) {
    let l = makeCanvas(t, n),
      u = l.getContext("2d");
    return u.fillStyle = r, u.fillRect(0, 0, t, n), a && (u.strokeStyle = a, u.lineWidth = 8, u.strokeRect(8, 8, t - 16, n - 16)), u.fillStyle = i, u.direction = "rtl", u.textAlign = "center", u.textBaseline = "middle", u.font = `700 ${s}px ${o}, Arial, sans-serif`, u.fillText(e, t / 2, c ? n * .4 : n / 2 + 4), c && (u.font = `500 ${s * .45}px ${o}, Arial, sans-serif`, u.fillText(c, t / 2, n * .76)), toTexture(l, {
      repeat: !1,
      aniso: this.aniso
    });
  }
  canvasTexture(e, t = !0) {
    return toTexture(e, {
      repeat: !1,
      srgb: t,
      aniso: this.aniso
    });
  }
}
