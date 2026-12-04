import * as THREE from 'three';
import { rng } from '../core/utils.js';
import { baseHeight } from './Heightmap.js';
const skyVS = `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }`;
const skyFS = `
  uniform vec3 uZenith, uHorizon, uWest, uEast, uMoonDir, uSunDir;
  uniform float uStars, uMoon, uDawn, uTime, uSun, uRedSky, uClouds;
  varying vec3 vDir;
  float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
    return s;
  }
  float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  vec3 hash33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uHorizon, uZenith, smoothstep(-0.02, 0.5, h));
    vec3 flat_ = normalize(vec3(d.x, 0.0, d.z) + 1e-5);
    float low = exp(-max(h, 0.0) * 9.0);
    float west = pow(max(0.0, dot(flat_, normalize(vec3(-1.0, 0.0, 0.2)))), 2.2);
    float east = pow(max(0.0, dot(flat_, normalize(vec3(0.6, 0.0, -0.8)))), 3.0);
    col += uWest * west * low + uEast * east * low;
    // dawn: warm east horizon, pink band in the west (belt of Venus)
    float eastDawn = pow(max(0.0, dot(flat_, normalize(vec3(1.0, 0.0, -0.1)))), 1.6);
    col = mix(col, col + vec3(0.9, 0.42, 0.18) * eastDawn * exp(-max(h, 0.0) * 5.0), uDawn);
    col = mix(col, col + vec3(0.36, 0.22, 0.3) * west * exp(-abs(h - 0.08) * 14.0), uDawn);
    col += vec3(0.25, 0.32, 0.45) * uDawn * smoothstep(-0.1, 0.6, h) * 0.6;
    // fires reflected on the smoke above Katzir
    col += vec3(0.25, 0.05, 0.02) * uRedSky * exp(-max(h, 0.0) * 4.0);
    // clouds: one high sheet of broken cloud, projected on a plane and drifting slowly. It takes
    // its colour from whatever lights the sky right now: town glow and moon at night, the low
    // sun at dusk and dawn, the fires in the frozen second.
    float cloud = 0.0;
    if (uClouds > 0.01 && h > 0.0) {
      vec2 uv = d.xz / (h + 0.16);
      vec2 flow = vec2(uTime * 0.006, uTime * 0.0025);
      float n = fbm(uv * 0.5 + flow) * 0.74 + fbm(uv * 1.9 - flow * 1.7 + 5.3) * 0.26;
      cloud = smoothstep(0.66 - 0.3 * uClouds, 0.94 - 0.3 * uClouds, n * 1.06) * smoothstep(0.0, 0.14, h);
      float thin = 1.0 - cloud * 0.65;
      vec3 cc = mix(uHorizon, uZenith, 0.3) * 1.7 + vec3(0.012, 0.013, 0.016) + (uWest * west + uEast * east) * 0.45 * (0.3 + low);
      float toMoon = max(0.0, dot(d, normalize(uMoonDir)));
      cc += vec3(0.11, 0.12, 0.15) * uMoon * (0.18 + pow(toMoon, 8.0) * 1.6) * thin;
      cc += (vec3(0.26, 0.26, 0.3) + vec3(0.9, 0.46, 0.24) * (0.15 + eastDawn) * thin) * uDawn * 0.8;
      float toSun = max(0.0, dot(d, normalize(uSunDir)));
      cc += vec3(1.5, 0.72, 0.3) * uSun * (0.12 + pow(toSun, 3.0)) * thin;
      cc += vec3(0.42, 0.1, 0.035) * uRedSky * (0.35 + low) * thin;
      col = mix(col, cc, cloud * 0.88);
    }
    float clear = 1.0 - cloud;
    // stars
    if (uStars > 0.01 && h > -0.02 && clear > 0.02) {
      vec3 p = d * 260.0;
      vec3 cell = floor(p);
      float r = hash13(cell);
      if (r > 0.972) {
        vec3 off = hash33(cell) - 0.5;
        float dist = length(fract(p) - 0.5 - off * 0.6);
        float tw = 0.65 + 0.35 * sin(uTime * (1.5 + r * 6.0) + r * 120.0);
        float b = smoothstep(0.12, 0.0, dist) * (r - 0.972) * 38.0 * tw;
        vec3 sc = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.9, 0.75), hash13(cell + 7.0));
        col += sc * b * uStars * smoothstep(-0.02, 0.15, h) * (1.0 - uDawn) * clear;
      }
      // faint milky way band
      float band = exp(-pow(dot(d, normalize(vec3(0.35, 0.2, 0.92))) * 3.2, 2.0));
      col += vec3(0.05, 0.055, 0.07) * band * uStars * smoothstep(0.0, 0.3, h) * (1.0 - uDawn) * (0.6 + 0.4 * hash13(floor(d * 90.0))) * clear;
    }
    // crescent moon
    if (uMoon > 0.01) {
      vec3 md = normalize(uMoonDir);
      float a = acos(clamp(dot(d, md), -1.0, 1.0));
      float R = 0.013;
      float disk = smoothstep(R, R * 0.92, a);
      vec3 sideDir = normalize(cross(md, vec3(0.0, 1.0, 0.0)));
      vec3 sh = normalize(md + sideDir * R * 0.7 + vec3(0.0, R * 0.45, 0.0));
      float shadow = smoothstep(R * 0.98, R * 0.9, acos(clamp(dot(d, sh), -1.0, 1.0)));
      float lit = disk * (1.0 - shadow);
      col += vec3(1.4, 1.3, 1.05) * lit * uMoon * 3.0 * (1.0 - cloud * 0.85);
      col += vec3(0.2, 0.22, 0.28) * exp(-a * 35.0) * uMoon * 0.5;
    }
    // sun at the very end
    if (uSun > 0.01) {
      vec3 sd = normalize(uSunDir);
      float a = acos(clamp(dot(d, sd), -1.0, 1.0));
      col += vec3(8.0, 5.0, 2.4) * smoothstep(0.03, 0.024, a) * uSun * (1.0 - cloud * 0.7);
      col += vec3(1.0, 0.55, 0.25) * exp(-a * 9.0) * uSun * 0.8;
    }
    gl_FragColor = vec4(col, 1.0);
  }`;
