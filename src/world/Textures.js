import * as THREE from 'three';
import { rng, lerp, clamp } from '../core/utils.js';
const noiseCache = new Map();
function makeCanvas(e, t = e) {
  let n = document.createElement('canvas');
  n.width = e;
  n.height = t;
  return n;
}
function valueNoise(e, t) {
  let n = rng(t);
  let r = new Float32Array(e * e);
  for (let t = 0; t < e * e; t++) {
    r[t] = n() * 2 - 1;
  }
  let i = (t, n) => r[(((n % e) + e) % e) * e + (((t % e) + e) % e)];
  return (e, t) => {
    let n = Math.floor(e);
    let r = Math.floor(t);
    let a = e - n;
    let o = t - r;
    let s = a * a * (3 - a * 2);
    let c = o * o * (3 - o * 2);
    return lerp(lerp(i(n, r), i(n + 1, r), s), lerp(i(n, r + 1), i(n + 1, r + 1), s), c);
  };
}
function fbmTile(e, t, n, r, i = 0.5) {
  let a = new Float32Array(e * e);
  let o = 1;
  let s = 0;
  for (let c = 0; c < n; c++) {
    let n = t << c;
    let l = valueNoise(n, r + c * 101);
    let u = n / e;
    for (let t = 0; t < e; t++) {
      for (let n = 0; n < e; n++) {
        a[t * e + n] += l(n * u, t * u) * o;
      }
    }
    s += o;
    o *= i;
  }
  for (let e = 0; e < a.length; e++) {
    a[e] /= s;
  }
  return a;
}
function toTexture(e, { srgb: t = true, repeat: n = true, aniso: r = 8, mips: i = true } = {}) {
  let a = new THREE.CanvasTexture(e);
  a.colorSpace = t ? THREE.SRGBColorSpace : '';
  if (n) {
    a.wrapS = a.wrapT = THREE.RepeatWrapping;
  }
  a.anisotropy = r;
  a.generateMipmaps = i;
  a.minFilter = i ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  a.needsUpdate = true;
  return a;
}
function paint(e, t, n = e) {
  let r = makeCanvas(e, n);
  let i = r.getContext('2d');
  let a = i.createImageData(e, n);
  let o = a.data;
  for (let r = 0; r < n; r++) {
    for (let n = 0; n < e; n++) {
      let i = r * e + n;
      let a = t(n, r, i);
      o[i * 4] = clamp(a[0], 0, 255);
      o[i * 4 + 1] = clamp(a[1], 0, 255);
      o[i * 4 + 2] = clamp(a[2], 0, 255);
      o[i * 4 + 3] = a.length > 3 ? clamp(a[3], 0, 255) : 255;
    }
  }
  i.putImageData(a, 0, 0);
  return r;
}
function grain(e, t, n, r = 64) {
  let i = e.getContext('2d');
  let a = e.width;
  let o = fbmTile(a, r, 3, n);
  let s = i.getImageData(0, 0, a, e.height);
  let c = s.data;
  for (let n = 0; n < a * e.height; n++) {
    let e = 1 + o[n % (a * a)] * t;
    c[n * 4] *= e;
    c[n * 4 + 1] *= e;
    c[n * 4 + 2] *= e;
  }
  i.putImageData(s, 0, 0);
}
export class Textures {
  constructor(e = 'high', t = 8) {
    this.S = e === 'low' ? 256 : 512;
    this.aniso = t;
  }
  get(e) {
    if (!noiseCache.has(e)) {
      noiseCache.set(e, this['make_' + e]());
    }
    return noiseCache.get(e);
  }
  make_dryGrass() {
    let e = this.S;
    let t = fbmTile(e, 4, 4, 11);
    let n = fbmTile(e, 32, 3, 12);
    let r = fbmTile(e, 128, 2, 13);
    let i = paint(e, (e, i, a) => {
      let o = t[a] * 0.5 + 0.5;
      let s = r[a];
      let c = [lerp(150, 118, o), lerp(132, 104, o), lerp(84, 70, o)];
      let l = 1 + s * 0.22 + n[a] * 0.12;
      return [c[0] * l, c[1] * l, c[2] * l];
    });
    let a = i.getContext('2d');
    let o = rng(5);
    for (let t = 0; t < e * 6; t++) {
      let t = o() * e;
      let n = o() * e;
      let r = o() * Math.PI;
      let i = 3 + o() * 9 * (e / 512);
      a.strokeStyle = o() < 0.5 ? `rgba(215,190,120,${0.25 + o() * 0.3})` : `rgba(70,58,35,${0.2 + o() * 0.3})`;
      a.lineWidth = 0.6 + o();
      a.beginPath();
      a.moveTo(t, n);
      a.lineTo(t + Math.cos(r) * i, n + Math.sin(r) * i);
      a.stroke();
    }
    for (let t = 0; t < e / 3; t++) {
      let t = o() * e;
      let n = o() * e;
      let r = 0.8 + o() * 2.2;
      let i = 120 + o() * 70;
      a.fillStyle = `rgba(${i},${i * 0.97},${i * 0.9},0.8)`;
      a.beginPath();
      a.arc(t, n, r, 0, Math.PI * 2);
      a.fill();
    }
    return toTexture(i, {
      aniso: this.aniso,
    });
  }
  make_lawn() {
    let e = this.S;
    let t = fbmTile(e, 4, 3, 21);
    let n = fbmTile(e, 128, 2, 22);
    let r = paint(e, (e, r, i) => {
      let a = t[i] * 0.5 + 0.5;
      let o = 1 + n[i] * 0.35;
      return [lerp(52, 78, a) * o, lerp(84, 102, a) * o, lerp(36, 44, a) * o];
    });
    let i = r.getContext('2d');
    let a = rng(23);
    for (let t = 0; t < e * 5; t++) {
      let t = a() * e;
      let n = a() * e;
      let r = 2 + a() * 5;
      i.strokeStyle = a() < 0.5 ? 'rgba(120,150,70,0.35)' : 'rgba(25,45,18,0.35)';
      i.lineWidth = 0.7;
      i.beginPath();
      i.moveTo(t, n);
      i.lineTo(t + (a() - 0.5) * 2, n - r);
      i.stroke();
    }
    return toTexture(r, {
      aniso: this.aniso,
    });
  }
  make_rock() {
    let e = this.S;
    let t = fbmTile(e, 4, 5, 31);
    let n = fbmTile(e, 16, 4, 32);
    let r = fbmTile(e, 64, 2, 33);
    return toTexture(
      paint(e, (e, i, a) => {
        let o = Math.abs(n[a]) < 0.04 ? 0.55 : 1;
        let s = r[a] > 0.55 ? 0.85 : 1;
        let c = (lerp(118, 172, t[a] * 0.5 + 0.5) + r[a] * 18) * o;
        return [c * 1.02, c * 0.99 * s, c * 0.92 * s];
      }),
      {
        aniso: this.aniso,
      },
    );
  }
  make_dirt() {
    let e = this.S;
    let t = fbmTile(e, 4, 4, 41);
    let n = fbmTile(e, 64, 3, 42);
    let r = paint(e, (e, r, i) => {
      let a = t[i] * 0.5 + 0.5;
      let o = 1 + n[i] * 0.2;
      return [lerp(112, 140, a) * o, lerp(92, 112, a) * o, lerp(70, 84, a) * o];
    });
    let i = r.getContext('2d');
    let a = rng(43);
    for (let t = 0; t < e; t++) {
      let t = a() * e;
      let n = a() * e;
      let r = 0.8 + a() * 2.5;
      let o = 110 + a() * 90;
      i.fillStyle = `rgba(${o},${o * 0.95},${o * 0.85},0.85)`;
      i.beginPath();
      i.ellipse(t, n, r, r * (0.6 + a() * 0.4), a() * 3, 0, Math.PI * 2);
      i.fill();
    }
    return toTexture(r, {
      aniso: this.aniso,
    });
  }
  make_asphalt() {
    let e = this.S;
    let t = fbmTile(e, 4, 4, 51);
    let n = fbmTile(e, 128, 2, 52);
    let r = rng(53);
    let i = paint(e, (e, i, a) => {
      let o = t[a] * 0.5 + 0.5;
      let s = r() < 0.06 ? 30 + r() * 35 : 0;
      let c = lerp(62, 84, o) + n[a] * 8 + s;
      return [c, c, c * 1.04];
    });
    let a = i.getContext('2d');
    a.strokeStyle = 'rgba(12,12,12,0.55)';
    for (let t = 0; t < 7; t++) {
      let t = r() * e;
      let n = r() * e;
      let i = r() * Math.PI * 2;
      a.lineWidth = 0.8 + r() * 1.2;
      a.beginPath();
      a.moveTo(t, n);
      for (let e = 0; e < 22; e++) {
        i += (r() - 0.5) * 1.1;
        t += Math.cos(i) * 5;
        n += Math.sin(i) * 5;
        a.lineTo(t, n);
      }
      a.stroke();
    }
    for (let t = 0; t < 3; t++) {
      a.fillStyle = 'rgba(20,20,22,0.35)';
      let t = r() * e;
      let n = r() * e;
      a.fillRect(t, n, 30 + r() * 80, 20 + r() * 60);
    }
    return toTexture(i, {
      aniso: this.aniso,
    });
  }
  make_pavers() {
    let e = this.S;
    let t = makeCanvas(e);
    let n = t.getContext('2d');
    let r = rng(61);
    n.fillStyle = '#4c4a46';
    n.fillRect(0, 0, e, e);
    let i = e / 10;
    let a = e / 20;
    for (let e = 0; e < 20; e++) {
      let t = e % 2 ? i / 2 : 0;
      for (let o = -1; o < 11; o++) {
        let s = Math.floor(e / 4) % 3 == 2;
        let c = 128 + r() * 34;
        n.fillStyle = s ? `rgb(${c * 0.95},${c * 0.66},${c * 0.56})` : `rgb(${c},${c * 0.98},${c * 0.93})`;
        n.fillRect(o * i + t + 1.2, e * a + 1.2, i - 2.4, a - 2.4);
      }
    }
    grain(t, 0.18, 62, 32);
    return toTexture(t, {
      aniso: this.aniso,
    });
  }
  make_plaster() {
    let e = this.S;
    let t = fbmTile(e, 8, 4, 71);
    let n = fbmTile(e, 128, 2, 72);
    let r = fbmTile(e, 4, 3, 73);
    return toTexture(
      paint(e, (i, a, o) => {
        let s = Math.max(0, r[o]) * 0.18 * (a / e);
        let c = 222 + t[o] * 10 + n[o] * 8;
        let l = 1 - s;
        return [c * l, c * 0.975 * l, c * 0.93 * l];
      }),
      {
        aniso: this.aniso,
      },
    );
  }
  make_stone() {
    let e = this.S;
    let t = makeCanvas(e);
    let n = t.getContext('2d');
    let r = rng(81);
    n.fillStyle = '#9d9078';
    n.fillRect(0, 0, e, e);
    let i = e / 8;
    for (let t = 0; t < 8; t++) {
      let a = t % 2 ? -i : 0;
      while (a < e) {
        let e = i * (1.6 + r() * 1.4);
        let o = r();
        n.fillStyle = `rgb(${lerp(206, 229, o)},${lerp(190, 214, o)},${lerp(152, 178, o)})`;
        n.fillRect(a + 1.5, t * i + 1.5, e - 3, i - 3);
        a += e;
      }
    }
    grain(t, 0.14, 82, 64);
    grain(t, 0.08, 83, 8);
    return toTexture(t, {
      aniso: this.aniso,
    });
  }
  make_roofTiles() {
    let e = this.S;
    let t = makeCanvas(e);
    let n = t.getContext('2d');
    let r = rng(91);
    n.fillStyle = '#5a2414';
    n.fillRect(0, 0, e, e);
    let i = e / 8;
    let a = e / 8;
    for (let t = 0; t < 8; t++) {
      for (let o = 0; o < 8; o++) {
        let s = o * a + (t % 2 ? a / 2 : 0);
        let c = t * i;
        let l = r();
        let u = n.createLinearGradient(s, 0, s + a, 0);
        let d = [lerp(150, 186, l), lerp(62, 84, l), lerp(36, 48, l)];
        u.addColorStop(0, `rgb(${d[0] * 0.55},${d[1] * 0.5},${d[2] * 0.5})`);
        u.addColorStop(0.45, `rgb(${d[0]},${d[1]},${d[2]})`);
        u.addColorStop(1, `rgb(${d[0] * 0.6},${d[1] * 0.55},${d[2] * 0.55})`);
        n.fillStyle = u;
        for (let t of [0, -e]) {
          n.beginPath();
          n.moveTo(s + t + 1, c);
          n.lineTo(s + t + a - 1, c);
          n.lineTo(s + t + a - 2, c + i - 2);
          n.quadraticCurveTo(s + t + a / 2, c + i + 3, s + t + 2, c + i - 2);
          n.closePath();
          n.fill();
        }
      }
    }
    grain(t, 0.2, 92, 16);
    return toTexture(t, {
      aniso: this.aniso,
    });
  }
  make_wood() {
    let e = this.S;
    let t = fbmTile(e, 4, 3, 101);
    return toTexture(
      paint(e, (n, r, i) => {
        let a = Math.floor(r / (e / 8));
        let o = Math.sin((n / e) * 60 + t[i] * 9 + a * 7) * 0.5 + 0.5;
        let s = r % (e / 8) < 3 ? 0.45 : 1;
        let c = ((a * 37) % 10) / 10;
        let l = (0.75 + o * 0.25) * s;
        return [lerp(120, 150, c) * l, lerp(84, 104, c) * l, lerp(55, 70, c) * l];
      }),
      {
        aniso: this.aniso,
      },
    );
  }
  make_metal() {
    let e = this.S;
    let t = fbmTile(e, 8, 3, 111);
    let n = rng(112);
    return toTexture(
      paint(e, (r, i, a) => {
        let o = Math.sin((r / e) * Math.PI * 24) * 0.5 + 0.5;
        let s = t[a] > 0.25 ? (t[a] - 0.25) * 2.2 : 0;
        let c = 105 + o * 45 + (n() - 0.5) * 8;
        return [lerp(c, 120, s), lerp(c * 1.02, 62, s), lerp(c * 1.04, 30, s)];
      }),
      {
        aniso: this.aniso,
      },
    );
  }
  make_bark() {
    let e = fbmTile(256, 4, 4, 121);
    let t = fbmTile(256, 32, 2, 122);
    return toTexture(
      paint(256, (n, r, i) => {
        let a = 52 + Math.abs(Math.sin((n / 256) * Math.PI * 10 + e[i] * 4)) * 46 + t[i] * 14;
        return [a * 1.05, a * 0.92, a * 0.8];
      }),
      {
        aniso: this.aniso,
      },
    );
  }
  make_charred() {
    let e = this.S;
    let t = fbmTile(e, 8, 5, 131);
    let n = fbmTile(e, 64, 2, 132);
    return toTexture(
      paint(e, (r, i, a) => {
        let o = Math.abs(Math.sin((i / e) * Math.PI * 16 + t[a] * 6)) < 0.08 ? 0.5 : 1;
        let s = (16 + (t[a] * 0.5 + 0.5) * 30 + n[a] * 10) * o;
        let c = n[a] > 0.4 ? 40 : 0;
        return [s + c, s * 0.95 + c, s * 0.9 + c];
      }),
      {
        aniso: this.aniso,
      },
    );
  }
  make_charredEmissive() {
    let e = this.S;
    let t = fbmTile(e, 8, 5, 131);
    let n = fbmTile(e, 4, 3, 133);
    return toTexture(
      paint(e, (r, i, a) => {
        let o = Math.abs(Math.sin((i / e) * Math.PI * 16 + t[a] * 6));
        let s = o < 0.05 ? (1 - o / 0.05) * clamp(n[a] + 0.3, 0, 1) : 0;
        return [s * 255, s * 90 * s, s * 20 * s * s];
      }),
      {
        aniso: this.aniso,
      },
    );
  }
  make_windows() {
    let e = makeCanvas(256);
    let t = e.getContext('2d');
    rng(141);
    for (let e = 0; e < 4; e++) {
      let n = (e % 2) * 128;
      let r = Math.floor(e / 2) * 128;
      t.fillStyle = '#d9d6cf';
      t.fillRect(n, r, 128, 128);
      let i = t.createLinearGradient(n, r, n + 128, r + 128);
      i.addColorStop(0, '#2b3442');
      i.addColorStop(1, '#10141b');
      t.fillStyle = i;
      t.fillRect(n + 7, r + 7, 114, 114);
      if (e === 3) {
        t.fillStyle = 'rgba(210,190,150,0.9)';
        for (let e = 0; e < 9; e++) {
          t.fillRect(n + 7 + (114 / 9) * e, r + 7, 114 / 9 - 2, 114);
        }
      }
      t.fillStyle = '#cfccc4';
      t.fillRect(n + 64 - 2, r + 7, 4, 114);
      let a = (e === 0 ? 1 : e === 1 ? 0.45 : 0.08) * 114;
      for (let e = 0; e < a; e += 5) {
        t.fillStyle = e % 10 ? '#8b8f92' : '#a3a7aa';
        t.fillRect(n + 7, r + 7 + e, 114, 4);
      }
      t.fillStyle = '#6f7477';
      t.fillRect(n + 7 - 2, r + 2, 118, 7);
      t.fillStyle = 'rgba(0,0,0,0.25)';
      t.fillRect(n, r + 128 - 6, 128, 6);
    }
    return toTexture(e, {
      repeat: false,
      aniso: this.aniso,
    });
  }
  make_windowsLit() {
    let e = makeCanvas(256);
    let t = e.getContext('2d');
    t.fillStyle = '#000';
    t.fillRect(0, 0, 256, 256);
    for (let e = 0; e < 4; e++) {
      let n = (e % 2) * 128;
      let r = Math.floor(e / 2) * 128;
      let i = e === 0 ? 1 : e === 1 ? 0.45 : 0.08;
      let a = r + 7 + i * 114;
      let o = t.createRadialGradient(n + 64, r + 76.8, 4, n + 64, r + 76.8, 76.8);
      o.addColorStop(0, e === 3 ? '#ffd9a0' : '#ffcf8a');
      o.addColorStop(1, e === 3 ? '#c98a4a' : '#8a5a30');
      t.fillStyle = o;
      t.fillRect(n + 7, a, 114, r + 128 - 7 - a);
      t.fillStyle = '#000';
      t.fillRect(n + 64 - 2, r + 7, 4, 114);
    }
    return toTexture(e, {
      repeat: false,
      aniso: this.aniso,
    });
  }
  make_noise() {
    let e = fbmTile(256, 4, 5, 151);
    let t = fbmTile(256, 16, 4, 152);
    let n = rng(153);
    let r = fbmTile(256, 8, 3, 154, 0.6);
    return toTexture(
      paint(256, (i, a, o) => [(e[o] * 0.5 + 0.5) * 255, (t[o] * 0.5 + 0.5) * 255, n() * 255, (r[o] * 0.5 + 0.5) * 255]),
      {
        srgb: false,
        aniso: 1,
      },
    );
  }
  make_glow() {
    let e = makeCanvas(128);
    let t = e.getContext('2d');
    let n = t.createRadialGradient(64, 64, 0, 64, 64, 64);
    n.addColorStop(0, 'rgba(255,255,255,1)');
    n.addColorStop(0.12, 'rgba(255,255,255,0.75)');
    n.addColorStop(0.35, 'rgba(255,255,255,0.18)');
    n.addColorStop(1, 'rgba(255,255,255,0)');
    t.fillStyle = n;
    t.fillRect(0, 0, 128, 128);
    return toTexture(e, {
      repeat: false,
      srgb: false,
      aniso: 1,
    });
  }
  make_pool() {
    let e = makeCanvas(128);
    let t = e.getContext('2d');
    let n = t.createRadialGradient(64, 64, 0, 64, 64, 64);
    n.addColorStop(0, 'rgba(255,255,255,0.9)');
    n.addColorStop(0.4, 'rgba(255,255,255,0.45)');
    n.addColorStop(0.75, 'rgba(255,255,255,0.1)');
    n.addColorStop(1, 'rgba(255,255,255,0)');
    t.fillStyle = n;
    t.fillRect(0, 0, 128, 128);
    return toTexture(e, {
      repeat: false,
      srgb: false,
      aniso: 1,
    });
  }
  make_flashlightCookie() {
    let e = fbmTile(256, 8, 3, 161);
    return toTexture(
      paint(256, (t, n, r) => {
        let i = (t - 128) / 128;
        let a = (n - 128) / 128;
        let o = Math.hypot(i, a);
        let s = Math.max(0, 1 - o * o) ** 0.6;
        s *= 0.85 + Math.cos(o * 26) * 0.15;
        s *= o < 0.25 ? 1.25 : 1;
        s *= 0.92 + e[r] * 0.1;
        return [s * 255, s * 248, s * 232];
      }),
      {
        repeat: false,
        srgb: true,
        aniso: 1,
      },
    );
  }
  make_smoke() {
    let e = fbmTile(128, 4, 4, 171);
    return toTexture(
      paint(128, (t, n, r) => {
        let i = (t - 64) / 64;
        let a = (n - 64) / 64;
        let o = clamp((1 - Math.hypot(i, a)) * 1.4 + e[r] * 0.6 - 0.35, 0, 1);
        let s = 200 + e[r] * 40;
        return [s, s, s, o * 255];
      }),
      {
        repeat: false,
        srgb: false,
        aniso: 1,
      },
    );
  }
  make_spark() {
    let e = makeCanvas(32);
    let t = e.getContext('2d');
    let n = t.createRadialGradient(16, 16, 0, 16, 16, 16);
    n.addColorStop(0, 'rgba(255,255,255,1)');
    n.addColorStop(0.3, 'rgba(255,255,255,0.6)');
    n.addColorStop(1, 'rgba(255,255,255,0)');
    t.fillStyle = n;
    t.fillRect(0, 0, 32, 32);
    return toTexture(e, {
      repeat: false,
      srgb: false,
      aniso: 1,
    });
  }
  make_ash() {
    let e = makeCanvas(32);
    let t = e.getContext('2d');
    let n = rng(181);
    t.fillStyle = 'rgba(255,255,255,0)';
    t.fillRect(0, 0, 32, 32);
    t.fillStyle = 'rgba(235,235,235,0.95)';
    t.beginPath();
    for (let e = 0; e < 7; e++) {
      let r = (e / 7) * Math.PI * 2;
      let i = 8 + n() * 7;
      let a = 16 + Math.cos(r) * i;
      let o = 16 + Math.sin(r) * i;
      if (e) {
        t.lineTo(a, o);
      } else {
        t.moveTo(a, o);
      }
    }
    t.fill();
    return toTexture(e, {
      repeat: false,
      srgb: false,
      aniso: 1,
    });
  }
  sign(
    e,
    { w: t = 512, h: n = 128, bg: r = '#f4f1e6', fg: i = '#1d3f8a', border: a = '#1d3f8a', font: o = 'Heebo', size: s = 64, sub: c = null } = {},
  ) {
    let l = makeCanvas(t, n);
    let u = l.getContext('2d');
    u.fillStyle = r;
    u.fillRect(0, 0, t, n);
    if (a) {
      u.strokeStyle = a;
      u.lineWidth = 8;
      u.strokeRect(8, 8, t - 16, n - 16);
    }
    u.fillStyle = i;
    u.direction = 'rtl';
    u.textAlign = 'center';
    u.textBaseline = 'middle';
    u.font = `700 ${s}px ${o}, Arial, sans-serif`;
    u.fillText(e, t / 2, c ? n * 0.4 : n / 2 + 4);
    if (c) {
      u.font = `500 ${s * 0.45}px ${o}, Arial, sans-serif`;
      u.fillText(c, t / 2, n * 0.76);
    }
    return toTexture(l, {
      repeat: false,
      aniso: this.aniso,
    });
  }
  canvasTexture(e, t = true) {
    return toTexture(e, {
      repeat: false,
      srgb: t,
      aniso: this.aniso,
    });
  }
}