const lightsVS = `
  attribute vec3 aCol;
  attribute float aSize;
  attribute float aSeed;
  attribute float aBlink;
  uniform float uTime;
  uniform float uScale;
  varying vec3 vCol;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float dist = -mv.z;
    float tw = 0.8 + 0.2 * sin(uTime * (0.7 + aSeed * 2.0) + aSeed * 40.0);
    float blink = aBlink > 0.5 ? step(0.55, fract(uTime * 0.5 + aSeed)) : 1.0;
    vCol = aCol * tw * blink;
    vA = exp(-dist / 26000.0);
    gl_PointSize = max(1.2, aSize * uScale * (1.0 - smoothstep(1500.0, 9000.0, dist) * 0.45));
    gl_Position = projectionMatrix * mv;
  }`;
const lightsFS = `
  uniform float uVis;
  varying vec3 vCol;
  varying float vA;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c) * 2.0;
    float a = smoothstep(1.0, 0.2, r);
    gl_FragColor = vec4(vCol * a * vA * uVis, 1.0);
  }`;
const carsVS = `
  attribute vec3 aStart;
  attribute vec3 aDir;
  attribute float aLen;
  attribute float aSpeed;
  attribute float aSeed;
  attribute vec3 aCol;
  uniform float uTime;
  uniform float uScale;
  varying vec3 vCol;
  varying float vA;
  void main() {
    vA = 1.0;
    float t = fract(aSeed + uTime * aSpeed / aLen);
    vec3 p = aStart + aDir * t * aLen;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vCol = aCol;
    gl_PointSize = max(1.3, 2.2 * uScale);
    gl_Position = projectionMatrix * mv;
  }`;
export class Sky {
  constructor() {
    this.uniforms = {
      uZenith: {
        value: new THREE.Color(395796),
      },
      uHorizon: {
        value: new THREE.Color(1581104),
      },
      uWest: {
        value: new THREE.Color(3810840),
      },
      uEast: {
        value: new THREE.Color(2760726),
      },
      uMoonDir: {
        value: new THREE.Vector3(-0.92, 0.09, 0.3).normalize(),
      },
      uSunDir: {
        value: new THREE.Vector3(0.95, 0.04, -0.2).normalize(),
      },
      uStars: {
        value: 1,
      },
      uMoon: {
        value: 1,
      },
      uDawn: {
        value: 0,
      },
      uSun: {
        value: 0,
      },
      uRedSky: {
        value: 0,
      },
      uClouds: {
        value: 0.5,
      },
      uTime: {
        value: 0,
      },
    };
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 24),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: skyVS,
        fragmentShader: skyFS,
        side: 1,
        depthWrite: false,
        depthTest: true,
        fog: false,
      }),
    );
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.dome.scale.setScalar(1000);
    this.group = new THREE.Group();
    this.group.name = 'sky';
    this.group.add(this.dome);
    this.lightUniforms = {
      uTime: {
        value: 0,
      },
      uScale: {
        value: 1,
      },
      uVis: {
        value: 1,
      },
    };
    this.buildLights();
    this.buildCars();
    this.buildChimneys();
  }
  buildLights() {
    let e = rng(2024);
    let t = [];
    let n = [];
    let r = [];
    let i = [];
    let a = [];
    let o = [1, 0.62, 0.28];
    let s = [0.95, 0.9, 0.8];
    let c = [0.85, 0.88, 1];
    let l = (o, s, c, l, u = 1, d = 0, f = 1) => {
      t.push(o, s, c);
      n.push(l[0] * f, l[1] * f, l[2] * f);
      r.push(u);
      i.push(e());
      a.push(d);
    };
    let u = (t, n, r, i, a, u = {}) => {
      for (let d = 0; d < i; d++) {
        let i = e() * Math.PI * 2;
        let d = Math.sqrt(e()) * r * (0.7 + Math.sin(i * 3 + t) * 0.3);
        let f = t + Math.cos(i) * d;
        let p = n + Math.sin(i) * d * (u.squash ?? 1);
        let m = e() < 0.55 ? o : e() < 0.6 ? s : c;
        l(f, a(f, p) + 3 + e() * 5, p, m, e.range(1.2, 2.4), 0, e.range(0.6, 1.6));
      }
      for (let i = 0; i < (u.towers ?? 0); i++) {
        let i = e() * Math.PI * 2;
        let o = e() * r * 0.6;
        let c = t + Math.cos(i) * o;
        let u = n + Math.sin(i) * o;
        let d = a(c, u);
        let f = e.int(10, 24);
        for (let t = 0; t < f; t++) {
          for (let n = 0; n < 3; n++) {
            if (e() < 0.5) {
              l(c + n * 4, d + t * 3.2, u, s, 1.3, 0, 0.8);
            }
          }
        }
        l(c, d + f * 3.2 + 4, u, [1, 0.05, 0.03], 2.2, 1, 2.5);
      }
    };
    let d = (e, t) => baseHeight(e, t);
    let f = () => -150;
    u(-1750, 950, 720, 1900, d, {
      towers: 6,
    });
    u(-7600, -2600, 1800, 1500, f);
    u(-11800, 3600, 2600, 2600, f, {
      towers: 9,
    });
    u(-13800, -1600, 1500, 1100, f, {
      towers: 2,
    });
    u(2600, -1900, 1150, 2300, d, {
      towers: 1,
    });
    u(1900, 900, 420, 380, d);
    u(3700, 500, 520, 450, d);
    u(-4200, -6200, 900, 600, f);
    for (let t = 0; t < 7; t++) {
      let t = 2600 + e.range(-900, 900);
      let n = -1900 + e.range(-800, 800);
      l(t, baseHeight(t, n) + 30, n, [0.15, 1.2, 0.35], 3.2, 0, 2.2);
    }
    for (let t = 0; t < 4; t++) {
      l(-17000 - e() * 3000, -150, e.range(-6000, 6000), s, 1.6, 0, 1.4);
    }
    let p = this.uniforms.uMoonDir.value;
    for (let t = 0; t < 40; t++) {
      let t = 15500 + e() * 6000;
      let n = new THREE.Vector3(p.x, 0, p.z).normalize();
      l(n.x * t + e.range(-80, 80), -152, n.z * t + e.range(-400, 400), [0.75, 0.78, 0.9], 1.4, 0, e.range(0.4, 1.2));
    }
    this.moonGlitterStart = t.length / 3 - 40;
    let m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
    m.setAttribute('aCol', new THREE.Float32BufferAttribute(n, 3));
    m.setAttribute('aSize', new THREE.Float32BufferAttribute(r, 1));
    m.setAttribute('aSeed', new THREE.Float32BufferAttribute(i, 1));
    m.setAttribute('aBlink', new THREE.Float32BufferAttribute(a, 1));
    this.lights = new THREE.Points(
      m,
      new THREE.ShaderMaterial({
        uniforms: this.lightUniforms,
        vertexShader: lightsVS,
        fragmentShader: lightsFS,
        transparent: true,
        depthWrite: false,
        blending: 2,
        fog: false,
      }),
    );
    this.lights.frustumCulled = false;
    this.group.add(this.lights);
  }
  buildCars() {
    let e = rng(66);
    let t = [];
    let n = [];
    let r = [];
    let i = [];
    let a = [];
    let o = [];
    let s = (s, c, l, u, d, f) => {
      let p = Math.hypot(l - s, u - c);
      for (let m = 0; m < d; m++) {
        let d = e() < 0.5;
        let m = d ? 6 : -6;
        let h = -(u - c) / p;
        let g = (l - s) / p;
        let _ = (d ? s : l) + h * m;
        let v = (d ? c : u) + g * m;
        let y = (d ? l : s) + h * m;
        let b = (d ? u : c) + g * m;
        let x = f((_ + y) / 2, (v + b) / 2) + 2;
        t.push(_, x, v);
        n.push((y - _) / p, 0, (b - v) / p);
        r.push(p);
        i.push(e.range(22, 33));
        a.push(e());
        if (d) {
          o.push(1.6, 1.5, 1.3);
        } else {
          o.push(1.4, 0.08, 0.05);
        }
      }
    };
    s(-4800, -10000, -4300, 10000, 260, () => -146);
    s(-2600, 2900, 4200, 700, 90, (e, t) => baseHeight(e, t) * 0.3 - 60);
    s(-11000, -9000, -12500, 9000, 120, () => -148);
    let c = new THREE.BufferGeometry();
    let l = r.length;
    c.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(l * 3), 3));
    c.setAttribute('aStart', new THREE.Float32BufferAttribute(t, 3));
    c.setAttribute('aDir', new THREE.Float32BufferAttribute(n, 3));
    c.setAttribute('aLen', new THREE.Float32BufferAttribute(r, 1));
    c.setAttribute('aSpeed', new THREE.Float32BufferAttribute(i, 1));
    c.setAttribute('aSeed', new THREE.Float32BufferAttribute(a, 1));
    c.setAttribute('aCol', new THREE.Float32BufferAttribute(o, 3));
    this.cars = new THREE.Points(
      c,
      new THREE.ShaderMaterial({
        uniforms: this.lightUniforms,
        vertexShader: carsVS,
        fragmentShader: lightsFS,
        transparent: true,
        depthWrite: false,
        blending: 2,
        fog: false,
      }),
    );
    this.cars.frustumCulled = false;
    this.group.add(this.cars);
  }
  buildChimneys() {
    let e = new THREE.MeshBasicMaterial({
      color: 724242,
      fog: false,
    });
    let t = new THREE.Vector3(-14800, -150, 5600);
    let n = [];
    let r = [];
    let i = [];
    let a = [];
    let o = [];
    for (let s = 0; s < 4; s++) {
      let c = new THREE.Mesh(new THREE.CylinderGeometry(7, 10, 250, 8), e);
      c.position.set(t.x + s * 60, t.y + 125, t.z + s * 25);
      this.group.add(c);
      for (let e of [250, 170, 90]) {
        n.push(c.position.x, t.y + e, c.position.z);
        r.push(3.5, 0.15, 0.08);
        i.push(2.6);
        a.push(s * 0.13);
        o.push(1);
      }
    }
    for (let e = 0; e < 40; e++) {
      n.push(t.x - 120 + Math.random() * 360, t.y + 5 + Math.random() * 40, t.z - 80 + Math.random() * 160);
      r.push(1.5, 1.2, 0.8);
      i.push(1.8);
      a.push(Math.random());
      o.push(0);
    }
    let s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(n, 3));
    s.setAttribute('aCol', new THREE.Float32BufferAttribute(r, 3));
    s.setAttribute('aSize', new THREE.Float32BufferAttribute(i, 1));
    s.setAttribute('aSeed', new THREE.Float32BufferAttribute(a, 1));
    s.setAttribute('aBlink', new THREE.Float32BufferAttribute(o, 1));
    let c = new THREE.Points(s, this.lights.material);
    c.frustumCulled = false;
    this.group.add(c);
  }
  update(e, t) {
    this.uniforms.uTime.value = e;
    this.lightUniforms.uTime.value = e;
    this.lightUniforms.uScale.value = Math.max(0.8, window.innerHeight / 900);
    this.dome.position.copy(t.position);
  }
}
